// All durations are in fixed simulation steps. City time, frame rate and
// the weather controls have no influence on either half.
export const HZ = 25, HALF = 45*60*HZ, REST = 15*60*HZ, END = 2*HALF+REST;
export const breakAt = s => HALF+s.added[0];
export const secondAt = s => breakAt(s)+REST;
export const endAt = s => END+s.added[0]+s.added[1];
export const interval = s => s.tick>=breakAt(s) && s.tick<secondAt(s);
export const finished = s => s.tick>=endAt(s);
export const half = s => +(s.tick>=secondAt(s));
export const attack = (s,team) => team===half(s) ? 1 : -1;

export function timeOf(s) {
  const period = half(s);
  const elapsed = Math.max(0,s.tick-(period ? secondAt(s) : 0));
  const extra = Math.max(0,elapsed-HALF);
  const clock = period*HALF+Math.min(elapsed,HALF);
  return {clock,extra,remaining:interval(s) ? secondAt(s)-s.tick : 0};
}

// A short throw or ordinary corner is part of play. Account for goal
// celebrations and time spent setting up for fouls, including penalties.
export function lost(s,ticks) {
  const h = half(s);
  s.added[h] += ticks;
}

export const counts = ['control','shots','saves','passes','complete','corners','fouls','offside'];
export function stats() {
  return Object.fromEntries(counts.map(k=>[k,0]));
}
