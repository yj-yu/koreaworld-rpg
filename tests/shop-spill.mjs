// Compare the packed pavement lights to the individual windows, in both
// winding orders and across a streamed tile replacement.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { shutShare, createShopSpill, SHOP_EDGES } from '../src/shop-spill.js';
import { applyShopSpill } from '../scripts/patches/shop-spill.mjs';

function block({ x = 0, z, nz = 1, bays = 2, seed = 39, first = 3 }) {
  const a = x - 2*bays, b = x + 2*bays;
  const p = [a,6,z, b,6,z, b,10.2,z, a,10.2,z];
  const v = (seed*2+1)*512+16, last = first + bays;
  const u = [first,v, last,v, last,v+.999, first,v+.999];
  return { group: { userData: { shopGeo: { attributes: {
    position: { array: Float32Array.from(p) }, uv: { array: Float32Array.from(u) },
    normal: { array: Float32Array.from([0,0,nz, 0,0,nz, 0,0,nz, 0,0,nz]) },
  } } } } };
}
function sample(seed, bay, row) {
  // Compute t45Sample with explicit unsigned integers, independently of the CPU path.
  const a = (BigInt(seed+1)*73856093n ^ BigInt(bay)*19349663n ^ BigInt(row)*83492791n) & 0xffffffffn;
  const h = ((a^(a>>16n))*0x7feb352dn)&0xffffffffn;
  return Number((h^(h>>15n))&65535n)/65536;
}
const m = new Float64Array(16);
m[13] = 7.6;
m[10] = 1;
const cam = {matrixWorld:{elements:m}};
const loaded = new Map();
const {update, value, fronts} = createShopSpill(loaded);
const read = (night = 1, retail = .84, limit = SHOP_EDGES) => {
  update(cam, night, retail, limit);
  const out = [];
  for (let i = 0; i < value.length; i += 8) {
    if (!value[i+3]) {
      assert.ok(value.subarray(i).every(v=>v===0), 'no stale lights in a reused slot');
      break;
    }
    const [x,z,y,w,nx,nz,f,bits] = value.subarray(i,i+8);
    assert.equal(y,6);
    assert.equal(nx,0);
    assert.ok(f>0 && f<=1 && bits<=0xffffff);
    out.push({x,z,w,nz,f,bits});
  }
  return out;
};
// The light map gets the same shops: every lit bay is within one row, on the side the shop faces.
for (const nz of [-1,1]) {
  loaded.set('0,0', block({z:-6*nz,nz,bays:12}));
  const lit = read(1,.5).flatMap(({x,w,bits}) => Array.from({length:bits&15},(_,j)=>bits>>(4+2*j)&3 ? x - nz*(4*j+2-w) : NaN)).filter(Number.isFinite);
  const rows = fronts(0,0);
  assert.ok(lit.length > 1 && rows.length === lit.length && fronts(0,0) === rows, 'one row for a 4 m bay, made once');
  for (const x of lit) assert.ok(rows.some(r => Math.abs(r[0]-x) < .01 && r[6] === nz && r[2] === 8.9 && r[10]));
  read(0,.5);
  assert.equal(fronts(0,0).length, 0, 'none by day');
}
loaded.clear();
for (const nz of [-1,1]) {
  loaded.set('0,0', block({z:-6*nz,nz,bays:12}));
  // Overlapping copies in adjacent tiles must not create a second pool of light.
  loaded.set('0,-1', block({z:-6*nz,nz,bays:12}));
  let on = 0, dark = 0, shuttered = 0;
  for (const night of [0,.24,.49,.85,.9,1]) for (const retail of [0,.5,1]) {
    const d = Math.max(0, Math.min(1, (night-.2)/.72));
    const rate = retail*(.26+.74*(d*d*(3-2*d))**2);
    const rows = read(night, retail);
    assert.equal(rows.length,2);
    assert.equal(rows[0].bits&15,10);
    assert.equal(rows[1].bits&15,2);
    for (const {x,w,bits} of rows) {
      for (let j=0; j<(bits&15); j++) {
        const mid = x - nz*(4*j+2-w);
        const bay = 3 + Math.floor((mid+24)/4);
        const closed = sample(39,bay,29) <= (night>.85 ? shutShare(retail) : .05);
        const warm = sample(39,bay,31);
        const lit = night>.24 && !closed && sample(39,bay,0)<=rate;
        const tone = lit ? warm<.38 ? 1 : warm<.70 ? 2 : 3 : 0;
        assert.equal((bits>>(4+2*j))&3,tone,'illuminate the pavement under the matching window');
        if (lit) on++; else if (closed) shuttered++; else dark++;
      }
    }
  }
  assert.ok(on && dark && shuttered);
}
// Convenience stores (open bays, src/signs.js) are lit at any hour of the night, in either winding order.
for (const nz of [-1,1]) {
  const tile = block({z:-6*nz,nz,bays:6});
  loaded.clear(); loaded.set('0,0', tile);
  assert.equal(read(1,.001)[0].bits>>4, 0);
  tile.group.userData.shopGeo.userData = { open: new Set([1]) };
  const [{x,w,bits}] = read(1,.001), lit = [0,1,2,3,4,5].filter(j=>bits>>(4+2*j)&3);
  assert.deepEqual(lit.map(j=>x-nz*(4*j+2-w)), [-6], 'only the second window');
  assert.equal(fronts(0,0).length, 1);
}
loaded.clear();
const front = block({z:-5});
const replacement = block({z:-9});
loaded.set('0,0', front);
assert.equal(read()[0].z,-5);
loaded.set('0,0', { ...replacement, back:front, waiting:true });
assert.equal(read()[0].z,-5,'still showing the previous street');
loaded.set('0,0', replacement);
assert.equal(read()[0].z,-9,'switch on presentation without moving the camera');
loaded.clear();
assert.deepEqual(read(),[]);
for (let j=0; j<9; j++) loaded.set((j%3-1)+','+(Math.floor(j/3)-1),block({z:-4-6*j}));
assert.equal(read().length,8);
assert.equal(read(1,.9,4).length,4);
loaded.clear();
loaded.set('0,0', block({z:-6,x:-6}));
loaded.set('0,-1', block({z:-6,x:6}));
let prev = new Map();
for (let i=-400;i<=400;i++) {
  m[12] = i/100;
  const next = new Map(read(1,.9,1).map(({x,f})=>[x,f]));
  for (const x of [-6,6]) assert.ok(Math.abs((prev.get(x)||0)-(next.get(x)||0))<.01 || i===-400);
  if (!i) assert.equal(next.size,0,'fade to zero before reusing the last slot');
  prev = next;
}
m[12] = 1650;
assert.deepEqual(read(),[]);
const s = JSON.parse(readFileSync('public/data/streamer-shaders.json'));
// Wet pavement selects the nearest geometric intersection before it
// decodes any light. A shutter is still opaque if its tone is zero.
{
  const wet=Object.fromEntries(s.road).common.split('vec3 wetShop(vec3 ray){')[1];
  const condition=wet.match(/bool closer=([^;]+);/)[1];
  const closer=new Function('approach','t','nearest','x','width','y','abs',
    'return '+condition.replace('a.w','width'));
  const valid=(t,nearest=46,x=0,y=2,cos=1)=>closer(cos,t,nearest,x,5,y,Math.abs);
  assert.ok(valid(12) && valid(5,12,4.99,0,.09) && valid(5,12,0,3.9));
  for(const args of [[0],[46],[12,12],[13,12],[5,12,-5],[5,12,5],
      [5,12,0,-.01],[5,12,0,3.91],[5,12,0,2,.089]]) assert.ok(!valid(...args));
  assert.ok(wet.includes('hit=closer?j:hit;'));
  assert.match(wet,/if\(hit<0\)return vec3\(0\.\);[^}]*uShopEdge\[2\*hit\+1\][^}]*tone==0/);
  assert.equal(wet.slice(0,wet.indexOf('if(hit<0)')).includes('tone='),false);
}
const original = JSON.stringify(s);
const road = key => s.road.find(v=>v[0]===key);
// Gwanak-gu, Seoul at 37.480432,126.950172. The front of the open
// display sits only ~40 cm from the unmarked street. The old isWalk-only
// mask lit that sliver of terrain and cut off the rest at the seam.
const roadEmit = road('emissivemap_fragment')[1];
assert.match(roadEmit, /float shopPaving=isWalk;/);
assert.match(roadEmit, /if\(shopPaving>\.001\)shopContact\(vR01W,shopPaving\*\(1\.-rdSn\*\.6\),/);
const gate = roadEmit.match(/if\(uNight>([.\d]+)&&abs\(rdDet\)<([.\d]+)&&vR01N\.y>([.\d]+)&&vColor\.r>([.\d]+)\)shopPaving=/);
const fade = roadEmit.match(/shopPaving=smoothstep\(([.\d]+),([.\d]+),uNight\)\*smoothstep\(([.\d]+),([.\d]+),abs\(vRdUv\.x\)\);/);
assert.ok(gate && fade, 'smooth dusk and road-edge masks guard the unmarked lane');
const [start, tolerance, up, red, dusk, night, inner, outer] = [...gate.slice(1),...fade.slice(1)].map(Number);
assert.ok(start === dusk && night > dusk && night <= 1 && dusk >= .24);
assert.ok(inner > 0 && inner < outer && tolerance > 0 && tolerance <= .005 && up >= .9);
assert.ok(WORKER_TABLES[4][3][0]**2.2 < red && WORKER_TABLES[4][4][0]**2.2 > red);
const bin = name => new Uint8Array(readFileSync('public/chunks/' + name + '.bin')).buffer;
let chunk;
const ownSelf = globalThis.self;
try {
  globalThis.self = { postMessage: v => { chunk = v; } };
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', tables: WORKER_TABLES } });
  self.onmessage({ data: { type: 'build', lod: 'near', buffer: bin('c_-5_19'), demBuf: bin('height_-3_9') } });
} finally {
  if (ownSelf === undefined) delete globalThis.self;
  else globalThis.self = ownSelf;
}
assert.equal(chunk.type, 'built');
function surface(part) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(part.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(part.norm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(part.uv, 2));
  g.setIndex(new THREE.BufferAttribute(part.idx, 1));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial());
}
const shop = surface(chunk.shop), asphalt = surface(chunk.road);
const camera = new THREE.PerspectiveCamera();
camera.position.set(-2455.466,45.303,9549.222);
const forward = new THREE.Vector3(-.152,.035,.988).normalize();
camera.lookAt(camera.position.clone().add(forward));
camera.updateMatrixWorld();
const [windowHit] = new THREE.Raycaster(camera.position, forward).intersectObject(shop);
const scene = new Map([['-5,19',{group:{userData:{shopGeo:shop.geometry}}}]]);
const spill = createShopSpill(scene);
spill.update(camera, 1, .86, 4);
const [x,z,y,w,nx,nz,f,bits] = spill.value;
const s0 = (windowHit.point.z-z)*nx-(windowHit.point.x-x)*nz;
const slot = Math.floor((s0+w)*.5*(bits&15)/w);
assert.ok(slot > 0 && slot+1 < (bits&15));
assert.equal((bits>>(2+2*slot))&3,0,'the neighbouring shutter stays dark');
assert.equal((bits>>(4+2*slot))&3,1,'the display is open with warm light at the lower budget');
assert.ok(f>.97 && Math.abs((windowHit.point.x-x)*nx+(windowHit.point.z-z)*nz)<.01);
const edge = d => {
  const p = windowHit.point.clone().addScaledVector(windowHit.normal, d);
  return new THREE.Raycaster(p, new THREE.Vector3(0,-1,0)).intersectObject(asphalt)[0];
};
const curb = edge(.68);
assert.ok(Math.abs(curb.point.y-y)<.15 && Math.abs(curb.uv.x)>outer);
assert.ok(curb.normal.y>up && chunk.road.col[3*curb.face.a]>red);
assert.equal(chunk.road.detail[curb.face.a], 0, 'local unmarked lane at the door');
assert.ok(Math.abs(edge(2.7).uv.x)<inner, 'street centre receives no shop light');
assert.equal(chunk.road.detail[edge(5.5).face.a], 1, 'opposite sidewalk stays distinct');

// One room sample per near pane. The warped UV is monotone for every
// supported viewing angle, so padding stays isolated during a walk-by.
const pane = s.shop.find(([key])=>key==='color_fragment')[1];
assert.equal((pane.match(/\btexture\w*\(/g) || []).length, 1);
const limits = pane.match(/,vec2\(-([.\d]+),-([.\d]+)\),vec2\(([.\d]+),([.\d]+)\)\);/);
assert.ok(limits && limits.slice(1).every(v=>+v<.25));
assert.ok(pane.includes('local-=par*4.*local*(1.-local);') && pane.includes('span*=1.+par*4.*(2.*local-1.);'));

assert.match(s.misc.gl[1], /shopContact\(vTrW,tU\*\(1\.-wM\)\*\(1\.-gM\)/);
assert.ok(s.terrain[0].includes('uShopEdge[' + 2*SHOP_EDGES + ']'));
s.terrain[0] = s.terrain[0].replace('float shade=1.-.32*weight','float shade=1.-.9*weight');
applyShopSpill(s);
applyShopSpill(s);
assert.ok(JSON.stringify(s)===original,'shader changes can be regenerated, once, on both surfaces');
console.log('[PASS] Shop light, closed shutters, handedness, streaming, low detail and smooth selection');
