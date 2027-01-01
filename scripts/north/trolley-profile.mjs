// Offline profile of the optional Pyongyang and Hamhung trolleybus routes.
// Keep the baked wheel heights and wire spans with the optional vehicle.
import assert from 'node:assert/strict';
import { readFileSync,writeFileSync } from 'node:fs';
import { inflateRawSync,deflateRawSync } from 'node:zlib';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { service } from '../../public/app-ext/north-transit.js';
import { streetSampler } from './street-sampler.mjs';

const url=name=>new URL('../../public/'+name,import.meta.url);
const read=name=>readFileSync(url(name));
const manifest=JSON.parse(read('chunks/manifest.json'));
globalThis.fetch=async path=>{
  try{return new Response(path instanceof URL && path.protocol==='file:'?readFileSync(path):read(path));}
  catch{return new Response(null,{status:404});}
};
const w=createKoreaStreamer({manifest,assetUrl:s=>s,scene:null});
await w.readyP;
await w.enableNorth();
const hamhung=process.argv.includes('--hamhung');
const output=hamhung?'hamhung-trolley.bin':'trolley.bin';
const data=JSON.parse(readFileSync(hamhung?'hamhung-lanes.json':'trolley-lanes.json'));
const line=service(data), {length,xy}=line;
const {hypot,min,max,round,ceil}=Math;
const samples=Array.from({length:ceil(length/7)},(_,i)=>xy(i*7));
const {collider,ground,trees}=await streetSampler(w,manifest,samples);
const stops=JSON.parse(inflateRawSync(read('north/stops.bin')));
function normal(d){
  const [a,b]=xy(d-2.7),[u,v]=xy(d+2.7),r=hypot(u-a,v-b);
  return [(b-v)/r,(u-a)/r];
}

// Test the front and rear tracks over a complete lap. The road mesh
// already includes its bridge and junction profiles, unlike raw terrain.
// Short polygon seams at the Hamhung bridge approaches. Use the
// contact heights on both sides along the wheel track, within one
// tyre diameter. At the Seomun join, the road and kerb coincide
// below the interpolated running surface for at most 20 cm.
function joint(a,b,u,v){
  const foot=side=>{
    for(let i=1;i<=13;i++){
      const s=.05*i, x=a+v*s*side,z=b-u*s*side,y=collider.roadAt(x,z);
      if(Number.isFinite(y) && !(collider.sidewalkAt(x,z)>=y))return [s,y];
    }
    throw Error('Hamhung road discontinuity '+[a,b]);
  };
  const [left,y]=foot(-1),[right,h]=foot(1);
  const width=left+right,step=Math.abs(y-h),lip=collider.sidewalkAt(a,b);
  const limit=Number.isFinite(lip) ? .201 : .651;
  assert.ok(width<=limit && step<.12,'Road seam '+[a,b,width,step]);
  return (y*right+h*left)/width;
}

const profile=[];
let seams=0;
for(let n=0;n<length*10-1;n+=2){
  const d=n*.1,[x,z]=xy(d),[u,v]=normal(d);
  const row=[n];
  for(const side of [-.94,.94]) {
    const a=x+u*side,b=z+v*side;
    let top=collider.roadAt(a,b);
    if(hamhung&&(!Number.isFinite(top)||collider.sidewalkAt(a,b)>=top)){
      top=joint(a,b,u,v);
      seams++;
    }else if(!Number.isFinite(top)){
      // Two triangle joins are narrower than one step of this sampler.
      // Interpolate across a seam only with actual road on BOTH sides.
      const left=collider.roadAt(a+v*.21,b-u*.21),right=collider.roadAt(a-v*.21,b+u*.21);
      assert.ok(Number.isFinite(left+right)&&Math.abs(left-right)<.12,'Disconnected road '+[d,side,left,right]);
      top=.5*(left+right);
      seams++;
    }
    assert.ok(!(collider.sidewalkAt(a,b)>=top),'Wheel on pavement '+[d,side]);
    row.push(round(100*max(top,ground(a,b))));
  }
  assert.ok(!collider.push({x,z},1.29,(row[1]+row[2])*.005+.6),'Building at '+d);
  profile.push(row);
}
profile.push([round(length*10),...profile[0].slice(1)]);
assert.ok(seams<=(hamhung?16:4));

// Piecewise linear interpolation is sufficient between changes in slope.
// Bound the error for BOTH rails of the tyre track, including corners.
function simplify(rows,tolerance,span){
  const keep=[rows[0]];
  function split(i,j){
    const a=rows[i],b=rows[j];
    let index=-1,best=tolerance;
    for(let k=i+1;k<j;k++){
      const p=rows[k],t=(p[0]-a[0])/(b[0]-a[0]);
      for(let f=1;f<p.length;f++){
        const err=Math.abs(p[f]-a[f]-(b[f]-a[f])*t);
        if(err>best){index=k;best=err;}
      }
    }
    if(index<0 && b[0]-a[0]>span && j>i+1)index=(i+j)>>1;
    if(index>0){split(i,index);split(index,j);}
    else keep.push(b);
  }
  split(0,rows.length-1);
  return keep;
}
// A 48 cm radius tyre starts climbing the raised lip before its axle
// passes over it. Use the circular contact envelope across the two
// samples on either side. Keep the wiring on the unmodified road grade.
const samplesPerLap=profile.length-1;
const tyres=profile.slice(0,-1).map(([d,l,r],i)=>{
  const heights=[d,l,r];
  for(const step of [-2,-1,1,2]){
    const [,a,b]=profile[(i+step+samplesPerLap)%samplesPerLap];
    const rise=48-Math.sqrt(48**2-(20*step)**2);
    heights[1]=max(heights[1],round(a-rise));
    heights[2]=max(heights[2],round(b-rise));
  }
  return heights;
});
tyres.push([profile.at(-1)[0],...tyres[0].slice(1)]);
data.grade=simplify(tyres,1.1,420).flat();

