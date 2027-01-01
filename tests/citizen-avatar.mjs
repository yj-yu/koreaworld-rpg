// Shared identity of a citizen in the street, as a guest and while possessed. No browser or network.
import * as THREE from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { citizenAvatar, lookFor, stepGuest, NOBODY } from '../public/npc/citizen-avatar.js';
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

const scene = new THREE.Scene();
console.log('[PASS] shared avatar profiles', citizens.length, 'citizens,', faces.size, 'face combinations');

// The same citizen as a guest and as staff in a shop.
// Use the actual nine body baselines rather than assuming a 1.68 m template.
{
  const rs = new THREE.Scene(), manifest = JSON.parse(fs.readFileSync(new URL('../public/models/citizens/manifest.json', import.meta.url)));
  const slots = new Map(manifest.archetypes.map(r => [r.id,{h:r.heightM}]));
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
  const a = stepGuest(guest(npc),slots,.03);
  assert.deepEqual([a._av,a._held,a.guestScene,a.guestLayer],[0,NOBODY,rs,5],'nobody is drawn until a body is there');
}
console.log('[PASS] citizens keep one look: palettes, crowd, guests and possession');
