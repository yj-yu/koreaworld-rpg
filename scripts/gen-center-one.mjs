// Center 1, looking south across Cheonggyecheon. The low gallery follows
// the existing shops. Above it the towers are staggered by almost 30 m.
// See the contribution manifest for reference views and estimates.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector3 } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const id = 'center-one', podium = 18, roof = 148;
const building = decodeChunk(readFileSync('public/chunks/c_1_-1.bin')).buildings[330];
if (building.pts.length !== 28 || Math.abs(building.pts[0]-587.9)>.01) throw Error('Recheck Center 1 footprint');
const site = Array.from({length:14}, (_, i) => [
  Math.round(building.pts[2*i]*10)/10-630, Math.round(building.pts[2*i+1]*10)/10+86
]);
// Fit the two upper masses to the game lot. The west front follows the
// diagonal stream, the east front faces due north over the retail terrace.
const west = [site[0],[-7.4,-43.15],site[12],site[13]];
const east = [[10,-11.5],[45.48,-11.5],site[2],site[3]];
const steel='#c2d1db', dark='#183347', ink='#152435', glass=1, glow=2;
const batches = ['aluminium','blue-glass','office-lights'].map(name=>({name,pos:[],normal:[],color:[],indices:[]}));
function quad(a,b,c,d,hex,kind=0,top=hex) {
  const g=batches[kind], k=g.pos.length/3;
  const v=new Vector3(...a), n=new Vector3(...b).sub(v).cross(new Vector3(...c).sub(v)).normalize();
  const t0=new Color(hex).toArray(), t1=new Color(top).toArray();
  for(const point of [a,b,c,d]) {
    g.pos.push(...point);
    g.color.push(...(point===b||point===c?t1:t0));
    g.normal.push(n.x,n.y,n.z);
  }
  g.indices.push(k,k+1,k+2,k,k+2,k+3);
}

