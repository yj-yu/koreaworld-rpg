// Numbers of a bake: how the measured widths compare with the band the game laid before, and what was narrowed.
import { DEFAULT, widthAt } from './survey-road.mjs';

const at = (list, p) => list.length ? +list[Math.floor(p * (list.length - 1))].toFixed(1) : null;
const spread = list => { list.sort((a, b) => a - b); return Object.fromEntries([5, 25, 50, 75, 95].map(p => ['p' + p, at(list, p / 100)])); };
const km = m => Math.round(m / 100) / 10;

export function createTally() {
  const n = {}, count = (k, v = 1) => { n[k] = (n[k] || 0) + v; };
  const byClass = [1, 2, 3, 4].map(c => ({ c, w: [], from: [], roadKm: 0 })), change = [], tracks = [];
  let road = 0, side = 0, none = 0, trackM = 0, sharedRows = 0, besideKerb = 0;
  return {
    count,
    road(r, rows, sides, runs) {
      const C = byClass[r.c - 1], covered = new Set();
      runs.forEach((list, k) => {
        for (const run of list) {
          const span = run.at(-1)[0] - run[0][0];
          if (!run[0][1]) { none += span; for (const q of rows) if (q.s >= run[0][0] && q.s <= run.at(-1)[0]) covered.add(q); continue; }
          side += span;
          rows.forEach((q, i) => {
            if (q.s < run[0][0] || q.s > run.at(-1)[0]) return;
            covered.add(q);
            const [w, off, track] = widthAt(run, q.s), sec = sides[k][i].sec;
            C.w.push(w); change.push(w - DEFAULT[r.c]);
            if (sec) { C.from.push(sec.from - r.w / 2); if (sec.shared) sharedRows++; }
            if (track) { tracks.push(track); trackM += 4; if (off < 1) besideKerb++; }
          });
        }
      });
      const L = rows.at(-1).s * covered.size / rows.length;
      road += L; C.roadKm += L;
    },
    fit(hit, w, f) { count('fitted'); if (hit) { count('narrowed by ' + hit); count('metres lost', w - f); } },
    summary: () => ({
      roadKm: km(road), sideKm: km(side), noPavementKm: km(none), trackKm: km(trackM),
      classes: byClass.map(({ c, w, from, roadKm }) => ({ c, before: DEFAULT[c], roadKm: km(roadKm), sideKm: km(w.length * 4), width: spread(w), kerbBeyondGame: spread(from) })),
      change: { ...spread(change), narrowerBy03: +(change.filter(v => v < -.3).length / change.length).toFixed(3), within03: +(change.filter(v => Math.abs(v) <= .3).length / change.length).toFixed(3), widerBy03: +(change.filter(v => v > .3).length / change.length).toFixed(3) },
      track: { ...spread(tracks), fromKerb: +(besideKerb / tracks.length).toFixed(2), sharedRows }, ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, Math.round(v)])),
    }),
  };
}
