// Rider of the street scooters, a mesh of its own so that parked scooters stay empty. A dressed person of about 1.72 m: body from
// MakeHuman (CC0), jacket, trousers and trainers from KO-OP's own patterns (scripts/people, FreeSewing MIT), draped over the riding pose
// by scripts/rider/sculpt.py, gloves and an own full-face helmet from scripts/rider/dress.py. No maker's marks. rider.bin holds both
// versions, near and far. Hands, soles and seat meet the contact points of scooter.js. Sizes and posture are estimates.
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial } from 'three';

// Colours as sRGB bytes. The lowest two bits of blue say what the traffic shader may dye (data/shaders/traffic-meta/rider.*.glsl):
// 0 nothing, 1 jacket and its bands, 2 trousers, 3 helmet shell. The colours here are worn wherever that shader is not used.
const COLOUR = { 1: 0x606879, 2: 0x46484e, 3: 0xd6d6d7, 4: 0x29292d, 5: 0x9a7460, 6: 0x0c1218, 7: 0x18181a, 8: 0x46484d, 9: 0xb9b7ae, 10: 0xe6e8ea, 11: 0x1c1c1e, 12: 0x202024 };
const DYE = { 1: 1, 10: 1, 2: 2, 3: 3 };
const raw = inflateRawSync(readFileSync(new URL('./rider.bin', import.meta.url))), levels = [];
for (let at = 0; at < raw.length;) {
  const nv = raw.readUInt32LE(at), nt = raw.readUInt32LE(at + 4), P = new Float32Array(nt * 9), N = new Float32Array(nt * 9), C = new Float32Array(nt * 9); at += 8;
  const words = n => { const o = new Int32Array(n); let v = 0; for (let i = 0; i < n; i++, at += 2) o[i] = v += raw.readInt16LE(at); return o; }, take = n => raw.subarray(at, at += n);
  const pos = [words(nv), words(nv), words(nv)], nor = [take(nv), take(nv), take(nv)], shade = take(nv), index = words(nt * 3), part = take(nt);
  for (let i = 0; i < nt * 3; i++) {
    const v = index[i] & 65535, m = part[i / 3 | 0], hex = COLOUR[m];
    // the darkest creases still get some light from the cloth around them
    const s = .30 + .70 * shade[v] / 255;
    for (let k = 0; k < 3; k++) {
      P[i * 3 + k] = pos[k][v] / 2000; N[i * 3 + k] = (nor[k][v] << 24 >> 24) / 127;
      let c = Math.round((hex >> 16 - k * 8 & 255) * s ** (1 / 2.2)); if (k === 2) c = Math.min(252, c + 2 & ~3) + (DYE[m] || 0);
      C[i * 3 + k] = (c / 255) ** 2.2;
    }
  }
  levels.push([P, N, C]);
}
export function rider(root, far) {
  const g = new BufferGeometry(), [P, N, C] = levels[+far];
  for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new BufferAttribute(a, 3));
  g.computeBoundingSphere(); const mesh = new Mesh(g, new MeshStandardMaterial({ vertexColors: true })); mesh.name = 'figure'; root.add(mesh);
}
