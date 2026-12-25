#!/usr/bin/env node
// 거점 건물 맞추기: public/data/bases/<지역>.json(서울은 seoul-bases.json)의 모든 줄 + 손으로 적은 data/base-buildings/<지역>.json
//   → public/data/base-buildings/<지역>.json. 게임은 이것으로 건물을 그린다(public/traffic-ext/base-buildings.js). 적는 법은 data/base-buildings/README.md
// 사용: node scripts/fit-base-buildings.mjs [지역 ...] [--again]   이미 맞춘 줄은 그대로 두고, 자리나 손으로 적은 내용이 바뀐 줄만 다시 고른다. --again은 전부 다시
//       node scripts/fit-base-buildings.mjs --near 이름 지역      둘레 건물 14동의 자리(at에 적을 값), 넓이, 높이. chosen = 지금 고른 건물
//       node scripts/fit-base-buildings.mjs --list [--names] [지역 ...]   종류마다 몇 곳이 어떻게 맞았는지, 사람이 볼 곳
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { REGIONS, KINDS } from '../public/traffic-ext/bases.js';
import { xz, inPoly, segD } from './lib/korea-cells.mjs';
import { FORMS, formOf, area, around, choose, place, frontOf, fetchTiles, distTo, boxMid } from './lib/base-sites.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), args = process.argv.slice(2), AGAIN = args.includes('--again'), LIST = args.includes('--list'), NEAR = args.includes('--near') && args.splice(args.indexOf('--near'), 2)[1], ids = args.filter(a => !a.startsWith('--'));
const ALL = ['seoul', ...REGIONS.map(r => r.id)], read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), has = f => fs.existsSync(path.join(ROOT, f));
for (const id of ids) if (!ALL.includes(id)) { console.error(`${id}: ${ALL.join(', ')}`); process.exit(1); }
const { min, max, round, hypot } = Math, clamp = (v, [a, b]) => max(a, min(b, v));
export const MODES = ['wall', 'new', 'model', 'part'];

