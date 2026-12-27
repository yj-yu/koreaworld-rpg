// Gwancheol-dong's Avenue of Youth and the roof of the Seoul YMCA, which the walls of the map cannot show: the glass canopy with
//   its name board and food stalls on the east side of the street, the red letters over Jong-ro and the vaulted sports hall behind.
//   Looked at, never stored: mediahub.seoul.go.kr archives/2008872 (canopy of dark steel ribs with glass, orange stalls) and
//   archives/956890 (sketch of the YMCA), Esri World Imagery (roofs, 2026-12-26). Walls: game buildings 1_-1/204, 205 and 243.
//   Estimates: every size, how far south the canopy runs, the number of stalls and the lettering.
//   Drawing: one mesh (+1 draw call within SHOW metres, no shadow pass). Out of the main bundle (loaded by area-streets.js).
import { lin, solid } from './red-road.js';
export const SHOW = 520, MID = [670, -400], NAME = '젊음의 거리';
// middle line of the canopy, half width, and where its three stretches begin and end; the side streets between them stay open
export const LINE = 688.9, HALF = 1.45, STRETCHES = [[-385.5, -366], [-357.5, -342.5], [-333.5, -303.5]], BAY = 3.75;
export const HALL = { at: [625.26, -468.86], x0: 614.9, x1: 632.4, z0: -485.4, z1: -447.8, rise: 3.5 }, YMCA = { at: [653.47, -453.7], x: 632, z: -430.8 };
const STEEL = lin(0x3a3d42), GLASS = lin(0x9fb9bd), ORANGE = lin(0xd9691e), CANVAS = lin(0xe28a45), PALE = lin(0xd8d6cf), METAL = lin(0xb9bcb8), RIB = lin(0x94999a), WHITE = [1, 1, 1];
// cells of the small picture: plain white, name board, lit red
const PLAIN = [.02, .1], RED = [.02, .9], BOARD = [.125, 0, 1, 1];

/** bays of the canopy: middle z and length */
export const bays = () => STRETCHES.flatMap(([a, b]) => { const n = Math.round((b - a) / BAY), l = (b - a) / n; return Array.from({ length: n }, (_, i) => [a + (i + .5) * l, l, i === n - 1]); });

function builder() {
  const o = { P: [], N: [], C: [], U: [], I: [] };
  const quad = (p, n, c, uv) => { const s = o.P.length / 3; p.forEach((q, i) => { o.P.push(...q); o.N.push(...(Array.isArray(n[0]) ? n[i] : n)); o.C.push(...c); o.U.push(...(Array.isArray(uv?.[0]) ? uv[i] : uv || PLAIN)); }); o.I.push(s, s + 1, s + 2, s, s + 2, s + 3); };
  // ends: 2 = top and bottom, 1 = top only, 0 = neither (a post under a roof)
  const box = (x, y, z, w, h, d, c, uv, ends = 1) => {
    const [a, b, e, f, k, t] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h];
    quad([[a, k, f], [b, k, f], [b, t, f], [a, t, f]], [0, 0, 1], c, uv); quad([[b, k, e], [a, k, e], [a, t, e], [b, t, e]], [0, 0, -1], c, uv);
    quad([[b, k, f], [b, k, e], [b, t, e], [b, t, f]], [1, 0, 0], c, uv); quad([[a, k, e], [a, k, f], [a, t, f], [a, t, e]], [-1, 0, 0], c, uv);
    if (ends) quad([[a, t, f], [b, t, f], [b, t, e], [a, t, e]], [0, 1, 0], c, uv);
    if (ends > 1) quad([[a, k, e], [b, k, e], [b, k, f], [a, k, f]], [0, -1, 0], c, uv);
  };
  // flat bar in the plane z = const from one point to another, both given as x, y. Without closed its two ends stay open
  const bar = (x0, y0, x1, y1, z, w, d, c, uv, closed) => {
    const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2, q = [[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny]], at = (i, s) => [...q[i], z + s * d / 2];
    quad([at(0, 1), at(1, 1), at(2, 1), at(3, 1)], [0, 0, 1], c, uv); quad([at(3, -1), at(2, -1), at(1, -1), at(0, -1)], [0, 0, -1], c, uv);
    for (const [i, j] of closed ? [[0, 1], [1, 2], [2, 3], [3, 0]] : [[1, 2], [3, 0]]) { const mx = (q[i][0] + q[j][0]) / 2 - (x0 + x1) / 2, my = (q[i][1] + q[j][1]) / 2 - (y0 + y1) / 2, m = Math.hypot(mx, my); quad([at(j, 1), at(i, 1), at(i, -1), at(j, -1)], [mx / m, my / m, 0], c, uv); }
  };
  return { o, quad, box, bar };
}

