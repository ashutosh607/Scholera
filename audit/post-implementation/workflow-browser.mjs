import fs from 'node:fs';
import {viewport,navigate,evaluate,screenshot,close,errors,wait,out,send} from './browser-lib.mjs';
const results=[];
const check=(name,pass,detail)=>{results.push({name,pass:!!pass,detail});if(!pass)throw Error(name+': '+JSON.stringify(detail));};
async function click(label) {
  const found=await evaluate(`(()=>{const b=[...document.querySelectorAll('button,a,[role=tab]')].find(e=>(e.textContent.trim()===${JSON.stringify(label)}||e.getAttribute('aria-label')===${JSON.stringify(label)}||(e.tagName==='A'&&e.textContent.trim().startsWith(${JSON.stringify(label)})))&&e.getBoundingClientRect().width>0);if(!b)return false;b.click();return true})()`);
  check('click '+label,found);await wait(180);
}
async function setValue(selector,value) {
  check('input '+selector,await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return false;Object.getOwnPropertyDescriptor(e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`));await wait(100);
}
const state=()=>evaluate(`JSON.parse(localStorage.getItem('scholera_courseflow_v1'))`);
try {
 await viewport(1440);await navigate('/my-learning');
 // Only the isolated audit profile is reset; the user's browser is never used.
 await evaluate(`localStorage.removeItem('scholera_courseflow_v1')`);await navigate('/my-learning');await click('Student');
 // A new independent concept check, a hinted retry and an alternative follow-up.
 await navigate('/my-learning?tab=practice&concept=cpt-cs201-sorting');await wait(400);
 let data=await state(); const q=data.conceptQuestions.find(q=>q.conceptId==='cpt-cs201-sorting');
 let count=data.learningAttempts.length;
 await evaluate(`document.querySelectorAll('input[type=radio]')[${(q.correctIndex+1)%q.options.length}].click()`);await click('75% · Fairly sure');await click('Check answer');
 data=await state();check('incorrect independent attempt persisted',data.learningAttempts.length===count+1&&!data.learningAttempts.at(-1).isCorrect&&!data.learningAttempts.at(-1).assisted);
 await click('Try another attempt');
 const hint=await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Show Nudge'));b?.click();return !!b})()`);check('hint available',hint);
 await evaluate(`document.querySelectorAll('input[type=radio]')[${q.correctIndex}].click()`);await click('Check answer');
 data=await state();check('revealed retry remains assisted',data.learningAttempts.at(-1).assisted&&data.mistakeNotebook.some(m=>m.questionId===q.id&&m.status==='open'));
 await click('Try an alternative check');const alternative=data.conceptQuestions.find(a=>a.conceptId===q.conceptId&&a.id!==q.id);
 await evaluate(`document.querySelectorAll('input[type=radio]')[${alternative.correctIndex}].click()`);await click('Check answer');
 data=await state();check('independent follow-up resolves notebook',!data.learningAttempts.at(-1).assisted&&data.mistakeNotebook.some(m=>m.questionId===q.id&&m.status==='resolved'));
 await screenshot('student-practice-result-1440.jpg');
 const lastId=data.learningAttempts.at(-1).id;await send('Page.reload');await wait(1000);data=await state();check('learning history survives refresh',data.learningAttempts.at(-1).id===lastId);
 await navigate('/my-learning?tab=concepts&concept=cpt-cs201-avl');await click('Open Recovery Prep Pack');check('recovery pack drawer opens',await evaluate(`!!document.querySelector('[role=dialog]')`));await screenshot('recovery-pack-1440.jpg');await click('Close panel');
 // A published teaching action must create content the student can actually read.
 await click('Professor');await navigate('/learning-insights');
 await setValue('select[aria-label="Target concept"]','cpt-cs201-sorting');await setValue('select[aria-label="Intervention type"]','clarification');
 await setValue('input[aria-label="Intervention description"]','Audit clarification: keep the binary-search interval invariant at every step.');await click('Publish');
 data=await state();check('teaching action publishes actual clarification',data.clarifications.some(c=>c.explanation.includes('Audit clarification:')));
 await click('Student');await navigate('/clarifications');await evaluate(`[...document.querySelectorAll('[role=tab]')].find(b=>b.textContent.includes('Shared explanations')).click()`);await wait(250);check('student receives clarification',await evaluate(`document.body.textContent.includes('Audit clarification:')`));await screenshot('student-published-clarification-1440.jpg');
 // Planner persistence through real controls.
 await navigate('/study-plan');await setValue('input[aria-label="Scheduled date for Review updated AVL Lecture Notes (v2, Page 6)"]','2026-12-01');
 data=await state();check('manual study date persisted',data.studyPlanTasks.find(t=>t.id==='task-seed-1').scheduledDate==='2026-12-01');
 await click('Lock Review updated AVL Lecture Notes (v2, Page 6)');check('locked date control disabled',await evaluate(`document.querySelector('input[aria-label="Scheduled date for Review updated AVL Lecture Notes (v2, Page 6)"]').disabled`));
 await click('20m');check('workload conflict visible',await evaluate(`document.body.textContent.includes('Scheduling conflict')`));
 // Rapid route switches retain the shell and settle to visible content.
 await evaluate(`void(window.auditSidebar=document.querySelector('.course-sidebar'))`);
 for(const label of ['My Learning','Study Plan','Modules','Announcements','My Learning','Study Plan']) await click(label);
 await wait(500);check('persistent shell survives navigation',await evaluate(`window.auditSidebar===document.querySelector('.course-sidebar')`));
 check('no stale overlays after navigation',await evaluate(`document.querySelectorAll('[data-motion-exit],[role=dialog]').length===0`));
 // Reduced motion: all numeric displays should immediately agree with their accessible final values.
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await navigate('/my-learning');await wait(100);
 check('reduced motion numbers settle',await evaluate(`[...document.querySelectorAll('[data-animated-number]')].every(e=>e.getAttribute('aria-label')===e.querySelector('[data-display]').dataset.display)`));
 await send('Emulation.setEmulatedMedia',{features:[]});
 const performance=await evaluate(`new Promise(resolve=>{let last;const frames=[];function frame(t){if(last)frames.push(t-last);last=t;if(frames.length<90)requestAnimationFrame(frame);else{frames.sort((a,b)=>a-b);resolve({samples:frames.length,medianMs:frames[45],p95Ms:frames[85],over50ms:frames.filter(n=>n>50).length,heap:performance.memory?.usedJSHeapSize})}}requestAnimationFrame(frame)})`);
 fs.writeFileSync(new URL('runtime-performance.json',out),JSON.stringify(performance,null,2));
} catch(error) {results.push({name:'workflow exception',pass:false,detail:error.stack || JSON.stringify(error)});await screenshot('workflow-failure.jpg');}
fs.writeFileSync(new URL('workflow-results.json',out),JSON.stringify({results,errors},null,2));
console.log(JSON.stringify({checks:results.length,failures:results.filter(r=>!r.pass),errors},null,2));close();
if(results.some(r=>!r.pass)||errors.length)process.exitCode=1;
