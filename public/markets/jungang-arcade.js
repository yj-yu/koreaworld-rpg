// The arcade below Seoul Jungang market: a narrow white passage with a bend, raw fish restaurants at the stairs, glass fronted craft studios behind them.
//   Facts: opened 1971, about 400 m in the shape of an L, 98 shops, some 40 of them studios of Seoul Art Space Sindang since 2009, passage open 7:30 to 24 h, joined to
//   Sindang station in December 2025 (sisul.or.kr, sfac.or.kr). The passage here is a shortened one of 52 m; order of the shops, sizes and prices are estimates (추정).
import { visitor } from '../lib/visitor.js';
import { goodsMaterial } from './kit/sheets.js';
import { maker } from './kit/build.js';
import { lin, tools } from './jungang-build.js';
const { sin, cos, PI, hypot, max, min, abs } = Math, G = () => globalThis.__game;
export const OPEN = [7.5, 24], CRAFT = [10, 19], FISH = [11, 23];
const within = ([a, b], h) => h >= a && h < b;
export const availableAt = (s, p, h) => within(s.kind === 'fish' ? FISH : CRAFT, h) && hypot(s.x - p.x, s.z - p.z) < s.r;
export const W = 1.7, LEN = 30, FAR = 22, HIGH = 2.55, BAY = 3.3, DEEP = 1.9, ROOM = 3.4;
/** Every shop: middle of its front, side it looks to (yaw), what it is. open: a room one can walk into */
export const SHOPS = [
  ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: -W, z: 2.2 + BAY * (i + .5), yaw: PI / 2, kind: ['fish', 'fish', 'clay', 'glass', 'metal', 'thread', 'print', 'clay'][i], open: i === 0 || i === 2 })),
  ...[0, 1, 2, 3, 4, 5, 6].map(i => ({ x: W, z: 2.2 + BAY * (i + .5), yaw: -PI / 2, kind: ['fish', 'glass', 'print', 'thread', 'clay', 'metal', 'shut'][i] })),
  ...[0, 1, 2, 3, 4].map(i => ({ x: 4.2 + BAY * (i + .5), z: LEN - 2 * W, yaw: 0, kind: ['wood', 'glass', 'shut', 'clay', 'thread'][i] })),
  ...[0, 1, 2, 3, 4, 5].map(i => ({ x: .6 + BAY * (i + .5), z: LEN, yaw: PI, kind: ['print', 'wood', 'metal', 'shut', 'glass', 'clay'][i] })),
].map((s, n) => ({ ...s, n }));
const TITLE = { fish: ['수산 횟집', '모둠회 매운탕', '#123c69', '#ffffff'], clay: ['흙과 불 공방', '도자', '#f3efe6', '#5a3a26'], glass: ['유리 공방', '램프워킹', '#eef4f5', '#1f5d74'], metal: ['금속 공방', '은세공', '#2d3034', '#e6dcc0'], thread: ['실과 천 공방', '직조 자수', '#f6e4dc', '#93384a'], print: ['판화 공방', '종이 인쇄', '#f4d94a', '#22222a'], wood: ['나무 공방', '목공', '#5b3b24', '#f2dfbf'], shut: ['창작아케이드', '전시 준비 중', '#e6e7e6', '#6a7074'] };
export const ORDER = Object.keys(TITLE);
/** true where a body of .3 m cannot stand */
export function hit(x, z) {
  const r = .3, lane = x > -W + r && x < W - r && z > .1 && z < LEN - r || z > LEN - 2 * W + r && z < LEN - r && x > -W + r && x < FAR - r; if (lane) return false;
  for (const s of SHOPS) if (s.open) { const a = (x - s.x) * -1, b = abs(z - s.z); if (a > -.35 && a < ROOM - r && b < BAY / 2 - r - .05) { if (s.kind === 'fish') return hypot(a - 1.35, z - s.z - .55) < .62 || a > 2.45; return hypot(a - 1.74, z - s.z - .3) < .5 || a > 2.75; } }
  return true;
}
function titles(THREE) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1280; const g = c.getContext('2d'), F = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.textBaseline = 'middle';
  ORDER.forEach((k, i) => { const [a, b, bg, ink] = TITLE[k], y = i * 128; g.fillStyle = bg; g.fillRect(0, y, 512, 128); const q = g.createLinearGradient(0, y, 0, y + 128); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(0,0,0,.10)'); g.fillStyle = q; g.fillRect(0, y, 512, 128); g.fillStyle = ink; g.font = `${i % 2 ? 700 : 900} 60px ${F}`; g.textAlign = 'left'; g.fillText(a, 26, y + 68, 300); g.font = `600 25px ${F}`; g.textAlign = 'right'; g.fillText(b, 496, y + 72, 138); g.globalAlpha = .5; g.fillRect(346, y + 38, 2, 56); g.globalAlpha = 1; });
  g.fillStyle = '#f7f5ec'; g.fillRect(0, 1024, 512, 256); g.fillStyle = '#123c69'; g.fillRect(0, 1024, 512, 46); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 28px ${F}`; g.fillText('차 림 표', 256, 1048); [['모둠회 (소)', '20,000'], ['광어회', '25,000'], ['매운탕', '15,000'], ['멍게 해삼', '15,000']].forEach(([a, b], i) => { g.fillStyle = '#22262a'; g.font = `700 30px ${F}`; g.textAlign = 'left'; g.fillText(a, 34, 1100 + i * 46); g.textAlign = 'right'; g.fillStyle = '#b3261e'; g.fillText(b, 478, 1100 + i * 46); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export async function build(THREE, { hour, low }, K) {
  const mat = goodsMaterial(K, ['jungang']); mat.userData.keep = true; mat.userData.shop.value = 1; await mat.ready; await mat.painted.catch(() => {});
  const group = new THREE.Group(), m = maker({ x: 0, y: 0, z: 0 }, ['jungang']), T = tools(m), menus = [], panes = [], boards = [], people = [], spots = [], live = within(CRAFT, hour), fishy = within(FISH, hour);
  const WALL = lin(0xe4e4df), FLOOR = [lin(0xc9c8c2), lin(0xbdbcb6)], TRIM = lin(0x3c4043), WOOD = lin(0xa87b4c), STEEL = lin(0xb9bec0), RED = lin(0xb8302a), CEIL = lin(0xeeeeea);
  const flat = (x0, x1, z0, z1, y, col, down) => (down ? T.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, .12) : T.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col, .04));
  const tiles = (x0, x1, z0, z1) => { const n = Math.ceil((x1 - x0) / .85), k = Math.ceil((z1 - z0) / .85); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = (x1 - x0) / n, b = (z1 - z0) / k; flat(x0 + a * i + .004, x0 + a * (i + 1) - .004, z0 + b * j + .004, z0 + b * (j + 1) - .004, .003, FLOOR[(i + j) % 2].map(v => v * (.92 + .16 * abs(sin(i * 7.3 + j * 3.1))))); } flat(x0, x1, z0, z1, 0, lin(0x8f8e88)); };
  tiles(-W, W, 0, LEN); tiles(W, FAR, LEN - 2 * W, LEN); flat(-W, W, 0, LEN, HIGH, CEIL, true); flat(W, FAR, LEN - 2 * W, LEN, HIGH, CEIL, true);
  // yellow blocks for the blind down the middle, tube lamps, pipes under the ceiling
  for (let z = .6; z < LEN - W; z += .32) m.box(0, .003, z, 0, .3, .012, .3, lin(0xd9a821)); for (let x = .4; x < FAR - .6; x += .32) m.box(x, .003, LEN - W, 0, .3, .012, .3, lin(0xd9a821));
  for (let z = 2; z < LEN; z += 2.6) m.box(0, HIGH - .05, z, 0, .22, .05, 1.3, [1, 1, .98], { lit: .95 }); for (let x = 4; x < FAR; x += 2.6) m.box(x, HIGH - .05, LEN - W, 0, 1.3, .05, .22, [1, 1, .98], { lit: .95 });
  m.box(-W + .22, HIGH - .16, LEN / 2, 0, .11, .11, LEN, lin(0xb23a2c)); m.box(W - .2, HIGH - .13, LEN / 2 - W, 0, .08, .08, LEN - 2 * W, STEEL);
  // the stairs back up: seen from the foot, treads in stone with a yellow edge and light from above
  for (let i = 0; i < 9; i++) { m.box(0, i * .17, -.15 - i * .29, 0, 2 * W, .17, .3, lin(0xa9a69c)); m.box(0, i * .17 + .165, -.02 - i * .29, 0, 2 * W, .012, .05, lin(0xd9a821)); } for (const s of [-1, 1]) { T.quad(...(s < 0 ? [[-W, 0, 0], [-W, 0, -3], [-W, 4.4, -3], [-W, HIGH, 0]] : [[W, 0, -3], [W, 0, 0], [W, HIGH, 0], [W, 4.4, -3]]), WALL, .1); for (let i = 0; i < 4; i++) m.box(s * (W - .1), .85 + i * .43, -.3 - i * .73, 0, .04, .06, .75, STEEL); } T.quad([-W, 1.5, -2.75], [W, 1.5, -2.75], [W, 4.4, -2.75], [-W, 4.4, -2.75], [.8, .9, 1], .9);
  // ends and plain walls between the shops
  const wall = (ax, az, bx, bz, lo = 0, hi = HIGH, col = WALL) => T.quad([ax, lo, az], [bx, lo, bz], [bx, hi, bz], [ax, hi, az], col, .06);
  wall(-W, 2.2, -W, 0); wall(W, 0, W, 2.2); wall(-W, LEN, -W, 2.2 + BAY * 8); wall(W, 2.2 + BAY * 7, W, LEN - 2 * W); wall(.6, LEN, -W, LEN); wall(FAR, LEN, .6 + BAY * 6, LEN); wall(W, LEN - 2 * W, 4.2, LEN - 2 * W); wall(4.2 + BAY * 5, LEN - 2 * W, FAR, LEN - 2 * W); wall(FAR, LEN - 2 * W, FAR, LEN);
  m.card('craft', FAR - .03, .7, LEN - W, -PI / 2, { w: 2.2, h: 1.5, lit: .3 });
  for (const s of SHOPS) {
    const c = cos(s.yaw), n = sin(s.yaw), P = (r, u, f) => [s.x + c * r + n * f, u, s.z - n * r + c * f], box = (r, u, f, w, h, d, col, o) => m.box(...P(r, u, f), s.yaw, w, h, d, col, o), card = (name, r, u, f, w, h, lit = .22) => m.card(name, ...P(r, u, f), s.yaw, { w, h, lit }), a = BAY / 2, deep = s.open ? ROOM : DEEP, on = s.kind === 'fish' ? fishy : s.kind !== 'shut' && live, glow = on ? .28 : .03, quad = (q, col, lit) => T.quad(...q.map(p => P(...p)), col, lit), dim = on ? 1 : .35;
    const inside = { fish: lin(0xd9e6e8), clay: lin(0xe8dfd0), glass: lin(0xe9eef0), metal: lin(0x6a6e72), thread: lin(0xeadfd8), print: lin(0xe7e3da), wood: lin(0xcdb38f), shut: lin(0x9a9d9e) }[s.kind].map(v => v * dim);
    // the room behind the glass: back, sides, floor, ceiling, a lamp
    quad([[-a, 0, -deep], [a, 0, -deep], [a, HIGH, -deep], [-a, HIGH, -deep]], inside, glow); quad([[-a, 0, 0], [-a, 0, -deep], [-a, HIGH, -deep], [-a, HIGH, 0]], inside, glow * .8); quad([[a, 0, -deep], [a, 0, 0], [a, HIGH, 0], [a, HIGH, -deep]], inside, glow * .8); quad([[-a, .004, 0], [a, .004, 0], [a, .004, -deep], [-a, .004, -deep]], WOOD.map(v => v * dim * .8), glow * .4); quad([[-a, HIGH - .01, -deep], [a, HIGH - .01, -deep], [a, HIGH - .01, 0], [-a, HIGH - .01, 0]], CEIL.map(v => v * dim), glow * .6); if (on) box(0, HIGH - .07, -deep / 2, 1.2, .05, .12, [1, .97, .9], { lit: 1 });
    const lay = s.kind === 'fish' ? [lin(0xd5dadb), lin(0xc6cdcf)] : [lin(0xb48a5e), lin(0xa67c50), lin(0xbd9468)], nw = s.kind === 'fish' ? 8 : 14; for (let i = 0; i < nw; i++) { const r = -a + BAY * i / nw; quad([[r + .006, .008, 0], [r + BAY / nw - .006, .008, 0], [r + BAY / nw - .006, .008, -deep], [r + .006, .008, -deep]], lay[(i * 5 + s.n) % lay.length].map(v => v * dim), glow * .35); }
    if (s.kind !== 'shut') { // shelves on both side walls with what the shop makes or uses, a dado, a cable tray and boxes
      const hue = { fish: [0xe8e6de, 0x2f6b3a, 0xd6402e, 0x2f5f9a], clay: [0xb39b84, 0xe9e4d8, 0x5f7d86, 0x7d4a35], glass: [0x6fc3d9, 0xd96a7a, 0x7ab87c, 0xe3b54e], metal: [0xc9ccce, 0xc9a24a, 0x55595c, 0xb06a44], thread: [0xb8443a, 0x2f5f8a, 0xe8d9b0, 0x5b7a52], print: [0xe0b040, 0x37424a, 0xd6533c, 0xf0ede4], wood: [0xc79a62, 0x7d5533, 0xe0c394, 0x4d3a2a] }[s.kind].map(lin);
      for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { const u = 1.02 + k * .38, l = deep - 1.0; box(e * (a - .13), u, -deep / 2 - .3, .24, .025, l, s.kind === 'fish' ? STEEL : WOOD); for (let i = 0, d = .1; d < l - .1; i++) { const v = abs(sin(s.n * 13.7 + e * 3 + k * 7.1 + i * 5.3)), h = .1 + .16 * v, col = hue[(i * 3 + k + s.n) % 4].map(q => q * dim), f = -deep / 2 - .3 - l / 2 + d; if (v > .16) { if (s.kind === 'print' || s.kind === 'wood' || v < .4) box(e * (a - .13), u + .025, f, .17, h * .8, .1, col); else T.turn(...P(e * (a - .13), u + .025, f), s.kind === 'fish' ? [[.034, 0], [.034, .15], [.013, .21], [.015, .24]] : [[.04, 0], [.05 + .02 * v, h * .35], [.024 + .02 * v, h * .8], [.036, h]], col, { n: 12 }); } d += .13 + .06 * v; } }
      box(0, 0, -deep + .012, BAY, .09, .02, TRIM); for (let i = 0; i < 3; i++) box(a - .35 - i * .05, i * .27, -deep + .3, .5 - i * .06, .26, .36, lin([0xb58d5c, 0xa67c4d, 0xc39c6c][i]).map(v => v * dim));
    }
    // front: frame, glass, board
    for (const r of [-a + .04, a - .04]) box(r, 0, 0, .08, HIGH, .1, TRIM); box(0, 2.02, 0, BAY, .07, .1, TRIM); boards.push([s, P(0, 2.32, .06)]);
    if (!s.open) { box(0, 0, 0, BAY, .32, .08, TRIM); box(.75, .32, 0, .05, 1.7, .07, TRIM); if (s.kind !== 'fish') panes.push([P(-a, .32, .01), P(a, .32, .01), P(a, 2.02, .01), P(-a, 2.02, .01)]); }
    if (s.kind === 'fish') {
      if (s.open) {
        box(-.2, 0, -deep + .45, 2.6, .85, .6, STEEL); m.tray('flatfish', ...P(-.9, .86, -deep + .42), s.yaw, { w: .6, d: .45 }); m.tray('dryfish', ...P(-.2, .86, -deep + .42), s.yaw, { w: .6, d: .45 }); card('tank', .75, .05, -deep + .2, 1.1, .82, .7); menus.push(P(-.4, 1.62, -deep + .03));
        const [tx, , tz] = P(-.55, 0, -1.35); T.turn(tx, 0, tz, [[.05, 0], [.05, .68]], STEEL, { top: false }).turn(tx, .68, tz, [[.5, 0], [.5, .035]], WOOD, { n: 16 }); for (let i = 0; i < 4; i++) { const g = i / 4 * 2 * PI + .78, sx = tx + cos(g) * .78, sz = tz + sin(g) * .78; T.turn(sx, 0, sz, [[.15, 0], [.13, .4]], STEEL, { n: 10, top: false }).turn(sx, .4, sz, [[.17, 0], [.17, .05]], RED, { n: 12 }); if (i && on && !low) people.push({ x: sx, z: sz, yaw: Math.atan2(tx - sx, tz - sz), mode: 'sit', seatHeight: .45, age: [25, 70] }); if (!i) spots.push({ kind: 'fish', x: sx, z: sz, yaw: Math.atan2(tx - sx, tz - sz), r: 1.7 }); }
        T.turn(tx, .715, tz, [[.13, 0], [.19, .03]], lin(0xf0efe9), { n: 14, top: false }); for (let i = 0; i < 14; i++) { const g = i * 2.4, r = .03 * Math.sqrt(i); m.box(tx + cos(g) * r, .735 + (i % 3) * .008, tz + sin(g) * r, g, .055, .01, .03, i % 3 ? lin(0xf1ddd2) : lin(0xe88f6a)); } T.turn(tx - .25, .715, tz + .1, [[.03, 0], [.03, .16], [.013, .22]], lin(0x2f6b3a), { n: 8 });
        if (on) people.push({ x: P(-.9, 0, -deep + 1.02)[0], z: P(-.9, 0, 0)[2], yaw: s.yaw + PI, mode: 'stand', duty: 'cook', age: [38, 66] });
      } else { for (const [r, u] of [[-.95, .12], [.3, .12], [-.95, 1.05], [.3, 1.05]]) { box(r, u - .06, -.3, 1.24, .06, .5, STEEL); card('tank', r, u, -.05, 1.2, .84, .85); } box(1.25, 0, -.2, .6, 1.9, .3, lin(0xe9eef0)); }
    } else if (s.kind === 'shut') { for (let i = 0; i < 9; i++) box(0, .34 + i * .19, -.12, BAY - .2, .17, .02, lin(0xb4b8b9)); }
    else {
      const pic = { clay: 'ceramics', glass: 'glass' }[s.kind] || 'craft'; card(pic, -.8, .75, -deep + .03, 1.55, 1.2, glow); card(s.kind === 'glass' || s.kind === 'clay' ? 'craft' : 'ceramics', .82, .75, -deep + .03, 1.55, 1.2, glow);
      if (s.open) {
        // the potter's room: wheel, stools, a table of raw pots
        box(1.1, 0, -2.6, .9, .74, .6, WOOD); for (let i = 0; i < 4; i++) { const p = P(.8 + i * .2, .74, -2.55 + (i % 2) * .12); T.turn(...p, [[.05, 0], [.075, .06], [.05, .12], [.055, .13]], lin(0xb39b84), { n: 12, top: false }); } const w = P(-.3, 0, -1.74); T.turn(...w, [[.3, 0], [.3, .46], [.33, .47], [.33, .53]], lin(0x9aa3a8), { n: 16 }); T.turn(w[0], .53, w[2], [[.16, 0], [.16, .02]], STEEL, { n: 16 }); const q = P(-.3, 0, -1.2); T.turn(...q, [[.15, 0], [.15, .38], [.17, .39], [.17, .43]], WOOD, { n: 12 }); spots.push({ kind: 'clay', x: q[0], z: q[2], yaw: s.yaw + PI, wheel: [w[0], .55, w[2]], r: 1.2 }); if (on) people.push({ x: P(.55, 0, -1.7)[0], z: P(.55, 0, -1.7)[2], yaw: s.yaw + PI / 2 + .4, mode: 'stand', duty: 'artist', age: [27, 48] });
      } else {
        box(-.35, .72, -1.0, 1.7, .05, .6, WOOD.map(v => v * dim)); for (const r of [-1.1, .4]) box(r, 0, -1.0, .06, .72, .5, WOOD.map(v => v * dim)); for (let i = 0; i < 5; i++) { const p = P(-1.0 + i * .32, .77, -.9 + (i % 2) * .15), t = [[0x6fc3d9, 0xd96a7a], [0xb39b84, 0xe9e4d8], [0xc9ccce, 0xc9a24a], [0xb8443a, 0x2f5f8a], [0xe0b040, 0x37424a]][(s.n + i) % 5][i % 2]; T.turn(...p, s.kind === 'glass' || s.kind === 'clay' ? [[.04, 0], [.065, .07], [.03, .15], [.035, .17]] : [[.06, 0], [.06, .05 + .03 * (i % 3)]], lin(t).map(v => v * dim), { n: 10 }); }
        if (on && s.n % 2) people.push({ x: P(-.35, 0, -1.5)[0], z: P(-.35, 0, -1.5)[2], yaw: s.yaw, mode: 'stand', duty: 'artist', age: [25, 52] });
      }
    }
  }
  // notices and prints of the studios hung on the bare walls
  const hang = (name, x, z, yaw, w, h) => { m.box(x, 1.45 - h / 2 - .04, z, yaw, w + .08, h + .08, .025, TRIM); m.card(name, x + sin(yaw) * .02, 1.45 - h / 2, z + cos(yaw) * .02, yaw, { w, h, lit: .25 }); };
  hang('glass', -W + .015, 1.15, PI / 2, .9, .68); hang('ceramics', W - .015, 1.15, -PI / 2, .9, .68); hang('craft', -W + .015, LEN - .95, PI / 2, .8, .6); hang('ceramics', 2.95, LEN - 2 * W + .015, 0, 1.1, .8); hang('glass', -.55, LEN - .015, PI, 1.2, .9);
  const main = m.mesh(THREE, mat); main.name = 'jungang-arcade'; main.matrixAutoUpdate = true; group.add(main);
  const flatMesh = (quads, material, uv) => { const g = new THREE.BufferGeometry(), P = [], U = []; quads.forEach((q, k) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...q[i]); if (uv) U.push(...uv(k, i)); } }); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); const q = new THREE.Mesh(g, material); group.add(q); return q; };
  flatMesh(panes, new THREE.MeshStandardMaterial({ color: 0xf2f8fa, transparent: true, opacity: .13, roughness: .05, depthWrite: false }));
  const [mx, my, mz] = menus[0], menuQuad = [[1, -.3], [-1, -.3], [-1, .3], [1, .3]].map(([r, u]) => [mx, my + u, mz + r * .6]);
  flatMesh([...boards.map(([s, p]) => { const c = cos(s.yaw), n = sin(s.yaw), w = 1.5, h = .2; return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([r, u]) => [p[0] + c * r, p[1] + u, p[2] - n * r]); }), menuQuad], new THREE.MeshBasicMaterial({ map: titles(THREE), color: 0xd8d8d8 }), (k, i) => { if (k === boards.length) return [[0, 0], [1, 0], [1, .2], [0, .2]][i]; const y = ORDER.indexOf(boards[k][0].kind); return [[0, 1 - (y + 1) / 10], [1, 1 - (y + 1) / 10], [1, 1 - y / 10], [0, 1 - y / 10]][i]; });
  const pot = maker({ x: 0, y: 0, z: 0 }, ['jungang']); tools(pot).turn(0, 0, 0, [[.06, 0], [.075, .05], [.06, .11], [.066, .13]], lin(0x9c8069), { n: 24, top: false }).turn(0, .10, 0, [[.056, 0]], lin(0x5d4a3a), { n: 24 }); const clay = pot.mesh(THREE, mat); clay.name = 'jungang-pot'; clay.matrixAutoUpdate = true;
  const w = spots.find(s => s.kind === 'clay').wheel; clay.position.set(...w); clay.scale.set(1.2, .35, 1.2); group.add(clay);
  if (!low) for (let i = 0; i < 4; i++) people.push({ x: [-.7, .8, .6, 9][i], z: [9, 17, 24, LEN - W + .6][i], yaw: i % 2 ? PI : 0, mode: 'walk', walk: [i === 3 ? 'x' : 'z', i % 2 ? -1 : 1, .75 + i * .08], coat: true, age: [20, 74] });
  return { group, start: { x: 0, z: 1.1, yaw: 0 }, hit, block: (x, y, z) => y > HIGH - .1 || hit(x, z), people, spots, clay, exits: [{ x: 0, z: .5, r: 1.1, label: '시장으로 올라가기' }], back: '#0d0f12', sky: ['#ffffff', '#cfcfc8', 2.3], exposure: .62, dispose() { mat.userData.keep = false; mat.release(); } };
}
const PRICE = { fish: 20000, clay: 15000 };
export async function enter(K) {
  const g = G(), h = K.hour(); if (!within(OPEN, h)) { K.say('지하 통로는 7시 30분부터 24시까지 열어요'); return null; }
  const current = visitor(K), P = g.st.pos, low = !!g.mobile?.lowSpecActive, A = { THREE: K.THREE, g, signal: K.signal, get closed() { return K.signal.aborted || !current(); }, cue: (n, v) => globalThis.__koopSfx?.cue?.(n === 'door' ? 'door_open' : n, v), low, hour: K.hour, stick: () => { const v = g.mobile?.moveVector; return v ? [v.side, -v.fwd] : [0, 0]; }, tr: s => K.L(s), site: { id: 'jungang-arcade' }, x: P.x, z: P.z };
  let plan = null, H = null, act = null, busy = false; const { openHall } = await import('../places/hall.js'); if (A.closed) return null;
  const pay = async (s, won) => {
    const valid = () => H.active && !A.closed && !H.posed && availableAt(s, H.at, K.hour());
    if (busy || act || !valid()) return false; busy = true;
    try { const ok = await K.pay(won, valid); if (!valid()) return false; if (!ok) K.say('돈이 모자라요. {n}원이 필요해요', { n: won.toLocaleString('ko-KR') }); else A.cue('card_pay', .45); return ok; } finally { busy = false; }
  };
  async function fish(s) { if (!await pay(s, PRICE.fish)) return; const p = H.pose({ x: s.x - sin(s.yaw) * .28, z: s.z - cos(s.yaw) * .28, yaw: s.yaw }, { seat: .45, doing: 'spoon', arg: { tip: [-.04, .79, .42], lift: 0, weight: 1 }, stop: '다 먹었어요', onEnd() { act = null; if (p.t > 6) { K.say('광어가 쫄깃하고 달아요. 초장에 찍으니 더 맛있어요'); K.reward(20); } } }); act = p; p.eats = 1; }
  async function clay(s) { if (!await pay(s, PRICE.clay)) return; const p = H.pose({ x: s.x - sin(s.yaw) * .28, z: s.z - cos(s.yaw) * .28, yaw: s.yaw }, { seat: .43, doing: 'table', stop: '그만두기', onEnd() { act = null; if (p.done) { const k = K.kept; k.cups = (k.cups || 0) + 1; K.save(); K.reward(30); K.say('머그컵 하나를 빚었어요. 구워서 다음에 드릴게요 (지금까지 {n}개)', { n: k.cups }); } else K.say('흙이 다시 주저앉았어요'); plan.clay.scale.set(1.2, .35, 1.2); } }); act = p; p.turns = 1; K.say('물레가 돌아요. 손을 떼지 말고 천천히 끌어 올려요'); }
  H = await openHall(A, {
    name: '신당창작아케이드', async build(THREE, o) {
      plan = await build(THREE, o, K);
      plan.near = (p, out) => { if (act && H?.posed !== act) act = null; if (act) return; for (const s of plan.spots) { if (!availableAt(s, p, K.hour())) continue; H.offer(out, s.kind === 'fish' ? { x: s.x, z: s.z, r: s.r, icon: '🍣', label: K.L('모둠회 한 접시 먹기 ({n}원)', { n: '20,000' }), run: () => fish(s) } : { x: s.x, z: s.z, r: s.r, icon: '🏺', label: K.L('물레로 머그컵 빚기 ({n}원)', { n: '15,000' }), run: () => clay(s) }); } };
      plan.tick = (dt, p) => {
        if (act?.eats) { const t = act.t % 3.2; act.arg.lift = t < .8 ? 0 : t < 1.6 ? (t - .8) / .8 : t < 2.1 ? 1 : max(0, 1 - (t - 2.1) / .8); if (act.t > 24) H.stand(); }
        if (act?.turns) { const k = min(1, act.t / 11); plan.clay.rotation.y += dt * 9; plan.clay.scale.set(1.2 - .2 * k + .03 * sin(act.t * 7) * (1 - k), .35 + .75 * k, 1.2 - .2 * k); if (k === 1 && !act.done) { act.done = true; setTimeout(() => act && H.stand(), 900); } }
        for (const q of plan.people) { if (!q.walk) continue; const [ax, d, v] = q.walk; if (hypot(q.x - p.x, q.z - p.z) < .9 && ((ax === 'z' ? p.z - q.z : p.x - q.x) * d > 0)) { q.mode = 'stand'; continue; } q.mode = 'walk'; q[ax] += d * v * dt; q.yaw = ax === 'z' ? (d > 0 ? 0 : PI) : d > 0 ? PI / 2 : -PI / 2; const [a, b] = ax === 'z' ? [3, LEN - 2.2] : [3, FAR - 1]; if (q[ax] < a || q[ax] > b) { q[ax] = max(a, min(b, q[ax])); q.walk[1] = -d; } }
      }; return plan;
    },
    onEnter(q) { (q || H).people?.(plan.people); K.say(within(CRAFT, K.hour()) ? '유리창 너머로 작가들이 작업하고 있어요. 계단 앞은 횟집이에요' : '공방은 10시부터 19시까지, 횟집은 11시부터 23시까지 열어요'); },
  });
  return H;
}
