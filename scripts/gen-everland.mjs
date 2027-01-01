// T Express, Yongin. Reproducible with node scripts/gen-everland.mjs.
// Local metres east, up and south about 37.29 N / 127.2025 E.
// See contributions/assets/everland.json for sources and limitations.
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector3, CatmullRomCurve3 } from 'three';
import { coasterTrack } from './lib/park-coaster.mjs';
import { pathToFileURL } from 'node:url';

const id='everland', glow=1;
const wood='#956642', dark='#664130', pale='#bf9161', roof='#538a7d', lamp='#ffd590';
const batches=['timber','lanterns'].map(name=>({name,pos:[],normal:[],color:[],indices:[]}));
const v=p=>new Vector3(...p);
function quad(a,b,c,d,hex,batch=0){
  const g=batches[batch], k=g.pos.length/3;
  const normal=v(b).sub(v(a)).cross(v(c).sub(v(a))).normalize().toArray();
  const colour=new Color(hex).toArray();
  for(const p of [a,b,c,d]){
    g.pos.push(...p);g.normal.push(...normal);g.color.push(...colour);
  }
  g.indices.push(k,k+1,k+2,k,k+2,k+3);
}
// Three-sided smaller braces, four-sided main members. Ends are buried in
// joinery except where a free end on a car, footing or ridge needs a cap.
function beam(a,b,r,c,batch=0,cap=false){
  const p=v(a), q=v(b), axis=q.clone().sub(p).normalize();
  const x=axis.clone().cross(Math.abs(axis.y)>.95?v([0,0,1]):v([0,1,0])).normalize();
  const y=axis.clone().cross(x);
  const ring=r<.17&&!cap ? [[-1,-1],[1,-1],[0,1]] : [[-1,-1],[1,-1],[1,1],[-1,1]];
  const points=t=>ring.map(([u,w])=>t.clone().addScaledVector(x,u*r).addScaledVector(y,w*r).toArray());
  const A=points(p), B=points(q);
  for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length;
    quad(A[i],A[j],B[j],B[i],c,batch);
  }
  if(cap){
    quad(...B,c,batch);
    quad(...A.reverse(),c,batch);
  }
}

// Terrarium z14, 13981/6360: sampled in the same convention as the national
// terrain at 20 m intervals. Preserve the uphill side below the first turn.
const elevations=[
  [115,115,113,113,111,109,109,110,109,107,107,106,107,108],
  [118,118,117,116,114,113,113,114,112,110,109,108,108,108],
  [123,123,123,122,119,118,121,120,116,114,111,111,110,108],
  [128,128,128,128,127,128,128,125,121,117,114,113,113,110],
  [135,134,134,133,135,136,137,134,130,125,121,119,118,115],
  [141,140,139,139,142,145,148,148,143,137,132,129,126,123],
  [145,146,146,148,153,159,161,161,157,150,144,140,138,136]
];
export function ground(x,z){
  const u=(x+130)/20, w=(z+40)/20, i=Math.floor(u), j=Math.floor(w);
  const row=a=>elevations[a][i]*(1-u+i)+elevations[a][i+1]*(u-i);
  return row(j)*(1-w+j)+row(j+1)*(w-j)-120.93;
}

