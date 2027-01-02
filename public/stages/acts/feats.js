// The feats of the strolling players: hoops spun on a stick (beona), tumbling (salpan), the tightrope (eoreum) and children on shoulders (mudong).
//   Rope: hemp of 3 cm, 3 m high, 5 to 6 m long (Encyclopedia of Korean Culture E0053663). Two and three people on top of each other: E0018987.
//   Which feat follows which, their timing and how far the rope gives are estimates.
import { HIP, at, bounce, shoulders, walk } from '../figure.js';
import { hump, play, ring, smooth, sway } from './players.js';

const { PI, sin, cos, abs, min } = Math, TAU = 2 * PI, CREW = ['soe', 'jing', 'jang1', 'buk'];
export const ROPE = { half: 2.9, high: 3, z: -5.9, foot: 5.2 };

// ---- hoops
const TOSS = 5.2;
export const beona = {
  seconds: 34, text: '버나: 가죽 접시를 막대 끝에서 돌리고 높이 던져 다시 받습니다', needs: [...CREW, 'hand1', 'hand2'], parts: [[0, 'gutgeori'], [15, 'samchae']],
  pose(C, t, k) {
    const e = smooth(t / 2.5), far = 1.1 + 1.1 * smooth((t - 14) / 2);
    ['hand1', 'hand2'].forEach((id, i) => {
      const q = i ? 1 : -1, p = at(C.cast[id], q * far, -3 + 4.4 * e, q * -.6 * smooth((t - 14) / 2)), a = p.arms[1];
      if (e < 1) walk(p, k, .6); else bounce(p, k, .22);
      sway(p, k, .3);
      // the stick stands upright in the right hand; the hoop is on its tip or in the air
      a[0] = -1.35 - .2 * sin(k * PI); a[1] = -.12; a[2] = -.75;
      p.head[0] = -.5;
      const u = t - 16 - i * TOSS / 2, f = u > 0 && t < 31 ? (u % TOSS) / 1.35 : 2, up = f < 1 ? 2.6 * 4 * f * (1 - f) : 0;
      if (f < 1) p.head[0] = -.75;
      C.hoop(i, id, up, .12 * sin(t * 2.1 + i), t);
    });
  },
};

// ---- tumbling. Each feat: [seconds, metres to the right, pose at share u]
const FEATS = [
  // forward over the hands
  [1.15, 1.9, (p, u) => { p.pitch = TAU * u; p.y = .05 + .2 * sin(u * PI) - .1 * hump(u * 4); arms(p, -2.9); legs(p, .5 * sin(u * PI), .3); }],
  // sideways like a wheel
  [1.2, 2.1, (p, u) => { p.yaw = 0; p.roll = -TAU * u; p.y = .06 + .1 * sin(u * PI); p.arms[0][1] = 2.5; p.arms[1][1] = -2.5; p.legs[0][1] = .75 * sin(u * PI) + .1; p.legs[1][1] = -.75 * sin(u * PI) - .1; }],
  // backwards through the air, knees drawn up
  [.95, -.7, (p, u) => { p.pitch = -TAU * u; p.y = 2.9 * u * (1 - u); arms(p, -1 - .8 * cos(u * TAU)); legs(p, -1.7 * sin(u * PI), 2 * sin(u * PI)); }],
];
const arms = (p, a) => { for (const m of p.arms) { m[0] = a; m[2] = -.1; } }, legs = (p, a, knee) => { for (const l of p.legs) { l[0] = a; l[2] = knee; } };
const ORDER = [0, 0, 2, 1, 1, 2, 0, 2, 2, 1, 0, 2], PAUSE = 1.1;
/** where each feat of the order begins, and from where */
export const SALPAN = (() => { let t = 3, x = -3.6, way = 1; return ORDER.map(n => { const [s, d] = FEATS[n]; if (abs(x + d * way) > 3.9) way = -way; const f = { t, s, x, way, d: d * way, n }; t += s + PAUSE; x += d * way; return f; }); })();
export const salpan = {
  seconds: Math.ceil(SALPAN.at(-1).t + 4), text: '살판: 앞곤두, 옆곤두, 뒤곤두. 잘하면 살 판이요 못하면 죽을 판입니다', needs: [...CREW, 'tumbler'], parts: [[0, 'samchae']],
  pose(C, t, k) {
    const p = C.cast.tumbler, f = SALPAN.findLast(q => t >= q.t) || { ...SALPAN[0], s: 0, d: 0 }, u = f.s ? (t - f.t) / f.s : 2, x = f.x + f.d * min(1, u);
    at(p, x, 1.2, f.way * PI / 2);
    if (u < 1) { p.plant = false; FEATS[f.n][2](p, u); if (f.n === 1 && f.way < 0) p.roll = -p.roll; return; }
    // between two feats: hands out to the audience, then ready
    const show = f.s ? hump(min(1, (t - f.t - f.s) / PAUSE)) : 1 - smooth(t - 2);
    p.yaw = f.way * PI / 2 * (1 - show);
    bounce(p, k, .2 + .5 * (1 - show));
    p.arms[0][1] = .3 + 1.5 * show; p.arms[1][1] = -.3 - 1.5 * show;
  },
};

