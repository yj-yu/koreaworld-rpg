import { hull } from '../grounds/shapes.mjs';
import { exportLeveled, ringArea } from '../leveled-kit.mjs';
import { registerTower } from '../songdo-office.mjs';
import { labels } from '../regional-highrises/build.mjs';
import { materials } from './windows.mjs';
import { tower } from './tower.mjs';
import { waterside } from './waterside.mjs';
import { village } from './sites.mjs';
import { shoppingCentre } from './village.mjs';

const cm = v => Math.round(v * 100) / 100;
const move = (ring, x, z) => ring.map(([a, c]) => [cm(x + a), cm(z + c)]);

// Author each entrance at zero, then place it at its own elevation.
// Moving the origin of the model does not level the neighbourhood.
function append(L, block, unit, footprint, coll, far, arcades) {
  const x = unit.x - block.x, z = unit.z - block.z, y = cm(unit.dem - block.dem);
  const streams = [L.b, L.d].flatMap(k => k.buckets.map(({ pos }) => [pos, pos.length]));
  const plan = footprint(unit);
  if (ringArea(plan) < 0) plan.reverse();
  const shape = tower(L, { ...unit, plan });
  const arcade = waterside(L, { ...unit, plan });
  if (arcade) arcades.push({ pts: move(arcade.pts, x, z), h: cm(arcade.h + y) });
  for (const [pos, first] of streams) {
    for (let i = first; i < pos.length; i += 3) {
      pos[i] += x;
      pos[i + 1] += y;
      pos[i + 2] += z;
    }
  }
  for (const part of shape) {
    part[1] += x;
    part[2] = cm(part[2] + y);
    part[3] += z;
    far.push(part);
  }
  coll.push({ pts: move(plan, x, z), h: cm(unit.top - 10 + y) });
  return cm(unit.top + y);
}

export async function buildBlock(block, footprint) {
  const L = materials(block);
  const { id, units, x, z, entry, shops } = block;
  const coll = [], far = [], arcades = [];
  const top = Math.max(...units.map(unit => append(L, block, unit, footprint, coll, far, arcades)));
  // The skyline uses a separate wall finish for the shaft and each roof step.
  const walls = units.flatMap(() => [2, 10, 0]);
  if (shops) {
    const pts = move(village, -x, -z);
    shoppingCentre(L, pts, far);
    walls.push(2);
    coll.push({ pts, h: 28.2 });
  }
  const stats = await exportLeveled({ ...L, everyDevice: true, fineMargin: 88 }, id, { finish: L.finish });
  console.log(id, stats.full, stats.standard, stats.drawCalls, stats.bytes);
  // Ground suppression covers both centroids. The individual footprint
  // rings keep the passage open to players, cameras and pedestrians.
  const plan = coll.length > 1 ? hull(coll.flatMap(k => k.pts)) : coll[0].pts;
  const radius = Math.ceil(Math.max(...plan.map(pt => Math.hypot(...pt)))) + 5;
  // The shops sit inside the existing tower radius. Keep the original
  // site exclusion for the tile tower and the same terrain correction.
  for (const room of arcades) {
    if (room.pts.some(pt => Math.hypot(...pt) > radius)) throw Error('Shop beyond ' + id);
    coll.push(room);
  }
  const a = coll[0].pts[entry], c = coll[0].pts[(entry + 1) % coll[0].pts.length];
  const groundOffset = a.map((v, i) => cm((v + c[i]) / 2));
  labels(block);
  registerTower({
    ...block, top, plan, radius, far, groundOffset, coll, walls,
    preserveRelief: !block.oldName, groundsByOutline: true, treeRadius: 12,
    notes: 'Original geometry and lighting by scripts/gen-regional-highrises.mjs. ' +
      'Tile plans from OpenStreetMap contributors (ODbL). Entrances, facades, lighting and shop boundaries estimated. ' +
      'Survey and heights in audit/regional-landmarks/unjeong.md.',
  });
  return 'public/models/heroes/' + id + '.glb';
}
