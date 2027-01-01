#!/usr/bin/env node
// Bus stops that lie on a road bridge over the Han, for the shelters of public/nature/han-bridge.js -> public/data/nature/han-bridge.json
// Source: public/busb (OpenStreetMap stops via Overture, ODbL, scripts/build-bus-boards.mjs): place on the bridge and name. The side of the deck
//   is that of the mapped point, the shelter itself is moved to the footway edge. Stops short of the abutments (Hannam, Jamsil) are left out.
// Output: { stops: [[bridge, station, side 1 or -1, name], ...], pod: name on the sign of the lounge under Gwangjin Bridge }
// The optional arrows are [bridge, [[station, lateral offset, marking kind], ...]].
// Refresh stops with node scripts/nature/han-bridge.mjs. Use --arrows with origin/data-hdmap
// fetched locally to also resurvey the arrows, or when rebuilding from an empty directory.
import fs from 'node:fs';
import '../lib/han-river.mjs';
import { hanDecks } from '../../src/han-geo.js';
import { bridges } from '../../public/nature/han-bridge.js';

const P = new URL('../../public/', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL(f, P))), out = [];
const decks = bridges(hanDecks());
decks.forEach(b => {
  const [x0, z0] = b.pt(0, 0), o = b.off(0), ax = x0 + b.uz * o, az = z0 - b.ux * o, seen = new Set();
  for (const f of fs.readdirSync(new URL('busb/', P))) for (const [x, z, name] of Object.values(J('busb/' + f)).flat()) {
    const s = (x - ax) * b.ux + (z - az) * b.uz, l = (z - az) * b.ux - (x - ax) * b.uz - b.off(s), e = l < 0 ? -1 : 1;
    if (s < b.sA + 8 || s > b.sB - 8 || Math.abs(l) > b.hw + 4 || seen.has(e + name)) continue;
    seen.add(e + name); out.push([b.bi, Math.round(s), e, name]);
  }
});
const f = new URL('data/nature/han-bridge.json', P);
const current = fs.existsSync(f) && J('data/nature/han-bridge.json').arrows;
const arrows = !process.argv.includes('--arrows') && current ? current
  : (await import('./han-arrows.mjs')).deckArrows(decks, J('chunks/manifest.json').origin);
fs.writeFileSync(f, JSON.stringify({ stops: out, pod: '광진교 8번가', arrows }) + '\n');
console.log(out, arrows.reduce((total, [, a]) => total + a.length, 0), 'arrows', fs.statSync(f).size, 'bytes');
