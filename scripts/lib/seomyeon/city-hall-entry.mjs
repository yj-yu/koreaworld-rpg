// Busan City Hall. Keep this in the civic model's local frame even though
// the GLB and its colliders are delivered with their -59° rotation baked in.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { hexToLinear } from '../heritage-park-kit.mjs';

const id = 'civic-busan-city-hall', angle = -59 * Math.PI / 180;
const c = Math.cos(angle), s = Math.sin(angle), round = t => +t.toFixed(6);
const point = (u,v) => [round(c*u-s*v),round(s*u+c*v)];
const posts = [-6.5, 1.5, 9.5, 17.5];
const paving = 0xfffefb;
const run = [28.2, 34.35, 34.80, 35.25, 35.70];
const sill = [.60, .45, .30, .15];

export function citySite() {
  const rect = (x,r,v,w) => [point(x,v),point(r,v),point(r,w),point(x,w)];
  // The small overlap with the podium lets the normal map-arrival push
  // clear the new jambs instead of stopping between the two solids.
  const coll = [
    {pts:rect(-7.95,18.95,26.5,28.82), h:8.95},
    {pts:rect(-8.2,19.2,28.26,34.48), low:5.23, h:6.18},
    {pts:rect(-138,-120,24,26.05), h:8.89},
    {pts:rect(-138,-120,25.8,30.5), low:7.79, h:8.65},
  ];
  for (const x of posts) coll.push({pts:rect(x-.47,x+.47,32.68,33.62), h:5.46});
  for (const x of [-136.5,-121.5]) coll.push({pts:rect(x-.4,x+.4,29.1,29.9), h:8});

  // The top surfaces and their colliders share the same height profiles.
  // Each lateral return meets the soil before the end of the paving.
  const plat = [], faces = [];
  for (let i = 0; i < sill.length; i++) {
    const a = run[i], b = run[i+1], h = sill[i], next = sill[i+1] ?? -.17;
    const outer = -.08;
    for (const [x,r,l,t] of [[-16.15,-7.75,outer,h],[-7.75,18.75,h,h],[18.75,27.15,h,outer]]) {
      const q = (t-l)/(r-x), [dx,dz] = point(x,a);
      const slope = [l,round(q*s),-dz,round(q*c),-dx];
      plat.push({pts:rect(x,r,a,b), h, slope});
      const left = x< -7.75 ? Math.min(next,outer) : next;
      const right = r>18.75 ? Math.min(next,outer) : next;
      faces.push([paving,[x,a,l],[r,a,t],[r,b,t],[x,b,l]]);
      faces.push([0x8b8983,[x,b,left],[x,b,l],[r,b,t],[r,b,right]]);
    }
  }
  return {groundOffset:point(5.5,35.7), coll, plat, faces};
}

export function afterCity() {
  const path = 'public/data/landmarks-meta.json', text = readFileSync(path, 'utf8');
  const rows = JSON.parse(text).meta.filter(m => m.id === id);
  if (rows.length !== 1) throw new Error('Expected one Busan city hall');
  const [row] = rows, src = JSON.stringify(row), {groundOffset,coll,plat} = citySite();
  const shapes = [...row.coll.slice(0,2), ...coll];
  if (!text.includes(src) || row.coll[0].h !== 11 || row.coll[1].h !== 95 ||
      row.coll.length !== 2 && JSON.stringify(row.coll) !== JSON.stringify(shapes))
    throw new Error('Review the city hall footprints before replacing door positions');
  const out = JSON.stringify({...row, groundOffset, coll:shapes, walkSlope:true, plat,
    viewColl:shapes.map((_,i) => i)});
  if (src !== out) writeFileSync(path, text.replace(src,out));
}

export function addCityEntry(levels) {
  const at = ([x,v,h]) => [c*x-s*v,h,s*x+c*v];
  for (const [color,a,b,p,d] of citySite().faces)
    levels.b.pushQuad(0,at(a),at(d),at(p),at(b),color);
  const temp = mkdtempSync(join(tmpdir(),'busan-city-'));
  try {
    const output = join(temp, 'entry.json');
    const script = fileURLToPath(new URL('../../blender/busan_city_entry.py',import.meta.url));
    execFileSync('blender', ['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',script,'--',output,JSON.stringify(posts)],
    {stdio:['ignore','inherit','inherit']});
    for (const [detail,rgb,a,b,p] of JSON.parse(readFileSync(output,'utf8'))) {
      if (!(detail ? levels.d : levels.b).pushTri(0,at(a),at(p),at(b),rgb))
        throw new Error('Invalid city hall face');
    }
  } finally {
    rmSync(temp,{recursive:true,force:true});
  }
  levels.everyDevice = true;
  levels.fineMargin = 82;
  levels.finish = doc => finish(doc,levels);
  levels.afterExport = afterCity;
}

