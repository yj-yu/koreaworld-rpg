import { orderOf } from '../stage/company.js';

// A moving partner walks across the middle aisle and back. Each player
// action consumes one beat. A crossing in opposite directions is a clash
// even when both actors would end up on distinct marks.
export const moves = ['left','right','up','down','hold'];
const delta = [[-1,0],[1,0],[0,-1],[0,1],[0,0]];

export function partner(plan,beat) {
  const span = plan.width-1;
  const phase = (beat+plan.offset) % (2*span);
  return 2*plan.width + span - Math.abs(phase-span);
}

export function attempt(plan,state,move) {
  const {width,blocks,marks} = plan;
  const {at,beat,index} = state;
  if (index === marks.length) return {error:'finished'};
  const vector = delta[moves.indexOf(move)];
  if (!vector) return {error:'direction'};
  const x = at%width + vector[0], y = Math.floor(at/width)+vector[1];
  if (x<0 || x>=width || y<0 || y>=5) return {error:'edge'};
  const next = y*width+x;
  if (blocks.includes(next)) return {error:'prop'};
  const partnerNow = partner(plan,beat), partnerNext = partner(plan,beat+1);
  if (next === partnerNext) return {error:'collision'};
  if (next === partnerNow && at === partnerNext) return {error:'cross'};
  return {at:next,beat:beat+1,index:index+Number(next === marks[index])};
}

// Search state includes the other actor's phase, since waiting may be the
// only way through a narrow crossing. A route that arrives later in the
// same phase can never be shorter.
export function pathFrom(plan,start) {
  const frontier = [{state:start,path:[]}];
  const seen = new Set();
  for (let i=0;i<frontier.length;i++) {
    const {state,path} = frontier[i];
    if (state.index === plan.marks.length) return path;
    const key = [state.at,state.index,state.beat%(2*(plan.width-1))].join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    for (const move of moves) {
      const next = attempt(plan,state,move);
      if (!next.error) frontier.push({state:next,path:[...path,move]});
    }
  }
  return null;
}

export function crossing(seed,level,side,set) {
  const width = set.length+1;
  const columns = set.length/2;
  const blocks = set.map((_,i) => (i<columns?1:3)*width + 2*(i%columns)+1);
  const start = {at:side ? width-1 : 4*width,beat:0,index:0};
  const exit = side ? 4*width : width-1;
  const key = set.reduce((n,id) => (Math.imul(n,33)+id)>>>0,seed);
  const choices = orderOf(set, key ^ 0x710).slice(0,level);
  // A mark is just in front of, or just behind, a prop, facing away
  // from the middle aisle. The director's route therefore uses the set.
  const stops = choices.map(id => {
    const at = blocks[set.indexOf(id)];
    return at < width*2 ? at-width : at+width;
  });
  const marks = [...stops,exit];
  const plan = {width,blocks,marks,choices,start,offset:key%(2*(width-1))};
  const ideal = pathFrom(plan,start);
  return {...plan,limit:ideal.length+3-level,ideal};
}

// Recover a bad turn without erasing all prior moves.
export function nextMove(plan,state) {
  const path = pathFrom(plan,state);
  if (!path || state.beat+path.length>plan.limit) return 'undo';
  return path.at(0);
}