// Each wall sees the same projected corner on its neighbours. Offset both
// ends along the angle bisector to avoid open seams on the diagonal facade.
function walls(plan, visit) {
  const n=plan.length;
  const edges=plan.map(([x,z],i)=>{
    const [u,v]=plan[(i+1)%n], w=Math.hypot(u-x,v-z);
    return {x,z,nx:(v-z)/w,nz:(x-u)/w,w};
  });
  for(const [i,p] of edges.entries()){
    const a=edges[(i+n-1)%n], d=Math.max(.65,1+a.nx*p.nx+a.nz*p.nz);
    p.dx=(a.nx+p.nx)/d; p.dz=(a.nz+p.nz)/d;
  }
  for(const [i,p] of edges.entries()){
    const next=edges[(i+1)%n], w=p.w;
    function at(s,y,d){
      const t=s/w;
      return [(1-t)*(p.x+p.dx*d)+t*(next.x+next.dx*d), y, (1-t)*(p.z+p.dz*d)+t*(next.z+next.dz*d)];
    }
    function panel(a,b,d,hex,kind=0,l=0,r=w,top=hex){
      quad(at(l,a,d),at(l,b,d),at(r,b,d),at(r,a,d),hex,kind,top);
    }
    function beam(l,r,a,b,d,depth,hex){
      panel(a,b,depth,hex,0,l,r);
      quad(at(l,a,d),at(l,b,d),at(l,b,depth),at(l,a,depth),hex);
      quad(at(r,a,depth),at(r,b,depth),at(r,b,d),at(r,a,d),hex);
      quad(at(l,b,d),at(r,b,d),at(r,b,depth),at(l,b,depth),hex);
      quad(at(l,a,depth),at(r,a,depth),at(r,a,d),at(l,a,d),hex);
    }
    visit(i,w,panel,beam,at);
  }
}
let seed=358295173;
const rand=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
const pitch=4.2, officeTop=podium+pitch*30;
for(const plan of [west,east]){
  walls(plan,(i,w,panel,beam)=>{
    const bays=Math.round(w/1.6), step=w/bays;
    const facing=plan===west ? i===1 : i===3;
    // Reflected sky grows lighter above the spandrels. Give a few
    // adjacent rooms on selected floors the same warm after-hours light.
    panel(podium,roof,0,ink,glass);
    for(let floor=0;floor<30;floor++){
      const y=podium+floor*pitch, light=floor>14;
      const tone=facing?'#467997':light?'#92b8d5':'#7aa1bc';
      panel(y+.06,y+pitch-.1,.055,tone,glass,0,w,light?'#bbd4e5':'#9ec0d5');
      panel(y+.09,y+.84,.081,facing?'#386077':'#7497ae',glass);
      panel(y+.91,y+1.04,.114,'#d1e0ec');
      panel(y+pitch-.14,y+pitch,.118,'#253f51');
      const lit=rand()<.47;
      if(lit){
        const length=2+Math.floor(rand()*(bays-2)), l=Math.floor(rand()*(bays-length+1));
        panel(y+1.25,y+pitch-.35,.117,tone,glow,l*step,(l+length)*step,'#93b4c4');
      }
      // Blinds between mullions. The unlit bands show the changing
      // position of adjacent offices without individual window meshes.
      const start=Math.floor(rand()*(bays-4)), end=start+1+Math.floor(rand()*4);
      if(!lit)panel(y+1.13,y+pitch-.22,.128,light?'#9bb9ce':'#91adb6',glass,start*step,end*step);
    }
    panel(officeTop,roof,.064,'#2a4c60',glass);
    for(let m=0;m<6;m++) panel(officeTop+.3+m*.51,officeTop+.46+m*.51,.105,'#75909e');
    panel(roof-.42,roof,.13,'#94a9b4');
    for(let j=0;j<bays;j++){
      const s=j*step;
      panel(podium,roof,.17,dark,0,s,s+.12);
      if(j%4===0)beam(s,s+.125,podium,roof,.168,.388,'#9caebc');
      if(j%2===0)beam(s,s+.176,officeTop-.8,roof,.18,.58,steel);
    }
    // Facing conference bays project over the inside gap. Horizontal
    // sills, returns and undersides remain visible approaching on foot.
    if(plan===west ? i===1 : i===0){
      const l=plan===west?2.25:.38, r=l+10.45;
      const a=podium+pitch*14, b=a+3*pitch;
      beam(l,r,a,b,.17,2.55,'#365571');
      panel(a+.41,b-.24,2.58,'#96b3cb',glass,l+.24,r-.24,'#aac4ce');
      for(let j=1;j<7;j++)panel(a+.41,b-.24,2.64,steel,0,l+j*1.49,l+j*1.49+.095);
      for(let j=1;j<=2;j++)panel(a+j*pitch,a+j*pitch+.14,2.66,'#405c6c',0,l,r);
      panel(a+.21,a+.36,2.68,steel,glow,l,r);
    }
  });
  const [a,b,c,d]=plan.map(([x,z])=>[x,roof,z]);
  quad(a,d,c,b,'#93a4a9');
}

// Screened rooftop surfaces, drains and a painted landing circle. All
// ornament stays flush with the roof to keep the walking plane continuous.
function paving(x,z,w,d,color,height=.035,level=roof){
  const y=level+height;
  quad([x,y,z],[x,y,z+d],[x+w,y,z+d],[x+w,y,z],color);
}
for(const [x,z] of [[-38,-29],[13,-8]]){
  paving(x,z,24,38,'#829298');
  for(let j=0;j<3;j++){
    const l=x+1+7.5*j;
    paving(l,z+1,6.5,10,'#5e737c',.058);
    for(let k=0;k<10;k++) paving(l+.3,z+1.42+k*.89,5.9,.34,'#c2d1d1',.078);
  }
}
function disk(x,z,r,inner,y,hex){
  const polar=(j,s)=>[x+s*Math.cos(j*Math.PI/16),y,z+s*Math.sin(j*Math.PI/16)];
  for(let j=0;j<32;j++)quad(polar(j,r),polar(j,inner),polar(j+1,inner),polar(j+1,r),hex);
}
paving(15,7,23,23,'#678d82',.055);
disk(26.5,18.5,10,9.5,148.08,'#e2e5d9');
for(const x of [23,28.6])paving(x,14.5,1.4,8,'#e2e5d9',.085);
paving(24.4,17.8,4.2,1.4,'#e2e5d9',.085);

