#!/usr/bin/env node
// Districts of Daejeon from the building code of yj-yu/kaist-rpg (daejeon-*.js), where every building was written by hand after
// street-level pictures: masses, floors, rhythm of the windows, awnings and roofs.
//
//   git clone https://github.com/yj-yu/kaist-rpg ../kaist-rpg
//   node scripts/gen-daejeon-districts.mjs ../kaist-rpg
//   node scripts/regional-landmarks/register-reusable.mjs scripts/regional-landmarks/reusable/daejeon-districts.json
//
// Like the KAIST campus (scripts/gen-kaist-campus.mjs) each district is one GLB with a node for each building, all of one material,
// drawn together by public/app-ext/campus-draw.js. From afar a row of windows is one band of their mean colour (`nearStart`).
// Outlines are those of the map (VWorld, OpenStreetMap). Heights, depths and colours are estimates read by eye. No lettering.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { TILE, addBuilding, closedHeight, lit, slug, startCampus, writeCampus } from './gen-kaist-campus.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SRC = path.resolve(process.argv[2] || '../kaist-rpg');
const git = (...a) => execFileSync('git', ['-C', SRC, ...a], { maxBuffer: 1 << 28 });
const FILES = ['models', 'dunsan', 'seogu', 'seodaejeon', 'donggu', 'yuseong', 'noeun', 'gwanpyeong', 'doryong', 'daedeok', 'southwest'];
const LON = 127.361, LAT = 36.37, KX = 111320 * Math.cos(LAT * Math.PI / 180), KZ = 110574, SKIRT = 3, FLOOR = 3.8;
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const r2 = v => Math.round(v * 100) / 100, linear = c => c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;

// [id, Korean, English, gu, middle (latitude, longitude), radius in metres]
const DISTRICTS = [
  ['dunsan', '대전 둔산 도심', 'Dunsan, Daejeon', '대전 서구', 36.3535, 127.3845, 1500],
  ['expo', '대전 엑스포과학공원 일대', 'Expo Science Park, Daejeon', '대전 유성구', 36.3755, 127.386, 1300],
  ['yuseong', '대전 유성온천', 'Yuseong Hot Springs, Daejeon', '대전 유성구', 36.3545, 127.343, 1500],
  ['hannam', '한남대학교와 오정동', 'Hannam University and Ojeong-dong', '대전 대덕구', 36.3545, 127.4215, 1500],
  ['woosong', '우송대학교와 대전대학교', 'Woosong and Daejeon Universities', '대전 동구', 36.3360, 127.4500, 1900],
  ['seodaejeon', '대전 서대전과 부사동', 'Seodaejeon and Busa-dong, Daejeon', '대전 중구', 36.3190, 127.4180, 1900],
  ['techno', '대전 테크노밸리', 'Daedeok Techno Valley, Daejeon', '대전 유성구', 36.4250, 127.3950, 1700],
  ['chimsin', '침례신학대학교', 'Korea Baptist Theological University', '대전 유성구', 36.3860, 127.3240, 1500],
  ['gwanjeo', '대전 관저동과 가수원동', 'Gwanjeo-dong and Gasuwon-dong, Daejeon', '대전 서구', 36.3040, 127.3400, 1700],
];
const EN_GU = { '대전 서구': 'Seo-gu, Daejeon', '대전 유성구': 'Yuseong-gu, Daejeon', '대전 대덕구': 'Daedeok-gu, Daejeon', '대전 동구': 'Dong-gu, Daejeon', '대전 중구': 'Jung-gu, Daejeon' };

