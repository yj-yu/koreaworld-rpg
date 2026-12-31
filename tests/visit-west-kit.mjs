// A small stand-in for the game, so that the places of public/visit/west can be built and played in plain node, and the checks of their shared kit.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from '../src/three-ns.js';   // the shapes the game hands to its visits, not all of three

const PUBLIC = path.join(import.meta.dirname, '../public');
const context = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.window ||= globalThis;
globalThis.document ||= { baseURI: pathToFileURL(PUBLIC + '/').href, createElement: () => ({ width: 0, height: 0, style: {}, append() {}, remove() {}, setAttribute() {}, getContext: () => context }), body: { classList: { contains: () => false }, append() {} }, head: { append() {} }, getElementById: () => null };
globalThis.fetch = async url => { const f = path.join(PUBLIC, String(url)); return { ok: fs.existsSync(f), json: async () => JSON.parse(fs.readFileSync(f, 'utf8')) }; };

const { makeKit } = await import('../public/visit/kit.js');
const world = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'data/world-static.json'), 'utf8')).heroLandmarks;
const metas = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'data/landmarks-meta.json'), 'utf8')).meta;

/** the landmark of the map with the place it has in the game, on flat ground of the given height */
export function landmark(id, y = 0) {
  const w = world.find(l => l.id === id), m = metas.find(l => l.id === id); assert.ok(w && m, `landmark ${id}`);
  return { ...m, x: (w.lon - 126.978) * 88237.38, z: (37.5665 - w.lat) * 110950, y, ry: m.ry || 0, plat: m.plat && [...m.plat] };
}

/** a game with one player. Hands do at once what they are asked to; time passes only through run() */
export function game({ x = 0, z = 0, ground = () => 0, hour = 11, tempC = 3, landmarks = [], won = 1e6 } = {}) {
  const keys = new Set(), said = [], st = { pos: new THREE.Vector3(x, ground(x, z), z), yaw: 0, camYaw: 0, camPitch: .2, mode: 'walk', onGround: true, vy: 0, seat: null }, purse = { won, xp: 0 }, extra = [], carried = [];
  const g = {
    st, keys, hour, THREE, velVec: new THREE.Vector3(), camera: new THREE.PerspectiveCamera(), weather: { liveData: { tempC }, mode: 'clear' }, landmarks: { entries: landmarks }, said, purse, carried,
    heightAt: ground, surfaceAt: (a, b, c = Infinity) => Math.max(ground(a, b), ...landmarks.flatMap(e => (e.plat || []).map(p => floorOf(e, p, a, b))).filter(h => h <= c + 1.2)),
    clockH: () => g.hour, toast: s => said.push(s), getPerson: () => null,
    streamer: { isChunkLoaded: () => true, collider: { extra, addExtra: l => extra.push(...l), roofAt: () => -Infinity } },
    hands: { do: async (name, p, o) => { o?.touch?.({ arg: {} }); return true; }, carry: n => carried.push(n), react: () => true, stop() {} },
    ensureQuests: async () => ({ stats: () => ({ won: purse.won }), addWon: n => { purse.won += n; return true; }, addXp: (n, w = 0) => { purse.xp += n; purse.won += w; } }),
  };
  globalThis.__game = g; globalThis.__god = { s: {}, sv() {} }; return g;
}
function floorOf(e, p, x, z) {
  const lx = x - e.x, lz = z - e.z; let inside = false; for (let i = 0, j = p.pts.length - 1; i < p.pts.length; j = i++) { const [a, b] = p.pts[i], [c, d] = p.pts[j]; if (b > lz !== d > lz && lx < (c - a) * (lz - b) / (d - b) + a) inside = !inside; }
  if (!inside) return -Infinity; const s = p.slope; return e.y + (s ? s[0] + s[1] * (lz + s[2]) + (s[3] || 0) * (lx + (s[4] || 0)) : p.h);
}

