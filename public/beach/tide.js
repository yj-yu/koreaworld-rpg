// Bathers of beaches with a wide flat follow the water: at low tide it stands far out, and whoever was placed along the line of high water would be on dry sand.
//   Waders stand where it reaches the knees, everybody else where it is too deep to stand, up to the rope. Once the flat is dry as far as the rope only waders are left.
// at(x, z): { dry, depth, sink } of public/nature/flat-walk.js, or null where there is no flat or the water is deeper than a wader stands in.
// No THREE and no DOM. Distances are estimates.
export const REACH = 240;                  // metres from the line of high water: nobody walks further out to bathe
const PIECE = 16, STEP = 12, KNEE = .2;    // metres along the beach that share one edge, of the first look outwards, of water a wader wants
const { abs, ceil, max, min } = Math;

/** How far out the water is at s metres along the beach: { wade, deep } in metres from the line of high water. All 0: nothing is bared */
export function edge(shore, s, at) {
  const f = d => { const [x, z] = shore.at(s, d); return at(x, z); }, shallow = d => { const p = f(d); return !!p && p.depth < KNEE; };
  let bared = -1; for (let d = 2; d <= REACH + STEP; d += STEP) if (shallow(d)) bared = d; else if (bared >= 0 && d - bared > STEP * 2) break;
  if (bared < 0) return { wade: 0, deep: 0 };
  let wade = bared; while (wade < bared + STEP && shallow(wade)) wade += 2;
  let deep = wade; while (deep < wade + 60 && f(deep)) deep += 4;
  return { wade, deep };
}

export function createTide(shore) {
  const n = ceil(shore.length / PIECE), edges = Array(n).fill(null); let next = 0;
  return {
    /** Looks at `few` pieces of the beach, all of them the first time. Call it now and then */
    look(at, few = 5) { for (let i = edges[0] ? min(few, n) : n; i--; next = (next + 1) % n) edges[next] = edge(shore, (next + .5) * PIECE, at); },
    /** Puts one guest of the water where the water is. Returns whether they are there at all */
    place(g, at, pace = 0) {
      const e = edges[max(0, min(n - 1, Math.floor(g.s / PIECE)))]; if (!e) return true; const home = g.d0 ??= g.d, lift = g.lift0 ??= g.lift; let d = home, here = true;
      if (e.wade) {
        if (g.kind === 'wade') { d = e.wade + min(1, (home - 1.5) / 10) * max(2, min(30, e.deep - e.wade - 2)); here = d <= REACH; }
        else { const top = (g.top || 70) - 3; here = e.deep < top - 4; d = here ? e.deep + 1 + min(1, max(0, home - 7) / max(1, top - 7)) * (top - e.deep - 1) : home; }
      }
      const gap = d - g.d; if (abs(gap) > .05) { g.d = !pace || abs(gap) > 9 ? d : g.d + max(-pace, min(pace, gap)); const [x, z] = shore.at(g.s, g.d); if (!g.v) { g.x = x; g.z = z; } }
      if (g.kind === 'wade') { const p = e.wade && at(g.x, g.z); g.lift = p ? -(p.depth + (p.sink || 0)) : e.wade ? -.9 : lift; }
      return here;
    },
  };
}
