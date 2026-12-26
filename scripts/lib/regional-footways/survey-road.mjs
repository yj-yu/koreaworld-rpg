// One road against the survey: sections across it every 4 m on both sides, and what may be drawn of them.
import { spans } from './areas.mjs';
import { section } from './section.mjs';
import { profile } from './profile.mjs';
import { clamped } from './obstacles.mjs';
import { sideAt } from '../../../public/structs/footways/match.js';

const LOOK = 14; // metres beyond the kerb of the game
export const DEFAULT = [4, 4, 3, 3, 1.8]; // the band the game lays by road class (PROFILE[5] of src/worker-tables.js)

// ctx: { edges, roads, blocks, tally }. Gives { rows, sides: [runs, runs] } or null when the survey has nothing here.
export function surveyRoad(road, rows, { edges, roads, blocks, tally }) {
  const half = road.w / 2, length = rows.at(-1).s, sides = [1, -1].map(side => rows.map(r => {
    const nx = -r.uz * side, nz = r.ux * side, sec = section(spans(edges, r.x, r.z, nx, nz, half + LOOK), road.c, half);
    if (!sec) return { s: r.s, sec };
    // A pavement beside a frontage road, or on the far side of a divided street, belongs to the carriageway next to it.
    const mine = !roads.nearer(r.x + nx * sec.from, r.z + nz * sec.from, r.ux, r.uz, Math.max(0, sec.from - half), road);
    if (!mine) tally.count('others');
    return { s: r.s, sec: mine ? sec : false };
  }));
  if (!sides.some(R => R.some(r => r.sec))) return null;
  const has = R => R.map(r => !!r.sec), runs = sides.map((R, k) => profile(R, has(sides[1 - k]), length));
  if (!runs.some(r => r.length)) return null;
  tally.road(road, rows, sides, runs);
  runs.forEach((list, k) => { for (const run of list) if (run[0][1]) { fitRun(run, road, rows, k ? -1 : 1, blocks, tally); settle(run); } });
  return { sides: runs };
}

// Narrow a run where something of the game stands in it. A node is added where the free width changes.
function fitRun(run, road, rows, side, blocks, tally) {
  const half = road.w / 2, free = [];
  for (const r of rows) {
    if (r.s < run[0][0] || r.s > run.at(-1)[0]) continue;
    const [w] = widthAt(run, r.s), [f, hit] = clamped(blocks, { x: r.x, z: r.z, nx: -r.uz * side, nz: r.ux * side, half }, w, road);
    // A street that opens right at the kerb is a junction. The builder ends the pavement there.
    const cut = hit && !(hit === 'road' && f < 1.5) ? f : null;
    tally.fit(cut === null ? null : hit, w, f);
    if (cut !== null) free.push([Math.round(r.s), Math.max(1, Math.round(cut * 10) / 10)]);
  }
  if (!free.length) return;
  const at = new Map(run.map(n => [n[0], n]));
  for (const [s, w] of free) {
    for (const q of [s - 4, s, s + 4]) if (q > run[0][0] && q < run.at(-1)[0] && !at.has(q)) at.set(q, [q, ...widthAt(run, q)]);
    const n = at.get(s); if (n && n[1] > w) at.set(s, [s, w, n[2], n[3]]);
  }
  const all = [...at.values()].sort((a, b) => a[0] - b[0]);
  // A track that no longer fits beside a metre of pavement is left out.
  for (const n of all) if (n[2] + n[3] > n[1] && n[1] - n[3] < 1 && n[3] < 1.8) n[2] = n[3] = 0;
  run.splice(0, run.length, ...all);
}

// As the game reads it (public/structs/footways/match.js), to 0.1 m.
export const widthAt = (run, s) => sideAt([run], s).map(v => Math.round(v * 10) / 10);

// Each value was smoothed and rounded by itself: a track may stand out of its band by a few centimetres.
function settle(run) {
  const round = v => Math.round(v * 10) / 10;
  for (const n of run) {
    n[1] = round(n[1]); n[3] = Math.max(0, Math.min(round(n[3]), n[1]));
    n[2] = n[3] ? Math.max(0, Math.min(round(n[2]), round(n[1] - n[3]))) : 0;
  }
}
