// What people beyond about 40 m hold: the shapes of props.js with a tenth of the triangles, and arms that hold them.
// The far crowd plays baked walks, so holding is baked too: a clip with a gesture on it (`plain+umbrella.L`), and for every
// step where the thing is. Everything goes into the draw of held.js.
import { createBody } from './pose.js';
import { jointsOf, measure } from './poser.js';
import { HELD } from './props.js';

const STEPS = 24, ROWS = 3500, KEEP = 40;          // baked steps, rows the walks may fill with us, seconds an unused shape stays
const SEEN = { umbrella: 400, stroller: 220, trolley: 160 };          // metres, 110 for the rest
// gestures worth an arm of their own from afar; telephones have recorded walks already
const ARMS = new Set(['umbrella', 'umbrella_share', 'umbrella_fold', 'stroller', 'trolley', 'leash']), AS = { umbrella_fold: 'umbrella' };

export function createFarThings({ THREE, bank, props, held, levels }) {
  const shapes = new Map(), bodies = [], tables = new Map(), box = new THREE.Box3(), m = new THREE.Matrix4(); let clock = 0, budget = 0, gone = false;
  // one body per shared rig, standing at the origin
  const bodyOf = rig => bodies[rig] ||= (() => { const r = levels.rigs[rig], b = createBody(THREE, bank, { ...r, skirt: -1 }), bind = jointsOf({ list: r.bones }); return { b, who: { bones: b.bones, bind, marks: measure(bind) } }; })();

  function shapeOf(name, colour, side) {
    const key = `${name} ${colour || ''} ${side}`; let s = shapes.get(key); if (s) { s.seen = clock; return s; } if (budget < 1) return null; budget--;
    const h = props.hold(bodyOf(0).who, name, { side, colour, parent: null, coarse: true }), g = h.object.geometry; s = { h, g, low: box.setFromBufferAttribute(g.attributes.position).min.y, seen: clock }; shapes.set(key, s); return s;
  }
  // the clip with a hold on it, made the first time it is asked for
  function clipFor(base, holds) {
    if (!holds.length) return base; const name = `${base}+${holds.map(h => `${h.name}.${h.side}`).join('+')}`; if (bank.clips.has(name)) return name; if (levels.walks.used > ROWS) return null;
    bank.clips.set(name, { ...bank.clips.get(base), name, holds }); return name;
  }
  // where a thing in the hand is at every step of a clip, for one rig: STEPS matrices, relative to the feet
  function tableOf(rig, clip, name, side) {
    const key = `${rig} ${clip} ${name} ${side}`; let t = tables.get(key); if (t) return t; if (budget < 1) return null; budget--;
    const { b, who } = bodyOf(rig), c = bank.clips.get(clip), h = props.hold(who, name, { side, parent: null }); t = new Float32Array(STEPS * 16);
    for (let i = 0; i < STEPS; i++) { b.play(c, i / STEPS); h.update(0); h.object.updateMatrix(); h.object.matrix.toArray(t, i * 16); } h.dispose(); tables.set(key, t); return t;
  }
  const line = new Float32Array(16), far = {
    begin(dt) { clock += dt; budget = 2; for (const [k, s] of shapes) if (clock - s.seen > KEEP) { s.h.dispose(); shapes.delete(k); } },
    // One light thing anywhere: a name of props.js, a matrix in the world, a colour. The origin is the hand, or the floor for what rolls.
    put(name, matrix, colour) { const s = shapeOf(name, colour, 'R'); if (s) held.later(s.g, matrix.elements); return !!s; },
    // One far person. on: createActor().active(). needs, parked: as for held.js. Returns the clip to play; `far.drew` tells whether everything found its place.
    show(body, clip, on, needs, parked) {
      const info = body.info; far.drew = false; if (!info) return clip; const c = bank.clips.get(clip), holds = [], hands = new Set();
      for (const a of on) { const name = AS[a.name] || a.name; if (!ARMS.has(name) || a.ending || c.kind === 'sit') continue; const both = name === 'stroller', mine = both ? ['L', 'R'] : [a.side]; if (mine.some(x => hands.has(x))) continue; mine.forEach(x => hands.add(x)); holds.push({ name, side: a.side }); }
      holds.sort((a, b) => (a.name < b.name ? -1 : 1)); const base = holds.length ? (c.stride > 0 ? (/^(run|jog|sprint|kid)/.test(c.name) ? c.name : 'plain') : 'stand') : clip, play = clipFor(base, holds) || clip;
      if (!body.seen) { far.drew = true; return play; } let all = true; const k = (info.scale || 1) * body.size, co = Math.cos(body.yaw) * k, si = Math.sin(body.yaw) * k, p = body.position, f = (body.phase - Math.floor(body.phase)) * STEPS, i = Math.floor(f) % STEPS, j = (i + 1) % STEPS, w = f - Math.floor(f);
      for (const x of needs) {
        const grip = HELD[x.name]?.[0]; if (!grip || /^(phone|tip|line|cup)$/.test(grip) || body.distance > (SEEN[x.name] || 110) || x.fold >= .995) continue; const s = shapeOf(x.name, x.colour, x.side), t = s && tableOf(info.rig, play, x.name, x.side); if (!t) { all = false; continue; }
        const wide = (1 - .86 * (x.fold || 0)) * (x.wide || 1); for (let q = 0; q < 16; q += 4) { const a = i * 16 + q, b = j * 16 + q, z = q === 0 || q === 8 ? wide : 1, X = (t[a] + (t[b] - t[a]) * w) * z, Y = (t[a + 1] + (t[b + 1] - t[a + 1]) * w) * z, Z = (t[a + 2] + (t[b + 2] - t[a + 2]) * w) * z; line[q] = co * X + si * Z; line[q + 1] = Y * k; line[q + 2] = co * Z - si * X; line[q + 3] = q === 12 ? 1 : 0; }
        line[12] += p.x; line[13] += p.y; line[14] += p.z; held.later(s.g, line);
      }
      for (const [name, colour, x, z, a, y] of parked) { if (body.distance > (SEEN[name] || 110)) continue; const s = shapeOf(name, colour, 'R'); if (!s) { all = false; continue; } const c1 = Math.cos(body.yaw), s1 = Math.sin(body.yaw); m.makeRotationY(body.yaw + a).setPosition(p.x + c1 * x + s1 * z, p.y + y - s.low, p.z - s1 * x + c1 * z); held.later(s.g, m.elements); }
      far.drew = all; return play;
    },
    drew: false, get shapes() { return shapes.size; }, get tables() { return tables.size; },
    dispose() { if (gone) return; gone = true; for (const s of shapes.values()) s.h.dispose(); shapes.clear(); tables.clear(); },
  };
  return far;
}
