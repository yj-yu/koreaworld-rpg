#!/usr/bin/env node
// Things of a market stall (trestle table, cable ramp, floor squeegee, pallet, basin, wet floor sign, strainer, grain scoop, tongs, cutting
//   board, bucket) stand in the four markets of public/data/seoul-community-props.json only. In Seongsu, Euljiro, Ikseon, Yeonnam and
//   Myeongdong they lay one by one on open pavement: a ramp for no cable, an empty table, a pallet with nothing on it.
//   Same rule as scripts/place-small-fittings.mjs: a fitting stands with the thing it belongs to, or it is not placed.
//   node scripts/patches/market-things-in-markets.mjs [--check]
import fs from 'node:fs';

export const STALL = ['M9', 'C0', 'Q0', 'P1', 'B3', 'W3', 'S3', 'G4', 'T4', 'C4', 'B4'];
export const loose = sites => sites.filter(s => !s.id.endsWith('-market')).flatMap(s => STALL.flatMap(k => (s[k] || []).map(p => [s.id, k, p])));
if (import.meta.filename === process.argv[1]) {
  const FILE = new URL('../../public/data/seoul-community-props.json', import.meta.url), text = fs.readFileSync(FILE, 'utf8'), sites = JSON.parse(text), n = loose(sites).length;
  if (process.argv.includes('--check')) { console.log(n, 'loose'); process.exit(n ? 1 : 0); }
  for (const s of sites) if (!s.id.endsWith('-market')) for (const k of STALL) if (s[k]) s[k] = [];
  if (n) { fs.rmSync(FILE); fs.writeFileSync(FILE, JSON.stringify(sites) + (text.endsWith('\n') ? '\n' : '')); }
  console.log(n, 'things of a market stall taken off open pavement');
}
