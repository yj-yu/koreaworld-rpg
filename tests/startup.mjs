import assert from 'node:assert/strict';
import { faceArrival, hideStandIn, afterStartPaint, startWhenReady, firstFrames, gpuLead } from '../src/startup.js';

for (const background of [false, true]) {
  let frame, started = 0;
  const timers = new Map();
  afterStartPaint(() => started++, f => { frame = f; }, (f, ms) => timers.set(ms, f));
  assert.equal(started, 0);
  if (background) timers.get(250)();
  frame();
  assert.equal(started, Number(background), 'paint does not block on city construction');
  timers.get(0)();
  timers.get(250)();
  assert.equal(started, 1);
}

let opens = 0;
const open = () => { opens++; };
await startWhenReady(open, async ready => {
  assert.equal(opens, 0);
  ready();
  assert.equal(opens, 1, 'descent can render before its animation resolves');
  ready();
});
assert.equal(opens, 1);
await startWhenReady(open, async () => {});
assert.equal(opens, 2, 'unavailable citizen can still enter');
await assert.rejects(startWhenReady(open, async () => { throw new Error('network'); }), /network/);
assert.equal(opens, 3);
let finish;
const late = startWhenReady(open, () => new Promise(done => { finish = done; }), null, 1);
await new Promise(resolve => setTimeout(resolve, 15));
assert.equal(opens, 4);
finish();
await late;
assert.equal(opens, 4, 'late response cannot start a second game loop');

// The landmark link faces the requested site on a slow first frame too.
// Finishing late must not turn the camera back after a player looked around.
{
  const pick = { lat: 37.5231811, lon: 127.0999102 };
  const req = bearing => new URLSearchParams({ ...pick, bearing });
  const st = { pos: { x: -34, z: 76 }, camYaw: 2, yaw: 1, camPitch: .5 };
  const point = () => [-34, 76];
  let done;
  const starting = startWhenReady(() => faceArrival(st, pick, req('163'), point),
    () => new Promise(resolve => { done = resolve; }), null, 1);
  await new Promise(resolve => setTimeout(resolve, 15));
  assert.equal(st.camYaw, -163 * Math.PI / 180);
  assert.equal(st.yaw, st.camYaw + Math.PI);
  assert.equal(st.camPitch, Math.PI / 180);
  st.camYaw = .25;
  done();
  await starting;
  assert.equal(st.camYaw, .25);
  for (const value of ['', '3.1', '-1', 'NaN', '360', ' 35', '3e2', '0x5']) {
    faceArrival(st, pick, req(value), point);
    assert.equal(st.camYaw, .25);
  }
  faceArrival(st, { ...pick, lon: 127 }, req('1'), point);
  faceArrival(st, pick, req('1'), () => [-30, 76]);
  faceArrival(st, null, req('1'), point);
  assert.equal(st.camYaw, .25, 'a different landing keeps its own direction');
  faceArrival(st, pick, req('0'), point);
  assert.ok(st.camYaw === 0, 'north is a valid direction');
}

// A first-time mobile player needs the same immediate request as a saved
// profile. An unfinished outfit must never hold the first playable frame.
{
  let requested = 0, entered = 0, dressed;
  const avatar = { ensureReady() { requested++; return new Promise(resolve => { dressed = resolve; }); } };
  const starting = startWhenReady(() => entered++, async () => {}, avatar);
  assert.equal(requested, 1);
  await starting;
  assert.equal(entered, 1);
  dressed();
  await Promise.resolve();
  assert.equal(entered, 1);
}

// The first frame can complete after the fade starts. Hide only the original
// rig. A delayed fallback must never resurrect it alongside a real character.
{
  const avatar = { ready: false };
  const host = { visible: true, children: Array.from({ length: 7 }, () => ({ visible: true })) };
  const recover = hideStandIn(host, avatar);
  assert.equal(host.visible, true);
  assert.ok(host.children.every(p => !p.visible));
  recover();
  assert.ok(host.children.every(p => p.visible), 'offline player still has a body');
  const late = hideStandIn(host, avatar);
  host.children.push({ visible: true });
  late();
  assert.deepEqual(host.children.filter(p => p.visible), [host.children[7]]);
  avatar.profile = { body: 'f' };
  assert.equal(hideStandIn(host, avatar), undefined, 'same-body changes can be loading while already dressed');
  avatar.ready = true;
  assert.equal(hideStandIn(host, avatar), undefined);
  assert.equal(host.children[7].visible, true);
}

