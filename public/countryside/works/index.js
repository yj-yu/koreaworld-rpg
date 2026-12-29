// Working places of the country outside Seoul: water works, sewage works, ready mixed concrete plants and rice mills, at the places their bus stops are named
// after. A site module of public/countryside: everything is drawn by the shared mesh of public/nature/kit.js, so it costs no draw call of its own, and every
// thing in a yard is a site for itself, so that the nearest ones come first when the mesh is full.
//   Where: public/data/country/works.json (scripts/bake-rural-works.mjs). What stands in a yard and how it is laid out: plan.js, and mill.js for a mill, which is
//   clad over its own building of the map. How it looks: water.js, sewage.js, concrete.js, mill.js, parts.js. When: calendar.js. The ground: ground.js.
//   The mixers of a concrete plant are parked vehicles of the game: public/data/works-veh, read by public/traffic-ext/parked-spots.js.
// ESTIMATED: which yard or building it is, and every size and layout. Only the names and the rough places are data. Nothing moves: the shared mesh has no
// moving parts, so the scraper bridges of the settling tanks stand still.
import { milling, season } from './calendar.js';
import * as concrete from './concrete.js';
import { stand } from './ground.js';
import * as mill from './mill.js';
import * as parts from './parts.js';
import { piecesOf } from './plan.js';
import * as sewage from './sewage.js';
import * as water from './water.js';

export const id = 'works';
export const R = 300;
export const FINE = 55;

export const SHAPES = {
  basin: water.basin, filters: water.filters, clearwater: water.clearwater, chemicals: water.chemicals,
  clarifier: sewage.clarifier, aeration: sewage.aeration, digester: sewage.digester, sludge: sewage.sludge,
  tower: concrete.tower, silos: concrete.silos, bays: concrete.bays, conveyor: concrete.conveyor, pit: concrete.pit, office: concrete.office,
  hall: mill.hall, husk: mill.husk, bins: mill.bins, scales: mill.scales, lorry: mill.lorry,
  fence: parts.fence, gate: parts.gate,
};

export const load = async env => (await env.json('country/works.json')).works;

/** The things of a works as sites, found out when it first comes near and kept with it */
function sitesOf(work, i) {
  const s = Math.sin(work.yaw);
  const c = Math.cos(work.yaw);
  return piecesOf(work).map((p, n) => ({
    k: `${i}.${n}${p.shape}`, x: work.x + c * p.u + s * p.v, z: work.z - s * p.u + c * p.v, r: Math.hypot(p.w, p.d) / 2 + (p.over || 0),
    yaw: work.yaw + (p.turn || 0), seed: i * 31 + n, work, piece: p,
  }));
}

// Keep one mesh slot per piece. Capture the same clock for the version and the
// generator, which can finish several frames after this scan.
function atTime(site, clock) {
  const { piece: { shape }, z, seed } = site;
  switch (shape) {
    case 'hall': return { ...site, clock, version: String(season(clock, z)) + ':' + milling(clock, z) };
    case 'husk':
    case 'scales': return { ...site, clock, version: season(clock, z) };
    case 'lorry': return { ...site, clock, version: mill.lorryState(clock, z, seed) };
    default: return site;
  }
}

export function sites(works, x, z, r, env) {
  let clock;
  const out = [];
  works.forEach((work, i) => {
    if (Math.abs(work.x - x) > r + 250 || Math.abs(work.z - z) > r + 250) return;
    work.sites ||= sitesOf(work, i);
    for (const s of work.sites) {
      if (Math.hypot(s.x - x, s.z - z) >= r + s.r) continue;
      if (env && (work.kind === 'mill' || work.kind === 'rpc')) {
        clock ||= { day: env.day, hour: env.hour };
        out.push(atTime(s, clock));
      } else out.push(s);
    }
  });
  return out;
}

export function* build(site, env, out) {
  const h = yield* stand(site, env, out);
  if (h) yield* SHAPES[site.piece.shape](h, site.piece, site.clock || env) || [];
}