function source() {
  const w = { console: { warn: (...a) => { console.warn(...a.map(v => v?.message || v)); }, log() {} }, location: { search: '' }, addEventListener() {}, setTimeout() {}, document: { addEventListener() {} }, THREE };
  w.window = w.self = w.globalThis = w; vm.createContext(w);
  for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(SRC, `daejeon-${f}.js`), 'utf8'), w, { filename: f });
  w.KaistDaejeonModels.find({ id: '' }); // take what waits in the queue
  return w.KaistDaejeonModels;
}
const project = ([la, lo]) => [(lo - LON) * KX, (LAT - la) * KZ];
const lonlat = (x, z) => [LON + x / KX, LAT - z / KZ];
const inside = ([x, z], R) => { let hit = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const a = R[j], b = R[i]; if (a[1] > z !== b[1] > z && x < a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) hit = !hit; } return hit; };
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

// Elevation of the game (Terrarium) on a 48 m grid, for the static height of each place. On screen a building stands on the terrain.
function elevation() {
  const b = zlib.gunzipSync(git('show', 'HEAD:content/city/daejeon-dem.bin.gz')), cols = b.readUInt16LE(6), rows = b.readUInt16LE(8), step = b.readUInt16LE(10), x0 = b.readInt32LE(12), z0 = b.readInt32LE(16);
  const at = (i, j) => b.readInt16LE(36 + (j * cols + i) * 2) / 10;
  return { cols, rows, step, x0, z0, at: (x, z) => { const u = (x - x0) / step, v = (z - z0) / step, i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - c) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * c; } };
}

// ---------- one building ----------
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a);
const glassy = ([r, g, b]) => b >= r - .02 && b > .16 && r < .62 && Math.max(r, g, b) - Math.min(r, g, b) > .025 || Math.max(r, g, b) < .36 && b >= r - .01;
const wallKind = ([r, g, b]) => r > g * 1.22 && r > b * 1.35 ? 'brick' : Math.max(r, g, b) > .8 ? 'panel' : 'stone';

