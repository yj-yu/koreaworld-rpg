// The room of the simulated shooting: pictures on the front and both sides, a low wall to duck behind, a desk for the trainer. The street (screen-scenes.js)
// stands behind three openings, so that the picture is right from the place of the trainee, as the projectors of such a room are set. Sizes are estimates (추정).
import { shell, text, plate, bench, extinguisher, room } from './hall-build.js';
import { shapes, puppet } from '../rig.js';
import { buildScene, EYE_Z } from './screen-scenes.js';

const { PI, sin, cos, max, min, abs } = Math, DARK = '#3a4046', STEEL = '#aab2b4';
export const SCREEN = { W: 9, D: 13, H: 3.4, side: .9, low: .25, top: 3.05, door: [2.6, 5.7], stand: [0, EYE_Z + .1], desk: [-2.9, 3.1], solid: [[-.95, -3, .95, -2.5], [-4.1, 2.2, -1.7, 2.9], [-4.4, 5.3, -.3, 6.5]] };
export { EYE_Z };

// ---- the drawn people: eight stiff parts each, everybody in one draw ----
const PARTS = 9, SKIN = 0xc99a78, DARKS = [0x7f8894, 0x8d9089, 0x748699, 0x978a7c], TOPS = [0xc8553d, 0x3f7fb5, 0xe3c04e, 0x7fa65a, 0xd9d9d4], LEGS = [0x2f3947, 0x55514a, 0x3b3f45, 0x26303f, 0x6a6257];
export const FIGURES = { foes: 4, others: 5 };
export function drawPeople(THREE, night) {
  const T = shapes(THREE), n = FIGURES.foes + FIGURES.others; T.lit = .5;
  for (let i = 0; i < n; i++) {
    const o = i * PARTS, foe = i < FIGURES.foes, top = foe ? DARKS[i % 4] : TOPS[(i - FIGURES.foes) % 5], leg = foe ? 0x666d76 : LEGS[(i - FIGURES.foes) % 5], w = foe || i % 2 ? 1 : .92;
    T.skin(o, [[0, -.02, 0, .155 * w, .105, leg], [0, .10, 0, .15 * w, .10, top], [0, .30, .005, .165 * w, .115, top], [0, .44, 0, .185 * w, .105, top], [0, .51, -.005, .12 * w, .075, top], [0, .55, 0, .055, .055, foe ? top : SKIN]], 10);                                      // trunk, from the hips up
    T.skin(o + 1, [[0, -.02, 0, .05, .05, foe ? 0x1b1c1f : SKIN], [0, .05, .012, .072, .085], [0, .13, .012, .080, .098, foe ? 0x1b1c1f : SKIN], [0, .20, 0, .076, .092, foe ? 0x1b1c1f : 0x241c18], [0, .255, -.01, .035, .05]], 10); if (foe) T.box(o + 1, SKIN, 0, .125, .088, .11, .035, .03); else if (i % 2 === 0) T.skin(o + 1, [[0, -.05, -.05, .07, .035, 0x241c18], [0, .10, -.055, .088, .055], [0, .20, -.03, .07, .06]], 8);
    for (const s of [2, 3]) { T.skin(o + s, [[0, .01, 0, .055, .055, top], [0, -.27, 0, .042, .042, top], [0, -.29, .01, .038, .038, foe ? top : SKIN]], 8, false); T.skin(o + s, [[0, -.28, 0, .040, .040, foe ? top : SKIN], [0, -.28, .23, .031, .031], [0, -.28, .33, .034, .028, foe ? 0x1b1c1f : SKIN]], 8, false); } // the forearm points ahead
    for (const s of [4, 5]) T.skin(o + s, [[0, .02, 0, .085, .088, leg], [0, -.42, 0, .055, .058]], 8, false); for (const s of [6, 7]) { T.skin(o + s, [[0, .01, 0, .056, .058, leg], [0, -.40, -.01, .043, .045]], 8, false); T.box(o + s, foe ? 0x17181a : 0x3a3230, 0, -.425, .045, .09, .07, .25); }
    if (foe) { T.box(o + 8, 0x17181a, 0, 0, .1, .05, .075, .42).box(o + 8, 0x17181a, 0, .01, .45, .028, .028, .36).box(o + 8, 0x17181a, 0, -.10, .1, .035, .15, .06); }
    else T.box(o + 8, [0x7a3f2c, 0x2f3b52, 0x4d4a44][i % 3], 0, -.16, 0, .09, .26, .30); // a bag
  }
  T.lit = 1; T.box(n * PARTS, 0xffd98a, 0, 0, 0, .2, .2, .2, { rx: .7, ry: .6 }).box(n * PARTS, 0xfff2c8, 0, 0, 0, .34, .05, .05, { rz: .4 }).box(n * PARTS, 0xfff2c8, 0, 0, 0, .05, .3, .05, { rz: .3 });   // the flash at a muzzle
  const R = puppet(THREE, T, n * PARTS + 1, { name: 'reserve-screen-people', x: 0, y: 0, z: 0, reach: 60, night, roughness: .85 }); R.mesh.castShadow = R.mesh.receiveShadow = false; R.mesh.frustumCulled = false;
  /** i: figure. p: { x, z, yaw, walk, up 0..1, out 0..1, foe, scared } */
  function pose(i, p) {
    const o = i * PARTS; if (!p) return R.hide(o, PARTS); const sit = min(1, p.out || 0), low = max(sit, p.foe ? (1 - p.up) * .9 : .12), s = sit > .75 ? max(0, 1 - (sit - .75) * 4) : 1; if (s <= 0) return R.hide(o, PARTS);
    const thigh = -1.75 * low, shin = 2.35 * low, hip = .055 + .43 * cos(shin + thigh) + .43 * cos(thigh), sw = p.walk ? sin(p.walk) : 0, lean = p.foe ? .1 + .25 * low : .16;
    R.body(o, p.x, hip * s, p.z, p.yaw, lean * (1 - sit), 0, s); R.limb(o + 1, 0, .56, 0, -lean * .7);
    for (const k of [0, 1]) { // legs from the hip, in the frame of the body
      const side = k ? 1 : -1, a = thigh - lean * (1 - sit) + side * sw * .5 * (1 - low * .5), b = shin + max(0, -side * sw) * .7 * (1 - low); R.limb(o + 4 + k, side * .085, 0, 0, a); R.limb(o + 6 + k, side * .085, -.43 * cos(a), -.43 * sin(a), a + b);
    }
    if (p.foe && !sit) { const a = -.95 * p.up; R.limb(o + 2, -.2, .46, 0, a + .35, 0, .3); R.limb(o + 3, .2, .46, .02, a, 0, -.42); R.limb(o + 8, -.06, .42, .22, -.1 + .7 * (1 - p.up)); }
    else { const up = p.foe || p.scared ? -2.5 : -.1; for (const k of [0, 1]) { const side = k ? 1 : -1; R.limb(o + 2 + k, side * .2, .47, 0, up + (up < -1 ? 0 : side * -sw * .5), side * .12, up < -1 ? -side * .7 : 0); } p.foe ? R.hide(o + 8) : R.limb(o + 8, .25, .25, 0); }
  }
  const flash = p => p ? R.put(n * PARTS, p.x + sin(p.yaw) * .95, 1.36, p.z + cos(p.yaw) * .95, p.yaw) : R.hide(n * PARTS);
  return { ...R, pose, flash, hideAll() { for (let i = 0; i < n; i++) R.hide(i * PARTS, PARTS); R.hide(n * PARTS); } };
}

