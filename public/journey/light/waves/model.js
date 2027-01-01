import { interference, slits, polarization } from './scenes.js';
import { combine, detectors, fitsPattern, pattern, tenths } from './physics.js';

const collections=[interference,slits,polarization];

function dial(label, min, max, unit='', multiplier=1, wrap=false) {
  return {label,min,max,unit,multiplier,wrap};
}

const fieldDials=[
  dial(['A 진폭','A amplitude'],1,4),
  dial(['A 위상','A phase'],0,7,'°',45,true),
  dial(['B 진폭','B amplitude'],1,4),
  dial(['B 위상','B phase'],0,7,'°',45,true)
];
const slitDials=[
  dial(['폭','Width'],1,4,' μm'),
  dial(['중심 간격','Pitch'],2,9,' μm'),
  dial(['슬릿 수','Slits'],1,5),
  dial(['파장','Wavelength'],4,7,' nm',100),
  dial(['위상차','Phase step'],0,3,'°',90,true)
];
const polarDials=['A','B','C','D'].map(letter=>dial([letter,letter],0,11,'°',15,true));
export const format=(spec,value)=>value*spec.multiplier + spec.unit;

function measure(mode,stage) {
  if (mode===0) return combine;
  if (mode===1) return pattern;
  return state=>detectors(stage.beams,state);
}

function matches(mode,goal,read,state) {
  if (mode===1) return fitsPattern(state,goal);
  const actual=read(state);
  if (mode===2) return goal.every((n,i)=>tenths(n)===tenths(actual[i]));
  return goal.every((n,i)=>Math.abs(n-actual[i])<1e-7);
}

function valid(stage,state) {
  if (!Array.isArray(state) || state.length!==stage.dials.length) return false;
  if (stage.mode===1 && state[0]>=state[1]) return false;
  return stage.dials.every(({min,max},i)=>Number.isInteger(state[i]) && state[i]>=min && state[i]<=max &&
    (stage.movable.includes(i) || stage.initial[i]===state[i]));
}

function move(stage,state,key) {
  if (typeof key!=='string' || !/^[0-4][+-]$/.test(key)) return null;
  const i=Number(key[0]);
  if (!stage.movable.includes(i)) return null;
  const {min,max,wrap}=stage.dials[i];
  const next=state.slice();
  next[i]+=key[1]==='+' ? 1 : -1;
  if (wrap && next[i]>max) next[i]=min;
  if (wrap && next[i]<min) next[i]=max;
  return valid(stage,next)?next:null;
}

// Enumerate the instrument settings once, only on the first request
// for guidance. This keeps equivalent patterns and angles available.
function calibrations(stage,won) {
  const state=stage.initial.slice();
  const solutions=[];
  function visit(index) {
    if (index===stage.movable.length) {
      if (valid(stage,state) && won(state)) solutions.push(state.slice());
      return;
    }
    const id=stage.movable[index];
    const {min,max}=stage.dials[id];
    for(let n=min;n<=max;n++) {
      state[id]=n;
      visit(index+1);
    }
  }
  visit(0);
  return solutions;
}

function distance(spec,value,goal) {
  let delta=goal-value;
  const span=spec.max-spec.min+1;
  if (spec.wrap && Math.abs(delta)>span/2) delta-=Math.sign(delta)*span;
  return delta;
}

function route(stage,state,targets) {
  let best=null;
  for(const goal of targets) {
    const steps=stage.dials.map((spec,i)=>distance(spec,state[i],goal[i]));
    const cost=steps.reduce((n,d)=>n+Math.abs(d),0);
    if (best==null || cost<best.cost) best={steps,cost};
  }
  if (!best) return null;
  const commands=[];
  // Slits must remain narrower than their pitch. Reduce width or
  // increase pitch first if the other control would collide.
  while(commands.length<best.cost) {
    let advanced=false;
    for(const [i,amount] of best.steps.entries()) {
      if (!amount) continue;
      const key=i+(amount>0?'+':'-');
      const next=move(stage,state,key);
      if (!next) continue;
      commands.push(key);
      best.steps[i]-=Math.sign(amount);
      state=next;
      advanced=true;
      break;
    }
    if (!advanced) return null;
  }
  return commands;
}

export function experiment(mode,level) {
  if (!Number.isInteger(mode)||!collections[mode]||!Number.isInteger(level)||level<0||level>7) {
    throw new RangeError('Unknown wave experiment');
  }
  const {reference,...source}=collections[mode][level];
  const dials=[fieldDials,slitDials,polarDials][mode].slice(0,source.initial.length);
  const stage={...source,mode,dials,movable:source.movable??dials.map((_,i)=>i)};
  const output=measure(mode,stage);
  stage.goal=output(reference);
  const won=state=>matches(mode,stage.goal,output,state);
  let targets;
  return {
    mode,level,stage,output,won,
    valid:state=>valid(stage,state),
    move:(state,key)=>move(stage,state,key),
    solve(state) {
      targets ??= calibrations(stage,won);
      return route(stage,state,targets);
    }
  };
}