function build(M, b) {
  const points = [], out = { index: [], vertex: (x, y, z, nx, ny, nz, c) => points.push({ p: [x, y, z], n: [nx, ny, nz], c }) - 1 };
  const top = M.build(b, { out, p: b.p, grade: 0, base: -SKIRT, detail: true, hAt: () => 0 });
  if (!top) return null;
  // Back to the polygons they were written as: a fan around its first point.
  const polys = [];
  for (let i = 0; i < out.index.length; i += 3) {
    const [f, c, a] = out.index.slice(i, i + 3), last = polys.at(-1);
    if (last && last.f === f && last.k.at(-1) === a) last.k.push(c); else polys.push({ f, k: [f, a, c] });
  }
  const faces = polys.map(({ k }) => {
    const v = k.map(i => points[i]), c = [v[0].c.r, v[0].c.g, v[0].c.b], n = v[0].n, P = v.map(q => q.p);
    const along = [-n[2], 0, n[0]], y0 = Math.min(...P.map(q => q[1])), y1 = Math.max(...P.map(q => q[1])), s = P.map(q => dot(q, along));
    return { P, n, c, y0, y1, s0: Math.min(...s), s1: Math.max(...s), d: dot(P[0], n), along, upright: Math.abs(n[1]) < .1 && P.length === 4 };
  });
  const tris = [], tint = c => c.map(linear), cover = {};
  const put = (P, n, c, uv, kind, more) => { for (let i = 2; i < P.length; i++) { const k = [0, i - 1, i]; tris.push({ p: k.map(j => P[j]), n: [n, n, n], c: [c, c, c], uv: uv ? k.map(j => uv[j]) : [[0, 0], [0, 0], [0, 0]], kind, on: false, ...more }); } };
  const sheet = (f, s0, s1, y0, y1) => { const e = f.along, base = f.n.map(v => v * f.d); return [[s0, y0], [s1, y0], [s1, y1], [s0, y1]].map(([s, y]) => [base[0] + e[0] * s, y, base[2] + e[2] * s]); };
  const rows = new Map(); let panes = 0;
  for (const f of faces) {
    const w = f.s1 - f.s0, h = f.y1 - f.y0, glass = f.upright && Math.abs(f.n[1]) < .01 && h > .5 && w > .35 && glassy(f.c);
    if (!glass) {
      const kind = f.upright && f.y0 > -SKIRT + .1 && w * h > 6 ? wallKind(f.c) : 'plain';
      if (kind !== 'plain') cover[kind] = (cover[kind] || 0) + w * h;
      put(f.P, f.n, tint(f.c), kind !== 'plain' && f.P.map(q => [dot(q, f.along) - f.s0, q[1] - f.y0]), kind); continue;
    }
    if (w * h < 26 && w < 9) { // a window. Those of one row and size share a band
      panes++;
      const key = [...f.n.map(v => v.toFixed(2)), f.d.toFixed(1), f.y0.toFixed(1), f.y1.toFixed(1), ...f.c.map(v => v.toFixed(2)), w.toFixed(1)].join();
      if (!rows.has(key)) rows.set(key, []); rows.get(key).push(f); continue;
    }
    // A sheet of glass: rooms that are lit or dark as a whole nearby, one face from afar.
    const nu = Math.max(1, Math.min(12, Math.round(w / 5))), nv = Math.max(1, Math.min(24, Math.round(h / FLOOR)));
    if (nu * nv > 1 && nu * nv < 170) {
      put(sheet(f, f.s0, f.s1, f.y0, f.y1), f.n, tint(f.c), null, 'glass', { far: true });
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = sheet(f, f.s0 + w * i / nu, f.s0 + w * (i + 1) / nu, f.y0 + h * j / nv, f.y0 + h * (j + 1) / nv); panes++; put(q, f.n, tint(f.c), null, 'glass', { near: true, on: lit(q[0].map((v, k) => (v + q[2][k]) / 2)) }); }
    } else put(f.P, f.n, tint(f.c), null, 'glass');
  }
  for (const row of rows.values()) {
    row.sort((a, c) => a.s0 - c.s0);
    for (let i = 0; i < row.length;) {
      let k = i + 1; while (k < row.length && row[k].s0 - row[k - 1].s1 < 4.5) k++;
      const set = row.slice(i, k), one = set.length < 3;
      for (const f of set) put(f.P, f.n, tint(f.c), null, 'glass', { near: !one, on: lit(f.P[0].map((v, j) => (v + f.P[2][j]) / 2)) });
      if (!one) {
        // The band lets as much of the wall through as there is between its windows: it is lower by that share.
        const f = set[0], s0 = f.s0, s1 = set.at(-1).s1, full = set.reduce((s, q) => s + q.s1 - q.s0, 0) / (s1 - s0), h = (f.y1 - f.y0) * full, m = (f.y0 + f.y1) / 2;
        put(sheet(f, s0, s1, m - h / 2, m + h / 2), f.n, tint(f.c), null, 'glass', { far: true });
      }
      i = k;
    }
  }
  return { tris, top, panes, skin: Object.entries(cover).sort((a, c) => c[1] - a[1])[0]?.[0] || null };
}