export function buildScreen(THREE, { D: doc = document, scene } = {}) {
  const { W, D, H, side, low, top, door } = SCREEN, S = shell(THREE, doc, { W, D, H, name: 'reserve-screen', door: door[0], open: true, lamps: [[-2.6, 4.6], [2.6, 4.6]], floor: (x, w, h, s) => { x.fillStyle = '#3f454a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = i % 2 ? '#383e42' : '#474d52'; x.fillRect((i * 7919) % w, (i * 104729 / 7) % h, 2, 2); } x.fillStyle = '#d2a637'; const u = (-1.3 + W / 2) * s, v = (EYE_Z - .75 + D / 2) * s; x.lineWidth = .05 * s; x.strokeStyle = '#d2a637'; x.strokeRect(u, v, 2.6 * s, 1.7 * s); } });
  const { b, g, sign, hw, hd } = S; S.group.getObjectByName?.('reserve-screen-ceiling')?.material.color.set('#6a7177');
  // openings of the three pictures: a dark frame, thin posts where two pictures meet
  for (const [y0, y1] of [[0, low], [top, H]]) { b.box(DARK, 0, (y0 + y1) / 2, -hd - .06, W, y1 - y0, .12); for (const s of [-1, 1]) b.box(DARK, s * (hw + .06), (y0 + y1) / 2, (side - hd) / 2, .12, y1 - y0, side + hd); }
  for (const s of [-1, 1]) { b.box('#1c1f22', s * (hw + .01), H / 2, -hd - .01, .05, H, .05); b.box(DARK, s * (hw + .06), H / 2, side, .14, H, .1); S.wall(s * (hw + .06), side, s * (hw + .06), hd); b.box('#4f565b', s * (hw - .03), 1.9, 3.7, .06, 2, 4.2); }
  // the low wall, padded; projectors under the ceiling; the trainer's desk; places to wait; rack with vests
  b.soft('#3c4a3a', 0, .52, -2.75, 1.9, 1.04, .46, .06); b.soft('#4a5a47', 0, 1.02, -2.75, 1.94, .07, .5, .03); for (const x of [-.62, 0, .62]) b.box('#33402f', x, .52, -2.515, .02, .9, .01);
  for (const [x, z, r] of [[0, -.4, 0], [-1.1, -.6, PI / 2], [1.1, -.6, -PI / 2]]) { b.soft('#d7d9d6', x, H - .36, z, .42, .16, .42, .03, { ry: r }); b.tube(DARK, [x, H - .28, z], [x, H, z], .025, 6); g.box('#cfe6ff', x - sin(r) * .215, H - .36, z - cos(r) * .215, r ? .01 : .1, .08, r ? .1 : .01); }
  b.box('#59654f', -2.9, .5, 2.55, 2.4, 1, .6); b.soft('#d9d7cd', -2.9, 1.03, 2.55, 2.5, .06, .7, .02); for (const x of [-3.5, -2.9, -2.3]) { b.soft(DARK, x, 1.3, 2.42, .54, .34, .03, .01); g.box('#7fa0b2', x, 1.3, 2.438, .5, .3, .004); b.box(DARK, x, 1.1, 2.42, .05, .1, .05); }
  bench(b, -2.9, 6, -1, 4); extinguisher(b, 1, 6.2);
  b.tube(STEEL, [4.2, 1.7, 2], [4.2, 1.7, 4.4], .02, 6); for (const z of [2, 3.2, 4.4]) b.tube(STEEL, [4.2, 0, z], [4.2, 1.7, z], .02, 6); for (let i = 0; i < 6; i++) { const z = 2.2 + i * .4; b.soft('#4b5640', 4.2, 1.33, z, .34, .56, .16, .05); b.box(DARK, 4.2, 1.36, z, .35, .05, .17); b.soft('#4b5640', 4.2, 1.86, z, .24, .19, .28, .08); }
  sign(-hw + .07, 2.35, 4.6, 1.7, .5, PI / 2, 420, plate('영상모의사격', 'Simulated shooting', '#3d4a3b')); sign(hw - .07, 2.35, 5.3, 1.3, .9, -PI / 2, 360, (x, w, h) => { x.fillStyle = '#f7f6f0'; x.fillRect(0, 0, w, h); x.fillStyle = '#25301f'; x.textAlign = 'left'; ['민간인은 쏘지 않는다', '맞으면 조끼가 떨린다', '낮은 벽 뒤로 숨는다'].forEach((s, i) => text(x, `${i + 1}. ${s}`, h * .15, w * .06, h * (.24 + i * .27), w * .88, 600)); });
  sign(door[0], 2.75, hd - .006, 1.8, .36, PI, 380, plate('나가는 곳', 'Exit', '#1f7a45')); S.finish();
  const night = { value: 1 }, people = drawPeople(THREE, night); S.group.add(people.mesh); S.own.push(people.mesh.geometry, people.mat, { dispose: people.free }); people.hideAll(); people.flush();
  let street = null; const show = q => { street?.dispose(); street = buildScene(THREE, q, doc); S.group.add(street.group); street.group.updateMatrixWorld(true); }; S.own.push({ dispose: () => street?.dispose() }); show(scene);
  return room(S, SCREEN, { people, show });
}
