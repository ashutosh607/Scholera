import fs from 'node:fs';
import {viewport,navigate,evaluate,screenshot,close,errors,wait,out,send} from './browser-lib.mjs';
const results=[];
await viewport(1440); await navigate('/my-learning');
const routes=['/modules','/announcements','/clarifications','/my-learning','/my-learning?tab=concepts','/my-learning?tab=practice','/my-learning?tab=mistakes','/study-plan','/learning-insights','/design-rationale'];
for (const role of ['student','professor']) {
  await evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='${role==='student'?'Student':'Professor'}').click()`);
  await wait(300);
  for(const width of [1920,1440,1280,1024,768,390,360]) {
    await viewport(width);
    for(const route of routes) {
      await navigate(route); await wait(350);
      const metric=await evaluate(`({heading:document.querySelector('main h1')?.textContent, width:innerWidth, scrollWidth:document.documentElement.scrollWidth, dialogs:document.querySelectorAll('[role=dialog]').length, hidden:!!document.querySelector('vite-error-overlay'), offenders:[...document.querySelectorAll('main *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left< -1)}).slice(0,5).map(e=>({tag:e.tagName,cls:String(e.className).slice(0,80),text:e.textContent.slice(0,45)}))})`);
      results.push({role,width,route,...metric,pass:metric.scrollWidth<=width&&!metric.hidden});
      if([1440,390].includes(width) && ['/modules','/my-learning','/my-learning?tab=concepts','/study-plan','/learning-insights'].includes(route) && (role==='student'?route!='/learning-insights':!route.startsWith('/my-learning')&&route!='/study-plan')) {
        await wait(1100); await screenshot(`${role}-${route.slice(1).replace(/\W/g,'-')}-${width}.jpg`);
      }
    }
    console.log(role,width,results.filter(r=>r.role===role&&r.width===width&&!r.pass));
  }
}
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
await viewport(390); await navigate('/study-plan');
results.push({check:'reduced motion',pass:await evaluate(`matchMedia('(prefers-reduced-motion: reduce)').matches`)});
await send('Emulation.setEmulatedMedia',{features:[]});
fs.writeFileSync(new URL('responsive-results.json',out),JSON.stringify({results,errors},null,2));
console.log(JSON.stringify({checks:results.length,failures:results.filter(r=>!r.pass),errors})); close();
if(results.some(r=>!r.pass)||errors.length)process.exitCode=1;