async function main() {
  const M = source(), dem = elevation(), found = new Map();
  const tiles = new Set(), size = 500;
  for (const m of Object.values(M.models)) if (m.at) { const [x, z] = project(m.at); for (const a of [-60, 0, 60]) for (const c of [-60, 0, 60]) tiles.add(`${Math.floor((x + a) / size)}_${Math.floor((z + c) / size)}`); }
  for (const t of [...tiles].sort()) {
    let raw; try { raw = JSON.parse(git('show', `HEAD:content/daejeon/tiles/${t}.json`)); } catch { continue; }
    const [tx, tz] = t.split('_').map(Number);
    for (const b of [...raw.b.filter(b => !M.cleared(b)), ...M.extras(tx, tz, size)]) { const m = M.find(b); if (m?.build && !found.has(b.id)) found.set(b.id, { b, m }); }
  }
  // What has a model of its own in the game stays as it is.
  const others = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')).heroLandmarks.filter(h => !h.id.startsWith('daejeon-d-') && Math.abs(h.lat - LAT) < .2 && Math.abs(h.lon - LON) < .2)
    .map(h => ({ at: project([h.lat, h.lon]), r: h.exclusionRadius || 0, ring: h.exclusionPoly?.map(project) }));
  const taken = p => { const c = [0, 1].map(k => p.reduce((s, q) => s + q[k], 0) / p.length); return others.some(o => inside(o.at, p) || o.ring && (inside(c, o.ring) || o.ring.some(q => inside(q, p)) || p.some(q => inside(q, o.ring))) || !o.ring && p.some(q => Math.hypot(q[0] - o.at[0], q[1] - o.at[1]) < o.r)); };
  const count = new Map(); for (const { m } of found.values()) count.set(m.name, (count.get(m.name) || 0) + 1);
  const landmarks = [], archetypes = [], ids = new Set(), left = [];
  for (const [did, ko, en, gu, lat0, lon0, R] of DISTRICTS) {
    const [mx, mz] = project([lat0, lon0]), built = [];
    for (const [key, { b, m }] of found) {
      const p = b.p.slice(), xs = p.map(q => q[0]), zs = p.map(q => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
      if (Math.hypot(cx - mx, cz - mz) > R || /출입구|아치/.test(m.name)) continue;
      found.delete(key);
      // The map has some buildings twice. The first outline counts.
      const same = built.find(o => inside([cx, cz], o.plan) && inside(o.mid, p));
      if (same) continue;
      if (taken(p)) { left.push(m.name); continue; }
      const made = build(M, b);
      if (made && made.top < 2) continue; // a sliver of an outline under another building
      if (!made) { left.push(m.name + ' (no model)'); continue; }
      for (const t of made.tris) t.p = t.p.map(([x, y, z]) => [x - cx, y, z - cz]);
      const plain = count.get(m.name) > 1 || /상가|건물|업무빌딩|사무동|부속|조각|연결부/.test(m.name), own = p.map(([x, z]) => [x - cx, z - cz]); if (area(own) < 0) own.reverse();
      let id = 'daejeon-d-' + slug(m.en || did); if (ids.has(id)) { let k = 2; while (ids.has(`${id}-${k}`)) k++; id += '-' + k; } ids.add(id);
      const nth = +(id.match(/-(\d+)$/)?.[1] || 1), name = m.name.replace(/[\u00b7]/g, ' ') + (nth > 1 && count.get(m.name) > 1 ? ` ${nth}` : ''), title = (m.en || en).replace(/[\u00b7]/g, ' ') + (nth > 1 && count.get(m.name) > 1 ? ` ${nth}` : '');
      const [lon, lat] = lonlat(cx, cz), ground = r2(Math.min(...p.map(q => dem.at(...q))));
      const h = r2(Math.max(...made.tris.flatMap(t => t.p.map(q => q[1]))));
      const hollow = made.tris.filter(t => !t.near), closed = closedHeight(hollow, own, 0, Math.min(h, made.top));
      built.push({ ...made, plan: p, mid: [cx, cz], id, name, title, plain, own, h, site: { lat: +lat.toFixed(7), lon: +lon.toFixed(7) }, ground, closed: closed > 4 ? closed - 1 : 0, r: Math.ceil(Math.max(...own.map(q => Math.hypot(...q)))) + 1, ring: p.map(q => { const [lo, la] = lonlat(...q); return [+la.toFixed(7), +lo.toFixed(7)]; }), q: m.gradeQuantile });
    }
    const span = k => { const v = built.map(b => b.site[k]); return (Math.min(...v) + Math.max(...v)) / 2; }, mid = { lat: span('lat'), lon: span('lon') };
    const off = (s, c) => [(s.lon - c.lon) * O.kx, -(s.lat - c.lat) * O.kz], heart = built.reduce((a, b) => Math.hypot(...off(b.site, mid)) < Math.hypot(...off(a.site, mid)) ? b : a);
    const ID = `daejeon-district-${did}`, set = startCampus(ID), coll = []; let reach = 0, all = 0, afar = 0;
    for (const b of built) {
      const [dx, dz] = off(b.site, heart.site), dy = b.ground - heart.ground;
      const stat = addBuilding(set, b.id, b.tris, b.skin, [dx, dy, dz], { feet: b.own.filter((_, i) => i % Math.ceil(b.own.length / 10) === 0).flatMap(([x, z]) => [r2(x + dx), r2(z + dz)]), floor: r2(dy), ...(b.q != null && { share: b.q }) });
      all += stat.triangles; afar += stat.standard; reach = Math.max(reach, Math.hypot(dx, dz) + b.r);
      coll.push({ pts: b.own.map(([x, z]) => [r2(x + dx), r2(z + dz)]), h: +(dy + b.h).toFixed(1), ...(b.closed && { solid: Math.floor((dy + b.closed) * 10) / 10 }) });
      archetypes.push({ id: b.id, district: ID, ...stat, panes: b.panes, skin: b.skin });
      landmarks.push({ hero: { id: b.id, name: b.name, gu, ...b.site, h: b.h, exclusionRadius: b.r, exclusionPoly: b.ring, kr: 1, est: 1, ...(b.plain && { annex: 1 }) }, demY: b.ground,
        treeClear: [b.site.lat, b.site.lon, Math.max(3, Math.min(30, Math.round(b.r / 2))), b.name], i18n: { [b.name]: b.title, [gu]: EN_GU[gu] } });
    }
    const glb = `models/heroes/${ID}.glb`, bytes = await writeCampus(set, path.join(ROOT, 'public', glb)), e = 1e-5, { lat, lon } = heart.site;
    landmarks.push({ hero: { id: ID, name: ko, gu, lat, lon, h: Math.ceil(Math.max(...built.map(b => b.h))), exclusionRadius: 1, exclusionPoly: [[e, e], [-e, e], [-e, -e], [e, -e]].map(([a, b]) => [+(lat + a).toFixed(7), +(lon + b).toFixed(7)]), kr: 1, est: 1, annex: 1 },
      demY: heart.ground, meta: { id: ID, r: Math.ceil(reach), far: false, near: Math.ceil(reach) + 900, pre: 250, ev: 500, approxFacade: true, approxDims: true, emissiveNight: .9, glb, ry: 0, coll }, i18n: { [ko]: en } });
    console.log(`${ID}: ${built.length} buildings, ${all} triangles near, ${afar} afar, ${(bytes / 1024).toFixed(0)} KB, reach ${Math.ceil(reach)} m`);
  }
  console.log('kept as they are in the game:', left.join(', '));
  console.log('outside the districts:', [...found.values()].map(f => f.m.name).join(', '));
  fs.writeFileSync(path.join(ROOT, 'scripts/regional-landmarks/reusable/daejeon-districts.json'), JSON.stringify({ catalog: 'daejeon-districts', batch: 'daejeon-districts',
    source: { repo: 'https://github.com/yj-yu/kaist-rpg', commit: git('rev-parse', 'HEAD').toString().trim(), license: 'CC-BY-SA-4.0', attribution: 'KAIST RPG (yj-yu/kaist-rpg) and KO-OP (yj-yu/koreaworld-rpg)', ownWork: true, noBrands: true, aiAssisted: true,
      notes: 'Exteriors converted from the hand-written building code of the campus game. Outlines: VWorld (KOGL Type 1) and OpenStreetMap contributors (ODbL). Heights, facade depths and colours are estimates read by eye. No photographs, lettering or logos.' },
    testFile: 'tests/daejeon-districts.mjs', archetypes, landmarks }, null, 1) + '\n');
}
main().catch(e => { console.error(e); process.exit(1); });
