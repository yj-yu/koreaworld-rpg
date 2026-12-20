// Shared identity through instanced crowd, near avatar and possession. No browser or network.
import * as THREE from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { citizenAvatar, lookFor, stepGuest } from '../public/npc/citizen-avatar.js';
import { batchOutfit } from '../public/avatar/outfit-batch.js';
import { createNearAvatars } from '../public/npc/npc-avatars.js';
import { meshPanel, crosses } from './helpers/skirt-contact.mjs';
import { fitLook, setNpcTemplates, pickCitizenArchetype, hashString, realHs } from '../public/npc/core.js';
import { ARCH, WIDTH, baseHeight, heightScale, packLin } from '../public/avatar/look.js';
const data = path => JSON.parse(fs.readFileSync(new URL('../public/data/' + path, import.meta.url)));
setNpcTemplates(data('npc/templates.json'));
const citizens = data('npc/seoul-citizens.json').citizens;
const ui = data('world-static.json').avatarUi, meta = data('avatar-meta.json').style;
const faces = new Set();
// The pack is part of the original crowd mesh. A saved local outfit wins.
const packs = { 'kr-youth-m':'#242830', 'kr-child-boy':'#f4c422', 'kr-child-girl':'#f4c422' };
const personal = { acc:{back:['cross','#876451']} };
assert.equal(citizenAvatar({local:true,profile:personal},'kr-youth-m'),personal);
for (const n of citizens) {
  const arch = pickCitizenArchetype(n), seed = hashString(n.uuid), h = realHs(n, seed, 1.68) * 1.68;
  const q = lookFor(n, arch, seed, h), p = q.avatar;
  assert.deepEqual(p, citizenAvatar(n));
  assert.equal(p.acc.back?.[1], packs[arch]);
  assert.deepEqual([p.body, p.head, p.top, p.legs, p.feet], ARCH[arch]);
  assert.equal(q.wf, WIDTH[p.bw + 2]);
  assert.ok(Math.abs(baseHeight(p.body) * heightScale(p) - h) < 1e-6);
  assert.equal(q.c, parseInt(p.colors.top.slice(1), 16));
  assert.deepEqual(q.lk, [(q.bagHand ? -1 : 1) * packLin(p.colors.skin), (p.trim === 'varsity' ? -1 : 1) * packLin(p.colors.hair), (p.acc.glasses ? -1 : 1) * packLin(p.colors.bottom)]);
  for (const k of ['face', 'brow', 'cheek', 'mouth']) assert.ok(ui[k + 's'][p[k]]);
  assert.ok(meta.faceShape[p.fs] && meta.noseShape[p.ns] != null);
  faces.add([p.face, p.brow, p.cheek, p.mouth, p.fs, p.ns].join('.'));
}
assert.ok(faces.size > 100);
// Same three seasons, same real roster. Keeping the actual swatch test
// separate prevents a new accessory, face or hat from inflating variety.
{
  const game=globalThis.__game, byPerson=new Map();
  const trims=new Set();
  for (const temp of [2,18,28]) {
    globalThis.__game={weather:{liveOn:true,feelsC:temp}};
    const shirts=new Map(), suits=new Set(), pairs=new Set();
    for (const n of citizens) {
      const p=citizenAvatar(n), {top,bottom,skin,hair}=p.colors;
      const face=[p.body,p.bw,p.bd,p.heightM,skin,hair,p.face,p.brow,p.mouth,p.acc.glasses];
      shirts.set(top,1+(shirts.get(top)||0));
      pairs.add(top+'/'+bottom);
      if (p.top.includes('-suit-') && top!==bottom) suits.add(top+'/'+bottom);
      if (byPerson.has(n.uuid)) assert.deepEqual(face,byPerson.get(n.uuid),'clothing cannot change identity');
      else byPerson.set(n.uuid,face);
      if (p.trim) trims.add(p.trim);
      assert.deepEqual(citizenAvatar({...n,uuid:'national:test:'+n.uuid,streetId:n.uuid}),p);
    }
    assert.ok(shirts.size >= 25 && Math.max(...shirts.values()) < citizens.length * .13,'one colour dominates '+temp);
    assert.ok(suits.size >= 24 && pairs.size >= 90, 'variety for offices and outside work '+temp);
  }
  for (const t of ['check','pin','argyle','stripe','track','varsity']) assert.ok(trims.has(t), t);
  if (game) globalThis.__game=game; else delete globalThis.__game;
}

assert.equal(heightScale({ body: 'm', ht: -2 }), .92);
assert.equal(heightScale({ body: 'f', ht: 2, heightM: Infinity }), 1.08);

const scene = new THREE.Scene(), mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 2);
const a = citizens.slice(0, 2).map((npc, i) => ({
  npc, ...lookFor(npc,pickCitizenArchetype(npc),hashString(npc.uuid)), x: i + 1, z: 0, yaw: .7, _gy: 3, gaitSpeed: 1.3, arch: pickCitizenArchetype(npc), _idx: i,
}));
const queue = [];
let voice;
let disposed = 0;
globalThis.__game = { avatar: { makeDouble(profile,{carry}) {
  const obj = new THREE.Group();
  obj.scale.set(1.2, 1, 1.2);
  obj.position.y = .03;
  return new Promise(resolve => queue.push(() => resolve({
    profile, obj, step(dt, v, clip, source, line) {
      assert.equal(profile, source.avatar); assert.equal(carry, source.carry); assert.equal(v, source.gaitSpeed);
      voice = line;
    },
    dispose() { disposed++; obj.removeFromParent(); },
  })));
} } };
const slots = new Map(a.map(person => [person.arch, { m: mesh }]));
const near = createNearAvatars({ scene, THREE, low: true, slots });
const tick = (selected, speaker) => {
  for (const item of a) mesh.setMatrixAt(item._idx, new THREE.Matrix4());
  near.step(.05, a, 0, 0, selected, true, speaker);
  for (const item of a) assert.equal(mesh.instanceMatrix.array[16 * item._idx], item._av ? 0 : 1, 'only the current avatar is hidden in the crowd');
  assert.equal(scene.children.filter(c => c.visible).length, near.count);
  assert.ok(near.count <= 1);
};
tick(); tick(); assert.equal(queue.length, 1); assert.equal(near.count, 0);
queue.shift()(); await Promise.resolve(); tick();
assert.equal(a[0]._av, 1);
assert.equal(scene.children[0].position.y, 3.03);
assert.equal(scene.children[0].scale.x, 1.2);
a[0]._bt = '좋은 아침이에요.';
tick(undefined,a[0]); assert.equal(voice,a[0]._bt,'only the citizen with the visible bubble speaks');
tick(undefined,a[1]); assert.equal(voice,'','the previous speaker stays silent');
tick(); assert.equal(voice,'','hidden bubbles do not replay cached words');
a[1].x = .8;
tick(); assert.equal(a[0]._av, 1, 'stable at distance ties');
tick(a[1].npc.uuid); assert.equal(near.count, 0);
queue.shift()(); await Promise.resolve(); tick(a[1].npc.uuid);
assert.equal(a[1]._av, 1);
a[1].sit = true; a[1].st = { seatHeight: .462 }; a[1].wt = 10;
tick(); assert.equal(a[1]._av, 1, 'the same detailed avatar rests on a known bench');
a[1].st = null; tick(); assert.equal(a[0]._av, 1); assert.equal(a[1]._av, 0);
a[0].ph = true; a[0].wt = 6; tick(); assert.equal(a[0]._av, 1, 'phone uses shared avatar');
a[0].ph = false; a[0].avatar = { ...a[0].avatar, face: 8 };
tick(); tick(); assert.equal(queue.length, 1);
near.dispose(); queue.shift()(); await Promise.resolve();
assert.equal(disposed, 3); assert.equal(scene.children.length, 0);
console.log('[PASS] shared avatar profiles', citizens.length, 'citizens,', faces.size, 'face combinations, same-frame swap and disposal');