/** the canopy and its stalls. ground(x, z) -> height, free(x, z, r) -> nothing stands there. Returns the mesh arrays and solids */
export function canopy({ o, quad, box, bar }, ground, free) {
  const solids = [], SEG = 5, arc = t => [LINE - HALF - .3 + t * (2 * HALF + .6), 2.75 + .62 * Math.sin(Math.PI * (.12 + .76 * t))];
  let built = 0, end = null;
  // name board over each end of the canopy, s = -1 north, 1 south
  const board = (s, z, len, y) => {
    const ez = z + s * (len / 2 + .1), a = LINE - s * -1.4, k = y + 2.5, b = 2 * LINE - a;
    box(LINE, k - .03, ez - s * .05, 2.9, .62, .08, STEEL);
    quad([[b, k, ez], [a, k, ez], [a, k + .56, ez], [b, k + .56, ez]], [0, 0, s], WHITE, [[BOARD[0], 0], [BOARD[2], 0], [BOARD[2], 1], [BOARD[0], 1]]);
  };
  for (const [z, len, last] of bays()) {
    if (![-1, 1].every(s => free(LINE, z + s * len / 4, HALF - .1))) continue;
    const y = Math.max(ground(LINE - HALF, z), ground(LINE + HALF, z)); built++;
    for (const e of [-1, 1]) {
      if (e > 0 && !last) continue; // the next bay has this frame
      const ez = z + e * len / 2;
      for (const s of [-1, 1]) box(LINE + s * HALF, y - .3, ez, .12, 3.2, .12, STEEL, PLAIN, 0);
      for (let i = 0; i < SEG; i++) { const [a, b] = arc(i / SEG), [c, d] = arc((i + 1) / SEG); bar(a, y + b, c, y + d, ez, .11, .08, STEEL); }
    }
    for (let i = 0; i < SEG; i++) {
      const [a, b] = arc(i / SEG), [c, d] = arc((i + 1) / SEG), l = Math.hypot(c - a, d - b), n = [-(d - b) / l, (c - a) / l, 0], z0 = z - len / 2, z1 = z + len / 2, p = [[a, y + b + .06, z1], [c, y + d + .06, z1], [c, y + d + .06, z0], [a, y + b + .06, z0]];
      quad(p, n, GLASS); quad([...p].reverse().map(([u, v, w]) => [u, v - .02, w]), n.map(v => -v), GLASS);
    }
    for (const t of [0, .5, 1]) { const [a, b] = arc(t); box(a, y + b - .02, z, .07, .1, len, STEEL, PLAIN, 0); }
    end = [z, len, y]; if (built === 1) board(-1, ...end);
    // a stall in every bay: cart, counter, canvas roof on four posts
    const w = 1.5, d = Math.min(2.5, len - 1);
    box(LINE, y + .1, z, w, .82, d, ORANGE); box(LINE, y, z, w - .2, .1, d - .2, STEEL); box(LINE, y + .92, z, w + .16, .05, d + .1, METAL);
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(LINE + a * (w / 2 - .05), y + .97, z + b * (d / 2 - .05), .04, 1.1, .04, METAL, PLAIN, 0);
    box(LINE, y + 2.05, z, w + .5, .06, d + .3, CANVAS, PLAIN, 2); for (const a of [-1, 1]) box(LINE + a * (w / 2 + .24), y + 1.84, z, .03, .24, d + .3, ORANGE);
    box(LINE + .28, y + .97, z - d * .22, .7, .3, d * .36, METAL); box(LINE + .3, y + .97, z + d * .24, .6, .42, d * .3, PALE);
    solids.push(solid([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [LINE + u * (w / 2 + .05), z + v * (d / 2 + .05)]), y + 1));
  }
  if (end) board(1, ...end);
  return { solids, built };
}
/** the vaulted roof of the sports hall; y = top of its walls */
export function vault({ quad, box }, y) {
  const { x0, x1, z0, z1, rise } = HALL, n = 14, m = (x0 + x1) / 2, r = (x1 - x0) / 2, R = (r * r + rise * rise) / (2 * rise), half = Math.asin(r / R), at = i => { const a = -half + i / n * 2 * half; return [m + R * Math.sin(a), y + .35 + R * Math.cos(a) - (R - rise), [Math.sin(a), Math.cos(a), 0]]; };
  for (const s of [x0, x1]) box(s, y - .05, (z0 + z1) / 2, .5, .4, z1 - z0, PALE);
  for (let i = 0; i < n; i++) {
    const [a, b, p] = at(i), [c, d, q] = at(i + 1); quad([[a, b, z1], [c, d, z1], [c, d, z0], [a, b, z0]], [p, q, q, p], METAL);
    for (let k = 0; k <= 9; k++) { const z = z0 + .1 + k * (z1 - z0 - .2) / 9; quad([[a, b + .1, z + .1], [c, d + .1, z + .1], [c, d + .1, z - .1], [a, b + .1, z - .1]], [p, q, q, p], RIB); }
    for (const [z, s] of [[z0, -1], [z1, 1]]) { const f = [[a, y - .05, z], [c, y - .05, z], [c, d, z], [a, b, z]]; quad(s > 0 ? f : f.reverse(), [0, 0, s], PALE); }
  }
}
/** red letters in front of the parapet over Jong-ro; y = top of the walls */
export function letters({ box, bar }, y) {
  const S = .38, H = 2.1, z = YMCA.z, k = y - .8, red = (a, b, c, d) => bar(YMCA.x + a, k + b * H, YMCA.x + c, k + d * H, z, S, .22, WHITE, RED, true);
  red(-4.9, 1, -4.25, .5); red(-3.6, 1, -4.25, .5); red(-4.25, .56, -4.25, 0);
  red(-2.3, 0, -2.3, 1); red(-.7, 0, -.7, 1); red(-2.3, 1, -1.5, .35); red(-.7, 1, -1.5, .35);
  red(2, .92, .8, .92); red(.8, 1, .8, 0); red(.8, .08, 2, .08);
  red(3.3, 0, 4.1, 1); red(4.9, 0, 4.1, 1); red(3.62, .34, 4.58, .34);
  for (const x of [-4.25, -2.3, -.7, .8, 3.4, 4.8]) box(YMCA.x + x, y - .6, z - .25, .08, .08, .4, STEEL);
}

