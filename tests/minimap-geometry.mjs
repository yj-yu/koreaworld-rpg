// Keep overview, streamed geometry and annotations on one world projection.
// These recorders observe drawing inputs, including the worker boundary.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { install as installSchedule } from '../public/npc/goal-pin.js';
import { drawExitNumbers } from '../public/app-ext/subway.js';
import { makeMiniBase } from '../src/map-base.js';
import { paintStreets } from '../src/map-ink.js';
import { initTerrainOverview, getTerrainOverview, bounds } from '../src/streamer.js';
import { setSeoulHeroLandmarks } from '../src/districts.js';
import '../scripts/sync-station-anchors.mjs';

const json = (f) => JSON.parse(readFileSync('public/' + f + '.json'));
const m = json('chunks/manifest'),
  cfg = json('data/streamer-shaders').ui.map;
const { origin, terrain } = m;
initTerrainOverview(m.grid, Uint8Array.from(readFileSync('public/' + terrain.overview)).buffer);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b);

class Path {
  lines = [];
  moveTo(x, z) {
    this.lines.push([[x, z]]);
  }
  lineTo(x, z) {
    this.lines.at(-1).push([x, z]);
  }
  closePath() {}
}

class Surface {
  constructor() {
    this.width = this.height = 460;
    this.canvas = this;
    this.events = [];
  }
  addEventListener() {}
  removeEventListener() {}
  getContext() {
    return this;
  }
  createRadialGradient() {
    return { addColorStop() {} };
  }
  createImageData(w, h) {
    return { data: new Uint8ClampedArray(w * h * 4) };
  }
  putImageData() {}
  measureText(v) {
    return { width: Array.from(v).length * 22 };
  }
  strokeText() {}
  fillText(...args) {
    this.events.push(['text', ...args]);
  }
  translate(...args) {
    this.events.push(['origin', ...args]);
  }
  rotate(...args) {
    this.events.push(['angle', ...args]);
  }
  setTransform(...args) {
    this.events.push(['frame', ...args]);
  }
  drawImage(...args) {
    this.events.push(['image', ...args]);
  }
  beginPath() {
    this.path = new Path();
  }
  moveTo(...p) {
    this.path.moveTo(...p);
  }
  lineTo(...p) {
    if (!this.path.lines.length) this.moveTo(...p);
    else this.path.lineTo(...p);
  }
  stroke(p) {
    this.events.push(['stroke', p || this.path, this.lineWidth, this.strokeStyle]);
  }
  fill(p) {
    if (p) this.events.push(['fill', p]);
  }
  arc(...args) {
    this.events.push(['arc', ...args]);
  }
  setLineDash(dash) {
    if (dash.length) this.events.push(['dash', dash]);
  }
  clearRect() {}
  fillRect() {}
  rect() {}
  clip() {}
  save() {}
  restore() {}
  closePath() {}
}
// Words reach the small map as pictures of their own, so record what each one says and its middle.
class MiniMap extends Surface {
  set font(f) {
    assert.fail('a font set on a canvas of the page makes the browser restyle the page: ' + f);
  }
  drawImage(cv, x, y, ...rest) {
    super.drawImage(cv, x, y, ...rest);
    const word = !rest.length && cv.events?.find(([k]) => k === 'text');
    if (word) this.events.push(['text', word[1], x + cv.width / 2, y + cv.height / 2]);
  }
}
const mini = new MiniMap(),
  big = new Surface();
big.style = {};
big.parentElement = { classList: { toggle() {} } };
const elements = {
  mini: { setAttribute(key, value) { this[key] = String(value); } },
  minic: mini,
  bigc: big,
  'map-purpose': {},
  bigmap: {
    style: {},
    classList: { toggle() {} },
    showModal() { this.open = true; },
    close() { this.open = false; },
    querySelector() {
      return {};
    },
  },
};
globalThis.document = {
  fonts: new EventTarget(),
  baseURI: new URL('../public/', import.meta.url).href, // the country map is fetched from there
  exitPointerLock() { this.pointerLockElement = null; },
  createElement: () => new Surface(),
  getElementById: (id) => elements[id] || null,
  querySelectorAll: () => [],
  body: {
    classList: {
      contains() {
        return false;
      },
      remove() {},
      toggle() {},
    },
  },
};
globalThis.window = {};
globalThis.Path2D = Path;