// Move away before the module arrives. The next citizen should be ready
// to build immediately, without the network-error retry delay.
{
  const built = [], drawn = [];
  let ready;
  const mgr = { makeDouble(profile) {
    built.push(profile);
    return { obj:new THREE.Group(), step(dt,speed,clip,a) { drawn.push(a._idx); }, dispose() {} };
  } };
  globalThis.__game = { ensureAvatar: () => new Promise(resolve => { ready = resolve; }) };
  const fast = createNearAvatars({ scene, THREE, slots:new Map([['person',{m:{setMatrixAt(){}}}]]) });
  const actors = [7,6,5,4,3,2,2,1,19,20].map((x,i) => ({
    x,z:0,_gy:1,yaw:0,arch:'person',_idx:i,npc:citizens[i],avatar:citizenAvatar(citizens[i]),
  }));
  actors[7] = { ...actors[7], npc:actors[4].npc, avatar:actors[4].avatar };
  fast.step(.016,actors,0,0);
  assert.equal(fast.busy,true);
  fast.step(.016,actors,100,0);
  ready(mgr); await Promise.resolve();
  assert.equal(fast.busy,false);
  assert.equal(fast.built,0);
  assert.equal(built.length,0);
  let needed, failLoad;
  globalThis.__game.avatar = { makeDouble(profile, { stillNeeded }) {
    needed = stillNeeded;
    return new Promise((resolve, reject) => { failLoad = reject; });
  } };
  fast.step(.016,actors,0,0);
  fast.hideAll();
  assert.equal(needed(),false);
  failLoad(new Error('previous location')); await Promise.resolve();
  assert.equal(fast.busy,false);
  assert.equal(fast.built,0);
  // A successful assembly can finish during the exit fade as well.
  let finish, release = 0;
  globalThis.__game.avatar = {makeDouble: () => new Promise(resolve => { finish=resolve; })};
  fast.step(.016,actors,0,0);
  fast.hideAll();
  const stale = new THREE.Group();
  finish({obj:stale, dispose() { release++; }}); await Promise.resolve();
  assert.equal(fast.busy,false);
  assert.equal(stale.parent,null);
  assert.equal(release,1);
  assert.equal(fast.built,0);
  globalThis.__game.avatar = mgr;
  const frame = async (selected,low) => {
    drawn.length = 0;
    fast.step(.016,actors,0,0,selected,low);
    await Promise.resolve();
  };
  for (let i = 0; i < 7; i++) await frame();
  assert.deepEqual(drawn,[7,5,6,3,2,1], 'stable ties, one detailed model per UUID');
  await frame(actors[8].npc.uuid);
  await frame(actors[8].npc.uuid);
  assert.deepEqual(drawn,[8,7,5,6,3,2]);
  await frame(null,true);
  assert.deepEqual(drawn,[7]);
  assert.equal(fast.count,1);
  assert.equal(built.length,7);
  fast.hideAll();
  assert.equal(fast.count,0);
  fast.dispose();
}


// A full phone restaurant including staff. Turning around must reuse the
// same skeletons, with no seat-height changes while waiting for clothes.
{
  const room = new THREE.Scene(), world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(80, 1, .1, 60);
  camera.position.y = 1;
  camera.updateMatrixWorld();
  const book = new Map(Object.keys(ARCH).map(k => [k,{h:1.68}]));
  const built = [], seen = new Set();
  let bones = 0;
  globalThis.__game = {avatar:{async makeDouble(profile,{deferFace,batchOutfit:batch}) {
    assert.ok(deferFace);
    assert.equal(batch,batchOutfit);
    built.push(profile);
    const obj = new THREE.Group(), bone = new THREE.Bone();
    obj.add(bone);
    bone.updateMatrixWorld = function(force) {
      bones++;
      THREE.Bone.prototype.updateMatrixWorld.call(this,force);
    };
    return {obj,step(dt,v,cl,a){seen.add(a.npc.uuid);},dispose(){}};
  }}};
  const all = citizens.slice(0,11).map((npc,i) => {
    const q = {npc,guestScene:room,guestLayer:5,mode:i<8?'sit':'stand',duty:i<8?null:'staff',
      seatHeight:i % 2 ? .455 : .47,x:i/10,y:0,z:i===0?13:-5,yaw:0,p:i/11};
    const a = stepGuest(q,book,.04), phase = a.phase;
    if (a.sit) for (let j=0;j<90;j++) {
      q.lean=.08*(1+Math.sin(j*.15));
      assert.equal(stepGuest(q,book,.05).phase,phase);
    }
    return a;
  });
  const pool=createNearAvatars({scene:world,THREE,slots:book,camera,low:true});
  const frame=()=>pool.step(.016,all,0,0);
  for(let i=0;i<=all.length;i++){ frame(); await Promise.resolve(); }
  assert.equal(pool.count,11);
  assert.ok(all.every(a=>a._av));
  const countBones = expected => {
    bones = 0;
    world.updateMatrixWorld(true);
    room.updateMatrixWorld(true);
    assert.equal(bones,expected,'only visible rigs participate in scene traversal');
  };
  assert.equal(seen.size,10);
  countBones(10);
  camera.rotation.y=Math.PI;
  camera.updateMatrixWorld();
  frame();
  assert.equal(seen.size,11);
  countBones(1);
  assert.equal(room.children[0].children[0].matrixWorld.elements[14],13,'first visible frame');
  assert.equal(built.length,11);
  assert.ok(room.children.every(o=>o.layers.isEnabled(5)));
  pool.hideAll();
  countBones(0);
  assert.equal(room.children.length,0);
  assert.ok(all.every(a=>!a._av));
  pool.dispose();
  assert.equal(world.children.length,0);
}

// Enter a shop, attach a phone while a guest, and return through the same cache.
// Use the actual nine body baselines rather than assuming a 1.68 m template.
{
  const rs = new THREE.Scene(), manifest = JSON.parse(fs.readFileSync(new URL('../public/models/citizens/manifest.json', import.meta.url)));
  const slots = new Map(manifest.archetypes.map(r => [r.id,{m:mesh,h:r.heightM}]));
  const guest = npc => ({ id:npc.uuid, npc, kid:npc.age < 13, guestScene:rs, guestLayer:5, x:0,y:3,z:1,yaw:.7, mode:'sit',seatHeight:.47 });
  for (const [arch, slot] of slots) {
    const npc = citizens.find(n => pickCitizenArchetype(n) === arch) ?? fitLook(arch,citizens[0],citizens,7,() => true)[1];
    const q = guest(npc), seed = hashString(npc.uuid), hM = slot.h * realHs(npc,seed,slot.h);
    const a = stepGuest(q,slots,.03), expected = lookFor(npc,arch,seed,hM);
    assert.equal(a.npc,npc);
    assert.equal(a.arch,arch);
    assert.deepEqual([a.hM,a.avatar,a.lk,a.c,a.carry],[hM,expected.avatar,expected.lk,expected.c,expected.carry]);
    const onDuty = stepGuest({ ...guest(npc), duty:'server', col:0x34404a }, slots, .03);
    assert.equal(onDuty.npc, npc);
    assert.deepEqual([onDuty.hM,onDuty.lk,onDuty.wf], [a.hM,[arch === 'kr-senior-m' ? a.lk[0] : -Math.abs(a.lk[0]),...a.lk.slice(1)],a.wf]);
    assert.equal(onDuty.carry, arch === 'kr-senior-m' ? expected.carry : undefined);
    const { back, ...acc } = expected.avatar.acc || {};
    assert.deepEqual(onDuty.avatar,{ ...expected.avatar, acc, colors:{ ...expected.avatar.colors, top:'#34404a' } },'keep face and fit');
    const done = stepGuest(guest(npc), slots, .03);
    assert.deepEqual([done.avatar,done.carry],[expected.avatar,expected.carry],'outfit and bags restored after work');
    assert.equal(a.st.seatHeight,.47);
    assert.equal(a.gaitMode,-2);
    assert.equal(stepGuest(q,slots,.03),a);
    q.mode = 'walk'; q.x += .03;
    assert.equal(stepGuest(q,slots,.03).gaitSpeed,1);
    q.an = 2;
    assert.equal(stepGuest(q,slots,.03).gaitMode,2);
    q.y = -1e4;
    assert.equal(stepGuest(q,slots,.03),undefined);
  }
  const npc = citizens[0], base = citizenAvatar(npc);
  const saved = { ...base, acc:{ ...base.acc, back:['backpack','#715373'] } }, snapshot = JSON.stringify(saved);
  const staff = stepGuest({...guest({...npc,local:true,profile:saved}),duty:'staff',col:0x012345},slots,.03);
  assert.equal(staff.avatar.acc.back, undefined);
  assert.equal(staff.avatar.colors.top,'#012345');
  assert.equal(staff.c,0x012345);
  assert.equal(JSON.stringify(saved),snapshot);
  const q = guest(npc), a = stepGuest(q,slots,.03);
  // Room actors are submitted only after promotion. No outdoor instance belongs to them.
  assert.equal(a._idx,-1);
  const street = {...a, _idx:0, guestScene:null, guestLayer:null}, o = new THREE.Group(), phone = new THREE.Group();
  let builds = 0;
  globalThis.__game = { avatar:{ makeDouble(profile,{carry}) {
    builds++; o.add(new THREE.Group());
    return { obj:o, step(dt,v,clip,source) {
      assert.deepEqual([profile,carry],[source.avatar,source.carry],'cached clothes match the current role');
      if (source.gesture === 'phone') o.add(phone);
    }, dispose() {} };
  } } };
  const close = createNearAvatars({scene, THREE, slots, low:true});
  const frame = who => close.step(.03,[who],0,0);
  frame(street); await Promise.resolve(); frame(street);
  assert.equal(o.parent,scene);
  mesh.setMatrixAt(0,new THREE.Matrix4()); frame(a);
  assert.equal(mesh.instanceMatrix.array[0],1);
  assert.equal(o.parent,rs); assert.equal(a._av,1);
  q.mode='stand'; q.an=-1; frame(stepGuest(q,slots,.03));
  assert.equal(phone.parent,o);
  o.traverse(n => assert.ok(n.layers.isEnabled(5)));
  close.hideAll();
  assert.equal(rs.children.length,0); assert.ok(!o.visible);
  o.traverse(n => assert.ok(!n.layers.isEnabled(5)));
  frame(street);
  assert.equal(o.parent,scene); assert.ok(o.visible); assert.equal(builds,1);
  const work = stepGuest({...guest(npc),duty:'server',col:0x012345}, slots, .03);
  for (const person of [work,street]) {
    for (let i=0; i<4; i++) { frame(person); await Promise.resolve(); }
    assert.equal(person._av,1);
    assert.equal(o.parent,person.guestScene || scene);
  }
  close.dispose();
}

