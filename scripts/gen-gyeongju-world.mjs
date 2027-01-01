// Draken, Gyeongju World. Approximate horizontal control points in local metres,
// fitted to OSM ways 1238736225 through 1238736245 and checked against aerial
// imagery. Heights, banks and supporting steel are visual estimates, not ride
// engineering data. The return curve skirts two regional building polygons.
import { CatmullRomCurve3 } from 'three';
import { coasterTrack, coasterTrain } from './lib/park-coaster.mjs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector3 } from 'three';

const id = 'gyeongju-world';
const glow = 2;
const batches = ['steel','roof','lights'].map(name => ({name, pos:[], normal:[], color:[], indices:[]}));
function quad(a, b, c, d, hex, batch = 0) {
  const {pos, normal, color, indices} = batches[batch], k = pos.length/3;
  const origin = new Vector3(...a);
  const n = new Vector3(...b).sub(origin).cross(new Vector3(...c).sub(origin)).normalize();
  const rgb = new Color(hex).toArray();
  for (const point of [a,b,c,d]) {
    pos.push(...point);
    normal.push(...n.toArray());
    color.push(...rgb);
  }
  indices.push(k,k+1,k+2,k,k+2,k+3);
}

const track = '#ffad39', spine = '#e58621', post = '#a04424', dark = '#483535';
const lamp = '#fff1b4', roof = '#744333', timber = '#946448', stone = '#b5a086';
const vec = a => new Vector3(...a);
const move = (a,b,n) => vec(a).addScaledVector(vec(b),n).toArray();
// Square section for rail and steelwork. Only exposed posts need end caps.
function beam(a,b,r,hex,cap=false) {
  const v = vec(b).sub(vec(a)).normalize();
  const u = v.clone().cross(Math.abs(v.y)>.99 ? new Vector3(1,0,0) : new Vector3(0,1,0)).normalize();
  const w = v.clone().cross(u);
  const ring = p => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>
    vec(p).addScaledVector(u,r*x).addScaledVector(w,r*z).toArray());
  const p = ring(a), q = ring(b);
  for (let i=0;i<4;i++) {
    const j = (i+1)%4;
    quad(p[i],p[j],q[j],q[i],hex,hex===lamp?glow:0);
  }
  if (cap) {
    quad(...q,hex);
    quad(...p.reverse(),hex);
  }
}

// [east, height, south, roll in degrees]. Station, lift, holding brake, drop,
// first Immelmann, midcourse brakes, second Immelmann, splash and return.
const guide = [
  [-22,6,-59],[-19,6,-34],[-18,7,-28],[-16,20,-9],[-13,45,24],[-11,59,43],
  [-12,62,51],[-17,63,63,-5],[-28,63,73,-5],[-38,63,75,-5],[-47,63,70],
  [-49,63,62],[-46,62,53],[-41,59,48],[-38,52,45],[-37.5,41,44.5],
  [-37.5,30,44.5],[-34,18,41],[-26,10,34],[-13,6,24],[5,5,10],[22,4,-3],
  [39,4,-11],[54,8,-21],[65,17,-34],[72,30,-41,18],[77,39,-43,82],
  [80,42,-40,166],[78,42,-33,183],[72,39,-23,221],[63,35,-14,305],
  [51,31,-6,360],[46,29,-9,395],[40,28,-16,410],[35,28,-15,390],
  [18,29,3],[0,29,20],[-11,28,25,25],[-22,25,23,33],[-33,23,11,42],
  [-44,16,-9,16],[-53,7,-26],[-64,13,-38],[-73,23,-43,45],[-78,30,-41,108],
  [-79,33,-37,178],[-76,33,-29,202],[-67,29,-18,270],[-55,17,-9,341],
  [-39,9,2],[-30,8,5],[-22,6,2],[-15,5,-9],[-12,6,-20],[-4,7,-23],
  [7,6,-24,15],[11,4,-31,28],[9,4,-41,40],[-2,6,-48,37],[-7,7,-58,26],
  [-10,7,-70,29],[-16,7,-74,20],[-22,6,-70,10]
];
const curve = new CatmullRomCurve3(guide.map(([x,y,z])=>new Vector3(x,y,z)),true);
const points = [];
for (let i=0;i<guide.length;i++) {
  const a = guide[i], b = guide[(i+1)%guide.length];
  const n = Math.max(3,Math.ceil(vec(a).distanceTo(vec(b))/3.25));
  const start = a[3]||0, delta = ((b[3]||0)-start+900)%360-180;
  for (let j=0;j<n;j++) {
    const p = curve.getPoint((i+j/n)/guide.length);
    points.push([p.x,Math.min(63,p.y),p.z,(start+delta*j/n)*Math.PI/180]);
  }
}
// Use an explicit roll through each inversion. Bridge the vertical tangent
// with its transported frame so the paired rails stay on their own sides.
const frames = coasterTrack(points,{beam,gauge:1.64,rail:0.14,tieRadius:0.12,
  tieEvery:2.45,color:track,tieColor:spine});
