import assert from 'node:assert/strict';
import { createAudienceWave } from '../public/npc/audience-wave.js';

function scene(hz = 60, count = 8, yaw = 0) {
  const wave = createAudienceWave(), host = { x: 14, z: 34, y: 6 };
  const fans = Array.from({ length: count }, (_, hs0) => ({ hs0, npc: { age: 21 }, y: 6 }));
  const stage = { id: 'bk:1', host, fans, sin: Math.sin(yaw), cos: Math.cos(yaw) };
  wave.cast(stage);
  let frame = 0;
  function step(x, vy = 0, front = 6, enabled = true, dy = 0) {
    const pos = { x: host.x + x * stage.cos + front * stage.sin,
      y: host.y + dy, z: host.z - x * stage.sin + front * stage.cos };
    wave.step(++frame / hz, 1 / hz, pos, { onGround: vy === 0, vy }, enabled);
  }
  function stand(x, seconds = .4) {
    for (let i = 0; i < seconds * hz; i++) step(x);
  }
  function jump(x) {
    const starts = new Map();
    for (let i = 0; i < 3 * hz; i++) {
      step(x, i < .7 * hz ? 7 - i * 20 / hz : 0);
      if (i === Math.floor(hz / 2)) wave.cast({ ...stage, fans: fans.slice() });
      for (const a of fans) {
        assert.equal(a.y, 6);
        assert.ok(a.buskLift >= 0 && a.buskLift < .22);
        if (a.buskLift && !starts.has(a.hs0)) starts.set(a.hs0, i);
      }
    }
    assert.ok(fans.every(a => !a.buskLift));
    return starts;
  }
  return { wave, stage, fans, host, step, stand, jump };
}

for (const hz of [15, 30, 60, 120]) for (const side of [-2, 2]) {
  const { host, fans, stand, jump } = scene(hz, hz === 15 ? 4 : 8, Math.PI / 3);
  stand(side);
  assert.match(host.gl, /파도/);
  const order = fans.map(a => a.hs0);
  if (side > 0) order.reverse();
  assert.deepEqual([...jump(side).keys()], order);
  assert.match(host.gl, /반대편/);
  assert.deepEqual([...jump(side).keys()], order, 'same side cannot call an encore');
  stand(-side);
  const together = jump(-side);
  assert.equal(together.size, fans.length);
  assert.equal(new Set(together.values()).size, 1);
  assert.match(host.gl, /다 같이/);
}

for (const [from, to, together] of [[-2, .8, true], [0, 2, true], [-.2, .2, false], [3, .5, false]]) {
  const { stand, jump } = scene(30);
  stand(from);
  jump(from);
  stand(to);
  assert.equal(new Set(jump(to).values()).size === 1, together);
}

{
  const { stand, jump, fans } = scene();
  fans[2].npc.age = 65;
  fans[3].kdT = 1;
  stand(-2);
  assert.deepEqual([...jump(-2).keys()], [0, 1, 4, 5, 6, 7]);
  assert.ok(fans[2].wv > 0 && !fans[3].wv);
  stand(2, 18);
  assert.deepEqual([...jump(2).keys()], [7, 6, 5, 4, 1, 0], 'late return starts a fresh wave');
}

{
  const { wave, host, fans, step, stand } = scene();
  step(-2, 7); // arrive airborne
  stand(-2);
  step(-2, -2); // walk off a ledge
  stand(-2);
  step(-2, 7, -1);
  stand(-2);
  step(-2, 7, 6, false);
  step(-2, 7);
  stand(-2);
  step(-2, 7, 6, true, 4);
  stand(-2);
  step(-2, 7, 13);
  assert.ok(!host.gm && fans.every(a => !a.wv));
  stand(-2);
  step(-2, 7);
  stand(-2, .3);
  assert.ok(fans[0].buskLift > 0);
  wave.cast(null);
  assert.ok(!wave.active && !host.gm && fans.every(a => !a.buskLift));
}
console.log('[PASS] Hongdae audience: both wave directions, encore timing, crowd refresh, mobility and exits');
