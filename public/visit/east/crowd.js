// Where a crowd stands and how it behaves: rows behind a line with gaps, everyone on real free ground. The figures are parts of the mesh of the sight.
import { visitor, poseVisitor, VISITOR } from './people.js';

const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** n places as people really stand: in twos, threes and fours that keep together, singles between them, denser at the front, nobody in line.
 *  [x, z]: middle of the front, yaw: the way there is something to see, wide: metres along the front, gap and deep: room for one person beside
 *  and behind another, bend: how far the wings come forward. In a group one or two turn to the others. Pure. */
export function rows(n, [x, z], yaw, { wide = 12, gap = 1.0, deep = 1.25, bend = 0 } = {}) {
  const out = [], near = gap * .58, rowsDeep = Math.max(2.4, Math.ceil(n * gap / wide) * deep * 1.5), c = Math.cos(yaw), s = Math.sin(yaw), at = [];
  for (let g = 0; out.length < n && g < n * 40; g++) {
    const size = 1 + Math.floor(hash(g + 3) * hash(g + 51) * 5), u0 = (hash(g * 3 + 1) - .5) * wide, v0 = hash(g * 3 + 2) ** 1.7 * rowsDeep, spin = hash(g + 9) * 6.28;
    for (let i = 0; i < size && out.length < n; i++) {
      const a = spin + i / size * 6.28, r = size > 1 ? gap * (.42 + .16 * size) : 0, u = u0 + Math.sin(a) * r, v = Math.max(0, v0 + Math.cos(a) * r * .8); if (at.some(([p, q]) => Math.hypot(p - u, q - v) < near)) continue;
      // what one looks at: mostly the sight, at times a friend, a few look about
      const h = hash(g * 7 + i * 13 + 5), friend = size > 1 && h > .74 ? Math.atan2(Math.sin(u0 - u), Math.sin(v - v0)) : 0, off = (h - .37) * .9, w = -v - bend * u * u;
      at.push([u, v]); out.push({ x: x + c * u + s * w, z: z - s * u + c * w, yaw: yaw + (friend ? Math.max(-1.7, Math.min(1.7, friend)) : h < .06 ? 1.9 : off), k: hash(out.length + 9) });
    }
  }
  return out;
}

/** Drops places that are in a building, on a road, in the water or on a step. free(x, z): may somebody stand there, ground(x, z): height */
export function settle(places, free, ground, y0, step = 2.2) {
  const out = []; for (const p of places) { if (!free(p.x, p.z)) continue; const y = ground(p.x, p.z); if (Math.abs(y - y0) < step) out.push({ ...p, y }); } return out;
}

/** The game's test for settle(): solid ground without a wall, a carriageway or water. gap: room round a person */
export function openGround(G, gap = .35) {
  const at = { x: 0, y: 0, z: 0 };
  return (x, z) => { const c = G.streamer?.collider; if (!c || G.coverAt(x, z) === 3 || c.kindAt?.(x, z) === 1) return false; at.x = x; at.z = z; at.y = G.heightAt(x, z); return !c.hits?.(at, gap); };
}

/** T: shapes of the mesh, first: bone of the first figure. Places are world metres, the origin of the mesh is [ox, oy, oz] */
export function createCrowd(T, first, places, [ox, oy, oz], options = {}) {
  T.lit = options.lit || 0;          // the light of an event on them at night
  // A seated visitor can carry working equipment in the same draw.
  const figure = options.figure || visitor;
  let bones = 0;
  const F = places.map((p, i) => {
    const b = first + bones, sit = p.sit ?? options.sit;
    const parts = figure(T, b, i + (options.seed || 0), { ...options, sit });
    bones += parts.bones ?? VISITOR;
    return { ...p, ...parts, x: p.x - ox, y: p.y - oy, z: p.z - oz, b, sit, on: false };
  });
  T.lit = 0; let t = 0, turn = 0;
  return {
    F, bones,
    /** share: how many of them are here now, 0 to 1. A third is moved in each frame, all of them while they cheer */
    step(R, dt, share, mood) {
      t += dt; turn = (turn + 1) % 3; const n = Math.round(F.length * share), all = mood.cheer > 0 || mood.clap > 0;
      for (let i = 0; i < F.length; i++) {
        const f = F[i];
        if (i >= n) {
          if (f.on) { f.on = false; R.hide(f.b, f.bones ?? VISITOR); }
          continue;
        }
        if (!f.on && options.canReturn && !options.canReturn(f)) continue;
        if (all || !f.on || i % 3 === turn) (f.pose || poseVisitor)(R, f.b, f, t, mood);
        f.on = true;
      }
    },
  };
}
