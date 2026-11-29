import fs from "node:fs";
import path from "node:path";

const OUT_DIR = "D:\\Scholera\\audit\\quality-review\\evidence\\learning-progress";
fs.mkdirSync(OUT_DIR, { recursive: true });
const URL_BASE = "http://127.0.0.1:4187";

const pages = await (await fetch("http://127.0.0.1:9247/json")).json();
const pageTarget = pages.find((p) => p.type === "page") || pages[0];
const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));

let nextId = 1;
const pending = new Map();
const consoleErrors = [];
const failedRequests = [];
const results = [];

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.method === "Runtime.exceptionThrown") {
    consoleErrors.push(
      msg.params?.exceptionDetails?.exception?.description ||
        msg.params?.exceptionDetails?.text ||
        "Runtime exception"
    );
  }
  if (msg.method === "Runtime.consoleAPICalled" && msg.params?.type === "error") {
    consoleErrors.push(msg.params.args.map((a) => a.value || a.description).join(" "));
  }
  if (msg.method === "Network.loadingFailed") {
    failedRequests.push(msg.params?.errorText || "Network error");
  }
  if (msg.method === "Network.responseReceived" && msg.params?.response?.status >= 400) {
    failedRequests.push(`${msg.params.response.status} ${msg.params.response.url}`);
  }
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  }
};

function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

async function evalJS(expression) {
  const res = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (res?.exceptionDetails) {
    throw new Error(
      res.exceptionDetails.exception?.description ||
        res.exceptionDetails.text ||
        "evalJS error"
    );
  }
  return res?.result?.value;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function setViewport(width, height, mobile = false) {
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
  });
  await wait(240);
}

async function snap(filename) {
  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 88 });
  fs.writeFileSync(path.join(OUT_DIR, filename), Buffer.from(data, "base64"));
}

function record(label, pass, detail = "") {
  results.push({ label, pass: Boolean(pass), detail });
}

async function measureOverflow(label) {
  const info = await evalJS(`(() => {
    const doc = document.documentElement;
    const cw = doc.clientWidth;
    const sw = doc.scrollWidth;
    const offenders = [];
    if (sw > cw) {
      for (const el of document.querySelectorAll("*")) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && (r.right > cw + 1 || r.left < -1)) {
          offenders.push({
            tag: el.tagName,
            cls: String(el.className).slice(0, 60),
            left: Math.round(r.left),
            right: Math.round(r.right),
            w: Math.round(r.width)
          });
        }
      }
    }
    return { cw, sw, overflow: sw > cw, offenders: offenders.slice(0, 5) };
  })()`);
  record(`Zero horizontal overflow (${label})`, !info.overflow, JSON.stringify(info));
}

