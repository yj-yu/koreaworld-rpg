// V33b tour coaches stand inside real parking lots: every coach of public/data/tour-veh (body 12.4 x 2.5 m, 11 points) lies inside one of the
//   OpenStreetMap amenity=parking outlines listed in scripts/bake-tour-coaches.mjs TOUR (ODbL; Bulguksa Parking Lot 2, Haeundae surface lot
//   way 471691019, Jeonju Hanok Village 1st public lot, Hahoe entrance lot way 1368603707), each lot holds its count, none is empty
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin, xz = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const src = fs.readFileSync('scripts/bake-tour-coaches.mjs', 'utf8'), body = src.slice(src.indexOf('const TOUR = ['), src.indexOf('];', src.indexOf('const TOUR = [')) + 2);
const TOUR = Function(body.replace('const TOUR =', 'return'))();
assert.equal(TOUR.length, 4, 'four sights');
const lots = TOUR.map(([name, id, want, poly]) => ({ name, id, want, L: poly.map(([la, lo]) => xz(la, lo)), n: 0 }));
const inP = (x, z, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
let total = 0;
for (const f of fs.readdirSync('public/data/tour-veh')) {
  const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/), b = fs.readFileSync(path.join('public/data/tour-veh', f));
  for (let i = 0; i < b.readUInt32LE(4); i++) {
    const o = 8 + i * 6, x = +m[1] * 6000 + b.readUInt16LE(o) * 0.15, z = +m[2] * 6000 + b.readUInt16LE(o + 2) * 0.15, a = b[o + 4] * Math.PI / 128, fx = Math.sin(a), fz = Math.cos(a);
    const P = [[x, z]]; for (const s of [6.2, 3.1, 0, -3.1, -6.2]) for (const w of [1.25, -1.25]) P.push([x + fx * s + fz * w, z + fz * s - fx * w]);
    const lot = lots.find(l => P.every(([px, pz]) => inP(px, pz, l.L)));
    assert.ok(lot, `coach at ${(O.lat - z / O.kz).toFixed(5)},${(O.lon + x / O.kx).toFixed(5)} is not inside an OSM parking lot`); lot.n++; total++;
  }
}
for (const l of lots) { assert.equal(l.n, l.want, `${l.name} (way ${l.id}): ${l.n} coaches`); console.log(`[info] ${l.name} OSM way ${l.id}: ${l.n} coaches inside`); }
console.log(`[PASS] tour coach lots: all ${total} coaches stand inside the OSM parking lots of the four sights`);
