// Vehicle glazing shows the cabin, bus glass mirrors the building fronts (car paint and glass: car-coat.mjs), two-wheelers lean into bends.
// Checks the baked shader against its patch, the rotation it carries, the cabin box, the roof-line fill and the lean rule.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Euler, BufferAttribute, BufferGeometry, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { cabinBox, streetSides } from '../public/traffic-ext/car-cabin.js';
import { applyCabin, cabinChunks } from '../scripts/patches/car-cabin.mjs';
import { applyPaintLight } from '../scripts/patches/car-paint-light.mjs';
import { updateRoadLenses } from '../scripts/patches/road-lenses.mjs';

const near = (a, b, e = 1e-5) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

// 1. The baked shader is the patch, the patch can be applied again, and the lamp patch that follows it still agrees.
const raw = readFileSync(new URL('../public/data/traffic-meta.json', import.meta.url), 'utf8');
assert.equal(JSON.stringify(applyCabin(JSON.parse(raw))), raw, 'rebuild with node scripts/patches/car-cabin.mjs --write');
assert.equal(JSON.stringify(applyCabin(applyCabin(JSON.parse(raw)))), raw);
assert.equal(JSON.stringify(applyPaintLight(updateRoadLenses(JSON.parse(raw)))), raw, 'the lamp reflection block is rebuilt unchanged');
const veh = JSON.parse(raw).veh;
for (let i = 0; i < 4; i++) {
  const at = veh[i].indexOf('/* cabin and street */'), lamp = veh[i].indexOf('/* street lamp reflection */');
  assert.ok(at > 0 && at < lamp, 'the cabin block sits before the lamp block in part ' + i);
  assert.ok(veh[i].includes(cabinChunks[i]));
  assert.doesNotMatch(cabinChunks[i], /[av]Pool/);
  // everything is behind the define, so a low-spec device compiles the shader it had
  assert.ok(cabinChunks[i].startsWith('#ifdef CAR_CABIN') && cabinChunks[i].endsWith('#endif'));
}
// two flat varyings and one instanced attribute, no sampler of its own
assert.equal(cabinChunks[0], '#ifdef CAR_CABIN\nattribute vec4 aStreet;flat varying vec3 vStreet;flat varying vec4 vCabQ;\n#endif');
assert.equal((cabinChunks[2].match(/varying/g) || []).length, 2);
for (const s of cabinChunks) assert.doesNotMatch(s, /\b(sampler\w*|discard)\b/);
assert.doesNotMatch(cabinChunks[0] + cabinChunks[1], /texture/);
const src = readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.match(readFileSync(new URL('../public/traffic-ext/sign-wheel.js', import.meta.url), 'utf8'), /if \(!lowSpec\) \{ m\.defines\.CAR_CABIN = 1; if \(\/Bus\/\.test\(name\)\) m\.defines\.CAR_BUS = 1; else if \(far \|\| !name\.endsWith\('coach'\)\) m\.defines\.CAR_SEATS = 1; \}/);
assert.match(src, /wheelMat\(trafficMat, g, im\.name, tag === '-far'\)/, 'far cars share one shader');
assert.match(src, /sw\(\)\.wheelMat\(base, g, name, TM, lowSpec, far\)/, 'the wheel material is told about low-spec devices');
assert.match(src, /const street = !lowSpec && coll\?\.roofAt \? sw\(\)\.street\(coll, \(\) => streamer\?\.committedCount\) : null;/, 'no roof lines on low-spec devices, and null rather than false for the optional call');

