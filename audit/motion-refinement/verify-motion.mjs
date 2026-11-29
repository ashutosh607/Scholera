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



const captures=[];const notes=[];
await setViewport(1440,900,false);await send('Page.navigate',{url:URL_BASE+'/modules'});await wait(300);await evalJS('localStorage.clear()');await send('Page.reload');await wait(120);await evalJS(`document.querySelector('[data-animated-number="56"]')?.scrollIntoView({block:'center'})`);await wait(80);
const nums=()=>evalJS(`[...document.querySelectorAll('[data-animated-number]')].map(e=>({target:Number(e.dataset.animatedNumber),display:parseFloat(e.querySelector('[data-display]')?.dataset.display)}))`);
const early=await nums();await wait(1100);const final=await nums();record('Numbers reveal from below final values',early.some(n=>n.target>2&&n.display<n.target),early);record('Numbers reach exact real values',final.every(n=>n.target===n.display),final);
await evalJS(`window.qaSidebar=document.querySelector('.course-sidebar');document.getElementById('module-trigger-mod-cs201-02').click()`);await wait(80);
const h=()=>evalJS(`document.getElementById('module-panel-mod-cs201-02')?.getBoundingClientRect().height||0`);const opening=await h();await snap('accordion-opening.jpg');await wait(400);const expanded=await h();record('Module has measured intermediate opening height',opening>0&&opening<expanded,{opening,expanded});
await evalJS(`document.getElementById('module-trigger-mod-cs201-02').click()`);await wait(65);const closing=await h();await wait(350);record('Module exits before unmounting',closing>0&&closing<expanded&&(await h())===0,{closing,expanded});
await evalJS(`(()=>{const b=document.getElementById('module-trigger-mod-cs201-02');b.click();setTimeout(()=>b.click(),30);setTimeout(()=>b.click(),60);setTimeout(()=>b.click(),90);setTimeout(()=>b.click(),120)})()`);await wait(600);record('Rapid toggle settles open with visible overflow',await evalJS(`(()=>{const p=document.getElementById('module-panel-mod-cs201-02');return !!p&&p.style.overflow==='visible'&&document.getElementById('module-trigger-mod-cs201-02').getAttribute('aria-expanded')==='true'})()`));
await clickVisibleButton('^PDF documents','#module-panel-mod-cs201-02');await wait(75);await snap('nested-opening.jpg');await wait(400);record('Nested material section expands',await evalJS(`document.querySelector('#module-panel-mod-cs201-02 .material-section-trigger')?.getAttribute('aria-expanded')==='true'`));
await evalJS(`window.qaFrames=[];window.qaFrameActive=true;let last=performance.now();function frame(t){window.qaFrames.push(t-last);last=t;if(window.qaFrameActive)requestAnimationFrame(frame)}requestAnimationFrame(frame)`);
await clickVisibleButton('^Expand all$');await wait(800);await evalJS(`window.qaFrameActive=false`);const frames=await evalJS('window.qaFrames');notes.push({name:'Expand all frame intervals, local Chrome, not 60fps guarantee',count:frames.length,maxMs:Math.max(...frames),over33ms:frames.filter(x=>x>33).length});record('Expand All exposes 15 module regions',await evalJS(`document.querySelectorAll('[id^="module-panel-mod-"]').length===15`));await clickVisibleButton('^Collapse all$');await wait(400);record('Collapse All removes module bodies',await evalJS(`document.querySelectorAll('[id^="module-panel-mod-"]').length===0`));
await evalJS(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>/Continue preparation|View preparation/.test(b.textContent));b.focus();window.qaTrigger=b;b.click()})()`);await wait(100);record('Dialog immediately owns focus',await evalJS(`!!document.activeElement.closest('[role="dialog"]')`));await snap('drawer-opening.jpg');await wait(250);await clickVisibleButton('^Mark complete$', '[role="dialog"]');await wait(80);const changing=await nums();record('Completion retargets displayed count without zero reset',changing.some(n=>n.target===2&&n.display>0),changing);await wait(950);record('Completion updates real progress denominator',await evalJS(`document.querySelector('[role="progressbar"][aria-label="Course required materials progress"]')?.getAttribute('aria-valuenow')==='2'`));for(let i=0;i<18;i++)await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',windowsVirtualKeyCode:9});record('Focus stays in dialog during tab cycle',await evalJS(`!!document.activeElement.closest('[role="dialog"]')`));await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',windowsVirtualKeyCode:27});await wait(30);record('Closed overlay is inaccessible and focus restored immediately',await evalJS(`!document.querySelector('[role="dialog"]')&&document.activeElement===window.qaTrigger`));await wait(300);record('Exit snapshots cleaned up',await evalJS(`document.querySelectorAll('[data-motion-exit]').length===0`));
await clickVisibleButton('^Professor$');await wait(300);await clickVisibleButton('View student progress');await wait(1100);const chart=await evalJS(`(()=>{const svg=document.querySelector('svg:has([data-motion-arc])');if(!svg)return null;const arcs=[...svg.querySelectorAll('[data-motion-arc]')];return{label:svg.getAttribute('aria-label'),sum:arcs.reduce((s,e)=>s+parseFloat(e.getAttribute('stroke-dasharray')),0),circumference:2*Math.PI*Number(arcs[0].getAttribute('r')),offsets:arcs.map(e=>Number(e.getAttribute('stroke-dashoffset')))}})()`);record('Donut segments preserve complete proportions',chart&&Math.abs(chart.sum-chart.circumference)<.05,chart);await snap('professor-chart-final.jpg');await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',windowsVirtualKeyCode:27});await wait(250);
await clickVisibleButton('^Current course$');await wait(60);record('Course dropdown uses entrance animation',await evalJS(`!!document.querySelector('[role="listbox"]')`));await evalJS(`(()=>{const li=[...document.querySelectorAll('[role="option"]')].find(e=>e.innerText.includes('CS305'));li.click()})()`);await wait(350);record('Course switch removes previous course content',await evalJS(`document.querySelector('main').innerText.includes('Computer Networks')&&!document.querySelector('main').innerText.includes('AVL Trees')`));await clickVisibleButton('^Current course$');await wait(180);await evalJS(`[...document.querySelectorAll('[role="option"]')].find(e=>e.innerText.includes('CS201')).click()`);await wait(350);
await evalJS(`document.querySelector('a[href="/announcements"]').click()`);await wait(350);record('Route transition preserves sidebar DOM',await evalJS(`window.qaSidebar===document.querySelector('.course-sidebar')`));await evalJS('history.back()');await wait(350);record('Browser back returns to modules',await evalJS(`location.pathname==='/modules'`));await evalJS('history.forward()');await wait(350);record('Browser forward returns to announcements',await evalJS(`location.pathname==='/announcements'`));
for(const role of ['Student','Professor']){
 await setViewport(1440,900,false);await clickVisibleButton('^'+role+'$');await wait(250);
 for(const route of ['modules','announcements','clarifications']){
  await send('Page.navigate',{url:URL_BASE+'/'+route});await wait(450);
  for(const [w,height] of [[320,740],[768,1024],[1366,768],[1440,900]]){await setViewport(w,height,w<500);await measureOverflow(role+' '+route+' '+w);await snap(role.toLowerCase()+'-'+route+'-'+w+'.jpg');}
 }
}
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await send('Page.navigate',{url:URL_BASE+'/modules'});await wait(250);await clickVisibleButton('^Student$');await wait(80);const reducedNums=await nums();record('Reduced motion shows final counters immediately',reducedNums.every(n=>n.target===n.display),reducedNums);await evalJS(`document.getElementById('module-trigger-mod-cs201-02').click()`);await wait(40);const reducedHeight=await h();await wait(300);record('Reduced motion accordion settles without prolonged interpolation',Math.abs(reducedHeight-await h())<1,{reducedHeight,final:await h()});
await send('Emulation.setEmulatedMedia',{features:[]});
const summary={source:'738ab9b plus working snapshot + isolated motion changes',results,passed:results.filter(r=>r.pass).length,failed:results.filter(r=>!r.pass).length,consoleErrors,failedRequests,notes,captures};fs.writeFileSync(path.join(OUT_DIR,'motion-results.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));ws.close();if(summary.failed||consoleErrors.length)process.exitCode=1;

