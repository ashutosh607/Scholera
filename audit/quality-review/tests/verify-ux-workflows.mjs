import fs from "node:fs";
import path from "node:path";

const OUT_DIR = "D:\\Scholera\\audit\\quality-review\\evidence\\ux-refinement";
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
          offenders.push({ tag: el.tagName, cls: String(el.className).slice(0, 60), left: Math.round(r.left), right: Math.round(r.right) });
        }
      }
    }
    return { cw, sw, overflow: sw > cw, offenders: offenders.slice(0, 5) };
  })()`);
  record(`Zero horizontal overflow (${label})`, !info.overflow, JSON.stringify(info));
}

async function clickVisibleButton(textRegexSource, scopeSelector = "document") {
  return evalJS(`(() => {
    const rx = new RegExp(${JSON.stringify(textRegexSource)}, "i");
    const root = ${scopeSelector === "document" ? "document" : `document.querySelector(${JSON.stringify(scopeSelector)}) || document`};
    const btns = Array.from(root.querySelectorAll("button, [role='menuitem'], [role='tab'], summary"));
    const target = btns.find((b) => {
      const r = b.getBoundingClientRect();
      const txt = (b.textContent || "").trim();
      const aria = b.getAttribute("aria-label") || "";
      return r.width > 0 && r.height > 0 && (rx.test(txt) || rx.test(aria));
    });
    if (!target) return false;
    target.scrollIntoView({ block: "center" });
    target.click();
    return (target.textContent || target.getAttribute("aria-label") || "").trim();
  })()`);
}

async function setInputValue(selector, val) {
  return evalJS(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    const proto = el.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
    setter.call(el, ${JSON.stringify(val)});
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  })()`);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("DOM.enable");

// 1. Fresh Student Modules -> verify automatic Group by type sections in Week 08
await setViewport(1440, 900, false);
await send("Page.navigate", { url: `${URL_BASE}/modules` });
await wait(600);
await evalJS(`localStorage.clear();`);
await send("Page.reload");
await wait(600);

async function openMaterialSections() {
  return evalJS(`(() => {
    const btns = Array.from(document.querySelectorAll("button.material-section-trigger[aria-expanded='false']"));
    btns.forEach((b) => b.click());
    return btns.length;
  })()`);
}

await evalJS(`document.getElementById("module-panel-mod-cs201-08")?.scrollIntoView({ block: "start" })`);
await wait(240);
const w8CollapsedText = await evalJS(`document.getElementById("module-panel-mod-cs201-08")?.innerText || ""`);
const w8ClosedCheck = await evalJS(`(() => {
  const mod = document.getElementById("module-panel-mod-cs201-08");
  const triggers = mod ? Array.from(mod.querySelectorAll("button.material-section-trigger")) : [];
  return triggers.length >= 4 && triggers.every((t) => t.getAttribute("aria-expanded") === "false");
})()`);
record(
  "Expanded Week 08 defaults to collapsed Group by type MaterialSections cleanly",
  w8ClosedCheck &&
    w8CollapsedText.includes("PDF documents") &&
    w8CollapsedText.includes("Documents") &&
    w8CollapsedText.includes("Videos") &&
    w8CollapsedText.includes("Code"),
  ""
);
await snap("student-sections-collapsed-1440.jpg");

// Open PDF documents & Documents sections for multi-viewport visual & overflow audit
await clickVisibleButton("^PDF documents", "#module-panel-mod-cs201-08");
await wait(180);
await measureOverflow("Student Grouped W8 1440");
await snap("student-grouped-w8-1440.jpg");

// Multi-viewport responsive check on Week 08 grouped view
for (const [w, h, mob] of [
  [1920, 1080, false],
  [1024, 768, false],
  [768, 1024, true],
  [390, 844, true],
  [320, 640, true],
]) {
  await setViewport(w, h, mob);
  await measureOverflow(`Grouped W8 ${w}x${h}`);
  if (w === 390) await snap("student-grouped-w8-390.jpg");
  if (w === 320) await snap("student-grouped-w8-320.jpg");
}
await setViewport(1440, 900, false);

// Toggle Learning order <-> Group by type
await clickVisibleButton("^Learning order$", "#module-panel-mod-cs201-08");
await wait(160);
const w8OrderText = await evalJS(`document.getElementById("module-panel-mod-cs201-08")?.innerText || ""`);
record("Learning order hides file-type section headers cleanly", !w8OrderText.includes("PDF documents"), "");
await clickVisibleButton("^Group by type$", "#module-panel-mod-cs201-08");
await wait(160);

// 2. Prep Pack Checklist Drawer
await clickVisibleButton("Preparation checklist|View preparation");
await wait(260);
const prepDrawerText = await evalJS(`document.querySelector('[role="dialog"]')?.innerText || ""`);
record(
  "PrepPackDrawer explains curated lecture pack vs complete modules",
  prepDrawerText.includes("A preparation pack selects key materials") &&
    prepDrawerText.includes("Required preparation"),
  ""
);
await measureOverflow("Prep Pack Drawer 1440");
await snap("student-prep-checklist-1440.jpg");
await clickVisibleButton("^Close panel$");
await wait(200);

