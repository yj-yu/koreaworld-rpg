// Namsangol Hanok Village: the common yard between the five houses, where the old games stand out all day.
//   The houses, walls, main gate, Cheonugak and pines are the model palace-hanok-namsangol (scripts/bukchon). Here: tuho, jegi, the
//   seesaw of the feasts, lamp posts with their round caps, name boards of the houses, the plan on the guide board.
//   Seen on photographs: the lamp posts (dark post, lying round beam on top, lamp hung below it), the guide board, bare sandy yards.
//   Estimates: the spot of every game, sizes, the lamps' number and light, words on the boards. Rules and sources: namsangol-core.js.
//   Drawing: one mesh; arrows, jegi and the seesaw are parts of it that are rewritten only while they move. A second one, light on the
//   ground below the lamps, is drawn at night only.
import { visitor } from '../lib/visitor.js';
import * as R from './namsangol-core.js';
import { createJegi } from '../journey/jegi-core.js';
import { speak, bubble } from '../street/encounters.js';

const { sin, cos, PI, hypot, max, min, abs, atan2 } = Math, SHOW = 230, PLAY = 42;
export const POT = { x: 1448.2, z: 788.6 }, LINE = { x: 1448.2, z: 788.6 + R.POT_D }, STAND = { x: 1448.86, z: 791.86 };
export const JEGI = { x: 1445.25, z: 796.45 }, BENCH = { x: 1444.4, z: 796 }, NEOL = { x: 1455.6, z: 791 };          // the board lies north to south
const LAMPS = [[1426.4, 789.5], [1425.6, 805], [1417, 820], [1391.5, 819], [1443.6, 784.4], [1451.8, 787], [1444.4, 815.6], [1461.2, 795.6], [1419.6, 765], [1378.6, 797.6], [1360, 752.6], [1341.6, 748.6], [1481, 815.6]];
const HOUSES = [[1433.3, 772.6, PI * 1.5, '옥인동 윤씨 가옥'], [1461.2, 784.6, PI * 1.5, '제기동 재실'], [1465.8, 800.4, PI * 1.5, '관훈동 민씨 가옥'], [1471.4, 850.3, PI, '삼청동 김씨 가옥'], [1442.6, 824.2, PI, '삼각동 이씨 가옥']];
const WOOD = 0x6f4a2c, DARK = 0x2e2a27, IRON = 0x34322f, LAC = 0x5e1f18, GOLD = 0xb08a3c, STRAW = 0xc2a263, ROPE = 0xd8cba8, GRAN = 0xb5b1a6, PLANK = 0x9a6d42;