// Use the actual avatar manager and all nine sets of GLBs. Only DOM, file loading and GPU rendering are stubbed.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';
const element = () => ({ style: {}, classList: { toggle() {}, remove() {} }, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element };
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async p => new Response(read(p));
let loads = 0, beforePart;
class FileLoader extends GLTFLoader {
  async loadAsync(p) {
    if (beforePart) await beforePart(p);
    loads++;
    const b = read(p);
    return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '');
  }
}
globalThis.__koopLib = { THREE, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(ui);
const skins = { casual: new THREE.Group() }, mgr = AV.createAvatarManager({ st: {}, skins });
assert.ok(await mgr.ensureReady());
const defaultProfile = mgr.profile;
// A selected citizen can arrive while the saved wardrobe is still cold. Do
// not flash another body first, even if the previous parts are in flight.
{
  const chosen = citizenAvatar(citizens[0], defaultProfile.body === 'm' ? 'kr-office-f' : 'kr-office-m');
  const remove = globalThis.removeEventListener;
  globalThis.removeEventListener = () => {};
  for (const late of [false, true]) {
    const host = new THREE.Group(), paths = [], requested = Promise.withResolvers(), resume = Promise.withResolvers();
    const model = AV.createAvatarManager({ st: {}, skins: { casual: host } });
    let attached = 0;
    host.addEventListener('childadded', () => attached++);
    beforePart = p => { paths.push(p); requested.resolve(); return resume.promise; };
    const warm = model.ensureReady();
    const stale = model.apply(defaultProfile, false);
    if (late) await requested.promise;
    const latest = model.apply(chosen, false);
    resume.resolve();
    assert.deepEqual(await Promise.all([warm, stale, latest]), [true, false, true]);
    assert.equal(attached, 1, 'attached an unselected body during startup');
    if (!late) assert.ok(!paths.some(p => p.endsWith('anims-' + defaultProfile.body + '.glb')));
    const downloaded = paths.length;
    const copy = await model.makeDouble(chosen);
    assert.deepEqual(model.profile, copy.profile);
    assert.equal(paths.length, downloaded, 'the street model must reuse the same parts');
    copy.dispose(); model.dispose();
    beforePart = null;
  }
  if (remove) globalThis.removeEventListener = remove;
  else delete globalThis.removeEventListener;
}
// A new body needs fresh GLBs. Lose the slot during that load, then
// return to the same citizen and reuse every downloaded part.
{
  const other = citizenAvatar(citizens[0],defaultProfile.body === 'm' ? 'kr-office-f' : 'kr-office-m');
  const before = loads;
  const cancelled = await mgr.makeDouble(other, { stillNeeded:() => loads === before });
  assert.ok(loads > before);
  assert.equal(cancelled,null);
  const cached = loads;
  const back = await mgr.makeDouble(other);
  assert.equal(loads,cached);
  back.dispose();
}
const boneScale = root => root.getObjectByName('Head').scale.toArray();
assert.deepEqual(boneScale(skins.casual.children.at(-1)), [1, 1, 1]);
for (const hs of [-2, 0, 2]) {
  const custom = { ...defaultProfile, hs };
  assert.ok(await mgr.apply(custom, false));
  const twin = await mgr.makeDouble(custom);
  assert.deepEqual(boneScale(twin.obj), Array(3).fill(1 + .07 * hs));
  assert.deepEqual(boneScale(twin.obj), boneScale(skins.casual.children.at(-1)));
  twin.dispose();
}
for (const face of [1, 2, 8, 9, 10, 11, 14, 15]) for (let brow = 0; brow < ui.brows.length; brow++) {
  assert.ok(await mgr.apply({ ...defaultProfile, face, brow }, false));
  const gap = mgr.critiqueFace();
  if (gap != null) assert.ok(gap >= .015, 'eye and brow clearance ' + [face, brow, gap]);
}
console.log('[PASS] shared head proportions, manual adjustments and eye clearance');
// A jacket already covers the arms. Only a short-sleeved top needs a painted winter sleeve.
for (const [top, painted] of [['f-suit-top', false], ['f-casual-top', true]]) {
  const pad = { value: .04, k: 'f' };
  const p = citizenAvatar({ uuid: 'winter-cuff', age: 30, sex: '여자' }, 'kr-office-f');
  let skin;
  function* inspect(...args) {
    skin = args[1].pc.find(x => x.sl === 'top' && x.src[0].name === 'Skin').m;
    yield* batchOutfit(...args);
  }
  const d = await mgr.makeDouble({ ...p, top, trim: 'puffer' }, { sleeve: true, pad, batchOutfit: inspect });
  assert.equal(Array.isArray(skin.material), painted, top);
  if (painted) {
    const [hand, sleeve] = skin.material;
    assert.ok(!hand.userData.padU && sleeve.userData.cloth);
    const sh = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '' };
    sleeve.onBeforeCompile(sh);
    assert.equal(sh.uniforms.uPad, pad);
    assert.deepEqual(sh.uniforms.uArm.value, skin.skeleton.bones.flatMap((b,i) => /^(UpperArm|LowerArm)/.test(b.name) ? [i] : []));
    assert.match(sh.vertexShader, /dot\(skinWeight, arm\)/);
  } else assert.ok(!skin.material.userData.padU);
  d.dispose();
}

