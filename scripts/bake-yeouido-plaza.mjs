// Run with --refit after fitting the 1 m plaza. Add --check to verify the result.
import {createPathSampler} from './yeouido-path-height.mjs';
import earcut from '../src/earcut.js';
import fs from 'node:fs';
import { heightAt } from './bake-props.mjs';
import { decodeChunk } from '../src/chunk-format.js';

// OpenStreetMap contributors, ODbL, relation 6033901, ways 402253987/8.
// Corners ordered from the NW side, clockwise. http://www.openstreetmap.org/relation/6033901
const outlines = [
  [[126.9291031,37.5311473],[126.9296092,37.5314792],[126.9300999,37.5312557],[126.9295744,37.5309274]],
  [[126.9280329,37.5304009],[126.9291031,37.5310863],[126.9295242,37.5308874],[126.928441,37.5302044]],
];
const read = name => fs.readFileSync('public/chunks/' + name);
const man=JSON.parse(read('manifest.json'));
const O=man.origin;
const round = x => Math.round(x*1000)/1000;
const point = ([x,z]) => [round(x),round(heightAt(x,z)),round(z)];
const pads = outlines.map(ring => ring.map(([lon,lat]) => [(lon-O.lon)*O.kx,(O.lat-lat)*O.kz]));
const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
const at = ([a,b,c,d],u,v) => mix(mix(a,b,u),mix(d,c,u),v);

