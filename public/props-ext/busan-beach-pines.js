// Pine belts of the seaside park at Dadaepo, behind the beach. Outlines read by eye from an aerial view (reference only).
//   ESTIMATES: height and spacing of the trees. They stand in the shared pools of street-trees.js.
import { rnd } from './site-kit.js';

const { floor, hypot, min, max, cos, sin } = Math;
/** Pine belts, outlines [x, z, ...] */
export const PINES = [
  [175273.5, 279526.5, 175292.4, 279525.3, 175312.5, 279528.9, 175313.7, 279543.6, 175309, 279565.5, 175301.9, 279577.7, 175313.7, 279599.6, 175313.7, 279614.2, 175304.3, 279616.6, 175287.7, 279597.2, 175273.5, 279575.2],
  [175322, 279550.9, 175331.5, 279565.5, 175351.6, 279585, 175364.6, 279609.3, 175377.6, 279631.3, 175398.9, 279645.9, 175420.2, 279648.3, 175425, 279662.9, 175415.5, 279687.3, 175396.6, 279682.4, 175368.2, 279662.9, 175344.5, 279636.1, 175320.8, 279599.6, 175316.1, 279575.2],
  [175314.9, 279616.6, 175327.9, 279610.6, 175344.5, 279621.5, 175358.7, 279648.3, 175377.6, 279670.2, 175408.4, 279692.2, 175408.4, 279704.4, 175394.2, 279711.7, 175377.6, 279697, 175344.5, 279667.8, 175316.1, 279636.1],
  [175429.7, 279653.2, 175448.6, 279655.6, 175460.5, 279672.7, 175455.7, 279692.2, 175462.8, 279711.7, 175486.5, 279721.4, 175504, 279737, 175518.2, 279744.3, 175537.1, 279758.9, 175541.9, 279780.9, 175541.9, 279810.1, 175556.1, 279822.3, 175573, 279811, 175586, 279850, 175580, 279880, 175544.2, 279844.2, 175515.8, 279815, 175473.2, 279778.4, 175425.9, 279737, 175407, 279715, 175420.2, 279689.7],
  [175484.1, 279609.3, 175500.7, 279602, 175524.4, 279621.5, 175526.7, 279648.3, 175533.8, 279672.7, 175552.8, 279687.3, 175581.2, 279716.5, 175583.5, 279733.6, 175564.6, 279740.9, 175533.8, 279711.7, 175519.6, 279677.6, 175496, 279641, 175481.8, 279624],
  [175344.5, 279511.9, 175365.8, 279524.1, 175382.4, 279546, 175401.3, 279567.9, 175434.4, 279572.8, 175439.2, 279594.7, 175415.5, 279587.4, 175377.6, 279575.2, 175361.1, 279546],
  [175479.4, 279458.3, 175490, 279451, 175490, 279472.9, 175479.4, 279487.5, 175472.3, 279509.4, 175465.2, 279507, 175469.9, 279477.8],
];
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
// As in the woods of Seoul (nature/park-woods.js): full trees within NEAR metres, a SHARE is seen from afar, the rest fills the wood up within FILL
const GAP = 8.6, BLOCK = 60, NEAR = 8, SHARE = .5, FILL = 60;
/** Pines [x, z, height] by blocks of BLOCK m, so that far ones can be left out together */
export function pines() {
  const by = new Map();
  for (let i = floor(175270 / GAP); i * GAP < 175590; i++) for (let j = floor(279450 / GAP); j * GAP < 279885; j++) {
    const x = (i + .5 + (rnd(i, j) - .5) * .7) * GAP, z = (j + .5 + (rnd(j, i + 9) - .5) * .7) * GAP;
    if (!PINES.some(P => inside(P, x, z))) continue;
    const k = floor(x / BLOCK) + ',' + floor(z / BLOCK);
    if (!by.has(k)) by.set(k, []);
    by.get(k).push([x, z, 6.5 + 3 * rnd(i + 5, j)]);
  }
  return [...by.values()];
}
/** Instance matrices and bounding ball for streamer.addTrees */
function grove(list, ground) {
  const m = new Float32Array(list.length * 16), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  list.forEach(([x, z, h], i) => {
    const y = ground(x, z), r = rnd(x, z) * 6.28, c = cos(r) * h, s = sin(r) * h;
    m.set([c, 0, -s, 0, 0, h, 0, 0, s, 0, c, 0, x, y, z, 1], i * 16);
    [x, y, z].forEach((v, k) => { lo[k] = min(lo[k], v); hi[k] = max(hi[k], v + (k === 1 ? h : 0)); });
  });
  return { m, ball: [...lo.map((v, k) => (v + hi[k]) / 2), hypot(...lo.map((v, k) => hi[k] - v)) / 2 + 4] };
}

/** Plants the belts and returns what takes them away again. g: the game, ground: height of the ground */
export function plantPines(g, ground) {
  let gone = false;
  // no tree on the paths of the park
  const S = [...new Set([[175300, 279560], [175400, 279640], [175500, 279720], [175560, 279820]].flatMap(([x, z]) => g?.streamer?.roadSegsAround?.(x, z, 130, 9) || []))];
  const path = ([x, z]) => S.some(q => { const u = q.bx - q.ax, v = q.bz - q.az, t = max(0, min(1, ((x - q.ax) * u + (z - q.az) * v) / (u * u + v * v || 1))); return hypot(x - q.ax - u * t, z - q.az - v * t) < q.w / 2 + .7; });
  const blocks = (g?.streamer?.addTrees ? pines() : []).map(all => {
    const list = all.filter(t => !path(t)), few = list.filter(([x, z]) => rnd(x, z + 4) < SHARE), rest = list.filter(t => !few.includes(t));
    return { list, few, rest, x: list.reduce((a, t) => a + t[0], 0) / list.length, z: list.reduce((a, t) => a + t[1], 0) / list.length, own: null, fill: null };
  }).filter(b => b.list.length);
  const plant = list => { if (!list.length) return () => {}; const { m, ball } = grove(list, ground), off = g.streamer.addTrees('pine', m, ball, NEAR); if (off.group) off.group.name = 'site-dadaepo-pines'; return off; };
  for (const b of blocks) b.own = plant(b.few);
  const wood = () => {
    const c = g?.camera?.position; if (gone || !c) return;
    for (const b of blocks) { const d = hypot(b.x - c.x, b.z - c.z); if (!b.fill && d < FILL) { b.fill = plant(b.rest); return; } if (b.fill && d > FILL + 40) { b.fill(); b.fill = null; } }
  };
  const timer = setInterval(wood, 400), data = g?.scene?.userData, before = data?.lakeTree; // street-trees.js draws its costly branches closer in inside a wood
  const lake = (x, z) => { let q = before?.(x, z) ?? Infinity; for (const b of blocks) if (hypot(b.x - x, b.z - z) < BLOCK + 40) for (const t of b.list) q = min(q, hypot(t[0] - x, t[1] - z)); return q; };
  if (data) data.lakeTree = lake;
  return () => { gone = true; clearInterval(timer); if (data?.lakeTree === lake) data.lakeTree = before; for (const b of blocks) { b.own?.(); b.fill?.(); } };
}
