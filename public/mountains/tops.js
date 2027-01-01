// The sites of the summits for the shared mesh of public/nature/index.js: which pieces stand near the player, on which ground and in which season.
//   Rocks, cairns, cable rails, the flag pole and the name stone are built by hill-tops.js, the way up by approach.js, the rest by the modules named in OWN.
//   A site is named after its ground, month and whiteness; when one of them changes, the new version replaces the old (`was`).
import { peaksNear } from './nearby.js';
import { TONES, metres, xz } from './peaks.js';
import { REACH, topOf } from './top-rule.js';
import { today, whiteness, wind } from './state.js';
import { frost } from './frost.js';
import { approach, build as trail } from './approach.js';
import { goals, notice } from './facts.js';
import { build as hill, gentle } from '../nature/hill-tops.js';
import { build as plants, stand } from './plants.js';
import { SHELTERS } from './places.js';
import { tower, TOWERS } from './drystone.js';
import { deck, mast, oldstele, carving, pebbles } from './extras.js';
import { build as yard } from './shelters.js';
import { gate, GATES } from './gates.js';
const { hypot, round, floor } = Math, G = () => globalThis.__game;
const EXTRA = { deck, mast, oldstele, carving, pebbles };
const alone = [...SHELTERS.map(s => ({ ...s, make: yard, r: 36 })), ...GATES.map(g => ({ ...g, make: gate, r: g.off + 20 }))].map(s => { const [x, z] = xz(s.lat, s.lon); return { ...s, x, z }; });

/** The ground round (x, z) is there: its chunk is loaded and the collider knows the buildings */
export function loaded(x, z, r) {
  const st = G()?.streamer; if (!st) return true; // outside the game (tests)
  for (let i = floor((x - r) / 500); i <= floor((x + r) / 500); i++) for (let j = floor((z - r) / 500); j <= floor((z + r) / 500); j++) if (st.roadsOfChunk(i, j, true) === null) return false;
  return st.collider?.warmAt?.(x, z, 3) !== false;
}
const found = new Map();
/** Top of a peak on the ground as it is now: { x, z, y, off, ver }. Worked out again when the ground is refined (ver counts up) */
export function summit(p, H) {
  const sign = [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40]].map(([a, b]) => round(H(p.x + a, p.z + b) * 10)).join(), f = found.get(p.id); if (f?.sign === sign) return f;
  const t = { ...topOf(H, p), sign, ver: (f?.ver || 0) + 1 }; found.set(p.id, t); return t;
}
/** Shape of the name stone: the parks set natural rocks; elsewhere about every third is a dressed slab */
export const stoneOf = p => ({ stone: [p.top, metres(p)], shape: p.park || p.i % 3 ? 'n' : 'c' });
/** Pieces of one summit: [{ part, make, r, ... }]. t: its top, white: { snow, rime }, month */
export function pieces(p, t, env, white, month) {
  const base = { p, i: p.i, x: t.x, z: t.z, seed: p.i * 17 + 5, parts: p.parts, tones: TONES[p.rock] || [[.69, .655, .59], [.585, .57, .535]], month, white }, out = [];
  const { bare, towers, ...c } = p.parts; if (bare) return out;
  out.push({ ...base, part: 'top', make: hill, r: 14, c: { ...c, rock: TONES[p.rock], ...(p.marked ? {} : stoneOf(p)) } });
  if (stand(p.parts).length) out.push({ ...base, part: 'green', make: plants, r: 30 });
  for (const k in EXTRA) if (p.parts[k]) out.push({ ...base, part: k, make: EXTRA[k], r: 20 });
  if (towers) { // in a row from south to north on the far side of the stone
    const a = gentle(env.H, t.x, t.z), x = t.x - Math.sin(a) * 6.5, z = t.z - Math.cos(a) * 6.5; TOWERS.forEach((_, n) => out.push({ ...base, part: 'tower' + n, make: tower, n, x, z: z + (1 - n) * 5.2, r: 3 }));
  }
  return out;
}
const before = new Map(), named = (s, id, tail) => { const slot = id + ':' + (s.part || s.k), k = `p${slot}:${tail}`, b = before.get(slot); if (b?.k !== k) before.set(slot, { k, was: b?.k }); return { ...s, k, was: before.get(slot).was }; };
const kept = new Map();
function updateBoard(p, state, day) {
  state.day = day.no;
  const text = notice(p, day);
  const signature = JSON.stringify(text);
  if (state.signature === signature) return;
  state.signature = signature;
  if (state.trail.at(-1)?.t === 'board') state.trail.pop();
  if (text) {
    state.trail.push(named({ ...state.board, notice: text }, p.id + 't', state.tail + '.' + day.no));
  }
}

/** Everything of the summit p, made once for each state */
function all(p, env) {
  const t = summit(p, env.H), white = whiteness(p.id, t.y), day = today(), tail = [t.ver, white.snow, white.rime, day.m].join('.'), k = kept.get(p.id);
  if (k?.tail === tail) {
    if (k.day !== day.no && k.board) updateBoard(p, k, day);
    return k;
  }
  const n = { tail, tops: pieces(p, t, env, white, day.m).map(s => named(s, p.id, tail)), trail: [] };
  if (!p.marked && !p.parts.bare) {
    // Reserve the board position even on days when there is no notice.
    // The board is the only part that can change in the middle of a month.
    for (const part of approach({ p, x: t.x, z: t.z }, env, goals(p), null, true)) {
      const piece = { ...part, white, make: trail };
      if (part.t === 'board') n.board = piece;
      else n.trail.push(named(piece, p.id + 't', tail));
    }
    if (n.board) updateBoard(p, n, day);
  }
  // Soil sections slice one approach by distance. Each carries the entire
  // way, so share its points once for vegetation clearance.
  const path = n.trail.find(s => s.t === 'soil')?.way.pts || [];
  for (const s of n.tops) s.path = path;
  kept.set(p.id, n); return n;
}
export function sites(kind, x, z, r, env) {
  const out = [], put = s => { if (hypot(s.x - x, s.z - z) < r + s.r) out.push(s); };
  for (const p of peaksNear(x, z, r + 300)) if (loaded(p.x, p.z, REACH[p.near] + 20)) all(p, env)[kind].forEach(put);
  if (kind === 'tops') for (const s of alone) if (hypot(s.x - x, s.z - z) < r + s.r && loaded(s.x, s.z, 40)) { const y = env.H(s.x, s.z), white = whiteness(s.k, y), day = today(); put(named({ ...s, white, day }, 'x', [round(y * 2), white.snow, white.rime, day.m, s.off ? day.d : 0].join('.'))); }
  return out;
}
export function* build(s, env, out) { const w = wind().to; frost(out.far, s.white.snow, s.white.rime, w); frost(out.near, s.white.snow, s.white.rime, w); yield* s.make(s, env, out); }