// Clip to both triangles of each DEM cell, including the diagonal. Interpolating
// only the four corners would put the paving several metres above the paths.
function clip(poly, distance) {
  const result = [];
  for (let i=0;i<poly.length;i++) {
    const a=poly[i], b=poly[(i+1)%poly.length], da=distance(a), db=distance(b);
    if (da>=0) result.push(a);
    if ((da<0)!==(db<0)) result.push(mix(a,b,da/(da-db)));
  }
  return result;
}
const floors = [], jets = [];
// Keep the long faces on level pavement and the planar stair bed.
// Only the crest, toe and uneven bank need the 1 m survey triangles.
function paved(cell, x, z, d) {
  for (const f of [p=>p[0]-x,p=>x+d-p[0],p=>p[1]-z,p=>z+d-p[1]]) cell=clip(cell,f);
  if (cell.length < 3) return;
  const a=heightAt(x,z), b=heightAt(x+d,z), c=heightAt(x,z+d), e=heightAt(x+d,z+d);
  if (d > 1) {
    for(let u=0;u<=d;u++)for(let v=0;v<=d;v++) {
      const y=u+v<=d ? (a*(d-u-v)+b*u+c*v)/d : (e*(u+v-d)+b*(d-v)+c*(d-u))/d;
      if (Math.abs(y-heightAt(x+u,z+v))<.0001) continue;
      const step=d/2;
      for(let i=0;i<d;i+=step)for(let j=0;j<d;j+=step) paved(cell,x+i,z+j,step);
      return;
    }
  }
  const store = poly => {
    const face = [];
    for (const [a,b,u,v] of poly) {
      const p = [...point([a,b]),round(u*100),round(v*40)];
      if (!face.some(q=>p[0]===q[0] && p[2]===q[2])) face.push(p);
    }
    if (face.length>=3) floors.push(face);
  };
  if (Math.abs(a+e-b-c)<.0001) store(cell);
  else for (const sign of [-1,1]) store(clip(cell,p=>sign*(p[0]+p[1]-x-z-d)));
}
for (const pad of pads) {
  const ring=pad.map(([x,z],i)=>[x,z,...[[0,0],[1,0],[1,1],[0,1]][i]]);
  for (let x=-4410;x<-4220;x+=16) for (let z=3880;z<4030;z+=16) paved(ring,x,z,16);
  // Central group of vertical sprays, rather than two rows of garden arches.
  // Radius, placement and operating heights are illustrative.
  if(pad===pads[1]) for(let i=0;i<31;i++){
    const a=i*Math.PI*2/(i<20?20:10),r=i<20?3.9:i<30?1.95:0;
    const [x,z]=[-4328,3962]; // flatter patch within the centre of the lower terrace
    jets.push([...point([x+Math.sin(a)*r,z+Math.cos(a)*r]),i<20?1.35:i<30?2.35:3.9]);
  }
}
// Terraces are visual stone nosings on the existing sloping ground.
// Preserve the flat centre crossing and keep each reveal below one riser.
const stones=[];
for(const pad of pads){
  const count=pad===pads[0]?5:10;
  for(let i=0;i<count;i++) {
    const u=(i+.5)/count;
    for(const side of [0,1]){
      const pt=(offset,d)=>point(at(pad,u+offset/count,side?1-d:d));
      const taper=(i+side)%3!==0;
      for(let row=0;row<5;row++){
        const d=.012+row*.022, w=taper?.456-row*.039:.45;
        const base=side===1?0xc4b49e:0xd1c4b2;
        stones.push([base,pt(-w,d),pt(w,d),pt(w,d+.021),pt(-w,d+.021)]);
      }
    }
    if(i%2 && (count===5 || Math.abs(u-.59)>.13)) {
      const v=i%4===1?.29:.72;
      stones.push([0xb4a998,...[[-.28,0],[.28,0],[.19,.025],[-.28,.025]].map(([a,b])=>point(at(pad,u+a/count,v+b)))]);
    }
  }
}
const roads=[], buildings=[];
for (const id of ['-9_7','-9_8','-8_7','-8_8']) {
  const c=decodeChunk(Uint8Array.from(read('c_'+id+'.bin')).buffer);
  roads.push(...c.roads);
  buildings.push(...c.buildings);
}
const props=JSON.parse(read('bake.json')).filter(([,x,,z])=>x>-4460&&x<-3800&&z>3800&&z<4460);
function clear(x,z,r) {
  if (props.some(([,a,,b])=>Math.hypot(x-a,z-b)<r+3)) return false;
  for (const {pts:p,w} of [...roads,...buildings]) {
    let inside=false;
    for (let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
      const a=p[j],b=p[j+1],dx=p[i]-a,dz=p[i+1]-b;
      if (!w && (b>z)!==(p[i+1]>z) && x<a+dx*(z-b)/dz) inside=!inside;
      if (i===0 && w) continue;
      const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
      if (Math.hypot(a+t*dx-x,b+t*dz-z)<r+(w?w/2+1:2)) return false;
    }
    if (inside) return false;
  }
  return true;
}
// Estimated planting strips on the two flanks and picnic lawns east of Mapo Bridge.
const beds=[], mats=[];
let seed=6033901;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
for (const [a,b] of [[[-4416,3998],[-4324,3925]],[[-4366,4032],[-4273,3960]],[[-4321,3916],[-4282,3885]],[[-4340,4048],[-4245,4019]],[[-4095,4055],[-3950,4165]]]) {
  for (let i=0;i<35;i++) {
    const [x,z]=mix(a,b,i/35).map(v=>v+rand()*2-1);
    if (heightAt(x,z)>5 && clear(x,z,1.6)) beds.push(point([x,z]));
  }
}
function placeMat(x,z,spacing) {
  if (z>4210 || mats.some(([a,,b])=>Math.hypot(a-x,b-z)<spacing) || !clear(x,z,2.2)) return;
  const y=heightAt(x,z);
  const dx=(heightAt(x+1,z)-heightAt(x-1,z))/2, dz=(heightAt(x,z+1)-heightAt(x,z-1))/2;
  if (y<6 || y>15 || Math.hypot(dx,dz)>.105) return;
  if ([-1.5,0,1.5].some(a=>[-1.5,0,1.5].some(b=>Math.abs(heightAt(x+a,z+b)-y-a*dx-b*dz)>.024))) return;
  mats.push([...point([x,z]),round(dx),round(dz)]);
}
for(let i=0;i<600 && mats.length<22;i++){
  const x=-4090+rand()*180;
  placeMat(x,4085+(x+4090)*.76+rand()*46,7);
}
// Korean cherry trees are illustrative. Keep the path, both plaza polygons
// and views across the water open. Exclude steep banks and the bridge approach.
const trees=[], signs=[];
for (const [a,b,n] of [
  [[-4383,4043],[-4216,4021],20],
  [[-4372,3988],[-4314,3941],10],
  [[-4270,3963],[-4370,4037],14],
  [[-4109,4108],[-3982,4263],21],
]) for(let j=0;j<n;j++) {
  const [x,z]=mix(a,b,(j+rand()*.4)/n);
  const u=x+rand()*5-2.5,v=z+rand()*7-3.5;
  if (pads.some(ring=>ring.every(([px,pz],k)=>{
    const [qx,qz]=ring[(k+1)%4];
    return (qx-px)*(v-pz)-(qz-pz)*(u-px)>-3*Math.hypot(qx-px,qz-pz);
  }))) continue;
  if (!clear(u,v,2.4) || [...trees,...mats].some(([i,,k])=>Math.hypot(u-i,v-k)<6)) continue;
  const h=heightAt(u,v);
  if (h<6 || [1,-1].some(d=>Math.abs(heightAt(u+d,v+d)-h)>.48)) continue;
  trees.push([...point([u,v]),round(.84+rand()*.37)]);
}
// Seoul Hangang HQ, /www/bbsPost/17/665/detail.do?mid=604. Approximate
// pickup signs on the park side of exits 3/2 and beside the plaza steps.
// Kiosk signs reference the two existing interactive booths, not new shops.
for(const [id,x,z,yaw] of [[1,-3981,4405,.75],[2,-4021,4366,.75],[3,-4367,4045,.1],
  ...props.filter(([k])=>k===30).map(([,a,,b,yaw])=>[0,a,b,yaw])]) {
  let placed=false;
  for(let r=id?0:5;r<=14 && !placed;r+=1) for(let j=0;j<16;j++) {
    const a=yaw+j*Math.PI/8, u=x+r*Math.sin(a),v=z+r*Math.cos(a);
    if (!clear(u,v,.45) || [...trees,...mats].some(([i,,k])=>Math.hypot(u-i,v-k)<2.5)) continue;
    if (Math.abs(heightAt(u,v)-heightAt(x,z))>1.1) continue;
    signs.push([id,...point([u,v]),yaw]);
    placed=true;
    break;
  }
  if (!placed) throw Error('No clear sign location at '+x);
}
// Seoul Media Hub photo 2008853: cantilevered circular shade sails.
const shades=[];
for(const [x,,z] of mats){
  if(shades.length===11) break;
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6+.35, u=x+2.2*Math.cos(a),v=z+2.2*Math.sin(a);
    if(!clear(u,v,.7) || trees.some(([a,,b])=>Math.hypot(x-a,z-b)<5)) continue;
    if(Math.abs(heightAt(u,v)-heightAt(x,z))>.38) continue;
    shades.push([...point([u,v]),x,z]);
    break;
  }
}
// Scattered bank trees leave gaps towards Mapo Bridge. Keep the civic
// footpath across the plaza unobstructed. All visitors are visual estimates.
const bank=[],waders=[];
for(const [a,b,n] of [
  [[-4422,3994],[-4323,3914],22], [[-4322,3909],[-4280,3880],9],
  [[-4256,3953],[-4223,3922],9], [[-4104,4054],[-3910,4170],36],
  [[-4082,4081],[-3927,4193],22]
]) for(let j=0;j<n;j++){
  const [x,z]=mix(a,b,j/n).map(v=>v+rand()*6-3);
  if(!clear(x,z,1.25) || heightAt(x,z)<5.6 || [...trees,...bank,...mats].some(([u,,v])=>Math.hypot(x-u,z-v)<5))continue;
  bank.push([...point([x,z]),round(.8+rand()*.72)]);
}
for(const pad of pads) for(let i=0;i<(pad===pads[0]?7:15);i++){
  const [a,b]=at(pad,.12+.76*rand(),.19+.62*rand());
  for(let j=0;j<2+i%3;j++){
    const x=a+2.7*Math.sin(j*2.1+i),z=b+1.65*Math.cos(j*2.1+i);
    if(Math.hypot(x+4328,z-3962)<4.6 || heightAt(x,z)<5 || waders.some(([u,,v])=>Math.hypot(u-x,v-z)<1.3)) continue;
    waders.push([...point([x,z]),round(Math.atan2(a-x,b-z)),round(.84+rand()*.25)]);
  }
}
// Smaller groups between the canopy rows, away from their posts.
for(let i=0;i<300 && mats.length<37;i++) {
  const x=-4020+rand()*72,z=4148+(x+4020)*.78+rand()*29;
  if([...trees,...bank].some(([u,,v])=>Math.hypot(u-x,v-z)<2.8) ||
      shades.some(([u,,v])=>Math.hypot(u-x,v-z)<2.5)) continue;
  placeMat(x,z,4.6);
}
// OSM contributors (ODbL) way 487940847 and service aisles 591933965-971.
// Projected metre coordinates. Stall spacing, occupancy and gate offsets estimated.
const boundary=[[-4103.6,4181],[-4124.5,4143.1],[-4137.1,4118.9],[-4137.6,4115.6],[-4135.8,4111.7],[-4133.9,4109.9],[-4131.6,4108.2],[-4143.7,4090],[-4151.7,4077.7],[-4177.7,4099.5],[-4178,4122.8],[-4178,4127.1],[-4178.4,4166.3],[-4177.8,4170.6],[-4176.2,4174.3],[-4170.9,4180.8],[-4105.6,4237.9],[-4098.8,4231.7],[-4088.4,4231.1],[-4079.5,4223.6]];
const lot=[],bays=[],aisles=[],paths=[];
function pave(ring) {
  const xx=ring.map(p=>p[0]),zz=ring.map(p=>p[1]);
  for(let x=Math.floor(Math.min(...xx)/10)*10;x<Math.max(...xx);x+=10)
    for(let z=Math.floor(Math.min(...zz)/10)*10;z<Math.max(...zz);z+=10) {
      let c=ring;
      for(const f of [p=>p[0]-x,p=>x+10-p[0],p=>p[1]-z,p=>z+10-p[1]]) c=clip(c,f);
      for(const s of [-1,1]){
        const p=clip(c,p=>s*(p[0]+p[1]-x-z-10));
        if(p.length>=3) lot.push(p.map(point));
      }
    }
}
const ix=earcut(boundary.flat());
for(let i=0;i<ix.length;i+=3)pave(ix.slice(i,i+3).map(k=>boundary[k]));
function ground(x,z,a) {
  const u=Math.cos(a),v=Math.sin(a);
  const slope=(i,j)=>round((heightAt(x+i,z+j)-heightAt(x-i,z-j))/2);
  return [...point([x,z]),round(a),slope(u,-v),round(slope(2*v,2*u)/2)];
}
const gate=ground(-4081.8,4227.6,.59);
const apron=(u,d)=>[gate[0]+.831*u+.556*d,gate[2]-.556*u+.831*d];
pave([apron(-4,-5),apron(4,-5),apron(4,18),apron(-4,18)]);
function inside(x,z){
  let hit=false;
  boundary.forEach(([a,b],i)=>{
    const [c,d]=boundary[(i+1)%boundary.length];
    if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))hit=!hit;
  });
  return hit;
}
function clearsAisles([x,,z,a]){
  for(const {pts:p,w} of roads){
    for(let i=2;i<p.length;i+=2){
      const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1];
      for(const d of [-1.45,0,1.45]){
        const u=x+d*Math.sin(a)-p[i-2],v=z+d*Math.cos(a)-p[i-1],t=Math.min(1,Math.max(0,(dx*u+dz*v)/(dx*dx+dz*dz||1)));
        if(Math.hypot(u-t*dx,v-t*dz)<w/2+1.12)return false;
      }
    }
  }
  return true
}
for(const [x,z] of [[-4143,4115],[-4133,4132],[-4125,4150],[-4116,4168],[-4106,4186],[-4097,4201],[-4156,4101]]){
  const {pts:p}=x===-4156?{pts:[-4156.1,4101.3,-4176.7,4125.3]}:roads.find(r=>r.c===5&&Math.round(r.pts[0])===x&&Math.round(r.pts[1])===z&&r.pts.at(-2)<x-15);
  const dx=p.at(-2)-p[0],dz=p.at(-1)-p[1],len=Math.hypot(dx,dz),a=Math.atan2(dx,dz);
  aisles.push(ground(p[0]+dx*.5,p[1]+dz*.5,a));
  for(const s of [-1,1])for(let t=4.6;t<len-3.9;t+=2.55){
    const at=(u,d)=>[p[0]+(dx*u+s*dz*d)/len,p[1]+(dz*u-s*dx*d)/len];
    if(![t-1.27,t+1.27].every(u=>[3,8].every(d=>inside(...at(u,d)))))continue;
    const [X,Z]=at(t,5.55);
    const bay=ground(X,Z,a+s*Math.PI/2);
    if(!clearsAisles(bay)||bays.some(([i,,j,yaw])=>{
      const along=(X-i)*Math.sin(yaw)+(Z-j)*Math.cos(yaw);
      const across=(X-i)*Math.cos(yaw)-(Z-j)*Math.sin(yaw);
      return Math.abs(along)<5.04&&Math.abs(across)<2.51;
    }))continue;
    bays.push(bay);
  }
}
const buffer=name=>Uint8Array.from(read(name)).buffer;
const grid=Array.from({length:22},(_,j)=>Array.from({length:16},(_,i)=>round(heightAt((i-420)*10,(406+j)*10))));
const ribbonHeight=await createPathSampler(buffer,man);
// Sample the existing pedestrian and bicycle ways by arc length.
for(const [start,end] of [[-4562,-4250],[-4314,-4006]]){
  const {pts:p}=roads.find(r=>r.c===7&&Math.round(r.pts[0])===start&&Math.round(r.pts.at(-2))===end);
  const path=[];
  let dist=0;
  for(let i=2;i<p.length;i+=2){
    const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],len=Math.hypot(dx,dz);
    for(let j=0,n=Math.ceil(len/1.6);j<n;j++){
      path.push([...point([p[i-2]+dx*j/n,p[i-1]+dz*j/n]),round(dist+len*j/n)]);
    }
    dist+=len;
  }
  path.push([...point(p.slice(-2)),round(dist)]);
  const height=await ribbonHeight(paths.length?8:7);
  for(let i=0;i<path.length;i++){
    const a=path[Math.max(i-1,0)],b=path[Math.min(i+1,path.length-1)],yaw=Math.atan2(b[0]-a[0],b[2]-a[2]);
    const [x,,z]=path[i];
    for(const s of [1,-1])path[i].push(height(x-s*.568*Math.cos(yaw),z+s*.568*Math.sin(yaw)));
    path[i][1]=round((path[i][4]+path[i][5])/2);
  }
  paths.push(path);
}
// Omit the steepest candidates to match the municipal count for P2.
bays.sort((a,b)=>Math.hypot(...a.slice(4))-Math.hypot(...b.slice(4)));
bays.splice(170);
// Approximate rest points on the grass verge, away from the water plaza.
const verge=[];
for(const path of paths){
  for(let i=6;i<path.length-1;i+=5){
    const [x,,z,d]=path[i],a=Math.atan2(path[i+1][0]-x,path[i+1][2]-z);
    if(path===paths[0]&&d>204)continue;
    for(const side of [-1,1]){
      const seat=i%20===6,offset=side*(seat?4.7:5.4+rand()*1.8);
      const X=x+offset*Math.cos(a),Z=z-offset*Math.sin(a);
      if(inside(X,Z)||!clear(X,Z,seat?1.05:.86)||[...bank,...trees,...verge].some(([u,,v])=>Math.hypot(u-X,v-Z)<4))continue;
      if(seat)verge.push(ground(X,Z,a-side*Math.PI/2));
      else if(rand()<.68)bank.push([...point([X,Z]),round(1+rand()*.43)]);
    }
  }
}
console.log({bays:bays.length,verge:verge.length,trees:bank.length});
// OpenStreetMap contributors (ODbL). Nodes mark entrances or POIs, not
// survey centres. Align the stage to the game's mapped 12 m tall footprint.
// Local +Z faces the audience or the public counter. Dimensions estimated.
const sites=[
  ['stage',2669689424,-4414.7,3797.9,-.51,47],
  ['roll',339498775,-4273.5,4129.2,-.77,32],
  ['play',487936939,-3629,4571,-.75,33],
  ['mapo',5841467531,-4372.9,4049.4,Math.PI-.568,24],
  ['naru',5841467530,-3848.5,4285.9,Math.PI-.69,20],
  ['wonhyo',5841467529,-3613.9,4640,Math.PI-.75,20],
  ['ticket',10198784618,-3517.7,4630.1,Math.PI-.75,21],
  ['plaza',4856081121,-3973.4,4301.5,-.75,46]
].map(([id,osm,x,z,yaw,r])=>{
  const x0=Math.floor((x-r)/10)*10,z0=Math.floor((z-r)/10)*10,n=Math.ceil(r/5)+3;
  const grid=Array.from({length:n},(_,j)=>Array.from({length:n},(_,i)=>round(heightAt(x0+i*10,z0+j*10))));
  return {id,osm,x,z,yaw,x0,z0,grid};
});

