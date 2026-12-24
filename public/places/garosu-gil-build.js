// Shapes of Garosu-gil: shop fronts laid over the real walls (relief .38 m), the yard with its market, terrace, flowers and tree bench, lamps in the street trees.
import { shapes } from './shapes.js';
import { C, T as TC } from './garosu-gil-art.js';
const { sin, cos, PI, max, min, round, floor, hypot, atan2 } = Math;
export const D = .38;
const STEEL = '#1d1e20', STEEL2 = '#2f3134', BRASS = '#8d7548', WHITE = '#d9d6ce', STONE = '#8b8781', OAK = '#8a6c4c', LINEN = '#cfc5b0', PLASTER = '#b9b5ab';

// Walls: middle of the wall x, z, width, yaw out of the wall (from the building outlines of the game, OpenStreetMap and Overture), style, height, sign, rooms
//   star: index of the window that can be lit. Which house looks like what is an estimate; about one front in five is empty, as in 2024 and 2025.
export const FRONTS = [
  { x: 3957.45, z: 5082.2, w: 13.7, yaw: 1.7057, k: 'brick', h: 7.7, sign: 4, room: [0, 1], star: 0, near: 1 },
  { x: 3950.2, z: 5076.1, w: 12.2, yaw: -3.0002, k: 'brick', h: 7.7, sign: 8, room: [3, 3], near: 1, yard: 1 },
  { x: 3951.2, z: 5045.25, w: 10.9, yaw: 1.705, k: 'steel', h: 8, sign: 0, room: [0, 0], star: 1, near: 1 },
  { x: 3949.7, z: 5021.9, w: 13, yaw: 1.691, k: 'white', h: 7.6, sign: 2, room: [1, 0], star: 2, near: 1 },
  { x: 3970.4, z: 5060.45, w: 11.6, yaw: -1.487, k: 'white', h: 7.8, sign: 5, room: [4, 2], near: 1 },
  { x: 3969.15, z: 5046.5, w: 11.6, yaw: -1.4611, k: 'brick', h: 6.7, sign: 3, room: [3, 4], near: 1 },
  { x: 3971.55, z: 5071.8, w: 8.5, yaw: -1.4689, k: 'concrete', h: 7.4, sign: 10, room: [1, 2], near: 1 },
  { x: 3973.2, z: 5082.85, w: 7.3, yaw: -1.4382, k: 'steel', h: 7.6, sign: 7, room: [0, 1], near: 1 },
  { x: 3976, z: 5101.9, w: 13.6, yaw: -1.4556, k: 'vacant', h: 4.3, sign: -1, room: [5, 5] },
  { x: 3959.8, z: 5104.5, w: 13.8, yaw: 1.6987, k: 'concrete', h: 7.5, sign: 9, room: [2, 4] },
  { x: 3961.7, z: 5121.2, w: 14.9, yaw: 1.7016, k: 'white', h: 7.6, sign: 6, room: [4, 1] },
  { x: 3978.1, z: 5128.1, w: 15.5, yaw: -1.4573, k: 'white', h: 6.6, sign: 1, room: [3, 0] },
  { x: 3963.95, z: 5004.1, w: 13, yaw: -1.4427, k: 'steel', h: 7.7, sign: 4, room: [0, 2] },
  { x: 3960.9, z: 4982.55, w: 11.7, yaw: -1.4703, k: 'white', h: 6.6, sign: 7, room: [1, 0] },
  { x: 3942.45, z: 4967.45, w: 15.4, yaw: 1.7038, k: 'vacant', h: 4.3, sign: -1, room: [5, 5] },
  { x: 3954.75, z: 4937.25, w: 11.7, yaw: -1.462, k: 'brick', h: 6.8, sign: 9, room: [2, 4] },
  { x: 3986, z: 5174.4, w: 17.5, yaw: -1.4713, k: 'vacant', h: 4.3, sign: -1, room: [5, 5] },
  { x: 3996.55, z: 5268.7, w: 11.8, yaw: -1.4301, k: 'white', h: 7.7, sign: 0, room: [2, 0] },
];
// Trees of the street as the model garosugil-street has them (x, z), ginkgo. Seoul counts about 160 here
export const TREES = [[3942.5,4867.2],[3941.5,4858.3],[3928.8,4850.6],[3940.5,4849.3],[3927.8,4841.7],[3939.6,4840.4],[3933.5,4921.7],[3949.3,4920.3],[3948.4,4911],[3947.3,4902.1],[3946.1,4893.2],[3933,4885.9],[3944.8,4884.2],[3943.5,4875.3],[3990.1,5324.5],[3989,5315.6],[4001.2,5313.9],[3987.8,5306.6],[3986.6,5297.7],[3998.9,5296.1],[3985.5,5288.8],[3997.7,5287.2],[3984.3,5279.9],[3995.4,5269.3],[3994.2,5260.4],[3980.8,5253.1],[3993,5251.5],[3979.4,5244.2],[3991.6,5242.6],[3979.6,5151],[3978.4,5142],[3965.3,5134.7],[3977.3,5133.1],[3976.1,5124.2],[3962.9,5116.8],[3974.9,5115.3],[3973.7,5106.3],[3972.6,5097.4],[3974.8,5209.4],[3973.6,5200.4],[3972.7,5191.5],[3984.9,5189.9],[3971.5,5182.6],[3983.8,5180.9],[3970.4,5173.6],[3982.6,5172],[3989.7,5228.2],[3988.5,5219.2],[3971.2,5087.2],[3970.1,5078.3],[3968.9,5069.4],[3967.7,5060.4],[3966.6,5051.5],[3965.4,5042.6],[3952.3,5035.2],[3964.3,5033.7],[3963.2,5024.7],[3950.1,5017.3],[3962.1,5015.8],[3960.9,5006.9],[3947.8,4999.5],[3959.8,4998],[3959,4990.4],[3945.8,4983.6],[3957.5,4981.6],[3955,4965.4],[3953.2,4951.5],[3952,4942.6],[3950.8,4933.7]];
// The yard: an open plot west of the street between two houses. Its places in world metres, yaw 0 looks toward +z (south)
export const YARD = {
  tree: [3945.6, 5063.6], photo: { x: 3936.2, z: 5066.6, yaw: 1.70, w: 6.6, h: 3.1 }, stand: [3939.0, 5066.2], shooter: [3942.4, 5067.4], wait: [3947.6, 5066.4],
  rings: { x: 3949.4, z: 5054.6, yaw: .1 }, crafts: { x: 3946.0, z: 5054.95, yaw: .1 }, cards: { x: 3942.6, z: 5055.3, yaw: .1 },
  art: { x: 3952.6, z: 5064.4 }, flowers: { x: 3953.0, z: 5056.2, yaw: 1.7 }, bar: { x: 3946.2, z: 5073.9, yaw: -3.0 }, deck: { x: 3951.6, z: 5073.5, yaw: -3.0002, w: 7.4, d: 2.7 },
};
export const local = (o, x, z) => [o.x + cos(o.yaw) * x + sin(o.yaw) * z, o.z - sin(o.yaw) * x + cos(o.yaw) * z];
export function rect(o, x, z, w, d, top) { // solid outline in the frame of o
  const pts = new Float32Array([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].flatMap(([a, b]) => local(o, x + a, z + b))); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < 8; i += 2) { x0 = min(x0, pts[i]); x1 = max(x1, pts[i]); z0 = min(z0, pts[i + 1]); z1 = max(z1, pts[i + 1]); } return { pts, x0, x1, z0, z1, top };
}

