// Samseong Station. Correct the single extrusion rather than suppressing the
// shopping centre. Indices, street data, POIs, shops and nPts are preserved.
// See blender/station_parnas.md for the sources and the visual estimates.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { BFLAG_GLASS, decodeChunk, encodeChunk, decodeHLOD, encodeHLOD } from '../src/chunk-format.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const updates = new Map();
const id = 'samseong-parnas', name = '파르나스타워와 그랜드 인터컨티넨탈 서울 파르나스';
const X = 7308, Z = 6353, angle = .3665, c = Math.cos(angle), s = Math.sin(angle);
const rotate = (x,z) => [c*x+s*z, c*z-s*x];
const manifest = JSON.parse(read('chunks/manifest.json'));
const { kx, kz, lat, lon } = manifest.origin;
const item = manifest.chunks['14,12'], chunk = 'chunks/' + item.file;
const prev = read(chunk);
const { tx, tz, buildings, roads } = decodeChunk(prev);
const pack = () => Buffer.from(encodeChunk(tx, tz, buildings, roads));
assert.equal(item.file, 'c_14_12.bin');
assert.equal(item.bytes, prev.length);
assert.ok(pack().equals(prev), 'chunk codec changed');
const block = buildings[51];
assert.equal(block.k, 3);
assert.equal(block.pts.length, 80);
const podium = 8.8;
const start = buildings.slice(0,51).reduce((n,b) => n + 6 + 2 * b.pts.length, 20);
const digest = data => hash(data.subarray(start,start + 166));
const original = 'dd7e9d5790d3c44a6e2f86362182003041d441684a95b3f20b6992d9731d8190';

// Local footprint, under the glazed facade. The long projection on the
// southeast crossed both arcs of the 5.2 m service loop. Recess the loading
// bays behind the glass and keep the covered drop-off outside the road.
// Stair nosings and canopies do not extend the ground collision polygon.
const outline = [
  [-46.86,-53.44],[5.79,-52.55],[5.79,-43.22],[7.51,-43.22],
  [7.51,-41.70],[56.90,-41.70],[58.43,-40.17],
  [58.43,-27.24],[57.99,-26.75],[57.99,-6.32],[58.43,-5.8],
  [58.43,7.09],[56.9,8.65],[44.9,8.65],[44.32,8.14],
  [23.41,8.14],[22.9,8.65],[19.58,8.65],
  [19.58,16.28],[19.16,16.69],[19.16,32.29],[19.58,32.72],
  [19.58,35.18],[2.3,35.18],[2.3,51.88],[-42.27,51.88],
  [-42.27,37.21],[-41.90,36.76],[-41.90,35.02],[-59.3,35.02],
  [-59.3,14.66],[-59.03,14.15],[-59.03,10.23],[-59.3,9.91],
  [-59.3,-.08],[-58.47,-.88],[-58.47,-25.97],[-56.04,-25.97],
  [-56.04,-43.04],[-46.11,-43.04]
];
assert.equal(outline.length, block.pts.length/2);
for (let i=0; i<outline.length; ++i) {
  const [x,z] = rotate(...outline[i]);
  block.pts[2*i] = X+x;
  block.pts[2*i+1] = Z+z;
}
block.h = podium;
block.hEst = 1;
block.flags |= BFLAG_GLASS;
const next = pack();
assert.equal(next.length, prev.length);
assert.ok(digest(prev) === original || next.equals(prev), 'review the changed Parnas contour');
assert.equal(Math.round(Math.max(...buildings.map(b=>b.h))),item.maxH);
updates.set(chunk,next);

const instPath = 'data/arch-inst/14_12.bin', inst = read(instPath);
assert.equal(inst.toString('ascii',0,4),'ARCH');
assert.equal(inst.toString('hex',16,48),hash(prev));
assert.equal(inst.readUInt16LE(14),buildings.length);
for (let i=48; i<inst.length; i+=28)
  assert.notEqual(inst.readUInt16LE(i+26),51,'review a new building instance');
inst.write(hash(next),16,'hex');
updates.set(instPath,inst);

