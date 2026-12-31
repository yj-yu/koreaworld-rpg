// 동대문종합시장, 문구완구거리, 신발도매상가 (visit place `market-dongdaemun`): three parts along 800 m of street, each built when somebody comes near and given back when they leave.
//   dongdaemun-toys.js the toy street, dongdaemun-cloth.js the streets round the fabric market, dongdaemun-shoes.js the shoe arcade, dongdaemun-hall.js the inside of the fabric market.
//   Facts, estimates and numbers: dongdaemun-rules.js. Merchants: merchants.js, the same for all markets.
import { merchants } from './merchants.js';
import { holdFloor, strip } from './floor.js';
import { block, solids, nightOf } from '../visit/market-table.js';
import { paint, letGo } from './dongdaemun-art.js';
import { isOpen, along } from './dongdaemun-rules.js';
import * as toys from './dongdaemun-toys.js';
import * as cloth from './dongdaemun-cloth.js';
import * as shoes from './dongdaemun-shoes.js';
const { hypot } = Math, WAKE = 120, SLEEP = 140;
const PARTS = [{ key: 'toys', art: toys, line: [[3057, -617], [3112, -572], [3185, -549], [3255, -535]], hold: [[[[3066, -604], [3112, -572], [3185, -549], [3255, -535]], 7.6]] },
  { key: 'cloth', art: cloth, line: [[2550, -440], [2560, -496], [2628, -496], [2629, -440], [2652, -381], [2700, -384]], hold: [[[[2561, -491], [2626, -494.3]], 3.4], [[[2547.6, -438], [2547.2, -468.6]], 3.4], [[[2572, -378.6], [2704, -387.4]], 3.4]] }, { key: 'shoes', art: shoes, line: [[2835, -389], [3050, -389.5], [3270, -393]], hold: [[[[2835, -390.2], [2949, -390.4], [3066, -391.4], [3190, -393.6], [3271, -394.3]], 3.2]] }];
// what the map paints by itself on our fronts (boards, windows, awnings, bikes) keeps off, up to the top of our boards
const holding = p => { const t = p.hold.map(([line, reach]) => strip(line, reach, 4.7)); return (x, z, h) => t.some(f => f(x, z, h)); };
const away = (pts, x, z) => { let b = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); b = Math.min(b, hypot(x - ax - dx * t, z - az - dz * t)); } return b; };

export function create(K) {
  const U = { glow: { value: 0 } }, live = new Map(); let tick = 0, dead = false;
  const loaded = p => { const S = K.G().streamer; return !S.isChunkLoaded || p.line.every(([x, z]) => S.isChunkLoaded(Math.floor(x / 500), Math.floor(z / 500))); }, day = () => K.kst().getUTCDay();
  // the pavement can come after the place woke: what lies on the ground is laid again once it is there
  const level = p => { const L = along(p.line), n = Math.ceil(L.length / 11), out = []; for (let i = 0; i <= n; i++) { const q = L.at(L.length * i / n); out.push(K.ground(q.x, q.z)); } return out; }, same = (a, b) => a.every((y, i) => Math.abs(y - b[i]) < .015);
  const moved = z => { const now = level(z.p), still = z.last && same(now, z.last); z.last = now; return still && !same(now, z.level); };
  function open(p) {
    const mat = paint(K, p.key, U), base = level(p), made = p.art.build(K), mesh = made.B.mesh(made.name, mat), men = merchants(K, { most: 12, seen: 34, calls: p.art.TALK, prefix: 'dongdaemun-' + p.key });
    mesh.visible = false; mat.userData.ready.then(() => { mesh.visible = true; }, e => { console.warn('dongdaemun picture', p.key, e); if (live.get(p.key) === zone) { close(p.key); tick = 12; } }); /* no goods to see, so nothing to walk into either: tried again later */ K.show(mesh); men.set(made.folk); made.folk.forEach((f, i) => { const q = men.list[i]; if (f.guest || f.trade !== 'cloth' && i % 3) { q.duty = q.col = undefined; q.free = !f.guest; } }); // out in the street most wear a coat, only some an apron
    const free = solids(made.solids.map(s => block(s.pts, s.top))), play = p.art.play?.(K, { ...made, men, open: () => !dead && live.get(p.key) === zone && zone.on && isOpen(p.key, K.hour(), day()) }) || null, zone = { p, mesh, men, free, off: holdFloor(K.scene, holding(p)), play, on: null, level: base, made: { triangles: made.B.triangles, spots: made.spots } };
    return zone;
  }
  function close(key) { const z = live.get(key); if (!z) return; live.delete(key); z.play?.dispose?.(); z.free(); z.off(); z.men.clear(); K.drop(z.mesh); z.mesh.material.dispose(); letGo(key); }
  return {
    get on() {
      const { x, z } = K.G().st.pos;
      return PARTS.some(p => live.has(p.key) && away(p.line, x, z) < WAKE);
    },
    near(x, z, out) { if (K.onFoot()) for (const q of live.values()) q.play?.near?.(x, z, out, q.on); },
    step(dt) {
      if (dead) return;
      if ((tick -= dt) <= 0) {
        tick = .5; const P = K.G().st.pos; U.glow.value = nightOf();
        for (const p of PARTS) { const d = away(p.line, P.x, P.z); if (d < WAKE && !live.has(p.key) && loaded(p)) { live.set(p.key, open(p)); break; } else if (d > SLEEP) close(p.key); }
        for (const [k, q] of live) if (moved(q)) { close(k); break; }
        for (const q of live.values()) { const on = isOpen(q.p.key, K.hour(), day()); if (on !== q.on) { q.on = on; q.mesh.userData.open(on); } }
      }
      for (const q of live.values()) { q.men.step(dt, q.on); q.play?.step?.(dt, q.on); }
    },
    dispose() { dead = true; for (const k of [...live.keys()]) close(k); },
    get parts() { return live; },
  };
}
