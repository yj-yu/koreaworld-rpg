import { exportLeveled, ringArea } from '../leveled-kit.mjs';
import { hull } from '../grounds/shapes.mjs';
import { registerTower } from '../songdo-office.mjs';
import { labels } from '../regional-highrises/build.mjs';
import { cm, office, rectangle, shift, skyline } from './plans.mjs';
import { windows } from './windows.mjs';
import { tower } from './facades.mjs';
import { podium, plaza } from './shops.mjs';

export async function buildCampus(site, footprint) {
  const { id, x, z, key, entry } = site;
  const L = windows(key), rings = [];
  const scheme = { coll: [], far: [], finishes: [] };
  const { coll, far, finishes } = scheme;
  for (const unit of site.units) {
    // The centre of the U at 202 lies in the open court. Read the KR
    // feature inside its north wing and restore the local coordinates.
    const source = unit.key === 202 ?
      shift(footprint({ ...unit, x: unit.x + 26, z: unit.z - 6 }), 26, -6) : footprint(unit);
    if (ringArea(source) < 0) source.reverse();
    const offset = [unit.x - x, unit.z - z];
    const plan = shift(source, ...offset);
    rings.push(plan);
    const block = unit.key === 201 || unit.key === 202 ? office(unit.key) : null;
    const shape = block?.tower ?? source;
    const centre = block?.centre ?? [0,0];
    // The paired homes share material maps and one draw. The base,
    // street entrance, roof and hit volume follow the individual tower.
    const streams = [L.b,L.d].flatMap(k => k.buckets.map(({pos}) => [pos,pos.length]));
    tower(L, unit, shape, centre);
    for (const [pos, first] of streams) {
      for (let j = first; j < pos.length; j += 3) {
        pos[j] += offset[0];
        pos[j+2] += offset[1];
      }
    }
    const parts = skyline(unit.key, unit.top, centre);
    for (const part of parts) {
      part[1] += offset[0];
      part[3] += offset[1];
    }
    far.push(...parts);
    finishes.push(2, 10, 0);
    coll.push({ pts: block ? shape : plan, h: unit.top - 10 });
    if (block) {
      podium(L, scheme, block.low, 'arcade', 55.8, 12);
      podium(L, scheme, block.bridge, 'link', 12.67, 0, 6.39);
      // The low north wings face each other across the station walk.
      // The outline of 202 also suppresses the 15 m KR wing here.
      const retail = unit.key === 201 ? rectangle(2.64,-32.65,39.75,-18.5) :
        rectangle(-39.97,-31.72,2,-18.55);
      podium(L, scheme, retail, 'wing', 15, 1);
      if (unit.key === 201) podium(L, scheme, rectangle(36.76,9.41,54.03,20.02), 'link', 12.67, 0, 6.39);
    }
  }
  plaza(L, key, scheme);
  const plan = rings.length === 1 && key !== 202 ? rings[0] : hull(rings.flat());
  const reach = points => Math.max(...points.map(([a,b]) => Math.hypot(a,b)));
  const radius = site.radius ?? Math.ceil(reach(plan)) + 5;
  const meshRadius = Math.max(radius, Math.ceil(reach(coll.flatMap(part => part.pts))) + 5);
  const fineMargin = Math.min(79, 150 - meshRadius);
  const out = await exportLeveled({ ...L, everyDevice: true, fineMargin }, id, { finish: L.finish });
  console.log(id, out.full, out.standard, out.drawCalls, out.bytes);
  const { pts } = coll[0];
  const groundOffset = pts[entry].map((n,i) => cm((n + pts[(entry+1)%pts.length][i])/2));
  labels(site);
  registerTower({
    ...site, plan, radius, meshRadius, coll, far, groundOffset, walls: finishes,
    groundsByOutline: true, preserveRelief: !site.oldName, treeRadius: 12,
    notes: 'Original mesh and light maps from scripts/gen-regional-highrises.mjs. ' +
      'KR footprint data from OpenStreetMap contributors (ODbL). ' +
      'Podiums, entrances, plant, screens and night lighting estimated. ' +
      'See audit/regional-landmarks/campus-town.md for heights and sources.',
  });
  return 'public/models/heroes/' + id + '.glb';
}