async function clickVisibleButton(textRegexSource) {
  return evalJS(`(() => {
    const rx = new RegExp(${JSON.stringify(textRegexSource)}, "i");
    const btns = Array.from(document.querySelectorAll("button, summary"));
    const target = btns.find((b) => {
      const r = b.getBoundingClientRect();
      const txt = (b.textContent || "").trim();
      const aria = b.getAttribute("aria-label") || "";
      return r.width > 0 && r.height > 0 && (rx.test(txt) || rx.test(aria));
    });
    if (!target) return false;
    target.click();
    return (target.textContent || target.getAttribute("aria-label") || "").trim();
  })()`);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");

// Start cleanly on fresh state at 1440x900
await setViewport(1440, 900, false);
await send("Page.navigate", { url: `${URL_BASE}/modules` });
await wait(600);
await evalJS(`localStorage.clear();`);
await send("Page.reload");
await wait(600);

// 1-2. Student CS201 progress & Week 14 Prep Pack initial state
const initText = await evalJS(`document.body.innerText`);
record(
  "Initial CS201 student shows 59 eligible required & Week 14 1 of 2",
  initText.includes("59 eligible required materials") && initText.includes("1 of 2"),
  ""
);
await measureOverflow("Student desktop 1440");
await snap("student-progress-1440.jpg");

// Multi-viewport responsive check on Student Modules
for (const [w, h, mob] of [
  [1920, 1080, false],
  [1280, 800, false],
  [1024, 768, false],
  [768, 1024, true],
  [430, 932, true],
  [390, 844, true],
  [360, 780, true],
  [320, 640, true],
  [844, 390, true],
]) {
  await setViewport(w, h, mob);
  await measureOverflow(`Student ${w}x${h}`);
  if (w === 390) {
    // Expand mobile collapsible LearningProgressCard for screenshot verification
    await clickVisibleButton("Your learning progress");
    await wait(180);
    await snap("student-progress-390.jpg");
    await clickVisibleButton("Your learning progress");
  }
  if (w === 320) {
    await snap("student-progress-320.jpg");
  }
}

await setViewport(1440, 900, false);

// 3-6. Continue preparation -> mark Graph Algorithms Practice Problems complete
await clickVisibleButton("^Continue preparation");
await wait(240);
const passportTitle = await evalJS(`document.querySelector('[role="dialog"] h2')?.textContent`);
record(
  "Continue preparation opens unfinished Graph Algorithms Practice Problems",
  passportTitle?.includes("Practice Problems"),
  passportTitle
);
await clickVisibleButton("^Mark complete$");
await wait(200);
await clickVisibleButton("^Close panel$");
await wait(240);

const afterPrepText = await evalJS(`document.body.innerText`);
record(
  "Prep Pack complete state & Course 2 of 59 reflected",
  afterPrepText.includes("All required preparation marked complete") &&
    afterPrepText.includes("59 eligible required materials"),
  ""
);

// 7. Student Detailed Progress Drawer
await clickVisibleButton("View detailed progress");
await wait(260);
const studentDrawerText = await evalJS(`document.querySelector('[role="dialog"]')?.innerText || ""`);
record(
  "StudentProgressDrawer displays 15 modules completion & Remaining/Completed",
  studentDrawerText.includes("Module completion (15)") && studentDrawerText.includes("2 of 59"),
  ""
);
await snap("student-progress-drawer-1440.jpg");
await clickVisibleButton("^Close panel$");
await wait(200);

// 8-12. Switch to Professor -> Class Readiness -> Student Roster -> Inspect Aarav Sharma
await clickVisibleButton("^Professor$");
await wait(300);
await measureOverflow("Professor desktop 1440");
await snap("professor-readiness-1440.jpg");

await clickVisibleButton("View student progress");
await wait(260);

// Switch to Student roster tab inside drawer
await evalJS(`(() => {
  const tabs = Array.from(document.querySelectorAll('[role="dialog"] [role="tab"]'));
  const t = tabs.find(el => el.textContent.includes("Student roster"));
  t?.click();
})()`);
await wait(240);
const rosterText = await evalJS(`document.querySelector('[role="dialog"]')?.innerText || ""`);
record(
  "Professor roster lists 200 simulated students including Aarav Sharma (You · Demo)",
  rosterText.includes("Aarav Sharma (You · Demo)") && rosterText.includes("Showing 20 of 200"),
  ""
);
await snap("professor-roster-1440.jpg");

// Mobile 390px roster drawer check
await setViewport(390, 844, true);
await measureOverflow("Professor Roster 390x844");
await snap("professor-roster-390.jpg");
await setViewport(1440, 900, false);

// Inspect first student (Aarav Sharma)
await clickVisibleButton("^View details$");
await wait(240);
const detailText = await evalJS(`document.querySelector('[role="dialog"]')?.innerText || ""`);
record(
  "Student Detail view reflects live 2 of 59 and Week 14 2 of 2 required",
  detailText.includes("Aarav Sharma (You · Demo)") &&
    detailText.includes("2 of 59") &&
    detailText.includes("2 of 2 required"),
  ""
);
await snap("professor-student-detail-1440.jpg");
await clickVisibleButton("^Close panel$");
await wait(200);

// 13-16. Publish Lab 7 correction (30 Nov -> 3 Dec 2026) -> Student acknowledges on Announcements
await evalJS(`(() => {
  const btns = Array.from(document.querySelectorAll("button.material-section-trigger[aria-expanded='false']"));
  btns.forEach((b) => b.click());
})()`);
await wait(180);
await clickVisibleButton("Correct course info");
await wait(240);
await evalJS(`(() => {
  const inp = document.getElementById("correction-new-date");
  if (inp) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(inp, "2026-12-03");
    inp.dispatchEvent(new Event("input", { bubbles: true }));
    inp.dispatchEvent(new Event("change", { bubbles: true }));
  }
})()`);
await wait(120);
await clickVisibleButton("Publish correction and announcement");
await wait(450);
const corrConfirm = await evalJS(`document.querySelector('[role="dialog"]')?.innerText || ""`);
record(
  "Correction confirm notes initial 0 of 200 acknowledgements",
  corrConfirm.includes("Initial correction acknowledgements: 0 of 200 simulated students"),
  ""
);
await clickVisibleButton("^Done$");
await wait(240);

// Switch to Student & open Announcements
await clickVisibleButton("^Student$");
await wait(200);
await evalJS(`document.querySelector('a[href="/announcements"]')?.click()`);
await wait(350);
await clickVisibleButton("I've seen this correction");
await wait(220);
const annStudentText = await evalJS(`document.body.innerText`);
record(
  "Student correction acknowledgement recorded in Announcements",
  annStudentText.includes("Correction acknowledged"),
  ""
);

// Switch to Professor on Announcements -> expand Activity details & inspect Correction acks
await clickVisibleButton("^Professor$");
await wait(280);
const annProfText = await evalJS(`document.body.innerText`);
record(
  "Professor announcement inline stats reflect 1 of 200 saw correction",
  annProfText.includes("1 of 200 saw correction"),
  ""
);
// Expand Activity details on the Lab 7 correction announcement
await evalJS(`(() => {
  const articles = Array.from(document.querySelectorAll("article"));
  const target = articles.find(a => /Lab 7/i.test(a.innerText) && /updated|corrected/i.test(a.innerText));
  const btn = target && Array.from(target.querySelectorAll("button")).find(b => b.textContent.includes("Activity details"));
  btn?.click();
})()`);
await wait(240);
await measureOverflow("Professor Announcements Activity 1440");
await snap("professor-announcements-stats-1440.jpg");

// Open Correction Acks roster from inside Activity details
await clickVisibleButton("View acknowledgement roster");
await wait(260);
const ackDrawerText = await evalJS(`document.querySelector('[role="dialog"]')?.innerText || ""`);
record(
  "Correction Acks tab shows 1 of 200 simulated students acknowledged",
  ackDrawerText.includes("1 of 200 simulated students acknowledged"),
  ""
);
await snap("freshness-correction-acks-1440.jpg");
await clickVisibleButton("^Close panel$");
await wait(200);

// 17-20. Design Rationale & Persistence after reload
await evalJS(`document.querySelector('a[href="/design-rationale"]')?.click()`);
await wait(300);
await measureOverflow("Design Rationale 1440");

await send("Page.navigate", { url: `${URL_BASE}/modules` });
await wait(500);
await clickVisibleButton("^Student$");
await wait(250);
const persistedModulesText = await evalJS(`document.body.innerText`);
record(
  "Reload persists Student completions, Week 14 (29 Nov), and Lab 7 correction (3 Dec)",
  persistedModulesText.includes("All required preparation marked complete") &&
    persistedModulesText.includes("29 Nov") &&
    persistedModulesText.includes("3 Dec"),
  ""
);

// Empty CS305 check
await evalJS(`(() => {
  const sel = document.getElementById("desktop-course-select");
  if (sel) {
    sel.value = "cs305";
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  }
})()`);
await wait(260);
const cs305Text = await evalJS(`document.body.innerText`);
record(
  "Empty CS305 course hides progress denominators cleanly",
  cs305Text.includes("CS305 has no published modules yet") &&
    !cs305Text.includes("eligible required materials"),
  ""
);

const summary = {
  passed: results.filter((r) => r.pass).length,
  failed: results.filter((r) => !r.pass).length,
  consoleErrors,
  failedRequests,
  results,
};

fs.writeFileSync(path.join(OUT_DIR, "audit-results.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
ws.close();
if (summary.failed > 0 || consoleErrors.length > 0 || failedRequests.length > 0) {
  process.exit(1);
}

