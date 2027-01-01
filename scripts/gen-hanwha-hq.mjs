// Hanwha Headquarters on Cheonggyecheon. The asset manifest lists the source
// views. The chunk retains the entire building, street entrances and roof.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, ShapeUtils, Vector2, Vector3 } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const id = 'hanwha-hq';
const { pts, h } = decodeChunk(readFileSync('public/chunks/c_1_-1.bin')).buildings[332];
if (pts.length !== 24 || Math.abs(pts[0]-716.7) > .01 || h !== 118.4) throw Error('Check Cheonggyecheon lot');
const outline = Array.from({length:12}, (_,i) => [pts[2*i]-753, pts[2*i+1]+115]);
const edges = outline.map(([x,z], i) => {
  const [u,v] = outline[(i+1)%outline.length], w = Math.hypot(u-x,v-z);
  return {x,z,w,nx:(v-z)/w, nz:(x-u)/w};
});
for (const [i,p] of edges.entries()) {
  const q = edges[(i+edges.length-1)%edges.length];
  const d = 1+p.nx*q.nx+p.nz*q.nz;
  p.dx = (p.nx+q.nx)/d;
  p.dz = (p.nz+q.nz)/d;
}

const batches = ['frames','glazing','lights'].map(name => ({name, pos:[], norm:[], rgb:[], idx:[]}));
const glass = 1, light = 2;
const paint = hex => new Color(hex).toArray();
function quad(a,b,c,d,colour,material=0,top=colour) {
  const g = batches[material], i = g.pos.length/3;
  const p = new Vector3(...a);
  const normal = new Vector3(...b).sub(p).cross(new Vector3(...c).sub(p)).normalize().toArray();
  g.pos.push(...a,...b,...c,...d);
  g.rgb.push(...paint(colour),...paint(top),...paint(top),...paint(colour));
  for (let j=0;j<4;j++) g.norm.push(...normal);
  g.idx.push(i,i+1,i+2,i,i+2,i+3);
}