for (const [arch, [sex]] of Object.entries(ARCH)) {
  const n = { uuid: 'test-' + arch, age: arch.includes('child') ? 9 : 50, sex: sex === 'f' ? '여자' : '남자' };
  const p = citizenAvatar(n, arch), d = await mgr.makeDouble(p);
  const worn = root => root.getObjectByName('Chest').children.filter(o => o.name === 'avatar-acc');
  const bags = worn(d.obj);
  if (arch === 'kr-worker') {
    assert.equal(d.profile.trim,'work');
    const byName = {};
    d.obj.traverse(m => { if (m.isSkinnedMesh) byName[m.material.name] = m; });
    for (const [material,colour] of Object.entries({Worker_Vest:'#e06d1d',Worker_Yellow:'#d8e63a',LightBrown:p.colors.top,
      Brown:p.colors.bottom,Brown2:'#222730',Grey:'#2c2826',Black:'#1b1918'}))
      assert.equal('#'+byName[material].material.color.getHexString(),colour,material);
    // Cast down in head space. Hair may hang below the cuff but cannot
    // poke through the crown when the camera approaches the worker.
    const cap = d.obj.getObjectByName('Head').children.find(o => o.name === 'avatar-acc');
    assert.equal(d.profile.acc.hat[0],'cap');
    d.obj.updateMatrixWorld(true);
    const {position,color} = cap.geometry.attributes, cloth = new THREE.Color(p.acc.hat[1]);
    const faces = [], tint = new THREE.Color();
    let edge = Infinity;
    for (let i = 0; i < position.count; i += 3) {
      if (tint.fromBufferAttribute(color,i).getHex() !== cloth.getHex()) continue;
      const face = [0,1,2].map(j => new THREE.Vector3().fromBufferAttribute(position,i+j));
      for (const v of face) edge = Math.min(edge,v.y);
      faces.push(face);
    }
    const hair = byName.Hair, toCap = cap.matrixWorld.clone().invert().multiply(hair.matrixWorld);
    const ray = new THREE.Ray(new THREE.Vector3(),new THREE.Vector3(0,-1,0)), hit = new THREE.Vector3(), v = hit.clone();
    let checked = 0;
    for (let i=0; i<hair.geometry.attributes.position.count; i++) {
      hair.getVertexPosition(i,v).applyMatrix4(toCap);
      if (v.y <= edge+.001) continue;
      checked++; ray.origin.set(v.x,1,v.z);
      assert.ok(faces.some(([a,b,c]) => ray.intersectTriangle(a,b,c,false,hit) && hit.y >= v.y),'hair crosses cap at '+v.toArray());
    }
    assert.ok(checked>500);
  } else if (arch === 'kr-senior-m') {
    assert.equal(p.top,'m-worker-top');
    assert.notEqual(d.profile.trim,'work');
    assert.equal(d.profile.acc.hat,undefined);
  }
  assert.equal(bags.length, +!!packs[arch], arch + ' keeps the pack in the near rig');
  if (bags.length) {
    const {position,color} = bags[0].geometry.attributes;
    assert.equal('#'+new THREE.Color().fromBufferAttribute(color,0).getHexString(),packs[arch]);
    assert.ok(position.count <= 48*3);
  }
  d.obj.position.x = 17; d.obj.position.z = 13;
  d.step(.02, 1.4, undefined, { yaw: 0, hdY: .1, gaitSpeed: 1.4, gaitMode: 1, pq: .3 });
  d.obj.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(d.obj, true);
  assert.ok(Math.abs(bb.min.y) < .04 && Math.abs(bb.max.y - p.heightM) < .04, arch + ' height in first stride');
  assert.ok(Math.abs(d.obj.scale.x / d.obj.scale.y - WIDTH[p.bw + 2]) < 1e-6);
  assert.deepEqual([d.obj.position.x, d.obj.position.z], [17, 13]);
  assert.ok(await mgr.apply(p, false));
  assert.deepEqual(mgr.profile, d.profile, arch + ' identical normalized profile when possessed');
  assert.equal(worn(skins.casual.children.at(-1)).length, bags.length, arch + ' pack survives possession');
  assert.deepEqual(skins.casual.children.at(-1).scale.toArray(), d.obj.scale.toArray());
  const h = 37.25, seat = { sit: true, st: { seatHeight: .462 }, _gy: h, x: 17, z: 13, gaitMode: -2, yaw: .35 };
  const hip = () => d.obj.getObjectByName('UpperLegL').getWorldPosition(new THREE.Vector3()).y - h;
  d.obj.rotation.y = seat.yaw;
  d.step(1/60, 0, undefined, seat);
  const initial = hip();
  assert.ok(initial > .50 && initial < .60, arch + ' mid-rest arrival already seated');
  seat.chat = 1;
  seat.hdY = .85;
  for (let i = 0; i < 36; i++) d.step(1/60, 0, undefined, seat);
  const up = new THREE.Vector3(0,1,0), point = new THREE.Vector3(), anchor = new THREE.Vector3(seat.x,h,seat.z);
  d.obj.getObjectByName('Head').getWorldDirection(point).applyAxisAngle(up,-seat.yaw);
  assert.ok(point.x > .6 && point.y > -.04 && d.obj.rotation.y === seat.yaw, arch + ' looks up at a speaker without turning the seat');
  assert.ok(Math.abs(hip() - initial) < .01, arch + ' seat height does not drift');
  d.obj.updateMatrixWorld(true);
  let y = Infinity;
  d.obj.traverseVisible(m => {
    if (!m.isSkinnedMesh) return;
    for (let i = 0; i < m.geometry.attributes.position.count; i++) {
      m.getVertexPosition(i, point).applyMatrix4(m.matrixWorld).sub(anchor).applyAxisAngle(up,-seat.yaw);
      if (Math.abs(point.x) < .16 && Math.abs(point.z) < .16) y = Math.min(y, point.y);
    }
  });
  assert.ok(Math.abs(y - seat.st.seatHeight) < .03, arch + ' clear seat edge, supported hips ' + y);
  seat.sit = false;
  seat.chat = 0;
  seat.gaitMode = 1;
  for (let i = 0; i < 32; i++) d.step(1/60, 1.25, undefined, seat);
  assert.ok(hip() > .43 * p.heightM, arch + ' stands after leaving the bench');
  assert.deepEqual([d.obj.position.x, d.obj.position.z], [17, 13]);
  d.dispose();
}
console.log('[PASS] all nine GLB bodies, height, proportions, world position and possession');

// The same joint names can have different quantized bind spaces. Check
// the final animated vertices in world coordinates, including the wrists.
for (const [arch, [sex]] of Object.entries(ARCH)) {
  const p = citizenAvatar({uuid:'coat-'+arch,age:arch.includes('child')?8:49,sex:sex==='f'?'여자':'남자'},arch);
  let pieces;
  function* compare(...args) {
    const before = args[1].pc.filter(x => x.m.visible);
    yield* batchOutfit(...args);
    pieces = before.filter(x => !x.m.visible);
  }
  const d = await mgr.makeDouble(p,{batchOutfit:compare});
  const b = d.obj.getObjectByName('npc-outfit');
  assert.ok(b && pieces.length>1,arch+' has one outfit draw');
  assert.ok(pieces.every(x=>x.sl!=='head' && !/^skin/i.test(x.m.material.name)));
  const q = new THREE.Vector3(), v = q.clone();
  for (const mode of [2,-2]) {
    d.obj.position.set(1234,5,-2345);
    d.obj.rotation.y=.43;
    const a={sit:mode<0,st:mode<0?{seatHeight:.47}:null,gaitSpeed:mode>0?3:0,gaitMode:mode,yaw:.43};
    for(let i=0;i<15;i++) d.step(1/30,a.gaitSpeed,undefined,a);
    d.obj.updateMatrixWorld(true);
    let k=0, worst=0;
    for(const {m} of pieces) for(let i=0;i<m.geometry.attributes.position.count;i++) {
      m.getVertexPosition(i,q).applyMatrix4(m.matrixWorld);
      b.getVertexPosition(k++,v).applyMatrix4(b.matrixWorld);
      worst=Math.max(worst,q.distanceTo(v));
    }
    assert.equal(k,b.geometry.attributes.position.count);
    assert.ok(worst<1e-5,arch+' moving cloth '+worst);
  }
  let freed=0;
  b.geometry.addEventListener('dispose',()=>freed++);
  const twin=await mgr.makeDouble({...p,colors:{...p.colors,bottom:'#693827'}},{batchOutfit});
  const other=twin.obj.getObjectByName('npc-outfit');
  assert.equal(other.geometry,b.geometry);
  assert.notEqual(other.material,b.material);
  d.dispose();
  assert.equal(freed,0);
  assert.ok(!AV.avatarNightMats().has(b.material));
  twin.dispose();
  assert.equal(freed,1);
  assert.ok(!AV.avatarNightMats().has(other.material));
}
console.log('[PASS] skinned outfits share geometry, retain joint positions and release their dyes');

// The day/night registry must not retain every visitor ever seen. Wear
// the same jacket twice, let the first guest leave, then release the last.
{
  const p = citizenAvatar({uuid:'indoor-dye',age:34,sex:'남자'},'kr-office-m');
  (await mgr.makeDouble(p)).dispose();
  const warm = AV.avatarNightMats().size;
  for (const color of ['#89401d','#acbbcc','#f1ea72']) {
    const profile={...p,colors:{...p.colors,top:color}};
    const first = await mgr.makeDouble(profile,{batchOutfit});
    const next = await mgr.makeDouble(profile,{batchOutfit});
    const material = actor => {
      let m;
      actor.obj.traverse(o=>{if(o.material?.color?.getHexString()===color.slice(1)) m=o.material;});
      return m;
    };
    const dye=material(first);
    assert.ok(dye);
    assert.equal(material(next),dye);
    first.dispose();
    assert.ok(AV.avatarNightMats().has(dye));
    next.dispose();
    assert.ok(!AV.avatarNightMats().has(dye));
    assert.equal(AV.avatarNightMats().size,warm);
  }
}
console.log('[PASS] the last guest releases a shared dye, with no growth across new palettes');

