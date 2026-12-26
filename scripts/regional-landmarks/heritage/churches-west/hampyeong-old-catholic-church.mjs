// Former Hampyeong Catholic Church, 1952: two brick storeys, parish rooms below and the church above, octagonal belfry on the front gable.
// Run: node scripts/regional-landmarks/heritage/churches-west/hampyeong-old-catholic-church.mjs
import { createHeritageBuilder } from '../../../lib/heritage-park-kit.mjs';
import { finishSite, flat, lathe, prism, rect } from '../../../lib/modern-kit.mjs';
import { box, brickLines, cornice, doorLeaves, downpipe, face, facing, hole, louvres, plane, skin, surround, voussoirs } from './parts-wall.mjs';
import { finial, gableRoof, spire } from './parts-roof.mjs';
import { flight } from './parts-stone.mjs';

const b = createHeritageBuilder({ seed: 1952, emissive: [.8, .6, .34], matteOpts: { rough: .88, metal: 0 } });
const BRICK = '#7e3d35', JOINT = '#74382f', HEAD = ['#6f342d', '#8a463b'], SAND = '#a29480', WHITE = '#e4e3dc', DARK = '#231f1e', GLASS = '#465058', ROOF = ['#6c6f66', '#66695f', '#72756b', '#474a43'];
const F = .25, X = 4.75, ZF = 14.3, ZB = -14.4, MID = 4.05, EAVE = 8.7, RIDGE = 11.1, BX = 2.05, BZ = 14.85;
const glass = { glass: GLASS, frame: '#cfcdc4', trim: SAND };
function brick(e, outline, holes, y0, y1, step = .42) { skin(b, e, outline, holes, BRICK, { reveal: JOINT, trim: SAND }); brickLines(b, e, .02, e.len - .02, y0, y1, holes, JOINT, step); }

// ---- flanks: six bays, twin arched windows for the church over plain windows of the parish rooms ----------------------
for (const s of [-1, 1]) {
  const e = s > 0 ? plane([X, ZF], [X, ZB]) : plane([-X, ZB], [-X, ZF]), n = 6, w = e.len / n, up = [], low = [];
  for (let i = 0; i < n; i++) for (const k of [-.68, .68]) {
    up.push(hole('round', (i + .5) * w + k, 5.35, .98, 2.5, { ...glass, bars: [2, 4], lit: (i + (k > 0)) % 3 === 0 }));
    if (i !== 2 || k < 0) low.push(hole('low', (i + .5) * w + k, F + 1.05, 1, 1.75, { ...glass, bars: [2, 3], lit: i === 4 }));
  }
  const door = hole('low', 2.5 * w + .68, F, 1.1, 2.35, { fill: DARK, sill: 0 });
  brick(e, box(0, e.len, -3, EAVE), [...up, ...low, door], F + .3, EAVE - .3); doorLeaves(b, e, 2.5 * w + .68, F, 1.02, 2.1, -.17, '#4d3a30', { cols: 2, rows: 4 });
  for (const h of up) surround(b, e, h, .17, .06, SAND); for (const h of [...low, door]) voussoirs(b, e, h, .26, .03, HEAD);
  cornice(b, e, 0, e.len, [[5.02, 5.2, .1], [MID - .1, MID + .1, .07], [EAVE - .35, EAVE - .22, .08], [EAVE - .22, EAVE - .08, .16]], SAND, false);
  e.bar(b, 0, e.len, -3, F + .1, 0, .08, '#8d8a82', { low: false });
  for (const i of [0, 2, 4, 6]) downpipe(b, e, Math.min(e.len - .2, Math.max(.2, i * w)), .1, EAVE - .1, '#c9c6bc');
}
const y = gableRoof(b, { hw: X, from: ZB, to: ZF, eave: EAVE, ridge: RIDGE, over: .6, ends: [.5, .5], tones: ROOF, edge: '#5d4337', soffit: '#7a5f4d', cap: '#565950', rows: 8, cols: 12 });
{ const e = plane([X, ZB], [-X, ZB]); brick(e, [[0, -3], [e.len, -3], [e.len, EAVE - .1], [X, RIDGE - .1], [0, EAVE - .1]], [-2.6, 2.6].flatMap(k => [hole('round', X + k, 5.35, .98, 2.5, { ...glass, bars: [2, 4], lit: k > 0 }), hole('low', X + k, F + 1.05, 1, 1.75, { ...glass, bars: [2, 3] })]), F + .3, EAVE - .4); cornice(b, e, 0, e.len, [[5.02, 5.2, .1]], SAND, false); }