// ---- the tightrope
/** Steps of the walker: [from second, what] */
const LINE = [[0, 'climb'], [4, 'over'], [14, 'back'], [22, 'kneel'], [27, 'spring'], [36, 'kick'], [42, 'run'], [47, 'bow']];
export const eoreum = {
  seconds: 50, text: '어름: 높이 3미터 외줄 위를 부채 하나로 걷고, 앉았다 튀어 오릅니다', needs: [...CREW, 'walker'], parts: [[0, 'gutgeori'], [27, 'samchae'], [42, 'hwimori']],
  pose(C, t, k) {
    const p = C.cast.walker, i = LINE.findLastIndex(q => t >= q[0]), [from, what] = LINE[i], s = t - from, w = ROPE.half - .25;
    let x = 0, yaw = 0, jump = 0, sat = 0;
    if (what === 'climb') x = -w;
    if (what === 'over') { x = -w + 2 * w * smooth(s / 9.5); yaw = PI / 2; }
    if (what === 'back') { x = w - w * smooth(s / 7.5); yaw = PI / 2; }          // walks backwards
    if (what === 'kick') yaw = PI / 2 * (1 - smooth(s));
    if (what === 'run') { x = w * smooth(s / 4.5); yaw = PI / 2; }
    if (what === 'bow') x = w;
    if (what === 'spring') { sat = 1; const f = ((s - .5) / 1.5) % 1; jump = f < .62 && s > .5 && s < 8 ? 2.5 * (f / .62) * (1 - f / .62) : 0; }
    if (what === 'kick') jump = 1.5 * hump((s / 1.2 % 1 - .3) / .7) * .45;
    const near = 1 - (x / ROPE.half) ** 2, press = jump > .02 ? 0 : 1, sag = near * (.05 + press * (what === 'spring' ? .3 : what === 'kick' ? .16 : .1 + .03 * abs(sin(k * PI))));
    C.rope.x = x; C.rope.sag = sag;
    at(p, x, ROPE.z, yaw, ROPE.high - sag + jump);
    p.arms[0][0] = -.2; p.arms[0][1] = 1.25 + .3 * sin(t * 2.3); p.arms[1][0] = -.4; p.arms[1][1] = -1.15 + .3 * sin(t * 2.3); p.arms[1][2] = -.3;
    p.roll = .07 * sin(t * 2.3); p.head[0] = .12;
    if (what === 'climb') {
      const c = smooth(s / 3); p.x = -ROPE.foot + (ROPE.foot - w) * c; p.y = (ROPE.high - sag) * c; p.yaw = PI / 2; p.pitch = .35 * (1 - c); walk(p, s * 3, .7);
    } else if (what === 'over' || what === 'back') { walk(p, k * 1.5, .42); for (const l of p.legs) l[1] = 0; }
    else if (what === 'run') { walk(p, k * 1.5, .6); for (const l of p.legs) l[1] = 0; }
    else if (what === 'kneel') { const e = smooth(s) * (1 - smooth(s - 4)); p.legs[0][0] = -1.5 * e; p.legs[0][2] = 1.75 * e; p.legs[1][0] = .35 * e; p.legs[1][2] = 1.5 * e; }
    else if (sat) {
      // astride: the rope throws the walker up, the legs close in the air
      const e = smooth(s / .5) * (1 - smooth((s - 8.5) / .5)), air = min(1, jump * 2); p.plant = false; p.y -= (HIP - .06) * e;
      for (let i = 0; i < 2; i++) { const l = p.legs[i]; l[0] = (-.5 - .6 * air) * e; l[1] = (i ? -1 : 1) * .45 * (1 - air) * e; l[2] = (.7 + .8 * air) * e; }
    } else if (what === 'kick') { const e = hump(min(1, jump * 1.6)); p.plant = jump < .02; for (const l of p.legs) { l[0] = -1.5 * e; l[2] = .15 + .2 * e; } }
    else { p.pitch = .5 * hump(s / 2.4); p.arms[0][1] = .5; }
  },
};

// ---- children on shoulders
export const mudong = {
  seconds: 34, text: '무동놀이: 아이가 어른 어깨 위에서 춤추고, 셋이 삼층으로 올라섭니다', needs: [...CREW, 'hand1', 'hand2', 'hand3', 'sogo4', 'kid1', 'kid2'], parts: [[0, 'samchae']],
  pose(C, t, k, name, s) {
    const { hand1, hand2, hand3, sogo4, kid1, kid2 } = C.cast, up = smooth((t - 2) / 2) * (1 - smooth((t - 31) / 2)), top = smooth((t - 5) / 2) * (1 - smooth((t - 29) / 2));
    ring(hand1, t * .2, 2.4); ring(hand2, t * .2 + PI, 2.4);
    for (const p of [hand1, hand2]) { walk(p, k, .38); for (let i = 0; i < 2; i++) { const a = p.arms[i], q = i ? -1 : 1; a[0] = -.3 - 2.2 * up; a[1] = q * .45; a[2] = -.6 - 1.2 * up; } }
    ride(kid1, hand1, up, k); ride(hand3, hand2, up, k); ride(kid2, hand3, top, k);
    for (let i = 0; i < 2; i++) { const a = hand3.arms[i], q = i ? -1 : 1; if (top > .05) { a[0] = -2.5 * top; a[1] = q * .45; a[2] = -1.2 * top; } }
    ring(sogo4, t * .2 + PI / 2, 3.4); walk(sogo4, k, .8); play(sogo4, 'sogo4', name, s);
    C.streamers(k, 'round', 'sogo4');
  },
};
/** p stands on the shoulders of q; u: 0 beside him on the ground, 1 up */
function ride(p, q, u, k) {
  const y = q.y + shoulders(q), off = 1 - u;
  at(p, q.x + cos(q.yaw) * .6 * off, q.z - sin(q.yaw) * .6 * off, q.yaw, y * u + .5 * hump(u));
  if (u > 0 && u < 1) for (const l of p.legs) { l[0] = -.6; l[2] = 1.2; } else bounce(p, k, u ? .08 : .25);
  sway(p, k, 1);
  if (u === 1) p.roll *= .5;
}