// Real GLB heads with only the offscreen render pass stubbed. A nearby diner
// behind the camera must not own the only detailed face on a phone.
{
  const old=globalThis.__game, targets=new Set(), room=new THREE.Scene(), world=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(42,1,.1,70), actors=[];
  const slots=new Map(Object.keys(ARCH).map(k=>[k,{h:1.68}]));
  const guests=[[0,3],[0,-4],[5,0],[-6,0]].map(([x,z],i)=>{
    const a=stepGuest({npc:citizens[i],guestScene:room,guestLayer:5,mode:'sit',seatHeight:.47,x,y:0,z},slots,.04);
    a.avatar={preset:'casual',face:16,brow:2,mouth:1};
    return a;
  });
  let builds=0, paints=0, released=0, rt, pending;
  globalThis.__game={avatar:{makeDouble(p,opt) {
    builds++;
    return pending=mgr.makeDouble(p,opt).then(d=>{
      let eye; d.obj.traverse(m=>{if(m.userData.blink) eye=m;});
      actors[guests.findIndex(a=>a.avatar===p)]={d,eye};
      return d;
    });
  }},renderer:{
    capabilities:{isWebGL2:true}, shadowMap:{},getClearColor:c=>c,getClearAlpha:()=>1,setClearColor(){},clear(){},
    getRenderTarget:()=>rt,setRenderTarget:t=>{rt=t;},
    render(scene) {
      const g=scene.children[0].geometry;
      const {eye}=actors.find(a=>a?.eye?.geometry===g);
      assert.deepEqual(g.attributes.position.array,eye.userData.blink.base,'bake with open eyes');
      if(!targets.has(rt))rt.addEventListener('dispose',()=>released++);
      targets.add(rt); paints++;
    }
  }};
  const pool=createNearAvatars({scene:world,camera,THREE,slots,low:true});
  const turn=i=>{
    camera.position.y=1;camera.lookAt(guests[i].x,1,guests[i].z);camera.updateMatrixWorld();
    pool.step(0,guests,0,0);
  };
  for(let i=0;i<=guests.length;i++){turn(1);await pending;}
  assert.equal(builds,4);
  assert.ok(actors[1].d.obj.visible && !actors[1].eye.visible && !actors[0].d.obj.visible);
  for(let i=0;i<8;i++) turn(i%2);
  assert.equal(paints,2,'two faces survive repeated turns');
  turn(2);
  const {d,eye}=actors[3];
  for(let i=0;i<80&&eye.userData.blink.k===1;i++)d.step(.05);
  assert.ok(eye.userData.blink.k<.2);
  turn(3);
  assert.ok(!eye.visible);
  turn(0);turn(1);turn(2);
  assert.ok(eye.visible,'the original face mesh takes over');
  assert.notDeepEqual(eye.geometry.attributes.position.array,eye.userData.blink.base,'preserve a blink');
  assert.equal(targets.size,3);assert.equal(builds,4);
  pool.hideAll();assert.equal(released,3);assert.equal(room.children.length,0);
  pool.dispose();assert.equal(released,3);
  globalThis.__game=old;
}

