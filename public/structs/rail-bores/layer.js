// The tunnels of one rebuild of the rail mesh (props-ext/railways.js): which ones are near, their levels, the track lines
// for the trains, the drawing, and the openings for structs/tunnels.js.
import { createBoreTable } from './index.js';
import { hillBehind, layBore } from './level.js';
import { drawBore } from './draw.js';
import { openingOf } from './openings.js';
import { pieceIndex, walkOut } from './chain.js';
import { RUN, agree, applyProfile, cuttingOf, levelAlong, profile } from './approach.js';
import { drawCutting } from './cutting.js';
import { createMemory } from './memory.js';
import { beside, carried } from './carry.js';
import { MOUTH } from './codec.js';
const key = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10);

// Where the drawn piece of track i ends at mouth e, and how many metres inside the tube that is.
function tipOf(t, i, e) {
  const T = t.tracks[i], n = t.leads[i][e], at = k => e ? T[T.length - 1 - k] : T[k];
  let deep = 0;
  for (let k = 0; k < n; k++) deep += Math.hypot(at(k + 1)[0] - at(k)[0], at(k + 1)[1] - at(k)[1]);
  return { tip: at(n), k: key(...at(n)), deep };
}

export function createRailBores({ url, heightAt, onReady }) {
  // The rail mesh was built without tunnels while the table was on its way. Build again only where there are some.
  let seen = null;
  const table = createBoreTable(url, () => { if (seen && table.near(...seen).length) onReady?.(); }), game = () => globalThis.__game;
  // The terrain as it is without openings, null where none is loaded: a mouth must not see the hole it made itself.
  const ground = (x, z) => {
    const s = game()?.streamer;
    if (s?.groundReady) return s.groundReady(x, z) ? s.terrainHeightAt(x, z) : null;
    const h = heightAt(x, z);
    return Number.isFinite(h) ? h : null;
  };
  const LIFT = .25; // the bed of a regional track over the ground (KR_LIFT of railways.js)
  const bed = (x, z) => { const g = ground(x, z); return g == null ? null : g + LIFT; };
  const askGround = (x, z) => game()?.streamer?.korea?.groundAt?.(x, z) ?? Promise.resolve(null);
  const memory = createMemory({ ask: askGround, lift: LIFT, onNews: () => { if (laid.length) onReady?.(); } });
  let marks = [], laid = [], ends = new Map(), ways = new Map(), on = new Map();
  return {
    // Before the pieces are drawn: the approaches to every mouth near by. pieces: [[x, z, clearance, state], ...] each.
    begin(x, z, r, pieces) {
      ends = new Map(); ways = new Map(); on = new Map();
      seen = [x, z, r];
      const near = table.near(...seen); if (!near.length) return;
      const index = pieceIndex(pieces);
      for (const t of near) {
        const sides = (t.kind === MOUTH ? [0] : [0, 1]).map(e => {
          const parts = [], made = t.tracks.map((T, i) => {
            const { tip, deep } = tipOf(t, i, e), way = walkOut(index, tip, deep + RUN), G = way && profile(way.Q, bed, deep);
            if (G) for (const [p, part] of way.parts) parts.push([p, part, G]);
            return G;
          });
          const level = agree(made);
          return { e, made, parts, level, hill: level != null && hillBehind(t, e, level, ground) };
        });
        // No hill at either mouth: no tunnel is drawn there, and the track stays on the ground as it was.
        if (!sides.some(s => s.hill)) continue;
        for (const { e, made, parts, level } of sides) if (level != null) {
          ways.set(t.id + ':' + e, made);
          for (const [p, part, G] of parts) (on.get(p) || on.set(p, []).get(p)).push([part, G]);
        }
      }
    },
    // Height that the approach of a mouth gives a piece d metres along, or null: the banks (rail-bank) end there.
    held(p, d) {
      for (const [part, G] of on.get(p) || []) { const q = part.from + (part.back ? part.length - d : d); if (q <= G.at(-1)[5]) return q < G[0][5] ? G[0][2] : levelAlong(G, q); }
      return null;
    },
    // p: a piece given to begin, S: the points drawn for it
    grade(S, p) { for (const [part, G] of on.get(p) || []) applyProfile(S, part, G, ground); },
    // Each regional track piece reports the height of its two ends: [x, z, bed height, ...].
    piece(S) { for (const s of [S[0], S.at(-1)]) ends.set(key(s[0], s[1]), s[2]); },
    // Lays the tunnels within r metres. Returns the lines that carry the trains through.
    lay(x, z, r) {
      laid = [];
      for (const t of table.near(x, z, r)) {
        const joined = t.tracks.map((T, i) => [ends.has(tipOf(t, i, 0).k), t.kind !== MOUTH && ends.has(tipOf(t, i, 1).k)]);
        const met = [0, 1].map(e => joined.some(j => j[e])), within = !met[0] && !met[1] && t.tracks.some(T => beside(T, x, z) < t.w);
        if (!met[0] && !met[1] && !within) continue;
        if (t.kind !== MOUTH) for (const e of [0, 1]) if (!met[e]) memory.want(t, e);
        const b = layBore(t, (a, c) => ends.get(key(a, c)) ?? null, ground, e => memory.get(t, e));
        if (!b) continue;
        for (const e of [0, 1]) if (met[e] && ground(...b.P.at(e ? -1 : 0)) != null) memory.seen(t, e, b.y(e ? b.L : 0), b.cover[e]);
        b.cuttings = [0, 1].map(e => b.cover[e] < 0 ? null : cuttingOf(ways.get(t.id + ':' + e) || []));
        b.carry = b.lines.map((l, i) => carried(l.runs, x, z, r + 200, ...joined[i])).filter(Boolean);
        laid.push(b);
      }
      marks = laid.flatMap(b => [b.P[0], b.P.at(-1)].map(p => [p[0], p[1], ground(...p)]));
      return laid.flatMap(b => b.carry);
    },
    // Terrain tiles come in late and get finer: did the hill at a mouth move since the tunnels were laid? Compared with the
    // uncut terrain. The height the player walks on is the floor of the cutting there, and would always look like a change.
    moved() { return marks.some(([x, z, h]) => { const g = ground(x, z); return g != null && (h == null || Math.abs(g - h) > .5); }); },
    *draw(kit, x, z, r, low) {
      for (const b of laid) {
        yield* drawBore(kit, b, x, z, r, low, ground);
        for (const C of b.cuttings) if (C && Math.hypot(C[0][0] - x, C[0][1] - z) < r) { drawCutting(kit, C, b.t.w / 2, ground); yield; }
      }
    },
    open() { game()?.tunnels?.setRailBores?.(laid.map(openingOf)); },
    close() { laid = marks = []; game()?.tunnels?.setRailBores?.([]); },
    // Inside a drawn tube? For the masts of the map that stand there.
    inside(x, z) {
      return laid.some(b => b.P.some((p, i) => {
        const q = b.P[i + 1]; if (!q) return false;
        const dx = q[0] - p[0], dz = q[1] - p[1], u = ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1);
        return u >= 0 && u <= 1 && Math.hypot(x - p[0] - dx * u, z - p[1] - dz * u) < b.t.w / 2 + 1;
      }));
    },
    get laid() { return laid; },
  };
}
