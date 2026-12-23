// Winter street snack stalls by subway exits (public/props-ext/winter-stalls.js)
//  1. in season from November to 15 March, open 11:00 to 21:30
//  2. about 30 % of stations, on a different exit from the news stand when the station has two or more
// Run: node tests/winter-stalls.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.location = { search: '' };
const { inSeason, isOpen, pickStall, KINDS } = await import('../public/props-ext/winter-stalls.js');
const { pick } = await import('../public/props-ext/street-kiosks.js');

for (const md of ['1101', '1218', '0101', '0228', '0315']) assert.ok(inSeason(md), md);
for (const md of ['0316', '0601', '1031']) assert.ok(!inSeason(md), md);
for (const h of [11, 15, 21.4]) assert.ok(isOpen(h), 'open ' + h);
for (const h of [3, 10.9, 21.5, 23]) assert.ok(!isOpen(h), 'closed ' + h);
const S = JSON.parse(readFileSync(new URL('../public/data/subway-stations.json', import.meta.url))).stations;
let n = 0;
for (const s of S) {
  const ne = s.exits?.length || 0, p = pickStall(s.id, ne);
  if (!p) continue;
  n++;
  assert.ok(p[0] >= 0 && p[0] < ne && p[1] >= 0 && p[1] < KINDS.length);
  const k = pick(s.id, ne);
  if (k && ne > 1) assert.notEqual(p[0], k[0], 'not the news stand exit at ' + s.id);
}
assert.ok(n > S.length * .22 && n < S.length * .38, 'about 30 % of stations ' + n + ' of ' + S.length);
for (const [lines] of KINDS) for (const t of lines) assert.ok(!/[\u2014\u2013\u00b7]/.test(t));
console.log('winter-stalls: PASS', { stations: n, of: S.length });
// pojangmacha: evening hours, known pocha streets, the tent shares the stall geometry (aFlag bit 32 marks its vertices)
{
  const W = await import('../public/props-ext/winter-stalls.js');
  assert.ok(W.pochaOpen(20) && W.pochaOpen(1) && !W.pochaOpen(14) && !W.pochaOpen(3), 'pocha hours 18:00 to 02:00');
  assert.ok(W.POCHA_AT.jongno3 >= 3, 'Jongno 3-ga has pocha tents');
  assert.equal(W.KINDS.length, 5);
  const THREE = await import('three');
  const { roadModel } = await import('../public/app-ext/road-models.js');
  const geo = roadModel(THREE, 'stallPocha'), F = geo.attributes.aFlag;
  let tent = 0, cart = 0; for (let i = 0; i < F.count; i++) F.getX(i) >= 32 ? tent++ : cart++;
  assert.ok(tent > 100 && cart > 100, `stall ${cart} and tent ${tent} vertices in one geometry`);
  console.log('pocha ok', { tent, cart });
}