// Keep planted borders outside the plaza, slide runouts and service paths.
for(const key of ['-8_9','-7_9']){
  const chunk=decodeChunk(buffer('c_'+key+'.bin'));
  roads.push(...chunk.roads);
  buildings.push(...chunk.buildings);
}
const borderTrees=[];
for(const {id,x,z,yaw} of sites){
  if(id!=='play' && id!=='plaza')continue;
  const w=id==='play'?19:25;
  for(const side of [-1,1])for(let i=-2;i<=2;i++){
    const u=side*(w+rand()*2),v=i*(w-2)*.5+rand()*2;
    const X=x+Math.cos(yaw)*u+Math.sin(yaw)*v,Z=z-Math.sin(yaw)*u+Math.cos(yaw)*v;
    if(!clear(X,Z,1.25)||sites.some(a=>Math.hypot(a.x-X,a.z-Z)<10))continue;
    borderTrees.push([...point([X,Z]),round(1.06+rand()*.45)]);
  }
}
const data={sites,borderTrees,verge,grid,lot,bays,gate,aisles,paths,source:'OpenStreetMap contributors (ODbL) relation 6033901, way 487940847, service aisles 591933965-971, game terrain. Parking spaces and activity estimated. Planting, signs, picnic props, nozzle layout and finishes estimated.',floors,jets,beds,mats,trees,signs,stones,shades,bank,waders};
// With the 1 m terrain reuse the established parking bays, site plans,
// tents and paths. A fresh random layout would also move picnic visitors
// on distant lawns. Refit the heights and recover the edges of the deck.
const file='public/hanriver/yeouido-data.js';
if (process.argv.includes('--refit')) {
  const saved=JSON.parse(fs.readFileSync(file,'utf8').split('export default ')[1].trim().replace(/;$/,''));
  const {local,at:place,BLOCKS,FL,FALL,stairY,SKEW}=await import('../public/nature/mulbit.js');
  for (const p of saved.beds) {
    const [s,v]=local(p[0],p[2]);
    if (s< -1 || s>125 || v< -31.5 || v>29) continue;
    const sign=v<0?-1:1;
    const r=v<0?32.3:30;
    // Preserve both feeder paths between the two runs of planting.
    let found=false;
    for (const extra of [0,.8,1.6,2.4,3.2,4]) {
      const [x,z]=place(s,sign*(r+extra));
      if(!clear(x,z,1.3)) continue;
      p.splice(0,3,...point([x,z]));
      found=true;
      break;
    }
    if(!found)throw Error('No clear planting strip near '+[s,v]);
  }
  for(const list of [saved.beds,saved.trees,saved.bank])
    for(const p of list)p[1]=round(heightAt(p[0],p[2]));
  for(const p of saved.shades)p[1]=round(heightAt(p[0],p[2]));
  for(const p of saved.signs)p[2]=round(heightAt(p[1],p[3]));
  for(const p of saved.mats) {
    const [x,,z]=p;
    p.splice(1,1,round(heightAt(x,z)));
    p.splice(3,2,round((heightAt(x+1,z)-heightAt(x-1,z))/2),round((heightAt(x,z+1)-heightAt(x,z-1))/2));
  }
  // Keep visitors off granite seats, low divider walls, jets and the
  // edges between treads. The same person stands on either paving mesh.
  const clearSeat = (s,v) => BLOCKS.every(([u,w,l,b,a])=>{
    const dx=s-u+SKEW*(v-w), dz=v-w;
    return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))>l/2+.42 ||
      Math.abs(dx*Math.sin(a)+dz*Math.cos(a))>b/2+.42;
  });
  const visitors=[];
  for (const p of saved.waders) {
    let ok=false;
    const [u,v]=local(p[0],p[2]);
    for(let i=0;i<96;i++) {
      const radius=Math.sqrt(i)*.55;
      const [x,z]=i?place(u+radius*Math.cos(i*2.4),v+radius*Math.sin(i*2.4)):[p[0],p[2]];
      if(Math.hypot(x+4328,z-3962)<4.7 || visitors.some(([a,,b])=>Math.hypot(x-a,z-b)<1.3))continue;
      const [s,w]=local(x,z);
      if (s<1 || s>182 || w< -19.7 || w>17.5 || !clearSeat(s,w) || s>121 && s<131) continue;
      if (s>149.6) {
        const k=(s-FALL.s)/FALL.run;
        if (Math.abs(k-Math.round(k))*FALL.run<.38 || Math.min(Math.abs(w-FALL.v0+.25),Math.abs(w-FALL.v1-.25))<.75)continue;
      }
      const mask=s<122?1<<Math.floor(s/41):8;
      const h=s<FALL.s?FL:stairY(s)-(w>FALL.v0 && w<FALL.v1 ? .16 : 0);
      visitors.push([...point([x,z]),p[3],p[4],mask,round(h)]);
      ok=true;
      break;
    }
    if(!ok)throw Error('No clear footing near '+[u,v]);
  }
  saved.waders=visitors;
  for (const [i,a] of paths.entries()) {
    const b=saved.paths[i];
    if(a.length!==b.length || a.some((p,j)=>p[0]!==b[j][0] || p[2]!==b[j][2]))
      throw Error('The park routes have changed. Review the new path layout.');
  }
  Object.assign(data,saved,{floors,stones,jets,paths});
}
console.log({faces:floors.length,jets:jets.length,beds:data.beds.length,mats:data.mats.length});
const result='// Generated by scripts/bake-yeouido-plaza.mjs\nexport default '+JSON.stringify(data)+';\n';
if (process.argv.includes('--check')) {
  if(fs.readFileSync(file,'utf8')!==result) throw Error('Stale Yeouido plaza');
} else fs.writeFileSync(file,result);