const below = (f,h=0.43) => move(f.center,f.up,-h);
for (const [i,f] of frames.entries()) {
  const g = frames[(i+1)%frames.length];
  beam(below(f),below(g),0.27,spine);
  const [x,y,z] = f.center;
  if (i%4 || (x>=-28 && x<=-11 && z<-30) || f.up[1]<0.49 || Math.abs(f.tangent[1])>0.84) continue;
  const head = below(f,0.66), r = y>30 ? 0.62 : 0.41;
  // Avoid planting a support in another track's clearance envelope.
  function clear(a,b) {
    const t = vec(b).sub(vec(a));
    return !points.some(([u,h,v]) => {
      if (h>=a[1]-2) return false;
      const f = (h-a[1])/t.y;
      return Math.hypot(a[0]+t.x*f-u,a[2]+t.z*f-v)<4.3;
    });
  }
  for (const side of (y>30 && i%8===0 ? [-1,1] : [0])) {
    const s = side*Math.min(9,y*0.2);
    const toe = [x+f.right[0]*s,-5,z+f.right[2]*s];
    if (!clear(head,toe)) continue;
    beam(head,toe,r,post);
    beam([toe[0],-5,toe[2]],[toe[0],0.72,toe[2]],r*1.65,stone,true);
    beam(head,below(f,1.38),r*1.23,dark);
  }
}
// Outside arches catch the spine at the two inverted crests. The diagonal
// legs are spread clear of the train envelope on either side of the loop.
for (const side of [-1,1]) {
  const crest = frames.reduce((a,b) => side*b.center[0]>side*a.center[0] ? b : a);
  const [x,y,z] = crest.center, mount = [x,y+1.75,z];
  beam(below(crest),mount,0.4,post);
  for (const leg of [-1,1]) {
    const shoulder = [x+leg*4.9,y+1.2,z];
    const toe = [x+leg*11,-5,z-8];
    beam(mount,shoulder,0.48,post);
    beam(shoulder,toe,0.46,post);
    beam(shoulder,[shoulder[0],y+1.95,z],0.23,lamp,true);
  }
}
// Low catwalks beside the chain lift and the holding brake, with amber markers.
for (const [i,f] of frames.entries()) {
  const [x,y,z] = f.center;
  if (x<-49 || y<8 || (x<-20 && y<61) || z<-27 || x>-10 || (y<54 && x<-19)) continue;
  const g = frames[(i+1)%frames.length];
  if (i>points.length*0.21) continue;
  const ledge = (a,h) => move(move(a.center,a.up,h),a.right,1.85);
  beam(ledge(f,-0.36),ledge(g,-0.36),0.31,dark);
  beam(ledge(f,1),ledge(g,1),0.08,track);
  if (i%2===0) {
    beam(ledge(f,-0.32),ledge(f,1),0.08,post);
    beam(ledge(f,0.78),ledge(f,1.12),0.18,lamp);
  }
}
// Three eight-seat rows poised on the holding brake.
let nose = frames.findIndex(f=>f.center[0]<-44 && f.center[2]<54 && f.center[1]>60);
if (nose<0) throw Error('Missing holding brake');
coasterTrain(frames,{beam,start:nose,count:3,length:2.65,body:'#713c27',seat:'#212c34'});
for (let row=0;row<3;row++) {
  const f = frames[nose-row];
  const seat = (a,b) => move(move(f.center,f.right,a),f.up,b);
  beam(seat(-3.2,0.6),seat(3.2,0.6),0.38,dark,true);
  for (let j=0;j<8;j++) {
    const x=(j-3.5)*0.78;
    beam(seat(x,0.84),seat(x,1.74),0.32,'#254856',true);
    beam(seat(x,1.49),seat(x,1.59),0.35,track);
  }
}

// Covered platform. The track remains open below both gables. The north-west
// corner and skew are based on the platform outline, not the park's map pin.
const at = (u,y,v) => [-20.6+u*0.994+v*0.111,y,-47+v*0.994-u*0.111];
for (const side of [-1,1]) {
  const a=side*3.9, b=side*5.2;
  beam(at(a,4,-15),at(a,4,15),1.36,stone,true);
  for (let v=-15;v<=15;v+=5) {
    beam(at(b,-5,v),at(b,10,v),0.41,timber,true);
    beam(at(b,7.4,v),at(side*2.8,10.4,v),0.19,dark);
    beam(at(b,6.7,v),at(b,7.38,v),0.47,lamp);
  }
  for (const y of [6.4,8.7,9.9]) beam(at(b,y,-15),at(b,y,15),0.2,timber,true);
  beam(at(side*5.64,9.6,-15),at(side*5.64,9.6,15),0.11,lamp);
  const half = side>0 ? 1 : -1;
  const p = (u,v) => at(side*u,14-u*0.55,v*half);
  quad(p(0,-16),p(0,16),p(6.9,16),p(6.9,-16),roof,1);
  for (let v=-16;v<=16;v+=4) beam(p(0,v),p(6.9,v),0.15,dark,true);
  beam(p(6.9,-16),p(6.9,16),0.29,roof,true);
}
beam(at(0,14,-16),at(0,14,16),0.26,dark,true);
// Non-neighbouring portions of the closed loop must clear each other,
// especially beneath the western inversion and the lift hill.
for (let i=0;i<points.length;i++) {
  for (let j=i+9;j<points.length && j<points.length+i-8;j++) {
    if (vec(points[i]).distanceTo(vec(points[j]))<6.7) throw Error('Rail clearance at '+i+','+j);
  }
}
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const attr = (a,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
const scale = 160;
for (const [i,{name,pos,normal,color,indices}] of batches.entries()) {
  const mat = doc.createMaterial(name).setRoughnessFactor(i===0 ? 0.64 : 0.33).setMetallicFactor(i===0 ? 0.08 : 0.24);
  if (i===glow) mat.setEmissiveFactor([0.43,0.42,0.38]);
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