// ---- picture sheet 1024 x 512: the plan, five name boards, the lamp's paper
const CELL = { plan: [0, 0, 512, 384], when: [0, 384, 256, 128], five: [256, 384, 256, 128], tuho: [512, 320, 256, 128], jegi: [768, 320, 256, 128], neol: [512, 448, 256, 64], lamp: [960, 464, 60, 44] }, NAME = i => [512, i * 64, 512, 64];
const uv = ([x, y, w, h]) => [x / 1024, 1 - (y + h) / 512, (x + w) / 1024, 1 - y / 512];
function sheet(cv) {
  cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'); if (!g) return false;
  const ink = (s, x, y, px, col = '#2a1d12', w = 700, wide = 999) => { g.font = `${w} ${px}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y, wide); };
  g.fillStyle = '#efe7d3'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#3a3c46'; g.fillRect(0, 0, 512, 52); ink('남산골 한옥마을 안내도', 256, 27, 27, '#f5f0e2', 700, 480);
  // the plan, seen from the west as on the real board: north is on the left
  const X0 = 1340, X1 = 1506, Z0 = 742, Z1 = 874, at = (x, z) => [(z - Z0) / (Z1 - Z0) * 500 + 6, 378 - (x - X0) / (X1 - X0) * 318], box = (x0, z0, x1, z1, col) => { const [a, b] = at(x0, z0), [c, d] = at(x1, z1); g.fillStyle = col; g.fillRect(a, d, c - a, b - d); };
  box(1340, 742, 1506, 874, '#dccfae'); box(1385, 757, 1415, 794, '#7fa3b0'); box(1391, 795, 1408, 803, '#454a55'); box(1345, 744, 1355, 749, '#8a2f24'); box(1433, 785, 1441, 811, '#454a55');
  for (const [a, b, c, d] of [[1430, 758, 1456, 777], [1462, 758, 1482, 785], [1463, 792, 1467, 802], [1463, 805, 1467, 815], [1470, 799, 1488, 820], [1478, 826, 1494, 835], [1479, 847, 1484, 863], [1484, 847, 1491, 852], [1447, 827, 1462, 840], [1450, 842, 1459, 852]]) box(a, b, c, d, '#454a55');
  const tag = (n, x, z, s) => { const [a, b] = at(x, z); g.fillStyle = '#8a2f24'; g.beginPath(); g.arc(a, b, 11, 0, 7); g.fill(); ink(n, a, b + 1, 15, '#fff'); if (s) ink(s, a, b + 21, 13, '#2a1d12', 700, 120); };
  tag('1', 1448, 767, '옥인동 윤씨 가옥'); tag('2', 1480, 771, '제기동 재실'); tag('3', 1480, 806, '관훈동 민씨 가옥'); tag('4', 1484, 856, '삼청동 김씨 가옥'); tag('5', 1452, 832, '삼각동 이씨 가옥'); { const [a, b] = at(1400, 806); ink('천우각', a, b, 15); } { const [a, b] = at(1398, 775); ink('청학지', a, b, 15, '#fff'); } { const [a, b] = at(1350, 756); ink('정문', a, b, 14); }
  { const [x, y, w, h] = CELL.when; g.fillStyle = '#efe7d3'; g.fillRect(x, y, w * 2, h); ink('관람 안내', x + 128, y + 22, 21, '#8a2f24'); ink('4월~10월 09:00 ~ 21:00', x + 128, y + 52, 16); ink('11월~3월 09:00 ~ 20:00', x + 128, y + 76, 16); ink('월요일 휴관, 입장 무료', x + 128, y + 104, 16); ink('옮겨 온 한옥 다섯 채', x + 384, y + 18, 18, '#8a2f24'); HOUSES.forEach((q, i) => ink(`${i + 1}. ${q[3]}`, x + 384, y + 40 + i * 19, 14)); }
  HOUSES.forEach((h, i) => { const [x, y, w, hh] = NAME(i); g.fillStyle = '#4a2f1c'; g.fillRect(x, y, w, hh); ink(h[3], x + w / 2, y + 33, 40, '#f3e7c6', 700, 480); });
  for (const [k, a, b] of [['tuho', '투호', '선 뒤에서 던져 항아리에 넣기'], ['jegi', '제기차기', '떨어지는 제기를 발로 차기'], ['neol', '널뛰기', '']]) { const [x, y, w, h] = CELL[k]; g.fillStyle = '#efe3c4'; g.fillRect(x, y, w, h); g.strokeStyle = '#6b3b20'; g.lineWidth = 5; g.strokeRect(x + 4, y + 4, w - 8, h - 8); ink(a, x + w / 2, y + (b ? 48 : 34), b ? 44 : 38); if (b) ink(b, x + w / 2, y + 96, 17, '#4a3524', 600, 230); }
  g.fillStyle = '#ffe2ae'; g.fillRect(...CELL.lamp); return true;
}
const CSS = `.ng-m{position:fixed;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:4;width:min(224px,88vw);pointer-events:none;font:600 13px/1.3 system-ui,sans-serif;color:#fff;text-align:center;text-shadow:0 1px 3px #000;background:#0c1829bf;border-radius:6px;box-shadow:0 0 0 6px #0c1829bf}
.ng-m i{position:relative;display:block;height:12px;margin-top:5px;border-radius:6px;background:rgba(20,16,12,.62);overflow:hidden}
.ng-m u{position:absolute;top:0;bottom:0;left:51%;width:22%;background:#6fbf73}
.ng-m.ear u{left:56.5%;width:11%;background:#e2b34a}
.ng-m.off u{opacity:.25}
.ng-m b{position:absolute;top:0;bottom:0;width:4px;margin-left:-2px;background:#fff}
/* The hand action and a folded wish occupy the two rows below. */
.mb-port .ng-m{bottom:calc(296px + var(--mb-b,0px))}
.mb-land .ng-m{bottom:calc(146px + var(--mb-b,0px))}`;

export function create(K) {
  const { THREE } = K, D = document, P = () => K.G().st.pos, uGlow = { value: 0 }, V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);
  const cue = (n, g = .4, x, z, o) => globalThis.__koopSfx?.cue?.(n, g, x, z, o);
  let dead = false, mesh = null, pools = null, tex = null, listed = [], slow = 0, lamp = null, game = null, tri = 0; const part = {}, G = {};          // G: heights and places of the games

  // ---- building
  function build() {
    const g = K.G(), coll = g.streamer?.collider; if (!coll?.roadAt || !g.streamer.isChunkLoaded?.(2, 1) || !coll.hasRoad?.(2, 1)) return false;
    for (const q of [POT, JEGI, NEOL]) if (coll.warmAt?.(q.x, q.z, 1) === false) return false;
    const s = K.shapes(), y = (x, z) => K.ground(x, z), solids = [], block = (x, z, r, top) => { const p = [[-r, -r], [r, -r], [r, r], [-r, r]].flatMap(([a, b]) => [x + a, z + b]); solids.push({ pts: new Float32Array(p), x0: x - r, x1: x + r, z0: z - r, z1: z + r, top, visit: 1 }); };
    const board = (cell, x, yy, z, w, h, o = {}) => s.add(new THREE.PlaneGeometry(w, h), 0xffffff, x, yy, z, { ...o, uv: uv(cell) });
    // things that move: kept in their own frame, put in the world by put()
    const piece = (name, f) => { const a = s.triangles * 3; s.at(NEOL.x, G.neol, NEOL.z); f(); part[name] = { a, n: s.triangles * 3 - a }; };
    G.pot = y(POT.x, POT.z); G.line = y(LINE.x, LINE.z); G.jegi = y(JEGI.x, JEGI.z); G.neol = max(y(NEOL.x, NEOL.z), y(NEOL.x, NEOL.z - 1.1), y(NEOL.x, NEOL.z + 1.1)); G.stand = y(STAND.x, STAND.z);

    // tuho: a lacquered jar with two ears, a rope for the line, a box of arrows
    s.at(POT.x, G.pot, POT.z).post(LAC, 0, 0, 0, .11, .14, .06, 14).post(LAC, 0, .06, 0, .14, .105, .13, 14).post(LAC, 0, .19, 0, .062, .058, .16, 14).post(GOLD, 0, .185, 0, .072, .066, .016, 14).post(LAC, 0, .35, 0, .058, .09, R.POT_H - .35, 14).add(new THREE.TorusGeometry(.088, .008, 5, 16), GOLD, 0, R.POT_H, 0, { rx: PI / 2 }).add(new THREE.CircleGeometry(.082, 14), 0x140a08, 0, R.POT_H - .012, 0, { rx: -PI / 2 });
    for (const e of [1, -1]) s.post(LAC, e * R.EAR_OFF, .22, 0, .034, .04, R.EAR_H - .22, 9).add(new THREE.TorusGeometry(.038, .006, 4, 11), GOLD, e * R.EAR_OFF, R.EAR_H, 0, { rx: PI / 2 }).add(new THREE.CircleGeometry(.034, 9), 0x140a08, e * R.EAR_OFF, R.EAR_H - .008, 0, { rx: -PI / 2 }).box(LAC, e * .085, .27, 0, .07, .022, .022);
    s.at(LINE.x, G.line, LINE.z).box(ROPE, 0, .004, -.14, 1.7, .018, .03); for (const e of [1, -1]) s.box(WOOD, e * .87, 0, -.14, .05, .07, .05);
    s.at(STAND.x, G.stand, STAND.z).box(WOOD, 0, 0, 0, .34, .42, .24).box(DARK, 0, .42, 0, .28, .003, .18).box(WOOD, .42, 0, -.02, .05, 1.0, .05); board(CELL.tuho, .42, 1.18, .035, .72, .36); board(CELL.tuho, .42, 1.18, .005, .72, .36, { ry: PI }); s.box(WOOD, .42, .985, .02, .76, .39, .022); block(STAND.x, STAND.z, .16, G.stand + .42);
    // jegi: a low bench with a basket of them
    s.at(BENCH.x, y(BENCH.x, BENCH.z), BENCH.z, 0); for (const u of [-.32, .32]) for (const v of [-.72, .72]) s.box(DARK, u, 0, v, .08, .36, .08); for (let i = 0; i < 5; i++) s.box(i & 1 ? PLANK : 0x8c6038, -.32 + i * .16, .36, 0, .152, .05, 1.6);
    s.post(STRAW, 0, .41, .45, .15, .2, .11, 12).post(0x8d7440, 0, .515, .45, .17, .17, .004, 12); for (const [a, b, c] of [[-.05, .4, 0xc23b32], [.06, .47, 0x2f5fa8], [0, .54, 0xe0b43a]]) s.post(c, a, .5, b, .02, .055, .08, 7);
    s.box(WOOD, .1, .41, -.55, .05, .3, .05); board(CELL.jegi, .13, .78, -.55, .6, .3, { ry: PI / 2 }); board(CELL.jegi, .09, .78, -.55, .6, .3, { ry: -PI / 2 }); s.box(WOOD, .11, .62, -.55, .022, .33, .64); block(BENCH.x, BENCH.z, .4, y(BENCH.x, BENCH.z) + .41); { const q = solids.at(-1); q.z0 -= .4; q.z1 += .4; q.pts.set([q.x0, q.z0, q.x1, q.z0, q.x1, q.z1, q.x0, q.z1]); }
    // seesaw: the roll of straw under it and mats where the feet might land
    s.at(NEOL.x, G.neol, NEOL.z).add(new THREE.CylinderGeometry(.16, .16, .62, 12), STRAW, 0, .15, 0, { rz: PI / 2 }); for (const u of [-.2, 0, .2]) s.add(new THREE.CylinderGeometry(.166, .166, .03, 12, 1, true), 0x7d6236, u, .15, 0, { rz: PI / 2 });
    for (const e of [1, -1]) { const h = b => y(NEOL.x, NEOL.z + b) - G.neol, a = h(e * 1.15 - .4), c = h(e * 1.15 + .4); s.box(STRAW, 0, (a + c) / 2 - .012, e * 1.15, .9, .04, .8, { rx: Math.atan2(a - c, .8) }); } s.box(WOOD, 1.0, 0, 0, .05, .95, .05); board(CELL.neol, 1.0, 1.05, .03, .6, .15); board(CELL.neol, 1.0, 1.05, -.03, .6, .15, { ry: PI }); s.box(WOOD, 1.0, .965, 0, .62, .17, .05);
    // name boards of the houses, on two short legs
    for (const [i, [x, z, a]] of HOUSES.entries()) { if (coll.hits?.({ x, y: y(x, z), z }, .3)) continue; s.at(x, y(x, z), z, a).box(DARK, -.42, 0, 0, .06, .92, .05).box(DARK, .42, 0, 0, .06, .92, .05).box(WOOD, 0, .74, 0, 1.0, .2, .045); board(NAME(i), 0, .84, .025, .96, .13); board(NAME(i), 0, .84, -.025, .96, .13, { ry: PI }); }
    { // the plan on the middle panel of the guide board (model: heading 176, middle panel .95 m to either side)
      const a = 4 * PI / 180, bx = 1424.6, bz = 826.6, c = cos(-a), n = sin(-a), gy = max(...[-3.6, 3.6].map(u => K.G().heightAt(bx + u * c, bz + u * n))) + .15;
      s.at(bx, gy, bz, a); board(CELL.plan, 0, 1.55, .115, 1.86, 1.36); board(CELL.plan, 0, 1.55, -.115, 1.86, 1.36, { ry: PI }); for (const e of [1, -1]) { board(e < 0 ? CELL.when : CELL.five, e * 2.375, 1.375, .1, 1.6, .98); board(e > 0 ? CELL.when : CELL.five, e * 2.375, 1.375, -.1, 1.6, .98, { ry: PI }); }
    }
    // lamp posts
    G.lamps = [];
    for (const [x, z] of LAMPS) {
      const h = y(x, z); if (coll.hits?.({ x, y: h, z }, .25) || coll.roofAt?.(x, z, 1e4) > h + .5) continue; const a = x < 1430 ? 0 : PI / 2; G.lamps.push([x, h, z]);
      s.at(x, h, z, a).post(GRAN, 0, 0, 0, .16, .15, .12, 6).post(IRON, 0, .1, 0, .055, .045, 3.5, 5).add(new THREE.CylinderGeometry(.085, .085, 1.0, 6), IRON, .22, 3.62, 0, { rz: PI / 2 }).box(IRON, .15, 3.32, 0, .5, .035, .035).post(IRON, .5, 3.46, 0, .09, .03, .09, 6); s.add(new THREE.CylinderGeometry(.085, .07, .2, 6), 0xffffff, .5, 3.36, 0, { uv: uv(CELL.lamp) }); s.post(IRON, .5, 3.23, 0, .05, .075, .03, 8); block(x, z, .08, h + 3.6);
    }
    // the moving parts: ten arrows, one jegi, the board
    for (let i = 0; i < R.ARROWS; i++) piece('arrow' + i, () => { s.box(i & 1 ? 0xb3342b : 0x2b4f94, 0, -.007, -.27, .036, .014, .16); s.box(i & 1 ? 0xb3342b : 0x2b4f94, 0, -.018, -.27, .014, .036, .16); s.box(0xc9a06a, 0, -.0065, 0, .013, .013, .74); s.box(DARK, 0, -.01, .36, .02, .02, .05); });
    piece('jegi', () => { s.post(0x8a8d90, 0, -.012, 0, .02, .02, .008, 9); for (let i = 0; i < 6; i++) s.add(new THREE.PlaneGeometry(.022, .1), [0xd8463a, 0xf0c33c, 0x3468b8][i % 3], sin(i * 1.05) * .02, .045, cos(i * 1.05) * .02, { ry: i * 1.05, rx: .35 }).add(new THREE.PlaneGeometry(.022, .1), [0xd8463a, 0xf0c33c, 0x3468b8][i % 3], sin(i * 1.05) * .02, .045, cos(i * 1.05) * .02, { ry: i * 1.05 + PI, rx: -.35 }); });
    piece('board', () => { s.box(PLANK, 0, -.045, 0, .36, .045, R.NEOL.half * 2); for (const e of [1, -1]) s.box(0xc23b32, 0, 0, e * (R.NEOL.half - .22), .36, .003, .05); });

    const cv = D.createElement('canvas'); sheet(cv); tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tri = s.triangles;
    mesh = s.mesh('visit-namsangol', { shadow: false, map: tex }); const m = mesh.material;
    m.onBeforeCompile = q => { q.uniforms.uGlow = uGlow; q.fragmentShader = 'uniform float uGlow;\n' + q.fragmentShader.replace('#include <map_fragment>', 'if(vMapUv.x>=-.5){diffuseColor*=texture2D(map,vMapUv);}').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vMapUv.x>.93&&vMapUv.y<.1)totalEmissiveRadiance+=vec3(1.,.70,.36)*uGlow*4.;else if(vMapUv.x>=-.5)totalEmissiveRadiance+=diffuseColor.rgb*uGlow*.16;'); }; m.customProgramCacheKey = () => 'visit-namsangol-1';
    const pos = mesh.geometry.attributes.position, nor = mesh.geometry.attributes.normal, o = mesh.position; pos.setUsage(THREE.DynamicDrawUsage);
    for (const k in part) { const q = part[k]; q.p = new Float32Array(q.n * 3); q.q = new Float32Array(q.n * 3); for (let i = 0; i < q.n; i++) { q.p.set([pos.getX(q.a + i) + o.x - NEOL.x, pos.getY(q.a + i) + o.y - G.neol, pos.getZ(q.a + i) + o.z - NEOL.z], i * 3); q.q.set([nor.getX(q.a + i), nor.getY(q.a + i), nor.getZ(q.a + i)], i * 3); } }
    mesh.geometry.boundingSphere.radius += 3; mesh.visible = false; K.show(mesh); coll.addExtra?.(listed = solids);
    for (let i = 0; i < R.ARROWS; i++) quiver(i); restJegi(); tilt(-1); light(); return true;
  }
  /** a moving part goes to x, y, z with this turn */
  function put(name, x, y, z, q) {
    const w = part[name], geo = mesh.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, o = mesh.position; M.compose(V2.set(x - o.x, y - o.y, z - o.z), q, ONE);
    for (let i = 0; i < w.n; i++) { V.fromArray(w.p, i * 3).applyMatrix4(M); pos.setXYZ(w.a + i, V.x, V.y, V.z); V.fromArray(w.q, i * 3).applyQuaternion(q); nor.setXYZ(w.a + i, V.x, V.y, V.z); }
    for (const a of [pos, nor]) { a.addUpdateRange?.(w.a * 3, w.n * 3); a.needsUpdate = true; }
  }
  const along = (x, y, z) => Q.setFromUnitVectors(Z, V.set(x, y, z).normalize());
  const quiver = i => { const u = -.09 + (i % 5) * .045, v = i > 4 ? .04 : -.04; put('arrow' + i, STAND.x + u, G.stand + .52, STAND.z + v, along(.06 * sin(i * 2.1), -1, .08 * cos(i * 1.7))); };
  const restJegi = () => put('jegi', BENCH.x + .15, G.jegi + .425, BENCH.z + .12, Q.setFromAxisAngle(Y, .4));
  const tilt = k => put('board', NEOL.x, G.neol + R.NEOL.high, NEOL.z, Q.setFromAxisAngle(V.set(1, 0, 0), -k * R.NEOL.tilt));          // k 1: the south end, where the player stands, is high

  /** soft light on the ground below each lamp, added to what is there. Drawn while the street lamps burn */
  function light() {
    const pos = [], col = [], ix = [], N = 16, RING = [0, 1.4, 3, 5, 7.5], A = [.62, .46, .22, .07, 0]; for (const [x, h, z] of G.lamps) {
      const b = pos.length / 3; RING.forEach((r, j) => { for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, px = x + sin(a) * r, pz = z + cos(a) * r, gy = K.ground(px, pz, h); pos.push(px - x0, (abs(gy - h) < .7 ? gy : h) + .035, pz - z0); col.push(A[j], A[j] * .66, A[j] * .34); } });
      for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) { const p = b + j * N + i, q = b + j * N + (i + 1) % N; ix.push(p, p + N, q + N, p, q + N, q); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); geo.setIndex(ix); geo.computeBoundingSphere();
    pools = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false })); pools.position.set(x0, 0, z0); pools.name = 'visit-namsangol-light'; pools.visible = false; pools.renderOrder = 2; K.show(pools);
  }
  const x0 = 1420, z0 = 795;

  // ---- opening hours of the yard, and the marks of the day
  const open = () => { const d = K.kst(); return R.isOpen(K.hour(), d.getUTCDay(), d.getUTCMonth() + 1); };
  const shut = () => K.say('놀이 도구를 거둬 두었어요. 화요일부터 일요일, 9시부터 {h}시까지 놀 수 있어요', { h: R.closing(K.kst().getUTCMonth() + 1) });
  function mark(k) {
    K.fun(); // Once per successful round, including repeats. The three-game bonus is XP only.
    const s = K.kept; s.done ||= {};
    if (s.done[k]) return false;
    s.done[k] = 1; K.save();
    if (s.done.tuho && s.done.jegi && s.done.neol && !s.all) {
      s.all = 1; K.save(); K.reward(80);
      setTimeout(() => !dead && K.say('투호, 제기, 널뛰기를 모두 해냈습니다. 마당이 한결 흥겹네요'), 3200);
    }
    return true;
  }
  const eye = () => { const c = K.G().st.camYaw; return [-sin(c), -cos(c)]; }, facing = (x, z) => atan2(-(x - P().x), -(z - P().z));
  const tuhoKey = {}, jegiKey = {}, neolKey = {};
  function stop() { const g = game; if (!g) return; game = null; g.end?.(); }

  // ---- tuho. The arm swings by itself; E lets go. Looking at the jar means the mouth, looking a little past it means the ear there
  const hold = { do: 'hold_at', side: 'R', over: true, still: false, arg: { how: 'cup' }, at: { p: { x: 0, y: 0, z: 0 } } };
  /** the hand takes the thing first. True when the player is still there and free */
  async function take(at, stand) {
    if (busy) return false;
    const current = visitor(K);
    busy = true;
    try {
      const got = await K.G().hands?.do?.('use_at', at, { stand, valid: current, mustFinish: true, hand: 'cup', palm: [-.3, -.9, 0], reach: .35, hold: .1,
        touch: () => cue('hit_prop', .1, at.x, at.z, { rate: 2 }) });
      const p = P();
      return got !== false && current() && !dead && !game && K.onFoot() && hypot(p.x - stand.x, p.z - stand.z) < 1.2;
    } finally { busy = false; }
  }
  let busy = false;
  function playingAt(spot, radius) {
    const current = visitor(K);
    return () => current() && K.onFoot() && hypot(P().x - spot.x, P().z - spot.z) <= radius;
  }
  async function tuho() {
    if (game) return; if (!open()) return shut(); if (!await take({ x: STAND.x, y: G.stand + .6, z: STAND.z }, { x: LINE.x, z: LINE.z + .28 })) return; const g = K.G(), st = g.st;
    const T = { k: 'tuho', current: playingAt(LINE, 2.2), r: R.round(), t0: performance.now(), pot: { x: POT.x, y: G.pot, z: POT.z, ex: 1, ez: 0 }, fly: [], wait: 0, i: 0, lean: [] }; game = T;
    P().x = LINE.x; P().z = LINE.z + .28; st.yaw = atan2(POT.x - P().x, POT.z - P().z); st.camYaw = facing(POT.x, POT.z); st.camPitch = .22; for (let i = 0; i < R.ARROWS; i++) quiver(i);
    if (!D.getElementById('ng-css')) { const c = D.createElement('style'); c.id = 'ng-css'; c.textContent = CSS; D.head.append(c); }
    const el = T.el = D.createElement('div'); el.className = 'ng-m'; el.translate = false; el.innerHTML = '<span></span><i><u></u><b></b></i>'; D.body.append(el); T.txt = el.firstChild; T.bar = el.querySelector('b');
    T.end = () => { el.remove(); if (st.doing === hold) st.doing = null; }; K.say('팔이 앞뒤로 흔들립니다. 초록 자리에서 놓으세요. 항아리 옆을 겨누면 귀, 두 점입니다'); cue('switch', .2);
  }
  function handAt(T, m) { const p = P(), [fx, fz] = eye(), q = hold.at.p; q.x = p.x - fz * .20 + fx * (.18 + .34 * m); q.y = p.y + 1.04 + .24 * m; q.z = p.z + fx * .20 + fz * (.18 + .34 * m); return q; }
  function throwIt() {
    const T = game; if (T?.k !== 'tuho' || T.wait > 0 || T.i >= R.ARROWS) return; const m = R.meterAt(performance.now(), T.t0), g = K.G(), look = eye(); g.st.yaw = atan2(...look);
    if (g.st.doing === hold) g.st.doing = null; g.hands?.react?.('toss', { arg: { two: false }, seconds: .7 }); const h = handAt(T, m), r = R.toss([h.x, P().y + R.HAND_H, h.z], look, m, T.pot); r.path[0] = [h.x, h.y, h.z]; T.fly.push({ i: T.i, r, t: 0 }); T.i++; T.wait = .95; cue('suit_air', .12, h.x, h.z, { rate: 1.8 });
  }
  const lie = new THREE.Quaternion();
  function landed(T, f) {
    const { r } = f, n = 'arrow' + f.i, a = f.i * 2.4;
    if (r.hit) { const e = r.hit === 'ear', x = e ? r.at[0] : POT.x + .045 * sin(a), z = e ? r.at[2] : POT.z + .045 * cos(a); f.stay = [x, G.pot + (e ? .52 : .5), z]; along(e ? 0 : -.09 * sin(a), -1, .18 + (e ? .05 : .09 * cos(a))); put(n, ...f.stay, Q); cue('hit_prop', .3, POT.x, POT.z, { rate: e ? 1.9 : 1.5 }); }
    else { const v = hypot(r.vel[0], r.vel[2]) || 1, dx = r.vel[0] / v, dz = r.vel[2] / v; let x = r.at[0] + dx * .22, z = r.at[2] + dz * .22; if (hypot(x - POT.x, z - POT.z) < .2) x += .24; put(n, x, K.ground(x, z) + .02, z, along(dx, 0, dz)); cue('hit_prop', .12, r.at[0], r.at[2], { rate: 2.2 }); }
    const end = T.r.add(r); K.say(end ? '{s} 열 개를 다 던졌습니다. {n}점' : '{s} ({n}점, {k}개 남음)', { s: K.L(r.say), n: T.r.pts, k: T.r.left }); if (r.pts > 1) cue('ripple_chime', .3);
    if (end) { const s = K.kept, best = T.r.pts > (s.tuho || 0); if (best) s.tuho = T.r.pts; K.save(); if (T.r.pts >= R.GOAL) { K.reward(mark('tuho') ? 40 : 10); react(); } stop(); }
  }
  const react = () => K.G().hands?.react?.('cheer', { seconds: 1.8 });
  function tuhoStep(T, dt) {
    const st = K.G().st;
    const now = performance.now(), m = R.meterAt(now, T.t0), h = handAt(T, m), look = eye(), e = R.aimOf([h.x, 0, h.z], look, T.pot); T.wait -= dt;
    if (T.wait <= 0 && T.i < R.ARROWS) { if (!st.doing) st.doing = hold; put('arrow' + T.i, h.x, h.y, h.z, along(look[0], .35 + .35 * m, look[1])); }
    T.bar.style.left = m * 100 + '%'; if (e !== T.e) { T.e = e; T.el.className = 'ng-m' + (e == null ? ' off' : e ? ' ear' : ''); T.txt.textContent = K.L(e == null ? '항아리를 보세요' : e ? '귀를 겨눔, 두 점' : '항아리를 겨눔, 한 점'); }
    for (const f of T.fly) { if (f.done) continue; f.t += dt; const q = f.t * 60, i = q | 0, A = f.r.path; if (i >= A.length - 1) { f.done = 1; landed(T, f); if (game !== T) return; continue; } const a = A[i], b = A[i + 1], k = q - i; put('arrow' + f.i, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, along(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
  }

  // ---- jegi: rules of jegi-core.js. The jegi really goes up and comes down on the right foot
  const rules = createJegi({});
  async function jegi() {
    if (game) return; if (!open()) return shut(); if (!await take({ x: BENCH.x + .06, y: G.jegi + .5, z: BENCH.z + .45 }, JEGI)) return; rules.saved.best.namsangol = K.kept.jegi || 0; const J = game = { k: 'jegi', current: playingAt(JEGI, 1.6), from: 1.15, spin: 0, wait: .5, end: () => { rules.cancel(); restJegi(); } };
    P().x = JEGI.x; P().z = JEGI.z; K.G().st.yaw = PI; K.say('제기가 발등까지 내려왔을 때 차세요'); cue('switch', .2);
  }
  function kick() {
    const J = game, now = performance.now(); if (J?.k !== 'jegi') return; if (!rules.round) return; const from = J.y ?? 1, r = rules.kick(now); if (!r) return; K.G().hands?.react?.('kick', { seconds: .5 });
    if (r.ok) { J.from = from; cue('hit_prop', .22, P().x, P().z, { rate: 2.4 }); J.dir = r.n * 2.4; if (r.n % 5 === 0) K.say('{n}번!', { n: r.n }); } else over(J, r);
  }
  function over(J, r) {
    J.drop = { y: J.y, v: 0, t: 0 }; const s = K.kept; K.say(r.why === 'early' ? '너무 일찍 찼습니다. {n}번 찼어요' : '제기가 땅에 떨어졌습니다. {n}번 찼어요', { n: r.n });
    if (r.rec) { s.jegi = r.n; K.save(); } if (r.n >= 10) { K.reward(mark('jegi') ? 40 : 10); react(); } else if (r.rec && r.n > 2) K.reward(5);
  }
  function jegiStep(J, dt) {
    const p = P(), st = K.G().st, now = performance.now();
    const [fx, fz] = [sin(st.yaw), cos(st.yaw)], ox = p.x + fx * .34 - fz * .12, oz = p.z + fz * .34 + fx * .12; J.spin += dt * 5;
    if (J.drop) { const d = J.drop; d.t += dt; d.v += 9.81 * dt; d.y = max(.02, d.y - d.v * dt); put('jegi', ox, p.y + d.y, oz, Q.setFromAxisAngle(Y, J.spin)); if (d.t > 1.3) stop(); return; }
    if (!rules.round) { J.y = 1.15; put('jegi', ox, p.y + J.y, oz, Q.setFromAxisAngle(Y, J.spin)); if ((J.wait -= dt) <= 0) rules.start('namsangol', now); return; }
    const o = rules.tick(now); if (o) { over(J, o); return; } const c = rules.round, t = (now - c.t) / 1e3, k = sin(min(1, t / c.P) * PI) * .1; J.y = R.jegiHeight(t, c.P, J.from); put('jegi', ox + k * sin(J.dir || 0), p.y + J.y, oz + k * cos(J.dir || 0), Q.setFromAxisAngle(Y, J.spin));
  }

  // ---- the seesaw: a partner on the other end. Push as the feet come down; walking off means the next landing is the last
  async function neol() {
    if (game) return; if (!open()) return shut(); K.G().hands?.stop?.(); const N = game = { k: 'neol', s: null, t: 0, wait: 1 }, st = K.G().st, own = { do: 'jump', still: true, off: true, arg: { v: 0 } }, land = { do: 'land', still: true, off: true, arg: { force: 1 } }; N.own = own; N.land = land;
    const valid = visitor(K), current = () => valid() && hypot(P().x - NEOL.x, P().z - NEOL.z - R.NEOL.arm) <= 1.6;
    N.current = current;
    const seat = dt => {
      if (st.seat !== seat || game !== N) return false;
      if (!current()) { stop(); return false; }
      return neolBody(N, dt);
    }; Object.defineProperty(seat, 'doing', { get: () => N.pose || null }); N.seat = seat;
    N.end = () => {
      if (st.seat === seat) {
        st.seat = null;
        if (current()) { const p = P(); p.x = NEOL.x - .75; p.z = NEOL.z + 1.1; p.y = K.ground(p.x, p.z); st.vy = 0; st.onGround = true; }
      }
      N.A?.el?.remove(); const A = N.A; if (A) { A.x = NEOL.x - .7; A.y = K.ground(A.x, A.z); K.keepDoing(A, 'bow'); A.step(0); leaving = { A, t: 2.4 }; } tilt(-1); };
    st.camYaw = PI * .5 + .35; st.camPitch = .12; st.seat = seat; K.say('맞은편 사람이 내려오면 몸이 떠오릅니다. 발이 닿는 순간 구르세요');
    if (leaving) { leaving.A.leave(); leaving = null; }
    const A = await K.person({ id: 'namsangol-neol', age: 27, body: 'f', outfit: HANBOK, x: NEOL.x, z: NEOL.z - R.NEOL.arm, y: G.neol + R.endHeight(1), yaw: 0 }).catch(() => null); if (dead || game !== N || st.seat !== seat || !current()) { A?.leave(); if (game === N) stop(); return; }
    if (!A) { stop(); return; } N.A = A; A.height = 1.65; N.s = R.neol(); speak(A, K.L('하나, 둘! 발이 닿을 때 힘껏 굴러 주세요.'), 5);
  }
  const HANBOK = { wear: ['chima #8e2f45', 'jeogori #f3ead6'], shoes: 'gomusin #f1ecea' }; let leaving = null;
  function push() { const N = game, r = N?.s?.push?.(); if (!r) return; N.hit = r; }
  const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  function neolBody(N, dt) {
    const g = K.G(), st = g.st, p = P(); if (game !== N || st.mode !== 'walk') { if (st.seat === N.seat) st.seat = null; return false; }
    const s = N.s; if (MOVE.some(k => g.keys?.has?.(k))) { if (!s) { stop(); return true; } s.quit = true; }
    let y = R.endHeight(-1); if (s && N.A) {
      const e = s.step(min(dt, .05)); y = s.y[0]; tilt(s.tip); const A = N.A; A.y = G.neol + s.y[1]; A.z = NEOL.z - R.NEOL.arm;
      const vy = i => (s.phase === 'air' && s.up === i ? (s.T / 2 - s.t) * 9.81 / 5 : -1), air0 = s.phase === 'air' && s.up === 0, air1 = s.phase === 'air' && s.up === 1;
      if (air0) { N.pose = N.own; N.own.arg.v = max(-1, min(1, vy(0))); } else N.pose = s.dip[0] > .3 ? N.land : null; if (e === 'land') N.land.fresh = true;
      if (air1) K.keepDoing(A, 'jump', { arg: { v: max(-1, min(1, vy(1))) } }); else K.keepDoing(A, null);
      if (e === 'land' || e === 'thump') { cue('step_land', .5, NEOL.x, NEOL.z, { rate: e === 'land' ? .8 : .9 }); cue('hit_prop', .25, NEOL.x, NEOL.z, { rate: .6 }); }
      if (e === 'off' && s.up === 1 && s.jumps) { const l = s.last; if (l === 'perfect') { cue('ripple_chime', .2); speak(A, K.L(s.h > 1.6 ? '담 너머가 다 보여요!' : '좋아요, 더 높이!'), 1.8); } else if (l === 'early') speak(A, K.L('조금 빨랐어요. 발이 닿을 때요.'), 2); else if (l === 'none') speak(A, K.L('지금 굴러야 해요!'), 1.8); }
      if (s.top > R.NEOL.over && !N.high) { N.high = 1; K.say('담장 너머 천우각 지붕까지 보입니다'); K.reward(mark('neol') ? 40 : 10); }
      if (e === 'end') { const c = Math.round(s.top * 100), k = K.kept; if (c > (k.neol || 0)) { k.neol = c; K.save(); } K.say('널에서 내려왔습니다. 가장 높이 {c}cm', { c }); stop(); return true; }
    } else { N.pose = null; tilt(-1); }
    p.set(NEOL.x, G.neol + y, NEOL.z + R.NEOL.arm); st.yaw = PI; st.vy = 0; st.onGround = true; g.velVec?.set(0, 0, 0); const b = g.getPerson?.(); if (b) { b.position.copy(p); b.rotation.set(0, st.yaw, 0); } return true;
  }

  return {
    destination() {
      if (dead || !mesh || busy) return null;
      if (game) {
        if (game.k === 'jegi' && game.drop || game.k === 'neol' && !game.s) return null;
        const { x, z } = P();
        return { x, z, r: 1, label: K.L(game.k === 'tuho' ? '화살 놓기' : game.k === 'jegi' ? '제기 차기' : '널 구르기') };
      }
      const done = K.kept.done || {};
      if (!open()) return { ...LINE, r: 1.7, label: K.L('놀이 도구를 거둬 두었어요. 화요일부터 일요일, 9시부터 {h}시까지 놀 수 있어요', { h: R.closing(K.kst().getUTCMonth() + 1) }) };
      if (done.tuho && !done.jegi) return { ...JEGI, r: 1.7, suggestion: true, label: K.L('제기차기') };
      if (done.tuho && !done.neol) return { x: NEOL.x, z: NEOL.z + 1.1, r: 1.6, suggestion: true, label: K.L('널뛰기') };
      return { ...LINE, r: 1.7, suggestion: true, label: K.L('투호 던지기') };
    },
    get state() { return { game, kept: K.kept, tri, G, part, listed }; }, get mesh() { return mesh; }, tuho, throwIt, jegi, kick, neol, push, stop, rules,
    near(x, z, out) {
      if (!mesh || busy) return; const g = game, offer = (s, q, r, icon, label, run) => { const d = hypot(q.x - x, q.z - z); if (d < r) out.push({ kind: 'visit', s, x: q.x, z: q.z, d, r, low: -1, icon, label: K.L(label), run }); };
      if (g) {
        const repeatWhile = () => {
          if (game !== g || !g.current()) return false;
          if (g.k === 'neol') return !!g.s && K.G().st.seat === g.seat;
          return g.k === 'tuho' ? g.i < R.ARROWS : !g.drop;
        };
        if (!repeatWhile()) return;
        const action = (icon, label, run) => out.push({ kind: 'visit', s: g, x, z, d: 0, r: 1, low: -1, icon, label: K.L(label),
          run: () => repeatWhile() ? run() : false, repeatWhile });
        if (g.k === 'tuho') action('🏹', '화살 놓기', throwIt);
        else if (g.k === 'jegi') action('🦶', '제기 차기', kick);
        else action('🦘', '널 구르기', push);
        return;
      }
      if (!K.onFoot()) return; offer(tuhoKey, LINE, 1.7, '🏹', '투호 던지기', tuho); offer(jegiKey, JEGI, 1.7, '🪶', '제기차기', jegi); offer(neolKey, { x: NEOL.x, z: NEOL.z + 1.1 }, 1.6, '🎎', '널뛰기', neol);
    },
    step(dt) {
      if (dead) return; if ((slow -= dt) <= 0) {
        slow = .5; if (!mesh) { if (hypot(P().x - 1430, P().z - 800) < SHOW + 60) build(); return; }
        const d = hypot(P().x - 1430, P().z - 800); mesh.visible = d < SHOW; lamp ||= K.scene.getObjectByName('streetlight-pools') || null; uGlow.value = lamp?.material?.uniforms?.uGlow?.value || 0; pools.visible = mesh.visible && uGlow.value > .05; pools.material.color.setScalar(min(1, uGlow.value));
        if (d > PLAY + 20 && game) stop();
      }
      if (!mesh) return;
      if (game && !game.current()) stop();
      const g = game; if (g?.k === 'tuho') tuhoStep(g, dt); else if (g?.k === 'jegi') jegiStep(g, dt); else if (g?.k === 'neol' && g.A) { g.A.step(dt); if (g.A) bubble(g.A, dt); if (K.G().st.seat !== g.seat) stop(); }
      if (leaving) { const l = leaving; l.t -= dt; l.A.step(dt); if (l.t <= 0) { l.A.leave(); leaving = null; } }
    },
    dispose() { stop(); dead = true; leaving?.A.leave(); leaving = null; if (listed.length) K.G()?.streamer?.collider?.removeExtra?.(listed); tex?.dispose(); D.getElementById('ng-css')?.remove(); K.clear(); },
  };
}
