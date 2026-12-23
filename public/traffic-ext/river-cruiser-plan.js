// Han river sightseeing boat: one plan for the model (./boat-models.js, ./boat-details.js) and its rooms (./river-cruiser-cabin.js). Metres, x across, z towards the bow, y above the water line.
// Overall size from the 999 t boat that sails from Yeouido: 66 x 13.8 m, two enclosed halls below an open deck (Sukbak Magazine,
// 2026, articleView idxno=66385). The rooms, stairs, seats and heights are estimates of the usual layout, not a survey of that boat.
const { cos, sin, PI, max, min } = Math;
export const Y1 = 1.75, Y2 = 5.0, Y3 = 8.0, SLAB = 0.28;              // decks: main, upper, open top; thickness of a deck
export const H1 = { hw: 5.4, zb: -25.5, zf: 21.5, rb: 0.6, rf: 3.6 };  // main hall
export const H2 = { hw: 4.9, zb: -20, zf: 17, rb: 0.6, rf: 3.2 };      // upper lounge
export const D2 = { hw: 6.6, zb: -27, zf: 22.2, rb: 0.8, rf: 4.2 };    // upper deck
export const D3 = { hw: 5.7, zb: -21.6, zf: 17.6, rb: 0.8, rf: 3.8 };  // open top
export const BRIDGE = { hw: 2.7, zb: 6.5, zf: 12.4 }, CREW = 4.6;      // wheelhouse; crew only ahead of CREW
export const GATE = { z: -21.5, w: 1.8 };                              // boarding gate in the rail and door of the hall, both sides
export const DOORS1 = [{ side: 1, at: GATE.z, w: 1.8 }, { side: -1, at: GATE.z, w: 1.8 }, { side: 0, at: 0, w: 1.4 }];   // side 0: aft wall, at = x
export const DOORS2 = [{ side: 0, at: -2.6, w: 1.4 }, { side: 1, at: 10.6, w: 1.2 }, { side: -1, at: 10.6, w: 1.2 }];
export const HEAD = 2.3, SILL = 0.72, WALL = 0.12;                     // tops of doors and glass, window sill, wall thickness
// stairs climb along z: x, width, from (z0, y0) to (z1, y1)
export const STAIRS = [
  { x: 4.1, w: 1.25, z0: -19.4, y0: Y1, z1: -14.8, y1: Y2, room: true },
  { x: 4.7, w: 1.0, z0: -31.5, y0: Y1, z1: -26.95, y1: Y2 }, { x: -4.7, w: 1.0, z0: -31.5, y0: Y1, z1: -26.95, y1: Y2 },
  { x: 0, w: 1.2, z0: -25.9, y0: Y2, z1: -21.55, y1: Y3 },
];
export const WELL = { x0: 3.4, x1: H2.hw - WALL, z0: -18.4, z1: -14.8 }; // opening over the indoor stair
export const PARTITION = { z: -12, gap: 2.6 };
export const TOILET = { x0: -5.28, x1: -1.5, z0: -25.38, z1: -23.2 }, STORE = { x0: 3.4, x1: 5.28, z0: -25.38, z1: -23.2 };
export const BARS = [{ y: Y1, x: -H1.hw + WALL, z0: -19, z1: -12.6 }, { y: Y2, x: -H2.hw + WALL, z0: -17.6, z1: -12.4 }]; // wall side x, counter 1.7 m in front of it
export const STAGE = { z: 12, h: 0.4 };

