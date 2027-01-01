import assert from 'node:assert/strict';
import { createAudienceWave } from '../public/npc/audience-wave.js';
import { citizenMemory, TTL } from '../public/npc/citizen-memory.js';

const noon = Date.UTC(2026, 10, 2, 3), id = 'performer', place = 'bk:test';
function concert(hz, journal = citizenMemory(), at = noon, artist = id, venue = place) {
  const dt = 1 / hz, host = { x:0, z:0, y:0, yaw:0, npc:{uuid:artist} };
  const fans = Array.from({length:4}, (_, hs0) => ({hs0, npc:{uuid:'fan' + hs0, age:25}}));
  const stage = {host, fans, id:venue, sin:0, cos:1};
  const wave = createAudienceWave(() => journal, () => at);
  const pos = {x:0, y:0, z:6};
  let tick = 0;
  wave.cast(stage);
  function frame({speed = 0, visible = true, onFoot = true, jump = false} = {}) {
    pos.z -= speed * dt;
    wave.step(++tick * dt, dt, pos, {onGround:!jump, vy:jump ? 7 : 0}, onFoot);
    if (visible && host.gm > tick * dt) host.buskSeen = tick * dt;
  }
  function run(s, opts) {
    for (let i = 0; i < Math.round(s * hz); i++) frame(opts);
  }
  function until(line, opts, s = 5) {
    let frames = 0;
    while (!line.test(host.gl) && frames < s * hz) { frame(opts); frames++; }
    assert.match(host.gl, line);
    return frames;
  }
  function encore() {
    pos.x = -2;
    run(.4);
    frame({jump:true});
    run(3);
    pos.x = .8;
    frame({jump:true});
    assert.match(host.gl, /다 같이/);
    run(3.4);
    assert.match(host.gl, /한 걸음/);
  }
  function accept() {
    until(/지금은 얼음/, {speed:1.4}, 1);
    until(/무궁화 꽃이/);
  }
  return {frame,run,until,encore,accept,host,fans,pos,wave,stage,journal};
}

let saved;
for (const hz of [15, 30, 60, 120]) {
  const s = concert(hz);
  s.encore();
  s.accept();
  for (let round = 0; round < 4; round++) {
    s.wave.cast({...s.stage}); // a nearby crowd refresh must not restart the chant
    for (let i = 0; i < 3 * hz && !/피었/.test(s.host.gl); i++)
      s.frame({speed:s.pos.z > 1.8 ? 1.4 : 0});
    assert.match(s.host.gl,/피었/);
    assert.equal(s.host.yaw, Math.PI);
    s.until(/^얼음!/);
    assert.equal(s.host.yaw, 0);
    assert.equal(s.journal.recall(id)?.freeze, undefined);
    s.until(/무궁화 꽃이|졌어요/);
    if (/졌어요/.test(s.host.gl)) break;
  }
  assert.match(s.host.gl,/졌어요/);
  assert.ok(s.fans.every(a => a.wv > 0));
  assert.deepEqual(s.journal.recall(id).freeze, {place,at:noon});
  assert.equal(s.journal.recall('fan0'), undefined);
  saved = JSON.parse(JSON.stringify(s.journal.snapshot()));

  const caught = concert(hz);
  caught.encore();
  caught.accept();
  caught.until(/^얼음!/,{},6);
  caught.run(.5, {speed:1.4});
  assert.match(caught.host.gl, /움직였다/);
  assert.equal(caught.journal.recall(id), undefined);
}

const loaded = citizenMemory(saved);
for (const [who, where, time, match] of [
  [id,place,noon + TTL,true], ['other',place,noon + TTL,false], [id,'bk:elsewhere',noon + TTL,false],
  [id,place,noon - 1,false], [id,place,noon + 7 * TTL,false]
]) {
  const s = concert(30,loaded,time,who,where);
  s.run(.6);
  assert.equal(/재대결/.test(s.host.gl), match);
  s.frame({jump:true});
  assert.match(s.host.gl, /반대편/, 'jump still starts the ordinary wave');
}
for (const bad of [noon, noon - 1, NaN, 1.5]) {
  assert.equal(loaded.apply({type:'freezeWin',id,place,at:bad}), null);
}
assert.deepEqual(loaded.recall(id).freeze,{place,at:noon});
assert.equal(citizenMemory({version:1,people:[{id,news:[],freeze:{place,at:-1}}]}).recall(id).freeze,undefined);

const hidden = concert(30,loaded,noon + TTL);
hidden.run(1,{visible:false});
hidden.run(1,{visible:false,speed:1.4});
assert.match(hidden.host.gl,/재대결/);
// A cancelled round restores the performer's original facing, even when
// someone else takes the same spot or the whole cast leaves the street.
for (const reason of ['recast','leave','body','jump','out of sight','teleport']) {
  const s = concert(30);
  s.encore();
  s.accept();
  s.run(.6);
  assert.equal(s.host.yaw, Math.PI);
  if (reason === 'recast') s.wave.cast({...s.stage, host:{...s.host, npc:{uuid:'replacement'}}});
  if (reason === 'leave') s.wave.cast(null);
  if (reason === 'body') s.wave.reset();
  if (reason === 'jump') s.frame({jump:true});
  if (reason === 'out of sight') s.run(.6,{visible:false});
  if (reason === 'teleport') { s.pos.z = 1; s.frame(); }
  assert.equal(s.host.yaw,0,reason);
  assert.equal(s.journal.recall(id),undefined,reason);
}
const lengths = new Set();
for (let i = 1; i <= 5; i++) {
  const s = concert(30,loaded,noon + i * TTL);
  s.run(.6);
  s.accept();
  lengths.add(s.until(/피었/));
  s.frame({onFoot:false});
  assert.equal(s.host.yaw,0);
  assert.equal(s.host.gm,0);
}
assert.ok(lengths.size > 1);
console.log('[PASS] Street freeze: invitation, turning, stop and catch, KST rhythm, rematches and bystanders');
