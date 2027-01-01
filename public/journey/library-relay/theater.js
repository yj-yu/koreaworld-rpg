import { chapters } from './editions.js';

const size = 8;
const wrap = n => (n+size)%size;
const valid = positions => Array.isArray(positions) && positions.length===3 &&
  [0,1,2].every(i=>Number.isInteger(positions[i]) && positions[i]>=0 && positions[i]<size);

export function cast(show,edition) {
  return show.acts.map(([region,mode])=>{
    const slot = chapters.indexOf(mode);
    return slot>=0 && !!(edition(region)?.found & (1<<slot));
  });
}

export function stage(show,positions) {
  if (!valid(positions)) return null;
  const scenes = show.target.map((goal,beat)=>{
    const actors = [];
    for (const [i,act] of show.acts.entries()) {
      if (act[2] & (1<<wrap(beat-positions[i]))) actors.push(i);
    }
    return {goal,actors,match:actors.length===goal};
  });
  const matches = scenes.filter(scene=>scene.match).length;
  return { scenes, matches, complete:matches===size };
}

export function shift(positions,actor,delta) {
  if (!valid(positions) || ![0,1,2].includes(actor) || ![-1,1].includes(delta)) return null;
  const next = positions.slice();
  next[actor] = wrap(next[actor]+delta);
  return next;
}

// Search the drum settings, not the moves made by the player. A clue
// describes one reversible turn along a shortest path to a fitting show.
const answers = new WeakMap();
function settings(show) {
  if (answers.has(show)) return answers.get(show);
  const matches = [];
  for (let a=0;a<size;a++) for (let b=0;b<size;b++) for (let c=0;c<size;c++) {
    const pos = [a,b,c];
    if (stage(show,pos).complete) matches.push(pos);
  }
  answers.set(show,matches);
  return matches;
}

export function direction(show,positions) {
  if (!valid(positions)) return null;
  let best = Infinity, suggestion = null;
  for (const answer of settings(show)) {
    const offsets = answer.map((value,i)=>wrap(value-positions[i]));
    const steps = offsets.reduce((sum,k)=>sum+Math.min(k,size-k),0);
    if (steps===0) return null;
    if (steps>=best) continue;
    const actor = offsets.findIndex(k=>k!==0);
    best = steps;
    suggestion = {actor,delta:offsets[actor]<=size/2 ? 1 : -1,steps};
  }
  return suggestion;
}

export function restoreStage(show,edition,value) {
  if (!cast(show,edition).every(Boolean)) return null;
  if (typeof value!=='string' || !/^[0-7]{3}$/.test(value)) return [0,0,0];
  return [...value].map(Number);
}