/** everything in one list of triangles; hall and main = tops of the walls of the two YMCA buildings */
export function build({ ground, free, hall, main }) {
  const B = builder(), made = canopy(B, ground, free); vault(B, hall); letters(B, main);
  return { o: B.o, ...made };
}

export function createJongnoStreet({ THREE }, scene) {
  const G = () => globalThis.__game;
  let mesh = null, colls = [], listed = false, dead = false, away = 0;
  const top = ([x, z]) => {
    for (const b of G().streamer.collider.byChunk?.get('1,-1') || []) { const p = b.pts; if (!p || b.bx !== undefined || Math.abs(p[0] - x) > 60 || Math.abs(p[1] - z) > 60) continue; let a = 0, c = 0; for (let i = 0; i < p.length; i += 2) { a += p[i]; c += p[i + 1]; } if (Math.hypot(a * 2 / p.length - x, c * 2 / p.length - z) < 1) return b.top; }
  };
  function pictures() {
    const paint = lit => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = lit ? '#000' : '#fff'; c.fillRect(0, 0, 512, 64); c.fillStyle = '#c3221c'; c.fillRect(0, 0, 60, 20); c.fillStyle = lit ? '#1b2733' : '#24303c'; c.fillRect(64, 0, 448, 64); c.fillStyle = '#f4efe2'; c.font = '700 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(NAME, 288, 34); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    return { map: paint(false), emissiveMap: paint(true) };
  }
  function make(g, hall, main) {
    const coll = g.streamer.collider, H = g.heightAt, y = (x, z) => { const h = H(x, z), t = coll.roadAt(x, z, h + .6); return Math.max(h, t > h - .2 ? t : h); };
    const { o, solids } = build({ ground: y, free: (x, z, r) => !coll.hits?.({ x, z }, r), hall, main }); colls = solids;
    const geo = new THREE.BufferGeometry(), set = (k, a, n, norm) => geo.setAttribute(k, new THREE.BufferAttribute(a, n, norm));
    set('position', new Float32Array(o.P), 3); set('normal', new Int8Array(o.N.map(v => Math.round(v * 127))), 3, true); set('color', new Uint16Array(o.C.map(v => Math.round(v * 65535))), 3, true); set('uv', new Float32Array(o.U), 2);
    geo.setIndex(o.I); geo.computeBoundingSphere();
    mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0, envMapIntensity: .6, emissive: 0xffffff, emissiveIntensity: 0, ...pictures() }));
    mesh.name = 'jongno-street'; mesh.receiveShadow = true; scene.add(mesh);
  }
  const list = on => { const ex = G()?.streamer?.collider?.extra; if (!ex || on === listed) return; listed = on; for (const c of colls) { const i = ex.indexOf(c); if (on && i < 0) ex.push(c); else if (!on && i >= 0) ex.splice(i, 1); } };
  const drop = () => { if (!mesh) return; list(false); colls = []; mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.map.dispose(); mesh.material.emissiveMap.dispose(); mesh.material.dispose(); mesh = null; };
  const tick = setInterval(() => {
    const g = G(), p = g?.st?.pos;
    if (dead || !p || !g.heightAt) return;
    if (Math.hypot(p.x - MID[0], p.z - MID[1]) > SHOW) { if (mesh) { mesh.visible = false; list(false); if (++away > 45) drop(); } return; }
    away = 0;
    if (!mesh) { if (!g.streamer?.isChunkLoaded?.(1, -1) || !g.streamer.collider?.roadAt) return; const a = top(HALL.at), b = top(YMCA.at); if (a === undefined || b === undefined) return; make(g, a, b); }
    mesh.visible = true; list(true);
    mesh.material.emissiveIntensity = scene.getObjectByName?.('streetlight-pools')?.material?.uniforms?.uGlow?.value > .3 ? .9 : 0;
  }, 1000);
  return { get mesh() { return mesh; }, dispose() { dead = true; clearInterval(tick); drop(); } };
}
