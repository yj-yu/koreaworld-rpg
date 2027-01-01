import {strip,wheel,sweep,ticks,sample} from './physics.js';

export function table(mode,level) {
  const model=[strip,wheel,sweep][mode](level);
  const start=mode===0?{frames:[]}:
    mode===1?{fps:model.rates[0],rpm:model.motors[0]}:
    {open:0,close:ticks};
  return {model,start,mode,level};
}
const within=(n,end)=>Number.isInteger(n)&&n>=0&&n<end;
export function valid(board,p) {
  if(!p) return false;
  const {mode,model}=board;
  if(mode===0) return Array.isArray(p.frames) && p.frames.length<=model.count &&
    p.frames.every(i=>within(i,model.count)) && new Set(p.frames).size===p.frames.length;
  if(mode===1) return model.rates.includes(p.fps) && model.motors.includes(p.rpm);
  return within(p.open,ticks) && within(p.close,ticks+1) && p.open<p.close;
}
export function correct({mode,model},p) {
  if(mode===0) return model.solution.every((n,i)=>p.frames[i]===n);
  if(mode===1) {
    const {apparent}=sample(model.spokes,p.rpm,p.fps);
    return apparent!==null && Math.abs(apparent-model.goal)<1e-7;
  }
  return model.open===p.open&&model.close===p.close;
}

export function next({mode,model},p) {
  if(correct({mode,model},p)) return null;
  if(mode===0) {
    const i=model.solution.findIndex((n,i)=>p.frames[i]!==n);
    return i<0?null:i<p.frames.length?{key:'cut',value:i}:{key:'pick',value:model.solution[i]};
  }
  if(mode===1) {
    const options=model.table.filter(v=>v.match);
    const goal=options.find(v=>v.rpm===p.rpm || v.fps===p.fps)??options[0];
    if(goal.fps!==p.fps) return {key:'fps',value:goal.fps};
    if(goal.rpm!==p.rpm) return {key:'rpm',value:goal.rpm};
    return null;
  }
  if(model.open!==p.open && model.open<p.close) return {key:'open',value:model.open};
  if(model.close!==p.close) return {key:'close',value:model.close};
  return null;
}

export function move(board,p,action) {
  const {key,value}=action;
  if(board.mode===0) {
    if(key==='pick' && within(value,board.model.count) && !p.frames.includes(value)) {
      return {frames:[...p.frames,value]};
    }
    if(key==='cut' && within(value,p.frames.length)) return {frames:p.frames.slice(0,value)};
  } else if(Object.hasOwn(board.start,key) && p[key]!==value) {
    const result={...p,[key]:value};
    if(valid(board,result)) return result;
  }
  return p;
}

export function resume(board,draft) {
  const empty={p:board.start,moves:0,history:[]};
  if(draft?.version!==1 || board.mode!==draft.mode || board.level!==draft.level ||
     !Array.isArray(draft.history) || draft.history.length>32 ||
     !Number.isInteger(draft.moves) || draft.moves<draft.history.length ||
     draft.moves>1000000 || !valid(board,draft.p) ||
     !draft.history.every(p=>valid(board,p))) return empty;
  const copy=p=>Object.fromEntries(Object.keys(board.start).map(k=>[k,Array.isArray(p[k])?[...p[k]]:p[k]]));
  return {p:copy(draft.p),moves:draft.moves,history:draft.history.map(copy)};
}

export function update(board,state,action) {
  if(action.key==='reset') return resume(board,null);
  if(action.key==='undo') {
    if(!state.history.length) return state;
    return {p:state.history.at(-1),moves:state.moves-1,history:state.history.slice(0,-1)};
  }
  const p=move(board,state.p,action);
  if(p===state.p) return state;
  return {p,history:[...state.history.slice(-31),state.p],moves:state.moves+1};
}
