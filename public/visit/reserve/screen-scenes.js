// The pictures on the three screens: a crossing (서초역), a bridge over the river (한남대교) and a square in front of a hall (코엑스 앞).
// The published reports only name these places. What stands where is made up for the game (추정): no plan of the real spots and no real shop signs.
// Metres of the room (screen-build.js): the eye at 0, EYE_Z, x to the right, -z ahead, the street at the height of the floor.
import { kit } from '../../life/er-build.js';

const { hypot, abs, max, min, PI, sin, cos, floor } = Math;
export const EYE_Z = -1.6;
const GLASS = '#3f5566', ROAD = '#54585b', WALK = '#a9a79e', LINE = '#e9e8df', YELLOW = '#d9a92f', DARK = '#23272a', STEEL = '#8f989c', TREE = ['#4d7242', '#587f49', '#446839'];

/** A thing to come out from behind: x, z middle, w across, d deep, h high; side: which way out, seen from the eye (-1 left, 1 right) */
const cover = (kind, x, z, w, d, h, side, more = {}) => {
  const l = hypot(x, z - EYE_Z), ux = x / l, uz = (z - EYE_Z) / l, back = (abs(ux) * w + abs(uz) * d) / 2 + .45, wide = ((abs(uz) * w + abs(ux) * d) / 2 + .32) * (l + back) / (l - back + .45), bx = x + ux * back, bz = z + uz * back;
  return { kind, x, z, w, d, h, ...more, spot: side ? { hide: [bx, bz], show: [bx - uz * side * wide, bz + ux * side * wide] } : null };
};
const car = (x, z, along, side, hue) => cover('car', x, z, along ? 1.86 : 4.6, along ? 4.6 : 1.86, 1.45, side, { along, hue });
const wall = (x, z, w, d, side, h = 1.05) => cover('wall', x, z, w, d, h, side);
const post = (x, z, side, w = .9, h = 4) => cover('post', x, z, w, w, h, side);
const scene = (id, name, sky, things, walks, build) => ({ id, name, sky, things, walks, build, spots: things.filter(q => q.spot).map(q => q.spot), blocks: things.map(q => [q.x - q.w / 2, q.z - q.d / 2, q.x + q.w / 2, q.z + q.d / 2, q.h]) });