const { makeMap } = await import('../src/map.js');
const ifc = json('data/world-static').heroLandmarks.find((p) => p.id === 'ifc-parc1');
assert.ok(ifc);
setSeoulHeroLandmarks([ifc]);
const x = (ifc.lon - origin.lon) * origin.kx,
  z = (origin.lat - ifc.lat) * origin.kz;
const empty = [],
  streamer = { roadsOfChunk: () => empty, collider: { extra: empty, byChunk: new Map() } };
const map = makeMap({ ...m, places: [], mapRoads: [] }, streamer, cfg);
const grid = getTerrainOverview();
for (const [mode, radius] of [
  ['walk', 185],
  ['drive', 320],
  ['fly', 680],
]) {
  for (const miniUp of [true, false])
    for (const camYaw of [0, 0.6, Math.PI / 2, -1.9]) {
      mini.events.length = 0;
      const pos = { x: x + radius * 0.31, z: z - radius * 0.2 };
      const st = { mode, pos, miniUp, camYaw, yaw: camYaw + Math.PI };
      map.drawMini(st, null, true);
      const ppm = 230 / radius,
        ang = miniUp ? 0 : camYaw,
        oy = !miniUp && mode === 'drive' ? 230 * 0.32 : 0;
      const [, tx, ty] = mini.events.find((a) => a[0] === 'origin');
      close(tx, 230);
      close(ty, 230 + oy);
      close(mini.events.find((a) => a[0] === 'angle')[1], ang);
      const [, tile, ox, oz] = mini.events.find((a) => a[0] === 'image');
      assert.equal(tile.width, grid.nx);
      close(ox + (grid.cell * ppm) / 2, (grid.x0 - pos.x) * ppm);
      close(oz + (grid.cell * ppm) / 2, (grid.z0 - pos.z) * ppm);
      const dx = (x - pos.x) * ppm,
        dz = (z - pos.z) * ppm;
      const dot = mini.events.find((a) => a[0] === 'arc' && a[3] === 8);
      assert.ok(dot, 'no fixed landmark point');
      close(dot[1], tx + dx * Math.cos(ang) - dz * Math.sin(ang));
      close(dot[2], ty + dx * Math.sin(ang) + dz * Math.cos(ang));
    }
}
// Test the actual painted projection. The canvas backing store, display size
// and origin all differ, as on mobile and when switching regions.
{
  const dialog = elements.bigmap, picks = [];
  assert.ok(map.mk('서울역', 'ㅅ ㅇ ㅇ'));
  assert.ok(map.mk('서울역', '서울'));
  assert.ok(map.mk('여의도 IFC', 'ifc'));
  assert.ok(!map.mk('서울역', '강남'));
  const rect = { left: 47.5, top: 96, width: 570, height: 482.625 };
  big.getBoundingClientRect = () => rect;
  big.clientWidth = rect.width;
  big.clientHeight = rect.height;
  const at = (u, v) => ({ clientX: rect.left + rect.width * u, clientY: rect.top + rect.height * v, detail: 1 });
  function tap(p) {
    big.onpointerdown(p);
    big.onclick(p);
  }
  document.pointerLockElement = {};
  map.onPick = (...args) => picks.push(args);
  map.toggleBig({ pos: { x: 0, z: 0 } });
  big.onclick?.(at(0.5, 0.5));
  assert.deepEqual(map.mapPoint(9, 9), [0.5, 0.5], 'the dialog opens before the large map has arrived');
  assert.equal(map.atlas(0, 0), undefined);
  await new Promise(done => map.atlas(0, 0, done));
  assert.equal(picks.length, 0);
  assert.ok(dialog.open && map.bigOpen);
  assert.equal(document.pointerLockElement, null);
  assert.equal(elements.mini['aria-expanded'], 'true');
  const point = at(0.03, 0.07);
  big.onpointerdown(at(0.5, 0.5));
  big.onclick(point);
  assert.equal(picks.length, 0, 'a drag must not choose a place');
  tap(point);
  const b = bounds(), scale = 1520 / Math.max(b.x1 - b.x0, b.z1 - b.z0);
  const [px, pz] = picks.pop();
  close(px, b.x0 + big.width * 0.03 / scale);
  close(pz, b.z0 + big.height * 0.07 / scale);
  // The directional player arrow is drawn around the translated origin.
  const [, playerX, playerZ] = big.events.find(([k]) => k === 'origin');
  close(playerX, -b.x0 * scale);
  close(playerZ, -b.z0 * scale);
  tap(at((playerX + 7) / big.width, playerZ / big.height));
  const [nearX, nearZ] = picks.pop();
  close(nearX, 7 / scale);
  close(nearZ, 0);
  const [, image] = big.events.find(([k]) => k === 'image');
  const [, name, u, v] = image.events.find(([k, label]) => k === 'text' && label.includes(ifc.name.split(',')[0]));
  const label = at((u + 18) / big.width, v / big.height);
  map.addStation({ x: 1, z: 1, name: 'Test', kind: 'station' });
  tap(label);
  const [lx, lz, title] = picks.pop();
  close(lx, x);
  close(lz, z);
  assert.equal(title, name);
  window.__mapHits = [() => ({ x: 5, z: 9, label: 'pin' })];
  tap(label);
  assert.deepEqual(picks.pop().slice(0, 3), [5, 9, 'pin']);
  delete window.__mapHits;
  const route = map.pickDest('Route');
  tap(point);
  assert.deepEqual(await route, { x: px, z: pz, label: '' });
  assert.ok(!dialog.open && !map.bigOpen);
  assert.equal(elements.mini['aria-expanded'], 'false');
  const cancel = map.pickDest('Route');
  dialog.oncancel();
  assert.equal(await cancel, null);
  tap(point);
  assert.equal(picks.length, 0, 'route selection, cancellation and stale clicks never pick a second place');
  map.toggleBig({ pos: { x: 182140, z: 271972 } });
  assert.equal(map.scope, 'korea', 'a player in Busan must be on the opened map');
  map.setScope('seoul');
  assert.equal(map.scope, 'seoul', 'a player can still browse another area');
  map.locate();
  assert.equal(map.scope, 'korea', 'locate returns to the player after browsing a distant area');
  map.toggleBig();
}

