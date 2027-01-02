import { workerData,parentPort } from 'node:worker_threads';
import { fitPerson,DETAIL } from './person.mjs';
import { applySculpt } from './portrait.mjs';
import { encodePerson } from './wear.mjs';
import { socialFit,neckFit } from './social-fit.mjs';
import { lookFrom } from '../../../public/people/wardrobe.js';

const {base,look,sculpt,revision,session,level,social,strictLook}=workerData;
// The realistic people of the game are the only ones. `look` is missing when
// only the saved wardrobe is known. When the clothes of a look cannot be built,
// the same person wears the saved wardrobe, and then the plain one.
const detail=DETAIL[level]?level:'mini';
const looks=[()=>look??lookFrom(base,{}),()=>lookFrom(base,{}),
  ()=>{ const {wear,shoes,props,hair}=lookFrom({body:(look??lookFrom(base,{})).sex},{});return {...lookFrom(base,{}),wear,shoes,props,hair}; }];
let result,problem;
// A real passer already has a valid source rig. If the exact outfit fails,
// retain that rig instead of substituting the player's default wardrobe.
for (const get of strictLook?[()=>look]:looks) {
  try {
    const model=await fitPerson(applySculpt(get(),sculpt??{}),detail,social,strictLook?workerData.walk:0);
    try {
      result=encodePerson(model,session,revision,detail,strictLook,strictLook && workerData.compact);
      if (social) {
        try { result.neck=neckFit(model,result); }
        catch { console.warn('기본 목 자세 유지 / Keeping the original neck pose'); }
        try {
          result.hands=socialFit(model,result,social==='stance');
          result.motion=model.motion;
        } catch { console.warn('기본 자세 유지 / Keeping the original gesture pose'); }
      }
    }
    finally { model.dispose(); }
    break;
  } catch (error) { problem??=String(error?.message??error).slice(0,200); }
}
if (!result) parentPort.postMessage({invalid:true});
else {
  if (problem) result.replaced=problem;
  parentPort.postMessage(result,[result.out,result.finish,result.expression,result.hands,result.neck,result.handset].filter(Boolean).map(b=>b.buffer));
}
