// Puts parked cars into the yard before 유창상가 (Doksan Usijang) by adding them to the baked kerbside cars of public/data/parking/p_-4_5.bin.
//   Bays are an estimate after road view of August 2026. Cars already in the yard are replaced, so it can run again. Run it after bake-alley-parking.mjs.
import fs from 'node:fs';
const F = 'public/data/parking/p_-4_5.bin', X0 = -8000, Z0 = 10000, BOX = [-7230, -7187, 11076, 11085], b = fs.readFileSync(F), n = b.readUInt32LE(4), keep = [];
for (let i = 0; i < n; i++) { const o = 8 + i * 6, x = X0 + b.readUInt16LE(o) / 20, z = Z0 + b.readUInt16LE(o + 2) / 20; if (!(x > BOX[0] && x < BOX[1] && z > BOX[2] && z < BOX[3])) keep.push(b.subarray(o, o + 6)); }
const TAKEN = [[-7226.8, 0], [-7224.2, 2], [-7219, 1], [-7216.4, 4], [-7211.2, 3], [-7202.6, 0], [-7200, 6], [-7197.4, 2], [-7192.2, 0], [-7189.6, 1]];
TAKEN.forEach(([x, kind], i) => { const c = Buffer.alloc(6); c.writeUInt16LE(Math.round((x - X0) * 20), 0); c.writeUInt16LE(Math.round((11081.4 + (i % 2 ? .12 : -.08) - Z0) * 20), 2); c[4] = i % 4 === 1 ? 128 : 0; c[5] = kind; keep.push(c); });
const head = Buffer.from(b.subarray(0, 8)); head.writeUInt32LE(keep.length, 4); fs.writeFileSync(F, Buffer.concat([head, ...keep]));
console.log(`${keep.length} cars, ${TAKEN.length} before 유창상가`);
