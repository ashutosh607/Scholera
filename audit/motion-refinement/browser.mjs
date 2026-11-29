import fs from "node:fs";
import path from "node:path";

const OUT_DIR = "D:\\Scholera\\audit\\motion-refinement\\evidence";
fs.mkdirSync(OUT_DIR, { recursive: true });
const URL_BASE = "http://127.0.0.1:4189";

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


await setViewport(1440,900,false);await send('Page.navigate',{url:URL_BASE+'/modules'});await wait(700);await evalJS('localStorage.clear()');await send('Page.reload');await wait(100);
console.log('early',await evalJS(`[...document.querySelectorAll('[data-animated-number]')].slice(-8).map(e=>({target:e.dataset.animatedNumber,display:e.querySelector('[data-display]')?.dataset.display}))`));
await wait(1200);console.log('body',await evalJS('document.body.innerText.slice(0,4500)'));await snap('motion-student-1440.jpg');
console.log('module',await evalJS(`[...document.querySelectorAll('button[aria-controls^="module-panel"]')].slice(0,3).map(e=>({name:e.innerText,id:e.id,panel:e.getAttribute('aria-controls')}))`));
console.log('errors',consoleErrors);ws.close();
