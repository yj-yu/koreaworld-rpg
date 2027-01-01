import { fingerprint } from './city-chain.js';
import { platformBoard } from './platform-hall.js';
import { followShift } from './platform-shift.js';

export function shiftCode(board,moves) {
  const state = followShift(board,moves);
  if (!state?.complete || state.missed) return null;
  const body = ['GATE1',board.hub.station.id,board.level,board.edition,board.stamp,
    moves.map(n => n.toString(16)).join('')].join('/');
  return body+'/'+fingerprint(body).toString(36);
}

export function readShift(graph,hubs,text) {
  if (typeof text !== 'string' || text.length > 128) return null;
  const code = text.trim(), parts = code.split('/');
  if (parts.length !== 7 || parts[0] !== 'GATE1' ||
      parts[6] !== fingerprint(parts.slice(0,6).join('/')).toString(36)) return null;
  const area = hubs.findIndex(hub => hub.station.id === parts[1]);
  if (area < 0) return null;
  const board = platformBoard(graph,hubs[area],Number(parts[2]),Number(parts[3]));
  if (!board || String(board.stamp) !== parts[4] || parts[5].length !== board.jobs.length) return null;
  const moves = [...parts[5]].map(c => parseInt(c,16));
  if (shiftCode(board,moves) !== code) return null;
  return { board,area,moves,state:followShift(board,moves),code };
}

// Replay positions between integer ticks, using the same crossing
// intervals as the scheduler. Waiting at a closure keeps a guide on
// the near side, including while accompanying a passenger.
export function guideAt(start,guide,time) {
  if (!Number.isFinite(time) || time < 0) return null;
  let at = start.at;
  for (const leg of guide.legs) {
    // A guide can finish their old queue before an incident assigns
    // them another rider. Do not backdate the new assignment.
    if (leg.start != null && time < leg.start) return { at,phase:'idle' };
    for (const walk of [leg.approach,leg.cross]) {
      const escort = walk === leg.cross;
      if (escort && time < leg.meet+leg.welcome) {
        return { at,phase:time < leg.meet ? 'wait' : 'meet',id:leg.id };
      }
      for (const step of walk.steps) {
        if (time < step.leave) return { at,phase:'gate',id:leg.id,escort };
        if (time < step.arrive) return {
          at,to:step.to,fraction:(time-step.leave)/(step.arrive-step.leave),
          phase:escort ? 'escort' : 'approach',id:leg.id,
        };
        at = step.to;
      }
    }
  }
  return { at,phase:'idle' };
}

export function platformClock(tick) {
  const seconds = (23*3600+30*60+tick*30)%86400;
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
    .map(v => String(v).padStart(2,'0')).join(':');
}
