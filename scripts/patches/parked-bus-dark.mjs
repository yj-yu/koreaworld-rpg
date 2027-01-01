// [BLDG-B] Parked buses: dark interior at night, blank LED sign on school buses (gpu-a shots-1213-e section 1: parked school buses
//   showed faint destination dots in the front LED panel, a reused city bus body, and their empty interiors glowed yellow at night).
//   The livery pattern in a bus slot's instanceColor (scripts/patches/bus-livery.mjs: blue channel integer part = 2 + 256 x pattern +
//   body) now also carries two flags, set by src/traffic/index.js refreshParked on parked buses (kind 14 parked slots) only:
//     +16  parked and empty: the side and front windows (veh[1] k 3) get no night glow (they keep the darkened glass)
//     +32  blank LED sign: the destination panel (k 5, drawn near black) gets no emission (school buses)
//   veh[3] reads the pattern as mod(vB.a, 16) and the flags from vB.a; running buses (flags 0) are unchanged.
// Usage: node scripts/patches/parked-bus-dark.mjs (fails if a target is missing; running it again changes nothing)
import fs from 'node:fs';
const P = 'public/data/traffic-meta.json', J = JSON.parse(fs.readFileSync(P, 'utf8')), V = J.veh;
const R = [
  ['float y=p.y,P=vB.a;', 'float y=p.y,P=mod(vB.a,16.);'],
  ['if(w)totalEmissiveRadiance+=a*max(n-.15,0.)', 'if(w&&mod(vB.a,32.)<15.5)totalEmissiveRadiance+=a*max(n-.15,0.)'],
  ['else totalEmissiveRadiance+=k>4.5?mix(a,', 'else totalEmissiveRadiance+=k>4.5?float(vB.a<31.5)*mix(a,'],
];
let n = 0;
for (const [a, b] of R) {
  if (V[3].includes(b)) continue;
  if (V[3].split(a).length !== 2) throw new Error(`[parked-bus-dark] veh[3] target not found once: ${a}`);
  V[3] = V[3].replace(a, b); n++;
}
fs.writeFileSync(P, JSON.stringify(J));
console.log(`[parked-bus-dark] veh[3] parts changed ${n} of ${R.length}`);
