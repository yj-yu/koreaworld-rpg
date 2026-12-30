// Real parking lots outside Seoul in play (data/parking-std tiles, national parking standard data, KOGL Type 1). Loaded by
// traffic-ext/parked-spots.js the first time such a tile is near the player, never at boot. It adds no mesh: the parked vehicle pool
// draws the cars, and the fee board is one more entry of the E prompt (interact/city-interact.js providers).
//   real: where a lot is, its name, bay count, hours and tariff. ESTIMATED: where its cars stand and how full it is
//   (parking-lots-core.js fillShare; the pool shows a few dozen cars at most, whatever the bay count).
// Tiles are the DataViews the parked pool already fetched; decoded lots hang on them by WeakMap and go when the tile goes.
import { decodeLots, TILE, boardNear, lotCandidates } from './parking-lots-tile.js';
import { dayType, fillShare, lotNear, boardOf } from './parking-lots-core.js';
import { holidayOf } from '../lib/kr-holidays.js';
import { gameNow } from '../lib/game-day.js';

const DIR = 'parking-std', decoded = new WeakMap(), live = new Map();
let type = 0, asked = false;
const lotsOf = (view, X, Z) => { let d = decoded.get(view); if (d === undefined) { try { d = decodeLots(view, X, Z); } catch { d = null; } decoded.set(view, d); } return d; };
const today = () => {
  const wd = globalThis.__game?.weekday;
  if (Number.isInteger(wd)) return dayType(wd, false); // fixed day, as in shop-hours.js
  const t = gameNow();
  return dayType(new Date(t + 324e5).getUTCDay(), !!holidayOf(t));
};
// The UI installs a function. A numeric clock is also used by offline simulations.
function minuteNow() {
  const g = globalThis.__game;
  const clock = typeof g?.clockH === 'function' ? g.clockH() : g?.clockH;
  const h = Number.isFinite(clock) && clock >= 0 ? clock : g?.hour;
  return Number.isFinite(h) && h >= 0 ? Math.floor(h % 24 * 60 + 1e-9) % 1440 : Math.floor((Date.now() + 324e5) / 6e4) % 1440;
}

/** once per refresh of the parked pool: today's kind of day, the fee board provider, and tiles more than one tile away let go */
export function begin(C) {
  type = today();
  if (!asked && globalThis.__game?.interact?.register) { asked = true; globalThis.__game.interact.register({ near: prompt }); }
  const X = Math.floor(C.px / TILE), Z = Math.floor(C.pz / TILE);
  for (const [k, t] of live) if (Math.abs(t.X - X) > 1 || Math.abs(t.Z - Z) > 1) { live.delete(k); C.pkT.delete(DIR + k); }
}
/** a tile of the parked pool that is near the player now: its lots become known (fee board, override) until the player moves on */
export function tile(view, X, Z) { const d = lotsOf(view, X, Z); if (d) live.set(X + ',' + Z, { X, Z, view, n: d.n, lots: d.lots }); }
/** does stall i of that tile hold a car now: a stable draw per stall against the lot's estimated fill for the hour */
export function keep(view, X, Z, i, x, z, C) {
  const d = lotsOf(view, X, Z), lot = d?.lots[d.lotOf[i]];
  return !!lot && C.hashSeed(Math.round(x * 4) + 3, Math.round(z * 4) + 17) < fillShare(lot, C.hr, type);
}
function around(x, z, radius) {
  const out = [];
  for (const t of live.values()) {
    const ox = t.X * TILE, oz = t.Z * TILE;
    if (x < ox - radius || x > ox + TILE + radius ||
        z < oz - radius || z > oz + TILE + radius) continue;
    out.push(...lotCandidates(t.lots, x, z, radius));
  }
  return out;
}
/**
 * The real record overrides the roadside estimate (parking-kr candidates, c[7] without c[9]) around it:
 * a roadside car within 3 m of a real lot's car goes, and roadside cars within 25 m of a real on street lot follow that lot's hours.
 */
export function override(best, C) {
  const G = new Map(), key = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4);
  for (const a of best) for (const c of a) if (c[9]) { const k = key(c[1], c[2]); (G.get(k) || G.set(k, []).get(k)).push(c); }
  const lots = around(C.px, C.pz, 170 + 25).filter(l => l.type === 'onstreet');
  if (!G.size && !lots.length) return;
  const onReal = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of G.get((Math.floor(x / 4) + a) + ',' + (Math.floor(z / 4) + b)) || []) if ((s[1] - x) ** 2 + (s[2] - z) ** 2 < 9) return true; return false; };
  for (let j = 0; j < best.length; j++) best[j] = best[j].filter(c => {
    if (!c[7] || c[9]) return true;
    if (onReal(c[1], c[2])) return false;
    const hit = lotNear(lots, c[1], c[2], 25);
    return !hit || C.hashSeed(Math.round(c[1] * 4) + 3, Math.round(c[2] * 4) + 17) < fillShare(hit.lot, C.hr, type);
  });
}
/** the real lot whose point is within r m of x, z (default 12): { lot, d } or null. Only tiles near the player are known */
export const near = (x, z, r = 12) => lotNear(around(x, z, r ?? 25), x, z, r);

const tr = (s, o = {}) => { const t = s.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m); return globalThis.__i18n?.tr?.(t) ?? t; };
const hm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
/** the fee board of a lot in words: bays, today's hours, tariff, what an hour costs */
export function boardText(lot, minute = minuteNow(), kind = today()) {
  const b = boardOf(lot, minute, kind), out = [tr('주차 {n}대', { n: b.spots })];
  out.push(!b.hours ? tr('오늘은 운영하지 않음') : b.allDay ? tr('24시간 운영') : tr('오늘 운영 {a} ~ {b}', { a: hm(b.hours[0]), b: hm(b.hours[1]) }));
  if (b.hours && !b.allDay) out.push(b.open ? tr('지금 운영 중') : tr('지금은 운영 시간이 아님'));
  if (b.fee === 'free') out.push(tr('주차 요금 무료'));
  else {
    if (b.base) out.push(tr('기본 {m}분 {w}원', { m: b.base[0], w: b.base[1] }));
    if (b.add) out.push(tr('추가 {m}분마다 {w}원', { m: b.add[0], w: b.add[1] }));
    if (b.day) out.push(tr('1일 주차권 {w}원', { w: b.day }));
    if (b.month) out.push(tr('월 정기권 {w}원', { w: b.month }));
    out.push(!b.hour ? tr('요금표 없음') : tr(b.hour.est ? '1시간 주차 약 {w}원' : '1시간 주차 {w}원', { w: b.hour.won }));
  }
  return '🅿️ ' + (globalThis.__i18n?.tr?.(lot.name) ?? lot.name) + ': ' + out.join(', ');
}
// E reads the nearest fee board from its recorded point or from a bay in the game.
function prompt(x, z, out) {
  const hit = boardNear(live.values(), x, z); if (!hit) return;
  const { lot } = hit;
  out.push({ kind: 'parkboard', x: hit.x, z: hit.z, d: hit.d, r: hit.r, low: 1, icon: '🅿️', name: lot.name, label: tr('{name} 요금 안내', { name: lot.name }), run: () => { globalThis.__game?.toast?.(boardText(lot)); return Promise.resolve(true); } });
}
