// Builds what stands still in the two coach yards (express-terminal.js): asphalt, platforms, roofs, gate signs, the parking deck
//   on columns and the low Honam concourse. Everything is in world metres; two pieces of geometry share one picture.
//   추정 (estimates): storey heights, columns, roof edges, colours of the signs and the look of the Honam concourse front.
import { shapes } from './shapes.js';
import { toWorld, yardLevel, HONAM, GYEONGBU, BAYS, GATES, EDGE, DECK, CONCOURSE, RY } from './express-terminal-plan.js';
const { max, min } = Math;
const PAVE = '#a9a69f', KERB = '#c9c6be', TACTILE = '#d8b23c', PAINT = '#d9dad6', STEEL = '#5b6167', PALE = '#d8d5cd', DARK = '#23282e', GLASS = '#22384a', CEIL = '#cfd2d2', STONE = '#8a6f5c';
export const TOP = .09, KERB_H = .16, ROOF = { gyeongbu: 5, honam: 4.6 };
const SW = 256, SH = 72, W = 2048, H = 1024;

/** Picture with a sign for every bay. The night light is the same picture read at other places (uv1): a sign shines with its own letters,
 *  everything else with the lamp colour DUSK to the right of its cell. small: fraction of the full size */
const DUSK = 600;
export const nightAt = (u, v) => 1 - v < 952 / H ? [u, v] : [u + DUSK / W, v];
export function signs(THREE, small = .7) {
  const cell = {}, make = f => { const c = document.createElement('canvas'); c.width = Math.round(W * small / 4) * 4; c.height = Math.round(H * small / 4) * 4; const g = c.getContext('2d'); if (g) { g.scale(c.width / W, c.height / H); f(g); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const put = (k, x, y, w, h) => { cell[k] = [(x + 1) / W, 1 - (y + h - 1) / H, (x + w - 1) / W, 1 - (y + 1) / H]; };
  const rows = []; let i = 0; for (const yard of ['gyeongbu', 'honam']) for (const b of BAYS[yard]) { const x = (i % 8) * SW, y = (i / 8 | 0) * SH; i++; put(yard + b.n, x, y, SW, SH); rows.push([yard, b.n, x, y]); }
  const NAMES = [['name-gyeongbu', '경부 영동선 승차장', '#17457e'], ['name-honam', '호남선 승차장', '#1c6a46'], ['name-hall', '센트럴시티터미널', '#1c6a46'], ['name-in', '고속버스 타는 곳', '#17457e']]; NAMES.forEach(([k], j) => put(k, j * 512, 880, 512, 72));
  put('lit', 40, 968, 48, 48); put('lamp', 104, 968, 48, 48); put('soft', 168, 968, 48, 48); put('win', 232, 968, 48, 48); put('dim', 296, 968, 48, 48); put('tar', 360, 956, 64, 64);
  const font = (g, px, w = 700) => { g.font = `${w} ${px}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`; };
  const text = (g, t, x, y, px, room, align = 'left') => { font(g, px); const w = g.measureText(t).width; if (w > room) font(g, px * room / w); g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  const map = make(g => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    for (const [yard, n, x, y] of rows) {
      const q = GATES[yard].find(r => n >= r[0] && n <= r[1]), spare = q[2] === '예비'; g.fillStyle = spare ? '#5e666d' : yard === 'honam' ? '#1c6a46' : '#17457e'; g.fillRect(x, y, SW, SH); g.fillStyle = spare ? '#7d858b' : '#c23a2e'; g.fillRect(x, y + SH - 7, SW, 7);
      g.fillStyle = '#fff'; g.fillRect(x + 6, y + 6, 58, SH - 19); g.fillStyle = '#1a2026'; text(g, String(n), x + 35, y + 33, 42, 50, 'center'); g.fillStyle = '#fff';
      if (q[3]) { text(g, q[2], x + 76, y + 21, 28, 172); text(g, q[3], x + 76, y + 49, 21, 172); } else text(g, q[2], x + 76, y + 34, 36, 172);
    }
    for (let k = 0; k < 420; k++) { const v = 150 + Math.random() * 90 | 0, a = Math.random() * 7; g.fillStyle = `rgba(${v},${v},${v},${.05 + Math.random() * .14})`; g.fillRect(360 + Math.random() * 60, 956 + Math.random() * 60, 1 + Math.random() * a, 1 + Math.random() * 3); }
    g.fillStyle = '#000'; g.fillRect(DUSK, 952, W - DUSK, 72); for (const [x, c] of [[40, '#8a8478'], [104, '#fff4dc'], [168, '#686257'], [232, '#b7a682'], [296, '#34322e'], [360, '#2e2c28']]) { g.fillStyle = c; g.fillRect(DUSK + x - 8, 952, 80, 72); }
    NAMES.forEach(([, t, c], j) => { g.fillStyle = c; g.fillRect(j * 512, 880, 512, 72); g.fillStyle = '#fff'; text(g, t, j * 512 + 256, 917, 46, 480, 'center'); });
  });
  const glow = map.clone(); glow.channel = 1; // the same picture in memory
  return { map, glow, cell };
}

/** One yard. Returns { S, floors: parts for solidsOf (s = -v, a = u), walls: rows for K.solid } */
export function buildYard(THREE, id, cell) {
  const S = shapes(THREE), honam = id === 'honam', Y = honam ? HONAM : GYEONGBU, lv = u => yardLevel(Y, u), floors = [], walls = [], roof = ROOF[id];
  const P = (u, y, v) => { const [x, z] = toWorld(u, v); return [x, y, z]; };
  /** level or sloping top */
  const top = (u0, u1, v0, v1, dy, c, uv, f = lv) => S.quad(P(u0, f(u0) + dy, v1), P(u1, f(u1) + dy, v1), P(u1, f(u1) + dy, v0), P(u0, f(u0) + dy, v0), c, uv);
  const under = (u0, u1, v0, v1, dy, c, uv, f = lv) => S.quad(P(u0, f(u0) + dy, v0), P(u1, f(u1) + dy, v0), P(u1, f(u1) + dy, v1), P(u0, f(u0) + dy, v1), c, uv);
  const wallV = (u0, u1, v, a, b, south, c, uv, f = lv) => { const q = [P(u0, f(u0) + a, v), P(u1, f(u1) + a, v), P(u1, f(u1) + b, v), P(u0, f(u0) + b, v)]; south ? S.quad(...q, c, uv) : S.quad(q[1], q[0], q[3], q[2], c, uv); }; // along u
  const wallU = (u, v0, v1, a, b, east, c, uv, f = lv) => { const y = f(u), q = [P(u, y + a, v1), P(u, y + a, v0), P(u, y + b, v0), P(u, y + b, v1)]; east ? S.quad(...q, c, uv) : S.quad(q[1], q[0], q[3], q[2], c, uv); }; // along v
  const slab = (u0, u1, v0, v1, a, b, c, o = {}) => { const f = o.f || lv; top(u0, u1, v0, v1, b, o.top || c, o.uvTop, f); if (o.under !== 0) under(u0, u1, v0, v1, a, o.under || c, o.uvUnder, f); if (o.s !== 0) wallV(u0, u1, v1, a, b, 1, c, 0, f); if (o.n !== 0) wallV(u0, u1, v0, a, b, 0, c, 0, f); if (o.w !== 0) wallU(u0, v0, v1, a, b, 0, c, 0, f); if (o.e !== 0) wallU(u1, v0, v1, a, b, 1, c, 0, f); };
  const box = (u, v, y, w, h, d, c) => { const [x, z] = toWorld(u, v); S.box(x, y, z, w, h, d, c, RY); };
  const col = (u, v, w, h, c = PALE, d = w, wall = 1) => { const y = lv(u); box(u, v, y, w, h, d, c); if (wall) solid(u - w / 2, u + w / 2, v - d / 2, v + d / 2, y - .5, y + h); };
  const solid = (u0, u1, v0, v1, bottom, t, more) => { const pts = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].flatMap(q => toWorld(...q)), xs = [0, 2, 4, 6].map(i => pts[i]), zs = [1, 3, 5, 7].map(i => pts[i]); walls.push({ x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top: t, bottom, pts, ...more }); };
  const floor = (u0, u1, v0, v1, dy, low = -2, f = lv) => { const a = f(u0) + dy, b = f(u1) + dy; floors.push({ low: min(a, b) + low, top: max(a, b), pts: [[-v1, u0], [-v0, u0], [-v0, u1], [-v1, u1]], see: true, ...(a === b ? {} : { rise: [u0, a, u1, b] }) }); };
  const yawOf = d => RY + { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }[d];
  const face = (u, v, y, w, h, d, uv, c) => { const [x, z] = toWorld(u, v); S.face(x, y, z, w, h, yawOf(d), uv, c); };
  const line = (u0, u1, v0, v1, c = PAINT) => top(u0, u1, v0, v1, TOP + .012, c);
  const tar = (u0, u1, v0, v1) => { const nu = Math.ceil((u1 - u0) / 9), nv = Math.ceil((v1 - v0) / 9); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [...cell.tar], h = (i * 7 + j * 5) % 4; if (i & 1) [q[0], q[2]] = [q[2], q[0]]; if (j & 1) [q[1], q[3]] = [q[3], q[1]]; top(u0 + (u1 - u0) * i / nu, u0 + (u1 - u0) * (i + 1) / nu, v0 + (v1 - v0) * j / nv, v0 + (v1 - v0) * (j + 1) / nv, TOP, ['#4a4c4f', '#47494c', '#4c4e50', '#484a4e'][h], q); } };
  const cuts = (a, b, at = []) => [a, ...at.filter(q => q > a && q < b), b];
  const strip = (a, b, f, at = [Y.from, Y.to]) => { const q = cuts(a, b, at); for (let i = 1; i < q.length; i++) f(q[i - 1], q[i]); };
  const sign = (b, u, v, y, w = 2.7) => { const h = w * SH / SW, uv = cell[id + b.n], a = b.to === 'north'; const [p, q] = a ? ['south', 'north'] : ['east', 'west']; const t = .06; face(a ? u : u + t, a ? v + t : v, y, w, h, p, uv); face(a ? u : u - t, a ? v - t : v, y, w, h, q, uv); box(u, v, y - .04, a ? w + .08 : .1, h + .08, a ? .1 : w + .08, DARK); };
  const bench = (u, v, along) => { const y = lv(u) + KERB_H; along ? box(u, v, y + .4, 2.4, .06, .45, STEEL) : box(u, v, y + .4, .45, .06, 2.4, STEEL); for (const s of [-.9, .9]) box(along ? u + s : u, along ? v : v + s, y, along ? .07 : .4, .4, along ? .4 : .07, STEEL); solid(u - (along ? 1.2 : .25), u + (along ? 1.2 : .25), v - (along ? .25 : 1.2), v + (along ? .25 : 1.2), y - .3, y + .46); };

  if (honam) {
    const E = EDGE.east, C = CONCOURSE, y = Y.y, z0 = C.z0, z1 = C.z1;
    tar(-153, E, -78, 92); floor(-153, E, -78, 92, TOP);
    slab(E, C.x0, z0, z1, 0, KERB_H, KERB, { top: PAVE, uvTop: cell.lit, under: 0, e: 0 }); floor(E, C.x0, z0, z1, KERB_H); top(E + .5, E + .9, z0, z1, KERB_H + .01, TACTILE, cell.soft);
    for (let i = 0; i <= 39; i++) { const v = 77.95 - i * 3.9; line(E - 12.4, E - .3, v - .06, v + .06); }
    // roof over the platform and the noses, with a rooftop car park behind it
    slab(-129.5, C.x0, z0, z1, roof, roof + .45, PALE, { under: CEIL, uvUnder: cell.soft }); floor(-129.5, C.x0, z0, z1, roof + .45, -.45);
    for (let i = 0; i <= 20; i++) { const v = 77.95 - i * 7.8; if (v > z0 + .3) col(E + 1.35, v, .5, roof, PALE); }
    for (const b of BAYS.honam) sign(b, E + 1.35, b.v, y + 3.05, 2.6);
    for (let v = 88; v > z0; v -= 7.8) under(-122.12, -121.88, v - 2.2, v + 2.2, roof - .09, '#ffffff', cell.lamp);
    // concourse front: a glass door for every bay between white piers
    const h = 5.2; wallU(C.x0, z0, z1, KERB_H, roof, 0, GLASS, cell.win); for (let i = 0; i <= 39; i++) { const v = 77.95 - i * 3.9; box(C.x0 - .1, v, y, .3, roof, .5, PALE); }
    for (const b of BAYS.honam) { for (const q of [-.95, 0, .95]) box(C.x0 - .05, b.v + q, y + KERB_H, .1, 2.35, .06, '#b9bec2'); box(C.x0 - .05, b.v, y + 2.5, .12, .1, 3.4, '#b9bec2'); }
    slab(C.x0, C.x1, z0, z1, roof, h, PALE, { top: '#6f7174', w: 0, e: 0 }); solid(C.x0, C.x1, z0, z1, y - 1, y + h, { walkableRoof: true });
    for (const [a, b, c, d] of [[-129.5, -129.2, z0, z1], [-129.5, C.x1, z0, z0 + .3], [-129.5, C.x1, z1 - .3, z1]]) { slab(a, b, c, d, h - .2, h + 1.05, PALE, { under: 0 }); solid(a, b, c, d, y + h - .3, y + h + 1.05); }
    top(-129.2, C.x0, z0, z1, h - .02, '#6f7174'); wallU(C.x0, z0, z1, roof + .4, h, 0, PALE); floor(-129.5, C.x1, z0, z1, h, -.2);
    for (let v = 80; v > -74; v -= 2.6) for (const u of [-126.5, -104]) top(u - 2.4, u + 2.4, v - .05, v + .05, h + .02, PAINT);
    // north end: the way in from the street
    wallV(-124, C.x1, z0, 0, roof, 0, STONE); wallV(-113, -101, z0 - .02, 0, 3.1, 0, '#35505f', cell.win); for (let i = 0; i <= 8; i++) box(-113 + i * 1.5, z0 - .06, y, .09, 3.1, .12, '#b9bec2'); box(-107, z0 - 2.96, y + 3.46, 8.6, 1.26, .12, DARK); slab(-114.5, -99.5, z0 - 3, z0, 3.3, 3.6, PALE, { under: CEIL, uvUnder: cell.lit, s: 0 }); face(-107, z0 - 3.05, y + 3.5, 8.4, 1.18, 'north', cell['name-hall']);
    wallV(-118, C.x1, z1, 0, roof, 1, STONE); solid(-129.4, -126, z0, z0 + .3, y, y + 1);
    face(-129.55, 40, y + roof + .28, 7, .98, 'west', cell['name-honam']); face(-129.55, -40, y + roof + .28, 7, .98, 'west', cell['name-honam']);
    for (let i = 0; i < 9; i++) bench(-119.4, 66 - i * 15.6, 0);
  } else {
    const E = EDGE.west, N = EDGE.north, y = Y.y, f0 = () => y;
    for (const [a, b, c, d] of [[E, 341, N, 36.3], [E, 226, 36.3, 48.5]]) strip(a, b, (p, q) => { tar(p, q, c, d); floor(p, q, c, d, TOP); });
    // platform along the main building, bays 1 to 16
    slab(87.4, E, -66.2, 62, 0, KERB_H, KERB, { top: PAVE, uvTop: cell.lit, under: 0, w: 0, f: f0 }); floor(87.4, E, -66.2, 62, KERB_H, -2, f0); top(E - .9, E - .5, -62, 62, KERB_H + .01, TACTILE, cell.soft, f0);
    slab(87.4, 103.2, -66.2, 62, roof, roof + .5, PALE, { under: CEIL, uvUnder: cell.soft, w: 0, f: f0 }); floor(87.4, 103.2, -66.2, 62, roof + .5, -.5, f0);
    const B = BAYS.gyeongbu, west = B.filter(b => b.to === 'west'), north = B.filter(b => b.to === 'north');
    const between = (L, k) => [L[0][k] - (L[1][k] - L[0][k]) / 2, ...L.slice(1).map((b, i) => (b[k] + L[i][k]) / 2), L.at(-1)[k] + (L.at(-1)[k] - L.at(-2)[k]) / 2];
    for (const v of between(west, 'v')) { line(E + .3, E + 12.6, v - .07, v + .07); col(E - 1.4, v, .55, roof, PALE); }
    for (const b of west) { sign(b, E - 1.4, b.v, y + 3.1, 3.3); under(93, 93.25, b.v - 2, b.v + 2, roof - .02, '#ffffff', cell.lamp, f0); if (b.n % 2) bench(89.6, b.v + 3.6, 0); }
    face(103.26, 24, y + roof + .02, 3.4, .47, 'east', cell['name-gyeongbu']); face(103.26, -24, y + roof + .02, 3.4, .47, 'east', cell['name-gyeongbu']);
    // the arm to the east, bays 17 to 51, follows the falling ground
    strip(E, 338, (p, q) => { slab(p, q, -66.2, N, 0, KERB_H, KERB, { top: PAVE, uvTop: cell.lit, under: 0, w: 0, n: 0, e: q === 338 ? 1 : 0 }); floor(p, q, -66.2, N, KERB_H); top(p, q, N - .9, N - .5, KERB_H + .01, TACTILE, cell.soft); });
    strip(103.2, 338, (p, q) => { slab(p, q, -66.2, N + 2.6, 4.6, 4.95, PALE, { under: CEIL, uvUnder: cell.soft, w: 0, n: 0, e: q === 338 ? 1 : 0 }); floor(p, q, -66.2, N + 2.6, 4.95, -.35); });
    for (const [i, u] of between(north, 'u').entries()) { line(u - .07, u + .07, N + .3, N + 12.6); if (i % 2 === 0) col(u, N - 1.4, .4, 4.6, PALE); }
    for (const b of north) { sign(b, b.u, N - 1.4, lv(b.u) + 2.95, 2.7); if (b.n % 2) under(b.u - 1.6, b.u + 1.6, -65, -64.8, 4.58, '#ffffff', cell.lamp); }
    // parking deck: coaches pass and stand below it
    const D = DECK, a = 5.5, g = () => 14.62; slab(D.x0, D.x1, N + 2.6, D.z1, a, a + .9, '#9c9a94', { f: g, top: '#74767a', under: '#8f8d88', uvUnder: cell.soft }); floor(D.x0, D.x1, N + 2.6, D.z1, a + .9, -.9, g);
    for (const [p, q, r, s] of [[D.x0, D.x0 + .2, N + 2.6, D.z1], [D.x1 - .2, D.x1, N + 2.6, D.z1], [D.x0, D.x1, N + 2.6, N + 2.8], [D.x0, D.x1, D.z1 - .2, D.z1]]) { slab(p, q, r, s, a + .9, a + 2.05, PALE, { f: g, under: 0 }); solid(p, q, r, s, g() + a, g() + a + 2.05); }
    const stand = (u, v) => { const y0 = lv(u); box(u, v, y0, .7, g() + a - y0, .7, '#a9a7a1'); box(u, v, y0, .74, .9, .74, TACTILE); solid(u - .35, u + .35, v - .35, v + .35, y0 - .5, g() + a); };
    for (const u of DECK_U) for (const v of [35.5, 14, -8, -30]) stand(u, v); for (const u of DECK_BAY) stand(u, -55.6);
    for (const u of [184, 197.5, 211]) for (const v of [24, 3, -19, -45]) under(u - .12, u + .12, v - 2, v + 2, a - .02, '#ffffff', cell.lamp, g);
    for (let u = D.x0 + 2; u < D.x1; u += 2.6) for (const v of [30, -14, -24, -50]) top(u - .05, u + .05, v - 2.5, v + 2.5, a + .92, PAINT, 0, g);
  }
  return { S, floors, walls };
}
export const DECK_U = [173, 189, 206, 222.4], DECK_BAY = [174.6, 187.85, 206.35, 218.6];

/** A coach seen from afar: a painted box with a dark window band, about a tenth of the triangles. Same frame as the traffic model: nose to +z */
export function farCoach(THREE) {
  const S = shapes(THREE), b = (z0, z1, y0, y1, w, c) => S.box(0, y0, (z0 + z1) / 2, w, y1 - y0, z1 - z0, c);
  b(-5.95, 6.15, .35, 1.75, 2.5, '#ffffff'); b(-5.9, 6.1, 1.75, 2.95, 2.46, '#1d252c'); b(-5.9, 5.95, 2.95, 3.55, 2.5, '#ffffff'); b(-5.97, -5.9, 1.9, 2.8, 2.1, '#1d252c');
  for (const s of [-1, 1]) { for (const z of [-3.4, 3.4]) { const g = new THREE.CircleGeometry(.5, 12); S.geo(g, '#15171a', new THREE.Matrix4().makeRotationY(s * Math.PI / 2).setPosition(s * 1.28, .5, z)); g.dispose(); } S.box(s * .95, .62, 6.14, .42, .2, .05, '#f3efe2'); S.box(s * 1.05, .9, -5.96, .22, .5, .04, '#a02020'); }
  return S.geometry();
}