// Hand-fitted control points. The graded run is an estimate, not an
// engineering profile. The inaccessible brake run below the hill is raised
// above the coarser national DEM to keep all rails visible.
const knots=[
  [56,3,11],[39,7,13],[4,19,28],[-78,51,63],[-95,56,69],[-105,56,68],
  [-113,54,60],[-113,52,53],[-109,49,47],[-103,46,43],[-92,23,36],
  [-82,15,31],[-71,13.8,25],[-61,15.5,19],[-37,34,8],[-25,39,3],[-12,36,-3],
  [0,30,-8],[9,28,-4],[11,26,7],[6,22,18],[-14,20,29],[-34,26,38],[-50,29,39],
  [-63,28,35],[-70,26,22],[-64,24,6],[-46,20,-2],[-23,19,-9],[0,20,-12],
  [35,10,-10],[62,21,-7],[86,16,-4],[97,14,-6],[102,13,-15],[98,13,-26],
  [87,12,-31],[74,11,-28],[51,7,-14],[34,4,-5],[8,8,8],[-8,9,12],
  [-16,9,9],[-19,10,0],[-13,11,-8],[-2,11,-10],[15,10,-5],[26,7,-6],
  [51,1,-17],[77,2,-25],[90,3,-27],[97,4,-19],[94,4,-10],[76,3,-2],
  [46,7,5],[25,11,10],[5,14,15],[-1,14,21],[3,13,26],[25,10,30],
  [60,4,31],[84,3,29],[92,3,23],[91,3,13],[83,3,8],[70,3,9.4]
];
export function route(){
  const curve=new CatmullRomCurve3(knots.map(v),true);
  curve.arcLengthDivisions=2560;
  const n=264, pts=curve.getSpacedPoints(n).slice(0,n);
  return pts.map((c,i)=>{
    const a=c.clone().sub(pts[(i+n-1)%n]).normalize();
    const b=pts[(i+1)%n].clone().sub(c).normalize();
    const bank=Math.max(-.64,Math.min(.64,-a.cross(b).y*1.65));
    return [c.x,c.y,c.z,bank];
  });
}

function trestles(frames){
  let prev=null, last=0;
  for(const [i,{center,right}] of frames.entries()){
    const [x,h,z]=center;
    if((x>54&&x<87&&z>5&&z<30) || (i && Math.hypot(x-last[0],z-last[1])<6.2)) continue;
    last=[x,z];
    const axis=v([right[0],0,right[2]]).normalize();
    const at=(s,t)=>v([x,t,z]).addScaledVector(axis,s).toArray();
    const base=ground(x,z)-2, top=h-.21;
    // Keep the crossed lower tracks clear. At a flyover, span from the
    // preceding bent to the following one instead of inserting a post.
    if(frames.some(({center:[a,y,b]})=>h-y>3&&Math.hypot(a-x,b-z)<3.75)) continue;
    const wide=(h-base)>18, r=wide?2.8:1.8;
    const left=at(-1.48,top), rightTop=at(1.48,top);
    beam(left,rightTop,.21,pale);
    for (const side of [-1,1]){
      const bottom=at(side*r,base);
      beam(bottom,at(side*1.32,top),.2,wood);
      if(wide) beam(at(side*(r+1.4),base-.5),at(side*1.65,base+(top-base)*.7),.17,dark);
    }
    const floors=Math.max(1,Math.floor((top-base)/6.5));
    for(let j=0;j<floors;j++){
      const a=j/floors,b=(j+1)/floors;
      const lo=base+(top-base)*a, hi=base+(top-base)*b;
      const r0=r+(1.32-r)*a, r1=r+(1.32-r)*b;
      beam(at(-r0,lo),at(r1,hi),.115,pale);
      if(wide) beam(at(r0,lo),at(-r1,hi),.11,wood);
      if(j>0) beam(at(-r0,lo),at(r0,lo),.145,dark);
    }
    if(prev&&Math.hypot(x-prev.x,z-prev.z)<13){
      for(const side of [-1,1]){
        beam(prev.at(side*1.4,prev.top),at(side*1.4,top),.16,dark);
        if(wide) for(let j=1;j<=floors;j++){
          const u=(j-1)/floors,w=j/floors;
          const t=prev.base+u*(prev.top-prev.base);
          const p=at(side*(r+(1.32-r)*w),base+w*(top-base));
          beam(prev.at(side*(prev.r+(1.32-prev.r)*u),t),p,.105,wood);
          if(j<floors)beam(prev.at(side*1.85,prev.base+w*(prev.top-prev.base)),p,.11,pale);
        }
      }
    }
    prev={x,z,base,top,at,r};
  }
}