// The next paint can beat a throttled timer. A fence may still be busy
// at that paint, so retry normally and run the game loop exactly once.
{
  const timers = new Set(), paints = new Set(), delays = [];
  const keys = ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'];
  const saved = keys.map(k => globalThis[k]);
  let clock = 0, busy = true, draws = 0;
  Object.assign(globalThis, {
    performance: { now: () => clock },
    setTimeout(fn, ms) { timers.add(fn); delays.push(ms); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    requestAnimationFrame(fn) { paints.add(fn); return fn; },
    cancelAnimationFrame(fn) { paints.delete(fn); },
  });
  const run = queue => { const [fn] = queue; assert.ok(queue.delete(fn)); fn(); };
  try {
    const lead = gpuLead({ TIMEOUT_EXPIRED: 1, fenceSync: () => ({}), deleteSync() {}, clientWaitSync: () => +busy });
    const resume = () => { if (!lead.later(resume)) draws++; };
    lead.submitted(); lead.submitted(); resume();
    clock = 8; run(paints);
    assert.equal(draws, 0);
    clock = 17; run(paints);
    assert.equal(draws, 1);
    assert.equal(timers.size + paints.size, 0);
    lead.submitted(); resume();
    busy = false; run(timers);
    assert.equal(draws, 2);
    assert.equal(timers.size + paints.size, 0);
    // A paint that still finds a busy GPU can train the next timer.
    busy = true; lead.submitted(); resume();
    clock = 24; run(paints);
    busy = false; clock = 26; run(timers);
    busy = true; lead.submitted(); resume();
    assert.deepEqual(delays.slice(-3), [2, 2, 4]);
    busy = false; clock = 27; run(paints);
    assert.equal(draws, 4);
    assert.equal(timers.size + paints.size, 0);
  } finally {
    keys.forEach((k,i) => { if (saved[i] === undefined) delete globalThis[k]; else globalThis[k] = saved[i]; });
  }
}

// Queue depth is separate from the startup gate. Always poll with a zero
// timeout, allow the callback to proceed on a stuck fence and retire each once.
{
  let clock = 0, id = 0, busy = true, shots = 0;
  const timers = new Map(), deleted = [];
  const { setTimeout, clearTimeout, performance } = globalThis;
  Object.assign(globalThis, {
    performance: { now: () => clock },
    setTimeout(fn, ms) { timers.set(fn, ms); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
  });
  try {
    const lead = gpuLead({
      TIMEOUT_EXPIRED: 1, fenceSync: () => ++id, deleteSync: f => deleted.push(f),
      clientWaitSync(f, flags, timeout) { assert.deepEqual([flags, timeout], [0, 0]); return +busy; },
    });
    const resume = () => lead.later(resume);
    assert.equal(resume(), false);
    lead.submitted(); assert.equal(resume(), false);
    lead.submitted(); assert.ok(resume());
    assert.equal(timers.get(resume), 2);
    timers.delete(resume); clock += 17;
    assert.equal(resume(), false);
    assert.deepEqual(deleted, [1]);
    busy = false; lead.submitted(); assert.equal(resume(), false);
    const photo = lead.portrait(() => ++shots);
    assert.equal(shots, 0);
    lead.beforeDraw(); lead.beforeDraw();
    assert.equal(await photo, 1); assert.equal(timers.size, 0);
    const stopped = lead.portrait(() => ++shots);
    const [fallback] = timers.keys(); fallback(); lead.beforeDraw();
    assert.equal(await stopped, 2); assert.equal(shots, 2);
    const fails = lead.portrait(() => { throw Error('camera'); });
    lead.beforeDraw(); await assert.rejects(fails, /camera/);
    lead.submitted(); lead.reset();
    assert.deepEqual(deleted, [1, 2, 3, 4]);
    lead.submitted(); lead.reset(true); assert.equal(resume(), false);
    assert.equal(deleted.length, 4, 'lost context invalidates the old marker');
    assert.equal(gpuLead(null).portrait(() => 7), 7);
    const reads = [];
    assert.equal(lead.deferReadback(() => reads.push(0)), false, 'unpaced reads use RAF');
    lead.submitted(); lead.submitted();
    busy = true;
    assert.ok(lead.deferReadback(() => reads.push(1)));
    assert.ok(lead.deferReadback(() => reads.push(2)));
    assert.equal(timers.size, 1, 'two exposures share one fallback');
    assert.ok(resume());
    timers.delete(resume); clock += 18;
    assert.ok(resume(), 'pending copy gets a little longer to drain');
    timers.delete(resume); clock += 8;
    assert.equal(resume(), false, 'never hold the loop indefinitely');
    lead.beforeDraw();
    assert.deepEqual(reads, []);
    busy = false;
    lead.beforeDraw(); lead.beforeDraw();
    assert.deepEqual(reads, [1, 2]);
    assert.equal(timers.size, 0);
    lead.deferReadback(() => reads.push(3));
    const [timeout] = timers.keys();
    assert.equal(timers.get(timeout), 300);
    timeout(); lead.beforeDraw();
    assert.deepEqual(reads, [1, 2, 3], 'stopped loop still completes once');
    lead.deferReadback(() => reads.push(4));
    lead.reset(true); lead.beforeDraw();
    assert.deepEqual(reads, [1, 2, 3, 4], 'poll can resolve a lost context');
    assert.equal(timers.size, 0);

    const base = id;
    deleted.length = 0;
    lead.submitted();
    // Simulate a GPU that stays busy for ten ms. Keep the immediate
    // probe, skip only one early retry and recover on a fast frame.
    function frame(duration) {
      lead.submitted();
      const start = clock, delays = [];
      do {
        busy = clock - start < duration;
        if (!resume()) return delays;
        const delay = timers.get(resume);
        timers.delete(resume);
        delays.push(delay);
        clock += delay;
        assert.ok(clock - start <= 16);
      } while (true);
    }
    assert.deepEqual(frame(10), [2, 2, 2, 2, 2]);
    assert.deepEqual(frame(10), [4, 2, 2, 2]);
    assert.deepEqual(frame(0), []);
    assert.deepEqual(frame(10), [2, 2, 2, 2, 2]);
    assert.deepEqual(frame(2), [4]);
    assert.deepEqual(frame(2), [2]);
    assert.deepEqual(frame(10), [2, 2, 2, 2, 2]);
    lead.reset();
    lead.submitted();
    assert.deepEqual(frame(2), [2]);
    assert.deepEqual(frame(10), [2, 2, 2, 2, 2]);
    assert.ok(lead.deferReadback(() => reads.push(5)));
    assert.deepEqual(frame(10), [2, 2, 2, 2, 2], 'readback keeps its own cadence');
    lead.beforeDraw();
    assert.equal(reads.at(-1), 5);
    assert.deepEqual(frame(2), [2]);
    lead.reset();
    assert.deepEqual(deleted, Array.from({ length: id - base }, (_, i) => base + i + 1));
  } finally { Object.assign(globalThis, { setTimeout, clearTimeout, performance }); }
}

let created = 0, freed = 0, status = 1, lost = false;
const gl = {
  SYNC_GPU_COMMANDS_COMPLETE: 5, TIMEOUT_EXPIRED: 1,
  isContextLost: () => lost,
  fenceSync(type, flags) { assert.deepEqual([type, flags], [5, 0]); return ++created; },
  clientWaitSync(fence, flags, timeout) {
    assert.equal(lost, false);
    assert.deepEqual([fence, flags, timeout], [created, 0, 0]);
    return status;
  },
  deleteSync(fence) { assert.equal(fence, ++freed); },
};
const queue = firstFrames(gl);
assert.ok(queue.ready());
queue.submitted();
for (let n = 0; n < 30; n++) assert.equal(queue.ready(), false);
assert.equal(created, 1);
lost = true;
assert.ok(queue.ready());
queue.submitted();
assert.equal(created, 1);
lost = false;
status = 2;
for (let i = 0; i < 100; i++) {
  assert.ok(queue.ready());
  queue.submitted();
}
assert.equal(created, 12);
assert.equal(freed, created);
queue.rearm(3);
status = gl.TIMEOUT_EXPIRED;
queue.submitted();
for (let i = 0; i < 30; i++) {
  queue.rearm(6);
  queue.submitted();
  assert.equal(queue.ready(), false);
}
assert.equal(created, 13);
status = 2;
for (let i = 0; i < 20; i++) {
  assert.ok(queue.ready());
  queue.submitted();
}
assert.equal(created, 19);
assert.equal(freed, created);
queue.rearm(3);
queue.submitted();
queue.contextLost();
status = gl.TIMEOUT_EXPIRED;
assert.ok(queue.ready());
assert.equal(freed, 19);
// Camera setup can run underneath the loading overlay. A slow first render
// cannot spend the citizen's entrance or play its sound before the player sees it.
{
  const THREE = await import('three'), queue = [], loading = { isConnected: true, style: {} };
  const events = new Map(), schedule = globalThis.setTimeout;
  let sounds = 0, still, title;
  globalThis.window = { get AudioContext() { sounds++; } };
  globalThis.document = {
    getElementById: id => id === 'loading' ? loading : null,
    addEventListener: (k, fn) => events.set(k, fn), removeEventListener: k => events.delete(k),
    head: { appendChild() {} }, body: { appendChild: el => { title = el; } },
    createElement: () => ({
      remove() {}, classList: { add: k => { title[k] = true; }, remove: k => { title[k] = false; } },
      getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }),
    }),
  };
  globalThis.matchMedia = () => ({ matches: still });
  globalThis.requestAnimationFrame = fn => queue.push(fn);
  globalThis.addEventListener = (k, fn) => events.set(k, fn);
  globalThis.removeEventListener = k => events.delete(k);
  globalThis.setTimeout = fn => fn();
  const { play } = await import('../public/god/descend.js');
  for (still of [false, true]) {
    sounds = 0;
    const st = { pos: new THREE.Vector3(12, 3, -4), camDist: 7, camPitch: .23 }, scene = new THREE.Scene();
    loading.style.display = '';
    const playing = play({ st, scene, THREE }, '나');
    assert.equal(sounds, 0, 'a warmup render must be silent');
    for (let t = 0; t <= 4500; t += 100) queue.shift()(t);
    assert.equal(sounds, 0);
    assert.ok(!title.on);
    assert.equal(st.camDist, still ? 7 : 150);
    loading.style.display = 'none';
    queue.shift()(4600);
    assert.equal(sounds, 1);
    assert.ok(title.on);
    for (let t = 4700; t <= 5000; t += 100) queue.shift()(t);
    if (!still) events.get('pointerdown')();
    for (let t = 5100; t <= 6800 && queue.length; t += 100) queue.shift()(t);
    assert.equal(scene.children.length, 0);
    assert.equal(events.size, 0);
    assert.equal(st.camDist, 7);
    assert.equal(st.camPitch, .23);
    await playing;
    // A slow graphics queue must not stretch a visible three-second cue to
    // fifteen multi-second frames. A background tab does not count as visible.
    const arrival = play({ st, scene, THREE }, '다음 시민');
    queue.shift()(8000);
    queue.shift()(8250);
    document.hidden = true;
    events.get('visibilitychange')?.();
    document.hidden = false;
    events.get('visibilitychange')?.();
    const end = 90000 + (still ? 1600 : 3000) - 250;
    queue.shift()(90000);
    queue.shift()(end - 1);
    assert.equal(scene.children.length, 3, 'the active entrance ended before its sound');
    queue.shift()(end + 1);
    assert.equal(scene.children.length, 0, 'the introduction is still waiting for GPU frames');
    assert.equal(st.camDist, 7);
    assert.equal(events.size, 0);
    await arrival;
    let current = true;
    const superseded = play({ st, scene, THREE }, '이전 시민', () => current);
    queue.shift()(95000);
    current = false;
    queue.shift()(95200);
    assert.equal(scene.children.length, 0);
    assert.equal(events.size, 0);
    await superseded;
  }
  globalThis.setTimeout = schedule;
  for (const key of ['window', 'document', 'matchMedia', 'requestAnimationFrame', 'addEventListener', 'removeEventListener']) delete globalThis[key];
}
console.log('[PASS] First city frame, citizen handoff, fallback, nonblocking GPU sync and context loss');