export const SCENES = [
  scene('crossing', '서초역 네거리', ['#8fb4d6', '#dfe7ea'], [
    car(-5.5, -13, true, 1, '#b9bec2'), car(6, -16, true, -1, '#2f3a49'), car(-2, -27, false, -1, '#e7e7e2'), car(12, -25, false, 1, '#8a2f2b'), wall(1.8, -20, 2.4, .5, 1), wall(-13, -21, .5, 2.4, -1), post(-14.5, -10, 1), post(14.5, -9.5, -1),
    car(-12, -1.5, false, -1, '#d9b93a'), car(12.5, 1.5, false, -1, '#dadcd9'), wall(-10, 2.2, .5, 2.2, 1), wall(10.5, -5, .5, 2.2, 1),
  ], [[-15, -17, 13, -18], [15, -30, -12, -31], [-15.5, -14, -16, 4], [15.5, 4, 16, -14]], (b, B) => {
    b.box(ROAD, 0, -.06, -25, 150, .1, 150); // the ground of the crossing and four corners of pavement
    for (const [x, z] of [[-46, -68], [46, -68], [-46, 28], [46, 28]]) b.box(WALK, x, .02, z, 60, .2, 64);
    for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { b.box(LINE, -10 + i * 2.5, .0, s < 0 ? -34 : -6, 1.2, .012, 3); b.box(LINE, s * 14, .0, -30 + i * 2.5, 3, .012, 1.2); } for (let i = 0; i < 8; i++) { b.box(LINE, s * 5.5, .0, -42 - i * 7, .15, .012, 3); b.box(LINE, s * 5.5, .0, 2 + i * 7, .15, .012, 3); } }
    for (const x of [-.18, .18]) { b.box(YELLOW, x, .0, -66, .14, .012, 58); b.box(YELLOW, x, .0, 22, .14, .012, 50); }
    B.house(-34, -52, 30, 26, 38, '#b8b2a5', 11); B.house(34, -54, 28, 28, 52, '#8fa0aa', 15, true); B.house(-34, 16, 30, 26, 30, '#a99c8a', 9); B.house(35, 18, 30, 30, 44, '#c2c1ba', 12); B.house(-20, -96, 26, 20, 46, '#9aa3a6', 13); B.house(22, -100, 30, 20, 60, '#a8aeb0', 17, true);
    // the way down to the underground, and the old juniper in its round bed that the crossing is known for
    b.box(DARK, 20, 1.1, -14, 5.4, .1, 2.6); for (const z of [-15.3, -12.7]) b.box('#c9d4d6', 20, .65, z, 5.4, 1.1, .08); for (const [x, z] of [[17.6, -15.2], [17.6, -12.8], [22.4, -15.2], [22.4, -12.8]]) b.tube(STEEL, [x, 0, z], [x, 2.9, z], .06, 6); b.box('#4c5a63', 20, 2.95, -14, 5.8, .14, 3.1);
    b.tube(WALK, [0, 0, -46], [0, .5, -46], 3.4, 18); b.tube('#6a5442', [0, .4, -46], [.3, 4, -46], .55, 9, .35); B.crown(.3, 7.2, -46, 3.4, 5.4, '#3f5f3d');
    B.board(20, 3.35, -12.4, 3, .62, 0, '서초역', '#2d6e3f'); B.board(-13, 5.9, -30, 4.2, 1.1, 0, '서초대로', '#1f5f9e'); b.tube(STEEL, [-15.4, 0, -30.1], [-15.4, 6.6, -30.1], .1, 7); b.tube(STEEL, [-15.4, 6, -30.1], [-10.8, 6, -30.1], .06, 6);
    for (const [x, z] of [[-16.5, -36], [16.5, -36], [-16.5, -4], [16.5, -4]]) B.light(x, z, x < 0 ? 1 : -1); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { B.tree(s * 17.5, -44 - i * 9, i); B.tree(s * 17.5, 6 + i * 9, i + 2); }
  }),
  scene('bridge', '한남대교', ['#86aacd', '#e6e9e4'], [
    car(-4.6, -12, true, 1, '#e4e4de'), car(4.8, -14, true, -1, '#39434d'), car(-9, -15, true, -1, '#a9b0b5'), car(1.2, -24, true, 1, '#7c2f2d'), car(9.2, -16.5, true, 1, '#dcdcd7'), wall(-1.4, -18, 2.4, .5, -1), wall(5, -29, 2.4, .5, 1), wall(-5.4, -30, 2.4, .5, -1),
    car(-9.2, -4, true, -1, '#2e4a6b'), car(9.4, -5.5, true, 1, '#c9b13c'), wall(-9.6, 2.4, .5, 2.4, 1), wall(9.6, 2.4, .5, 2.4, -1),
  ], [[-11.4, -26, -11.4, 4], [11.4, 4, 11.4, -26], [-10, -33, 10, -34], [10, -9.5, -10, -10]], (b, B) => {
    b.box('#5d7f8d', 0, -14, -20, 420, .2, 420); b.box(ROAD, 0, -.4, -60, 21.6, .8, 240);
    for (const s of [-1, 1]) {
      b.box(WALK, s * 11.8, -.3, -60, 2.4, .9, 240); b.box('#aeb7b9', s * 12.9, 1.2, -60, .12, .1, 240); b.box('#aeb7b9', s * 12.9, .72, -60, .06, .06, 240); for (let i = 0; i < 44; i++) b.box('#9aa4a7', s * 12.9, .68, 14 - i * 2.4, .1, 1.1, .1);
      for (let i = 0; i < 14; i++) { b.box(LINE, s * 3.5, .012, 12 - i * 8, .15, .012, 3.4); b.box(LINE, s * 7.1, .012, 12 - i * 8, .15, .012, 3.4); } for (let i = 0; i < 5; i++) B.lamp(s * 12.5, 4 - i * 22, -s);
    }
    b.box('#b7b9b3', 0, .4, -110, .5, .8, 150); for (const x of [-.4, .4]) b.box(YELLOW, x, .012, -60, .14, .012, 240);
    // the far bank: a road along the water and rows of flats, and hills behind
    b.box('#7d8c6c', 0, -12.4, -176, 420, 4, 40); for (const s of [-1, 1]) b.box('#7d8c6c', s * 190, -12.4, -40, 60, 4, 300);
    for (let i = 0; i < 13; i++) { const x = -150 + i * 25; if (abs(x) > 14) B.house(x, -182 - (i % 3) * 8, 17, 11, 34 + (i * 7 % 5) * 6, ['#cfcdc4', '#bfc4c4', '#d6cfc0'][i % 3], 9, false, -10); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B.house(s * (178 + (i % 2) * 9), -120 + i * 30, 11, 18, 32 + (i * 5 % 4) * 7, ['#c9c6bc', '#b6bdc0'][i % 2], 9, false, -10);
    for (const [x, h, w] of [[-90, 34, 90], [10, 46, 120], [110, 30, 80]]) B.crown(x, -10, -250, w, h, '#6d8573');
    B.board(-7, 6.4, -40, 5.2, 1.5, 0, '한남대교', '#1f5f9e'); b.tube(STEEL, [-12.4, 0, -40.1], [-12.4, 7.3, -40.1], .14, 8); b.tube(STEEL, [-12.4, 6.6, -40.1], [-4.4, 6.6, -40.1], .09, 6);
  }),
  scene('plaza', '코엑스 앞 광장', ['#94b6d3', '#e9ebe6'], [
    wall(-4.5, -12, 2.6, .9, 1), wall(4, -14, 2.6, .9, -1), post(-9, -18, 1, 1.1, 9), post(0, -22, -1, 1.1, 9), post(9, -18, -1, 1.1, 9), wall(-2.5, -28, 2.6, .9, 1), wall(6, -27, 2.6, .9, 1), wall(-12.5, -26, 2.6, .9, 1),
    wall(-10, -5, .9, 2.6, 1), wall(10.5, -6, .9, 2.6, -1), wall(-11, 2.6, .9, 2.6, 1), wall(11, 2.4, .9, 2.6, -1),
  ], [[-14, -16, 14, -15.6], [13, -24.6, -14, -24.6], [-8, -31, 8, -31], [-14, -11, -14.5, 5], [14, 5, 14.5, -12]], (b, B) => {
    b.box('#b9b4a8', 0, -.06, -20, 160, .1, 160); for (let i = 0; i < 27; i++) { b.box('#a39e92', -39 + i * 3, -.005, -20, .06, .012, 120); b.box('#a39e92', 0, -.005, 12 - i * 3, 90, .012, .06); }
    // a long glass front under a wide roof on round posts
    b.box('#d9dcda', 0, 9.3, -30, 70, .7, 30); b.box('#8a9498', 0, 8.85, -15.2, 70, .25, .3); b.box('#5d7584', 0, 4.6, -36, 70, 9, .3); for (let i = 0; i < 36; i++) b.box('#c4cbcc', -35 + i * 2, 4.6, -35.8, .09, 9, .14); for (const y of [2.6, 5, 7.2]) b.box('#c4cbcc', 0, y, -35.8, 70, .08, .12);
    for (const x of [-27, -18, 18, 27]) b.tube('#d5d7d4', [x, 0, -18], [x, 9, -18], .55, 14); b.box('#2c3a43', 0, 1.4, -35.7, 7, 2.8, .2);
    B.house(-52, -62, 34, 34, 74, '#8096a4', 20, true); B.house(48, -66, 38, 34, 92, '#90a3ad', 24, true); B.house(-46, 6, 24, 40, 40, '#aeb3b2', 12); B.house(48, 8, 26, 44, 54, '#a4adb0', 14, true);
    B.board(-4.7, 7.9, -35.5, 6.4, 1.3, 0, '전시장 입구', '#1c3550'); B.board(-20, 3, -14.6, 1.7, 2.6, .5, '안내', '#2e4f8a'); for (const [x, z] of [[-22, -6], [22, -8], [-24, 6], [24, 4], [-30, -8], [30, -8]]) { b.box('#8d887c', x, .25, z, 2.2, .5, 2.2); B.tree(x, z, x & 3); }
  }),
];