// Clear the waypoint chosen in the expanded map test.
map.dest = null;

// At the station centre a player and an identically located landmark used
// to leave no room on any side for the station name.
map.addStation({ kind: 'station', name: '강남', x, z });
mini.events.length = 0;
map.drawMini({ pos: { x, z }, mode: 'walk', camYaw: 0, yaw: Math.PI }, null, true);
assert.ok(mini.events.some(([k, s]) => k === 'text' && s === '강남역'));

// English labels that cannot fit on one line keep both parts of the name.
window.__i18n = { on: true, place: () => "Seoul Nat'l Univ. Venture Town Station" };
let measurements = 0;
const { measureText } = Surface.prototype;
Surface.prototype.measureText = s => { measurements++; return { width: s.length * 16 }; };
mini.events.length = 0;
map.drawMini({ pos:{x,z}, mode:'walk', camYaw:0, yaw:Math.PI }, null, true);
assert.deepEqual(mini.events.filter(([k,s]) => k === 'text' && s !== 'N').map(e => e[1]),
  ["Seoul Nat'l Univ.", 'Venture Town Stn.']);
const initialCount = measurements;
assert.ok(initialCount > 0);
map.drawMini({ pos:{x,z}, mode:'walk', camYaw:.1, yaw:Math.PI }, null, true);
assert.equal(measurements, initialCount, 'panning reuses text widths');
document.body.classList.contains = s => s === 'mb-touch';
map.drawMini({ pos:{x,z}, mode:'walk', camYaw:.2, yaw:Math.PI }, null, true);
assert.ok(measurements > initialCount, 'the touch font is measured separately');
document.body.classList.contains = () => false;
Surface.prototype.measureText = measureText;
delete window.__i18n;