// One indexed surface for stone, reflective bays, warm lobby and the paved
// slopes. Only the right half of the colour map contains a tile pattern.
function pavingMap() {
  const map = new PNG({width:512,height:128});
  map.data.fill(255);
  for (let y=0; y<128; y++) for (let x=256; x<512; x++) {
    const u=(x-384)/5.5, v=27+y/13;
    const row=Math.floor((v-28.05)/.9), col=Math.floor(u/1.09);
    const grain=(x*7+y*13+x*y*11)%9 - 4 + (col*17+row*7)%9;
    const joint = x%6 === 0 || y%12 === 1;
    const edge = Math.abs(Math.abs(u)-13.28)<.23 || Math.abs(v-33.82)<.14;
    const band = Math.abs(u)<5.51 && v<30.32 || Math.abs(Math.abs(u)-4.62)<.22;
    const stripe = v>34.27 && (v-34.27)%.45<.105;
    const rgb = stripe ? [232,224,203] : edge ? [98,98,100] : band ? [131,123,112] : [184,181,170];
    map.data.set([...rgb.map(n=>n+grain-(joint ? 19 : 0)),255], (y*512+x)*4);
  }
  return map;
}

function finish(doc,{b,d}) {
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0], mat = prim.getMaterial();
  const lamp = new PNG({width:32,height:1}), rough = new PNG({width:32,height:1});
  const index = new Map(), key = rgb => rgb.map(n => Math.round(n*255)).join();
  // Keep original facade palettes without a new primitive for each material.
  for (const builder of [b,d]) for (const i of [1,2]) {
    const {color} = builder.buckets[i];
    for (let k=0; k<color.length; k+=3) index.set(key(color.slice(k,k+3)),i);
  }
  const profiles = [
    [[0,0,0],205,7,[]],
    [[20,35,48],66,44,[0x30475a,0x335268,0x466b7e,0x264354]],
    [[166,151,119],91,33,[]],
    [[59,93,115],65,30,[0x597f8e,0x64909e,0x547891]],
    [[140,101,78],73,14,[0x8f8373,0x7b7669]],
    [[248,213,162],163,2,[0xffedcd]],
    [[0,0,0],95,108,[0x9aa6ab,0x779098,0xa5aeb0,0x575d63]],
    [[92,123,136],94,14,[0x81a1ae]],
    [[51,76,88],72,28,[0x3d5e6f]],
    [[97,84,69],80,18,[0x596869]],
    [[133,128,111],101,90,[0xd8d8d0]],
    [[69,82,85],140,5,[0xc7ceca]],
  ];
  for (let i=0; i<32; i++) {
    const [light,r,m,colors]=profiles[i] ?? profiles[0];
    lamp.data.set([...light,255],i*4);
    rough.data.set([255,r,m,255],i*4);
    for (const hex of colors) index.set(key(hexToLinear(hex)),i);
  }
  const tile = key(hexToLinear(paving)), color = prim.getAttribute('COLOR_0');
  const pos=prim.getAttribute('POSITION'), step=doc.getRoot().listNodes()[0].getScale()[1];
  const uv=new Uint16Array(color.getCount()*2);
  for (let k=0; k<color.getCount(); k++) {
    const rgb=key(color.getElement(k,[]));
    if (rgb===tile) {
      const [x,,z]=pos.getElement(k,[]);
      const u=(x*c+z*s)*step-5.5, v=(z*c-x*s)*step;
      uv.set([Math.round((384+u*5.5)*128),Math.round((v-27)*13*512)],k*2);
    } else uv.set([(index.get(rgb) ?? 0)*2048+1024,32768],k*2);
  }
  prim.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(doc.getRoot().listBuffers()[0])
    .setType('VEC2').setNormalized(true).setArray(uv));
  const strip = img => doc.createTexture().setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(img)));
  mat.setBaseColorTexture(strip(pavingMap())).setEmissiveTexture(strip(lamp)).setEmissiveFactor([1,1,1])
    .setMetallicRoughnessTexture(strip(rough)).setRoughnessFactor(1).setMetallicFactor(1);
  for (const info of [mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()]) {
    info.setMinFilter(9728).setMagFilter(9728);
  }
}