// 3. Professor Upload with File-Type Sectioning -> Publish -> Auto-created Sections
await clickVisibleButton("^Professor$");
await wait(240);
await clickVisibleButton("Upload materials");
await wait(240);

const doc = await send("DOM.getDocument");
const fileInput = await send("DOM.querySelector", {
  nodeId: doc.root.nodeId,
  selector: 'input[type="file"]',
});
await send("DOM.setFileInputFiles", {
  nodeId: fileInput.nodeId,
  files: [
    path.join(OUT_DIR, "Sample_Study_Guide.docx"),
    path.join(OUT_DIR, "Week08_Traversal.ipynb"),
  ],
});
await wait(500);
await setInputValue("#upload-dest-mod", "mod-cs201-08");
await wait(120);
await clickVisibleButton("Apply destination to all queued files", '[role="dialog"]');
await wait(150);

const uploadQueueText = await evalJS(`document.querySelector('[role="dialog"]')?.innerText || ""`);
record(
  "Upload queue previews file-type sections and separate Academic Purpose",
  uploadQueueText.includes("Section: Documents") &&
    uploadQueueText.includes("Section: Code") &&
    uploadQueueText.includes("Academic purpose"),
  ""
);
await snap("professor-upload-sections-1440.jpg");

await clickVisibleButton("Publish 2 items", '[role="dialog"]');
await wait(350);
await clickVisibleButton("View as student", '[role="dialog"]');
await wait(280);

await evalJS(`document.getElementById("module-panel-mod-cs201-08")?.scrollIntoView({ block: "start" })`);
await wait(240);
await openMaterialSections();
await wait(180);
const w8AfterUpload = await evalJS(`document.getElementById("module-panel-mod-cs201-08")?.innerText || ""`);
record(
  "Uploaded .docx and .ipynb automatically appear inside Documents and Code sections with upload date and time",
  w8AfterUpload.includes("Documents") &&
    w8AfterUpload.includes("Sample Study Guide") &&
    w8AfterUpload.includes("Code") &&
    w8AfterUpload.includes("Week08 Traversal") &&
    /Uploaded \d{1,2} [A-Z][a-z]{2}, \d{1,2}:\d{2} (?:AM|PM)/.test(w8AfterUpload),
  ""
);
await snap("student-after-upload-sections-1440.jpg");

// 4. Professor Create/Edit Preparation Pack Modal
await clickVisibleButton("^Professor$");
await wait(240);
await clickVisibleButton("Edit preparation pack|Create preparation pack");
await wait(260);
const prepEditorText = await evalJS(`document.querySelector('[role="dialog"]')?.innerText || ""`);
record(
  "PrepPackEditorModal supports required/optional curation & student preview",
  prepEditorText.includes("Select learning materials") &&
    prepEditorText.includes("Preview as student"),
  ""
);
await snap("professor-prep-pack-editor-1440.jpg");
await clickVisibleButton("^Cancel$", '[role="dialog"]');
await wait(200);

// 5. Universal Freshness Layer: Add deadline to AVL Tree Lecture Notes -> Publish revision 2 -> What's new Changelog
await openMaterialSections();
await wait(160);
await clickVisibleButton("More actions for AVL Tree Lecture Notes");
await wait(150);
await clickVisibleButton("Add deadline");
await wait(240);
await setInputValue("#add-fact-value", "2026-12-12");
await wait(120);
await snap("professor-add-deadline-1440.jpg");
await clickVisibleButton("Save course information", '[role="dialog"]');
await wait(240);

await clickVisibleButton("Edit deadline for AVL Tree Lecture Notes");
await wait(240);
await setInputValue("#correction-new-date", "2026-12-14");
await wait(120);
await clickVisibleButton("Publish correction and announcement", '[role="dialog"]');
await wait(350);
await clickVisibleButton("View as student", '[role="dialog"]');
await wait(280);

await clickVisibleButton("What's new");
await wait(260);
const whatsNewText = await evalJS(`document.body.innerText`);
record(
  "What's new displays structured Personal changelog for non-seeded fact corrections",
  whatsNewText.includes("Personal changelog") && whatsNewText.includes("12 Dec 2026 → 14 Dec 2026"),
  ""
);
await snap("student-whats-new-changelog-1440.jpg");

// 6. Announcements Composer Search & Mobile Filter Helper Text
await clickVisibleButton("^Professor$");
await wait(200);
await evalJS(`document.querySelector('a[href="/announcements"]')?.click()`);
await wait(300);
await clickVisibleButton("New announcement");
await wait(240);
const annComposerText = await evalJS(`document.querySelector('[role="dialog"]')?.innerText || ""`);
record(
  "Announcement composer includes searchable material picker & Prep Pack selector",
  annComposerText.includes("Students can open the selected materials directly") &&
    annComposerText.includes("Link a published Preparation Pack"),
  ""
);
await snap("announcements-composer-search-1440.jpg");
await clickVisibleButton("^Cancel$", '[role="dialog"]');
await wait(180);

await clickVisibleButton("^Student$");
await wait(220);
await setViewport(390, 844, true);
await measureOverflow("Announcements Mobile 390x844");
await snap("announcements-filters-390.jpg");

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

