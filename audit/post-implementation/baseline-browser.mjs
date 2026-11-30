import {viewport,navigate,evaluate,screenshot,close,errors} from './browser-lib.mjs';
await viewport(1440);
for (const [route,name] of [['/my-learning','overview'],['/my-learning?tab=concepts','concepts'],['/study-plan','planner']]) {
  await navigate(route); await screenshot(`in-progress-${name}.jpg`);
  console.log(name, await evaluate('document.body.innerText.slice(-1800)'));
}
console.log('errors',errors); close();

