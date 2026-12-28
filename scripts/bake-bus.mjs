#!/usr/bin/env node
// 버스 노선: data/bus/routes/<지역>/<시군>.json → public/bus/<지역>/t_{gx}_{gz}.json(8 km 타일)과 index.json(타일 목록)
// 지역마다 폴더가 따로라 여러 지역을 나란히 작업해도 같은 파일을 건드리지 않는다.
// 쓰는 곳과 타일 형식: public/traffic-ext/bus-net.js. 적는 법: data/bus/README.md
// 사용: node scripts/bake-bus.mjs [지역 ...] [--check]
import { tagStopAreas } from './bus/stop-areas.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { NO_BOARDING, PASS, placeStop } from './lib/bus-place.mjs';
import { holidayServices } from '../tools/regional-transit/holiday-services.mjs';
import { xz } from './lib/korea-cells.mjs';
import { clean, minutes } from './bus/lib.mjs';
import { EST, KINDS, TILE } from '../public/traffic-ext/bus-net.js';

const ROOT = path.resolve(import.meta.dirname, '..'), SRC = path.join(ROOT, 'data/bus/routes'), OUT = path.join(ROOT, 'public/bus');
const args = process.argv.slice(2), CHECK = args.includes('--check'), ids = args.filter(a => !a.startsWith('--'));
const day = d => !d ? 0 : typeof d[2] === 'number' ? [minutes(d[0]), minutes(d[1]), d[2]] : d.length > 3 ? d.map(minutes) : d.length === 3 ? [...d.map(minutes), -1] : [minutes(d[0]), minutes(d.at(-1)), d.length];
// PASS: 거리만 재고 정류장으로는 싣지 않는다
let bad = 0;
export function bakeRegion(region) {
  const T = new Map(), dir = path.join(SRC, region);
  const tile = (gx, gz) => { const k = gx + '_' + gz; if (!T.has(k)) T.set(k, { s: [], r: [], at: new Map() }); return T.get(k); };
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), slug = f.slice(0, -5);
    // Reuse the phone's unique route match. Explicit municipal exceptions
    // take priority and unknown service days retain the ordinary fallback.
    const holidays = holidayServices(region, slug, j);
    const S = j.stops.map(([, name, la, lo]) => { const [x, z] = xz(lo, la), p = placeStop(x, z), q = typeof p === 'string' ? { x, z, tx: 0, tz: 0 } : p; return { ...q, name: clean(name) }; });
    for (const r of j.routes) {
      const L = r.stops.map(i => S[i]), parts = new Map(), kept = L.filter(s => !PASS.test(s.name)); let d = 0, last = null, n = 0, turn = 0;
      if (kept.length < 2) continue;
      L.forEach((s, i) => {
        if (i) d += Math.hypot(s.x - L[i - 1].x, s.z - L[i - 1].z) * 1.25; // 길은 곧은 거리보다 길다
        if (i === r.turn) turn = n;
        if (PASS.test(s.name)) {
          // Start a new fragment after a suspended or non-boarding stop.
          // Its stored offset keeps the distance via that stop. Without it
          // joinTiles would take a shortcut, changing later arrival times.
          if (NO_BOARDING.test(s.name)) last = null;
          return;
        }
        const t = tile(Math.floor(s.x / TILE), Math.floor(s.z / TILE));
        const k = Math.round(s.x * 10) + ',' + Math.round(s.z * 10) + ',' + s.name;
        if (!t.at.has(k)) { t.at.set(k, t.s.length); t.s.push([Math.round(s.x * 10), Math.round(s.z * 10), Math.round(s.tx * 1000), Math.round(s.tz * 1000), s.name]); }
        if (!parts.has(t)) parts.set(t, []);
        if (last !== t) parts.get(t).push([n, Math.round(d / 10)]);
        parts.get(t).at(-1).push(t.at.get(k)); last = t; n++;
      });
      const end = (name, s) => PASS.test(name) || name === '기점' ? s.name : clean(name), from = end(r.from, r.from === '기점' ? kept[1] : kept[0]), to = end(r.to, kept.at(-1));
      const holiday = holidays.get(r.id);
      // The national archive summarizes both termini. As on the phone,
      // flag the time window as estimated even when the count is known.
      const est = (r.est || []).reduce((a, k) => a | EST[k], holiday ? EST.hours : 0);
      for (const [t, p] of parts) t.r.push([slug + ':' + r.id, clean(r.no), KINDS.indexOf(r.kind), from, to, turn, est, day(r.wd), day(r.sat), day(r.sun ?? holiday), p]);
    }
  }
  return new Map([...[...T].map(([k, t]) => [`t_${k}.json`, JSON.stringify(tagStopAreas(region, { s: t.s, r: t.r }))]), ['index.json', JSON.stringify([...T.keys()].sort())]]);
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const put = (f, s) => { if (fs.existsSync(f) && fs.readFileSync(f, 'utf8') === s) return; bad++; if (!CHECK) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); } };
  const all = fs.readdirSync(SRC, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();
  for (const id of ids) if (!all.includes(id)) { console.error(`${id}: data/bus/routes에 없어요 (${all.join(', ')})`); process.exit(1); }
  for (const id of all.filter(r => !ids.length || ids.includes(r))) {
    const want = bakeRegion(id), dir = path.join(OUT, id); let b = 0, top = 0;
    if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (!want.has(f)) { bad++; if (!CHECK) fs.unlinkSync(path.join(dir, f)); }
    for (const [f, s] of want) { b += s.length; top = Math.max(top, s.length); put(path.join(dir, f), s); }
    console.log(`[bus] ${id}: 타일 ${want.size}, ${(b / 1e6).toFixed(2)} MB, 가장 큰 타일 ${(top / 1e3).toFixed(0)} KB`);
  }
  if (CHECK && bad) { console.log(`[bus] --check: 다른 파일 ${bad}. node scripts/bake-bus.mjs로 다시 구우세요`); process.exit(1); }
}
