// node scripts/bake-market-directory.mjs saved.html [--check]
// SEMAS, national traditional market standard 15012894. See import-county-markets.mjs for the URL.
// The directory is a separate, on-demand resource. Only the existing journey anchors spawn stalls.
import { readFileSync, writeFileSync } from 'node:fs';
import { marketRecords } from './import-county-markets.mjs';
import { MARKET_DATA } from '../public/journey/market-data.js';

// Only registered SEMAS additions have directory stalls. Match the rounded
// source coordinates before copying the more precise gameplay position.
const anchors = new Map(MARKET_DATA.markets.slice(20).map(m => [m[0], m]));
const rows = [], keys = new Set(), dates = new Set();
const file = new URL('../public/data/market-directory.json', import.meta.url);
for (const { date, district, village, market, flags } of marketRecords(readFileSync(process.argv[2], 'utf8'))) {
  const [name, sd, lat, lon, [digit]] = market;
  // The supplied coordinates for this Buk-myeon market point at Uljin-eup. Wait for correction.
  if (district === '경북 울진군' && name === '흥부시장') continue;
  const key = [district, village, name].join(' ');
  if (keys.has(key)) throw Error('Duplicate market ' + key);
  keys.add(key);
  dates.add(date);
  const anchor = anchors.get(name);
  const matches = anchor && anchor[1] === sd && anchor[4][0] === digit &&
    Math.abs(anchor[2] - lat) < .00001 && Math.abs(anchor[3] - lon) < .00001;
  rows.push([name, district, village, matches ? anchor[2] : lat, matches ? anchor[3] : lon,
    digit, flags | (matches ? 32 : 0)]);
}
if (rows.filter(row => row[6] & 32).length !== anchors.size) throw Error('Unmatched journey market');
if (dates.size !== 1 || !/^\d{4}-\d\d-\d\d$/.test([...dates][0]) || rows.length < 250) throw Error('Incomplete snapshot');
rows.sort((a, b) => {
  const ka = a[1] + a[2] + a[0], kb = b[1] + b[2] + b[0];
  return ka < kb ? -1 : ka > kb ? 1 : 0;
});
const meta = { source: 'https://www.data.go.kr/data/15012894/standard.do', provider: 'SEMAS', date: [...dates][0] };
const body = JSON.stringify(meta).slice(0, -1) + ',"rows":[\n' + rows.map(row => JSON.stringify(row)).join(',\n') + '\n]}\n';
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== body) throw Error('Market directory is stale');
} else writeFileSync(file, body);
console.log(rows.length, 'local markets in', new Set(rows.map(r => r[1])).size, 'districts');
