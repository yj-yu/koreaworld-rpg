#!/usr/bin/env node
// Shelters and the safety fence on the median bus stops of Seoul (중앙버스전용차로 정류소), public/data/median-stops.json.
//   Where: the platforms of the city's precise road map, already drawn as raised slabs (HGP4 rows of public/data/hd-guides, kerb pairs
//   ordered along the approaching bus, the bus lane kerb first).
//   How many: 803 shelters at 346 stops in the whole city, 2.3 a stop (news.seoul.go.kr/traffic/?p=9402, 2013), so one for about every
//   37 m of platform and never less than two. Their exact spots are not in open data: they are spread evenly (추정).
//   Fence: along the side of the general lanes, 18 cm in from the kerb, open for the last 2 m at each end where the crossings are (추정).
//   Output: [{ s: [[x, z, tx, tz], ...], f: [x, z, x, z, ...] }], metres, t = the way the bus drives.
//   node scripts/build-median-stops.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url), out = new URL('public/data/median-stops.json', root);
globalThis.fetch = async file => new Response(readFileSync(new URL(String(file), new URL('public/traffic-ext/', root))));
const { hdChunk } = await import(new URL('public/traffic-ext/hd-roads.js', root));

const DEPTH = 1.09; // from the middle of the shelter to the outer kerb: 74 cm to the back of its posts, 35 cm for the fence
const r2 = v => Math.round(v * 100) / 100, r4 = v => Math.round(v * 1e4) / 1e4;
/** a point of the outer kerb at distance s, d metres in from it, with the direction of travel */
function along(P, s) {
  let i = 1;
  while (i < P.length - 1 && P[i].s < s) i++;
  const a = P[i - 1], b = P[i], l = b.s - a.s || 1, t = (s - a.s) / l, tx = (b.x - a.x) / l, tz = (b.z - a.z) / l;
  return d => [a.x + (b.x - a.x) * t + tz * d, a.z + (b.z - a.z) * t - tx * d, tx, tz];
}
export function fit(profile) {
  // the ends are cut to a point: keep the part where the platform has its full width
  const wide = profile.filter(([a, b, A, B]) => Math.hypot(A - a, B - b) > 2.6);
  if (wide.length < 2) return null;
  let s = 0;
  const P = wide.map(([, , x, z], i) => ({ x, z, s: i ? (s += Math.hypot(x - wide[i - 1][2], z - wide[i - 1][3])) : 0 }));
  if (s < 24) return null;
  const n = Math.max(2, Math.round(s / 37)), row = { s: [], f: [] };
  for (let i = 0; i < n; i++) row.s.push(along(P, s * (i + .5) / n)(DEPTH).map((v, k) => k < 2 ? r2(v) : r4(v)));
  const m = Math.max(1, Math.round((s - 4) / 12));
  for (let i = 0; i <= m; i++) row.f.push(...along(P, 2 + (s - 4) * i / m)(.18).slice(0, 2).map(r2));
  return row;
}

const rows = new Map();
for (let tx = -40; tx <= 40; tx++) for (let tz = -32; tz <= 32; tz++) {
  const chunk = await hdChunk({ tx, tz });
  for (const { profile, owned } of chunk?.survey?.platforms || []) if (owned) { const row = fit(profile); if (row) rows.set(profile[0].join(), row); }
}
const list = [...rows.values()].sort((a, b) => a.s[0][0] - b.s[0][0] || a.s[0][1] - b.s[0][1]);
const text = '[\n' + list.map(r => JSON.stringify(r)).join(',\n') + '\n]\n';
if (process.argv.includes('--check')) assert.equal(readFileSync(out, 'utf8'), text, 'stale public/data/median-stops.json');
else writeFileSync(out, text);
console.log(`[median-stops] ${list.length} platforms, ${list.reduce((n, r) => n + r.s.length, 0)} shelters, ${(text.length / 1024).toFixed(1)} KB`);