// Contact wires follow the outside lane. Extra bends pin the wire on
// the two terminal loops. Heights are engineering estimates in cm.
const overhead=[];
for(let i=0;i<profile.length;i+=4){
  const [n,l,r]=profile[i],[x,z]=xy(n/10);
  overhead.push([n,round(x*100),round(z*100),566+round((l+r)/2)]);
}
overhead.push([profile.at(-1)[0],...overhead[0].slice(1)]);
if(overhead.at(-2)[0]===overhead.at(-1)[0])overhead.splice(-2,1);
const wire=simplify(overhead,9,320);
data.wire=wire.flat();

// Attach each transverse cable to firm ground at both ends. Keep away
// from streets, mapped shelters, walls and trees. At a bridge or junction
// use a longer span from the next eligible pair of supports.
const posts=[],spans=[];
function addSpan(d,a,b,h){
  const dx=b[0]-a[0],dz=b[1]-a[1],n=hypot(dx,dz);
  if(n>4700)return;
  for(const [,x,z,,u,v] of spans){
    // Each cable may carry the opposite direction as well. Do not
    // double up on a transverse route or cross at an acute angle.
    const p=((x-a[0])*dz-(z-a[1])*dx)/n;
    const q=((u-a[0])*dz-(v-a[1])*dx)/n;
    if(min(p,q)>1940 || max(p,q)<-1940)continue;
    const e=((x-a[0])*dx+(z-a[1])*dz)/n;
    const f=((u-a[0])*dx+(v-a[1])*dz)/n;
    if(min(e,f)<n && max(e,f)>0)return;
  }
  posts.push(a,b);
  spans.push([round(d*10),...a,...b,round(h*100)+637]);
  return true;
}

// Four pairs on the Mansu Bridge kerbs. These stand on the rendered
// deck, several metres above the Pothong. Never plant poles in the river.
if(!hamhung){
  const bridge=JSON.parse(readFileSync(new URL('./heritage.json',import.meta.url))).find(s=>s.key==='mansuBridge');
  const {lon,lat,kx,kz}=manifest.origin;
  const mx=(bridge.lon-lon)*kx,mz=(lat-bridge.lat)*kz;
  const angle=bridge.angle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  for(const u of [-48,-16,16,48]){
    const x=mx+c*u,z=mz+s*u;
    const foot=v=>{
      const a=x-s*v,b=z+c*v,y=collider.roadAt(a,b);
      assert.ok(y>ground(a,b)+.6,'Bridge kerb height at '+[u,v]);
      return [round(a*100),round(b*100),round(y*100)];
    };
    const d=line.nearest(x-s*7,z+c*7).arc;
    assert.ok(addSpan(d,foot(-10.56),foot(10.56),collider.roadAt(x,z)));
  }
}
const clear=(x,z)=>{
  if(trees.some(([u,v])=>(x-u)**2+(z-v)**2<2.7**2))return false;
  if(stops.some(([u,v])=>(x-u*.01)**2+(z-v*.01)**2<5.9**2))return false;
  return !posts.some(([u,v])=>(x-u*.01)**2+(z-v*.01)**2<10**2);
};
function verge(d,side){
  const [a,b]=xy(d),[u,v]=normal(d);
  const h=collider.roadAt(a,b);
  if(!Number.isFinite(h))return;
  for(let i=3.4;i<38;i+=.4){
    const x=round((a+i*side*u)*100)/100,z=round((b+i*side*v)*100)/100;
    if(Number.isFinite(collider.roadAt(x,z)) || Number.isFinite(collider.roadAt(x-u*side*.7,z-v*side*.7)))continue;
    const y=max(ground(x,z),collider.sidewalkAt(x,z));
    if(!Number.isFinite(y) || Math.abs(y-h)>1.6 || collider.push({x,z},.6,y+1.5) || !clear(x,z))continue;
    return [round(x*100),round(z*100),round(y*100)];
  }
}
for(let d=0;d<length;d+=4){
  const a=verge(d,-1),b=verge(d,1);
  if(!a||!b)continue;
  const [x,z]=xy(d);
  const h=collider.roadAt(x,z);
  if(addSpan(d,a,b,h))d+=28;
}
data.spans=spans.flat();
const bytes=deflateRawSync(Buffer.from(JSON.stringify(data)),{level:9});
if(process.argv.includes('--preview'))writeFileSync(output,bytes);
else writeFileSync(url('north/'+output),bytes);
console.log('Route',data.line,'length',length,'seams',seams,'heights',data.grade.length/3,
  'contacts',wire.length,'cross spans',spans.length,'bytes',bytes.length);