// Boxes, bars and tubes without the sides nobody sees. S.see: sides of a box, l r (x), t u (above, under), f k (front, back)
function thrift(THREE, S) {
  const kept = new Map(), once = (k, f) => kept.get(k) || kept.set(k, f()).get(k), unit = see => once(see, () => {
    const g = new THREE.BoxGeometry(1, 1, 1), ix = [], src = g.index; [...'rltufk'].forEach((c, i) => { if (see.includes(c)) for (let j = 0; j < 6; j++) ix.push(src.getX(i * 6 + j)); });
    const used = [...new Set(ix)], o = new THREE.BufferGeometry(); for (const a of ['position', 'normal']) o.setAttribute(a, new THREE.Float32BufferAttribute(used.flatMap(v => [g.attributes[a].getX(v), g.attributes[a].getY(v), g.attributes[a].getZ(v)]), 3)); o.setIndex(ix.map(v => used.indexOf(v))); return o;
  });
  const O = new THREE.Vector3(), Z = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), mt = new THREE.Matrix4(); S.see = 'rltfk';
  S.box = (x, y, z, w, h, d, c, yaw = 0, see = S.see) => S.geo(unit(see), c, mt.compose(O.set(x, y + h / 2, z), Q.setFromAxisAngle(UP, yaw), Z.set(w, h, d)));
  S.bar = (a, b, r, c, seg = 4) => { const g = once('bar' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg, 1, true)), d = new THREE.Vector3(...b).sub(O.set(...a)), L = d.length(); return S.geo(g, c, mt.compose(O.addScaledVector(d, .5), Q.setFromUnitVectors(UP, d.normalize()), Z.set(r, L, r))); };
  S.tube = (x, y, z, r0, r1, h, c, seg = 8) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, true); S.geo(g, c, mt.makeTranslation(x, y + h / 2, z)); g.dispose(); return S.geo(once('top' + seg, () => new THREE.CircleGeometry(1, seg).rotateX(-PI / 2)), c, mt.compose(O.set(x, y + h, z), Q.identity(), Z.set(r1, 1, r1))); };
}

