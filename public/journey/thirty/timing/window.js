import {situation} from '../people/session.js';
import {atSecond} from '../people/journey.js';
import {cases} from './cases.js';

export const seconds = Array.from({length:61},(_,i)=>i);
const onClock = n=>Number.isInteger(n) && n>=0 && n<=60;

export function flags(trip) {
  return {met:trip.met,red:trip.red>0,board:!trip.missed};
}

export function observation(scene,second,pace) {
  const paths = scene.people.map((_,i)=>atSecond(scene,i,second,pace));
  return {second,paths,values:paths.map(flags)};
}

export function differences(a,b,fields) {
  const changes = [];
  a.values.forEach((row,who)=>{
    for (const field of fields) {
      if (row[field]!==b.values[who][field]) {
        changes.push({who,field,before:row[field],after:b.values[who][field]});
      }
    }
  });
  return changes;
}

// Matching intervals need not be monotone. A rider might first miss the
// local bus, make the meeting, then miss the transfer after a light change.
export function intervals(matches) {
  const result = [];
  let span;
  matches.forEach((match,second)=>{
    if (!match) span = null;
    else if (span) span.end = second;
    else {
      span = {start:second,end:second};
      result.push(span);
    }
  });
  return result;
}

export function challenge(level,hold) {
  const scene = situation(level);
  if (typeof hold!=='boolean') throw new RangeError('Unknown timetable');
  const task = cases[level][Number(hold)];
  const table = seconds.map(n=>observation(scene,n,task.pace));
  const sample = table[task.sample];
  const checks = table.map(row=>differences(sample,row,task.fields));
  const spans = intervals(checks.map(d=>d.length===0));
  const target = spans.find(s=>s.start<=task.sample && task.sample<=s.end);
  return {level,hold,scene,task,table,checks,spans,target};
}

export function boundary(task,side) {
  const a = task.target[side];
  const b = a+(side==='start' ? -1 : 1);
  if (!onClock(b)) return null;
  return {inside:a,outside:b,changes:task.checks[b]};
}

export function evaluate(task,selection) {
  const {start,end} = selection;
  if (!onClock(start) || !onClock(end) || start>task.task.sample || end<task.task.sample) {
    throw new RangeError('The sample must be inside the proposed window');
  }
  const left = start-task.target.start;
  const right = task.target.end-end;
  const error = Math.abs(left)+Math.abs(right);
  return {left,right,error,exact:!error};
}

// Give one useful probe, never infer the answer from a single distant
// observation. Beyond the target interval there may be another match.
export function suggest(task,observed,selection) {
  for (const side of ['start','end']) {
    const step = side==='start' ? -1 : 1;
    let n = task.task.sample;
    let stop = null;
    while (onClock(n+step)) {
      const next = n+step;
      if (!observed.includes(next)) return {type:'probe',second:next,side};
      if (task.checks[next].length) {
        stop = next;
        break;
      }
      n = next;
    }
    if (selection[side]!==n) return {type:'mark',second:n,side,stop};
  }
  return null;
}

function validDraft(raw,challenge) {
  const {sample} = challenge.task;
  if (raw?.v!==1 || raw.level!==challenge.level || raw.hold!==challenge.hold ||
      !onClock(raw.cursor) || !Array.isArray(raw.seen) ||
      raw.seen.length>61 || !raw.seen.every(onClock) ||
      !raw.seen.includes(sample) || new Set(raw.seen).size!==raw.seen.length ||
      !Number.isInteger(raw.attempts) || raw.attempts<0 || raw.attempts>9999 ||
      !Number.isInteger(raw.total) || raw.total<0 || raw.total>raw.attempts*60 ||
      !Array.isArray(raw.history) || !raw.history.length || raw.history.length>80 ||
      !Number.isInteger(raw.position) || !raw.history[raw.position] ||
      typeof raw.checked!=='boolean') return false;
  for (const item of raw.history) {
    if (!item || !onClock(item.start) || !onClock(item.end) ||
        item.start>sample || item.end<sample) return false;
  }
  return !raw.checked || (raw.attempts>0 &&
    evaluate(challenge,raw.history[raw.position]).error<=raw.total);
}

export function experiment(level,hold,data,save) {
  const sheet = challenge(level,hold);
  const {sample} = sheet.task;
  const fresh = ()=>({
    v:1,level,hold,seen:[sample],cursor:sample,attempts:0,total:0,
    history:[{start:sample,end:sample}],position:0,checked:false
  });
  const locked = data!=null && !validDraft(data,sheet);
  let state = data && !locked ? structuredClone(data) : fresh();
  const selection = ()=>state.history[state.position];
  const check = ()=>evaluate(sheet,selection());
  const result = ()=>state.checked && check().exact;
  const draft = ()=>structuredClone(state);
  function persist() {
    if (!locked) save(draft());
  }
  function point(n) {
    if (!onClock(n)) return false;
    state.cursor = n;
    return true;
  }
  function probe(n) {
    if (!point(n)) return false;
    if (!state.seen.includes(n)) state.seen.push(n);
    persist();
    return true;
  }
  function mark(side,n) {
    if (result() || !onClock(n) ||
      !(side==='start' && n<=sample || side==='end' && n>=sample)) return false;
    const next = {...selection(),[side]:n};
    if (selection()[side]===n) return false;
    state.history.splice(state.position+1);
    state.history.push(next);
    if (state.history.length>80) state.history.shift();
    state.position = state.history.length-1;
    state.cursor = n;
    state.checked = false;
    persist();
    return true;
  }
  function seek(delta) {
    if (result() || ![-1,1].includes(delta) || !state.history[state.position+delta]) return false;
    state.position += delta;
    state.checked = false;
    persist();
    return true;
  }
  function verify() {
    if (state.checked || state.attempts>=9999) return false;
    state.total += check().error;
    state.attempts++;
    state.checked = true;
    persist();
    return true;
  }
  function reset() {
    state = fresh();
    persist();
  }
  function hint() {
    return suggest(sheet,state.seen,selection());
  }
  function apply() {
    const tip = hint();
    if (!tip) return verify();
    return tip.type==='mark' ? mark(tip.side,tip.second) : probe(tip.second);
  }
  return {
    sheet,locked,point,probe,mark,seek,verify,reset,hint,apply,
    get state() { return draft(); },
    get selection() { return {...selection()}; },
    get feedback() { return state.checked ? check() : null; },
    get result() {
      if (!result() || locked) return null;
      return {moves:state.seen.length+state.attempts,seconds:state.total};
    }
  };
}
