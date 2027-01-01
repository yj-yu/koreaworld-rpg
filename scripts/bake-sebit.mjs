// Build the static halls, boardwalks and lighting together with their walk surfaces.
// Run from the repository root with node scripts/bake-sebit.mjs.
import fs from 'node:fs';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize, weld } from '@gltf-transform/functions';
import './lib/world-static.mjs';
import { buildSebit } from '../src/landmarks/heroes/sebit.js';
import { sebitSite } from '../src/landmarks/sebit-site.js';

const metadata = 'public/data/landmarks-meta.json', file = 'models/heroes/sebit.glb';
const raw = fs.readFileSync(metadata, 'utf8');
const previous = globalThis.fetch;
globalThis.fetch = async url => new Response(fs.readFileSync('public/' + url));
const { LandmarkAssembler } = await import('../src/landmarks/index.js');
globalThis.fetch = previous;

const doc = new Document(), scene = doc.createScene(), buffer = doc.createBuffer();
doc.getRoot().getAsset().copyright = 'KO-OP, CC BY-SA 4.0. Outline reference: OpenStreetMap contributors (ODbL).';
const asm = new LandmarkAssembler(), distant = buildSebit(asm);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

async function texture(width, height, pixel) {
  const data = Buffer.alloc(width*height*3);
  for (let y=0; y<height; y++) for (let x=0; x<width; x++)
    data.set(pixel(x,y).map(v => Math.max(0, Math.min(255, Math.round(v)))), 3*(y*width+x));
  const png = await sharp(data,{raw:{width,height,channels:3}}).png({palette:true,colors:128}).toBuffer();
  return doc.createTexture().setMimeType('image/png').setImage(png);
}

// Each facade wraps a full lighting sequence. Black gasket lines stay dark
// under both daylight reflections and the estimated evening colour wash.
function curtain(x,y,night) {
  const u = x%16, v = y%32, frame = !u || !v || v===16;
  if (frame) return night ? [1,3,6] : [76,96,103];
  const bay = x>>4, floor = y>>5;
  if (!night) {
    const tint = .73 + ((bay*5+floor*7)%11)/37;
    const f = (v<3 ? .63 : .87 + v*.004 + .08*Math.sin(x*.022+y*.15)) * tint;
    return [227*f,228*f,220*f];
  }
  const phase = 2*Math.PI*x/1024;
  const h = 4.03 + 1.2*Math.sin(phase*2 + y*.032) + .7*Math.cos(y*.052 - phase*3);
  const power = (.89 + .095*Math.cos(u*.39) + .04*Math.cos(v*.4)) * ((bay+floor*3)%13 ? 1 : .54);
  if (floor===7 || y<74) return [240,193,122].map(a=>a*power*(bay%7<3 ? .77 : .12));
  return [0,2.094,4.189].map(d => (26+224*(.5+.5*Math.cos(h-d))**1.9)*power);
}

const lights = new Map();
const tex = {
  glass: await texture(1024,256,(x,y)=>curtain(x,y,false)),
  accent: await texture(256,256,(x,y)=>{
    if (!y) return [255,255,255];
    const seam = y%16===1 || (x+63*(y>>4))%128===0;
    const c = seam ? 137 : 222 + 12*Math.sin((y>>4)*7) + 7*Math.sin(2*y+Math.sin(x*.07));
    return [c,c,c];
  }),
};
const night = await texture(1024,256,(x,y)=>curtain(x,y,true));
const attribute = (type, array) => doc.createAccessor().setType(type).setBuffer(buffer).setArray(new Float32Array(array));

for (const [name, b] of Object.entries(asm.b)) {
  if (!b.pos.length) continue;
  const mat = doc.createMaterial(name==='glass' ? 'Sky glazing' : name).setDoubleSided(name==='glass')
    .setRoughnessFactor(name==='glass' ? .21 : name==='metal' ? .36 : .65)
    .setMetallicFactor(name==='metal' ? .4 : .04);
  if (tex[name]) mat.setBaseColorTexture(tex[name]);
  if (name==='glass') mat.setEmissiveFactor([1,1,1]).setEmissiveTexture(night);
  if (name==='glow') {
    for (let j=0; j<b.pos.length/3; j++) {
      const rgb=b.col.slice(j*3,j*3+3).map(n=>Math.round(n**(1/2.2)*255)), key=rgb.join(',');
      if (!lights.has(key)) lights.set(key, lights.size);
      b.uv[2*j]=(lights.get(key)+.5)/64;
      b.uv[2*j+1]=.5;
    }
    if (lights.size>64) throw Error('LED palette overflow');
    const colors = [...lights.keys()].map(k=>k.split(',').map(Number));
    mat.setEmissiveFactor([1,1,1]).setEmissiveTexture(await texture(256,4,x=>colors[x>>2]||[0,0,0]));
  }
  if (name==='accent') {
    for(let j=0; j<b.pos.length/3; j++) {
      b.uv[j*2]=b.pos[j*3]/4;
      b.uv[j*2+1]=b.pos[j*3+2]/4;
    }
  }
  const p = doc.createPrimitive().setMaterial(mat)
    .setAttribute('POSITION',attribute('VEC3',b.pos))
    .setAttribute('NORMAL',attribute('VEC3',b.nor))
    .setAttribute('COLOR_0',attribute('VEC3',b.col));
  if (name!=='metal') p.setAttribute('TEXCOORD_0',attribute('VEC2',b.uv));
  const count = distant.shift(), node = doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p));
  if (count < b.pos.length/3) node.setExtras({distant:count});
  scene.addChild(node);
}

// Keep triangle order for the distance cut. Reordering across the cut would
// drop parts of the roof and leave isolated rails on the river.
await doc.transform(weld(), quantize({quantizePosition:16,quantizeNormal:8,quantizeTexcoord:16,quantizeColor:8}));
await io.write('public/'+file,doc);
const meta = JSON.parse(raw).meta.find(m=>m.id==='sebit');
const roundPoints = ({pts,...rest}) => ({pts:pts.map(p=>p.map(v=>+v.toFixed(2))),...rest});
const next = {...meta,r:157,approxDims:true,approxFacade:true,glb:file,emissiveNight:2.12,
  coll:sebitSite.coll.map(roundPoints),plat:sebitSite.plat.map(roundPoints)};
fs.writeFileSync(metadata,raw.replace(JSON.stringify(meta),JSON.stringify(next)));
console.log(file, fs.statSync('public/'+file).size, 'bytes');
