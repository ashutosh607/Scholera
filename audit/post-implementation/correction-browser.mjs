import fs from 'node:fs';
import {viewport,navigate,evaluate,screenshot,close,errors,wait,out,send} from './browser-lib.mjs';
const results=[];const check=(name,pass,detail)=>{results.push({name,pass:!!pass,detail});if(!pass)throw Error(name);};
async function click(label){check('click '+label,await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(label)}&&b.getBoundingClientRect().width>0);b?.click();return !!b})()`));await wait(220);}
async function input(selector,value){check('input '+selector,await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return false;const p=e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`));await wait(80);}
const state=()=>evaluate(`JSON.parse(localStorage.getItem('scholera_courseflow_v1'))`);
try{
 await viewport(1440,1000);await navigate('/modules');await evaluate(`localStorage.removeItem('scholera_courseflow_v1')`);await navigate('/modules');await click('Professor');
 await navigate('/modules?resource=res-avl-notes');await wait(300);await click('Replace file');
 await send('DOM.enable');const {root}=await send('DOM.getDocument');const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#replace-file-input'});
 await send('DOM.setFileInputFiles',{nodeId,files:['D:\\Scholera\\audit\\post-implementation\\corrected-avl.txt']});
 await evaluate(`document.querySelector('input[name="revision-change-type"][value="conceptual"]').click()`);
 await input('#replace-note','Correct the LR rotation order: rotate the left child left, then the root right.');
 await input('#replace-review-instructions','Check both rotations and verify the height invariant.');
 const before=await state();await click('Publish Version 3');await wait(400);
 let data=await state();check('conceptual replacement persisted',data.resources.find(r=>r.id==='res-avl-notes').version===3);
 check('historical attempts preserved',data.learningAttempts.length===before.learningAttempts.length);
 check('targeted recheck created',data.knowledgeRechecks.some(r=>r.conceptId==='cpt-cs201-avl'&&r.affectedStudentIds.includes('demo-student')));
 await click('Student');await navigate('/my-learning');check('student has correction action',await evaluate(`document.body.textContent.includes('Verify updated concept: AVL')`));
 await navigate('/modules?resource=res-avl-notes');await wait(900);await screenshot('knowledge-freshness-correction-1440.jpg');
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await wait(350);
 await navigate('/my-learning?tab=practice&concept=cpt-cs201-avl');
 const q=data.conceptQuestions.find(q=>q.id==='q-avl-1');
 await evaluate(`document.querySelectorAll('input[type=radio]')[${q.correctIndex}].click()`);await click('Check answer');
 data=await state();check('current version recheck completed',data.knowledgeRechecks.filter(r=>r.conceptId==='cpt-cs201-avl').every(r=>r.completedByStudentIds.includes('demo-student')));
 check('current version evidence retained',data.learningAttempts.at(-1).materialVersions['res-avl-notes']===3);
 await navigate('/my-learning');check('completed recheck recommendation disappears',!(await evaluate(`document.body.textContent.includes('Verify updated concept: AVL')`)));
 await click('Professor');await navigate('/modules?resource=res-lab-7');await wait(220);await click('Edit deadline');
 await input('#correction-new-date','2026-12-03');await input('#correction-note','Audit deadline extension for additional practice.');await input('#correction-reason','Allow time to review corrected rotations.');
 await click('Publish correction and announcement');await wait(300);await click('Student');await navigate('/study-plan');
 data=await state();const task=data.studyPlanTasks.find(t=>t.id==='task-seed-1');check('deadline proposal leaves study date unchanged',task.scheduledDate==='2026-11-28'&&task.pendingSchedule.scheduledDate==='2026-12-01');
 check('deadline proposal shown to student',await evaluate(`document.body.textContent.includes('Review deadline changes')`));await wait(700);await screenshot('deadline-proposal-1440.jpg');
 await click('Accept new date');data=await state();check('accepting proposal moves only selected task',data.studyPlanTasks.find(t=>t.id==='task-seed-1').scheduledDate==='2026-12-01'&&data.studyPlanTasks.find(t=>t.id==='task-seed-2').scheduledDate==='2026-11-29');
 check('completed task preserved',data.studyPlanTasks.find(t=>t.id==='task-seed-4').scheduledDate==='2026-11-27');
}catch(error){results.push({name:'correction exception',pass:false,detail:error.stack||JSON.stringify(error)});await screenshot('correction-failure.jpg');}
fs.writeFileSync(new URL('correction-results.json',out),JSON.stringify({results,errors},null,2));console.log(JSON.stringify({checks:results.length,failures:results.filter(r=>!r.pass),errors},null,2));close();if(results.some(r=>!r.pass)||errors.length)process.exitCode=1;
