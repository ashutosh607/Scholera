import fs from 'node:fs';
import {viewport,navigate,evaluate,screenshot,close,errors,wait,out,send} from './browser-lib.mjs';
const results=[];
function check(name,pass,detail){results.push({name,pass:!!pass,detail});if(!pass)throw Error(name+': '+JSON.stringify(detail));}
async function rect(selector){return evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height}})()`);}
async function mouse(type,p,extra={}){await send('Input.dispatchMouseEvent',{type,x:p.x,y:p.y,...extra});}
async function key(key,code,virtual){await send('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:virtual});await send('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:virtual});await wait(180);}
try {
 await viewport(1440,1400);await navigate('/study-plan');await wait(400);
 // Exercise the actual pointer sensor and day droppable, not a direct state action.
 const handle='button[aria-label="Drag Complete Lab 7: Tree Traversal & AVL Balancing"]';
 const from=await rect(handle);const day='button[aria-label^="Wed 2026-12-02:"]';const to=await rect(day);
 check('drag targets available',from&&to&&from.y<1400,{from,to});
 await mouse('mouseMoved',from);await mouse('mousePressed',from,{button:'left',clickCount:1,buttons:1});
 await mouse('mouseMoved',{x:from.x+12,y:from.y-10},{buttons:1});await wait(150);
 for(let i=1;i<=12;i++){await mouse('mouseMoved',{x:from.x+(to.x-from.x)*i/12,y:from.y+(to.y-from.y)*i/12},{buttons:1});await wait(25);}
 await mouse('mouseReleased',to,{button:'left',clickCount:1});await wait(450);
 check('pointer drop persists scheduled date',await evaluate(`JSON.parse(localStorage.getItem('scholera_courseflow_v1')).studyPlanTasks.find(t=>t.id==='task-seed-2').scheduledDate==='2026-12-02'`));
 // Keyboard cancellation must leave the saved order untouched.
 const before=await evaluate(`JSON.parse(localStorage.getItem('scholera_courseflow_v1')).studyPlanTasks.map(t=>t.id).join()`);
 await evaluate(`document.querySelector(${JSON.stringify(handle)}).focus()`);await key(' ','Space',32);await key('ArrowDown','ArrowDown',40);await key('Escape','Escape',27);
 check('keyboard drag cancellation preserves order',await evaluate(`JSON.parse(localStorage.getItem('scholera_courseflow_v1')).studyPlanTasks.map(t=>t.id).join()` )===before);
 await screenshot('planner-dragged-1440.jpg');
 // Course changes while at a deep learning route must never leave old-course data.
 await viewport(1440,950);await navigate('/my-learning?tab=concepts');
 for(let i=0;i<8;i++){
   await evaluate(`[...document.querySelectorAll('button[aria-haspopup="listbox"]')].find(b=>b.getBoundingClientRect().width>0).click()`);await wait(40);
   const target=i%2===0?'CS305':'CS201';
   check('course option '+target,await evaluate(`(()=>{const option=[...document.querySelectorAll('[role=option]')].find(o=>o.textContent.includes('${target}'));option?.click();return !!option})()`));await wait(90);
   check('course data isolation '+i,await evaluate(`document.querySelectorAll('[data-concept-node]').length`) === (target==='CS305'?0:8));
 }
 await wait(1000);await screenshot('concept-map-final-1440.jpg');
 // Zoom and reset preserve actual authored nodes.
 await evaluate(`document.querySelector('button[aria-label="Zoom in concept map"]').click()`);await wait(260);
 check('map zoom responds',await evaluate(`document.querySelector('svg[aria-label^="Prerequisite"] > g').style.transform.includes('1.2')`));
 await evaluate(`document.querySelector('button[aria-label="Fit concept map"]').click()`);await wait(260);
 check('map reset settles',await evaluate(`document.querySelector('svg[aria-label^="Prerequisite"] > g').style.transform==='none'`));
 // Repeated drawer open/close via actual links and Escape.
 for(let i=0;i<5;i++){
   await navigate('/modules?resource=res-avl-notes');await wait(180);
   check('resource drawer visible '+i,await evaluate(`!!document.querySelector('[role=dialog]')`));
   await key('Escape','Escape',27);await wait(350);
   check('drawer fully released '+i,await evaluate(`!document.querySelector('[role=dialog],[data-motion-exit]')&&document.body.style.overflow!=='hidden'`));
 }
 // Native nested scrolling and touch-sized page, followed by reduced motion.
 await viewport(360,800);await navigate('/modules?resource=res-avl-notes');await wait(400);await screenshot('resource-passport-360.jpg');
 check('mobile drawer fits viewport',await evaluate(`document.documentElement.scrollWidth<=innerWidth&&document.querySelector('[role=dialog]').getBoundingClientRect().right<=innerWidth+1`));
 await key('Escape','Escape',27);
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await navigate('/my-learning?tab=concepts');await wait(120);
 check('reduced graph visible',await evaluate(`[...document.querySelectorAll('[data-concept-node]')].every(n=>parseFloat(getComputedStyle(n).opacity)>0)`));
 await send('Emulation.setEmulatedMedia',{features:[]});
}catch(error){results.push({name:'stress exception',pass:false,detail:error.stack||JSON.stringify(error)});await screenshot('stress-failure.jpg');}
fs.writeFileSync(new URL('stress-results.json',out),JSON.stringify({results,errors},null,2));console.log(JSON.stringify({checks:results.length,failures:results.filter(r=>!r.pass),errors},null,2));close();if(results.some(r=>!r.pass)||errors.length)process.exitCode=1;