// A rounded distance stays the same across many frames, even when the map rotates.
{
  const measured = [];
  Surface.prototype.measureText = function (s) {
    if (s === '123m' || s === '124m') measured.push(s);
    return measureText.call(this, s);
  };
  map.dest = { x: x+123, z };
  const draw = camYaw => map.drawMini({ pos:{x,z}, mode:'walk', camYaw, yaw:0 }, null, true);
  document.body.classList.contains = s => s === 'mb-touch';
  for (let i=0; i<30; i++) draw(i/10);
  assert.deepEqual(measured, ['123m'], 'one measurement across 30 touch frames');
  map.dest.x++;
  draw(0);
  document.body.classList.contains = () => false;
  draw(0);
  document.fonts.dispatchEvent(new Event('loadingdone'));
  draw(0);
  assert.deepEqual(measured, ['123m','124m','124m','124m'], 'distance, font size and loaded fonts invalidate widths');
  Surface.prototype.measureText = measureText;
  map.dest = null;
}

// All five destinations due north. Include the real schedule layer and
// exercise the car offset. Check actual drawn arrows and distance labels.
{
  const north = (d) => ({ x, z: z - d });
  const life = { pin: { ...north(3200), via: north(550) } };
  installSchedule({ npc: { life } });
  window.__miniLayers = globalThis.__miniLayers;
  map.mission = () => north(990);
  map.phoneGoal = north(1600);
  map.dest = north(2600);
  for (const camYaw of [0, .4, Math.PI, -1.7]) {
    mini.events.length = 0;
    map.drawMini({ pos: { x, z }, mode: 'drive', camYaw, yaw: camYaw + Math.PI }, null, true);
    const rim = mini.events.filter(([k, u, v]) => k === 'origin' && Math.abs(Math.hypot(u-230, v-230)-200)<.01);
    assert.equal(rim.length, 5, 'every destination has an arrow');
    const compass = mini.events.find(([k, s]) => k === 'text' && s === 'N');
    const reserved = [compass.slice(2)];
    for (const [, u, v] of rim) {
      for (const [a, b] of reserved) assert.ok(Math.hypot(u-a, v-b) >= 56);
      reserved.push([u, v]);
    }
    const distances = mini.events.filter(([k, s]) => k === 'text' && /^(550m|3\.2km)$/.test(s));
    assert.equal(distances.length, 2, 'via and final distances');
    const [[, , ax, ay], [, , bx, by]] = distances;
    assert.ok(Math.abs(ax-bx) >= 99 || Math.abs(ay-by) >= 29, 'distance captions do not cover one another');
    for (const [, s, u, v] of distances) {
      const w = mini.measureText(s).width / 2;
      for (const [a, b] of reserved) assert.ok(Math.abs(u-a)>w+18 || Math.abs(v-b)>31, 'distance covers a marker');
    }
  }
  // The phone trip is the second goal in the list. Its next turn and
  // distance stay readable, while the quest and search keep their pins.
  life.pin = null;
  const walk = { pos: { x, z }, mode: 'walk', camYaw: 0, yaw: Math.PI };
  map.phoneGoal = { x:x+74, z };
  const pts = [[x,z], [x,z-46], [x+74,z-46], [x+74,z]];
  map.walkRoute = () => ({pts, i:1});
  map.moving = g => g === map.phoneGoal;
  mini.events.length = 0;
  map.drawMini(walk, null, true);
  const path = mini.events.find(([k, p, , c]) => k === 'stroke' && c === '#2563eb' && p.lines[0]?.length === pts.length);
  assert.ok(path, 'active phone trip draws its route');
  for (const [i,[u,v]] of path[1].lines[0].entries()) {
    close(u, 230 + (pts[i][0]-x)*230/185);
    close(v, 230 + (pts[i][1]-z)*230/185);
  }
  assert.equal(mini.events.some(([k]) => k === 'dash'), false, 'no competing dashed guides');
  assert.ok(mini.events.some(([k,s]) => k === 'text' && s === '74m'));
  const name = mini.events.find(([k,s]) => k === 'text' && s === '강남역');
  assert.ok(name && name[3] > 230, 'the name leaves the northbound turn clear');

  // The place record is still 74 m away. The pedestrian has only 24 m
  // left to the entrance and the active trip keeps the original identity.
  map.phoneGoal.walkTo = { x:x+24, z };
  map.walkRoute = () => ({pts:[[x,z],[x+24,z]], i:1});
  mini.events.length = 0;
  map.drawMini(walk, null, true);
  assert.ok(mini.events.some(([k,s]) => k === 'text' && s === '24m'));
  assert.ok(!mini.events.some(([k,s]) => k === 'text' && s === '74m'));
  delete map.phoneGoal.walkTo;
  map.moving = () => false;
  map.walkRoute = () => null;
  mini.events.length = 0;
  map.drawMini(walk, null, true);
  assert.equal(mini.events.filter(([k]) => k === 'dash').length, 3, 'stopping restores bearings');

  map.mission = () => null;
  map.phoneGoal = map.dest = null;
  const active = new Set();
  mini.parentElement = { classList: {
    contains: k => active.has(k),
    toggle: (k, on) => on ? active.add(k) : active.delete(k),
  }};
  life.pin = north(400);
  map.drawMini({...walk, mode:'drive'}, null, true);
  assert.ok(active.has('tracking'), 'the appointment alone keeps the radar available');
  life.pin = null;
  map.drawMini(walk, null, true);
  assert.ok(!active.has('tracking'), 'no ghost marker after clearing the schedule');
  delete globalThis.__miniLayers;
  delete globalThis.__mapLayers;
  delete window.__miniLayers;
}
map.dispose();