// 2. The vertex shader packs the rotation from the car's axes to view space into a quaternion, and the fragment shader turns
//    view directions back with it. The same expressions here, for rotations all around the sphere.
assert.ok(cabinChunks[1].includes('vCabQ=.5*sqrt(max(vec4(0.),1.+vec4(cq[0][0]-cq[1][1]-cq[2][2],cq[1][1]-cq[0][0]-cq[2][2],cq[2][2]-cq[0][0]-cq[1][1],cq[0][0]+cq[1][1]+cq[2][2])));'));
assert.ok(cabinChunks[1].includes('vCabQ.xyz*=vec3(cq[1][2]<cq[2][1]?-1.:1.,cq[2][0]<cq[0][2]?-1.:1.,cq[0][1]<cq[1][0]?-1.:1.);'));
assert.ok(cabinChunks[2].includes('vec3 cabO(vec3 v){vec3 u=-vCabQ.xyz;return v+2.*cross(u,cross(u,v)+vCabQ.w*v);}'));
const pack = m => {
  const cq = (c, r) => m.elements[c * 4 + r], h = v => .5 * Math.sqrt(Math.max(0, 1 + v));
  return [
    h(cq(0, 0) - cq(1, 1) - cq(2, 2)) * (cq(1, 2) < cq(2, 1) ? -1 : 1),
    h(cq(1, 1) - cq(0, 0) - cq(2, 2)) * (cq(2, 0) < cq(0, 2) ? -1 : 1),
    h(cq(2, 2) - cq(0, 0) - cq(1, 1)) * (cq(0, 1) < cq(1, 0) ? -1 : 1),
    h(cq(0, 0) + cq(1, 1) + cq(2, 2)),
  ];
};
const cabO = (q, v) => { const u = new Vector3(-q[0], -q[1], -q[2]); return v.clone().add(u.clone().cross(u.clone().cross(v).add(v.clone().multiplyScalar(q[3]))).multiplyScalar(2)); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 400; i++) {
  const q = new Quaternion(rnd() - .5, rnd() - .5, rnd() - .5, rnd() - .5).normalize(), m = new Matrix4().makeRotationFromQuaternion(q);
  const v = new Vector3(rnd() - .5, rnd() - .5, rnd() - .5), back = cabO(pack(m), v.clone().applyMatrix4(m));
  assert.ok(back.distanceTo(v) < 1e-5, 'view to car axes, rotation ' + i);
}