// One close diner, real seating geometry and real finger chains. Exercise the
// arm not occupied by a bag or walking cane, with the room far from the origin.
{
  const manifest=JSON.parse(read('models/citizens/manifest.json'));
  const slots=new Map(manifest.archetypes.map(v=>[v.id,{h:v.heightM}]));
  const V=(...p)=>new THREE.Vector3(...p);
  const street=new THREE.Scene(), kit=await places({getJ:async p=>JSON.parse(read(p)),scene:street,THREE,toX:x=>x,toZ:z=>z,ok:()=>true,ar:{}});
  kit.props([],true,0);
  const umbrellas=street.children[0], sample=new THREE.Mesh(umbrellas.geometry,umbrellas.material);
  const cloth=meshPanel(sample,j=>j<64);
  for (const [arch] of slots) {
    const npc=citizens.find(n=>pickCitizenArchetype(n)===arch) ?? fitLook(arch,citizens[0],citizens,7,()=>true)[1];
    const q={npc,x:1123.25,y:32.48,z:-3364.51,yaw:Math.PI,tableYaw:Math.PI,mode:'sit',seatHeight:.47};
    const a=stepGuest(q,slots,.03), hand=a.carry?0:1, side=hand?-1:1;
    let rig, grip, tip;
    function* inspect(...args) { rig=args[1]; yield* batchOutfit(...args); }
    const d=await mgr.makeDouble(a.avatar,{carry:a.carry,batchOutfit:inspect}), foot=d.obj.position.y;
    // Glance across the table without pivoting both shoes around the seat.
    let feet;
    for (let frame=0;frame<=24;frame++) {
      q.hdY=.28*Math.sin(frame*Math.PI/12);
      stepGuest(q,slots,1/30);
      d.obj.position.set(q.x,q.y+foot,q.z); d.obj.rotation.y=q.yaw;
      d.step(1/30,0,undefined,a); d.obj.updateMatrixWorld(true);
      if (frame<6) continue;
      const ankles=[10,11].map(k=>rig.pb[k].getWorldPosition(V()));
      feet ||= ankles;
      assert.ok(ankles.every((f,i)=>f.distanceTo(feet[i])<.012),arch+' sliding at the table');
      const head=rig.pb[9].getWorldDirection(V()).applyAxisAngle(V(0,1,0),-q.tableYaw);
      assert.ok(Math.abs(Math.atan2(head.x,head.z)-q.hdY)<.05,arch+' lost eye line at table');
    }
    q.hdY=0;
    const wrist=rig.pb[12+hand], elbow=rig.pb[2+hand], sp=rig.sp;
    const lip=sp.l.clone().lerp(sp.r,.5).addScaledVector(sp.u,-.76*sp.d)
      .addScaledVector(sp.f,((sp.dp?.get('0.00,-0.76')||0)+.032)*sp.d);
    const s=q.spoon={x:q.x+side*.04,y:q.y+(hand ? .821 : .808),z:q.z-.401,rest:V(side,-.05,.22).normalize(),
      place(point,axis) { grip=point.clone(); tip=point.clone().addScaledVector(axis,.146); }};
    // Include sleeves and fingertips. A safe wrist centre can still put
    // the fingers through the near edge when the hand leaves the lap.
    const arm=[], point=V();
    d.obj.traverseVisible(m=>{
      if (!m.isSkinnedMesh) return;
      const {skinIndex}=m.geometry.attributes;
      const limb=m.skeleton.bones.map(b=>{
        for (let p=b;p;p=p.parent) if (p===rig.pb[hand]) return true;
        return false;
      });
      const ix=[];
      for (let i=0;i<skinIndex.count;i++) if (limb[skinIndex.getX(i)]) ix.push(i);
      if (ix.length) arm.push({m,ix});
    });
    assert.ok(arm.length,arch);
    let prev;
    for (let i=0;i<=54;i++) {
      s.weight=Math.min(1,i/26);
      s.pick=Math.max(0,Math.min(1,(i-26)/8));
      s.lift=Math.max(0,(i-34)/20);
      q.lean=.16*s.lift**3;
      stepGuest(q,slots,1/30);
      d.obj.position.set(q.x,q.y+foot,q.z); d.obj.rotation.y=q.yaw;
      grip=null; d.step(1/30,0,undefined,a);
      const e=elbow.getWorldPosition(V()), w=wrist.getWorldPosition(V());
      if(prev) assert.ok(e.distanceTo(prev)<.10,arch+' elbow continuity');
      prev=e;
      d.obj.updateMatrixWorld(true);
      for (const {m,ix} of arm) for (const j of ix) {
        m.getVertexPosition(j,point).applyMatrix4(m.matrixWorld);
        const f=q.z-point.z,h=point.y-q.y;
        if (f>.25 && h>.71 && h<.75 || f>.27 && h>.69 && h<.72)
          assert.fail(arch+' table intersection at frame '+i+', height '+h+', forward '+f);
      }
      if (rig.item) {
        const contact=rig.item.getWorldPosition(V());
        assert.ok(contact.distanceTo(rig.pb[13].localToWorld(V(0,.123,-.029)))<.001);
        assert.ok(Math.abs(contact.x-q.x)<.31,arch+' item extends into next seat');
        assert.ok(q.z-contact.z<.15,arch+' item crosses tabletop');
      }
      if(i<26) { assert.equal(grip,null); continue; }
      assert.ok(grip && grip.distanceTo(wrist.localToWorld(V(0,.123,-.029)))<.002,arch+' palm contact');
      assert.ok(w.y>q.y+.78,arch+' wrist over table');
      if(!s.lift) assert.ok(tip.distanceTo(V(s.x,s.y,s.z))<.01,arch+' dish contact');
      if(s.lift===1) assert.ok(tip.distanceTo(rig.pb[9].localToWorld(lip.clone()))<.015,arch+' lip contact');
    }
    q.mode='walk'; stepGuest(q,slots,.03); grip=null; d.step(.03,1,undefined,a);
    assert.ok(!grip && !rig.mealArm.held);
    // Cafe chairs and stools use the same rig, but unlike a park bench
    // there is no spare seat under a hanging bag.
    if (rig.item) for (const h of [.445,.75]) for (const turn of [-.28,.28]) {
      q.mode='sit'; q.seatHeight=h; q.tableYaw=Math.PI/2; q.yaw=q.tableYaw+turn;
      q.spoon=null; q.lean=.07;
      d.obj.visible=false;
      for (let i=0;i<14;i++) {
        stepGuest(q,slots,1/30);
        d.obj.position.set(q.x,q.y+foot,q.z); d.obj.rotation.y=q.yaw;
        d.step(1/30,0,undefined,a); d.obj.visible=true;
      }
      d.obj.updateMatrixWorld(true);
      const item=rig.item, grip=item.getWorldPosition(V());
      assert.ok(grip.distanceTo(rig.pb[13].localToWorld(V(0,.123,-.029)))<.001);
      if (item.cane) {
        const bottom=item.localToWorld(V(0,-item.drop,0));
        assert.ok(bottom.y>=q.y && bottom.y<q.y+.026, 'stool must not lift cane off floor');
        assert.ok(Math.abs(bottom.z-q.z-.29)<.028, 'cane follows the chair through a turn');
      } else {
        const shoulder=rig.pb[1].getWorldPosition(V()), elbow=rig.pb[3].getWorldPosition(V());
        const box=new THREE.Box3().setFromObject(item,true);
        assert.ok(shoulder.y-elbow.y>.45*shoulder.distanceTo(elbow),arch+' shoulder raised');
        assert.ok(box.min.y>q.y && box.max.y<q.y+h+.13,arch+' handle height');
        assert.ok(box.min.z>q.z+.215 && box.max.z<q.z+.35,arch+' bag through cafe chair');
      }
      if (turn > 0) {
        // The seat record disappears on the first frame of getting up.
        q.mode='stand';
        const prev=grip.clone(), prevElbow=rig.pb[3].getWorldPosition(V());
        for (let i=0;i<14;i++) {
          stepGuest(q,slots,1/30);
          d.step(1/30,0,undefined,a); d.obj.updateMatrixWorld(true);
          const p=item.getWorldPosition(V()), e=rig.pb[3].getWorldPosition(V());
          assert.ok(p.distanceTo(prev)<.11 && e.distanceTo(prevElbow)<.12, arch+' arm jumped on leaving the table');
          prev.copy(p); prevElbow.copy(e);
        }
        // The chair and guest can agree on the same heading across -π/+π.
        if (h===.445) {
          q.tableYaw=Math.PI;
          const rot=new THREE.Quaternion(), head=rot.clone(), now=rot.clone();
          for (let j=0;j<32;j++) {
            q.mode=j<18?'sit':'stand';
            const yaw=Math.PI+.125*Math.cos(j*.183);
            q.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
            stepGuest(q,slots,1/30);
            d.obj.rotation.y=q.yaw; d.step(1/30,0,undefined,a); d.obj.updateMatrixWorld(true);
            if (j) {
              assert.ok(rot.angleTo(item.getWorldQuaternion(now).normalize())<.26, arch+' prop spins across π');
              assert.ok(head.angleTo(rig.pb[9].getWorldQuaternion(now).normalize())<.30, arch+' head spins across π');
            }
            item.getWorldQuaternion(rot).normalize(); rig.pb[9].getWorldQuaternion(head).normalize();
          }
        }
      } else {
        // The same pooled model, hidden indoors, returns on a street.
        const street={...a, sit:false, st:null, lean:0, wt:0, fadeMode:null, gaitMode:0};
        d.obj.visible=false;
        d.obj.position.set(q.x,q.y+foot,q.z);
        d.step(1/30,0,undefined,street); d.obj.visible=true; d.obj.updateMatrixWorld(true);
        assert.ok(rig.pb[4].getWorldPosition(V()).y-q.y>.43*a.hM, arch+' street inherited a chair');
      }
    }
    // A diner turns in a fixed chair. Rotate the knees in alternating
    // steps, then hand the rising pose to a newly visible close-up.
    q.spoon=null; q.mode='stand'; q.lean=0; q.seatHeight=.47;
    for (const sign of [-1,1]) {
      const r=q.transfer={chair:0,height:.47,stand:0,sitting:true,standing:true,arc:0,
        duration:20/30,sweep:sign*Math.PI/2};
      let last, total=0;
      for (let j=-14;j<=20;j++) {
        const t=Math.max(j/20,0);
        r.elapsed=t*r.duration;
        r.turn=t*t*(3-2*t);
        q.tableYaw=q.yaw=Math.PI + r.sweep*r.turn;
        q.x=1123.25-sign*.036*r.turn;
        stepGuest(q,slots,1/30);
        assert.equal(a.gaitMode,-2);
        d.obj.position.set(q.x,q.y+foot,q.z); d.obj.rotation.y=q.yaw;
        d.step(1/30,0,undefined,a); d.obj.updateMatrixWorld(true);
        if (j<0) continue;
        const feet=[10,11].map(k=>rig.pb[k].getWorldPosition(V()));
        assert.ok(feet.every(f=>f.y>q.y) && feet[0].distanceTo(feet[1])>.1,arch+' feet crossed or below floor');
        if (last) total+=Math.min(...feet.map((f,i)=>f.distanceTo(last[i])));
        last=feet;
      }
      assert.ok(total<.44,arch+' both ankles swept with the chair '+total);
      r.sitting=false; r.stand=.5;
      stepGuest(q,slots,1/30);
      d.obj.visible=false;
      d.step(1/30,0,undefined,a); d.obj.visible=true;
      assert.equal(rig.citizenMotion.mo.sitW,.5,arch+' late close-up forgot the chair');
      q.transfer=null; stepGuest(q,slots,1/30);
      assert.ok(!a.meetTurn && !a.transfer);
    }
    // The same double can return to a night-market counter. Check the
    // folds actually drawn, including their edges, against the dressed head.
    const head=[], fingers=[];
    d.obj.traverseVisible(m=>{
      if (!m.isMesh) return;
      if (m.geometry.userData.bty!=null || m.parent===rig.pb[9] && (m.name==='avatar-acc'||m.name==='avatar-face'))
        head.push(meshPanel(m));
      if (!m.isSkinnedMesh) return;
      const digit=m.skeleton.bones.map(b=>/^(Thumb|Index|Middle|Ring|Pinky)/.test(b.name)&&b.name.endsWith(hand?'R':'L'));
      if (digit.some(Boolean)) {
        const mesh=meshPanel(m,j=>digit[m.geometry.attributes.skinIndex.getX(j)]);
        if (mesh.faces.length) fingers.push(mesh);
      }
    });
    assert.ok(head.length && fingers.length && !rig.skewer);
    q.yaw=-.867; q.hdY=0;
    let count=Infinity, bites=0, first, bare=false;
    for (let frame=0;frame<=70;frame++) {
      q.hdY=.25*Math.cos(frame*.27);
      stepGuest(q,slots,.2);
      a.snack=frame===70 ? 0 : frame*.2;
      d.obj.position.set(q.x,q.y+foot,q.z); d.obj.rotation.y=q.yaw;
      if (frame===26) d.obj.visible=false;
      d.step(.2,0,undefined,a); d.obj.visible=true; d.obj.updateMatrixWorld(true);
      const k=rig.skewer;
      if (frame===26) assert.ok(k?.visible,arch+' food lost on close-up');
      if (!k?.visible) continue;
      assert.equal(k.parent,wrist);
      const g=k.geometry, n=g.drawRange.count;
      assert.ok(n<=count && n<=g.attributes.position.count && n>0,arch+' serving grew');
      const elbow=rig.pb[2+hand].getWorldPosition(V()), palm=wrist.getWorldPosition(V());
      const fore=palm.clone().sub(elbow), knuckles=wrist.localToWorld(V(0,.1,0)).sub(palm);
      assert.ok(fore.angleTo(knuckles)<.8,arch+' bent wrist');
      assert.ok(fore.angleTo(rig.pb[hand].getWorldPosition(V()).sub(elbow))>.53,arch+' folded elbow');
      if (n===k.bare && k.done===1) {
        assert.equal(bites,3);
        assert.ok(palm.y<rig.pb[hand].getWorldPosition(V()).y-.18,arch+' bare stick left up');
        bare=true;
      }
      if (k.lift!==1 || n===count) continue;
      count=n; bites++; first??=a.snack;
      const surface=meshPanel(k,j=>j<n);
      surface.update();
      const lips=rig.pb[9].localToWorld(lip.clone());
      let gap=Infinity;
      for (const [u,v] of surface.edges) gap=Math.min(gap,u.distanceTo(lips));
      assert.ok(gap<.006,arch+' missed bite '+bites+' by '+gap);
      for (const mesh of head) {
        mesh.update();
        assert.ok(!crosses(surface,mesh)&&!crosses(mesh,surface),arch+' through face');
      }
      // A stick sharing the spoon's wider grip can cut through fingers.
      const axis=[[k.localToWorld(V(0,-.077,0)),k.localToWorld(V(0,.048,0))]];
      for (const mesh of fingers) {
        mesh.update();
        assert.ok(!crosses({edges:axis},mesh),arch+' through fingers');
      }
    }
    assert.equal(bites,3,arch);
    assert.ok(bare,arch+' uneaten last bite');
    assert.ok(!rig.skewer.visible && !rig.mealArm.held);
    {
      // A shower starts at the first bite. The left hand takes the umbrella.
      // The eating arm may be the same hand if a bag occupies the other one.
      a.snack=first; d.obj.visible=false;
      d.step(1/30,0,undefined,a); d.obj.visible=true;
      const reach=Math.max(.67,Math.min(1,a.hM*a.wf/1.73));
      const target=V(.21*Math.max(.78,reach),a.hM-.38,.34*reach+Math.max(0,a.hM-1.68)*.3)
        .applyAxisAngle(V(0,1,0),q.yaw).add(V(q.x,q.y,q.z));
      const palm=wrist.getWorldPosition(V());
      a.snack=0; a.soloCanopy={weight:1,solo:true,x:target.x,y:target.y+.77,z:target.z};
      for(let j=0;j<16;j++) {
        d.step(1/30,0,undefined,a);
        assert.ok(!rig.skewer.visible);
        assert.ok(target.distanceTo(rig.pb[12].localToWorld(V(0,.123,-.029)))<.001,arch+' umbrella slipped');
        if (!rig.item) assert.ok(palm.distanceTo(wrist.getWorldPosition(V()))<.085,arch+' dropped arm');
        wrist.getWorldPosition(palm);
      }
      // Dry weather returns with the same visible actor. The umbrella can
      // disappear at once, but the wrist should settle over several frames.
      const arm=rig.pb[12], last=arm.getWorldPosition(V()), high=last.y;
      a.soloCanopy=null;
      for(let j=0;j<16;j++) {
        d.step(1/30,0,undefined,a);
        assert.ok(last.distanceTo(arm.getWorldPosition(V()))<(j ? .09 : .025),arch+' umbrella release snapped');
        arm.getWorldPosition(last);
      }
      assert.ok(last.y<high-.14,arch+' still holding vanished umbrella');
    }
    // The instanced pole turns about a running citizen's palm before it
    // points down. Check the bent tips of the fingers, not just the wrist.
    const walker={...a,x:q.x,y:q.y,z:q.z,_gy:q.y,yaw:q.yaw,_cid:'0',gesture:'none'};
    const palm=rig.pb[12], skin=[];
    d.obj.traverseVisible(m=>{
      if (!m.isSkinnedMesh) return;
      const digits=m.skeleton.bones.map(b=>/^(Thumb|Index|Middle|Ring|Pinky).*L$/.test(b.name));
      if(digits.some(Boolean)) skin.push(meshPanel(m,j=>digits[m.geometry.attributes.skinIndex.getX(j)]));
    });
    assert.ok(skin.length);
    // Raising the entire folded pose to fit the baked arms would bend
    // the detailed hand back beyond a right angle. Test both directions.
    const grasp=()=>{
      const elbow=rig.pb[2].getWorldPosition(V());
      const center=palm.getWorldPosition(V());
      const fingers=palm.localToWorld(V(0,.12,0)).sub(center);
      assert.ok(fingers.dot(center.sub(elbow))>0,arch+' folded wrist bent back');
    };
    let down=false;
    for(let j=-6;j<=38;j++) {
      stepGait(walker,.18,.05,true);
      kit.props([walker],j<=0,j*.05);
      d.step(.05,3.6,undefined,walker); d.obj.updateMatrixWorld(true);
      if(!umbrellas.count) continue;
      umbrellas.getMatrixAt(0,sample.matrixWorld);
      umbrellas.getMorphAt(0,sample);
      const world=y=>V(0,y,0).applyMatrix4(sample.matrixWorld);
      assert.ok(world(-.77).distanceTo(palm.localToWorld(V(0,.123,-.029)))<.001,arch+' wet grip lost');
      grasp();
      if (j%5) continue;
      cloth.update();
      for (const mesh of head) {
        mesh.update();
        assert.ok(!crosses(cloth,mesh)&&!crosses(mesh,cloth),arch+' canopy through face');
      }
      for(const mesh of skin) {
        mesh.update();
        assert.ok(!crosses({edges:[[world(-.69),world(-.845)]]},mesh),arch+' fingers through pole');
      }
      down ||= world(0).y < world(-.77).y-.38;
    }
    assert.ok(down && !umbrellas.count,arch+' umbrella must fold before removal');
    // While a double is already in view, lead the folded prop with its
    // empty hand. No one-frame snap to a full-height shaft on first rain.
    walker._av=1;
    let priorGrip, folded=false;
    for(let j=-18;j<=47;j++) {
      stepGait(walker,0,.05,false);
      walker.snack=j<0 ? 2.44+j*.05 : 0;
      kit.props([walker],j>=0,3+j*.05);
      d.step(.05,0,undefined,walker); d.obj.updateMatrixWorld(true);
      const p=palm.getWorldPosition(V());
      if(j>=0) assert.ok(p.distanceTo(priorGrip)<.1,arch+' sudden reach on first rain');
      priorGrip=p;
      if(j===0) {
        assert.ok(walker.liftGrip && !umbrellas.count);
        if (walker.carry) assert.ok(walker.liftGrip.blocked,'finish lowering the skewer before drawing the umbrella');
      }
      if(!umbrellas.count) continue;
      umbrellas.getMatrixAt(0,sample.matrixWorld);
      const hand=V(0,-.77,0).applyMatrix4(sample.matrixWorld);
      assert.ok(hand.distanceTo(palm.localToWorld(V(0,.123,-.029)))<.001,arch+' missed opening handle');
      grasp();
      folded ||= sample.matrixWorld.elements[5]<-.45;
    }
    assert.ok(folded && sample.matrixWorld.elements[5]>.99,arch+' umbrella failed to open');
    let released=0;
    rig.skewer.geometry.addEventListener('dispose',()=>released++);
    d.dispose();
    assert.equal(released,1);
  }
  kit.dispose();
}
console.log('[PASS] diners pick up utensils, reach the bowl and lips, then release the hand');

