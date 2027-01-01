// The ground picture of the Seoul map reaches its canvas decoded (public/app-ext/seoul-atlas.js readyPicture, used by
// public/app-ext/large-map.js). An image element was decoded again on the main thread when the canvas first drew it,
// which froze the first opening of the map.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readyPicture } from '../public/app-ext/seoul-atlas.js';

const URL_ = 'data/seoul-atlas.webp';
// A stand-in window that notes what was asked of it.
const world = ({ coarse = false, bitmap = true, status = 200, broken = false, undecodable = false } = {}) => {
  const log = [], blob = { size: 3062744 };
  const view = {
    log,
    fetch: async url => { log.push('fetch ' + url); return { ok: status === 200, status, blob: async () => blob }; },
    matchMedia: q => { log.push('media ' + q); return { matches: coarse }; },
    Image: class { set src(v) { log.push('img ' + v); this.url = v; } decode() { log.push('decode'); return undecodable ? Promise.reject(Error('bad picture')) : Promise.resolve(); } },
  };
  if (bitmap) view.createImageBitmap = async b => { assert.equal(b, blob); log.push('bitmap'); if (broken) throw Error('cannot decode'); return { width: 3901, height: 3301, close() { log.push('close'); } }; };
  return view;
};

// A desk computer: fetched once, decoded off the main thread, and no element is made.
{
  const view = world(), picture = await readyPicture(URL_, view);
  assert.deepEqual([picture.width, picture.height], [3901, 3301], 'the canvas reads the size of the grid from it');
  assert.deepEqual(view.log, ['media (any-pointer: coarse)', 'fetch ' + URL_, 'bitmap']);
  assert.equal(typeof picture.close, 'function');
}
// A touch device keeps the element, which the browser may drop under memory pressure: nothing is fetched by hand.
{
  const view = world({ coarse: true }), picture = await readyPicture(URL_, view);
  assert.ok(picture instanceof view.Image);
  assert.equal(picture.url, URL_);
  assert.deepEqual(view.log, ['media (any-pointer: coarse)', 'img ' + URL_, 'decode']);
}
// A browser without bitmaps, a file that is not there, a picture the bitmap decoder refuses: the element, decoded as before.
for (const [name, options, first] of [
  ['no bitmaps', { bitmap: false }, []],
  ['missing file', { status: 404 }, ['media (any-pointer: coarse)', 'fetch ' + URL_]],
  ['refused', { broken: true }, ['media (any-pointer: coarse)', 'fetch ' + URL_, 'bitmap']],
]) {
  const view = world(options), picture = await readyPicture(URL_, view);
  assert.ok(picture instanceof view.Image, name);
  assert.deepEqual(view.log, [...first, 'img ' + URL_, 'decode'], name);
}
// Asked for the element (the country map paints from it again and again): no bitmap, whatever the device can do.
{
  const view = world(), picture = await readyPicture(URL_, view, false);
  assert.ok(picture instanceof view.Image && !picture.close);
  assert.deepEqual(view.log, ['img ' + URL_, 'decode']);
}
// Without matchMedia (an old browser, a worker) the device counts as roomy.
{
  const view = world(); delete view.matchMedia;
  assert.equal((await readyPicture(URL_, view)).width, 3901);
}
// A picture nobody can decode still rejects, so that the map goes on without its ground as before.
await assert.rejects(readyPicture(URL_, world({ broken: true, undecodable: true })), /bad picture/);
await assert.rejects(readyPicture(URL_, world({ coarse: true, undecodable: true })), /bad picture/);