// An entrance's visible number belongs to the rendered canopy, not the
// station centroid or its unadjusted source. Reserve the mission marker.
{
  const g = new Surface(),
    boxes = [[220, 220, 25, 25]];
  const stations = [{ x: 180, z: 250, exitX: 110, exitZ: 137, exits: [[1, 2, 0, '8']] }];
  const exits = [
    { x: 220, z: 220, e: [1, 2, 0, '9'] },
    { x: 312, z: 289, e: [1, 2, 0, '2-1'] },
  ];
  drawExitNumbers(g, (x, z) => [x, z], 230, boxes, false, stations, exits);
  // Each badge is drawn once on a small canvas of its own: the map on the page never sets a font (that makes the browser restyle the page).
  const badges = g.events.filter(([k]) => k === 'image').map(([, b, x, y]) => ({ b, label: b.events.find(([k]) => k === 'text')[1], u: x + b.width / 2, v: y + b.height / 2 }));
  assert.equal(badges.length, 2);
  assert.ok(badges.some(({ label, u, v }) => label === '8' && u === 110 && v === 137));
  assert.ok(badges.some(({ label, u, v }) => label === '2-1' && u === 312 && v === 289));
  assert.ok(!('font' in g) && !g.events.some(([k]) => k === 'text'));
  const again = new Surface();
  drawExitNumbers(again, (x, z) => [x, z], 230, [], false, stations, []);
  assert.equal(again.events.find(([k]) => k === 'image')[1], badges.find(({ label }) => label === '8').b, 'a badge is kept for the next frame');
}

// Record messages before acknowledging them. Driving out of the current
// image, loading a national atlas and evicting a lot must be independent.
const pending = [];
let nap;
const { setTimeout: wait } = globalThis;
globalThis.setTimeout = (f, ms) => (ms === 1e4 ? ((nap = f), 0) : wait(f, ms));
let killed = 0,
  closed = 0;
globalThis.Worker = class {
  postMessage(data) {
    pending.push({
      data,
      finish: () =>
        this.onmessage({
          data: {
            close() {
              closed++;
            },
          },
        }),
    });
  }
  terminate() {
    killed++;
  }
};
globalThis.OffscreenCanvas = Surface;
const row = [
  {
    c: 4,
    w: 7.75,
    pts: [
      [4460, 7575],
      [4470, 7600],
    ],
  },
  {
    c: 7,
    w: 2.3,
    pts: [
      [4500, 7550],
      [4510, 7560],
    ],
  },
];
const lot = { k: 0, pts: [4420, 7580, 4428, 7580, 4428, 7590, 4420, 7590], x0: 4420, z0: 7580, x1: 4428, z1: 7590 };
const props = [{ ...lot, k: undefined, bx: 1 }, lot];
const source = {
  roadsOfChunk(i, j) {
    return i === 8 && j === 15 ? row : empty;
  },
  collider: { extra: [], byChunk: new Map([['8,15', props]]) },
};
const base = makeMiniBase(
  source,
  cfg,
  () => null,
  (x, z) => x < 18000,
  () => {}
);
const local = [1, 16, 4400, 7600, 4420, 7700],
  national = [0, 22, 4300, 7500, 4450, 7650];
