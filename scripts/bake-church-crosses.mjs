#!/usr/bin/env node
/**
 * bake-church-crosses.mjs, 교회 건물 옥상에 십자가탑(church-cross.glb)을 굽는다(public/chunks/bake.json, 런타임 JS 0 B).
 *   입력: raw/overture/churches.json (scripts/fetch-overture-churches.py, Overture places 이름이 '교회'로 끝나는 곳, 성당 제외).
 *   건물: 점이 든 청크 건물, 없으면 12 m 안 가장 가까운 건물. 높이 6 m 미만, 80 m 넘는 건물, 넓이 6,000 ㎡ 넘는 건물은 뺀다(상가,업무 고층 안 교회).
 *     같은 건물에는 하나만. 높이 25 m 넘는 건물 안 교회(상가 안 임차)는 옥상 십자가가 드물어 뺀다.
 *   자리: 건물 무게중심, 지붕 높이는 워커 건물 지붕 규칙(꼭짓점 땅 평균과 가운데 땅 중 낮은 것 + h, 가장 높은 땅 + 2.6 이상)과 같게.
 *   방향: 십자가 앞면(로컬 +Z)이 30 m 안 가장 가까운 차도 쪽. 크기: 높이 12 m 미만 건물은 0.8배.
 *   십자가 유무,모양,크기는 추정(estimated), 교회 위치만 Overture 실제 점.
 * 사용: node scripts/bake-church-crosses.mjs [--check] [--stats]
 */
import fs from 'node:fs';
import path from 'node:path';
import { bakeSlot, heightAt } from './bake-props.mjs';
import { decodeChunk } from '../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/overture/churches.json');
if (!fs.existsSync(RAW)) { console.log('[bake-church-crosses] raw/overture/churches.json 없음, python3 scripts/fetch-overture-churches.py 먼저 (건너뜀)'); process.exit(0); }
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const cache = new Map(), chunk = (tx, tz) => {
  const k = tx + '_' + tz;
  if (!cache.has(k)) { const f = path.join(ROOT, `public/chunks/c_${k}.bin`); cache.set(k, fs.existsSync(f) ? decodeChunk(new Uint8Array(fs.readFileSync(f)).buffer) : null); }
  return cache.get(k);
};
const pipF = (x, z, p) => { let c = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segN = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), qx = ax + dx * t, qz = az + dz * t; return [Math.hypot(x - qx, z - qz), qx, qz]; };
const polyD = (x, z, p) => { let d = Infinity; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n; d = Math.min(d, segN(x, z, p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1])[0]); } return d; };
const raw = JSON.parse(fs.readFileSync(RAW, 'utf8')).rows;
const rows = [], used = new Set(), st = {}, inc = k => { st[k] = (st[k] || 0) + 1; };
for (const c of raw) {
  const x = (c.lon - O.lon) * O.kx, z = -(c.lat - O.lat) * O.kz, tx = Math.floor(x / 500), tz = Math.floor(z / 500);
  let best = null, bd = 12;
  const R = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const ch = chunk(tx + a, tz + b); if (!ch) continue;
    ch.roads.forEach(r => R.push(r));
    ch.buildings.forEach((q, i) => { if (q.pts.length < 6) return; const d = pipF(x, z, q.pts) ? 0 : polyD(x, z, q.pts); if (d < bd) { bd = d; best = [q, (tx + a) + '_' + (tz + b) + '_' + i]; } });
  }
  if (!best) { inc('noBuilding'); continue; }
  const [q, key] = best, P = q.pts, n = P.length / 2;
  if (used.has(key)) { inc('dupBuilding'); continue; }
  if (q.h < 6 || q.h > 25) { inc(q.h < 6 ? 'low' : 'tall'); continue; }
  let A = 0, cx = 0, cz = 0, gs = 0, gmax = -Infinity;
  for (let i = 0, j = n - 1; i < n; j = i++) { const cr = P[j * 2] * P[i * 2 + 1] - P[i * 2] * P[j * 2 + 1]; A += cr; cx += (P[j * 2] + P[i * 2]) * cr; cz += (P[j * 2 + 1] + P[i * 2 + 1]) * cr; }
  if (Math.abs(A) < 1) { inc('degenerate'); continue; }
  cx /= 3 * A; cz /= 3 * A; A = Math.abs(A) / 2;
  if (A > 6000) { inc('huge'); continue; }
  if (!pipF(cx, cz, P)) { cx = P.reduce((s, v, i) => i % 2 ? s : s + v, 0) / n; cz = P.reduce((s, v, i) => i % 2 ? s + v : s, 0) / n; if (!pipF(cx, cz, P)) { inc('concave'); continue; } }
  for (let i = 0; i < n; i++) { const g = heightAt(P[i * 2], P[i * 2 + 1]); gs += g; gmax = Math.max(gmax, g); }
  const top = Math.max(Math.min(gs / n, heightAt(cx, cz)) + q.h, gmax + 2.6);
  // 앞면: 30 m 안 가장 가까운 차도(c <= 5) 쪽
  let fx = 0, fz = 1, bdr = 30;
  for (const r of R) { if (r.c > 5) continue; for (let k = 2; k < r.pts.length; k += 2) { const [d, qx, qz] = segN(cx, cz, r.pts[k - 2], r.pts[k - 1], r.pts[k], r.pts[k + 1]); if (d < bdr && d > .1) { bdr = d; fx = (qx - cx) / d; fz = (qz - cz) / d; } } }
  const s = q.h < 12 ? .8 : 1;
  used.add(key); rows.push([cx, top, cz, Math.atan2(fx, fz), s, s, s]); inc('ok');
}
console.log('[bake-church-crosses]', JSON.stringify(st), `십자가 ${rows.length}개`);
if (process.argv.includes('--stats')) process.exit(0);
console.log('[bake-church-crosses]', JSON.stringify(bakeSlot('church-cross', rows) ?? {}));