export function build(THREE, K, month) {
  const S = shapes(THREE), G = shapes(THREE), L = shapes(THREE), solids = [], stars = [], winter = month === 12 || month <= 2, fall = month === 10 || month === 11;
  thrift(THREE, S);
  const M = () => new THREE.Matrix4(), hash = n => { const v = sin(n * 127.1) * 43758.5453; return v - floor(v); };
  const go = (x, y, z, yaw) => { S.move(x, y, z, yaw); G.move(x, y, z, yaw); L.move(x, y, z, yaw); };
  const f1 = (s, x, y, z, w, h, uv, col, yaw = 0) => s.face(x, y, z, w, h, yaw, uv, col);
  const slab = (x, y, z, w, d, uv, col) => S.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], col, uv);
  // an oval tube, for clothes and bodies
  const oval = (x, y, z, r0, r1, h, col, sz = .6, seg = 7, yaw = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, true); S.geo(g, col, M().makeRotationY(yaw).scale(new THREE.Vector3(1, 1, sz)).setPosition(x, y + h / 2, z)); g.dispose(); };
  // a wall of tiles at depth z with openings [x0, y0, x1, y1]; the picture goes on over the whole wall
  function wall(z, x0, x1, y0, y1, holes, uv, size, col, deep = true) {
    const cut = (a, b, i, st) => { const s = new Set([a, b]); for (let v = Math.ceil(a / st) * st; v < b; v += st) if (v > a + .02) s.add(v); for (const h of holes) for (const v of [h[i], h[i + 2]]) if (v > a && v < b) s.add(v); return [...s].sort((p, q) => p - q); };
    const X = cut(x0, x1, 0, size), Y = cut(y0, y1, 1, size), fr = (v, up) => { const q = v / size - floor(v / size); return up && q < 1e-4 ? 1 : q; };
    for (let i = 1; i < X.length; i++) for (let j = 1; j < Y.length; j++) {
      const a = X[i - 1], b = X[i], c = Y[j - 1], d = Y[j], mx = (a + b) / 2, my = (c + d) / 2; if (b - a < .005 || d - c < .005 || holes.some(h => mx > h[0] && mx < h[2] && my > h[1] && my < h[3])) continue;
      const u = [uv[0] + fr(a) * (uv[2] - uv[0]), uv[1] + fr(c) * (uv[3] - uv[1]), uv[0] + fr(b, 1) * (uv[2] - uv[0]), uv[1] + fr(d, 1) * (uv[3] - uv[1])];
      S.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], col, u);
    }
    if (deep) for (const [a, c, b, d] of holes) { const q = .05, e = '#9d988f'; S.quad([a, c, z], [a, c, q], [a, d, q], [a, d, z], e).quad([b, c, q], [b, c, z], [b, d, z], [b, d, q], e).quad([a, d, z], [a, d, q], [b, d, q], [b, d, z], '#77736c').quad([a, c, q], [a, c, z], [b, c, z], [b, c, q], '#b5b0a6'); }
  }
  const part = (uv, a, b, c = 0, d = 1) => [uv[0] + (uv[2] - uv[0]) * a, uv[1] + (uv[3] - uv[1]) * c, uv[0] + (uv[2] - uv[0]) * b, uv[1] + (uv[3] - uv[1]) * d];
  const TINT = ['#c4beb2', '#8f8a80', '#6c4a40'], COAT = ['#2f3338', '#a98f6c', '#6f3b31', '#d3ccbd', '#59636c', '#4b5442'];
  function mannequin(x, y, z, n, pose = 0) {
    const skin = '#c9c4ba', c = COAT[n % 6], c2 = COAT[(n * 5 + 2) % 6], bar = (a, b, r, k) => S.bar(a, b, r, k, 4), long = n % 3 !== 1;
    bar([x - .07, y, z], [x - .08, y + .82, z], .05, long ? skin : c2); bar([x + .1, y, z + .03], [x + .08, y + .82, z], .05, long ? skin : c2);
    if (long) oval(x, y + .42, z, .24, .15, .62, c, .55); else oval(x, y + .8, z, .17, .15, .24, c, .6);
    oval(x, y + 1.02, z, .15, .19, .34, c, .56); S.geo(new THREE.SphereGeometry(.195, 7, 3), c, M().makeScale(1, .42, .55).setPosition(x, y + 1.36, z));
    const arm = (s, e, h) => { bar([x + s * .18, y + 1.36, z], e, .043, c); bar(e, h, .036, c);  };
    if (pose) arm(-1, [x - .33, y + 1.14, z + .02], [x - .17, y + .98, z + .07]); else arm(-1, [x - .24, y + 1.1, z], [x - .22, y + .84, z + .06]);
    if (pose === 2) arm(1, [x + .32, y + 1.5, z], [x + .24, y + 1.76, z + .03]); else arm(1, [x + .25, y + 1.1, z], [x + .24, y + .84, z + .05]);
    oval(x, y + 1.4, z, .048, .045, .12, skin, 1, 6); S.ball(x, y + 1.62, z, .088, skin, 6, 1.28); if (n % 2) oval(x, y + 1.39, z, .11, .08, .09, c2, .8, 8);
    slab(x, y + .012, z, .34, .22, null, '#55534f');
  }
  const bag = (x, y, z, c) => { S.box(x, y, z, .26, .2, .11, c).bar([x - .07, y + .2, z], [x - .05, y + .32, z], .008, '#2a2522', 4).bar([x + .07, y + .2, z], [x + .05, y + .32, z], .008, '#2a2522', 4).bar([x - .05, y + .32, z], [x + .05, y + .32, z], .008, '#2a2522', 4); };
  const plant = (x, y, z, h, r, uv = C.bush, n = 3) => { for (let i = 0; i < n; i++) f1(S, x, y, z, r * 2, h, uv, '#d9d9d2', i * PI / n + .3); };

  function front(o, i) {
    const y = []; for (let k = -2; k <= 2; k++) { const [a, b] = local(o, k * o.w * .24, .62); y.push(K.ground(a, b)); } const lo = min(...y), Y = max(...y) + .04, w = o.w, W2 = w / 2, H = o.h, g = 3.3, full = !!o.near, z1 = D;
    o.y = Y; o.lo = lo; go(o.x, Y, o.z, o.yaw); S.see = 'rltf'; solids.push(rect(o, 0, D / 2 - .1, w, D + .2, Y + H));
    const vac = o.k === 'vacant', frame = o.k === 'brick' ? '#4a3a2c' : STEEL, face = o.k === 'brick' ? '#a79c92' : o.k === 'white' ? '#fff' : '#fff';
    const tile = o.k === 'brick' ? [C.brick, 2.1] : o.k === 'concrete' ? [C.stone, full ? 1.9 : 2.5] : o.k === 'white' ? [C.wall, 3.6] : null;
    S.box(0, lo - Y - .3, D / 2, w, Y - lo + .3, D + .06, STONE); // the raised foot of the front
    const n = max(2, round((w - .5) / 3.5)), pier = o.k === 'steel' || vac ? .14 : .46, bw = (w - pier * (n + 1)) / n, door = n > 2 ? 1 : n - 1; o.door = -W2 + pier + (bw + pier) * door + bw / 2;
    const holes = [];
    for (let b = 0; b < n; b++) {
      const x0 = -W2 + pier + (bw + pier) * b, xm = x0 + bw / 2, isDoor = b === door, star = o.star != null && b === (door ? 0 : 1), rm = C.room(o.room[b % o.room.length]); holes.push([x0, .02, x0 + bw, g]);
      if (star) { stars[o.star] = { o, x: xm, w: bw, y: Y }; f1(L, xm, .3, .06, bw, g - .3, [o.star / 3 + .004, 0.008, (o.star + 1) / 3 - .004, .49]); }
      else f1(S, xm, .02, .06, bw, g - .02, part(rm, .04 + .1 * (b % 2), .86 + .1 * (b % 2), .02, .98), vac ? '#b8b8b4' : '#fff');
      const zf = z1 - .05, dw = 1.0;
      if (isDoor) {
        const xd = xm + bw / 2 - dw / 2 - .12; S.box(xd - dw / 2 - .03, 0, zf, .06, 2.5, .07, frame, 0, 'rlf').box(xd + dw / 2 + .03, 0, zf, .06, 2.5, .07, frame, 0, 'rlf').box(xm, 2.5, zf, bw, .07, .07, frame, 0, 'uf'); S.bar([xd - dw / 2 + .1, .75, zf + .07], [xd - dw / 2 + .1, 1.65, zf + .07], .014, vac ? '#6b6a66' : BRASS); o.doorX = xd;
        S.box(xd, lo - Y - .1, D + .2, dw + .5, Y - lo + .1 - .02, .34, '#a5a19a'); // step at the door
      } else S.box(xm, 0, D / 2 + .03, bw, .3, D - .12, vac ? '#77746e' : o.k === 'white' ? '#cbc7bd' : '#5b564f');
      S.box(xm, isDoor ? 0 : .3, zf, bw, .05, .06, frame, 0, 'tf').box(xm, g - .06, zf, bw, .06, .07, frame, 0, 'uf'); if (bw > 2.6 && !isDoor) S.box(xm + (o.k === 'brick' ? 0 : bw * .22), .3, zf, .045, g - .3, .06, frame, 0, 'rlf');
      f1(G, xm, .04, zf - .01, bw, g - .1, TC.glass);
      if (!vac) { S.quad([x0, g - .02, .1], [x0 + bw, g - .02, .1], [x0 + bw, g - .02, .16], [x0, g - .02, .16], '#fff', C.glow); f1(S, xm, g - .1, .07, bw * .96, .045, C.glow, '#fff'); }
      if (vac) { if (b % 3 !== 1) f1(S, xm - bw * .16, .5, zf - .02, bw * .56, 1.9, C.paper, '#d8d2c6'); f1(S, xm + (isDoor ? -bw * .28 : bw * .3), 1.15, zf + .005, .8, 1.1, C.lease(b % 2)); }
      else if (!isDoor && full) {
        if (o.room[b % o.room.length] === 3) { for (let q = -1; q < 2; q += 2) { S.tube(xm + q * .6, .3, .2, .09, .12, .2, '#7b5a45', 8); plant(xm + q * .6, .48, .2, .5, .17, C.bush, 2); } bag(xm, .3, .2, '#c7b08a'); }
        else if (!star && b > door + 1) { f1(S, xm - bw * .2, .5, .2, .9, 1.23, C.look(b % 2)); S.box(xm + bw * .2, .3, .19, .5, .5, .2, '#cfc9bd'); bag(xm + bw * .2, .8, .19, COAT[(i + b) % 6]); }
        else { mannequin(xm - bw * .24, .3, .19, i * 3 + b, 1 + (b + i) % 2); if (star) mannequin(xm + bw * .02, .3, .19, i * 3 + b + 4, (b + i) % 2 ? 0 : 2); else f1(S, xm + bw * .06, .5, .2, .8, 1.09, C.look(b % 2)); S.box(xm + bw * .34, .3, .19, .34, .55, .2, '#cfc9bd'); bag(xm + bw * .34, .85, .19, COAT[(i + b) % 6]); }
      } else if (!isDoor) { S.box(xm - bw * .2, .3, .19, .5, .5, .2, '#cfc9bd'); bag(xm - bw * .2, .8, .19, COAT[(i + b) % 6]); f1(S, xm + bw * .26, .5, .2, .9, 1.23, C.look(b % 2)); }
      if (isDoor && !vac) f1(S, xm - bw * .28, .9, zf + .012, .62, .84, o.room[0] === 3 ? C.menu : C.look(i % 2));
    }
    const top = H; let U = null; // first floor windows
    if (!vac) {
      const y0 = o.k === 'steel' ? g + .75 : g + 1.05, y1 = min(H - .5, y0 + 2.6);
      if (o.k === 'steel') U = [[-W2 + .14, y0, W2 - .14, H - .3]]; else if (o.k === 'white') U = [[-W2 + 1, y0, W2 - 1.6, y1]]; else if (o.k === 'concrete') U = [[-W2 + .9, y0, -W2 + w * .52, y1], [W2 - w * .3, y0 + .5, W2 - .8, y1 - .3]];
      else { const m = max(2, round(w / 3)), q = w / m; U = Array.from({ length: m }, (_, k) => [-W2 + q * k + q * .24, y0 + .1, -W2 + q * k + q * .76, min(y1, y0 + 2)]); }
      U.forEach(([a, c, b, d], k) => { f1(S, (a + b) / 2, c, .06, b - a, d - c, part(C.up((i + (o.k === 'brick' ? 1 : 0)) % 2), k * .2 % .5, min(1, k * .2 % .5 + .5)), '#d8d8d4'); const zf = D - .09, m = o.k === 'brick' ? 2 : max(2, round((b - a) / (o.k === 'steel' ? 1.05 : 1.7))); for (let q = 0; q <= m; q++) S.box(a + .03 + (b - a - .06) * q / m, c, zf, .05, d - c, o.k === 'steel' && full ? .2 : .06, frame, 0, full ? 'rlf' : 'f'); for (const v of [c, d - .05]) S.box((a + b) / 2, v, zf, b - a, .05, .07, frame, 0, 'f'); if (o.k === 'brick') { S.box((a + b) / 2, c - .1, D + .02, b - a + .24, .1, .12, '#b3aa9c'); S.box((a + b) / 2, d, D, b - a + .2, .16, .05, '#8f867a'); S.box((a + b) / 2, c + (d - c) * .62, zf, b - a, .04, .05, frame, 0, 'f'); } f1(G, (a + b) / 2, c, zf - .02, b - a, d - c, TC.glass); });
    }
    if (tile) wall(D, -W2, W2, 0, top, holes.concat(U || []), tile[0], tile[1], face, full);
    else { for (let b = 0; b <= n; b++) S.box(-W2 + pier / 2 + (bw + pier) * b, 0, D / 2, pier, g, D, vac ? '#8f8b84' : STEEL); S.box(0, g, D / 2, w, vac ? H - g : .75, D, vac ? '#a19d95' : STEEL2); if (!vac) { S.box(0, H - .3, D / 2, w, .3, D, STEEL2); for (const s of [-1, 1]) S.box(s * (W2 - .07), g, D / 2, .14, H - g, D, STEEL); } }
    if (tile) for (const s of [-1, 1]) S.quad([s * W2, 0, s > 0 ? D : 0], [s * W2, 0, s > 0 ? 0 : D], [s * W2, top, s > 0 ? 0 : D], [s * W2, top, s > 0 ? D : 0], o.k === 'brick' ? '#7c4a3c' : o.k === 'concrete' ? '#8f8d88' : '#cfccc4');
    S.box(0, top, D / 2, w + .06, o.k === 'brick' ? .16 : .07, D + (o.k === 'brick' ? .14 : .05), o.k === 'brick' ? '#a69c8d' : STEEL2);
    if (o.k === 'brick' && full && !o.yard) for (let x = -W2 + .2; x < W2; x += .56) S.box(x, top - .13, D + .03, .2, .13, .08, '#7a4839', 0, 'lfu');
    if (o.sign >= 0) { const sw = min(3.4, w * .34), sy = g + (o.k === 'steel' ? .1 : .16), sx = o.k === 'white' ? -W2 + sw / 2 + .5 : o.k === 'concrete' ? W2 - sw / 2 - .5 : 0; S.box(sx, sy, D + .04, sw + .06, sw * .19 + .04, .08, STEEL); f1(S, sx, sy + .02, D + .085, sw, sw * .19, C.sign(o.sign));
      if (full) { const zb = D + .3, xb = W2 - .5; S.bar([xb, g - .5, D], [xb, g - .5, D + .62], .014, STEEL); S.box(xb, g - 1.02, D + .34, .05, .44, .5, STEEL); for (const s of [-1, 1]) f1(S, xb + s * .027, g - .87, D + .34, .48, .12, C.sign(o.sign), '#fff', s * PI / 2); } }
    if (o.k === 'white' && full) S.box(o.doorX, 2.62, D + .45, 1.7, .06, .95, STEEL2); // canopy over the door
    if (o.k === 'brick' && full) for (const h of holes) { const a = h[0] + .05, b = h[2] - .05, v = g + .02, q = v - .42, zz = D + (o.yard ? .95 : .62), c = o.yard ? '#5d6b5a' : '#6d4038'; S.quad([a, q, zz], [b, q, zz], [b, v, D], [a, v, D], c).quad([b, q, zz], [a, q, zz], [a, v, D], [b, v, D], c).quad([a, q - .16, zz], [b, q - .16, zz], [b, q, zz], [a, q, zz], c).quad([b, q - .16, zz], [a, q - .16, zz], [a, q, zz], [b, q, zz], c); S.bar([a, q, zz], [a, v - .3, D], .012, STEEL, 4).bar([b, q, zz], [b, v - .3, D], .012, STEEL, 4); }
    if (!vac && full) { // pots beside the door, a standing sign, a wreath in December
      for (const s of [-1, 1]) { const x = o.doorX + s * .86; S.tube(x, lo - Y, D + .3, .13, .17, .34, s > 0 ? '#6d6a65' : '#8b6a55', 9); plant(x, lo - Y + .3, D + .3, .62, .24); }
      if (month === 12) { const g2 = new THREE.TorusGeometry(.17, .045, 4, 9); S.geo(g2, '#39482f', M().makeTranslation(o.doorX, 1.72, D + .02)); g2.dispose(); S.box(o.doorX, 1.5, D + .05, .09, .09, .04, '#7d3229'); }
    }
  }
  FRONTS.forEach((o, i) => front(o, i)); S.see = 'rltfk';

  // ---- the yard
  const Yd = YARD, at = (x, z) => K.ground(x, z), put = o => { const y = at(o.x, o.z); go(o.x, y, o.z, o.yaw || 0); return o.y = y; };
  go(0, 0, 0, 0);
  { // stone paving laid on the ground of the plot, straight along the street
    const o = { x: 3954.3, z: 5063.4, yaw: 1.7017 - PI / 2 }, st = 1.5, P = (a, b) => { const [x, z] = local(o, a, b); return [x, at(x, z) + .028, z]; }, c = K.coll();
    for (let i = -12; i < 0; i++) for (let j = -7; j < 7; j++) { const a = i * st, b = j * st + .6, q = [[a, b + st], [a + st, b + st], [a + st, b], [a, b]].map(p => P(...p)); if (q.some(p => c.hits({ x: p[0], z: p[2] }, .05))) continue; const v = 205 + hash(i * 7 + j) * 26 | 0; S.quad(...q, `rgb(${v},${v - 3},${v - 9})`, C.slab); }
  }
  { // round bench with a ginkgo of its own
    const [x, z] = Yd.tree, y = Yd.treeY = at(x, z); go(x, y, z, 0); S.tube(0, -.1, 0, .82, .82, .48, '#9b978f', 16); S.tube(0, .38, 0, .72, .72, .02, '#3f342a', 14);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; S.box(sin(a) * 1.04, .42, cos(a) * 1.04, .405, .045, .4, i % 2 ? OAK : '#7f6345', a, 'tfk'); if (i % 2) S.box(sin(a) * 1.0, 0, cos(a) * 1.0, .05, .42, .26, STEEL2, a); }
    const br = '#5b4f44', p = [0, 0, 0]; S.bar([0, .2, 0], [.04, 2.6, .02], .11, br, 8).bar([.04, 2.6, .02], [0, 5.2, 0], .07, br, 6);
    for (let i = 0; i < 11; i++) { const a = i * 2.4, h = 2.2 + i * .28, l = 1.9 - i * .11, e = [sin(a) * l, h + l * .75, cos(a) * l]; S.bar([.03, h, .02], e, .032 - i * .0014, br, 4); for (const s of i % 2 ? [-1, 1] : [1]) { const m = [e[0] * .6, h + l * .45, e[2] * .6]; S.bar(m, [m[0] + sin(a + s * .8) * .7, m[1] + .5, m[2] + cos(a + s * .8) * .7], .014, br, 3); } }
    if (!winter) for (let i = 0; i < 46; i++) { const a = i * 2.4, h = 2.7 + 3 * i / 46, r = 1.7 * Math.sqrt(1 - ((h - 3.8) / 2.6) ** 2) * (.5 + .5 * hash(i)); f1(S, sin(a) * r, h - .5, cos(a) * r, 1.1, 1.1, fall ? C.leaves : C.bush, fall ? '#fff' : '#c9e0a8', a); }
    for (let i = 0; i < 3; i++) plant(sin(i * 2.1) * .42, .36, cos(i * 2.1) * .42, .34, .24, C.bush, 2);
    solids.push(rect({ x, z, yaw: 0 }, 0, 0, 1.5, 1.5, y + .5), rect({ x, z, yaw: PI / 4 }, 0, 0, 1.5, 1.5, y + .5));
  }
  { // white garden wall with a niche and neon words: the photo spot
    const o = Yd.photo, y = put(o), w = o.w, h = o.h; S.box(0, -.3, -.14, w, h + .3, .2, PLASTER); wall(.1, -w / 2, w / 2, 0, h, [[-1.05, 0, 1.05, 2.45]], C.wall, 3.6, '#fff');
    f1(S, 0, 0, -.03, 2.1, 2.45, part(C.wall, 0, .5), '#a98d7c'); S.box(0, h, -.03, w + .08, .06, .32, '#a8a399').box(-w / 2, -.3, -.02, .06, h + .3, .26, '#c4c0b7').box(w / 2, -.3, -.02, .06, h + .3, .26, '#c4c0b7'); S.box(0, 0, .06, 2.1, .06, .3, '#8f8b83');
    f1(G, 2.3, 1.75, .13, 1.7, .67, TC.neon); f1(G, 0, 2.35, .0, 2.0, .16, part(TC.wrap, 0, 1, .5, .56));
    for (let i = 0; i < 13; i++) { const t = i / 12, a = PI * t, x = -cos(a) * 1.16, v = 2.0 + sin(a) * .62; f1(S, x, v - .3, .13 + (i % 3) * .03, .62, .62, i % 3 ? C.bush : C.flower(i % 2 ? 0 : 1), '#e6e2da', (i % 3 - 1) * .3); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) f1(S, s * (1.18 + hash(i) * .1), .1 + i * .46, .14 + i % 2 * .04, .5, .62, i % 2 ? C.bush : C.flower(i >> 1), '#e6e2da', s * .25);
    S.tube(-2.3, 0, .7, .2, .2, .46, OAK, 12); S.box(-2.3, .0, .7, .3, .03, .3, STEEL); for (const s of [-1, 1]) { S.box(s * 2.6, 0, .32, 1.0, .42, .34, '#8c887f'); plant(s * 2.6 - .25, .38, .32, .55, .3); plant(s * 2.6 + .25, .38, .32, .6, .3); }
    f1(G, 0, -.6, .12, 5.4, 4.2, TC.pool); solids.push(rect(o, 0, 0, w, .5, y + h), rect(o, 2.6, .32, 1, .4, y + .5), rect(o, -2.6, .32, 1, .4, y + .5));
  }
  const table = (o, w, d, cloth) => { S.box(0, .74, 0, w, .03, d, OAK).box(0, .46, d / 2 + .005, w + .02, .315, .012, cloth).box(0, .775, 0, w + .02, .008, d + .02, cloth); for (const s of [-1, 1]) S.box(s * w / 2 + s * .008, .46, 0, .012, .315, d, cloth); for (const a of [-1, 1]) for (const b of [-1, 1]) S.bar([a * (w / 2 - .06), 0, b * (d / 2 - .06)], [a * (w / 2 - .06), .74, b * (d / 2 - .06)], .016, STEEL2, 4); solids.push(rect(o, 0, 0, w, d, o.y + .8)); };
  const pip = new THREE.SphereGeometry(1, 4, 2), bulb = (x, y, z, r) => S.geo(pip, '#fff', M().makeScale(r * .5, r * .75, r * .5).setPosition(x, y + r * .6, z), C.glow);
  const roof = (w, d, c) => { for (const a of [-1, 1]) for (const b of [-1, 1]) S.bar([a * w / 2, 0, b * d / 2], [a * w / 2, 2.15, b * d / 2], .017, '#4b4640', 5); const e = .12; S.quad([-w / 2 - e, 2.12, d / 2 + .25], [w / 2 + e, 2.12, d / 2 + .25], [w / 2 + e, 2.52, 0], [-w / 2 - e, 2.52, 0], c).quad([w / 2 + e, 2.12, -d / 2 - .1], [-w / 2 - e, 2.12, -d / 2 - .1], [-w / 2 - e, 2.52, 0], [w / 2 + e, 2.52, 0], c).quad([w / 2 + e, 2.11, d / 2 + .25], [-w / 2 - e, 2.11, d / 2 + .25], [-w / 2 - e, 2.51, 0], [w / 2 + e, 2.51, 0], '#a59c8a').box(0, 1.98, d / 2 + .25, w + .24, .15, .008, c); for (let i = 0; i < 7; i++) bulb(-w / 2 + w * i / 6, 1.9 - .05 * sin(PI * (i % 3) / 2), d / 2 + .23, .042); };
  { // rings: trays, velvet rolls, a hand to show them on, a round mirror, the hand written sign
    const o = Yd.rings; put(o); table(o, 1.9, .72, LINEN); roof(2.2, 1.5, '#c9bfa9');
    f1(S, 0, .5, .375, .86, .258, C.rings); for (let t = 0; t < 3; t++) { S.box(-.62 + t * .42, .783, .1, .36, .03 + t % 2 * .05, .26, ['#3a2f36', '#57463a', '#39423c'][t]); for (let i = 0; i < 12; i++) S.box(-.755 + t * .42 + i % 4 * .09, .815 + t % 2 * .05, .02 + (i >> 2) * .075, .02, .016, .012, i % 5 ? '#c3c5c6' : '#b08d4f', 0, 'tf'); }
    S.tube(.62, .783, -.05, .06, .045, .05, '#5b4636', 8).tube(.62, .83, -.05, .032, .04, .13, '#d6cdbf', 7); for (let i = 0; i < 4; i++) S.bar([.594 + i * .018, .95, -.05], [.585 + i * .024, 1.03 + (i % 3 ? .02 : 0), -.05], .0085, '#d6cdbf', 4); const m = new THREE.CylinderGeometry(.13, .13, .012, 14); S.geo(m, '#a9b8bd', M().makeRotationX(PI / 2 - .2).setPosition(.34, .95, -.22)); m.dispose(); S.box(.34, .783, -.24, .16, .03, .1, OAK);
    S.tube(-.8, .783, -.2, .05, .05, .02, BRASS, 8).bar([-.8, .8, -.2], [-.8, 1.12, -.2], .008, BRASS, 4).tube(-.8, 1.1, -.2, .09, .05, .1, '#efe3c6', 9); f1(S, -.8, 1.1, -.105, .1, .08, C.glow, '#fff');
  }
  { const o = Yd.crafts; put(o); table(o, 1.8, .72, '#8b8f80'); roof(2.1, 1.5, '#8d9384'); for (let i = 0; i < 7; i++) { const x = -.75 + i * .21, z = i % 2 ? -.12 : .12, c = ['#cbbfa8', '#6f7f86', '#a4674c'][i % 3]; S.tube(x, .783, z, .04, .055 - i % 2 * .012, .07 + i % 3 * .035, c, 8); } S.box(.66, .783, -.22, .3, .22, .16, OAK); for (let i = 0; i < 3; i++) S.tube(.56 + i * .1, 1.0, -.22, .03, .03, .07 + i * .02, '#e6dcc6', 7); }
  { const o = Yd.cards; put(o); table(o, 1.6, .7, '#b29c86'); f1(S, 0, .8, -.12, 1.3, .74, C.cards); S.box(0, .79, -.16, 1.36, .78, .04, OAK); for (let i = 0; i < 5; i++) S.box(-.6 + i * .3, .783, .18, .2, .02 + i % 2 * .015, .14, ['#c8b48e', '#8a9ba0', '#b57a5e', '#d8d0be', '#7c8a72'][i]); }
  { // flower stand: three steps of zinc buckets
    const o = Yd.flowers; const y = put(o); for (let r = 0; r < 3; r++) { S.box(0, r * .24, -.12 - r * .3, 1.9, .04 + r * .002, .3, OAK); if (r) for (const s of [-1, 1]) S.box(s * .9, 0, -.12 - r * .3, .04, r * .24, .26, '#6c543c'); for (let i = 0; i < 5; i++) { const x = -.76 + i * .38, z = -.12 - r * .3; S.tube(x, r * .24 + .04, z, .085, .11, .22, i % 3 ? '#8e9396' : '#6f7a70', 7); const k = (i * 2 + r) % 3; for (let q = 0; q < 2; q++) f1(S, x, r * .24 + .14, z, .4, .56, C.flower(k), '#efece4', q * PI / 2 + .3 + i); if ((i + r) % 3 === 0) f1(S, x, r * .24 + .1, z + .115, .12, .08, C.price); } } solids.push(rect(o, 0, -.4, 1.9, 1, y + .9)); }
  { // the artist's corner: easel, two stools, a board with finished faces, box of pencils
    const { x, z } = Yd.art, y = Yd.artY = at(x, z); go(x, y, z, 0); const wood = '#7a5d41', stool = (X, Z) => { S.tube(X, .44, Z, .17, .17, .035, OAK, 12); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .8; S.bar([X + sin(a) * .19, 0, Z + cos(a) * .19], [X + sin(a) * .1, .44, Z + cos(a) * .1], .013, STEEL, 4); } };
    // the sitter is north and looks south; the artist south of the easel. The picture faces the artist and the street
    stool(-.1, -1.15); stool(.25, .95); Yd.sit = [x - .1, z - 1.15]; Yd.artist = [x + .25, z + .95];
    go(x, y, z, .35); S.bar([-.3, 0, .1], [-.06, 1.75, -.1], .017, wood, 5).bar([.3, 0, .1], [.06, 1.75, -.1], .017, wood, 5).bar([0, 0, -.62], [0, 1.55, -.09], .017, wood, 5).box(0, .78, .06, .62, .035, .1, wood);
    const tilt = (s, x, y, z, w, h, uv, c) => { const g = new THREE.PlaneGeometry(w, h); s.geo(g, c, M().makeRotationX(-.11).setPosition(x, y + h / 2, z), uv); g.dispose(); }, b = new THREE.BoxGeometry(.6, .78, .02); S.geo(b, '#b7a482', M().makeRotationX(-.11).setPosition(0, 1.2, .015)); b.dispose(); tilt(L, 0, .85, .029, .53, .69, [.005, .51, .385, .995], '#e8e2d6');
    go(x + .1, y, z + 2.1, PI * .5); S.box(-.02, 0, -.05, .06, 1.7, .04, wood).box(.75, 0, -.05, .06, 1.7, .04, wood); S.box(.36, .62, -.03, 1.0, 1.05, .03, '#4a4038'); f1(S, .12, .95, -.01, .44, .57, C.face(0)); f1(S, .61, .95, -.01, .44, .57, C.face(1)); f1(S, .36, .66, -.01, .6, .24, part(C.sign(1), 0, 1)); solids.push(rect({ x: x + .1, z: z + 2.1, yaw: PI * .5 }, .36, -.03, 1, .12, y + 1.7), rect({ x, z, yaw: .35 }, 0, -.15, .6, .4, y + 1.6));
  }
  { // terrace deck of the cafe with round tables, chairs, blankets, and the coffee bar beside it
    const o = Yd.deck, ys = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(...local(o, a * o.w / 2, b * o.d / 2))), y = o.y = max(...ys) + .1, lo = min(...ys); go(o.x, y, o.z, o.yaw); S.box(0, lo - y - .2, 0, o.w, y - lo + .19, o.d, '#5c4a39');
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) slab(-o.w / 2 + o.w * (i + .5) / 5, 0, -o.d / 2 + o.d * (j + .5) / 2, o.w / 5, o.d / 2, C.wood, '#d8cfc2');
    o.chairs = []; const chair = (X, Z, a, rug) => { const l = (u, h, v) => [X + cos(a) * u + sin(a) * v, h, Z - sin(a) * u + cos(a) * v], c = '#2b3a34'; S.tube(X, .45, Z, .19, .2, .022, OAK, 8); for (const [u, v] of [[-.15, -.15], [.15, -.15], [.15, .15], [-.15, .15]]) S.bar(l(u * 1.15, 0, v * 1.15), l(u * .85, .45, v * .85), .01, c, 4); S.bar(l(-.17, .45, -.17), l(-.16, .86, -.24), .011, c, 4).bar(l(.17, .45, -.17), l(.16, .86, -.24), .011, c, 4).bar(l(-.16, .85, -.24), l(.16, .85, -.24), .016, OAK, 5).bar(l(-.16, .68, -.215), l(.16, .68, -.215), .012, OAK, 4); if (rug) { const p = [l(-.17, .875, -.225), l(.17, .875, -.225), l(.17, .52, -.265), l(-.17, .52, -.265)]; S.quad(...p, rug).quad(p[1], p[0], p[3], p[2], rug); } const [wx, wz] = local(o, X, Z); o.chairs.push({ x: wx, z: wz, yaw: o.yaw + a }); };
    [-2.5, 0, 2.5].forEach((X, i) => { const Z = .1; S.tube(X, 0, Z, .2, .17, .025, STEEL, 12).tube(X, 0, Z, .022, .022, .72, STEEL, 6).tube(X, .72, Z, .3, .3, .025, '#c9c4b8', 16); chair(X - .62, Z, PI / 2, i % 2 ? null : '#a88b78'); chair(X + .62, Z, -PI / 2, i % 2 ? '#7f8a86' : null); S.tube(X + .1, .745, Z + .12, .04, .04, .05, '#ece6da', 8); if (i !== 1) { S.tube(X - .1, .745, Z - .08, .035, .03, .08, '#6b7a6d', 7); f1(S, X - .1, .79, Z - .08, .18, .22, C.flower(i ? 2 : 0), '#fff', .4); } solids.push(rect(o, X, Z, .5, .5, y + .75)); });
    for (const s of [-1, 1]) { S.box(s * (o.w / 2 - .2), 0, o.d / 2 - .22, .36, .42, .4, '#6b6963'); plant(s * (o.w / 2 - .2), .38, o.d / 2 - .22, .6, .3); }
    // two posts and a line of bulbs from the house over the tables
    for (const s of [-1, 1]) { S.bar([s * o.w / 2, 0, o.d / 2 - .06], [s * o.w / 2, 2.9, o.d / 2 - .06], .025, STEEL, 6); for (let i = 0; i < 1; i++) { const a = [s * o.w / 2, 2.9, o.d / 2 - .06], b = [-s * o.w / 2, 3.0, -o.d / 2 + .1]; const P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - .5 * sin(PI * t), a[2] + (b[2] - a[2]) * t]; for (let k = 0; k < 9; k++) { S.bar(P(k / 9), P((k + 1) / 9), .006, STEEL, 3); if (k) { const p = P(k / 9); bulb(p[0], p[1] - .12, p[2], .085); } } } }
    const b = Yd.bar; put(b); S.box(0, 0, 0, 1.9, 1.02, .55, '#5e4836').box(0, 1.02, .02, 2.02, .045, .68, '#b8b2a6'); for (let i = 0; i < 12; i++) S.box(-.87 + i * .158, .05, .285, .13, .93, .02, i % 2 ? '#6f5742' : '#66503c', 0, 'f'); S.box(-.5, 1.065, -.04, .62, .36, .4, '#a9acad').box(-.5, 1.425, -.04, .64, .03, .42, '#3a3a3a').box(-.5, 1.12, .17, .5, .06, .1, '#2a2a2b').tube(.14, 1.065, -.08, .07, .06, .34, '#3b3533', 9); for (let i = 0; i < 4; i++) S.tube(.36 + i * .1, 1.065, -.1, .035, .042, .11 + .12 * (i % 3), '#e9e3d8', 8); f1(S, .1, .28, .3, .5, .68, C.menu); solids.push(rect(b, 0, 0, 2, .66, b.y + 1.1));
    f1(S, .72, 1.07, .2, .28, .36, C.menu, '#fff', .2);
  }
  { // clipped shrubs where the yard meets the pavement, with a way in on both sides
    const o = { x: 3953.7, z: 5060.7, yaw: 1.7017 }; const y = put(o); S.box(0, -.1, 0, 2.6, .5, .5, '#87837b'); for (let i = 0; i < 6; i++) plant(-1.05 + i * .42, .36, 0, .56, .33); solids.push(rect(o, 0, 0, 2.6, .5, y + .6));
    S.box(-1.65, 0, .05, .5, .03, .4, STEEL).box(-1.65, 0, .05, .44, 1.35, .05, STEEL2); f1(S, -1.65, .98, .08, .42, .1, C.sign(11)); f1(S, -1.65, .3, .08, .4, .54, C.look(1)); f1(S, -1.65, .98, .02, .42, .1, C.sign(11), '#fff', PI);
  }
  // light on the ground at night, lying flat
  go(0, 0, 0, 0); const pool = (x, z, r) => { const p = (a, b) => [a, at(a, b) + .055, b]; G.quad(p(x - r, z + r), p(x + r, z + r), p(x + r, z - r), p(x - r, z - r), '#fff', TC.pool); };
  for (const [x, z, r] of [[3939.4, 5066.2, 3], [3945.6, 5063.6, 3], [3949.2, 5056, 2.2], [3944.4, 5056.4, 2.2], [3952.4, 5063.6, 2], [3953.6, 5056.6, 1.8], [3946, 5072.4, 1.8]]) pool(x, z, r);
  { const o = Yd.deck; G.move(o.x, o.y + .02, o.z, o.yaw); G.quad([-3.4, 0, 1.3], [3.4, 0, 1.3], [3.4, 0, -1.3], [-3.4, 0, -1.3], '#fff', TC.pool); }
  // ---- the street trees: iron grates, winter lamps round trunk and boughs, gold leaves in late autumn
  for (const [i, [x, z]] of TREES.concat([Yd.tree]).entries()) {
    const own = i === TREES.length, y = own ? Yd.treeY : at(x, z); go(x, y, z, hash(i) * 3);
    if (!own) { S.move(x, y, z, 1.7); slab(0, .035, 0, 1.0, 1.0, C.grate, '#fff'); }
    if (fall && !own) { S.move(x, y, z, hash(i) * 6); slab(0, .045, 0, 2.2, 1.7, C.leaves); }
    if (winter) { for (let k = 0; k < 5; k++) { const a = k / 5 * 2 * PI + .3, r = own ? .15 : .19, b = a + 2 * PI / 5; G.quad([sin(a) * r, .7, cos(a) * r], [sin(b) * r, .7, cos(b) * r], [sin(b) * r * .8, 3.1, cos(b) * r * .8], [sin(a) * r * .8, 3.1, cos(a) * r * .8], '#fff', part(TC.wrap, k / 5, (k + 1) / 5)); } for (let k = 0; k < 2; k++) f1(G, 0, 2.7, 0, own ? 3 : 3.6, own ? 2.6 : 3.6, TC.net, '#fff', k * PI / 2 + .4); }
  }
  return { S, G, L, solids, stars };
}