// Open-ended, gabled boarding hall. Rails enter on the north side.
function station(){
  const p=(x,y,z)=>[55+x+.10*z,y,8+z-.1*x];
  const strut=(a,b,r,c,lit=0)=>beam(p(...a),p(...b),r,c,lit,true);
  for(const s of [-1,1]){
    const f=s<0?0:21;
    for(let j=0;j<8;j++){
      const x=j*4;
      strut([x,-12,f],[x,8.6,f],.28,dark);
      if(j===7) continue;
      const face=(l,r,b,t,c,batch=0)=>{
        const a=[p(l,b,f),p(l,t,f),p(r,t,f),p(r,b,f)];
        quad(...(s<0?a:a.reverse()),c,batch);
      };
      face(x,x+4,-14,3,'#937556');
      face(x+.32,x+3.68,3.3,7.8,'#467078');
      if(j%3) face(x+.4,x+3.58,6.1,7.66,lamp,glow);
      strut([x,2.9,f],[x+4,3.1,f],.21,wood);
      strut([x+2,3,f],[x+2,8,f],.13,dark);
    }
    const edge=s<0?-1:22;
    const a=[p(-1,8.5,edge),p(-1,13,10.5),p(29,13,10.5),p(29,8.5,edge)];
    quad(...(s<0?a:a.reverse()),roof);
    strut([-1,8.4,edge],[29,8.4,edge],.24,pale);
    for(let j=0;j<=10;j++) strut([-1+j*3,8.55,edge],[-1+j*3,13,10.5],.09,'#365f56');
  }
  quad(p(0,2.72,0),p(0,2.72,21),p(28,2.72,21),p(28,2.72,0),wood);
  for(const x of [0,28]){
    const base=[p(x,-14,0),p(x,2.72,0),p(x,2.72,21),p(x,-14,21)];
    quad(...(x ? base : base.reverse()),dark);
    strut([x,8.25,0],[x,8.25,21],.23,wood);
    strut([x,8,10.5],[x,12.8,10.5],.15,wood);
    for(const z of [0,21]) strut([x,8,z],[x,12.8,10.5],.17,pale);
    for(const z of [7,14]) strut([x,-11,z],[x,8,z],.25,wood);
  }
}

async function build(){
  const frames=coasterTrack(route(),{beam,gauge:1.44,rail:.15,color:'#d2c3ab',tieColor:dark,tieEvery:3.25,tieRadius:.14});
  // Narrow maintenance walks and rails flank the lift and first descent.
  for(let i=3;i<62;i++) for(const side of [-1,1]){
    const at=(j,h)=>{
      const f=frames[j];
      return v(f.center).addScaledVector(v(f.right),side*1.28).addScaledVector(v(f.up),h).toArray();
    };
    beam(at(i,-.12),at(i+1,-.12),.175,wood);
    beam(at(i,1),at(i+1,1),.078,pale);
    if(i%2) beam(at(i,-.1),at(i,1),.083,dark);
  }
  trestles(frames);
  station();
  // The train runs: scripts/regional-landmarks/everland/movers.mjs
  for(let i=0;i<frames.length;i+=5){
    const {center:c,right}=frames[i];
    if(c[1]<13) continue;
    const p=v(c).addScaledVector(v(right),-1.2);
    beam(p.toArray(),p.add(v([0,1.2,0])).toArray(),.095,wood);
    beam(p.toArray(),p.add(v([0,.35,0])).toArray(),.19,lamp,glow,true);
  }
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  const attr = (a,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
  const scale = 160;
  for (const [i,{name,pos,normal,color,indices}] of batches.entries()) {
    const mat = doc.createMaterial(name).setRoughnessFactor(i===0 ? 0.64 : 0.33).setMetallicFactor(i===0 ? 0.08 : 0.24);
    if (i===glow) mat.setEmissiveFactor([0.85,0.51,0.24]);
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
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await build();
