import { chapters } from './editions.js';
import { pressJob } from './signatures.js';

// Fixed cuts keep saved work reproducible across changes to the directory.
// The four shifts grow from a small pamphlet to a six-gathering book.
const cuts = {
  강원:['232','32324','3453132','452626315'],
  경기:['2131','34232','3523424','154141536'],
  경남:['321','14243','3425424','425234646'],
  경북:['2323','24131','2452314','536314535'],
  대구:['313','12324','1312415','413235636'],
  대전:['3121','32414','2534241','315364251'],
  부산:['323','41421','1432545','465431216'],
  세종시:['1213','14312','4321542','152521626'],
  울산:['213','41412','5212342','613135651'],
  인천:['1323','23241','3152531','462452424'],
  전남광주:['132','23234','2131532','425454126'],
  전북:['1321','41431','5152123','164164154'],
  제주:['131','42323','3214253','653423241'],
  충남:['2321','24321','4141531','421261634'],
  충북:['231','41312','3541213','124132616']
};

export function pressOrder(region,mode) {
  if (!Object.hasOwn(cuts,region)) return null;
  return pressJob(cuts[region][chapters.indexOf(mode)]);
}

// Recompute both completion and best from the actual sequence. A malformed
// attempt must not cost a reader their previous finished book.
export function pressRecord(job,row) {
  const best = job.inspect(row?.best)?.done ? row.best : null;
  const log = job.inspect(row?.log) ? row.log : '';
  const done = job.inspect(log).done;
  return { log, best:done && (!best || log.length<best.length) ? log : best };
}

export function pressChange(job,row,move) {
  const {log,best} = pressRecord(job,row);
  if (move==='recover') {
    const {undo} = job.review(log);
    return undo ? { log:log.slice(0,-undo), best } : null;
  }
  if (move==='retry' && job.inspect(log).done) {
    const {firstMiss} = job.review(log);
    return firstMiss<0 ? null : { log:log.slice(0,firstMiss), best };
  }
  if (move==='reset') return log ? { log:'',best } : null;
  if (move==='undo')
    return log && !job.inspect(log).done ? { log:log.slice(0,-1),best } : null;
  if (!Number.isInteger(move) || move<1 || move>job.size) return null;
  const next = log + move;
  if (!job.inspect(next)) return null;
  return pressRecord(job,{ log:next,best });
}
