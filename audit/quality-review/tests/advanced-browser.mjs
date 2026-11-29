import fs from "node:fs";
import path from "node:path";

const OUT_DIR = "D:\\Scholera\\audit\\quality-review\\evidence\\advanced";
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



const baseline='ad5864db5af242b003a904c61e9e1746ba76087b';
const metrics=[];
const widths=[320,360,390,430,768,820,1024,1280,1366,1440,1920];
await setViewport(1440,900,false);
await send('Page.navigate',{url:URL_BASE+'/modules'}); await wait(400);
await evalJS('localStorage.clear()'); await send('Page.reload'); await wait(700);
async function inspect(label){
 const info=await evalJS(`(()=>{const visible=e=>!!(e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');const els=[...document.querySelectorAll('button,a,input,select,textarea')].filter(visible);return {label:${JSON.stringify(label)},width:innerWidth,scrollWidth:document.documentElement.scrollWidth,headings:[...document.querySelectorAll('h1,h2,h3')].filter(visible).map(e=>({tag:e.tagName,text:e.innerText})),unnamed:els.filter(e=>!(e.getAttribute('aria-label')||e.textContent.trim()||e.labels?.length||e.getAttribute('aria-labelledby')||e.title)).map(e=>({tag:e.tagName,id:e.id})),smallTargets:els.filter(e=>{const r=e.getBoundingClientRect();return r.width<24||r.height<24}).map(e=>({name:e.getAttribute('aria-label')||e.innerText,tag:e.tagName,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height})),font:getComputedStyle(document.body).fontFamily,loadedManrope:[...document.fonts].some(f=>f.family.includes('Manrope')&&f.status==='loaded'),tokens:['--powder','--ink','--canvas','--mist'].map(k=>[k,getComputedStyle(document.documentElement).getPropertyValue(k)])}})()`);
 metrics.push(info); record('No horizontal overflow '+label, info.scrollWidth<=info.width, info);return info;
}
for (const role of ['Student','Professor']){
 await setViewport(1440,900,false);await clickVisibleButton('^'+role+'$');await wait(180);
 for(const route of ['modules','announcements']){
  await send('Page.navigate',{url:URL_BASE+'/'+route});await wait(350);
  for(const w of widths){await setViewport(w,w<500?844:900,w<500);await inspect(role+' '+route+' '+w);await snap(role.toLowerCase()+'-'+route+'-'+w+'.jpg');}
  await setViewport(844,390,true);await inspect(role+' '+route+' landscape');
 }
}
await setViewport(1440,650,false);await send('Page.navigate',{url:URL_BASE+'/modules'});await wait(300);await clickVisibleButton('^Student$');await wait(150);
await evalJS(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>/Preparation checklist/.test(b.textContent));b.focus();window.qaTrigger=b;b.click()})()`);await wait(200);
record('Dialog receives keyboard focus',await evalJS(`!!document.activeElement.closest('[role="dialog"]')`));
for(let i=0;i<30;i++) await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
record('Dialog tab cycle remains inside',await evalJS(`!!document.activeElement.closest('[role="dialog"]')`));
await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await wait(180);
record('Escape closes dialog and restores initiating focus',await evalJS(`!document.querySelector('[role="dialog"]')&&document.activeElement===window.qaTrigger`));
await setInputValue('#course-search','Lab 7');await wait(200);await clickVisibleButton('^Lab 7 — Tree Traversal Handout$');await wait(200);
record('Search reaches Lab 7 resource details',await evalJS(`!!document.querySelector('[role="dialog"]')&&document.querySelector('[role="dialog"]').innerText.includes('Lab 7')`));
await setViewport(320,640,true);await inspect('Passport 320');await snap('passport-320.jpg');
await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',windowsVirtualKeyCode:27});await wait(100);
await setViewport(640,450,false);await evalJS(`document.documentElement.style.fontSize='200%'`);await inspect('Text resize 200 percent 640');await snap('text-resize-200.jpg');await evalJS(`document.documentElement.style.fontSize=''`);
await setViewport(1440,900,false);await setInputValue('#course-search','');await clickVisibleButton('^Professor$');await wait(200);await clickVisibleButton('Upload materials');await wait(200);
const doc=await send('DOM.getDocument');const inp=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'input[type="file"]'});
const original=path.join(OUT_DIR,'QA_integrity_original.txt');const replacement=path.join(OUT_DIR,'QA_integrity_replacement.txt');fs.writeFileSync(original,'QUALITY ORIGINAL BYTES 123');fs.writeFileSync(replacement,'QUALITY REPLACEMENT BYTES 456');
await send('DOM.setFileInputFiles',{nodeId:inp.nodeId,files:[original]});await wait(50);await snap('upload-in-progress.jpg');await wait(400);await clickVisibleButton('Publish 1 item');await wait(250);await clickVisibleButton('Done');await wait(200);
const id=await evalJS(`JSON.parse(localStorage.getItem('scholera_courseflow_v1')).resources.find(r=>r.originalFilename==='QA_integrity_original.txt')?.id`);
record('Real file published',!!id,id);
const blobText=async()=>evalJS(`new Promise((resolve,reject)=>{const q=indexedDB.open('scholera_courseflow_files');q.onsuccess=()=>{const t=q.result.transaction('blobs').objectStore('blobs').get(${JSON.stringify(id)});t.onsuccess=async()=>resolve(t.result?await t.result.text():null);t.onerror=()=>reject(t.error)}})`);
record('IndexedDB stores exact selected bytes',await blobText()==='QUALITY ORIGINAL BYTES 123');
await send('Page.reload');await wait(350);record('File bytes survive refresh',await blobText()==='QUALITY ORIGINAL BYTES 123');
await setInputValue('#course-search','QA integrity original');await wait(200);await clickVisibleButton('More actions for QA integrity original');await wait(150);await clickVisibleButton('Replace file');await wait(200);
console.log('replaceDialog',await evalJS(`document.querySelector('[role="dialog"]')?.innerText`));
if(await evalJS(`!!document.getElementById('replace-file-input')`)){
 const d=await send('DOM.getDocument');const f=await send('DOM.querySelector',{nodeId:d.root.nodeId,selector:'#replace-file-input'});await send('DOM.setFileInputFiles',{nodeId:f.nodeId,files:[replacement]});await wait(100);
 await evalJS(`window.qaSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('QA quota failure','QuotaExceededError')}`);
 await clickVisibleButton('Publish Version 2', '[role="dialog"]');await wait(400);
 const outcome={bytes:await blobText(),version:await evalJS(`JSON.parse(localStorage.getItem('scholera_courseflow_v1')).resources.find(r=>r.id===${JSON.stringify(id)}).version`),alert:await evalJS(`document.querySelector('[role="alert"]')?.textContent`)};
 record('Quota failure reached application error state',Boolean(outcome.alert?.includes('Unable to save')),outcome);
 record('QR-D02 failed replacement retains original file bytes',outcome.bytes==='QUALITY ORIGINAL BYTES 123',outcome);await snap('replacement-quota-failure.jpg');await evalJS(`Storage.prototype.setItem=window.qaSetItem`);
}else record('Replacement quota probe reached dialog',false,'Selector did not reach dialog; not product verdict');
await send('Page.reload');await wait(250);
await send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:100000});await send('Emulation.setCPUThrottlingRate',{rate:4});await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Page.navigate',{url:URL_BASE+'/modules'});await wait(4500);
const perf=await evalJS(`({navigation:performance.getEntriesByType('navigation').map(e=>({duration:e.duration,domContentLoaded:e.domContentLoadedEventEnd,load:e.loadEventEnd,transferSize:e.transferSize})),paint:performance.getEntriesByType('paint').map(e=>({name:e.name,startTime:e.startTime})),body:document.body.innerText.slice(0,150)})`);
await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await send('Emulation.setCPUThrottlingRate',{rate:1});await send('Network.setCacheDisabled',{cacheDisabled:false});
fs.writeFileSync(path.join(OUT_DIR,'advanced-results.json'),JSON.stringify({baseline,browser:await (await fetch('http://127.0.0.1:9247/json/version')).json(),results,metrics,perf,consoleErrors,failedRequests},null,2));
console.log(JSON.stringify({passed:results.filter(r=>r.pass).length,failed:results.filter(r=>!r.pass),perf,consoleErrors,failedRequests},null,2));ws.close();