// Narrow roof lights in the retail terrace, flush with the deck. The
// north edge gets a pale fascia that ties into the covered gallery.
for(let j=0;j<5;j++){
  const x=1+j*8;
  paving(x,-34,6.1,18,'#9ab5bd',.075,podium);
  for(let k=0;k<5;k++)paving(x+.25,-33.65+k*3.5,5.6,3.12,'#5c8196',.11,podium);
}
for(let j=0;j<5;j++)paving(-38+j*5,-15,4.65,19,'#a4b1b7',.059);

// The pedestrian gallery turns the corner at the east alley. Leave the
// original street-level businesses and entries visible below the canopy.
walls(site,(i,w,panel,beam,at)=>{
  panel(4.8,podium,.14,'#305069',glass);
  if(w<.7)return;
  const count=Math.max(1,Math.round(w/1.46)), step=w/count;
  for(const y of [5,11.4,16.9])panel(y,y+.45,.19,steel);
  panel(5.52,11.31,.18,'#6c8293',glass,0,w,'#92acb6');
  panel(11.97,16.77,.19,'#314e64',glass,0,w,'#6c96a8');
  panel(17.67,18,.22,'#bacace');
  if(i<2)beam(0,w,17.83,18.18,.24,.69,steel);
  for(let j=0;j<count;j++){
    const s=j*step;
    if(rand()<.6)panel(12.12,15.22,.217,'#7598a8',glow,s+.1,s+step-.1);
    panel(11.83,17,.23,steel,0,s,s+.118);
    for(let k=0;k<3;k++)panel(5.46,11.35,.26,'#b3c0c9',0,s+k*step/3,s+k*step/3+.133);
  }
  if(i>1)return;
  beam(0,w,10.89,11.35,.23,1.49,'#c9d3d8');
  panel(11.1,11.22,1.54,'#e3d1b0',glow);
  const left=i===0?w-29:0;
  panel(4.8,10.8,.29,'#284159',glass,left,left+29);
  for(let j=0;j<6;j++){
    const h=left+j*29/6, r=h+29/6;
    const mid=(h+r)/2;
    beam(mid-.18,mid+.18,4.8,7.5,.32,1.31,steel);
    for(const b of [h,r]){
      quad(at(mid-.16,7.4,1.29),at(b-.16,10.95,1.29),
           at(b+.16,10.95,1.29),at(mid+.16,7.4,1.29),steel);
    }
    beam(h+.14,r-.14,10.31,10.47,.33,.52,dark);
    panel(10.33,10.45,.54,'#d3b59c',glow,h+.16,r-.16);
  }
});
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const attr = (a,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
const scale = 160;
for (const [i,{name,pos,normal,color,indices}] of batches.entries()) {
  const mat = doc.createMaterial(name).setRoughnessFactor(i===0 ? 0.64 : 0.33).setMetallicFactor(i===0 ? 0.08 : 0.24);
  if (i===glow) mat.setEmissiveFactor([0.38,0.35,0.29]);
  if (pos.some(v => !(Math.abs(v*scale)<32767)) || pos.length/3>65535) throw Error('quantization overflow');
  const primitive = doc.createPrimitive().setMaterial(mat)
    .setIndices(attr(new Uint16Array(indices),'SCALAR'))
    .setAttribute('POSITION',attr(Int16Array.from(pos,v => Math.round(v*scale))))
    .setAttribute('NORMAL',attr(Int8Array.from(normal,v => Math.round(v*127))).setNormalized(true))
    .setAttribute('COLOR_0',attr(Uint8Array.from(color,v => Math.round(v*255))).setNormalized(true));
  scene.addChild(doc.createNode(id+'-'+name).setScale([1/scale,1/scale,1/scale])
    .setMesh(doc.createMesh().addPrimitive(primitive)));
}
await new NodeIO().registerExtensions([KHRMeshQuantization]).write('public/models/heroes/'+id+'.glb',doc);
console.log(id,batches.map(b=>b.indices.length/3).join(' + '),'triangles');
