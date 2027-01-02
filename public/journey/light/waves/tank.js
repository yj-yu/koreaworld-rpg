import { tau } from './physics.js';

export const presets=[
  {name:['두 샘','Twin springs'],wave:5,sources:[[-6,-3,2,0],[-6,3,2,0]],probe:[6,0]},
  {name:['고요한 축','A quiet axis'],wave:4,sources:[[-8,0,3,0],[8,0,3,4]],probe:[0,-5]},
  {name:['세 줄의 물결','Three ripples'],wave:6,sources:[[-8,-4,2,0],[-8,0,2,2],[-8,4,2,4]],probe:[8,-3]},
  {name:['네 귀퉁이','Four corners'],wave:7,sources:[[-7,-5,3,0],[7,-5,3,2],[7,5,3,4],[-7,5,3,6]],probe:[0,0]}
];

export function initial(which=0) {
  const {wave,sources,probe}=presets[which];
  return {wave,sources:sources.map(s=>s.slice()),probe:probe.slice()};
}

function within(n,low,high) {
  return Number.isInteger(n) && n>=low && n<=high;
}

function point(p,size) {
  return Array.isArray(p) && p.length===size && within(p[0],-12,12) && within(p[1],-8,8);
}

export function validTank(state) {
  if(!state || !within(state.wave,3,12) || !point(state.probe,2) ||
    !Array.isArray(state.sources) || !within(state.sources.length,1,4)) return false;
  for(const s of state.sources) {
    if (!point(s,4) || !within(s[2],1,4) || !within(s[3],0,7)) return false;
  }
  return true;
}

// Independent circular waves with uniform amplitude. There is no
// boundary reflection or distance attenuation in this teaching model.
export function vectorAt(state,x,y) {
  let real=0,imaginary=0,total=0;
  for(const [u,v,weight,phase] of state.sources) {
    const angle=tau*(Math.hypot(x-u,y-v)/state.wave+phase/8);
    real+=weight*Math.cos(angle);
    imaginary+=weight*Math.sin(angle);
    total+=weight;
  }
  return [real/total,imaginary/total];
}

export function heightAt([x,y],cycle) {
  return x*Math.cos(tau*cycle)+y*Math.sin(tau*cycle);
}

export function strength([x,y]) {
  return Math.min(1,x*x+y*y);
}

export function raster(state,width,height) {
  const real=new Float32Array(width*height);
  const imag=new Float32Array(width*height);
  for(let row=0;row<height;row++) for(let col=0;col<width;col++) {
    const i=row*width+col;
    const vector=vectorAt(state,(col+.5)*24/width-12,(row+.5)*16/height-8);
    real[i]=vector[0];
    imag[i]=vector[1];
  }
  return {real,imag};
}

function snapshot(state) {
  return {wave:state.wave,sources:state.sources.map(s=>s.slice()),probe:state.probe.slice()};
}

export const limit=40;
export function restoreTank(value) {
  if(value==null) return {v:1,frames:[initial()],cursor:0};
  const {v,frames,cursor}=value;
  if(v!==1 || !Array.isArray(frames) || !within(frames.length,1,limit) ||
    !within(cursor,0,frames.length-1)) return null;
  for(const frame of frames) if(!validTank(frame)) return null;
  return {v,frames:frames.map(snapshot),cursor};
}

export function push(log,state) {
  if(!validTank(state)) return log;
  const next=snapshot(state);
  if(JSON.stringify(next)===JSON.stringify(log.frames[log.cursor])) return log;
  const frames=log.frames.slice(0,log.cursor+1);
  frames.push(next);
  if(frames.length>limit) frames.shift();
  return {v:1,frames,cursor:frames.length-1};
}

export function place(state,index,x,y) {
  if(!point([x,y],2) || !within(index,-1,state.sources.length-1)) return state;
  const next=snapshot(state);
  const dest=index===-1?next.probe:next.sources[index];
  dest[0]=x;
  dest[1]=y;
  return next;
}

export function adjust(state,index,key) {
  if(typeof key!=='string' || !within(index,-1,state.sources.length-1)) return state;
  if(/^preset-[0-3]$/.test(key)) return initial(Number(key.slice(-1)));
  const next=snapshot(state);
  const source=next.sources[index];
  const position=source??next.probe;
  const delta=key.endsWith('+')?1:-1;
  if(key==='add' && next.sources.length<4) {
    next.sources.push([0,0,2,0]);
  } else if(key==='remove' && source && next.sources.length>1) {
    next.sources.splice(index,1);
  } else if(/^[xy][+-]$/.test(key)) {
    position[key[0]==='x'?0:1]+=delta;
  } else if(/^wave[+-]$/.test(key)) {
    next.wave+=delta;
  } else if(source && /^phase[+-]$/.test(key)) {
    source[3]=(source[3]+delta+8)%8;
  } else if(source && /^power[+-]$/.test(key)) {
    source[2]+=delta;
  } else return state;
  return validTank(next)?next:state;
}
