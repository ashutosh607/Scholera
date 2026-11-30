import fs from 'node:fs';
export const out = new URL('./', import.meta.url);
const pages = await (await fetch('http://127.0.0.1:9255/json')).json();
const target = pages.find(p => p.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(resolve => { ws.onopen = resolve; });
let id = 0;
const pending = new Map();
export const errors = [];
ws.onmessage = event => {
  const msg = JSON.parse(event.data);
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map(a => a.value || a.description).join(' '));
  if (pending.has(msg.id)) { const p = pending.get(msg.id); pending.delete(msg.id); msg.error ? p.reject(msg.error) : p.resolve(msg.result); }
};
export function send(method, params = {}) {
  return new Promise((resolve, reject) => { const key = ++id; pending.set(key, {resolve, reject}); ws.send(JSON.stringify({id:key, method, params})); });
}
export async function evaluate(expression) {
  const result = await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true});
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result?.value;
}
export const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
export async function viewport(width, height=950) { await send('Emulation.setDeviceMetricsOverride', {width,height,deviceScaleFactor:1,mobile:false}); }
export async function navigate(route) {
  await send('Page.navigate', {url:'http://127.0.0.1:5174'+route});
  for(let i=0;i<50;i++) { await wait(100); if(await evaluate('Boolean(document.querySelector("main h1"))')) return; }
  throw new Error(`Page did not render: ${route}`);
}
export async function screenshot(name) { const {data} = await send('Page.captureScreenshot', {format:'jpeg',quality:85}); fs.writeFileSync(new URL(name, out), Buffer.from(data,'base64')); }
export function close() { ws.close(); }
await send('Page.enable'); await send('Runtime.enable');