const SUN = [.45, .75, .48];
/** The street as one mesh with its light painted in, a sky and the name boards */
export function buildScene(THREE, q, doc) {
  const b = kit(THREE), boards = [], group = new THREE.Group(), own = [];
  const B = {
    house(x, z, w, d, h, hue, floors, glass = false, y = 0) { // walls with a band of windows for each floor
      const f = h / floors; b.box(glass ? GLASS : hue, x, y + h / 2, z, w, h, d); b.box(glass ? hue : '#8b8c88', x, y + h + .3, z, w + .4, .6, d + .4);
      for (let i = 0; i < floors; i++) { const v = y + (i + .55) * f; if (glass) b.box(hue, x, y + (i + .02) * f, z, w + .25, f * .22, d + .25); else b.box(i ? GLASS : '#37454e', x, v, z, w + .12 - (i ? 1.2 : .6), f * .5, d + .12); if (!glass && i) b.box(GLASS, x, v, z, w + .1, f * .5, d - 1.2); }
      const n = max(3, floor(w / 3.2)); for (let i = 1; i < n; i++) b.box(hue, x - w / 2 + i * w / n, y + h / 2, z, glass ? .16 : .7, h, d + .22); const m = max(3, floor(d / 3.2)); for (let i = 1; i < m; i++) b.box(hue, x, y + h / 2, z - d / 2 + i * d / m, w + .22, h, glass ? .16 : .7);
    },
    crown(x, y, z, r, h, hue) { const g = new THREE.SphereGeometry(1, 9, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .13 * sin(p.getX(i) * 7 + x) * cos(p.getZ(i) * 6 + p.getY(i) * 5); p.setXYZ(i, p.getX(i) * r * k, p.getY(i) * h / 2 * k, p.getZ(i) * r * k); } g.computeVertexNormals(); b.add(g, hue, x, y, z); },
    tree(x, z, n) { b.tube('#6b5a48', [x, 0, z], [x, 2.8, z], .13, 6); B.crown(x, 4.4, z, 1.7, 3.6, TREE[abs(n) % 3]); B.crown(x + .7, 3.7, z + .4, 1.1, 2, TREE[(abs(n) + 1) % 3]); },
    light(x, z, s) { b.tube('#dadbd4', [x, 0, z], [x, 6.2, z], .11, 8); b.tube('#dadbd4', [x, 5.8, z], [x + s * 5, 6.1, z], .06, 6); b.box(DARK, x + s * 4.4, 6, z + .1, 1.35, .42, .2); ['#e0432f', '#e6b23a', '#41c37a'].forEach((c, i) => b.box(i ? '#4a4f4a' : c, x + s * 4.4 + (i - 1) * .4, 6, z + .21, .28, .28, .03)); },
    lamp(x, z, s) { b.tube(STEEL, [x, 0, z], [x, 9, z], .1, 7, .06); b.tube(STEEL, [x, 9, z], [x + s * 2.4, 9.3, z], .05, 6); b.box('#e9ebe4', x + s * 2.6, 9.3, z, .8, .12, .3); },
    board(x, y, z, w, h, ry, words, hue) { boards.push({ x, y, z, w, h, ry, words, hue }); },
  };
  const make = {
    car({ x, z, along, hue }) { // a plain saloon: body, cabin with glass, wheels, lamps
      const P = (c, u, y, v, w, h, d, r) => b.soft(c, x + (along ? v : u), y, z + (along ? u : v), along ? d : w, h, along ? w : d, r), Q = (c, u, y, v, w, h, d) => b.box(c, x + (along ? v : u), y, z + (along ? u : v), along ? d : w, h, along ? w : d);
      Q('#2f3234', 0, .012, 0, 4.9, .012, 2.1); P(hue, 0, .62, 0, 4.6, .62, 1.84, .16); P(GLASS, .1, 1.12, 0, 2.5, .56, 1.62, .18); P(hue, .1, 1.41, 0, 1.75, .09, 1.5, .04); for (const s of [-1, 1]) { Q(hue, .15, 1.12, s * .8, .09, .5, .06); Q('#f3efe0', 2.29, .7, s * .66, .05, .16, .36); Q('#b1332a', -2.29, .72, s * .66, .05, .16, .36); Q('#e9e9e4', s * 2.31, .47, 0, .03, .11, .5); }
      for (const u of [-1.42, 1.42]) for (const s of [-1, 1]) { const c = [x + (along ? s * .8 : u), .33, z + (along ? u : s * .8)], o = along ? [.12 * s, 0, 0] : [0, 0, .12 * s]; b.tube('#1b1c1e', c, c.map((t, i) => t + o[i]), .33, 14); b.tube('#a9afb2', c.map((t, i) => t + o[i]), c.map((t, i) => t + o[i] * 1.08), .19, 10); }
    },
    wall({ x, z, w, d, h }) { b.soft('#c3c1b8', x, h / 2, z, w, h, d, .05); b.box('#a7a59c', x, .1, z, w + .16, .2, d + .16); const n = max(2, floor(max(w, d) / .5)); for (let i = 0; i < n; i += 2) b.box(YELLOW, w > d ? x - w / 2 + (i + .5) * w / n : x, h - .16, w > d ? z : z - d / 2 + (i + .5) * d / n, w > d ? w / n : w + .01, .14, w > d ? d + .01 : d / n); },
    post({ x, z, w, h }) { b.tube('#cfd0ca', [x, 0, z], [x, h, z], w / 2, 16); b.tube('#7f8583', [x, 0, z], [x, .3, z], w / 2 + .05, 16); if (h < 5) { b.box('#4c5a63', x, h + .1, z, w * 2, .2, w * 2); } },
  };
  q.build(b, B); for (const t of q.things) make[t.kind](t);
  const g = b.done(), P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, sky = new THREE.Color(q.sky[1]), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const l = .58 + .46 * max(0, N.getX(i) * SUN[0] + N.getY(i) * SUN[1] + N.getZ(i) * SUN[2]) + .06 * N.getY(i), far = min(.72, hypot(P.getX(i), P.getZ(i)) / 330); c.setRGB(C.getX(i) * l, C.getY(i) * l, C.getZ(i) * l).lerp(sky, far); C.setXYZ(i, c.r, c.g, c.b); }
  const put = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = 'reserve-screen-' + name; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; own.push(geo, mat); group.add(m); return m; }, basic = o => new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, ...o });
  put(g, basic({ vertexColors: true }), 'street');
  { const s = new THREE.SphereGeometry(300, 20, 12), p = s.attributes.position, k = new Float32Array(p.count * 3), top = new THREE.Color(q.sky[0]); for (let i = 0; i < p.count; i++) { c.copy(sky).lerp(top, max(0, min(1, p.getY(i) / 170))); k.set([c.r, c.g, c.b], i * 3); } s.setAttribute('color', new THREE.BufferAttribute(k, 3)); put(s, basic({ vertexColors: true, side: THREE.DoubleSide }), 'sky'); }
  if (boards.length) { // one picture with a strip for each board
    const cv = doc.createElement('canvas'); cv.width = 512; cv.height = 128 * boards.length; const x = cv.getContext('2d'), t = new THREE.CanvasTexture(cv), V = [], U = []; t.colorSpace = THREE.SRGBColorSpace; own.push(t); x.textAlign = 'center'; x.textBaseline = 'middle';
    boards.forEach((a, i) => { const y = i * 128, k = min(1, a.w / a.h / 4), n = boards.length; x.fillStyle = a.hue; x.fillRect(0, y, 512, 128); x.fillStyle = '#fff'; x.save(); x.translate(256, y + 66); x.scale(k < .5 ? 3 : 1, k < .5 ? .5 : 1); x.font = '700 74px "Pretendard Variable",Pretendard,sans-serif'; x.fillText(a.words, 0, 0, k < .5 ? 150 : 480); x.restore();
      const s = sin(a.ry), e = cos(a.ry); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { V.push(a.x + e * u * a.w / 2, a.y + v * a.h / 2, a.z - s * u * a.w / 2); U.push((u + 1) / 2, 1 - (i + (v < 0 ? .99 : .01)) / n); } });
    const p = new THREE.BufferGeometry(); p.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); p.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); put(p, basic({ map: t }), 'boards');
  }
  group.position.y = -.03; // the paint on the road stays under the floor of the room
  return { group, dispose() { group.removeFromParent(); for (const o of own) o.dispose(); } };
}
