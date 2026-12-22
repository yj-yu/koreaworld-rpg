// Fewer triangles over the same points: node simplify.mjs <folder> <share> ... reads v (float32 xyz) and t (uint32), writes 0, 1, ...
import fs from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready;
const [dir, ...shares] = process.argv.slice(2), read = (n, T) => { const b = fs.readFileSync(`${dir}/${n}`); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const v = read('v', Float32Array), t = read('t', Uint32Array);
shares.forEach((s, i) => { const [o] = S.simplify(t, v, 3, Math.floor(t.length * s / 3) * 3, .02); fs.writeFileSync(`${dir}/${i}`, Buffer.from(o.buffer, o.byteOffset, o.byteLength)); });
