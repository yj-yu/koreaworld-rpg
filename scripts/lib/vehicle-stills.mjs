// Which vehicle pictures the menus show, and a fingerprint of the model file behind each.
import { createHash } from 'node:crypto';
import fs from 'node:fs';

const read = p => fs.readFileSync(new URL('../../public/' + p, import.meta.url));
const CARD = [480, 264], JOB = [1180, 650], CRAFT = { plane_4s: 'plane', heli: 'heli', airliner: 'airliner' };
export const RECORD = new URL('vehicle-stills.json', import.meta.url);

const cards = JSON.parse(read('data/world-static.json')).fleetSpecs.map(([id]) => ({ name: id, id, size: CARD }));
// The taxi and the city bus wear their Seoul street colours (traffic-meta.json agentSpec, src/traffic/index.js).
export const STILLS = [...cards,
  { name: 'job-taxi', id: 'sedan_mid', paint: 0xf97316, size: JOB },
  { name: 'job-delivery', id: 'scooter_125', size: JOB },
  { name: 'job-bus', file: 'models/seoul-bus-fine.glb', paint: 0x165cc7, size: JOB },
].map(s => ({ ...s, to: `public/ui/${s.name.startsWith('job-') ? '' : 'vehicles/'}${s.name}.webp` }));

/** name -> hash of the model the picture shows. In the fleet pack only that vehicle's own shapes count. */
export function fingerprints() {
  const pack = read('models/fleet-pack.fmb'), head = pack.readUInt32LE(4), meta = JSON.parse(pack.subarray(8, 8 + head)), out = {};
  for (const { name, id, file } of STILLS) {
    const hash = createHash('sha256');
    if (file) hash.update(read(file));
    else if (CRAFT[id]) for (const part of ['', '-fine']) hash.update(read(`craft/${CRAFT[id]}${part}.bin`));
    else (function add({ c, g, ...node }) {
      hash.update(JSON.stringify(node));
      if (g !== undefined) {
        const [verts, index, flags, at] = meta.geos[g], bytes = verts * (9 + (flags & 2 ? 4 : 0) + (flags & 1 ? 3 : 0)) + index * 2;
        hash.update(pack.subarray(8 + head + at, 8 + head + at + bytes));
      }
      c?.forEach(add);
    })(meta.models[id]);
    out[name] = hash.digest('hex').slice(0, 16);
  }
  return out;
}