// Generate the same school companions seen on the pavement. Sample the
// skin, not just the wrist joint, as the hands pass round the knees.
for (const [i, seatHeight] of [.4389, .51975].entries()) {
  const parent = citizens[i], seed = hashString(parent.uuid);
  const [arch, npc] = fitLook('kr-child-girl', parent, citizens, seed, () => true);
  const hs = realHs(npc, hashString(npc.uuid), 1.18);
  const a = { arch, npc, hs0:seed, hs, p:.35, x:0, z:0, _gy:0, yaw:0, gesture:'none',
    ...lookFor(npc, arch, seed, hs * 1.18) };
  const d = await mgr.makeDouble(a.avatar), root = d.obj, skin = root.getObjectByName('Cube037');
  const joints = skin.skeleton.bones.map(b => /^(LowerArm|Wrist|Index|Middle|Ring|Pinky|Thumb)/.test(b.name));
  const hand = meshPanel(skin, k => joints[skin.geometry.attributes.skinIndex.getX(k)]);
  // The school bag depends on the hour and weekday (citizen-avatar packOff), so check it only when worn.
  const panels = ['Cube016_1','Cube016','avatar-acc'].map(n => root.getObjectByName(n)).filter(Boolean).map(m => meshPanel(m));
  const shirt = root.getObjectByName('Cube037_1'), parts = shirt.skeleton.bones.map(b => b.name);
  panels.push(meshPanel(shirt, k => !parts[shirt.geometry.attributes.skinIndex.getX(k)].includes('Arm')));
  assert.ok(hand.faces.length && panels.every(p => p.faces.length));
  a.st = { seatHeight, trail:[0,0,0,.58] };
  const dy = root.position.y;
  for (let f=0; f<74; f++) {
    const speed = f<14 ? 1.26 : 0;
    a.st.rest = f>=22;
    a.sit = a.st.rest && f<50;
    stepGait(a,speed/30,1/30,speed>0,a.sit ? -2 : 0);
    root.position.y = dy;
    d.step(1/30,speed,undefined,a);
    a._av = 1;
    root.updateMatrixWorld(true);
    hand.update();
    for (const target of panels) {
      target.update();
      assert.ok(!crosses(hand,target) && !crosses(target,hand), 'hand through uniform, knee or pack '+[i,f]);
    }
  }
  // The ordinary solo umbrella uses this grip position relative to the
  // pavement. A non-uniform scale used to pull the hand off the shaft.
  a.st = null;
  a.soloCanopy = { x:.21, y:a.avatar.heightM+.39, z:.34, solo:true, weight:1 };
  const grip = new THREE.Vector3(.21, a.soloCanopy.y-.77, .34);
  for (let f=0; f<12; f++) {
    stepGait(a,1.1/30,1/30,true);
    d.step(1/30,1.1,undefined,a);
    const palm = root.getObjectByName('WristL').localToWorld(new THREE.Vector3(0,.123,-.029));
    assert.ok(palm.distanceTo(grip)<.001, 'uniform shoulder changed umbrella grip');
  }
  d.dispose();
}

