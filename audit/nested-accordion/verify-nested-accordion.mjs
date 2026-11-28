import fs from "node:fs";
import path from "node:path";

const OUT_DIR = "D:\\Scholera\\audit\\nested-accordion";
fs.mkdirSync(OUT_DIR, { recursive: true });
const URL_BASE = "http://127.0.0.1:4175";

const pages = await (await fetch("http://127.0.0.1:9231/json")).json();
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
  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 90 });
  fs.writeFileSync(path.join(OUT_DIR, filename), Buffer.from(data, "base64"));
}

function record(label, pass, detail = "") {
  results.push({ label, pass: Boolean(pass), detail });
}

async function measureOverflow(label) {
  const info = await evalJS(`(() => {
    const doc = document.documentElement;
    return {
      cw: doc.clientWidth,
      sw: doc.scrollWidth,
      overflow: doc.scrollWidth > doc.clientWidth
    };
  })()`);
  record(`Zero horizontal overflow (${label})`, !info.overflow, JSON.stringify(info));
}

async function clickVisibleButton(textRegexSource) {
  return evalJS(`(() => {
    const rx = new RegExp(${JSON.stringify(textRegexSource)}, "i");
    const btns = Array.from(document.querySelectorAll("button"));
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

// Load fresh CS201 at 1440x900
await setViewport(1440, 900, false);
await send("Page.navigate", { url: `${URL_BASE}/modules` });
await wait(550);
await evalJS(`localStorage.clear();`);
await send("Page.reload");
await wait(600);

// Scroll Week 08 expanded header + Start Here + Learning materials cleanly into view
await evalJS(`document.getElementById("module-trigger-mod-cs201-08")?.scrollIntoView({ block: "start" });`);
await wait(240);

// Check styles & structure on expanded Week 08
const domCheck = await evalJS(`(() => {
  const trigger = document.getElementById("module-trigger-mod-cs201-08");
  const panel = document.getElementById("module-panel-mod-cs201-08");
  const section = trigger?.closest("section");
  const headerBar = trigger?.parentElement;
  const numTile = trigger?.querySelector("span");
  const headerBg = headerBar ? getComputedStyle(headerBar).backgroundColor : "";
  const panelBg = panel ? getComputedStyle(panel).backgroundColor : "";
  const tileBg = numTile ? getComputedStyle(numTile).backgroundColor : "";
  const hasStartHere = panel?.innerText.includes("Start here");
  const hasLearningMaterials = panel?.innerText.includes("Learning materials");
  const hasBottomCollapse = panel?.innerText.includes("Collapse module");
  const nestedCardsCount = panel?.querySelectorAll("div.rounded-\\\\[var\\\\(--radius-md\\\\)\\\\]").length || 0;
  return {
    ariaExpanded: trigger?.getAttribute("aria-expanded"),
    ariaControls: trigger?.getAttribute("aria-controls"),
    headerBg,
    panelBg,
    tileBg,
    hasStartHere,
    hasLearningMaterials,
    hasBottomCollapse,
    hasSection: Boolean(section),
  };
})()`);
record(
  "Expanded Week 08 has Mist Blue header, #F6F9FC body, Slate Navy tile, Start here, Learning materials, and Collapse module",
  domCheck.ariaExpanded === "true" &&
    domCheck.ariaControls === "module-panel-mod-cs201-08" &&
    domCheck.headerBg === "rgb(221, 235, 247)" &&
    domCheck.panelBg === "rgb(246, 249, 252)" &&
    domCheck.tileBg === "rgb(47, 59, 75)" &&
    domCheck.hasStartHere &&
    domCheck.hasLearningMaterials &&
    domCheck.hasBottomCollapse,
  JSON.stringify(domCheck)
);

await snap("student-expanded-w8-top-1440.jpg");

// Scroll down inside Week 08 to inspect Lab 7 + bottom Collapse module button
await evalJS(`document.getElementById("module-panel-mod-cs201-08")?.lastElementChild?.scrollIntoView({ block: "end" });`);
await wait(220);
await snap("student-expanded-w8-bottom-1440.jpg");

// Test bottom Collapse module interaction (closes Week 08 cleanly)
await clickVisibleButton("^Collapse module$");
await wait(240);
const collapsedAfterBottom = await evalJS(`document.getElementById("module-trigger-mod-cs201-08")?.getAttribute("aria-expanded")`);
record("Bottom Collapse module button closes accordion cleanly", collapsedAfterBottom === "false", collapsedAfterBottom);

// Re-expand Week 08 cleanly
await evalJS(`document.getElementById("module-trigger-mod-cs201-08")?.click();`);
await wait(220);
await evalJS(`document.getElementById("module-trigger-mod-cs201-08")?.scrollIntoView({ block: "start" });`);
await wait(200);

// Switch to Professor view and publish Lab 7 correction (30 Nov -> 3 Dec) so corrected nested notice renders!
await clickVisibleButton("^Professor$");
await wait(260);
await measureOverflow("Professor expanded W8 1440");
await evalJS(`document.getElementById("module-trigger-mod-cs201-08")?.scrollIntoView({ block: "start" });`);
await wait(220);
await snap("professor-expanded-w8-1440.jpg");

// Trigger Lab 7 correction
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
await clickVisibleButton("Publish correction and announcement");
await wait(450);
await clickVisibleButton("^Done$");
await wait(240);

// Switch back to Student to inspect Week 08 with amber correction bar inside Lab 7 card!
await clickVisibleButton("^Student$");
await wait(260);
await evalJS(`document.getElementById("module-trigger-mod-cs201-08")?.scrollIntoView({ block: "start" });`);
await wait(220);
const lab7InsideW8 = await evalJS(`(() => {
  const panel = document.getElementById("module-panel-mod-cs201-08");
  return panel?.innerText.includes("Corrected") && panel?.innerText.includes("Due 3 Dec");
})()`);
record("Lab 7 amber correction bar renders inside nested Week 08 card", lab7InsideW8, "");
await snap("student-expanded-w8-corrected-1440.jpg");

// Test responsive widths on expanded Week 08 with correction: 1920, 1024, 768, 390, 320
for (const [w, h, mob, snapName] of [
  [1920, 1080, false, null],
  [1024, 768, false, "student-expanded-w8-1024.jpg"],
  [768, 1024, true, "student-expanded-w8-768.jpg"],
  [390, 844, true, "student-expanded-w8-390.jpg"],
  [320, 640, true, "student-expanded-w8-320.jpg"],
]) {
  await setViewport(w, h, mob);
  await evalJS(`document.getElementById("module-trigger-mod-cs201-08")?.scrollIntoView({ block: "start" });`);
  await wait(240);
  await measureOverflow(`Expanded W8 ${w}x${h}`);
  if (snapName) await snap(snapName);
}

// Check Professor on 390px and 320px mobile expanded Week 08
await setViewport(390, 844, true);
await clickVisibleButton("^Prof$");
await wait(240);
await evalJS(`document.getElementById("module-trigger-mod-cs201-08")?.scrollIntoView({ block: "start" });`);
await wait(220);
await measureOverflow("Professor expanded W8 390x844");
await snap("professor-expanded-w8-390.jpg");

await setViewport(320, 640, true);
await evalJS(`document.getElementById("module-trigger-mod-cs201-08")?.scrollIntoView({ block: "start" });`);
await wait(220);
await measureOverflow("Professor expanded W8 320x640");
await snap("professor-expanded-w8-320.jpg");

// Create empty module in Professor view to verify nested empty state inside expanded card
await setViewport(1440, 900, false);
await clickVisibleButton("Add module");
await wait(200);
await evalJS(`(() => {
  const inp = document.getElementById("mod-title");
  if (inp) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(inp, "Week 16 — Capstone Review");
    inp.dispatchEvent(new Event("input", { bubbles: true }));
    inp.dispatchEvent(new Event("change", { bubbles: true }));
  }
})()`);
await clickVisibleButton("Create module");
await wait(260);
const emptyModText = await evalJS(`document.body.innerText`);
record(
  "Newly created empty module shows nested empty child message & Upload first file",
  emptyModText.includes("This module has no materials yet.") &&
    emptyModText.includes("Upload first file"),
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
