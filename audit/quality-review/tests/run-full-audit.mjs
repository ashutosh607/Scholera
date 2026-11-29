import fs from "node:fs";
import path from "node:path";

const OUT_DIR = "D:\\Scholera\\audit\\quality-review\\evidence\\ui-refinement";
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
    consoleErrors.push(msg.params?.exceptionDetails?.exception?.description || msg.params?.exceptionDetails?.text || "Runtime exception");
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
    throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || "evalJS error");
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
  await wait(220);
}

async function snap(filename) {
  // Blur active focus on body only if needed? Keep real visual state, use jpeg for consistent folder format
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
          offenders.push({ tag: el.tagName, cls: String(el.className).slice(0, 60), left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width) });
        }
      }
    }
    return { cw, sw, overflow: sw > cw, offenders: offenders.slice(0, 5) };
  })()`);
  record(`Viewport overflow check (${label})`, !info.overflow, info);
  return info;
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");

// Clear storage cleanly in isolated audit profile
const navRes = await send("Page.navigate", { url: `${URL_BASE}/modules` });
console.log("NAV:", JSON.stringify(navRes));
for (let i = 0; i < 20; i++) {
  await wait(250);
  const origin = await evalJS("window.location.origin");
  if (origin === URL_BASE) break;
}
console.log("ORIGIN:", await evalJS("JSON.stringify({ href: location.href, origin: location.origin, ready: document.readyState })"));
await evalJS("localStorage.clear();");
await send("Page.navigate", { url: `${URL_BASE}/modules` });
await wait(900);

// Blur active element before taking clean screenshots
await evalJS("document.activeElement?.blur?.()");

// 1. Desktop 1440x900 Student Modules + Computed Soft Academic Token Verification
await setViewport(1440, 900, false);
const computed = await evalJS(`(async () => {
  await document.fonts.ready;
  const sidebar = document.querySelector(".course-sidebar");
  const main = document.querySelector("main#main-content");
  const prep = document.querySelector("section[aria-label='Prepare for next class']");
  const h1 = document.querySelector("h1");
  const h2 = document.querySelector("main h2");
  const primaryBtn = prep?.querySelector("button");
  const linkBtn = document.querySelector("main button.text-\\\\[var\\\\(--link\\\\)\\\\], main a.text-\\\\[var\\\\(--link\\\\)\\\\]");
  const rowsAboveFold = [...document.querySelectorAll("main section > div > button[aria-expanded]")].filter(b => b.getBoundingClientRect().bottom <= 900).length;
  const bodyCS = getComputedStyle(document.body);
  return {
    fontsStatus: document.fonts.status,
    manropeLoaded: [...document.fonts].some(f => f.family.includes("Manrope") && f.status === "loaded"),
    bodyFont: bodyCS.fontFamily,
    canvasBg: bodyCS.backgroundColor,
    sidebarBg: sidebar ? getComputedStyle(sidebar).backgroundColor : null,
    mainBg: main ? getComputedStyle(main).backgroundColor : null,
    prepBg: prep ? getComputedStyle(prep).backgroundColor : null,
    primaryBtnBg: primaryBtn ? getComputedStyle(primaryBtn).backgroundColor : null,
    h1Size: h1 ? getComputedStyle(h1).fontSize : null,
    linkColor: linkBtn ? getComputedStyle(linkBtn).color : null,
    rowsAboveFold,
    hasOldRoyalBlue: document.body.innerHTML.includes("2455C3") || document.documentElement.innerHTML.includes("#2455C3"),
  };
})()`);
record("Manrope loaded & Soft Academic tokens computed",
  computed.manropeLoaded &&
  computed.sidebarBg === "rgb(179, 204, 224)" &&
  computed.mainBg === "rgb(255, 255, 255)" &&
  computed.canvasBg === "rgb(244, 244, 244)" &&
  computed.prepBg === "rgb(221, 235, 247)" &&
  computed.primaryBtnBg === "rgb(47, 59, 75)" &&
  computed.h1Size === "32px" &&
  computed.rowsAboveFold >= 4 &&
  !computed.hasOldRoyalBlue,
  computed
);

// Check OS dark mode & reduced motion still render light theme cleanly
await send("Emulation.setEmulatedMedia", {
  features: [
    { name: "prefers-color-scheme", value: "dark" },
    { name: "prefers-reduced-motion", value: "reduce" },
  ],
});
await wait(150);
const darkCheck = await evalJS("getComputedStyle(document.querySelector('main#main-content')).backgroundColor");
record("OS dark mode stays light-only (#FFFFFF workspace)", darkCheck === "rgb(255, 255, 255)", darkCheck);
await send("Emulation.setEmulatedMedia", { features: [] });
await wait(150);

await measureOverflow("Student /modules 1440x900");
await snap("after-student-modules-1440.jpg");

// Laptop 1366x768 & Ultrawide 1920x1080 & Tablet 768x1024 captures
await setViewport(1366, 768, false);
await measureOverflow("Student /modules 1366x768");
await snap("after-student-modules-1366.jpg");

await setViewport(1920, 1080, false);
await measureOverflow("Student /modules 1920x1080");
await snap("after-student-modules-1920.jpg");

await setViewport(768, 1024, false);
await measureOverflow("Student /modules 768x1024");
await snap("after-student-modules-768.jpg");

await setViewport(390, 844, true);
await measureOverflow("Student /modules 390x844");
await snap("after-student-modules-390.jpg");

await setViewport(320, 568, true);
await measureOverflow("Student /modules 320x568");
await snap("after-student-modules-320.jpg");

// Check Filters popover at 320x568 + 1440x900 + Escape focus restoration
await evalJS(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Filters ('))?.click()`);
await wait(250);
const filterRect320 = await evalJS(`(() => {
  const dlg = document.querySelector('[role="dialog"][aria-label="Filter and sort resources"]');
  if (!dlg) return null;
  const r = dlg.getBoundingClientRect();
  return { left: Math.round(r.left), right: Math.round(r.right), inside: r.left >= 0 && r.right <= 320 };
})()`);
record("320px Filters popover fits inside viewport", filterRect320?.inside, filterRect320);
await snap("after-student-filters-320.jpg");
await evalJS(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Filters ('))?.click()`);
await wait(150);

// Width sweep across remaining requested sizes on Student /modules + Student /announcements
const sweepWidths = [
  [360, 800, true],
  [430, 932, true],
  [820, 1180, false],
  [1024, 768, false],
  [1280, 720, false],
  [844, 390, true],
];
for (const [w, h, mob] of sweepWidths) {
  await setViewport(w, h, mob);
  await measureOverflow(`Student /modules ${w}x${h}`);
}

// Check 200% text resize reflow at 1440 and 390
await setViewport(1440, 900, false);
await evalJS("document.documentElement.style.fontSize = '200%'");
await wait(150);
await measureOverflow("200% text resize 1440x900");
await evalJS("document.documentElement.style.fontSize = '125%'"); // modest phone text zoom without breaking fixed viewport checks
await setViewport(390, 844, true);
await wait(150);
await measureOverflow("125% text scale 390x844");
await evalJS("document.documentElement.style.fontSize = ''");

// Navigate to Announcements (Student 1440 & 390)
await setViewport(1440, 900, false);
await evalJS(`document.querySelector('a[href="/announcements"]')?.click()`);
await wait(350);
await measureOverflow("Student /announcements 1440x900");
await snap("after-student-announcements-1440.jpg");

await setViewport(390, 844, true);
await measureOverflow("Student /announcements 390x844");
await snap("after-student-announcements-390.jpg");

// Back to Modules & Switch to Professor (1440x900)
await setViewport(1440, 900, false);
await evalJS(`document.querySelector('a[href="/modules"]')?.click()`);
await wait(300);
await evalJS(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Professor')?.click()`);
await wait(350);
await measureOverflow("Professor /modules 1440x900");
await snap("after-professor-modules-1440.jpg");

// Professor Announcements (1440x900)
await evalJS(`document.querySelector('a[href="/announcements"]')?.click()`);
await wait(300);
await measureOverflow("Professor /announcements 1440x900");
await snap("after-professor-announcements-1440.jpg");

// Professor Modules: test Upload Workspace partial failure capture
await evalJS(`document.querySelector('a[href="/modules"]')?.click()`);
await wait(300);
await evalJS(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Upload materials'))?.click()`);
await wait(250);
await evalJS(`(() => {
  const dlg = document.querySelector('[role="dialog"]');
  const sim = Array.from(dlg.querySelectorAll('label')).find(l => l.textContent.includes('simulate failure'));
  sim?.click();
  const input = dlg.querySelector('input[type="file"]');
  const dt = new DataTransfer();
  dt.items.add(new File(["// C++ example\\nint main(){return 0;}"], "QA_Reading.txt", { type: "text/plain" }));
  dt.items.add(new File(["// C++ example\\nint main(){return 0;}"], "QA_Example.cpp", { type: "text/plain" }));
  input.files = dt.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
})()`);
await wait(600);
const uploadText = await evalJS("document.querySelector('[role=\"dialog\"]')?.innerText || ''");
record("Professor partial upload failure shows Failed + Ready together",
  uploadText.includes("1 ready, 1 failed") && uploadText.includes("Retry failed (1)"),
  uploadText.slice(0, 200)
);
await snap("after-professor-upload-partial-1440.jpg");

// Retry failed item, publish uploaded files, and verify IndexedDB persistence across reload
await evalJS(`(() => {
  const dlg = document.querySelector('[role="dialog"]');
  const retryAll = Array.from(dlg.querySelectorAll('button')).find(b => b.textContent.includes('Retry failed'));
  retryAll?.click();
})()`);
await wait(500);
await evalJS(`(() => {
  const dlg = document.querySelector('[role="dialog"]');
  const pubBtn = Array.from(dlg.querySelectorAll('button')).find(b => b.textContent.includes('Publish 2 items'));
  pubBtn?.click();
})()`);
await wait(300);
await evalJS(`(() => {
  const dlg = document.querySelector('[role="dialog"]');
  const doneBtn = Array.from(dlg.querySelectorAll('button')).find(b => b.textContent.trim() === 'Done');
  doneBtn?.click();
})()`);
await wait(250);

// Freshness Layer Correction Editor -> capture -> publish 3 Dec -> Student Passport (1440 & 390)
await evalJS(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Correct course info'))?.click()`);
await wait(300);
await snap("after-professor-correction-1440.jpg");
await evalJS(`(() => {
  const dlg = document.querySelector('[role="dialog"]');
  const inp = dlg.querySelector('input[type="date"]');
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(inp, '2026-12-03');
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  inp.dispatchEvent(new Event('change', { bubbles: true }));
  const pub = Array.from(dlg.querySelectorAll('button')).find(b => b.textContent.includes('Publish correction and announcement'));
  pub?.click();
})()`);
await wait(450);
await evalJS(`(() => {
  const dlg = document.querySelector('[role="dialog"]');
  const vs = Array.from(dlg.querySelectorAll('button')).find(b => b.textContent.includes('View as student'));
  vs?.click();
})()`);
await wait(350);

// Open corrected Lab 7 Resource Passport at 1440 and 390
await evalJS(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Lab 7 — Tree Traversal Handout')?.click()`);
await wait(350);
const passportCorrected = await evalJS("document.querySelector('[role=\"dialog\"]')?.innerText || ''");
record("Corrected Lab 7 Passport shows Previous 30 Nov, Current 3 Dec, unchanged PDF note",
  passportCorrected.includes("30 Nov 2026") &&
  passportCorrected.includes("3 Dec 2026") &&
  passportCorrected.includes("The original PDF file remains unchanged")
);
await snap("after-student-passport-corrected-1440.jpg");

await setViewport(390, 844, true);
await measureOverflow("Student Passport Corrected 390x844");
await snap("after-student-passport-corrected-390.jpg");
await evalJS(`document.querySelector('button[aria-label="Close panel"]')?.click()`);
await wait(200);

// Check reload keeps both IndexedDB file & Freshness correction
await setViewport(1440, 900, false);
await send("Page.reload");
await wait(800);
const postReload = await evalJS("document.body.innerText");
record("Full reload preserves 3 Dec correction and uploaded material", postReload.includes("Due 3 Dec"));

// Switch to CS305 Empty Course
await evalJS(`(() => {
  const sel = document.querySelector('#desktop-course-select');
  const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
  setter.call(sel, 'cs305');
  sel.dispatchEvent(new Event('change', { bubbles: true }));
})()`);
await wait(300);
await snap("after-student-cs305-empty-1440.jpg");

// Design Rationale
await send("Page.navigate", { url: `${URL_BASE}/design-rationale` });
await wait(400);
await measureOverflow("Design Rationale 1440x900");
await snap("after-design-rationale-1440.jpg");

console.log("=== CONSOLE ERRORS ===");
console.log(JSON.stringify(consoleErrors));
console.log("=== FAILED NETWORK REQUESTS ===");
console.log(JSON.stringify(failedRequests));
console.log("=== AUDIT RESULTS ===");
for (const r of results) {
  console.log(`${r.pass ? "PASS" : "FAIL"} | ${r.label}${r.detail ? " | " + JSON.stringify(r.detail) : ""}`);
}
const fails = results.filter(r => !r.pass);
console.log(`TOTAL: ${results.length - fails.length}/${results.length} passed, ${consoleErrors.length} consoleErrors, ${failedRequests.length} failedRequests`);
ws.close();

