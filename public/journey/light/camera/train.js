// Small-angle ray vectors in cm and radians. Translation changes height;
// a thin lens changes slope. The signed focal length sets the lens type.
export const railLength=100;
export const lenses=[-30,-20,-15,-10,10,15,20,25,30,40];
export const openings=[2,4,6,8];
export const heights=[1,2,3,4,5];
export const colours=['#83f0dc','#ffcd7e','#f49eab','#a6baff'];
export const examples=[
  {
    name:['한 렌즈의 실상','One real image'],
    height:3,screen:60,glass:[{at:30,f:15,r:6}]
  },
  {
    name:['같은 크기로 두 번','Two equal relays'],
    height:2,screen:80,glass:[{at:20,f:10,r:6},{at:60,f:10,r:6}]
  },
  {
    name:['평행한 다발','Parallel bundle'],
    height:2,screen:80,glass:[{at:20,f:20,r:4}]
  },
  {
    name:['빛을 펴는 렌즈','Diverging glass'],
    height:1,screen:65,glass:[{at:25,f:-30,r:4}]
  },
  {
    name:['작은 구경의 효과','Small aperture'],
    height:4,screen:85,glass:[{at:30,f:20,r:8},{at:55,f:10,r:2}]
  }
];

const station=n=>Number.isInteger(n)&&n%5===0;
export function validRig(rig) {
  return !!rig && heights.includes(rig.height) && station(rig.screen) &&
    rig.screen>=15 && rig.screen<=railLength &&
    Array.isArray(rig.glass) && rig.glass.length<=4 &&
    Array.from(rig.glass).every((lens,i)=>lens && lenses.includes(lens.f) &&
      openings.includes(lens.r) && station(lens.at) && lens.at<rig.screen &&
      lens.at>(i===0?0:rig.glass[i-1].at));
}
export function rigCopy({height,screen,glass}) {
  return {height,screen,glass:glass.map(({at,f,r})=>({at,f,r}))};
}
export function sweep(rig,h,slope) {
  let x=0;
  const points=[{x,h,slope}];
  for(const lens of rig.glass) {
    h+=slope*(lens.at-x);
    x=lens.at;
    if(Math.abs(h)>lens.r+1e-9) {
      points.push({x,h,slope});
      return {points,blocked:x};
    }
    slope-=h/lens.f;
    points.push({x,h,slope});
  }
  h+=slope*(rig.screen-x);
  points.push({x:rig.screen,h,slope});
  return {points,blocked:null};
}

// The envelope of accepted incident slopes is the intersection of one
// interval per aperture. This avoids missing a thin bundle between samples.
export function aperture(rig,h) {
  let a=h,b=0,c=0,d=1;
  let x=0,low=-Infinity,high=Infinity;
  for(const lens of rig.glass) {
    a+=(lens.at-x)*c;
    b+=(lens.at-x)*d;
    if(Math.abs(b)<1e-9) {
      if(Math.abs(a)>lens.r) return null;
    } else {
      const first=(-lens.r-a)/b;
      const last=(lens.r-a)/b;
      low=Math.max(low,Math.min(first,last));
      high=Math.min(high,Math.max(first,last));
    }
    if(high-low<1e-9) return null;
    x=lens.at;
    c-=a/lens.f;
    d-=b/lens.f;
  }
  if(!rig.glass.length) return {low:-0.05,high:0.05};
  return {low,high};
}

export function inspect(rig) {
  if(!validRig(rig)) throw new RangeError('Invalid optical rail');
  const limit=aperture(rig,rig.height);
  if(!limit) return {kind:'blocked',rays:[],spot:null};
  const rays=Array.from({length:7},(_,i)=>
    sweep(rig,rig.height,limit.low+(limit.high-limit.low)*i/6));
  const first=rays[0].points.at(-1);
  const last=rays.at(-1).points.at(-1);
  const spot=Math.abs(last.h-first.h);
  const delta=last.slope-first.slope;
  if(Math.abs(delta)<1e-9) return {kind:'parallel',rays,spot};
  const offset=(first.h-last.h)/delta;
  const x=rig.screen+offset;
  const h=first.h+first.slope*offset;
  const exit=rig.glass.at(-1)?.at??0;
  const kind=!rig.glass.length?'empty':x<=exit?'virtual':
    Math.abs(offset)<1e-6?'focused':offset>0?'beyond':'before';
  return {rays,kind,x,h,spot};
}

export function alter(rig,change) {
  const copy=rigCopy(rig);
  if(change.key==='screen'||change.key==='height') copy[change.key]=change.value;
  else if(change.key==='add') {
    let at=5;
    while(copy.glass.some(l=>l.at===at)) at+=5;
    copy.glass.push({at,f:20,r:4});
    copy.glass.sort((a,b)=>a.at-b.at);
  } else {
    if(!Number.isInteger(change.i)||!copy.glass[change.i]) return rig;
    if(change.key==='remove') copy.glass.splice(change.i,1);
    else if(['at','f','r'].includes(change.key)) copy.glass[change.i][change.key]=change.value;
    else return rig;
  }
  if(!validRig(copy)||encode(copy)===encode(rig)) return rig;
  return copy;
}

const letter=n=>String.fromCharCode(n+65);
const value=s=>s.charCodeAt(0)-65;
function check(s) {
  let residue=0;
  for(const c of s) residue=(residue*31+value(c))%23;
  return letter(residue);
}
export function encode(rig) {
  if(!validRig(rig)) throw new RangeError('Invalid optical rail');
  const row=letter(rig.height)+letter(rig.screen/5)+rig.glass
    .map(l=>letter(l.at/5)+letter(lenses.indexOf(l.f))+letter(openings.indexOf(l.r))).join('');
  return 'FX1-'+row+check(row);
}
export function decode(code) {
  if(typeof code!=='string'||code.length>40) return null;
  const s=code.trim().toUpperCase();
  if(!/^FX1-[A-Z]{3}(?:[A-Z]{3}){0,4}$/.test(s)) return null;
  const row=s.slice(4,-1);
  if(check(row)!==s.at(-1)) return null;
  const rig={height:value(row[0]),screen:value(row[1])*5,glass:[]};
  for(let i=2;i<row.length;i+=3) {
    rig.glass.push({at:value(row[i])*5,f:lenses[value(row[i+1])],r:openings[value(row[i+2])]});
  }
  return validRig(rig)?rig:null;
}