function edit(path, fn) {
  const src = read(path).toString(), data = JSON.parse(src);
  const stringify = () => JSON.stringify(data, (_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v,
    src.startsWith('{\n') ? 2 : undefined).replaceAll('"__NEG_ZERO__"','-0') + (src.endsWith('\n')?'\n':'');
  assert.ok(stringify() === src, 'refusing to reformat '+path);
  fn(data);
  updates.set(path,Buffer.from(stringify()));
}
edit('data/arch-map/index.json', data => {
  const record = data.chunks[item.file];
  assert.equal(record.chunkSha256,hash(prev));
  record.chunkSha256 = hash(next);
});

const distant = read(manifest.hlod.file);
const blocks = decodeHLOD(Uint8Array.from(distant).buffer);
const encode = () => Buffer.from(encodeHLOD(blocks));
assert.ok(encode().equals(distant));
const proxies = blocks.filter(e => Math.hypot(e.cx - 7314.067, e.cz - 6366.46)<.01);
assert.equal(proxies.length,1);
const proxy=proxies[0];
assert.equal(proxy.kind,3);
assert.ok([1116,88].includes(Math.round(proxy.h*10)));
proxy.h = podium;
updates.set(manifest.hlod.file, encode());

// The room roof and the screen above the mechanical plant are separate
// support surfaces. The entrance and loading court stay open at grade.
const coll = [
  [8.99,58.85,-42.10,9.04,179.28],[23.67,44.09,-29.23,-3.83,183],
  [13.86,20.86,-32.65,-.40,181.82],[46.9,53.9,-32.65,-.40,181.82],
  [-59.65,2.55,3.93,31.77,110.12],[-59.7,2.98,-.54,35.49,16.69],
  [-58.81,5.75,-43.29,-.85,15.51],[-46.26,5.94,-52.85,-43.96,14.85],
  [-42.65,2.78,36.07,52.26,12.18],[-32.6,-7.8,39.4,49.1,13.02],
  [2.55,20.01,10.56,35.69,11.86]
];
const round = n => +n.toFixed(3);
const far = (x,z,y,w,h,d,color) => {
  const [dx,dz] = rotate(x,z);
  return ['b',round(dx),y,round(dz),w,h,d,angle,color];
};
const shapes = [
  far(33.88,-16.53,-1.6,52.78,184.6,54.02,0x749cba),
  far(-28.55,17.85,0,62.24,98.1,33.38,0x807b7c),
  far(-28.55,17.85,98.1,62.24,13.5,27.84,0x786754),
  far(-26.53,-22.09,0,64.8,15.51,42.78,0x6f6b6a),
  far(-19.94,44.17,0,45.71,12.18,16.47,0x836e5d)
];
// The four doorways sit on different terrain. Keep each granite tread
// on the same plane as its mesh, outside the vertical lobby colliders.
// platformAt uses world axes relative to the anchor, not local yaw.
const plat = [];
function tread(u,v,nx,nz,half,inner,outer,h) {
  const corner = (a,d) => rotate(u+nz*a+nx*d,v-nx*a+nz*d).map(round);
  plat.push({pts:[corner(-half,inner),corner(half,inner),corner(half,outer),corner(-half,outer)],h:round(h)});
}
for (const frame of [[33.88,10.48,0,1], [60.27,-16.53,1,0]]) {
  const south = frame[3] === 1, level = south ? .13 : -1.36;
  tread(...frame, 6.305, -1.5, .42, level);
  for(let i=0; i<(south?5:1); i++)
    tread(...frame, 6.36+.039*i, .416+.324*i, .754+.324*i, level-.141*(i+1));
}
for (const [u,v,nx,nz,w,h] of [[-19.95,52.4,0,1,31.76,2.17],[20.16,24.58,1,0,14.62,1.72]])
  for (let i=0; i<4; i++)
    tread(u,v,nx,nz,w*.275,.086+.39*i,.514+.39*i,h-.135*i);
const access = JSON.parse(readFileSync(new URL('./blender/station_access.json',import.meta.url)));
const rect = (left,right,a,b) => [[left,a],[right,a],[right,b],[left,b]];
function atYaw(u,v,angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [round(c*u+s*v),round(c*v-s*u)];
}
// Keep the exposed granite, clipped beds and covered well on the same
// terrain split as the rendered surface. Low vegetation is decorative.
const patch = (points,d) => plat.push({pts:points.map(([u,v])=>atYaw(u,v,angle)),d});
for (const poly of access.walks) patch(poly,access.paving);
for (const poly of access.beds) patch(poly,access.grass);
patch(access.island,access.grass);
const [wellX,wellZ,radius] = access.lightwell;
patch(Array.from({length:28}, (_,i) => {
  const t = i*Math.PI/14;
  return [wellX+radius*Math.cos(t),wellZ+radius*Math.sin(t)];
}),round(access.grass+.105));
for (const [x,z] of access.row) patch(rect(x-1.47,x+1.47,z-1.43,z+1.43),access.grass);
for (const [x,z,y,h] of [...access.row,...access.trees]) {
  const r = .2;
  coll.push([round(x-r),round(x+r),round(z-r),round(z+r),round(y+h)]);
}
for (const [x,z,y,h] of access.fins) {
  const r = .53;
  coll.push([round(x-r),round(x+r),round(z-r),round(z+r),round(y+h+access.grass-.045)]);
}
const [sx,sz,sy,sh] = access.screen;
coll.push([round(sx-.91),round(sx+.91),round(sz-3.97),round(sz+3.97),round(sy+sh)]);
shapes.push(far(sx,sz,sy,1.62,sh,10.44,0x526170));
const lm = {
  id,name,gu:'강남구',inline:true,lat:+(lat-Z/kz).toFixed(11),lon:+(lon+X/kx).toFixed(11),
  ry:angle,h:183,r:109,far:true,near:1270,pre:280,ev:760,
  approxDims:true,approxFacade:true,walkableRoof:true,glb:'models/heroes/'+id+'.glb',coll,plat
};
edit('data/landmarks-meta.json', data => {
  const prior = data.meta.filter(m=>m.id===id || m.glb===lm.glb || m.name===name);
  assert.ok(!prior.length || prior.length===1 && prior[0].id===id && prior[0].glb===lm.glb);
  if (prior.length) Object.assign(prior[0],lm);
  else data.meta.push(lm);
  // The shop fascia fronts the lower walk, across the three existing
  // crossings. Match its top without changing the walls in plan.
  const plaza = data.meta.find(m=>m.id==='samseong-plaza');
  for(const [i,h] of [7.936,8.194,7.316].entries()) {
    const bay = plaza.coll[23+i];
    assert.ok(bay[0]===-33.38 && bay[1]===-31.66);
    assert.ok(Math.abs(bay[4]-h)<1e-4 || Math.abs(bay[4]+2.7-h)<1e-4);
    bay[4] = h;
  }
  // Treads on the opposite side of the mall share the Artium model.
  // d measures height above the local triangle, independent of its yOff.
  const theatre = data.meta.find(m=>m.id==='samseong-artium');
  const { cuts, rises, runs } = access.stairs;
  const stairways = [];
  assert.equal(theatre.ry,.382);
  for (const [a,b] of runs) for (const [i,d] of rises.entries()) {
    const pts = rect(cuts[i],cuts[i+1],a,b).map(([u,v])=>atYaw(u,v,theatre.ry));
    stairways.push({d,pts});
  }
  assert.ok(theatre.r===50 || theatre.r===78);
  if (theatre.plat) assert.deepEqual(theatre.plat,stairways);
  theatre.plat = stairways;
  theatre.r = 78;
  data.farShapes[id] = shapes;
  // The last solid is the freestanding screen. It has no floors or windows.
  if (data.skyline) data.skyline.walls[id] = [1,2,0,11,9,0];
});
edit('data/world-static.json',data=>{
  assert.ok(!data.heroLandmarks.some(l=>l.id===id),'keep the shop polygon');
  data.landmarkDemY[id]=28;
});
edit('data/tower-names.json',names=>{
  const dup = names.filter(([x,z,,,,,,n])=>n==='파르나스타워' && Math.hypot(x-X,z-Z)<10);
  assert.ok(dup.length<=1);
  if(dup.length) names.splice(names.indexOf(dup[0]),1);
});
const dict = 'i18n/en.json', en = read(dict).toString();
const english = 'Parnas Tower and Grand InterContinental Seoul Parnas';
const text = JSON.parse(en)[name]? en : en.replace(/\n}(\n?)$/, ',\n  '+JSON.stringify(name)+': '+JSON.stringify(english)+'\n}$1');
assert.equal(JSON.parse(text)[name],english);
updates.set(dict,Buffer.from(text));
const changed = [...updates].filter(([p,b])=>!read(p).equals(b));
if (process.argv.includes('--check')) assert.deepEqual(changed.map(([f])=>f),[], 'rebuild the Samseong site');
else for (const [path, bytes] of changed) writeFileSync(new URL('../public/'+path,import.meta.url),bytes);
console.log('Samseong podium',podium,'m, office',lm.h,'m, files changed',changed.length);