let korea = null;
/** what the streamed map has round a point: { buildings, roads } within reach, clear: metres to the nearest wall */
export async function mapped(x, z, reach = 40) {
  if (!korea) {
    const { createKoreaStreamer } = await import('../src/korea-stream.js'), { decodeChunk } = await import('../src/chunk-format.js'); await import('../scripts/lib/world-static.mjs'); await import('../scripts/lib/han-river.mjs');
    const was = globalThis.fetch; globalThis.fetch = async url => { const f = path.join(PUBLIC, String(url).replace(/^\.?\//, '')); if (/^https?:/.test(url) || !fs.existsSync(f)) return new Response(null, { status: 404 }); return new Response(fs.readFileSync(f)); };
    const kr = createKoreaStreamer({ scene: null, manifest: JSON.parse(fs.readFileSync(path.join(PUBLIC, 'chunks/manifest.json'), 'utf8')), assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP; const chunks = new Map();
    korea = async (tx, tz) => { const k = tx + ',' + tz; if (!chunks.has(k)) chunks.set(k, decodeChunk((await kr.buildChunk(tx, tz)).raw)); return chunks.get(k); };
  }
  const pairs = p => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]), to = ([a, b], [c, d]) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return Math.hypot(a + (c - a) * t - x, b + (d - b) * t - z); };
  const buildings = [], roads = []; for (const dx of [-1, 1]) for (const dz of [-1, 1]) { const c = await korea(Math.floor((x + dx * reach) / 500), Math.floor((z + dz * reach) / 500)); for (const b of c.buildings) if (!buildings.includes(b)) buildings.push(b); for (const r of c.roads) if (!roads.includes(r)) roads.push(r); }
  let clear = Infinity, road = Infinity; for (const b of buildings) { const P = pairs(b.pts); let inside = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { clear = Math.min(clear, to(P[i], P[j])); if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) inside = !inside; } if (inside) clear = -1; if (clear < 0) break; }
  for (const r of roads) { const P = pairs(r.pts); for (let i = 1; i < P.length; i++) road = Math.min(road, to(P[i - 1], P[i]) - r.w / 2); }
  return { clear, road, buildings, roads };
}

/** builds a place and lets it run until its mesh is there */
export async function open(id, create) {
  const { WEST } = await import('../public/visit/west/list.js'), row = WEST.find(w => w[0] === id), scene = new THREE.Scene(), warn = console.warn, faults = []; console.warn = (...a) => faults.push(a.map(String).join(' '));
  const place = { id, x: (row[2] - 126.978) * 88237.38, z: (37.5665 - row[1]) * 110950 }, it = create(makeKit({ THREE, scene, place }));
  assert.equal(it.destination(), null, id + ': no target while loading');
  for (let i = 0; i < 200 && !it.mesh && !faults.length; i++) { it.step(.5); await new Promise(r => setTimeout(r, 5)); } console.warn = warn; assert.deepEqual(faults, [], id); assert.ok(it.mesh, `${id}: built`);
  const run = (seconds, dt = 1 / 30) => { for (let t = 0; t < seconds; t += dt) it.step(dt); };
  const offers = () => { const out = [], p = globalThis.__game.st.pos; it.near(p.x, p.z, out); return out.sort((a, b) => a.d - b.d); };
  const press = async words => { const o = offers().find(q => !words || q.label.includes(words)); assert.ok(o, `${id}: no offer "${words}" among ${offers().map(q => q.label)}`); await o.run(); return o; };
  const go = (x, z) => { const g = globalThis.__game; g.st.pos.set(x, g.heightAt(x, z), z); g.st.pos.y = g.surfaceAt(x, z); };
  // A guide must match the first actual E action without changing the visitor.
  const destination = () => {
    const target = it.destination(), out = [];
    assert.ok(target, id + ': missing destination');
    it.near(target.x, target.z, out);
    const [q] = out.sort((a, b) => a.low - b.low || a.d - b.d);
    assert.ok(q && q.d <= q.r, id + ': unreachable destination');
    assert.deepEqual(target, { x: q.x, z: q.z, r: q.r, label: q.label }, id);
    return target;
  };
  destination();
  return { it, scene, run, offers, press, go, place, destination, triangles: it.mesh.geometry.index.count / 3, wait: ms => new Promise(r => setTimeout(r, ms)) };
}

/** what every place has to keep: one mesh, few triangles, nothing left behind, all words in English */
export function sound(v, folder, most = 20000) {
  const meshes = [], missing = []; v.scene.traverse(o => o.isMesh && meshes.push(o)); assert.equal(meshes.length, 1, 'one mesh'); assert.ok(v.triangles < most, `${v.triangles} triangles`);
  const geo = v.it.mesh.geometry, held = [geo.index, ...Object.values(geo.attributes)].reduce((n, a) => n + a.array.byteLength, 0), { width, height } = v.it.mesh.material.map.image, mb = (held + width * height * 4 * 4 / 3) / 1e6; if (process.env.HELD) console.log(folder, mb.toFixed(2), "MB", width, height); assert.ok(mb < 2, `${folder}: ${mb.toFixed(2)} MB on the graphics card`);
  const a = geo.attributes.position.array; assert.ok(a.every(Number.isFinite), 'every corner is a number');
  const en = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'i18n/en.json'), 'utf8')), code = fs.readdirSync(path.join(PUBLIC, 'visit/west', folder)).map(f => fs.readFileSync(path.join(PUBLIC, 'visit/west', folder, f), 'utf8')).join('\n');
  for (const [, text] of code.matchAll(/K\.say\([^'\n]*?'([^']*[가-힣][^']*)'/g)) if (!en[text]) missing.push(text);
  if (process.env.WORDS) console.log(missing.join('\n')); else assert.deepEqual(missing, [], 'English for');
  v.it.dispose(); assert.equal(v.it.destination(), null, folder); let left = 0; v.scene.traverse(o => { left += o.isMesh ? 1 : 0; }); assert.equal(left, 0, 'nothing stays'); assert.equal(globalThis.__game.streamer.collider.extra.length, 0, 'no obstacle stays');
}

if (process.argv[1] === import.meta.filename) {
  const { nthWeekday, lot } = await import('../public/visit/west/kit/calendar.js');
  assert.equal(nthWeekday(2026, 4, 6, -1), 25); assert.equal(nthWeekday(2026, 11, 0, 1), 1); assert.equal(nthWeekday(2026, 12, 6, 4), 26); assert.equal(nthWeekday(2026, 2, 0, -1), 22);
  const lots = Array.from({ length: 4000 }, (_, i) => lot('day ' + i)); assert.ok(Math.abs(lots.reduce((a, b) => a + b) / 4000 - .5) < .02); assert.equal(lot('a'), lot('a')); assert.ok(lots.every(v => v >= 0 && v < 1));
  const { WEST } = await import('../public/visit/west/list.js'); assert.equal(new Set(WEST.map(w => w[0])).size, WEST.length);
  for (const [id, lat, lon, r] of WEST) { assert.ok(lat > 34 && lat < 37.4 && lon > 126 && lon < 128.7 && r > 100 && r < 800, id); assert.ok(fs.existsSync(path.join(PUBLIC, 'visit/west', id, 'index.js')), id); }
  console.log('visit-west-kit ok');
}