// Original crowd props are part of the GLB, not the person's inventory.
// Verify actual hand and prop positions after the near rig takes over.
import { create as places } from '../public/npc/npc-places.js';
import { rainWalk } from '../public/npc/walking.js';
import { stepGait } from '../public/npc/gait.js';
const rain = await places({getJ:async p=>JSON.parse(read(p)),scene,THREE,toX:x=>x,toZ:z=>z,wx:()=> 'rain',ok:()=>true,ar:{}});
rain.props([],true);
const canopy = scene.children[0], mat = new THREE.Matrix4(), dt = 1/30;
for (const [arch,color] of Object.entries({
  'kr-office-m':0x2a201b,'kr-office-f':0x5a3c2e,'kr-youth-f':0xebe3d2,'kr-senior-f':0x6d4862,'kr-senior-m':0x593822,
})) {
  // A person who carries the bag (some go empty handed or carry a backpack).
  const npc = citizens.find(n=>pickCitizenArchetype(n)===arch && lookFor(n,arch,hashString(n.uuid),1.68).carry);
  const seed = hashString(npc.uuid), hM = 1.68*realHs(npc,seed,1.68);
  const pos = new THREE.Vector3(113,14,-270);
  const a = {arch,npc,hM,...pos,_gy:pos.y,yaw:1.7,_walk:{},p:.35,gesture:'none',...lookFor(npc,arch,seed,hM)};
  assert.ok(a.carry && !a.avatar.carry && !lookFor({...npc,local:true,profile:a.avatar},arch,seed,hM).carry,arch+' needs an ambient hand prop only');
  const d = await mgr.makeDouble(a.avatar,{carry:a.carry}), root = d.obj;
  const item = root.getObjectByName('citizen-carry'), dy = root.position.y;
  assert.ok(item && !item.castShadow && item.geometry.attributes.position.count<=180*3);
  assert.equal(new THREE.Color().fromBufferAttribute(item.geometry.attributes.color,0).getHex(),color);
  root.rotation.y = a.yaw;
  root.visible = false;
  const bone = name => root.getObjectByName(name);
  const palm = side => bone('Wrist'+side).localToWorld(new THREE.Vector3(0,.123,-.029));
  const tick = (speed, wet, time) => {
    stepGait(a,speed*dt,dt,speed>0,a.sit?-2:a.gesture==='phone'?-1:0);
    root.position.copy(pos); root.position.y += dy;
    rain.props([a],wet,time);
    d.step(dt,speed,undefined,a); root.visible = true; a._av = 1;
    root.updateMatrixWorld(true);
    assert.ok(item.getWorldPosition(new THREE.Vector3()).distanceTo(palm('R'))<.001,arch+' lost the handle');
    const tip = item.worldToLocal(bone('Middle3R').getWorldPosition(new THREE.Vector3()));
    assert.ok(Math.hypot(tip.x,tip.y)<.036,arch+' grip open');
    if (wet) {
      assert.equal(canopy.count,1);
      canopy.getMatrixAt(0,mat);
      const grip = new THREE.Vector3(0,-.77,0).applyMatrix4(mat);
      assert.ok(grip.distanceTo(palm('L'))<.025,arch+' free hand missed the shaft');
    }
  };
  for (const side of [-1,1]) {
    const pair = rainWalk(()=>true), step = new THREE.Vector3(0,0,1.4*dt).applyQuaternion(root.quaternion);
    const peer = new THREE.Vector3(side*1.05,0,-.71).applyQuaternion(root.quaternion).add(pos);
    let offered = false;
    for (let j=0; j<80; j++) {
      a._walk.x = a.x; a._walk.z = a.z;
      const walking = j<36;
      if (walking) { pos.add(step); peer.add(step); a.x=pos.x; a.z=pos.z; }
      if (j) pair.step(a,peer,walking*step.x,walking*step.z,j*dt,dt);
      pair.place(peer);
      tick(walking?1.4:0,true,j*dt);
      if (a.passGrip?.t===1) {
        offered = true;
        const rim = new THREE.Vector3(0,-.21,0).applyMatrix4(mat);
        for (const p of [pos,peer]) assert.ok(Math.hypot(rim.x-p.x,rim.z-p.z)<.831);
      }
    }
    assert.ok(offered && !a.passGrip);
  }
  if (arch === 'kr-senior-m') {
    item.geometry.computeBoundingBox();
    const end = item.geometry.boundingBox.min.y;
    const forward = new THREE.Vector3(0,0,1).applyQuaternion(root.quaternion);
    // The cache can last longer than an idle. On the first visible frame
    // the cane must already be in the moving crowd's recovery phase.
    root.visible = false;
    d.step(dt,1.1,undefined,{...a,_av:0,p:.75,gaitMode:1,fadeMode:null});
    const lifted = item.localToWorld(new THREE.Vector3(0,end,0));
    assert.ok(lifted.y - pos.y > .055, 'moving handoff reset the cane to idle');
    root.visible = true;
    for (const speed of [1.1,3.2]) {
      let support, held = 0, swung = false;
      for (let j=0; j<96; j++) {
        pos.addScaledVector(forward,speed*dt);
        a.x=pos.x; a.z=pos.z;
        tick(speed,false,3+j*dt);
        const tip = item.localToWorld(new THREE.Vector3(0,end,0));
        const h = tip.y - pos.y;
        assert.ok(h>0 && h<.12, 'cane tip clear of the ground');
        if (j<30) continue;
        if (h>.009) {
          support = null;
          if (h>.05) swung = true;
        } else if (support) {
          assert.ok(tip.distanceTo(support)<.01, 'planted cane slides');
          held++;
        } else support = tip;
      }
      assert.ok(held>4 && swung, 'plant, support and recover the cane each stride');
    }
  }
  a.sit = true;
  a.st = {seatHeight:.462};
  for (let j=0; j<21; j++) tick(0,true,3+j*dt);
  const floor = new THREE.Box3().setFromObject(item,true).min.y - pos.y;
  const gap = floor - (arch==='kr-senior-m'?0:a.st.seatHeight);
  assert.ok(gap>=0 && gap<.025,arch+' prop above the seat or through the ground');
  a.sit=false; a.st=null;
  for (let j=0; j<21; j++) tick(0,false,4+j*dt);
  a.gesture='phone';
  const thumb = () => bone('handheld-phone').worldToLocal(bone('Thumb3L').getWorldPosition(new THREE.Vector3()));
  for (let j=0; j<42; j++) tick(0,false,5+j*dt);
  const begin = thumb();
  for (let j=42; j<53; j++) tick(0,false,5+j*dt);
  const end = thumb();
  assert.ok(end.x<.037 && end.y>begin.y+.014 && end.z<-.0045, 'scroll one-handed');
  // A late commuter accelerates on the open pavement after the crossing.
  // Keep hold of the handle, bend the elbow and let the hand pass the shoulder.
  if (item && !item.cane && npc.age<60) {
    const forward=new THREE.Vector3(0,0,1).applyQuaternion(root.quaternion);
    const joint=name=>bone(name+'R').getWorldPosition(new THREE.Vector3());
    a.gesture='none';
    let ahead=false,behind=false;
    for (let j=0;j<48;j++) {
      const v=j<9 ? 1.36 : j<40 ? 3 : 1.36;
      pos.addScaledVector(forward,v*dt); a.x=pos.x; a.z=pos.z;
      tick(v,false,7+j*dt);
      if (j<16 || j>=40) continue;
      const s=joint('UpperArm'), e=joint('LowerArm'), w=joint('Wrist');
      const z=forward.dot(w.clone().sub(s));
      ahead ||= z>0; behind ||= z<0;
      const fore=w.clone().sub(e), fingers=bone('WristR').localToWorld(new THREE.Vector3(0,.12,0)).sub(w);
      assert.ok(fore.angleTo(s.sub(e))<2.62,arch+' extended elbow');
      assert.ok(fore.angleTo(fingers)<.42,arch+' folded wrist');
    }
    assert.ok(ahead && behind,arch+' briefcase stopped following the stride');
  }
  let freed = false;
  item.geometry.addEventListener('dispose',()=>{ freed=true; });
  d.dispose();
  assert.ok(freed);
}
rain.dispose();
console.log('[PASS] five carried props, shared umbrella, seated grip, one-handed scroll and disposal');