const base = 4.8, lobby = 10.25, crown = h-1.9, rows = 27;
const pitch = (crown-lobby)/rows;
const silver = '#fafafa', grey = '#d6dadb', shade = '#788a97', seam = '#1a303c';
const low = ['#385673','#2f4760','#344e64','#233851','#253553'];
const high = ['#85abcc','#6f98b9','#98b1c7','#759ac6','#94a9cb'];
let state = 332;
const next = () => (state = (Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
for (const [i,p] of edges.entries()) {
  const q = edges[(i+1)%edges.length], w = p.w;
  // Each depth has its own mitred corners. Two recesses in the footprint
  // separate the diagonal returns from the narrow east and west elevations.
  const at = (s,y,d) => {
    const k = s/w;
    return [(1-k)*(p.x+d*p.dx)+k*(q.x+d*q.dx), y, (1-k)*(p.z+d*p.dz)+k*(q.z+d*q.dz)];
  };
  const panel = (a,b,y,Y,d,colour,m=0,D=d,t=colour) =>
    quad(at(a,y,d),at(a,Y,D),at(b,Y,D),at(b,y,d),colour,m,t);
  const band = (y,Y,d,c,m) => panel(0,w,y,Y,d,c,m);
  const north = i===5, south = i===11, sunny = south || i===10;
  const bays = Math.max(1,Math.round(w/1.71)), bay = w/bays;
  const dark = w<6;
  // Preserve the original ground floor. Glazing and bronze louvres form
  // the upper part of the common entrance hall above the shop signs.
  band(base,lobby,.21,'#243747',glass);
  for (let j=1;j<bays;j++) panel(j*bay-.052,j*bay+.052,base,lobby,.29,grey);
  if (north || south) {
    const span = bay*12;
    panel(.14,span,base,lobby-.45,.25,'#5f5452',light);
    panel(span,w-.13,base,lobby-.46,.245,'#254359',glass,.245,'#7593a8');
    panel(span+9,w-1,lobby-1.35,lobby-1.21,.275,'#e3e2cb',light);
    for (let j=0;j<16;j++) {
      const y = base+j*.31;
      panel(.14,span,y,y+.16,.43,'#795947',0,.35,'#b49a74');
    }
    panel(span,w-.13,base,base+.14,.31,'#e7dec0',light);
    // A tapered dark return frames the side of the entrance glazing.
    quad(at(span+7.4,base,.38),at(span+2.6,lobby,.38),at(span+3.9,lobby,.38),at(span+8.7,base,.38),seam);
  }
  band(lobby-.43,lobby,.43,grey);
  band(crown,h,.21,'#2d3640');
  band(crown,crown+.33,.46,silver);
  band(h-1,h-.4,.32,'#754f40');
  band(h-.4,h+.09,.53,'#748693');
  for (let j=0;j<bays;j++) {
    const a = j*bay, b = a+bay;
    const tone = Math.floor(next()*5);
    panel(a,b,lobby,crown,.205,dark?seam:low[tone],glass,.205,dark?'#435961':high[tone]);
    if (dark) continue;
    // Folded aluminium mullions, with two side faces that catch oblique light.
    panel(a,a+.055,lobby,crown,.23,shade);
    panel(a+.055,a+.36,lobby,crown,.436,grey,0,.436,silver);
    for (const [u,d,v,D] of [[a+.055,.205,a+.055,.436],[a+.36,.436,a+.36,.205]]) {
      quad(at(u,lobby,d),at(u,crown,d),at(v,crown,D),at(v,lobby,D),shade);
    }
  }
  if (dark) {
    for (let j=0;j<rows;j++) band(lobby+j*pitch,lobby+j*pitch+.28,.365,grey);
    continue;
  }
  // The head and sill alternate across the screen. Nearby openings have
  // shared rails, then diverge into smaller transoms on individual bays.
  for (let k=0;k<rows;k++) {
    const y = lobby+k*pitch, tall = k>=rows-5;
    for (let j=0;j<bays;) {
      const n = Math.min(bays-j,1+Math.floor(next()*3));
      const a = j*bay, b = (j+n)*bay;
      const top = next()>.55 ? .48 : 1.04;
      const Y = y+top;
      const pv = sunny && k>=10 && next() < .82;
      if (pv) {
        // Sloped dark collectors above a thin projecting silver edge.
        panel(a,b,Y-.34,Y-.19,.55,silver);
        panel(a,b,Y-.19,Y+.57,.55,'#1d3859',glass,.25,'#3b536b');
      } else {
        const tilt = !north && k>9 && next()<.4;
        panel(a,b,Y-.4,Y,.428,tilt?grey:'#c5cdd0',0,tilt ? .25 : .428,silver);
        // The projecting upper rails shade the high glazing. Model their
        // soffits so the sill remains visible looking up from the stream.
        if (tall || (north && k%4===0)) {
          quad(at(a,Y-.4,.21),at(a,Y-.4,.428),at(b,Y-.4,.428),at(b,Y-.4,.21),shade);
        }
      }
      if (!tall && next()<.56) {
        const aa = a+bay*Math.floor(next()*n);
        panel(aa,aa+bay,Y+.68,Y+.97,.416,grey,0,.416,silver);
      }
      if (next()<.25) {
        const x = a+.37, to = b-.065;
        const opening = (j+3*k+i)%4;
        panel(x,to,Y+1.06,y+pitch-.25,.254,'#526c88',opening ? light : glass,.254,'#94a8bf');
        if (opening===1 || opening===2) {
          // Partial blinds break up the occupied offices at dusk.
          panel(x,to,Y+1.05,Y+(opening===1 ? 1.55 : 2.12),.28,'#4d6a84',glass);
        }
        panel(x,to,y+pitch-.45,y+pitch-.25,.29,'#f2dcae',light);
      }
      j += n;
    }
  }
}

// Close the skin against the worker roof. A slight offset avoids a coplanar
// deck without changing the height of the original collision surface.
const cap = edges.map(p => new Vector2(p.x+.53*p.dx,p.z+.53*p.dz));
const deck = batches[0], offset = deck.pos.length/3;
for (const {x,y} of cap) {
  deck.pos.push(x,h+.09,y);
  deck.norm.push(0,1,0);
  deck.rgb.push(...paint('#869497'));
}
for (const [a,b,c] of ShapeUtils.triangulateShape(cap,[])) deck.idx.push(offset+a,offset+c,offset+b);
for (let j=0;j<12;j++) {
  const a = -18+3*j, b = a+2.85;
  for (const z of [-11,6]) {
    quad([a,h+.135,z],[a,h+.135,z+4],[b,h+.135,z+4],[b,h+.135,z],'#30495d',glass);
  }
}

// Service grating around the existing roof core, with a clear circulation
// strip to either side. All horizontal pieces sit within 20 cm of the deck.
for (const z of [-6,5]) {
  for (let j=0;j<9;j++) {
    const a = (j-4)*2;
    quad([a,h+.16,z],[a,h+.16,z+.46],[a+1.9,h+.16,z+.46],[a+1.9,h+.16,z],'#aeb8b9');
  }
}

const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const attr = (a,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
const scale = 240;
for (const [i,g] of batches.entries()) {
  const mat = doc.createMaterial(g.name).setRoughnessFactor(i===glass ? .3 : .51).setMetallicFactor(i===glass ? .17 : .025);
  if (i===light) mat.setEmissiveFactor([.53,.45,.31]);
  if (g.pos.some(v => !(Math.abs(v*scale)<32767)) || g.pos.length/3>65535) throw Error('quantization overflow');
  const prim = doc.createPrimitive().setMaterial(mat)
    .setIndices(attr(new Uint16Array(g.idx),'SCALAR'))
    .setAttribute('POSITION',attr(Int16Array.from(g.pos,v => Math.round(v*scale))))
    .setAttribute('NORMAL',attr(Int8Array.from(g.norm,v => Math.round(v*127))).setNormalized(true))
    .setAttribute('COLOR_0',attr(Uint8Array.from(g.rgb,v => Math.round(v*255))).setNormalized(true));
  scene.addChild(doc.createNode(id+'-'+g.name).setScale([1/scale,1/scale,1/scale])
    .setMesh(doc.createMesh().addPrimitive(prim)));
}
await new NodeIO().registerExtensions([KHRMeshQuantization]).write('public/models/heroes/'+id+'.glb',doc);
console.log(id,batches.map(b=>b.idx.length/3).join(' + '),'triangles');
