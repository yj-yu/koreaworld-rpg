// [BLDG-A] V35 share-car stripe on side faces only (gpu-a shots-1212-r.md row 1: on sedan_c the 0.72 to 0.84 m height band also crossed the
//   bonnet and boot tops, so from above the front read as a solid stripe-coloured block). veh[3] pattern 6 now also needs the face to be
//   upright: the facet normal in model space, from screen derivatives of the model position p (vP.xyz), has |y| < 0.5 (steeper than 30 degrees
//   from flat). Bonnet, boot and roof faces keep the white body; doors, wings and bumpers keep the stripe. Patterns 1 to 5 are unchanged.
// Use: node scripts/patches/share-stripe-sides.mjs (idempotent; after scripts/patches/share-car-livery.mjs)
import fs from 'node:fs';
const P = 'public/data/traffic-meta.json', raw = fs.readFileSync(P, 'utf8'), J = JSON.parse(raw);
if (raw !== JSON.stringify(J)) throw new Error('traffic-meta.json is not in JSON.stringify form');
const a = 'P<5.5?y<1.1:abs(y-.78)<.06;', b = 'P<5.5?y<1.1:abs(y-.78)<.06&&abs(normalize(cross(dFdx(p),dFdy(p))).y)<.5;';
if (J.veh[3].includes(b)) { console.log('share-stripe-sides: already applied'); process.exit(0); }
const n = J.veh[3].split(a).length - 1;
if (n !== 1) throw new Error(`veh[3]: ${n} matches of ${a} (run scripts/patches/share-car-livery.mjs first)`);
J.veh[3] = J.veh[3].replace(a, b);
fs.writeFileSync(P, JSON.stringify(J));
console.log('share-stripe-sides: pattern 6 stripe limited to upright faces');
