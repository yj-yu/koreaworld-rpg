import fs from 'node:fs';

// Uses the light far index of a finished GLB from `range` metres on (finishSite writes 300 m plus the size of the site).
// What it leaves out is under 0.25 m wide or moves by less than 0.1 m: about a pixel at 200 m.
export function farFrom(id, range) {
  const file = new URL(`../../../public/models/heroes/${id}.glb`, import.meta.url), G = fs.readFileSync(file), n = G.readUInt32LE(12), text = G.toString('utf8', 20, 20 + n);
  if (!/"detailRange":\d+/.test(text)) return;
  const json = Buffer.from(text.replace(/"detailRange":\d+/, `"detailRange":${Math.round(range)}`).trimEnd()), pad = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]), head = Buffer.from(G.subarray(0, 20));
  head.writeUInt32LE(20 + pad.length + G.length - 20 - n, 8); head.writeUInt32LE(pad.length, 12);
  fs.writeFileSync(file, Buffer.concat([head, pad, G.subarray(20 + n)]));
}
