// Goals with their nets. The mouth looks along -u from u = end: far the white frame, near the net as threads.
import { NET, STEEL, WHITE } from '../colours.js';

const POST = .06; // half of 12 cm, the most IFAB law 1 allows

/** A thread seen from both sides: one that rises steeply is flat across, any other stands on edge. w: half its width */
export function thread(S, a, b, w, colour) {
  const steep = Math.abs(a[1] - b[1]) > Math.hypot(a[0] - b[0], a[2] - b[2]);
  const side = steep ? [w * .7, 0, w * .7] : [0, w, 0];
  const [p, q, r, s] = [[a, -1], [b, -1], [b, 1], [a, 1]].map(([at, e]) => at.map((v, i) => v + side[i] * e));
  S.quad(p, q, r, s, colour).quad(s, r, q, p, colour);
}

/** size: [width, height, depth]; way: 1 at the end +u, -1 at the other */
export function buildGoal(f, out, { end, way, size: [wide, high, deep] }) {
  const { far, near } = out;
  const turn = way > 0 ? 0 : Math.PI;
  for (const S of [far, near]) f.put(S, end * way, 0, turn);
  const h = wide / 2 + POST;
  for (const e of [-1, 1]) {
    far.bar([POST, -.1, e * h], [POST, high + POST, e * h], POST, POST, 4, WHITE);
    near.bar([POST, high, e * h], [deep * .45, high, e * h], .03, .03, 3, STEEL);
    near.bar([deep * .45, high, e * h], [deep, .05, e * h], .03, .03, 3, STEEL);
    near.bar([POST, .05, e * h], [deep, .05, e * h], .03, .03, 3, STEEL);
  }
  far.bar([POST, high + POST, -h - POST], [POST, high + POST, h + POST], POST, POST, 4, WHITE);
  near.bar([deep, .05, -h], [deep, .05, h], .03, .03, 3, STEEL);
  const [n, m] = [Math.round(wide / .6), 4];
  for (let i = 0; i <= n; i++) {
    const z = -h + 2 * h * i / n;
    thread(near, [deep * .45, high, z], [deep, .05, z], .008, NET);
  }
  for (let j = 1; j <= m; j++) {
    const t = j / (m + 1);
    const [x, y] = [deep * (.45 + .55 * t), high + (.05 - high) * t];
    thread(near, [x, y, -h], [x, y, h], .008, NET);
    for (const e of [-1, 1]) thread(near, [POST, high * t, e * h], [deep * (1 - .55 * t), high * t, e * h], .008, NET);
  }
  const block = (x, z, r, top) => f.solid(out, way * (end + x), z, r, top);
  for (const e of [-1, 1]) block(POST, e * h, .12, high);
  for (let z = -h + .3; z < h; z += .6) block(deep - .2, z, .3, .9);
}
