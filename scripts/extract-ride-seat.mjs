// Reuse the actual cushion, backrest, headrest and safety bars of seat zero from the island.
// The regional worker needs only those 35 quads. A Gyeongju visit never downloads Magic Island.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export function extractSeat(bytes) {
  const cut = bytes.indexOf(10) + 1, { n, parts } = JSON.parse(bytes.subarray(0, cut));
  const [radius, y] = parts.find(p => p.name === 'disc').seats;
  const origin = [0, Math.round(100 * y), Math.round(100 * radius)];
  const vertex = k => origin.map((v, i) => bytes.readInt16LE(cut + k * 8 + i * 2) - v);
  function quads(name, count) {
    const [start, end] = parts.find(p => p.name === name).corners, faces = [];
    for (let i = start; i < end; i += 6) {
      const keys = Array.from({ length: 6 }, (_, j) => bytes.readUInt16LE(cut + n * 16 + (i + j) * 2));
      const q = [...new Set(keys)].map(vertex);
      if (q.length === 4 && q.every(([x,h,z]) => Math.abs(x) < 35 && h >= -18 && h <= 97 && Math.abs(z) <= 37)) faces.push(q);
    }
    if (faces.length !== count) throw Error('Check the island seat layout for ' + name);
    return faces;
  }
  return { chair: quads('disc', 15), bars: quads('disc-bars', 20) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = extractSeat(readFileSync('public/rides/magic-island.bin'));
  const arrays = Object.entries(source).map(([k, faces]) => 'export const ' + k + ' = [\n' + faces.map(q => '  ' + JSON.stringify(q) + ',').join('\n') + '\n];\n');
  writeFileSync('public/rides/regional/magic-seat.js', '// Generated from magic-island.bin by scripts/extract-ride-seat.mjs. Centimetres, facing +z.\n' + arrays.join(''));
}
