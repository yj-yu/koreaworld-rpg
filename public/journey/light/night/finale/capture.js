// Positions in horizontal image pixels on a cylindrical panorama. The
// narrow camera pans at a constant rate. Each tick is a quarter second.
// Subject sizes are illustrative. Blur is integrated over the shutter
// interval centred on the sample, using the extrema of the relative path.
const sequences=[
  {v:36,a:0,x:28,y:85,offset:1,gap:4,pan:36,light:1,iso:1,zone:10},
  {v:26,a:4,x:52,y:142,offset:3,gap:5,pan:34,light:0,iso:3,zone:5},
  {v:32,a:8,x:46,y:64,offset:5,gap:4,pan:50,light:-1,iso:4,zone:6},
  {v:64,a:-8,x:42,y:109,offset:4,gap:6,pan:44,light:-1,iso:5,zone:11}
];
export const times=[1/8,1/16,1/32,1/64,1/128];
export const exposures=['1/8','1/16','1/32','1/64','1/128'];
export const shots=[0,1,2];
function path(scene,t) {
  return scene.x+scene.v*t+0.5*scene.a*t*t;
}

export function script(level) {
  if(!Number.isInteger(level)||level<0||level>=sequences.length) throw new RangeError('Unknown film');
  const s=sequences[level];
  const marks=shots.map(i=>path(s,(s.offset+i*s.gap)/4));
  const options={
    offset:[1,2,3,4,5,6],
    gap:level===0?[4]:[2,3,4,5,6],
    pan:[18,26,34,36,40,44,50,58,66],
    shutter:level===0?[1]:[0,1,2,3,4],
    gain:level===0?[0]:Array.from({length:s.iso+1},(_,i)=>i)
  };
  const start=Object.fromEntries(Object.entries(options).map(([k,v])=>[k,v[0]]));
  return {level,v:s.v,a:s.a,x:s.x,y:s.y,light:s.light,zone:s.zone,marks,options,start};
}
export function position(scene,time,pan,begin) {
  const x=path(scene,time);
  const center=scene.marks[0]+pan*(time-begin);
  return {x,center,relative:x-center};
}
export function smear(scene,time,pan,shutter) {
  const half=times[shutter]/2;
  const speed=scene.v+scene.a*time-pan;
  const distance=dt=>speed*dt+0.5*scene.a*dt*dt;
  const values=[distance(-half),distance(half)];
  if(scene.a!==0) {
    const turn=-speed/scene.a;
    if(Math.abs(turn)<half) values.push(distance(turn));
  }
  return Math.max(...values)-Math.min(...values);
}

export function shoot(scene,p,i) {
  const time=(p.offset+p.gap*i)/4;
  const pose=position(scene,time,p.pan,p.offset/4);
  const blur=smear(scene,time,p.pan,p.shutter);
  const error=pose.x-scene.marks[i];
  const ev=scene.light+p.gain-p.shutter;
  const lined=Math.abs(error)<0.01;
  const centred=Math.abs(pose.relative)<=scene.zone+0.001;
  const sharp=blur<=0.5+1e-8;
  const lit=ev===0;
  return {time,...pose,blur,error,ev,lined,centred,sharp,lit,ok:lined&&centred&&sharp&&lit};
}
export function check(scene,p) {
  return shots.map(i=>shoot(scene,p,i));
}

export function accepted(scene,p) {
  return !!p&&Object.keys(scene.options).every(k=>scene.options[k].includes(p[k]));
}
export function change(scene,state,key,value) {
  if(!Object.hasOwn(scene.options,key)||!scene.options[key].includes(value)||
     value===state.dials[key]) return state;
  return {
    dials:{...state.dials,[key]:value},
    moves:state.moves+1,
    history:[...state.history.slice(-25),state.dials]
  };
}
export function rewind(state) {
  if(!state.history.length) return state;
  return {dials:state.history.at(-1),moves:state.moves-1,history:state.history.slice(0,-1)};
}
export function resume(scene,draft) {
  const start={dials:{...scene.start},moves:0,history:[]};
  if(draft?.v!==1 || draft.level!==scene.level ||
     !accepted(scene,draft.dials) || !Number.isInteger(draft.moves) ||
     draft.moves>100000 || !Array.isArray(draft.history) || draft.history.length>26 ||
     draft.moves<draft.history.length || !draft.history.every(p=>accepted(scene,p))) return start;
  const copy=p=>Object.fromEntries(Object.keys(scene.options).map(k=>[k,p[k]]));
  return {moves:draft.moves,dials:copy(draft.dials),history:draft.history.map(copy)};
}

// First lock the three world marks. Only then search the remaining
// camera settings, preserving as many of the player's choices as possible.
export function plan(scene,current) {
  const {offset,gap,pan,shutter,gain}=scene.options;
  const best=[];
  for(const start of offset) {
    if(Math.abs(path(scene,start/4)-scene.marks[0])>0.01) continue;
    for(const step of gap) {
      if(Math.abs(path(scene,(start+step)/4)-scene.marks[1])>0.01) continue;
      for(const speed of pan) for(const exposure of shutter) for(const sensitivity of gain) {
        const p={offset:start,gap:step,pan:speed,shutter:exposure,gain:sensitivity};
        if(check(scene,p).every(r=>r.ok)) best.push(p);
      }
    }
  }
  const cost=p=>Object.keys(p).filter(k=>current[k]!==p[k]).length;
  return best.sort((a,b)=>cost(a)-cost(b)||a.gain-b.gain)[0];
}
