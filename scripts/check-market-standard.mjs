// Compare the reviewed cohort with saved HTML pages from the public standard table.
// https://www.data.go.kr/data/15012894/standard.do (SEMAS, 2026-11-09 rows).
// node scripts/check-market-standard.mjs raw/market-page*.html
// A change is a review item, never an automatic rewrite of a saved market ID.
import { readFileSync } from 'node:fs';
import { MARKET_DATA } from '../public/journey/market-data.js';

const pages = process.argv.slice(2);
if (!pages.length) throw Error('Pass the saved HTML table page(s) from data.go.kr 15012894');
const provinces = new Map([
  ['경기도', '경기'], ['충청북도', '충북'], ['제주특별자치도', '제주'],
  ['전북특별자치도', '전북'], ['전남광주통합특별시', '전남'], ['전라남도', '전남'],
  ['울산광역시', '울산'], ['대구광역시', '대구'], ['경상북도', '경북'],
]);
const rows = [];
for (const path of pages) {
  const html = readFileSync(path, 'utf8');
  for (const [, tr] of html.matchAll(/<tr class="contentsTr">([\s\S]*?)<\/tr>/g)) {
    const fields = [...tr.matchAll(/<td>([\s\S]*?)<\/td>/g)].map(m => m[1].trim());
    const [name, , street, parcel, period, lat, lon] = fields;
    if (!name || !period || !lat || !lon) continue;
    const days = /^([1-5])일\+([6-9]|10)일$/.exec(period);
    if (!days || Number(days[2]) - Number(days[1]) !== 5) continue;
    const sd = provinces.get((street || parcel).split(/\s+/)[0]);
    rows.push([name.split('(')[0].trim(), sd, +(+lat).toFixed(6), +(+lon).toFixed(6),
      [Number(days[1]), Number(days[2]) % 10]]);
  }
}
const list = MARKET_DATA.markets;
const first = list.findIndex(m => m[0] === '조종시장');
const last = list.findIndex(m => m[0] === '안계공설시장');
if (first < 0 || last - first !== 53) throw Error('Review the original 54 additions before changing the cohort');
const cohort = [list.find(m => m[0] === '청송시장'), ...list.slice(first, last + 1)];
for (const market of cohort) {
  const matches = rows.filter(row => row[0] === market[0] && row[1] === market[1]);
  if (matches.length !== 1 || JSON.stringify(matches[0]) !== JSON.stringify(market)) {
    console.error('Review', market, matches);
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log('Verified', cohort.length, 'markets against SEMAS');
