// Far version of the northern figures. Vertices stay in the original files.
// Only a shorter triangle list is written, cut to about 30% of the normal
// budget: up to 1,500 for one person, 3,000 for a pair with a bicycle.
// node scripts/north/people-far.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import * as T from 'three';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import { restoreFigure } from '../../public/app-ext/north-world.js';
import { parsePassengers, passengerGeometry } from '../../public/app-ext/north-waiting.js';
import { angler } from '../../public/app-ext/north-anglers.js';
import { travellers } from '../../public/app-ext/north-forecourt.js';
import { uniform } from '../../public/app-ext/north-signals.js';
import { figures } from '../../public/app-ext/north-park.js';
import { decodeKiosk } from '../../public/app-ext/north-fair.js';

const dir = new URL('../../public/north/', import.meta.url), out = new URL('people-far.bin', dir);
const read = name => { const b = inflateRawSync(readFileSync(new URL(name + '.bin', dir))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

/** Every figure of the north by far-list key: geometry, metres per unit, people, far budget */
export function northFigures(three = T) {
  const list = {}, fig = name => restoreFigure(read(name));
  parsePassengers(fig('stop-passengers')).forEach((p, i) => { list['passenger' + i] = { g: passengerGeometry(three, p, i, true, 1), k: .001, people: 1, far: 1000 }; });
  for (const seated of [true, false]) { const a = angler(three, fig('shore-fishing'), seated); a.dress(15, 5); list[seated ? 'anglerSeated' : 'anglerStanding'] = { g: a.mesh.geometry, mesh: a.mesh, k: 1, people: 1, far: 1450, actor: a }; }
  { const a = travellers(three, fig('hamhung-pair')); a.dress(15, 5); list.travellers = { g: a.mesh.geometry, mesh: a.mesh, k: 1, people: 2, far: 2950, actor: a }; }
  { const a = uniform(three, fig('okryu-signal')); a.dress(15, 5); list.officer = { g: a.mesh.geometry, mesh: a.mesh, k: 1, people: 1, far: 1450, actor: a }; }
  { const m = figures(three, fig('park-portrait')); list.portrait = { g: m.geometry, mesh: m, k: .001, people: 4, far: 3500 }; }
  // The two stands bring their own outline for far away
  for (const [key, name] of [['kiosk', 'fair-stall'], ['florist', 'seomun-flowers']]) { const m = decodeKiosk(three, read(name)); list[key] = { g: m.geometry, mesh: m, k: .001, people: 2 }; }
  return list;
}

function cut(g, k, tris, goal) {
  // Join points that share place, colour and joint. Keep pigments apart.
  const p = g.attributes.position, c = g.attributes.color, b = g.attributes.skinIndex, moves = g.morphAttributes.position || [];
  const N = g.attributes.normal, ids = new Map(), from = [], pos = [], look = [];
  const weld = Uint32Array.from(tris, i => {
    const at = [p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k], ink = [c.getX(i), c.getY(i), c.getZ(i)];
    const key = [...at.map(v => Math.round(v * 2000)), ...ink.map(v => Math.round(v * 64)), ...(N ? [N.getX(i), N.getY(i), N.getZ(i)].map(v => Math.round(v * 1.5)) : []), b?.getX(i) ?? 0, ...moves.flatMap(m => [m.getX(i), m.getY(i), m.getZ(i)].map(v => Math.round(v * k * 500)))].join();
    if (!ids.has(key)) { ids.set(key, from.length); from.push(i); pos.push(...at); look.push(...ink, N?.getX(i) ?? 0, N?.getY(i) ?? 0, N?.getZ(i) ?? 0); }
    return ids.get(key);
  });
  if (weld.length / 3 <= goal) return tris;
  const [list] = S.simplifyWithAttributes(weld, Float32Array.from(pos), 3, Float32Array.from(look), 6, [.3, .3, .3, .12, .12, .12], null, goal * 3, .05, ['Prune']);
  return Uint16Array.from(list, i => from[i]);
}

export async function bakeFar() {
  await S.ready;
  const rows = {}, data = []; let at = 0;
  for (const [key, { g, k, far }] of Object.entries(northFigures())) {
    if (!far) continue;
    const all = g.index.array, split = g.drawRange.count < all.length ? g.drawRange.count : all.length;
    // Winter trimmings stay a separate tail
    const a = cut(g, k, all.subarray(0, split), far), b = split < all.length ? cut(g, k, all.subarray(split), 200) : new Uint16Array(0);
    rows[key] = [all.length, at, a.length, b.length]; at += a.length + b.length; data.push(Uint16Array.from(a), Uint16Array.from(b));
  }
  let head = Buffer.from(JSON.stringify(rows)); head = Buffer.concat([head, Buffer.alloc((4 - head.length % 4) % 4, 32)]);
  const size = Buffer.alloc(4); size.writeUInt32LE(head.length);
  // Small steps between neighbours pack better than plain numbers
  const list = Uint16Array.from(data.flatMap(d => [...d])); for (let i = list.length - 1; i; i--) list[i] -= list[i - 1];
  return { rows, raw: Buffer.concat([size, head, Buffer.from(list.buffer)]) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { rows, raw } = await bakeFar();
  if (process.argv.includes('--check')) {
    if (!inflateRawSync(readFileSync(out)).equals(raw)) { console.error('people-far.bin is out of date: node scripts/north/people-far.mjs'); process.exit(1); }
  } else writeFileSync(out, deflateRawSync(raw, { level: 9 }));
  for (const [key, r] of Object.entries(rows)) console.log(key, r[0] / 3, '->', r[2] / 3, r[3] / 3);
}