// 3. Cabin box: the glass vertices of a car (aCoat 2), with the belt line read from the side windows.
const car = new BufferGeometry();
const P = [], K = [];
const add = (x, y, z, k) => { P.push(x, y, z); K.push(k); };
for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { add(sx * .78, .95, -1.4 + i * .4, 2); add(sx * .7, 1.38, -1.3 + i * .36, 2); }
for (let i = 0; i < 5; i++) { add(-.5 + i * .25, .88, 1.05, 2); add(-.45 + i * .22, 1.36, .45, 2); }   // windscreen, reaching lower than the doors
add(.9, .5, 2.2, 1); add(-.9, 1.5, -2.2, 1); add(0, 1.44, 0, 0);
car.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
car.setAttribute('aCoat', new BufferAttribute(new Int8Array(K), 1));
const box = cabinBox(car, 'traffic-sedan');
near(box[0], .78); near(box[1], .95); near(box[2], 1.38); assert.equal(box[3], 1); near(box[4], -1.4); near(box[5], 1.05);
assert.equal(cabinBox(new BufferGeometry(), 'traffic-truck'), null, 'no marked glass, no cabin');
// The shader is built again for night and rain, when the model's corners rest on the card: the second answer reads nothing.
{
  let reads = 0;
  const P = car.attributes.position, K = car.attributes.aCoat, watch = a => new Proxy(a, { get: (t, k) => { if (/^get[XYZ]$/.test(k)) reads++; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
  const twin = { attributes: { position: watch(P), aCoat: watch(K) } };
  const first = cabinBox(twin, 'traffic-sedan'), seen = reads, again = cabinBox(twin, 'traffic-sedan');
  assert.ok(seen > 0 && reads === seen, 'the cabin of a model is measured once');
  assert.deepEqual(again, first); assert.deepEqual(first, box); assert.notEqual(again, first, 'each shader gets its own list');
}
const bus = cabinBox(null, 'traffic-blueBus');
assert.equal(bus[3], 2); assert.ok(bus[1] < 1.66 && bus[2] > 2.42, 'the bus cabin spans the window band of the bus shader');
assert.match(cabinChunks[3], /abs\(p\.y-2\.04\)<\.38/);

// 4. Roof lines: a 30 m block 20 to 60 m east of the road, on flat ground at y 0.
let calls = 0, extra = false;
const coll = { roofAt(x, z, y) { calls++; assert.equal(y, Infinity); return x > 20 && x < 60 || extra && x < -20 && x > -40 ? 30 : -Infinity; } };
let version = 0;
const paint = streetSides(coll, () => version);
const mesh = new InstancedMesh(new BufferGeometry(), undefined, 6), uploads = [];
const put = (i, x, z, yaw, y = 0) => mesh.setMatrixAt(i, new Matrix4().makeRotationY(yaw).setPosition(x, y, z));
const upload = (a, n) => { assert.equal(a, mesh.geometry.attributes.aStreet); uploads.push(n); };
put(0, 0, 0, 0); put(1, 0, 40, Math.PI); put(2, 0, 0, 0, -9999); put(3, 200, 0, 0);
let now = 0; const run = n => paint(mesh, n, upload, now += 16);
run(4);
const A = mesh.geometry.attributes.aStreet, row = i => Array.from(A.array.subarray(i * 4, i * 4 + 4));
assert.ok(A.array instanceof Uint8Array && A.itemSize === 4 && A.normalized && A.isInstancedBufferAttribute, 'four bytes an instance');
// heading +z: the model's left (+x) is east. First hit 23 m out, 29 m above eye height: tan 29/23, stored as a share of 4.
const want = Math.round(29 / 23 / 4 * 255);
assert.deepEqual(row(0), [want, 0, 0, 0]);
assert.deepEqual(row(1), [0, want, 0, 0], 'heading the other way the block is on the right');
assert.deepEqual(row(2), [0, 0, 0, 0], 'a hidden slot mirrors nothing');
assert.deepEqual(row(3), [0, 0, 0, 0], 'open ground mirrors only the sky');
assert.deepEqual(uploads, [4]);
const asked = calls; run(4);
assert.deepEqual(uploads, [4], 'nothing is sent again while the values stand'); assert.equal(calls, asked, 'and no footprint is read twice');
// the value follows the car smoothly: driving past the end of the block it falls step by step, never at once
const far = new InstancedMesh(new BufferGeometry(), undefined, 1), ends = { roofAt: (x, z) => (x > 20 && x < 60 && z < 0 ? 30 : -Infinity) }, pf = streetSides(ends);
let prev = null, top = 0, t2 = 0;
for (let z = -60; z <= 60; z += 1) {
  far.setMatrixAt(0, new Matrix4().setPosition(0, 0, z)); pf(far, 1, () => {}, t2 += 16);
  const v = far.geometry.attributes.aStreet.array[0];
  if (prev !== null) assert.ok(Math.abs(v - prev) <= want / 2, `roof line stepped from ${prev} to ${v} at z ${z}`);
  prev = v; top = Math.max(top, v);
}
assert.equal(top, want); assert.equal(prev, 0);
// a teleport into a busy street costs at most 160 footprint reads a frame; the values fill in over the next frames
const many = new InstancedMesh(new BufferGeometry(), undefined, 40), busy = { n: 0, roofAt(x) { this.n++; return x % 300 > 20 && x % 300 < 60 ? 30 : -Infinity; } }, pm = streetSides(busy);
for (let i = 0; i < 40; i++) many.setMatrixAt(i, new Matrix4().setPosition(i * 300, 0, 0));
pm(many, 40, () => {}, 1000);
assert.ok(busy.n <= 160, 'footprint reads in one frame: ' + busy.n);
const filled = () => Array.from({ length: 40 }, (_, i) => many.geometry.attributes.aStreet.array[i * 4]).filter(v => v === want).length;
assert.ok(filled() < 40);
for (let f = 1; f < 40; f++) pm(many, 40, () => {}, 1000 + f * 16);
assert.equal(filled(), 40);
// a newly streamed chunk can put a block where the ground read empty
extra = true; run(4); assert.deepEqual(row(0), [want, 0, 0, 0], 'same chunks, same answer');
version++; run(4);
assert.ok(row(0)[1] > 0, 'the new block to the west is mirrored once the chunk count changes');
assert.equal(row(0)[0], want);

// 5. Two-wheelers lean into the bend by atan(lateral acceleration / g); the body of a car rides on springs.
const rule = /ag\.br \+= \(-Mmax\(-0\.6, Mmin\(0\.6, Matan2\(w, 9\.81\)\)\) - ag\.br\) \* k;/;
assert.match(src, rule);
const body = src.match(/function springBody\(ag, ax, w, dt\) \{[^]*?\n  \}/)[0];
const springBody = Function('Mmin', 'Mmax', 'Mabs', 'Msin', body + 'return springBody;')(Math.min, Math.max, Math.abs, Math.sin);
for (const len of [4.6, 11]) for (const dt of [1 / 120, 1 / 60, 1 / 8]) {
  const ag = { slot: 3, len, motion: [0, 14, 0], bp: 0, br: 0, bq: 0, bs: 0 }; let dive = 0, back = 0;
  while (ag.motion[1] > 0) { ag.motion[1] = Math.max(0, ag.motion[1] - 3.5 * dt); ag.motion[0] += ag.motion[1] * dt; springBody(ag, -3.5, 0, dt); dive = Math.max(dive, ag.bp); }
  assert.ok(dive > .013 && dive < .06, `braking dips the nose (${dive} rad, ${len} m, ${dt} s)`);
  for (let t = 0; t < 6; t += dt) { springBody(ag, 0, 0, dt); back = Math.min(back, ag.bp); }
  assert.ok(back < -.001, 'it rocks back once stopped'); assert.deepEqual([ag.bp, ag.br, ag.bq, ag.bs], [0, 0, 0, 0], 'and comes to rest, so a waiting car costs nothing');
  ag.motion[1] = 9; for (let t = 0; t < 3; t += dt) springBody(ag, 0, 3, dt); // left bend at .3 g
  assert.ok(ag.br > .015 && ag.br < .05, 'the body leans out of a bend ' + ag.br);
}
// The wheels stay on the road while the body tilts: the same small rotation, undone in the vertex shader from the x and y scale.
assert.match(src, /_tilt\.set\(1 \+ ag\.bp \* 0\.01, 1 \+ ag\.br \* 0\.01, 1\)/);
const wheel = parts => parts.find(p => p.includes('vec2 ti=')), glsl = wheel(JSON.parse(readFileSync(new URL('../public/data/traffic-meta.json', import.meta.url), 'utf8')).veh);
assert.ok(glsl.includes('transformed+=vec3(ti.y*transformed.y,ti.x*transformed.z-ti.y*transformed.x,-ti.x*transformed.y);'));
for (const [bp, br] of [[.045, 0], [0, .05], [-.03, .04]]) for (const [x, y, z] of [[.8, 0, 1.35], [-.8, .33, -1.35], [.8, .66, -1.35]]) {
  const kept = new Vector3(x + br * y, y + bp * z - br * x, z - bp * y).applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(bp, 0, br, 'YXZ')));
  assert.ok(kept.distanceTo(new Vector3(x, y, z)) < .006, 'wheel moves ' + kept.distanceTo(new Vector3(x, y, z)));
}
assert.match(src, /w = nr && w === w \? m\[1\] \* w \/ dt : 0;/, 'w is speed times yaw rate: the lateral acceleration');
const lean = w => -Math.max(-.6, Math.min(.6, Math.atan2(w, 9.81)));
near(lean(7 * .39), -.2715, 1e-3);            // 7 m/s through a 18 m bend: 15.6 degrees
near(lean(30), -.6); near(lean(-30), .6);     // never past 34 degrees
// a left bend has a positive yaw rate; the roll turns about the forward axis, so a negative roll puts the top to the left
const up = new Vector3(0, 1, 0).applyMatrix4(new Matrix4().makeRotationZ(lean(4)));
assert.ok(up.x > 0, 'top of the bike moves to the model left (+x) in a left bend');

// 6. The estimates the patch states are the ones in the shader.
const f = cabinChunks[3];
assert.ok(f.includes('(pane>1.5?.6:No.z>.35?.62:coach?.5:.32)'), 'light let through: bus glass, windscreen, coach side glass, side and rear glass');
assert.ok(f.includes('crewed=pkd*step(slot,2047.5)') && f.includes('taken=crewed*(i==0?step(-.5,vStreet.z)*2.:i==1?step(seed,.3):i==2?step(fract(seed*7.3),.18):step(fract(seed*13.7),.22))'), 'a driver in every moving car, nobody in a parked one or in an ambulance whose crew is out, none once the driver stands in the street');
// People of cars are solids met by a bounded march, seat by seat; only coaches and buses still compile the flat cut-outs.
const seats = s => s.slice(s.indexOf('#ifdef CAR_SEATS'), s.indexOf('#else', s.indexOf('#ifdef CAR_SEATS'))), helpers = seats(cabinChunks[2]), cars = seats(f);
assert.ok(helpers.includes('vec2 carMan(') && !helpers.includes('cabSide(') && cars.includes('carMan(') && !/cabSide|cabFront/.test(cars));
assert.match(cars, /for\(int j=0;j<30;j\+\+\)/, 'at most 30 steps a seat'); assert.match(cars, /if\(t0>=t1\)continue;/, 'and none where the ray misses the box round it');
assert.ok(cars.includes('if(lod>0.)'), 'no march beyond 60 m');
assert.ok(f.includes('step(cabH(vec2(floor(h.z/.86),float(i)+slot)),.42)'), 'bus seats taken');
assert.ok(f.includes('1.-smoothstep(30.,60.,length(vViewPosition))'), 'the cabin fades out between 30 and 60 m');
assert.ok(f.includes('float rough=.105,day=1.-n;') && f.includes('if(pane>1.5&&st.a>0.&&day>.05)'), 'bus glass mirrors the fronts by day; car glass and paint do it in car-coat.mjs');
console.log('vehicle cabin: shader baked, rotation round trip, cabin box, roof lines (value ' + want + '), lean 15.6 degrees at 7 m/s');