base.index([local], 0);
base.index([national], 1);
const view = new Surface();
const draw = (x = 4450, z = 7590) => {
  view.events.length = 0;
  base.paint(view, x, z, 1, 230, false);
};
draw();
assert.equal(pending.length, 1);
assert.ok(
  view.events.some(([k, p]) => k === 'stroke' && p.lines[0][0][0] === -50),
  'first frame has a road'
);
assert.equal(pending[0].data.holes.length, 0, 'known empty cell is not missing');
assert.equal(pending[0].data.overview.size, 0);
const paint = new Surface();
paintStreets(paint, pending[0].data);
const segments = paint.events.filter((a) => a[0] === 'stroke' && a[1]?.lines?.length);
for (const r of row)
  assert.ok(
    segments.some(([, p, w]) => Math.abs(w - r.w) < 1e-5 && JSON.stringify(p.lines[0]) === JSON.stringify(r.pts)),
    'streamed road centre and width ' + r.c
  );
const buildings = paint.events.filter((a) => a[0] === 'fill');
assert.deepEqual(buildings[0][1].lines.flat(2), lot.pts);
pending.shift().finish();
draw(4456, 7589);
const [, image, left, top, w] = view.events.find((a) => a[0] === 'image');
assert.ok(image);
assert.equal(left + w / 2, -6);
assert.equal(top + w / 2, 1);
assert.equal(pending.length, 0, 'no raster rebuild for a short pan');
// Street props come and go in the extra list all the time. Only a landmark in it changes the map.
source.collider.extra = [{ ...lot }, { ...lot, x0: 1 }];
draw(4456, 7589);
source.collider.extra = source.collider.extra.slice(1);
draw(4456, 7589);
assert.equal(pending.length, 0, 'no repaint for boxes the map does not show');
const hall = { ...lot, _landmark: true };
source.collider.extra.push(hall);
draw(4456, 7589);
assert.equal(pending.length, 1, 'a new landmark is painted');
assert.deepEqual([...pending[0].data.tiles.at(-1)].slice(7), hall.pts);
pending.shift().finish();
source.collider.extra = [hall];
draw(4456, 7589);
assert.equal(pending.length, 0);
source.collider.extra = [];
draw(4456, 7589);
assert.equal(pending.length, 1, 'and taken off again');
pending.shift().finish();
source.collider.byChunk.delete('8,15');
draw();
assert.equal(pending.length, 1, 'tile eviction invalidates the cached image');
draw(-4200, 4400);
assert.equal(view.events.filter((a) => a[0] === 'image').length, 0, 'old streets cannot follow a teleport');
pending.shift().finish();
source.roadsOfChunk = () => null;
draw();
const overview = pending[0].data.overview;
assert.ok(overview.has(local) && !overview.has(national));
assert.ok(pending[0].data.holes.length);
pending.shift().finish();
// The painter leaves when no area is asked for, keeps the last picture on the map, and comes back for the next area.
nap();
assert.equal(killed, 1);
draw();
assert.equal(pending.length, 0, 'the last picture is still there');
draw(-4200, 4400);
nap();
assert.equal(killed, 1, 'never while an area is being painted');
pending.shift().finish();
// 1000 km/h with a painter that needs half a second: the picture lies ahead, and the road net is never drawn here again.
{
  const real = performance.now;
  let t = 1e6, done = 0, asked = 0, bare = 0;
  performance.now = () => t;
  source.roadsOfChunk = () => [...empty]; // new streets at every look
  for (let i = 0; i < 300; i++) {
    t += 1000 / 30;
    view.events.length = 0;
    base.paint(view, 4450 - (i * 278) / 30, 7590, .338, 680, true);
    if (i > 30 && !view.events.some((e) => e[0] === 'image')) bare++;
    if (pending.length && !done) { asked++; done = t + 500; }
    if (done && t >= done) { done = 0; pending.shift().finish(); }
  }
  performance.now = real;
  assert.equal(bare, 0, 'frames without the picture');
  assert.ok(asked < 13, 'pictures asked for in 10 s: ' + asked);
}
base.dispose();
assert.equal(killed, 2);
assert.ok(closed >= 6);
console.log(
  '[PASS] Minimap terrain samples, world anchors, 24 camera poses, five goals, route priority, exits, streets, eviction and worker hand-off'
);
