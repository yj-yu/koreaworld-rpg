import { workerData,parentPort } from 'node:worker_threads';
import { fitPerson,DETAIL } from './person.mjs';
import { applySculpt } from './portrait.mjs';
import { encodePerson } from './wear.mjs';
import { lookFrom } from '../../../public/people/wardrobe.js';

const {base,look,sculpt,revision,session,level}=workerData;
// The realistic people of the game are the only ones. `look` is missing when
// only the saved wardrobe is known. When the clothes of a look cannot be built,
// the same person wears the saved wardrobe, and then the plain one.
const detail=DETAIL[level]?level:'mini';
const looks=[()=>look??lookFrom(base,{}),()=>lookFrom(base,{}),
  ()=>{ const {wear,shoes,props,hair}=lookFrom({body:(look??lookFrom(base,{})).sex},{});return {...lookFrom(base,{}),wear,shoes,props,hair}; }];
let result,problem;
for (const get of looks) {
  try {
    const model=await fitPerson(applySculpt(get(),sculpt??{}),detail);
    try { result=encodePerson(model,session,revision,detail); }
    finally { model.dispose(); }
    break;
  } catch (error) { problem??=String(error?.message??error).slice(0,200); }
}
if (!result) parentPort.postMessage({invalid:true});
else {
  if (problem) result.replaced=problem;
  parentPort.postMessage(result,[result.out,result.finish,result.expression].filter(Boolean).map(b=>b.buffer));
}
