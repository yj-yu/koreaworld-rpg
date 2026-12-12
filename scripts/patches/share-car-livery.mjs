// [BLDG-A] V34 generic car-share livery for parked share cars in regional KTX station lots (public/data/share-veh, scripts/bake-share-cars.mjs):
//   a white body with one colour stripe at door height, no brand, lettering or logo (estimated look). Uses the bus livery path
//   (scripts/patches/bus-livery.mjs): src/traffic/index.js packLiv packs [body, stripe, pattern 6] into the parked slot's instanceColor and the
//   veh[3] fragment part paints the stripe where pattern 6 is set: car height y within 0.72 to 0.84 m (on the painted body of both the compact sedan, paint 0.6 to 0.9 m, and the light car, 0.7 to 1.0 m).
//   The coach two-tone grey line (pattern 5) is limited to pattern 5, so it does not show on share cars. Other patterns are unchanged.
//   J.shareLivery: [[body, stripe], ...] sRGB, picked per stall.
// Use: node scripts/patches/share-car-livery.mjs (idempotent)
import fs from 'node:fs';
const P = 'public/data/traffic-meta.json', raw = fs.readFileSync(P, 'utf8'), J = JSON.parse(raw);
if (raw !== JSON.stringify(J)) throw new Error('traffic-meta.json is not in JSON.stringify form');
// applied = the new text is there; its closing ';' is left out of that check, as share-stripe-sides.mjs (V35) appends a condition before it
const swap = (s, a, b) => { if (s.includes(b.replace(/;$/, ''))) return [s, 0]; const n = s.split(a).length - 1; if (n !== 1) throw new Error(`veh[3]: ${n} matches of ${a}`); return [s.replace(a, b), 1]; };
let s = J.veh[3], n = 0, k;
[s, k] = swap(s, 'P<4.5?y>2.75||y<.7:y<1.1;', 'P<4.5?y>2.75||y<.7:P<5.5?y<1.1:abs(y-.78)<.06;'); n += k;
[s, k] = swap(s, 'if(P>4.5&&abs(y-1.15)<.05)t=vec3(.55);', 'if(P>4.5&&P<5.5&&abs(y-1.15)<.05)t=vec3(.55);'); n += k;
J.veh[3] = s;
const L = [[0xf4f4f2, 0x1f8f86], [0xf4f4f2, 0xe07a1f]];
if (JSON.stringify(J.shareLivery) !== JSON.stringify(L)) { J.shareLivery = L; n++; }
fs.writeFileSync(P, JSON.stringify(J));
console.log(n ? `share-car-livery: ${n} change(s)` : 'share-car-livery: already applied');