// ---- front gable and its projecting middle, which carries the belfry -------------------------------------------------------
{
  const e = plane([-X, ZF], [X, ZF]), lights = [-3.4, 3.4].map(k => hole('round', X + k, 5.5, .95, 1.75, { ...glass, bars: [2, 3], lit: k > 0 }));
  brick(e, [[0, -3], [e.len, -3], [e.len, EAVE - .1], [X, RIDGE - .1], [0, EAVE - .1]], lights, F + .3, EAVE - .3); for (const h of lights) surround(b, e, h, .2, .08, WHITE);
  const m = plane([-BX, BZ], [BX, BZ]), top = 11.2, sh = 10.55, porch = hole('round', BX, MID + .1, 1.75, 3.45, { fill: DARK, sill: 0, depth: .4 }), slits = [-.55, .55].map(k => hole('round', BX + k, 8.25, .68, 1.75, { fill: null, trim: SAND }));
  brick(m, [[0, -3], [m.len, -3], [m.len, sh], [BX + 1.35, top], [BX - 1.35, top], [0, sh]], [porch, ...slits], F + .3, sh - .2);
  surround(b, m, porch, .3, .08, SAND); for (const h of slits) { louvres(b, m, h, '#5b5148'); voussoirs(b, m, h, .24, .03, HEAD); }
  doorLeaves(b, m, BX, MID + .1, 1.68, 2.45, -.38, '#4d3a30', { cols: 4, rows: 4 });
  for (const s of [-1, 1]) {
    const f = s > 0 ? plane([BX, BZ], [BX, ZF - 2.4]) : plane([-BX, ZF - 2.4], [-BX, BZ]); skin(b, f, box(0, f.len, -3, sh), [], BRICK); brickLines(b, f, s > 0 ? 0 : f.len - .55, s > 0 ? .55 : f.len, F + .3, sh - .2, [], JOINT);
    facing(b, [[s * (BX + .1), sh, BZ + .1], [s * 1.3, top + .06, BZ + .1], [s * 1.3, top + .06, ZF - 2.4], [s * (BX + .1), sh, ZF - 2.4]], SAND, [s * .3, 1, 0]); facing(b, [[s * (BX + .1), sh, BZ + .1], [s * 1.3, top + .06, BZ + .1], [s * 1.3, top - .14, BZ + .1], [s * (BX + .1), sh - .2, BZ + .1]], SAND, [0, 0, 1]);
  }
  skin(b, plane([BX, ZF - 2.4], [-BX, ZF - 2.4]), [[0, y(BX) - .5], [2 * BX, y(BX) - .5], [2 * BX, sh], [BX + 1.35, top], [BX - 1.35, top], [0, sh]], [], BRICK);
  prism(b, rect(-1.35, 1.35, ZF - 2.4, BZ), top - .1, top + .06, SAND);
}
// ---- belfry: eight brick faces with arched openings, corbelled foot, crown and slated spire ----------------------------------
{
  const c = 13.55, r = 1.2, y0 = 11.2, y1 = 14.55, P = (i, k) => { const a = (i - .5) * Math.PI / 4 + Math.PI / 2, R = k / Math.cos(Math.PI / 8); return [R * Math.cos(a), c + R * Math.sin(a)]; };
  const ring = (p, hex) => lathe(b, 0, c, p.map(([k, v]) => [k / Math.cos(Math.PI / 8), v]), hex, { sides: 8, smooth: false, a0: Math.PI / 8, a1: 17 * Math.PI / 8 });
  ring([[1.36, y0 - .3], [1.36, y0 + .35], [1.28, y0 + .42]], BRICK); ring([[1.28, y0 + .42], [1.4, y0 + .5], [1.4, y0 + .62], [r, y0 + .72]], HEAD[1]);
  for (let i = 0; i < 8; i++) {
    const e = plane(P(i + 1, r), P(i, r)), h = hole('round', e.len / 2, y0 + 1, .56, 1.85, { fill: null, trim: SAND, depth: .16 });
    skin(b, e, box(0, e.len, y0 + .6, y1), [h], BRICK, { reveal: JOINT }); surround(b, e, h, .13, .06, SAND); louvres(b, e, h, '#574b42', { step: .31 });
    for (const u of [.05, e.len - .05]) e.bar(b, u - .06, u + .06, y0 + .72, y1 - .1, 0, .08, HEAD[1], { ends: true, low: false });
  }
  ring([[r, y1 - .18], [1.45, y1 - .06], [1.45, y1 + .22], [1.36, y1 + .24], [.9, y1 + .28]], SAND);
  spire(b, 0, c, [[1.02, y1 + .26], [.55, y1 + 1.5], [.08, y1 + 2.75]], { sides: 8, tones: ['#6f6458', '#675c51', '#786c5f'], hip: '#4d443b' }); finial(b, 0, y1 + 2.75, c, 1.15, '#54504a');
}
// ---- concrete gallery round the front with its stair, brick parapet over a white slab, thin white columns ----------------------
{
  const x0 = -6.9, x1 = 5.9, z1 = 17.7, z0 = 7.4, zs = 13.6, lane = -X, low = .9, H = MID + .05;
  prism(b, [[x0, zs], [lane, zs], [lane, ZF], [x1, ZF], [x1, z1], [x0, z1]], H - .32, H, WHITE, { bottom: true, roofHex: '#9b968c' });
  const brickSide = (e, o) => { skin(b, e, o, [], BRICK); face(b, { P: (s, v) => e.P(s, v, -.14), n: e.n.map(v => -v) }, o, [], 0, JOINT); };
  const para = (p, q) => { const e = plane(p, q); brickSide(e, box(0, e.len, H, H + .95)); e.bar(b, 0, e.len, H + .95, H + 1.05, -.16, .05, SAND); };
  para([x0, z1], [x1, z1]); para([x1, z1], [x1, ZF]);
  // stair along the left flank: solid string, treads between two parapets
  const e = plane([x0, z0], [x0, z1]), k = e.len - (z1 - zs), o = [[0, low], [k, H], [e.len, H]];
  brickSide(e, [...o, [e.len, H + .95], [k, H + .95], [0, low + .95]]);
  for (const [[a, ya], [c, yc]] of [[o[0], o[1]], [o[1], o[2]]]) { facing(b, [e.P(a, ya - .32, .04), e.P(c, yc - .32, .04), e.P(c, yc, .04), e.P(a, ya, .04)], WHITE, e.n); facing(b, [e.P(a, ya + .95, .05), e.P(c, yc + .95, .05), e.P(c, yc + .95, -.17), e.P(a, ya + .95, -.17)], WHITE, [0, 1, 0]); facing(b, [e.P(a, ya + .85, .05), e.P(c, yc + .85, .05), e.P(c, yc + .95, .05), e.P(a, ya + .95, .05)], WHITE, e.n); }
  facing(b, [[x0, low - .32, z0], [lane, low - .32, z0], [lane, H - .32, zs], [x0, H - .32, zs]], WHITE, [0, -1, 0]);
  flight(b, (x0 + lane) / 2, zs, lane - x0 - .1, H, low - .1, { n: 18, tread: (zs - z0) / 18, ry: Math.PI, deep: -.05, hex: '#aaa59a' }); flight(b, (x0 + lane) / 2, z0, lane - x0, low - .1, 0, { n: 5, tread: .3, ry: Math.PI });
  for (const [x, z] of [[x0 + .2, z1 - .2], [-3.9, z1 - .2], [-.9, z1 - .2], [2.6, z1 - .2], [x1 - .2, z1 - .2], [x1 - .2, ZF + .5], [x0 + .2, zs]]) prism(b, rect(x - .13, x + .13, z - .13, z + .13), -3, H - .3, WHITE);
  flat(b, rect(x0, x1, ZF - .1, z1), .1, '#a19d95'); prism(b, rect(x0, x1, ZF, z1), -3, .1, '#8f8b83', { top: false });
  // doorway of the parish rooms, notice board and a blank hanging sign
  const f = plane([-X, BZ + .02], [X, BZ + .02]), g = plane([-X, ZF + .02], [X, ZF + .02]);
  f.quad(b, X - 1.7, X + .5, .1, 2.75, 0, DARK); for (const u of [-1.7, -.6, .5]) f.bar(b, X + u - .05, X + u + .05, .1, 2.75, 0, .08, '#6d5a4c'); f.bar(b, X - 1.75, X + .55, 2.7, 2.85, 0, .1, '#6d5a4c'); for (const u of [-1.55, -.45]) f.quad(b, X + u, X + u + .8, .3, 2.55, .02, '#d9b770', 2);
  g.bar(b, X + 2.2, X + 4.4, 1, 2.65, 0, .12, WHITE); g.quad(b, X + 2.3, X + 4.3, 1.1, 2.55, .13, '#7f8a8c'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 4) g.quad(b, X + 2.38 + i * .49, X + 2.78 + i * .49, 1.18 + j * .46, 1.56 + j * .46, .14, '#d8d5ca');
  prism(b, rect(-3.75, -2.35, z1 - .3, z1 - .22), 2.55, 3.45, '#eceae4', { bottom: true }); for (const x of [-3.5, -2.6]) prism(b, rect(x - .02, x + .02, z1 - .28, z1 - .24), 3.4, H - .3, DARK);
}
await finishSite(b, { id: 'hampyeong-old-catholic-church', name: '구 함평성당', en: 'Former Hampyeong Catholic Church', gu: '함평', enGu: 'Hampyeong', lat: 35.062292, lon: 126.516478, ry: 1.6952, night: 1.1,
  footprint: [[-7, 7], [-5.3, 7], [-5.3, -15], [5.3, -15], [5.3, 14], [6, 14], [6, 17.9], [-7, 17.9]], coll: [[-X, X, ZB, BZ, 11], [-6.9, -X, 7.4, 13.6, 4.5], [-7, -6.6, 13.6, 17.7, 5], [5.5, 5.9, 17.3, 17.7, 5]],
  notes: 'Korea Heritage Service open API (https://www.khs.go.kr), record 79-0001170000000: begun in 1949, destroyed in the war, finished in 1952. Parish rooms on the ground floor, church on the upper floor, octagonal bell tower in the middle of the front, 581.8 m2 on two floors. Plan and heading from the mapped outline. Front, gallery and stair after the official photograph. Estimated: heights, the lower windows, the right flank and the back. The hanging sign is left blank.' });
