// Gate range with a raised gate (soteul daemun): two low ranges of rooms and stores and between them a taller gate under its own roof.
import { tileRoof } from './parts-roof.mjs';
import { C, quad } from './parts-site.mjs';
import { frame, wing } from './parts-wing.mjs';
import { palette } from './parts-fills.mjs';

/**
 * x, z, turn: middle of the gate, facing out. left, right: bays of the ranges seen from outside. front, rear: { l, r } fillings of the
 * ranges from outside and from the yard, both from left to right as seen. tall: how much the gate stands higher. top: kind of its roof ends.
 */
export function gateRange(s, { x, z, turn = 0, y = 0.2, H = 2.35, D = 2.4, gate = 2.6, tall = 0.95, left, right, front = {}, rear = {}, ends = ['gable', 'gable'], top = 'gable', white = '#d9cdb4', leaf = '#5d4735', over = 0.95, open = 1.35, stone, look = {}, up = 0.05, sides = {} }) {
  const f = s.k.at(x, z, turn), hp = Math.PI / 2, sum = a => a.reduce((p, v) => p + v, 0), out = [], fill = palette({ white });
  for (const [bx, q, id] of [[left, -1, 'l'], [right, 1, 'r']]) {
    if (!bx?.length) continue;
    const L = sum(bx), u = q * (gate / 2 + L / 2), p = f.w([u, 0, 0]), end = ends[q < 0 ? 0 : 1], o = end === 'hip' ? over : 0.65;
    out.push(wing(s, { x: p[0], z: p[2], turn: f.m[3], y, up, H, B: 0.16, spare: true, bx, bz: [D], zone: white, over, out: q < 0 ? [o, 0.42] : [0.42, o], ends: q < 0 ? [end, 'joint'] : ['joint', end], rise: 1.3, s: front[id], n: rear[id], [q < 0 ? 'w' : 'e']: [sides[id] ?? fill.plain()], stone, look: { lift: 0.2, course: 0.95, ...look } }));
  }
  const T = H + tall, G = frame(f, { bx: [gate], bz: [D], y, H: T, B: 0.18, zone: white, over: 1 }), ridge = out[0]?.ridge ?? y + H;
  for (const q of [1, -1]) {
    for (const e of [1, -1]) { const X = q * gate / 2, Z = e * D / 2; f.box(X - 0.25, X + 0.25, y - 0.4, y + 0.12, Z - 0.25, Z + 0.25, C.stoneHi, { amt: 0.12, low: 0.8 }); f.box(X - 0.14, X + 0.14, y + 0.1, y + T, Z - 0.14, Z + 0.14, C.timber, { skip: 'tb', low: 0.8 }); }
    const v = f.at(q * gate / 2, 0, q * hp); fill.plain({ rails: [0.3, 0.68] })(v, -D / 2, D / 2, y, y + T - 0.3);
    const g = f.at(q * (gate / 2 - 0.2), D / 2 - 0.35, q > 0 ? Math.PI + open : -open); // leaves folded back into the way through
    g.box(0, gate / 2 - 0.22, y + 0.16, y + H - 0.32, -0.04, 0.04, leaf, { skip: 'b', amt: 0.1 }); for (const e of [0.45, 1.75]) g.box(0.05, gate / 2 - 0.3, y + e - 0.06, y + e + 0.06, -0.075, 0.075, leaf, { skip: 'b', low: 0.7 });
  }
  const w = f.at(0, D / 2 - 0.35), h = y + H - 0.3;
  w.box(-gate / 2 + 0.12, gate / 2 - 0.12, h, h + 0.2, -0.1, 0.1, C.timber, { skip: 'ew' }); w.box(-gate / 2 + 0.12, gate / 2 - 0.12, y - 0.5, y + 0.14, -0.1, 0.1, C.timber, { skip: 'bew' });
  for (let i = 1; i < 10; i++) { const u = -gate / 2 + gate * i / 10; w.box(u - 0.03, u + 0.03, h + 0.2, y + T - 0.3, -0.03, 0.03, C.timber, { skip: 'tb' }); }
  quad(f, -gate / 2, gate / 2, -0.6, y, D / 2 + 0.1, C.stoneDark); f.poly([[-gate / 2, y, D / 2 + 0.1], [gate / 2, y, D / 2 + 0.1], [gate / 2, y, -D / 2 - 0.1], [-gate / 2, y, -D / 2 - 0.1]], '#a4947a'); s.block(f, -gate / 2, gate / 2, -D / 2, D / 2, y);
  const roof = tileRoof(f, { course: 0.54, rear: 0.75, rafters: 0.6, a: -gate / 2 - 0.85, b: gate / 2 + 0.85, ends: [top, top], end: 0.85, Z: D / 2, over: 1, plate: G.plate, rise: 1.3, lift: 0.4, split: 0.5, gable: leaf, ...look });
  return { f, wings: out, roof, ridge, G };
}
