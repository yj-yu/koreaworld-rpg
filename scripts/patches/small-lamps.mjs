// [BLDG-A] V29 night lights audit, vehicle shader (traffic-meta.json veh[0], veh[1]): the head and tail lamp test used a fixed body
//   length cut (head z > 2.2 m, tail z < -2 m), so vehicles shorter than about 4.4 m never lit: the small car (kcar_box), small
//   hatchback, delivery scooter and rural motorbike drove dark at night. The cut is now a per-mesh uniform uZ (src/traffic/index.js
//   wheelMat: half length - 0.3 m for vehicles under 4.6 m, otherwise 0 = the old 2 m), so longer vehicles are unchanged and GLB
//   meshes (TGLB, 0.6) are unchanged. Mesh without the uniform (0) keep 2 m.
// Use: node scripts/patches/small-lamps.mjs (idempotent; fails if the target text changed)
import fs from 'node:fs';
const P = 'public/data/traffic-meta.json', raw = fs.readFileSync(P, 'utf8'), J = JSON.parse(raw), V = J.veh;
if (raw !== JSON.stringify(J)) throw new Error('traffic-meta.json is not in JSON.stringify form');
const D0 = 'uniform float uZ;', A1 = '#else\n#define Z 2.\n#endif', B1 = '#else\n#define Z (uZ>0.?uZ:2.)\n#endif';
if (V[0].includes(D0) && V[1].includes(B1)) { console.log('small-lamps: already applied'); process.exit(0); }
if (V[1].split(A1).length !== 2) throw new Error('veh[1] Z define not found once');
if (!V[0].startsWith('varying vec4 vP;')) throw new Error('veh[0] start changed');
V[0] = D0 + V[0]; V[1] = V[1].replace(A1, B1);
fs.writeFileSync(P, JSON.stringify(J));
console.log('small-lamps: veh[0] uZ uniform, veh[1] Z per mesh');