if (NEAR) { // 둘레의 건물들: 손으로 적을 at, front를 고를 때
  const id = ids[0] || 'seoul', src = read(id === 'seoul' ? 'public/data/seoul-bases.json' : `public/data/bases/${id}.json`), now = read(`public/data/base-buildings/${id}.json`).rows, O = read('public/chunks/manifest.json').origin;
  for (const k of KINDS) for (const [n, x, z] of src[k]) if (n === NEAR) {
    if (id !== 'seoul') await fetchTiles([[x, z]]);
    const r = now.find(q => q.k === k && q.n === n && q.x === x && q.z === z), ll = (x, z) => `${(O.lat - z / O.kz).toFixed(5)}, ${(O.lon + x / O.kx).toFixed(5)}`, same = P => r?.p && Math.abs(P[0] - r.x - r.p[0]) < .2 && Math.abs(P[1] - r.z - r.p[1]) < .2; console.log(`${k}:${n} at ${ll(x, z)}`);
    for (const b of around(x, z, 95).B.map(b => ({ ...b, d: distTo(x, z, b.P) })).sort((a, b) => a.d - b.d).slice(0, 14)) { const m = b.P.length / 2, cx = b.P.reduce((a, v, i) => a + (i % 2 ? 0 : v), 0) / m, cz = b.P.reduce((a, v, i) => a + (i % 2 ? v : 0), 0) / m; console.log(`  ${same(b.P) ? 'chosen' : '      '} at [${ll(cx, cz)}]  ${round(b.d)} m away, ${round(b.A)} m2, ${b.h?.toFixed(1)} m high${b.est ? ' (guess)' : ''}, kind ${b.k ?? 0}`); }
  }
  process.exit();
}
// 이미 따로 만든 모델이 선 자리(랜드마크)
// 차고 문(4.1 m)과 그 위 간판이 들어가는 소방 건물의 가장 낮은 높이
const LOW = 5.3;
// 규칙이 바뀌기 전에 맞춘 줄: 층이 너무 많은 파출소, 지역대, 추정 경찰서와 문보다 낮은 소방 건물은 다시 맞춘다
function stale(r) { const f = formOf(r.k, r.n, r.form); return r.m === 0 && ((f === 'box' || f === 'post') && r.f > 3 || f === 'hq' && r.est && r.f > FORMS.hq.floors[1] || r.k === 'fire' && r.h < LOW); }
let heroes = null;
const FITS = { fire: /fire-station|소방서|119/, police: /police|경찰서/, box: /지구대|파출소/, hospital: /hospital|medical|snuh|cancer|병원|의료원/ }, bare = s => s.replace(/\s|서울특별시|본관|의과대학|\(.*?\)/g, ''), sameName = (a, b) => (a = bare(a || ''), b = bare(b), a.length > 3 && (a.includes(b) || b.includes(a)));
async function models() {
  if (heroes) return heroes;
  const D = await import('../src/districts.js'), list = [...read('public/data/world-static.json').heroLandmarks];
  for (const m of read('public/data/landmarks-meta.json').meta) if (m.inline && !list.some(l => l.id === m.id)) list.push({ exclusionRadius: 45, ...m });
  D.setSeoulHeroLandmarks(list);
  return heroes = D.SEOUL_HERO_LANDMARKS.map(l => { const ex = D.heroLandmarkExclusion(l, lo => xz(lo, 0)[0], la => xz(0, la)[1]); return { id: l.id, name: l.name, x: ex.x, z: ex.z, r: ex.poly ? 0 : ex.r, poly: ex.poly && [...ex.poly] }; });
}
for (const id of ALL.filter(i => !ids.length || ids.includes(i))) {
  const src = read(id === 'seoul' ? 'public/data/seoul-bases.json' : `public/data/bases/${id}.json`), to = `public/data/base-buildings/${id}.json`, old = has(to) ? read(to) : { rows: [] };
  const hand = has(`data/base-buildings/${id}.json`) ? read(`data/base-buildings/${id}.json`) : { rows: {} }, was = new Map(old.rows.map(r => [`${r.k}:${r.n}:${r.x}:${r.z}`, r])), used = new Set();
  if (LIST) {
    for (const k of KINDS) { const L = old.rows.filter(r => r.k === k), n = m => L.filter(r => r.m === m).length; console.log(`${id} ${k}: ${L.length}, ${MODES.map((m, i) => `${m} ${n(i)}`).join(', ')}, by hand ${L.filter(r => r.q).length}, far ${L.filter(r => r.d > 25).length}`); }
    if (args.includes('--names')) for (const r of old.rows) { const why = [r.m === 4 && 'no building', r.m === 3 && 'only the ground floor of a bigger building', r.m === 1 && 'new building on free ground (size and place are guesses)', r.m === 0 && r.d > 25 && `the building is ${r.d} m from the point`, r.m < 2 && !r.r && 'no road in front of the chosen wall'].filter(Boolean); if (why.length && !r.q) console.log(`  ${r.k}:${r.n}@${r.x},${r.z}: ${why.join(', ')}`); }
    continue;
  }
  const todo = [], rows = [], H = await models();
  for (const kind of KINDS) for (const [n, x, z, grade] of src[kind]) {
    const key = `${kind}:${n}`, h = hand.rows[`${key}@${x},${z}`] || hand.rows[key]; if (h) used.add(hand.rows[key] ? key : `${key}@${x},${z}`);
    const q = h && createHash('sha1').update(JSON.stringify(h) + (h.floors ? 2 : '')).digest('hex').slice(0, 6), w = was.get(`${kind}:${n}:${x}:${z}`), row = { k: kind, n, x, z };
    rows.push(row);
    if (w && !AGAIN && w.q === q && (id === 'seoul' || q || !stale(w))) Object.assign(row, w); else todo.push([row, h, q, grade]);
  }
  for (const k of Object.keys(hand.rows)) if (!used.has(k)) { console.error(`data/base-buildings/${id}.json: ${k} is not in the list of bases`); process.exitCode = 1; }
  if (id !== 'seoul' && todo.length) await fetchTiles(todo.flatMap(([r, h]) => [[r.x, r.z], ...(h?.at ? [xz(h.at[1], h.at[0])] : [])]));
  const taken = rows.filter(r => r.p).map(centre);
  for (const [row, h = {}, q, grade] of todo) {
    const form = formOf(row.k, row.n, h.form), F = FORMS[form], at = h.at ? xz(h.at[1], h.at[0]) : [row.x, row.z], b = { x: at[0], z: at[1] };
    if (q) row.q = q;
    const near = H.filter(l => hypot(l.x - b.x, l.z - b.z) < 420), hero = h.model ? H.find(l => l.id === h.model) : near.find(l => FITS[row.k].test(l.id + l.name) && (sameName(l.name, row.n) || (l.poly ? distTo(b.x, b.z, l.poly) < 12 : hypot(l.x - b.x, l.z - b.z) < l.r + 15)));
    if (h.model && !hero) { console.error(`${row.n}: no landmark ${h.model}`); process.exitCode = 1; }
    if (hero && !h.build && h.model !== null) { row.m = 2; row.id = hero.id; row.c = [round(hero.x - b.x), round(hero.z - b.z)]; continue; }
    let ctx = around(b.x, b.z, 95); block(ctx, near); let P, k = 0, est = true, height = 0, m = 0, d = 0, cell;
    if (h.lot && !ctx.seoul && (h.outline || h.build || h.at)) { // 지도의 "건물"이 터 전체의 윤곽이다: 빼고 그 안에 새로 짓는다
      const L = ctx.B.filter(o => !o.hero && distTo(b.x, b.z, o.P) < 25).sort((a, c) => c.A - a.A)[0]; if (!L) { console.error(`${row.n}: no lot here`); process.exitCode = 1; } else { row.lot = boxAt(L.P, row); ctx.B = ctx.B.filter(o => o !== L); }
    } else if (h.lot) { console.error(`${row.n}: lot needs outline, build or at, and does not work in Seoul`); process.exitCode = 1; }
    if (h.outline) { P = h.outline.flatMap(([la, lo]) => xz(lo, la)); m = 1; }
    else {
      const c = h.build ? null : choose(b, form, ctx, taken), ok = c && (h.at ? c.d < 30 : c.c < (c.d < 12 ? 24 : 34));
      if (ok) { P = c.b.P; ({ k, est, h: height, s: cell } = c.b); d = c.d; }
      else {
        const inside = ctx.B.filter(o => !o.hero && distTo(b.x, b.z, o.P) < (ctx.seoul ? 45 : 2)).sort((a, c) => distTo(b.x, b.z, a.P) - distTo(b.x, b.z, c.P))[0], big = inside && inside.A > F.size[1] && inside.k !== 1;
        const fresh = (h.build || !ctx.seoul && !big) && (place(b, form, ctx, Array.isArray(h.build) ? h.build : null) || !h.lot && place(b, form, block(ctx = around(b.x, b.z, 220), near), null, 200));
        if (fresh) { P = fresh.P; m = 1; d = fresh.d; } else if (inside) { P = inside.P; ({ k, est, h: height } = inside); m = 3; } else { row.m = 4; console.log(`${id} ${row.n}: no building and no free ground`); continue; }
      }
      if (!m && abs2(P) > F.size[1] && form !== 'er' && form !== 'hq') m = 3;
    }
    // 지도에 윤곽 두 개가 겹친 곳: 고른 건물이 더 높은 건물에 반 넘게 묻히면 그 건물을 고르고, 낮은 쪽은 뺀다
    if (!ctx.seoul && m !== 3) {
      const over = Q => ctx.B.filter(o => !o.hero && o.P !== Q && covered(Q, o.P) > .5), top = m === 0 && !q && over(P).filter(o => !o.est && (o.h > height + .5 || o.A >= 4 * abs2(P))).sort((a, c) => c.h - a.h)[0];
      if (top) { P = top.P; ({ k, est, h: height } = top); if (top.A > F.size[1] && form !== 'er' && form !== 'hq') m = 3; }
      if (m !== 3) for (const o of over(P)) if (o.A < 4 * abs2(P)) (row.lot ||= []).push(...boxAt(o.P, row)); else console.error(`${id} ${row.n}: inside a building of ${round(o.A)} m2`);
    }
    if (m !== 1) P = tidy(P);
    const f = frontOf(P, ctx, form, h.front ?? null); if (!f) { row.m = 4; console.log(`${id} ${row.n}: no wall`); continue; }
    // 층: 손으로 적은 값 > 자료의 실제 높이 > 갈래의 보통 층수. 추정 높이는 갈래의 보통 범위 안으로
    const n0 = m === 1 ? (form === 'er' ? [0, 11, 8, 6, 4][grade] || 5 : F.build[2]) : round(height / F.fh), most = ctx.seoul ? [F.floors[0], 40] : form === 'box' ? [1, est && abs2(P) >= 90 ? 2 : 3] : form === 'post' ? [1, 3] : est ? F.floors : [F.floors[0], 40], fl = h.floors || (m === 3 ? max(1, n0) : clamp(n0, most)); // 지구대와 파출소는 거의 2층이고 좁은 터만 3층이다(추정)
    row.m = m; row.f = fl; row.h = round((h.height || (h.floors || m === 1 || m !== 3 && fl !== n0 ? fl * F.fh + .9 : height)) * 10) / 10; if (!h.height && row.k === 'fire' && m === 0) row.h = max(LOW, row.h); row.e = f.i;
    row.p = tidy(P).map((v, i) => round((v - (i % 2 ? row.z : row.x)) * 10) / 10); row.r = f.d; if (d > 0) row.d = round(d); if (cell && m === 0) row.s = cell; if (ctx.seoul && m === 1) { const X = P.filter((_, i) => !(i & 1)), Z = P.filter((_, i) => i & 1); row.s = [Math.floor((min(...X) + max(...X)) / 1000), Math.floor((min(...Z) + max(...Z)) / 1000)]; } if (est || m === 1 || fl !== n0) row.est = 1;
    for (const s of ['wall', 'band', 'style', 'bays', 'sign', 'door', 'tower', 'text', 'form']) if (h[s] !== undefined) row[s] = h[s];
    taken.push(centre(row));
  }
  const out = `{"note":"scripts/fit-base-buildings.mjs","license":${JSON.stringify(src.license)},"rows":[\n${rows.map(r => JSON.stringify(r)).join(',\n')}\n]}\n`;
  fs.writeFileSync(path.join(ROOT, to), out);
  console.log(`${id}: ${rows.length} rows, fitted ${todo.length}, ${MODES.map((t, i) => `${t} ${rows.filter(r => r.m === i).length}`).join(', ')}, none ${rows.filter(r => r.m === 4).length}, ${out.length} B`);
}
// 다른 모델이 선 자리는 고르지도, 새로 짓지도 않는다
function block(ctx, near) { for (const l of near) { const P = l.poly || Array.from({ length: 12 }, (_, i) => [l.x + Math.cos(i / 6 * Math.PI) * l.r, l.z + Math.sin(i / 6 * Math.PI) * l.r]).flat(); ctx.B = ctx.B.filter(q => !inPoly(q.P[0], q.P[1], P)); ctx.B.push({ P, k: 1, h: 999, A: 1e9, hero: true }); } return ctx; }
// 거의 한 직선인 꼭짓점을 뺀다(0.2 m)
function tidy(P) { P = [...P]; for (let i = 0; P.length > 8 && i < P.length;) { const n = P.length, a = (i + n - 2) % n, b = (i + 2) % n; if (segD(P[i], P[i + 1], P[a], P[a + 1], P[b], P[b + 1]) < .2) P.splice(i, 2); else i += 2; } return P; }
function boxAt(P, row) { const X = P.filter((_, i) => !(i & 1)), Z = P.filter((_, i) => i & 1); return [min(...X) - row.x, min(...Z) - row.z, max(...X) - row.x, max(...Z) - row.z].map(v => round(v * 10) / 10); }
// P에서 Q에 덮인 넓이의 몫
function covered(P, Q) { const [x0, z0, x1, z1] = boxAt(P, { x: 0, z: 0 }); let n = 0, c = 0; for (let i = 1; i < 15; i++) for (let j = 1; j < 15; j++) { const x = x0 + (x1 - x0) * i / 15, z = z0 + (z1 - z0) * j / 15; if (inPoly(x, z, P)) { n++; if (inPoly(x, z, Q)) c++; } } return n ? c / n : 0; }
function centre(r) { const c = boxMid(r.p); return [r.x + c[0], r.z + c[1]]; }
function abs2(P) { return Math.abs(area(P)); }
