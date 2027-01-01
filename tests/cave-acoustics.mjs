import assert from 'node:assert/strict';
import { planRoute } from '../public/caves/route.js';
import { chamber, footing, waterAt, waterSources } from '../public/caves/acoustics.js';
import { impulse, waterBuffer } from '../public/caves/samples.js';
import { createCaveSound } from '../public/caves/sound.js';

function audio() {
  const live = new Set(), connected = new Set();
  let gains = 0, pans = 0;
  let writes = 0, bytes = 0, starts = 0;
  const param = () => ({ setTargetAtTime(v) { assert(Number.isFinite(v)); writes++; } });
  const node = () => ({
    connect(next) { connected.add(this); return next; },
    disconnect() { connected.delete(this); },
  });
  return {
    state: 'running', currentTime: 0, live, connected, destination: {},
    get gains() { return gains; }, get pans() { return pans; },
    get writes() { return writes; }, get bytes() { return bytes; }, get starts() { return starts; },
    createBuffer(ch, n, rate) {
      assert.equal(ch, 1);
      assert.equal(rate, 12000);
      const a = new Float32Array(n);
      bytes += a.byteLength;
      return { getChannelData: () => a };
    },
    createBufferSource: () => ({
      ...node(), playbackRate: param(),
      start() { live.add(this); starts++; },
      stop() { live.delete(this); },
    }),
    createGain() { gains++; return { ...node(), gain: param() }; },
    createStereoPanner() { pans++; return { ...node(), pan: param() }; },
    createBiquadFilter: () => ({ ...node(), frequency: param() }),
  };
}

function finish(job) {
  let r;
  do r = job.next(); while (!r.done);
  return r.value;
}

function samples() {
  const c = audio(), loop = finish(waterBuffer(c)).getChannelData(0);
  assert.deepEqual(loop, finish(waterBuffer(audio())).getChannelData(0));
  assert(Math.abs(loop[0] - loop.at(-1)) < .35);
  for (const kind of ['drop', 'gravel', 'deck', 'stair']) {
    let length = 0;
    for (const room of [0, 1, 2]) {
      const a = finish(impulse(c, kind, room)).getChannelData(0);
      assert(a.length > length);
      length = a.length;
      assert(a.every(v => Math.abs(v) < 1));
      assert(a.some(v => Math.abs(v) > .1));
      assert.equal(Math.abs(a[0]), 0);
      assert(Math.abs(a.at(-1)) < .001);
    }
  }
  assert(c.bytes < 256 * 1024);
}