const tables = [], chairs = [];
// main hall: round tables for six
for (const x of [-3.65, 0, 3.65]) for (let k = 0; k < 5; k++) {
  const z = -9.7 + k * 3.55; tables.push({ x, z, y: Y1, r: 0.72, h: 0.73 });
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) * PI / 3; chairs.push({ x: x + 1.0 * sin(a), z: z + 1.0 * cos(a), y: Y1, yaw: a + PI }); }
}
// upper lounge: low tables with armchairs, two rows facing the bow
for (const z of [-8.6, -3.2, 2.2, 7.4]) { tables.push({ x: 0, z, y: Y2, r: 0.42, h: 0.5 }); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; chairs.push({ x: 1.0 * sin(a), z: z + 1.0 * cos(a), y: Y2, yaw: a + PI, arm: true }); } }
for (const [z, n] of [[12.7, 7], [14.3, 5]]) for (let i = 0; i < n; i++) chairs.push({ x: (i - (n - 1) / 2) * 0.86, z, y: Y2, yaw: 0, arm: true });
// upper lounge booths along both windows: two benches across a table
export const BOOTHS = []; for (const s of [1, -1]) for (let k = 0; k < 7; k++) { const z = -10.6 + k * 2.75; if (s > 0 && z < -13) continue; BOOTHS.push({ s, z }); }
export const BENCH = { x: 3.75, len: 1.9, d: 0.46, off: 0.82 };
// stern terrace of the upper deck, benches on the open top
for (const s of [1, -1]) for (const z of [-25.3, -23.3, -21.3]) { tables.push({ x: s * 3.7, z, y: Y2, r: 0.42, h: 0.73, out: true }); for (const e of [1, -1]) chairs.push({ x: s * 3.7 + e * 0.8, z, y: Y2, yaw: -e * PI / 2, out: true }); }
export const DECK_BENCHES = []; for (let k = 0; k < 8; k++) for (const s of [1, -1]) DECK_BENCHES.push({ x: s * 2.5, z: -17.4 + k * 2.4, len: 3 });
export const TABLES = tables, CHAIRS = chairs;

/** half breadth of the main deck inside the rail */
export const halfAt = z => { const t = (z + 32.6) / 65, u = max(0, (t - 0.7) / 0.3); return 6.72 * (0.94 + 0.06 * min(1, max(0, t / 0.2))) * max(0, cos(min(1, u) * PI / 2)) ** 0.68; };
/** Rail of the main deck, side s, from the stern to the stem, open at the gate: outline points [x, z] */
export const sideRail = s => { const P = [-32.6, -29, -26, GATE.z - GATE.w / 2, GATE.z + GATE.w / 2, -10, 0, 10, 13, 16, 19, 22, 24.5, 26.5, 28.5, 30, 31].map(z => [s * halfAt(z), z]); return { aft: P.slice(0, 4), gate: P.slice(3, 5), fore: P.slice(4) }; };
/** Rails of the upper decks along the outline P of plan(), with gaps for the stairs and past the crew line */
export const rails2 = P => { const q = P.length / 4, z = P[3 * q][1], x = STAIRS[1].x, h = STAIRS[1].w / 2; return [[...P.slice(0, 3 * q), [-x - h, z]], [[-x + h, z], [x - h, z]], [[x + h, z], ...P.slice(3 * q), P[0]]]; };
export const rails3 = P => { const q = P.length / 4, z = P[3 * q][1], h = STAIRS[3].w / 2, e = P[2 * q][0]; return [[[h, z], ...P.slice(3 * q), [-e, CREW], [e, CREW], ...P.slice(2 * q, 3 * q), [-h, z]]]; };
/** Where the gangway lands, both sides (threshold y above the origin of the boat) */
export const DOORS = [1, -1].map(s => ({ x: s * 6.75, z: GATE.z, y: Y1, w: GATE.w }));
/** Every seat: place of the hips, seat height, the way the sitter faces (0 = the bow) */
export const SEATS = [
  ...chairs.map(c => ({ at: [c.x, c.y, c.z], yaw: c.yaw })),
  ...BOOTHS.flatMap(({ s, z }) => [1, -1].flatMap(e => [-0.5, 0.45].map(d => ({ at: [s * BENCH.x + d, Y2, z + e * BENCH.off], yaw: e > 0 ? PI : 0 })))),
  ...DECK_BENCHES.flatMap(b => [-1, 0, 1].map(d => ({ at: [b.x + d, Y3, b.z], yaw: 0 }))),
];