// The map borrows the bitmap for one painting (public/app-ext/large-map.js). Its own loading code and the ground part of the
// painter are run here as they stand in the file, around stand-ins for the canvas, the files, the clock and the country map.
const map = readFileSync(new URL('../public/app-ext/large-map.js', import.meta.url), 'utf8');
assert.match(map, /import \{ paintSeoul, readyPicture \} from '\.\/seoul-atlas\.js';/);
assert.ok(!/new Image\(\)/.test(map), 'no element is made in the map itself');
assert.ok(!/KEEP_MS/.test(map) && !/setTimeout\([^)]*(release|spend)/.test(map), 'no timer holds the bitmap');
const between = (from, to) => { const a = map.indexOf(from), b = map.indexOf(to, a); assert.ok(a > 0 && b > a, from); return map.slice(a, b); };
const loader = between('  let terrain, ground, plain, lost,', '  function ensureBigBase(sc) {');
const paint = between('      const picture = cell && (ground || plain && terrain);', '      const placed = paintSeoul(');
const WAIT = "if (api.bigOpen && world.scope === S[21] && !regional?.active && waits(performance.now())) return bareGround();";
assert.equal(map.split(WAIT + '\n    const base = displayed = regional?.active ? regionalMap() : ensureBigBase(world.scope);\n    bare = false;').length, 2, 'the painter waits at this one place, before the map is made');
assert.match(map, /function bareGround\(\) \{\n\s*if \(bare\) return;\n\s*bare = true; displayed = null; bigX = undefined;/, 'bare ground is painted once and is not a painted map (the 3D picture behind it is still drawn)');
assert.match(map, /const entry = \{ \.\.\.dm, cv, en, placed, scale, coarse: !picture, viewW:big\.clientWidth, viewH:big\.clientHeight \};\n\s*bigBases\.set\(sc,entry\);/);
assert.match(map, /function show\(st = world\.st, locate = false\) \{\n\s*const \{ scope \} = world;\n\s*bare = false;\n\s*if \(scope === S\[21\]\) \{ lost = false; loadAtlas\(false, undefined, true\); \}/);
assert.match(map, /regional\.requestedSeoul=true;\n\s*loadAtlas\(true\);/, 'the country map asks for the element');
assert.match(map, /if\(!terrain\) return;\n\s*const \{cell,x0,z0\}=manifest\.grid;\n\s*ctx\.drawImage\(terrain,/, 'and paints from it, never from the bitmap');
assert.match(map, /dispose\(\) \{\n\s*regional\?\.dispose\(\);\n\s*disposed = true;\n\s*spend\(\);/);
assert.ok(!/close\(\) \{[^}]*(ground|terrain)/.test(map), 'closing the map has nothing to give back: nothing is held');

// A small map around that code. device: what the picture answers. slow: the picture waits for release().
function atlas({ device = {}, labels = true, slow = false } = {}) {
  const view = world(device), log = view.log, painted = [], timers = [], clock = { t: 1000 };
  const S = { 21: 'seoul', 22: 'region' }, bigBases = new Map();
  const api = { bigOpen: false }, mapWorld = { scope: 'seoul', st: {} }, regional = { requestedSeoul: false, active: false }, seoulLc = { day: 'coarse picture', x0: 0, z0: 0, cw: 1, ch: 1, step: 1 };
  const g = { drawImage(what) { painted.push(what === seoulLc.day ? 'coarse' : what.close ? 'bitmap' : 'element'); log.push('paint ' + painted.at(-1)); } };
  let release; const gate = slow ? new Promise(r => { release = r; }) : null;
  const atlasFetch = view.fetch; if (slow) view.fetch = async url => { await gate; return atlasFetch(url); };
  if (slow) { const I = view.Image; view.Image = class extends I { decode() { return gate.then(() => super.decode()); } }; }
  const fetch = async url => /atlas/.test(url) ? view.fetch(url) : { json: async () => { log.push('file ' + url.split('/').pop()); if (!labels) throw Error('offline'); return /labels/.test(url) ? [] : { stations: [], lines: [] }; } };
  const hooks = { drawn: 0, region: 0, bare: 0 };
  const make = new Function('readyPicture', 'globalThis', 'fetch', 'Image', 'bigBases', 'S', 'api', 'world', 'regional', 'toXZ', 'seoulLc', 'g', 'hooks', 'performance', 'setTimeout', `
    ${loader}
    // The Seoul painter up to its ground, as ensureBigBase has it; the entry it files says whether the ground was coarse.
    function ensureBigBase(sc) {
      const hit = bigBases.get(sc); if (hit) return hit;
      const cell = 10, x0 = 0, z0 = 0, scS = 1, X = v => v, Z = v => v;
      ${paint}
      const entry = { coarse: !picture }; bigBases.set(sc, entry); return entry;
    }
    const bareGround = () => { hooks.bare++; };
    function draw() { ${WAIT} hooks.drawn++; ensureBigBase(world.scope); }
    function redrawRegion() { hooks.region++; }
    return { loadAtlas, ensureBigBase, draw, show() { lost = false; loadAtlas(false, undefined, true); draw(); }, dispose() { disposed = true; spend(); }, HOLD,
      get state() { return { terrain, ground, plain, lost, loading, holdTo, annotations: !!annotations, transit: !!transit }; } };`);
  const m = make((url, _, bitmap) => readyPicture(url, view, bitmap), view, fetch, view.Image, bigBases, S, api, mapWorld, regional, () => [0, 0], seoulLc, g, hooks,
    { now: () => clock.t }, (f, ms) => { timers.push([f, clock.t + ms]); });
  const settle = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); await new Promise(r => setTimeout(r)); for (let i = 0; i < 30; i++) await Promise.resolve(); };
  // Let time pass: timers that are due run, as the frames of the game would ask the painter again.
  const pass = ms => { clock.t += ms; for (const t of timers.splice(0)) if (t[1] <= clock.t) t[0](); else timers.push(t); };
  return { m, view, log, painted, bigBases, api, world: mapWorld, regional, hooks, settle, pass, release: () => release(), S };
}
const count = (log, what) => log.filter(l => l === what).length;

// Opening the map: bare ground at once, then the map is painted once, with the bitmap, which is closed in that very step.
{
  const a = atlas(); a.api.bigOpen = true;
  a.m.show();
  assert.deepEqual([a.painted, a.hooks.bare], [[], 1], 'bare ground at once, the map is not painted with the coarse one first');
  a.m.draw(); a.m.draw();
  assert.deepEqual([a.painted.length, a.hooks.bare], [0, 3], 'the frames of the game ask again and still wait');
  assert.equal(count(a.log, 'fetch ' + URL_), 1);
  await a.settle();
  assert.deepEqual(a.painted, ['bitmap'], 'one painting, as before bitmaps');
  assert.deepEqual(a.log.slice(-2), ['paint bitmap', 'close'], 'given back as soon as it is painted');
  assert.deepEqual([a.m.state.ground, a.m.state.terrain, a.m.state.loading, a.m.state.holdTo], [null, undefined, null, 0], 'nothing decoded is held');
  assert.equal(a.bigBases.get('seoul').coarse, false);
  assert.equal(count(a.log, 'file seoul-labels.json') + count(a.log, 'file subway-stations.json'), 2);
  a.pass(a.m.HOLD + 5);
  assert.deepEqual(a.painted, ['bitmap'], 'the waiting time running out later changes nothing');
  // Opened again while the painted map is kept (a small window): nothing is fetched, decoded, painted or waited for.
  const before = [a.log.length, a.hooks.bare];
  a.m.show(); await a.settle();
  assert.deepEqual([a.log.length, a.hooks.bare], before, 'a kept map needs no ground');
  // Opened again after the painted map was given up (a large window drops it on closing): the same, and the labels are not fetched again.
  a.bigBases.delete('seoul');
  a.m.show(); await a.settle();
  assert.deepEqual(a.painted, ['bitmap', 'bitmap']);
  assert.deepEqual([count(a.log, 'bitmap'), count(a.log, 'close'), count(a.log, 'file seoul-labels.json')], [2, 2, 1], 'every bitmap is closed, the labels come once');
  // Painted again while open (the window resized, the language changed): nobody waits there, so coarse first, then fine.
  a.bigBases.delete('seoul'); a.m.draw(); await a.settle();
  assert.deepEqual(a.painted.slice(-2), ['coarse', 'bitmap']);
  assert.deepEqual([count(a.log, 'bitmap'), count(a.log, 'close')], [3, 3]);
}
// A picture that takes longer than the wait (the first download): the coarse map after HOLD, the fine one when it is there.
{
  const a = atlas({ slow: true }); a.api.bigOpen = true;
  a.m.show(); await a.settle();
  assert.deepEqual([a.painted, a.hooks.bare], [[], 1]);
  a.pass(a.m.HOLD - 5); a.m.draw();
  assert.deepEqual(a.painted, [], 'still waiting just before the time is up');
  a.pass(10);
  assert.deepEqual(a.painted, ['coarse'], 'then the map comes with the coarse ground');
  assert.equal(count(a.log, 'fetch ' + URL_) + count(a.log, 'img ' + URL_), 0, 'and does not ask a second time while the first is on its way');
  a.release(); await a.settle();
  assert.deepEqual(a.painted, ['coarse', 'bitmap']);
  assert.deepEqual([count(a.log, 'bitmap'), count(a.log, 'close')], [1, 1]);
}
// Closed before the bitmap comes: nobody paints with it, and it is still closed. The same when the map is disposed.
{
  const a = atlas(); a.api.bigOpen = true;
  a.m.show(); a.api.bigOpen = false;
  await a.settle(); a.pass(a.m.HOLD + 5);
  assert.deepEqual(a.painted, []);
  assert.deepEqual([count(a.log, 'bitmap'), count(a.log, 'close'), a.m.state.ground], [1, 1, null], 'not kept for a map that is closed');
  const b = atlas(); b.api.bigOpen = true;
  b.m.show(); b.m.dispose();
  await b.settle(); b.pass(b.m.HOLD + 5);
  assert.deepEqual([count(b.log, 'bitmap'), count(b.log, 'close'), b.hooks.drawn], [1, 1, 0], 'closed, and nothing painted after the end');
}
// The picture does not come at all: the coarse map, and nothing asks in a circle. The next opening tries again.
{
  const a = atlas({ device: { status: 404, undecodable: true } }); a.api.bigOpen = true;
  a.m.show(); await a.settle();
  assert.deepEqual(a.painted, ['coarse'], 'the map is painted once the answer is known');
  assert.equal(count(a.log, 'fetch ' + URL_), 1, 'not asked again and again');
  assert.equal(a.m.state.lost, true);
  assert.equal(a.bigBases.get('seoul').coarse, true);
  a.m.draw(); a.pass(a.m.HOLD + 5); await a.settle();
  assert.equal(count(a.log, 'fetch ' + URL_), 1, 'a kept coarse map is left alone');
  a.m.show(); await a.settle();
  assert.equal(count(a.log, 'fetch ' + URL_), 2, 'opening the map is a new try');
}
// A touch device, or a browser without bitmaps: the element comes, stays, and paints every time, as it always did.
for (const device of [{ coarse: true }, { bitmap: false }, { broken: true }]) {
  const a = atlas({ device }); a.api.bigOpen = true;
  a.m.show(); await a.settle();
  assert.deepEqual(a.painted, ['element'], JSON.stringify(device));
  assert.ok(a.m.state.terrain instanceof a.view.Image && a.m.state.plain === true && !a.log.includes('close'));
  const bare = a.hooks.bare;
  a.bigBases.delete('seoul'); a.m.show(); await a.settle();
  assert.deepEqual([a.painted, a.hooks.bare], [['element', 'element'], bare], 'no waiting once the element is there');
  assert.equal(count(a.log, 'img ' + URL_), 1, 'and it is not fetched again');
}
// The country map has its own picture, the element, and the two do not get in each other's way.
{
  const a = atlas(); a.api.bigOpen = true; a.world.scope = 'region';
  a.regional.requestedSeoul = true; a.m.loadAtlas(true);
  await a.settle();
  assert.ok(a.m.state.terrain instanceof a.view.Image && !a.m.state.plain && a.hooks.region === 1, 'the country map is painted again with its element');
  assert.ok(!a.log.includes('bitmap') && !a.log.includes('fetch ' + URL_) && a.m.state.holdTo === 0, 'no bitmap and no waiting for the country map');
  // The Seoul map after that still gets the bitmap: the element would be decoded on the main thread at this size.
  a.world.scope = 'seoul'; a.m.show(); await a.settle();
  assert.deepEqual(a.painted, ['bitmap']);
  assert.deepEqual([count(a.log, 'bitmap'), count(a.log, 'close')], [1, 1]);
  // The country map asks while the Seoul bitmap is on its way: it is told to ask again, and then gets its element.
  const b = atlas(); b.api.bigOpen = true;
  b.m.show(); b.world.scope = 'region'; b.regional.requestedSeoul = true; b.m.loadAtlas(true);
  assert.equal(count(b.log, 'img ' + URL_), 0, 'one load at a time');
  await b.settle();
  assert.deepEqual([b.regional.requestedSeoul, b.hooks.region, count(b.log, 'close')], [false, 1, 1], 'the bitmap nobody painted is closed, the country map may ask again');
  b.regional.requestedSeoul = true; b.m.loadAtlas(true); await b.settle();
  assert.ok(b.m.state.terrain instanceof b.view.Image && b.hooks.region === 2);
  // A country map whose picture fails is not told to ask again (it would ask with every painting).
  const c = atlas({ device: { undecodable: true } }); c.api.bigOpen = true; c.world.scope = 'region';
  c.regional.requestedSeoul = true; c.m.loadAtlas(true); await c.settle();
  assert.deepEqual([c.regional.requestedSeoul, c.m.state.terrain, c.m.state.lost], [true, undefined, true]);
}
// Labels that do not come do not hold the ground back, and the next opening asks for them again.
{
  const a = atlas({ labels: false }); a.api.bigOpen = true;
  a.m.show(); await a.settle();
  assert.deepEqual(a.painted, ['bitmap']);
  assert.equal(count(a.log, 'close'), 1);
  a.bigBases.delete('seoul'); a.m.show(); await a.settle();
  assert.equal(count(a.log, 'file seoul-labels.json'), 2);
}
// The painters read the size of the grid from the picture, which a bitmap carries like an element.
assert.match(map, /g\.drawImage\(picture,X\(x0-cell\/2\),Z\(z0-cell\/2\),picture\.width\*cell\*scS,picture\.height\*cell\*scS\);\n\s*spend\(\);/);
console.log('[PASS] the ground of the Seoul map is decoded off the main thread, painted once and given back');