export function checkAcoustics(caves) {
  samples();
  const surfaces = new Set(), halls = new Set();
  for (const cave of caves) {
    const R = planRoute(cave), falls = waterSources(R);
    for (let s = 0; s < R.L; s += 2) {
      surfaces.add(footing(R, s));
      halls.add(chamber(R, s));
      const yaw = R.yaw(s), a = waterAt(R, falls, s, yaw, {}), b = waterAt(R, falls, s, yaw + Math.PI, {});
      assert(a.level >= 0 && a.level <= .29 && a.cutoff > 0);
      assert(Math.abs(a.pan) <= .81 && Math.abs(a.pan + b.pan) < 1e-9);
    }
    // Crossing a river bank or passing between two falls must not swap
    // speakers in a single step. Test both sides of the actual joins.
    for (const boundary of R.starts.slice(1)) {
      const a = waterAt(R, falls, boundary - .001, 0, {});
      const b = waterAt(R, falls, boundary + .001, 0, {});
      assert(Math.abs(a.level - b.level) < .001);
      if (Math.min(a.level, b.level) > .01) assert(Math.abs(a.pan - b.pan) < .01);
    }
    for (const f of falls) {
      assert(waterAt(R, falls, f.at, 0, {}).level > .1);
    }
  }
  // In a straight dry passage equally strong falls to either side must
  // balance, independent of which was listed first.
  const straight = {
    parts: [{ len: 60, k: 'passage' }], starts: [0], P: new Uint8Array(61),
    x: () => 0, z: s => s,
  };
  const left = { x: -3, z: 25, at: 25, height: 5 };
  const right = { x: 3, z: 35, at: 35, height: 5 };
  const mid = waterAt(straight, [left, right], 30, 0, {});
  assert.equal(mid.pan, 0);
  assert.deepEqual(mid, waterAt(straight, [right, left], 30, 0, {}));
  assert.equal(mid.level, waterAt(straight, [left], 30, 0, {}).level);
  assert(waterAt(straight, [left, right], 25, 0, {}).pan < 0);
  assert(waterAt(straight, [left, right], 35, 0, {}).pan > 0);
  assert.deepEqual(surfaces, new Set(['deck', 'gravel', 'stair']));
  assert.deepEqual(halls, new Set([0, 1, 2]));

  const R = planRoute(caves.find(c => c.id === 'daegeum')), s = waterSources(R)[0].at;
  const saved = [globalThis.__koopAC, globalThis.__koopSfx, globalThis.document];
  const doc = new EventTarget(), c = audio();
  globalThis.document = doc;
  globalThis.__koopAC = c;
  globalThis.__koopSfx = { on: false };
  const pending = new Set();
  const request = globalThis.requestIdleCallback, cancel = globalThis.cancelIdleCallback;
  globalThis.requestIdleCallback = fn => { pending.add(fn); return fn; };
  globalThis.cancelIdleCallback = fn => pending.delete(fn);
  const sound = createCaveSound(R);
  function warm(player = sound) {
    player.step(.001, s);
    assert.equal(pending.size, 1);
    for (let i = 0; pending.size && i < 150; i++) {
      const [task] = pending;
      pending.delete(task);
      task();
    }
    assert.equal(pending.size, 0);
    player.step(.001, s);
  }
  try {
    sound.step(.1, s);
    assert.equal(c.bytes, 0);
    globalThis.__koopSfx.on = true;
    warm();
    assert.equal(c.live.size, 1);
    const writes = c.writes;
    for (let i = 0; i < 4; i++) sound.step(.1, s);
    assert.equal(c.writes, writes);
    assert.equal(c.starts, 1);
    sound.step(.1, s, 0, .32);
    sound.step(.1, s, 0, .32);
    assert.equal(c.starts, 1);
    sound.step(.1, s, 0, .32);
    assert.equal(c.starts, 2);
    // Let the first footfall finish naturally. Only its source is single-use.
    const finishSteps = () => {
      for (const source of c.live) if (!source.loop) {
        source.stop();
        source.onended();
      }
    };
    const waterNodes = c.connected.size - 3;
    finishSteps();
    assert.equal(c.connected.size, waterNodes + 2);
    // The next running stride reuses the now silent pair.
    for (let i = 0; i < 3; i++) sound.step(.08, s, 0, .32);
    assert.equal(c.starts, 3);
    assert.equal(c.gains, 2);
    assert.equal(c.pans, 2);
    finishSteps();
    c.currentTime += 1.2;
    sound.step(.1, s);
    // The first drop starts after the idle pair has been disconnected.
    assert.equal(c.gains, 3);
    assert.equal(c.pans, 3);
    assert.equal(c.connected.size, waterNodes + 3);
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    assert.equal(c.connected.size, 0);
    assert.equal(c.live.size, 0);
    doc.hidden = false;
    warm();
    const next = globalThis.__koopAC = audio();
    warm();
    assert.equal(c.live.size, 0);
    assert.equal(next.live.size, 1);
    for (let i = 0; i < 100; i++) sound.step(.1, s, 0, .36);
    assert(next.live.size <= 6);
    globalThis.__koopSfx.on = false;
    sound.step(.01, s);
    assert.equal(next.connected.size, 0);
    globalThis.__koopSfx.on = true;
    sound.step(.1, s);
    sound.stop();
    assert.equal(pending.size, 0);
    sound.step(.1, s);
    assert.equal(next.live.size, 0);
    assert.equal(next.connected.size, 0);

    const phone = globalThis.__koopAC = audio();
    const low = createCaveSound(R, true);
    try {
      warm(low);
      assert.equal(phone.starts, 1);
      for (let i = 0; i < 3; i++) low.step(.1, s, 0, .32);
      assert.equal(phone.starts, 2);
      assert.equal(phone.gains, 2);
      assert.equal(phone.pans, 1); // directional water, centred footsteps
    } finally {
      low.stop();
    }
    assert.equal(phone.connected.size, 0);
    assert.equal(pending.size, 0);
  } finally {
    sound.stop();
    globalThis.requestIdleCallback = request;
    globalThis.cancelIdleCallback = cancel;
    [globalThis.__koopAC, globalThis.__koopSfx, globalThis.document] = saved;
  }
}
