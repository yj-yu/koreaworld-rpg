// Bowling: the lane and the pins as they are set, how balls of different lines carry, the score sheet, and the game wired to the alley's menu.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as B from '../public/interact/bowl-core.js';

// ---- the rack: ten pins in four rows, a foot apart, the head pin 60 feet from the foul line
const set = B.rack(); assert.equal(set.length, 10); assert.deepEqual(set.map(p => p.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); assert.ok(Math.abs(B.LANE - 18.288) < 1e-9 && set[0].x === 0 && set[0].y === B.LANE);
for (const a of set) { const near = Math.min(...set.filter(b => b !== a).map(b => Math.hypot(a.x - b.x, a.y - b.y))); assert.ok(Math.abs(near - B.PITCH) < 1e-9, 'a foot between neighbours'); }
assert.ok(Math.abs(set[6].x + 1.5 * B.PITCH) < 1e-9 && Math.abs(set[9].x - 1.5 * B.PITCH) < 1e-9 && set[9].x + B.PIN.r < B.WIDE / 2, 'the back row fits the lane');

// ---- the ball
const play = (x, aim, v, hook) => { const pins = B.rack(), ball = B.throwBall(x, aim, v, hook), n = B.roll(ball, pins); return { n, ball, pins }; };
{ const b = B.throwBall(0, 0, 7.5, 0); let t = 0; while (b.y < B.LANE && t < 9) { B.step(b, [], 1 / 240); t += 1 / 240; } assert.ok(t > 2.2 && t < 2.9, `a 7.5 m/s ball reaches the pins in ${t.toFixed(2)} s`); assert.ok(Math.abs(b.x) < 1e-9, 'a straight ball stays straight'); }
{ const b = B.throwBall(0, 0, 7.5, 1); while (b.y < B.LANE) B.step(b, [], 1 / 240); assert.ok(b.x > 0.25 && b.x < 0.5, `a full hook moves ${b.x.toFixed(2)} m`); const o = B.throwBall(0, 0, 7.5, 1); while (o.y < B.OIL) B.step(o, [], 1 / 240); assert.ok(o.x < b.x * 0.45, 'most of it after the oil'); }
{ const g = play(0.4, 3 / 57.3, 7, 0); assert.equal(g.n, 0); assert.ok(g.ball.gutter, 'into the gutter, no pin'); assert.ok(g.pins.every(p => p.up && !p.vx && !p.vy)); }
// the pocket beside the head pin carries all ten, the dead middle leaves pins, the edge of the rack takes few
for (const side of [1, -1]) assert.equal(play(side * 0.06, 0, 7.5, 0).n, 10, 'a pocket hit is a strike');
{ const mid = play(0, 0, 7.5, 0).n, edge = play(0.36, 0, 7.5, 0).n; assert.ok(mid >= 5 && mid < 10, `nose hit: ${mid}`); assert.ok(edge >= 1 && edge <= 4, `edge: ${edge}`); }
// the same throw gives the same pins, and mirrored throws mirror
assert.equal(play(0.13, -0.01, 8, -0.6).n, play(0.13, -0.01, 8, -0.6).n); for (const [x, a, h] of [[0.2, -0.012, -0.6], [0.05, 0.004, 0], [0.3, -0.02, -1]]) assert.equal(play(x, a, 7.5, h).n, play(-x, -a, 7.5, -h).n);
// nothing leaves the numbers: speeds are clamped, counts stay within what stood
{ const g = play(0.1, 0, 99, 0); assert.ok(Math.hypot(g.ball.vx, g.ball.vy) <= B.SPEED.max + 1e-9 && g.n <= 10); const p2 = B.sweep(g.pins); assert.equal(p2.length, 10 - g.n); assert.ok(p2.every(p => p.up && p.x === set[p.n - 1].x)); }
// a second ball can only take what is left
{ const g = play(0, 0, 7.5, 0), rest = B.sweep(g.pins), b = B.throwBall(rest[0].x, 0, 7.5, 0), n = B.roll(b, rest); assert.ok(n >= 1 && n <= rest.length); }

// ---- the sheet
const total = r => B.score(r).at(-1).total;
assert.equal(total(Array(12).fill(10)), 300); assert.equal(total(Array(20).fill(0)), 0); assert.equal(total(Array(21).fill(5)), 150); assert.equal(total([9, 1, ...Array(18).fill(0)]), 10); assert.equal(total([10, 3, 4, ...Array(16).fill(0)]), 24);
assert.equal(total([...Array(18).fill(0), 10, 10, 10]), 30); assert.equal(total([...Array(18).fill(0), 7, 3, 5]), 15); assert.equal(total([...Array(18).fill(0), 7, 2]), 9);
assert.equal(B.score([10]).at(-1).total, null, 'a strike waits for two balls'); assert.equal(B.score([10, 10, 4]).length, 3); assert.equal(B.score([10, 10, 4])[0].total, 24);
assert.deepEqual(B.turn([]), { frame: 0, ball: 0, fresh: true }); assert.deepEqual(B.turn([7]), { frame: 0, ball: 1, fresh: false }); assert.deepEqual(B.turn([10]), { frame: 1, ball: 0, fresh: true });
assert.deepEqual(B.turn([...Array(18).fill(0), 10]), { frame: 9, ball: 1, fresh: true }); assert.deepEqual(B.turn([...Array(18).fill(0), 10, 6]), { frame: 9, ball: 2, fresh: false }); assert.deepEqual(B.turn([...Array(18).fill(0), 6, 4]), { frame: 9, ball: 2, fresh: true });
assert.ok(B.turn([...Array(18).fill(0), 6, 3]).over); assert.equal(B.turn(Array(12).fill(10)).total, 300);
assert.deepEqual(B.marks({ balls: [10] }), ['X']); assert.deepEqual(B.marks({ balls: [7, 3] }), ['7', '/']); assert.deepEqual(B.marks({ balls: [0, 4] }), ['-', '4']); assert.deepEqual(B.marks({ balls: [10, 10, 10] }, true), ['X', 'X', 'X']); assert.deepEqual(B.marks({ balls: [10, 6, 4] }, true), ['X', '6', '/']);
// a whole game by a steady player: always the same pocket line, spares by aiming at the first pin left
{ const rolls = []; let pins = B.rack(), t; while (!(t = B.turn(rolls)).over) { if (t.fresh) pins = B.rack(); const x = t.fresh ? 0.06 : pins[0].x, n = B.roll(B.throwBall(x, 0, 7.5, 0), pins); rolls.push(n); pins = B.sweep(pins); assert.ok(rolls.length <= 21); } assert.equal(t.total, 300, 'ten pocket hits'); }
{ let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, rolls = []; let pins = B.rack(), t; while (!(t = B.turn(rolls)).over) { if (t.fresh) pins = B.rack(); rolls.push(B.roll(B.throwBall(rnd() * 0.8 - 0.4, (rnd() - 0.5) * 0.05, 6 + rnd() * 3, rnd() * 2 - 1), pins)); pins = B.sweep(pins); } assert.ok(t.total > 20 && t.total < 220, `a careless player scores ${t.total}`); }

// ---- wired: the alley sells the game, the screen is fetched only then, the list of things to do names it, every word has its English
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8')), src = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
assert.deepEqual(J.menu.bowl[0].slice(1), [6000, 'bowl']); assert.ok(J.t.bowl.includes('{n}') && J.t.bowlStop.includes('{n}'));
assert.ok(/fx === 'bowl'\) return bowlGame\(n,/.test(src) && /import\('\.\/bowl-game\.js'\)/.test(src) && !/^import .*bowl/m.test(src), 'loaded on demand');
assert.ok(fs.readFileSync(new URL('../public/ui/things-to-do.js', import.meta.url), 'utf8').includes("['볼링',"));

// The guide is a coarser pass over the same oiled lane. A small left
// curve turns farther at low speed. A gutter projection stops early.
{
  const { guide } = await import('../public/interact/bowl-game.js');
  const line = v => guide(B, .2, 0, v, -.6).at(-1);
  assert.ok(line(B.SPEED.min)[0] < line(B.SPEED.max)[0]);
  assert.equal(guide(B, 0, 0, 7, 0).at(-1)[0], 0);
  const edge = guide(B, .41, .04, 6, 1);
  assert.equal(edge.length, 2, 'keep the arrow on wide shots');
  assert.equal(edge[1][0], B.WIDE / 2);
  for (const v of [B.SPEED.min, 7.5, B.SPEED.max]) {
    const [x,y] = line(v), ball = B.throwBall(.2,0,v,-.6);
    assert.ok(y > B.OIL && y < B.LANE);
    while (ball.y < y && !ball.gone) B.step(ball,[],1/240);
    assert.ok(Math.abs(ball.x-x) < .01, 'first 15 m within one centimetre of the full throw');
  }
}

// Short landscape and narrow portrait canvases left after the controls take their rows.
{
  const { laneLayout } = await import('../public/interact/bowl-game.js');
  for (const [w,h] of [[294,365],[364,470],[542,170],[818,228],[858,490]]) {
    const L = laneLayout(w,h), r = L.radius;
    const left = L.px - 5*r, upper = L.py - 8.3*r;
    assert.ok(L.sx >= 0 && L.sx + 10.5*L.cw <= w);
    assert.ok(left >= L.sx + 10.5*L.cw || upper >= L.top, 'ten frames clear of the pin monitor');
    assert.ok(L.horizon > L.top && upper > 0 && L.px+5*r <= w);
    assert.ok(L.meter - 3 > L.horizon + L.depth * 1.5 / 2.6, 'meter below foul line');
    assert.ok(L.meter + 17 < h, 'meter stays above controls');
  }
}

// Run the real shop card and bowling control with a small DOM and a delayed wallet.
{
  const nodes = [], notices = [], events = [], timers = [];
  let scoreTimeout, results = 0;
  const node = tag => {
    const e = {
      ownerDocument: globalThis.document, style: {}, dataset: {}, children: [],
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      get firstChild() { return this.children[0]; },
      set innerHTML(s) { for (const child of this.children) child.parentNode = null; this.children = []; },
      appendChild(child) { this.children.push(child); child.parentNode = this; return child; },
      append(...children) { children.forEach(c => this.appendChild(c)); },
      remove() { if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1); this.parentNode = null; },
      querySelectorAll: () => [], setAttribute() {}, addEventListener() {}, removeEventListener() {},
      clientWidth: 364, clientHeight: 510, paints: 0,
      getContext: (_, opts) => {
        if (!canvas || (!layer && opts?.alpha === false)) return null;
        const gradient = { addColorStop() {} };
        return new Proxy({}, { get: (_, method) => (...args) => {
          if (method === 'strokeText') {
            assert.ok(Number.isFinite(args[2]) && args[2] > 0 && args[2] < e.height, 'visible throw result');
            results++;
          }
          e.paints++;
          return gradient;
        } });
      },
    };
    nodes.push(e);
    return e;
  };
  const { createCityInteract } = await import('../public/interact/city-interact.js');
  const doc = globalThis.document = { baseURI: new URL('../public/', import.meta.url).href,
    createElement: node, addEventListener() {}, removeEventListener() {} };
  doc.body = node('body');
  doc.head = node('head');
  globalThis.window = globalThis;
  globalThis.__game = { hour: 14 };
  globalThis.fetch = async () => ({ json: async () => J });
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  let raf = 0;
  const frames = new Map();
  globalThis.requestAnimationFrame = f => { frames.set(++raf, f); return raf; };
  globalThis.cancelAnimationFrame = n => frames.delete(n);
  globalThis.dispatchEvent = e => { if (e.type === 'koop:act') events.push(e.detail.fx); };
  globalThis.setTimeout = (f, ms) => { if (ms === 1500) timers.push(f); if (ms === 3200) scoreTimeout = f; return { unref() {} }; };
  let wallet = 12000, life = { n: { uuid: 'a', age: 30 } }, wait, canvas = true, layer = true;
  const st = { mode: 'walk', pos: { x: 0, z: 0 } };
  const account = { stats: () => ({ won: wallet }), addWon(n) { wallet += n; } };
  const ci = await createCityInteract({ st, npc: () => ({ life }), toXZ: () => [0, 0], toLL: () => [37.5, 127],
    toast: s => notices.push(s), quests: async () => wait || account });
  const lane = () => doc.body.children.find(e => e.className?.includes('ci-bowl'));
  const purchase = async () => {
    await ci.run({ kind: 'shop', sk: 'sport', name: '우리볼링센터', icon: '🎳', x: 1, z: 0, cat: 4 });
    nodes.findLast(e => e.className === 'ci-row').onclick();
    return nodes.findLast(e => e.className === 'ci-confirm').onclick;
  };
  const buy = await purchase();
  await Promise.all([buy(), buy()]);
  assert.equal(wallet, 6000);
  assert.ok(lane(), 'one lane available as the payment completes');
  const [id, draw] = [...frames].find(([,f]) => f.name === 'loop');
  frames.delete(id);
  draw(performance.now());
  assert.ok(![...frames.values()].includes(draw), 'no animation loop while choosing a stance');
  lane().children.find(e => e.className === 'ci-bowl-bar').firstChild.onclick();
  assert.ok([...frames.values()].includes(draw), 'wake the lane when the player moves');
  const floor = lane().children.find(e => e.className === 'ci-bowl-floor'), front = lane().firstChild;
  const tick = () => {
    const [key, cb] = [...frames].find(([,f]) => f === draw);
    frames.delete(key);
    cb(performance.now());
  };
  assert.ok(floor.paints > 0);
  const beforeMove = floor.paints;
  tick();
  assert.ok(floor.paints > beforeMove, 'changing stance moves the ball');
  const go = lane().children.find(e => e.className === 'ci-bowl-bar').children[2];
  go.onclick();
  const a = floor.paints, b = front.paints;
  tick();
  go.onclick();
  tick();
  assert.equal(floor.paints, a, 'aim and speed reuse the alley');
  assert.ok(front.paints > b, 'guide repaints while the background rests');
  front.clientWidth = 300;
  tick();
  assert.ok(floor.width === 300 && floor.paints > a, 'resize refreshes both layers');
  go.onclick();
  tick();
  const moving = floor.paints;
  tick();
  assert.equal(floor.paints, moving, 'the rolling camera reuses the boards');
  assert.equal(ci.use(), true);
  assert.ok(!ci.open, 'another F cannot buy a second game');
  for (const serve of timers) serve();
  assert.equal(wallet, 6000);
  assert.deepEqual(events, ['bowl']);
  lane().children.find(e => e.className === 'ci-x').onclick();
  assert.ok(!lane());
  assert.equal(floor.width + front.width, 0, 'release both buffers');
  assert.ok(![...frames.values()].includes(draw), 'closing cancels the pending frame');
  for (const change of ['close', 'body', 'travel']) {
    const confirm = await purchase();
    let resolve;
    wait = new Promise(r => { resolve = r; });
    const charging = confirm();
    await new Promise(resolve => setImmediate(resolve)); // reach the wallet before closing the card
    if (change === 'body') life = { n: { uuid: 'b', age: 31 } };
    if (change === 'travel') st.tpFrom = [];
    if (change === 'close') ci.close();
    resolve(account);
    await charging;
    wait = null;
    assert.equal(wallet, 6000, change);
    assert.ok(!lane() && !ci.open, 'discard the old sale after ' + change);
    ci.close();
  }
  canvas = false;
  await (await purchase())();
  assert.equal(wallet, 6000);
  assert.ok(!lane() && ci.open && notices.at(-1) === J.t.shopRetry);
  canvas = true;
  layer = false;
  await (await purchase())();
  const [key, fallback] = [...frames].find(([, f]) => f.name === 'loop');
  frames.delete(key);
  fallback(performance.now());
  assert.ok(lane().firstChild.paints > 0, 'one canvas still works without a second context');
  assert.ok(lane());
  assert.equal(wallet, 0);
  assert.deepEqual(events, ['bowl', 'bowl']);
  assert.notEqual(st.walkMul, 1.3, 'quitting part way did not complete a game');
  const bar = lane().children.find(e => e.className === 'ci-bowl-bar');
  const play = bar.children[2];
  let now = performance.now();
  for (let i = 0; i < 7000 && !scoreTimeout; i++) {
    if (!play.disabled) { play.onclick(); play.onclick(); play.onclick(); }
    const [k, frame] = [...frames].find(([, f]) => f.name === 'loop');
    frames.delete(k);
    frame(now += 50);
  }
  assert.ok(scoreTimeout && results > 0, 'complete all ten frames with visible results');
  lane().children.find(e => e.className === 'ci-x').onclick();
  assert.equal(st.walkMul, 1.3, 'closing the final score counts as finishing');
  const count = notices.length;
  scoreTimeout();
  assert.equal(notices.length, count, 'timeout cannot finish the same game twice');
  await (await purchase())();
  assert.ok(!lane() && ci.open, 'insufficient funds keep only the shop open');
  assert.deepEqual(events, ['bowl', 'bowl', 'fun']);
}
console.log('bowl ok');
