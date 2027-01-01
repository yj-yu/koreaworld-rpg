// The royal guard before Gwanghwamun: guards at the posts from 10 to 16, the change at 10 and 14 with drum, file and relief, the round of the
// chief at 11 and 13, a photo beside a guard who does not move, and the big drum that the player beats after the guard. Rules and sources:
// guards-core.js. Dress after photographs of the ceremony (red and blue robes, black felt hats, the chief in red with peacock feathers).
// The painted beasts of the flags, the stand of the drum and the board are drawn by eye (estimates).
// Everything here is one skinned mesh (one draw): each figure has eight stiff parts, a part is a bone. At most three guards near the
// player are real bodies (black trousers stand for the high boots); their hat, belt and weapon stay parts of the same mesh and follow the joints.
import { defer, pause } from './pause.js';
import { visitor } from '../lib/visitor.js';
import * as R from './guards-core.js';
import { room } from '../street/encounter-rules.js';
import { GESTURES } from '../people/gestures.js';
import { shapes } from './rig.js';

const { sin, cos, PI, hypot, min, max, abs, floor, round, atan2 } = Math, smooth = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };
const RED = 0xb8151f, BLUE = 0x1c50b0, SKY = 0x2a7cc0, BLACK = 0x15151a, SKIN = 0xc99474, WHITE = 0xe9e4d8, GOLD = 0xc79a35, WOOD = 0x6e1f17, STEEL = 0xaeb3b8, BROWN = 0x4b2c1c, YELLOW = 0xd9a21f;
const N = 19, PART = 8, BODY = 0, HAT = 1, ARM_L = 2, ARM_R = 3, LEG_L = 4, LEG_R = 5, HELD = 6, BELT = 7, DRUM = N * PART, FIX = DRUM + 1, STICKS = DRUM + 2, BONES = DRUM + 6;
const DRUMMER = 18, HIP = .86, SHOULDER = 1.40, DRUM_Y = 1.18, SKIN_Z = .43, BOARD = [-11.2, 31], SEEN = 250, REAL = 14, AT_DRUM = R.DRUM[1] + SKIN_Z + .74;
// what each of the nineteen is: [robe, trousers, held, chief]. 0..6 first set (chief, posts), 7 chief, 8..11 flags, 12..17 second set, 18 drummer
const KIND = Array.from({ length: N }, (_, i) => {
  if (i === 0 || i === 7) return { robe: RED, legs: BLUE, held: 'baton', chief: true }; if (i === DRUMMER) return { robe: BLUE, legs: WHITE, held: null };
  if (i > 7 && i < 12) return { robe: SKY, legs: WHITE, held: 'flag', flag: i - 8 }; const k = i < 7 ? i - 1 : i - 12, first = i < 7;
  return { robe: (k >> 1 & 1) === (first ? 0 : 1) ? RED : BLUE, legs: WHITE, held: k > 3 ? 'flag' : k > 1 ? 'spear' : 'glaive', flag: k === 4 ? 0 : 1 };
});

// At the gate the guards tuck their hair under the felt hat. Both chiefs
// wear the same stage beard. Keep the two men's own faces and expressions.
export function uniform(k) {
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  return {
    wear: ['baji #18181c', 'sweater ' + hex(k.chief ? YELLOW : WHITE), 'durumagi ' + hex(k.robe)],
    shoes: 'gomusin #16161a',
    grooming: { hair: 'crop', colour: '#171418', beard: k.chief ? 'ceremonial' : null },
  };
}

// ---- the hands of a guard, and of whoever beats the drum
function poleHand(o) { o.hand('R', { off: [.10, -.44, .42], palm: [-1, 0, 0], fingers: [0, .05, 1], pole: [.5, -1, -.5], hand: 'shaft', via: 'grip' }); }
function drumHands(o) {
  const a = o.arg || {}, p = a.point || [0, DRUM_Y, .74], k = smooth(a.k ?? 1);
  for (const [s, q] of [['L', 1], ['R', -1]]) { const w = a[s] || 0; o.hand(s, { point: [p[0] + q * (.11 + .09 * (1 - w)), p[1] + .01 + .24 * (1 - w), p[2] - .36 - .12 * (1 - w)], palm: [-.25, -1, 0], fingers: [-.15, .15, 1], pole: [.9, -.8, -.4], hand: 'shaft', via: 'grip', k }); }
  o.spine(.05 * k);
}
for (const [name, run, ease] of [['guard_pole', poleHand, .2], ['guard_drum', drumHands, .12]]) GESTURES[name] ||= { name, seconds: 0, run, ease, need: null };

// ---- one picture for the flags, the head of the drum, the badge of the chief and the board
const ART = { w: 1024, h: 512, flag: [0, 1, 2, 3].map(i => [i * 256 + 4, 4, 248, 196]), board: [4, 210, 480, 296], skin: [496, 210, 290, 290], badge: [800, 210, 90, 90],
  plume: [800, 312, 62, 192], robe: [876, 312, 140, 192], belt: [904, 212, 112, 16], cord: [904, 238, 14, 62], felt: [928, 238, 88, 62] };
const uv = ([x, y, w, h]) => [x / ART.w, 1 - (y + h) / ART.h, (x + w) / ART.w, 1 - y / ART.h];
function paint(L) {
  const c = document.createElement('canvas'); c.width = ART.w; c.height = ART.h; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round';
  const curve = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i + 1 < pts.length; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(...pts.at(-1)); g.stroke(); };
  const dot = (x, y, rx, ry, col, a = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
  // cloth, flames of the border, beast: dragon of the east, bird of the south, tiger of the west, tortoise of the north
  const LOOK = [['#1c4fa0', '#e2701c'], ['#a5161d', '#e8bf26'], ['#ece6d6', '#e8bf26'], ['#17181c', '#b51d1f']];
  ART.flag.forEach(([x, y, w, h], i) => {
    const [cloth, flame] = LOOK[i]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y);
    // the staff is on the left; the flames lick to the right and down
    g.fillStyle = flame; g.beginPath(); g.moveTo(0, 0); g.lineTo(w - 44, 0); for (let k = 0; k < 5; k++) { g.quadraticCurveTo(w - 26, k * 32 + 4, w - 2, k * 32 + 10); g.quadraticCurveTo(w - 30, k * 32 + 16, w - 34, k * 32 + 32); } for (let k = 0; k < 7; k++) { const u = w - 36 - k * 30; g.quadraticCurveTo(u - 2, h - 16, u + 6, h - 1); g.quadraticCurveTo(u - 20, h - 14, u - 30, h - 34); } g.lineTo(0, h - 34); g.closePath(); g.fill();
    g.fillStyle = cloth; g.fillRect(0, 14, w - 56, h - 62); g.translate(4, 14);
    const cloud = (a, b, s, col) => { for (const [u, v, r] of [[0, 0, 9], [9, -5, 8], [17, 1, 8], [27, 3, 5]]) dot(a + u * s, b + v * s, r * s, r * s * .7, col); }; const red = '#c5272b', white = '#f2ead8', gold = '#e3b22b', green = '#2c8a63', blue = '#2c62b8';
    cloud(12, 22, .9, i === 2 ? blue : red); cloud(132, 118, .9, i === 0 ? white : i === 2 ? red : blue); cloud(18, 116, .8, i === 3 ? gold : i === 1 ? gold : green); cloud(140, 20, .8, i === 1 ? blue : gold);
    if (i === 0) { const S = [[24, 96], [40, 40], [74, 70], [96, 108], [126, 74], [120, 36], [152, 40]]; curve(S, 21, white); curve(S, 16, green); curve(S.map(([a, b]) => [a, b + 4]), 4, gold); for (const [a, b, d] of [[52, 76, -1], [98, 98, 1], [124, 62, 1]]) curve([[a, b], [a + d * 12, b + 16], [a + d * 22, b + 14]], 5, gold); dot(156, 42, 13, 9, green, .3); dot(159, 39, 3, 3, white); curve([[150, 34], [142, 22], [134, 20]], 3, gold); curve([[164, 48], [176, 54], [182, 46]], 2.5, red); }
    else if (i === 1) { for (let k = 0; k < 5; k++) curve([[78, 78], [46 - k * 3, 74 + k * 14], [14 + k * 12, 98 + k * 6]], 7, [gold, blue, white, green, gold][k]); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) curve([[92, 66], [92 + s * 30, 30 + k * 7], [94 + s * (60 - k * 6), 26 + k * 17]], 7, [gold, blue, green, white][k]); dot(94, 72, 17, 23, gold, .3); curve([[100, 58], [116, 44], [108, 26]], 9, gold); dot(108, 25, 8, 6, gold); curve([[114, 25], [122, 29], [120, 30]], 4, white); }
    else if (i === 2) { dot(92, 74, 42, 20, '#fbf8ee'); g.strokeStyle = '#26262a'; g.lineWidth = 2; g.stroke(); for (const a of [62, 80, 108, 124]) curve([[a, 86], [a + 6, 104], [a + 2, 114]], 10, '#d8d2c2'); dot(138, 54, 18, 15, '#fbf8ee'); g.stroke(); for (let k = 0; k < 6; k++) curve([[62 + k * 11, 56], [66 + k * 11, 70], [60 + k * 11, 84]], 3.5, '#26262a'); curve([[54, 72], [26, 66], [30, 36], [44, 30]], 7, '#fbf8ee'); dot(133, 50, 2.5, 2.5, red); dot(145, 50, 2.5, 2.5, red); curve([[131, 62], [139, 67], [147, 62]], 2.5, red); }
    else { dot(92, 76, 38, 24, '#3f7d5c'); g.strokeStyle = gold; g.lineWidth = 3; g.stroke(); for (let k = 0; k < 5; k++) curve([[66 + k * 13, 60], [72 + k * 13, 76], [66 + k * 13, 92]], 2.5, gold); for (const a of [64, 118]) curve([[a, 92], [a, 106], [a + 5, 108]], 9, '#3f7d5c'); curve([[126, 70], [146, 60], [150, 46]], 10, '#3f7d5c'); dot(152, 44, 10, 7, '#3f7d5c'); curve([[40, 98], [30, 50], [80, 34], [120, 100], [150, 90], [166, 62]], 6, red); dot(166, 60, 6, 4, red); }
    g.restore();
  });
  // head of the drum: hide, a ring and the three part swirl
  { const [x, y, w, h] = ART.skin, a = x + w / 2, b = y + h / 2; g.fillStyle = '#d9c39a'; g.fillRect(x, y, w, h); for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(120,84,44,${.02 + (k * 37 % 10) / 200})`; g.fillRect(x + k * 71 % w, y + k * 113 % h, 14, 2); } g.lineWidth = 7; g.strokeStyle = '#7d1c1a'; g.beginPath(); g.arc(a, b, 118, 0, 7); g.stroke();
    ['#b3201f', '#1e4fa3', '#e0ac22'].forEach((col, k) => { g.save(); g.translate(a, b); g.rotate(k * 2 * PI / 3); g.fillStyle = col; g.beginPath(); g.arc(0, 0, 78, -PI / 2, PI / 6); g.arc(78 / 2 * cos(PI / 6), 39 * sin(PI / 6), 39, PI / 6, PI / 6 + PI, true); g.arc(0, -39, 39, PI / 2, -PI / 2, false); g.closePath(); g.fill(); g.restore(); }); }
  // The remaining corner of the drum sheet. Give the opaque cloth a gutter for mipmaps.
  function patch([x, y, w, h], bg, draw) {
    g.save(); g.translate(x, y);
    if (bg) { g.fillStyle = bg; g.fillRect(-3, -3, w + 6, h + 6); }
    g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(w, h); g.restore();
  }
  patch(ART.badge, '#895417', () => {
    dot(45, 45, 42, 42, '#edc868'); dot(45, 45, 39, 39, '#9c621b'); dot(45, 45, 37, 37, '#e3b343');
    g.fillStyle = '#440907'; g.textAlign = 'center'; g.font = 'bold 22px serif';
    ['守', '門', '將'].forEach((t, i) => g.fillText(t, 45, 31 + i * 21));
  });
  patch(ART.plume, null, () => {
    for (const side of [-1, 1]) for (let i = 0; i < 49; i++) {
      const y = 155 - i * 2.62, span = side * (8 + 17 * sin(i * .056) + 3 * sin(i * 5));
      curve([[31, y], [31 + span * .84, y - 18], [31 + span, y - 26 - 3 * cos(i)]], 2.6, ['#203e2a', '#254439', '#7a682b', '#166052'][i % 4]);
    }
    curve([[31, 193], [30, 125], [31, 41]], 4, '#513823');
    curve([[30, 192], [29, 125], [30, 41]], 1.5, '#c49750');
    for (const [r, col] of [[19, '#12332d'], [16, '#be902e'], [13, '#307c64'], [9, '#165690'], [6, '#141e43']]) dot(31, 30, r, r * 1.21, col);
  });
  patch(ART.cord, null, () => {
    curve([[7, 0], [7, 62]], 3, '#492c1b');
    for (let i = 0; i < 8; i++) {
      dot(7, 4 + i * 7.7, 4.6, 4.2, i % 3 ? '#511d19' : '#9b6822');
      dot(5, 2 + i * 7.7, 1.4, 1.1, '#f4cf91');
    }
  });
  patch(ART.belt, '#202027', (w, h) => {
    g.fillStyle = '#9f7640'; for (const y of [1, h - 2]) g.fillRect(0, y, w, 1);
    for (let x = 4; x < w; x += 8) {
      dot(x, 8, 2.4, 4.8, '#ba8936'); dot(x, 7, 2, 3.6, '#efd07a'); dot(x, 8, 1.1, 2.2, '#833722');
    }
  });
  patch(ART.felt, '#f8f5f0', (w, h) => {
    g.fillStyle = '#aaa6a1'; g.fillRect(0, 0, w, 10); g.fillRect(0, 45, w, 2); g.fillRect(0, h - 3, w, 3);
    for (let i = 0; i < w; i += 4) { g.fillStyle = '#ccc7be'; g.fillRect(i, 47, 1, 7); }
  });
  patch(ART.robe, '#f6f3ef', (w, h) => {
    for (let x = 0; x < w; x += 10) {
      g.fillStyle = '#8e8790'; g.fillRect(x, h - 7, 10, 2);
      curve([[x + 5, 70], [x + 4, 125], [x + 2, h]], 4, '#d7cfca');
      for (let y = 8 + x % 20; y < h - 12; y += 22) for (let i = 0; i < 4; i++) {
        const a = i * PI / 2;
        dot(x + 5 + 2 * sin(a), y + 3 * cos(a), 1.2, 2.6, '#e0d7cf', -a);
      }
    }
  });
  { const [x, y, w, h] = ART.board; g.fillStyle = '#f3ecdb'; g.fillRect(x, y, w, h); g.fillStyle = '#8b1a18'; g.fillRect(x, y, w, 74); g.textAlign = 'center'; g.fillStyle = '#fff6e2'; g.font = 'bold 42px serif'; g.fillText('광화문 수문장 교대의식', x + w / 2, y + 52); g.fillStyle = '#241c18'; g.font = 'bold 34px sans-serif'; g.fillText('수문장 교대의식  10:00  14:00', x + w / 2, y + 126); g.fillText('광화문 파수의식  11:00  13:00', x + w / 2, y + 176); g.font = '27px sans-serif'; g.fillStyle = '#5a4c42'; g.fillText('화요일은 쉽니다. 비나 눈이 오면 열리지 않습니다', x + w / 2, y + 226); g.fillText('수문군에게 말을 걸거나 만지지 말아 주세요', x + w / 2, y + 268); }
  g.fillStyle = '#fff'; g.fillRect(0, ART.h - 3, 3, 3); return c;          // the corner that plain shapes fall on is solid, for the shadow
}

function figure(T, THREE, i) {
  const k = KIND[i], b = i * PART, r = k.robe, sleeve = k.chief ? YELLOW : r;
  T.skin(b + BODY, [[0, .34, 0, .27, .235, r], [0, .70, -.005, .215, .175, r], [0, 1.03, 0, .165, .125, r], [0, 1.24, 0, .205, .135, r], [0, 1.41, -.01, .185, .105, r], [0, 1.485, -.01, .07, .065, r]], 9, true, uv(ART.robe));
  T.skin(b + BODY, [[0, 1.46, -.005, .058, .056, SKIN], [0, 1.53, .005, .052, .056, SKIN], [0, 1.555, .02, .062, .075, SKIN], [0, 1.63, .012, .078, .092, SKIN], [0, 1.70, .008, .078, .094, SKIN], [0, 1.76, 0, .05, .06, BLACK]], 7);
  T.box(b + BODY, WHITE, .042, 1.425, .098, .032, .13, .012, { rz: -.55, rx: -.2 }).box(b + BODY, WHITE, -.042, 1.425, .100, .032, .13, .012, { rz: .55, rx: -.2 });
  T.box(b + BODY, 0x2a1c18, 0, 1.652, .098, .085, .012, .010); if (k.chief) {
    T.skin(b + BODY, [[0, 1.50, .091, .008, .005, BLACK], [0, 1.55, .085, .043, .022], [0, 1.579, .081, .047, .019]], 7);
    for (const side of [-1, 1]) T.box(b + BODY, BLACK, side * .018, 1.601, .098, .043, .009, .008, { rz: -side * .27 });
  }
  T.skin(b + BELT, [[0, 1.005, 0, .182, .142, 0xffffff], [0, 1.055, 0, .180, .140, 0xffffff]], 12, true, uv(ART.belt)).box(b + BELT, GOLD, 0, 1.03, .143, .05, .045, .012).box(b + BELT, k.chief ? BLUE : r === RED ? BLUE : RED, .07, .80, .172, .045, .44, .010, { rx: -.09 });
  if (k.chief) T.skin(b + BELT, [[.19, 1.10, .16, .014, .014, GOLD], [.20, .98, -.02, .018, .018, BLACK], [.21, .74, -.46, .015, .015, BLACK]], 5, false);          // sword at the left hip
  // hat: felt, a wide brim and a round crown, the tassel; that of the chief is red, with the badge and two feathers
  const h = k.chief ? 0x9c1218 : 0x231f20;
  T.skin(b + HAT, [[0, 1.690, 0, .215, .225, h], [0, 1.712, 0, .10, .115], [0, 1.80, 0, .098, .112], [0, 1.86, 0, .066, .076], [0, 1.885, 0, .004, .004]], 14, true, uv(ART.felt));
  for (const side of [-1, 1]) T.geo(b + HAT, new THREE.PlaneGeometry(.024, .202), 0xffffff, side * .105, 1.605, .059, { pic: uv(ART.cord), rz: -side * .145, rx: -.25 });
  if (k.chief) {
    T.geo(b + HAT, new THREE.CircleGeometry(.043, 20), 0xffffff, 0, 1.771, .116, { pic: uv(ART.badge), rx: -.06 });
    T.skin(b + HAT, [[0, 1.874, 0, .024, .024, GOLD], [0, 1.893, 0, .018], [0, 1.90, 0, .022], [0, 1.929, 0, .003]], 8);
    // Bow each vane across its shaft so the edge has a profile without a seam through the eye.
    for (const side of [-1, 1]) {
      const vane = new THREE.PlaneGeometry(.115, .42, 4, 6), { position, uv: tex } = vane.attributes;
      for (let j = 0; j < position.count; j++) {
        const u = tex.getX(j) * 2 - 1, v = tex.getY(j);
        position.setX(j, position.getX(j) + side * (.038 * v * v - .01 * v));
        position.setZ(j, .015 * (1 - u * u) * v - .034 * v * v);
      }
      vane.computeVertexNormals();
      T.geo(b + HAT, vane, 0xffffff, side * .124, 1.975, -.024, { pic: uv(ART.plume), rz: -side * .19, rx: -.09 });
    }
  } else T.skin(b + HAT, [[0, 1.89, 0, .012, .012, GOLD], [0, 1.915, -.02, .035, .03, 0xc21f1f], [0, 1.82, -.13, .042, .02, 0xc21f1f], [0, 1.76, -.15, .01, .01, 0xc21f1f]], 4, false);
  const arm = (id, s, el, ha) => T.skin(id, [[-s * .045, .015, 0, .045, .05, sleeve], [...el, .072, .07, sleeve], [el[0] + (ha[0] - el[0]) * .62, el[1] + (ha[1] - el[1]) * .62, el[2] + (ha[2] - el[2]) * .62, .078, .075, sleeve], [el[0] + (ha[0] - el[0]) * .64, el[1] + (ha[1] - el[1]) * .64, el[2] + (ha[2] - el[2]) * .64, .042, .042, k.chief ? BROWN : WHITE], [...ha, .034, .034, k.chief ? BROWN : WHITE]], 5, false).box(id, SKIN, ha[0], ha[1] - (ha[2] < .1 ? .04 : 0), ha[2] + (ha[2] < .1 ? 0 : .04), .06, .085, .085);
  if (i === DRUMMER) { for (const [id, s] of [[ARM_L, 1], [ARM_R, -1]]) { arm(b + id, s, [s * .07, -.27, .05], [s * .0, -.24, .30]); T.skin(b + id, [[0, -.24, .25, .013, .013, 0xb98a50], [-s * .09, -.21, .66, .013, .013, 0xb98a50]], 4, false).geo(b + id, new THREE.SphereGeometry(.03, 5, 4), RED, -s * .09, -.21, .66); } }
  else { arm(b + ARM_L, 1, [.075, -.27, -.03], [.075, -.52, .07]); arm(b + ARM_R, -1, [-.10, -.26, -.01], [-.15, -.33, .25]); }
  for (const id of [LEG_L, LEG_R]) T.skin(b + id, [[0, -.30, 0, .085, .085, k.legs], [0, -.56, -.005, .072, .078, k.legs], [0, -.57, -.005, .062, .068, BLACK], [0, -.80, 0, .05, .06, BLACK]], 5).box(b + id, BLACK, 0, -.82, .05, .09, .075, .25);
  // what is held: the bone stands on the ground at the place of the hand
  const H = b + HELD, pole = (len, c) => T.skin(H, [[0, .02, 0, .016, .016, c], [0, len, 0, .015, .015, c]], 5);
  if (k.held === 'flag') { pole(3.25, WOOD).skin(H, [[0, 3.24, 0, .03, .03, GOLD], [0, 3.30, 0, .035, .035, GOLD], [0, 3.42, 0, .002, .002, GOLD]], 5); T.geo(H, new THREE.PlaneGeometry(1.36, 1.06, 6, 2), 0xffffff, .69, 2.66, 0, { pic: uv(ART.flag[k.flag]), wave: true, rz: -.06 }); }
  else if (k.held === 'spear') { pole(2.35, WOOD).skin(H, [[0, 2.32, 0, .024, .024, GOLD], [0, 2.38, 0, .028, .012, STEEL], [0, 2.48, 0, .036, .008, STEEL], [0, 2.72, 0, .002, .002, STEEL]], 4).skin(H, [[0, 2.33, 0, .02, .02, 0xc21f1f], [0, 2.20, 0, .055, .055, 0xc21f1f]], 6); }
  else if (k.held === 'glaive') { pole(2.0, WOOD).skin(H, [[0, 1.98, 0, .03, .03, GOLD], [0, 2.05, 0, .03, .03, GOLD]], 5).skin(H, [[0, 2.04, 0, .008, .03, STEEL], [0, 2.22, .02, .007, .055, STEEL], [0, 2.42, .03, .006, .055, STEEL], [0, 2.60, -.02, .004, .03, STEEL], [0, 2.70, -.07, .001, .003, STEEL]], 4).skin(H, [[0, 2.0, 0, .02, .02, 0xc21f1f], [0, 1.88, 0, .05, .05, 0xc21f1f]], 6); }
  else if (k.held === 'baton') T.skin(H, [[.0, .90, -.10, .012, .012, BROWN], [0, 1.07, .02, .015, .015, GOLD], [0, 1.45, .28, .010, .010, BROWN]], 5, false).skin(H, [[0, .92, -.09, .02, .02, 0xc21f1f], [0, .74, -.10, .025, .025, 0xc21f1f]], 5);
}

function drum(T, THREE) {
  // the body along z, both heads; the stand and the board do not move
  const rings = [[-SKIN_Z, .55, GOLD], [-SKIN_Z + .05, .565, GOLD], [-SKIN_Z + .06, .565, 0x9a1f1a], [-.15, .63, 0x9a1f1a], [.15, .63, 0x9a1f1a], [SKIN_Z - .06, .565, 0x9a1f1a], [SKIN_Z - .05, .565, GOLD], [SKIN_Z, .55, GOLD]];
  T.skin(DRUM, rings.map(([z, r, c]) => [0, 0, z, r, r, c]), 20, false); for (const s of [-1, 1]) T.geo(DRUM, new THREE.CircleGeometry(.55, 20), 0xffffff, 0, 0, s * (SKIN_Z + .002), { ry: s < 0 ? PI : 0, pic: uv(ART.skin) });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .5; T.box(DRUM, i & 1 ? 0x2a6b52 : 0x24509c, cos(a) * .625, sin(a) * .625, 0, .03, .20, .16, { rz: a }); }
  T.set = 1; const [dx, dz] = R.DRUM, y = T.floor(dx, dz), S = (hex, x, h, z, w, t, d, o) => T.box(FIX, hex, dx + x, y + h, dz + z, w, t, d, o);
  for (const x of [-1, 1]) { S(WOOD, x * .72, .80, 0, .10, 1.60, .12); S(GOLD, x * .72, 1.63, 0, .13, .07, .15); S(WOOD, x * .72, .06, 0, .15, .12, 1.0); for (const z of [-1, 1]) S(WOOD, x * .72, .32, z * .26, .07, .66, .08, { rx: -z * .62 }); S(BROWN, x * .66, DRUM_Y, 0, .10, .05, .05); }
  S(WOOD, 0, .30, 0, 1.44, .09, .09); S(0x24509c, 0, .42, 0, 1.36, .14, .04);
  const [bx, bz] = BOARD, q = T.floor(bx, bz), O = (hex, x, h, z, w, t, d) => T.box(FIX, hex, bx + x, q + h, bz + z, w, t, d); for (const x of [-1, 1]) { O(BROWN, x * .74, .80, 0, .07, 1.60, .07); O(BROWN, x * .74, .04, 0, .09, .08, .55); } O(BROWN, 0, 1.18, -.01, 1.46, .92, .035); O(BROWN, 0, 1.66, 0, 1.70, .06, .16);
  T.geo(FIX, new THREE.PlaneGeometry(1.38, .85), 0xffffff, bx, q + 1.18, bz + .012, { pic: uv(ART.board) });
  for (let i = 0; i < 4; i++) T.skin(STICKS + i, [[0, 0, -.08, .013, .013, 0xb98a50], [0, 0, .40, .012, .012, 0xb98a50]], 5, false).geo(STICKS + i, new THREE.SphereGeometry(.032, 6, 4), RED, 0, 0, .41);
}

const solid = (pts, top) => { const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]); return { pts: new Float32Array(pts.flat()), x0: min(...xs), z0: min(...zs), x1: max(...xs), z1: max(...zs), top }; };

export function create(K) {
  const { THREE } = K, G = K.G, L = K.L, D = document, P = () => G().st.pos, key = [{}, {}, {}].map((_, i) => ({ i })), posts = Array.from({ length: N }, (_, i) => ({ i }));
  let dead = false, mesh = null, bones = null, skel = null, gate = null, extra = [], building = false, slow = 9, clock = 0, uT = { value: 0 }, wet = false, prog = { on: false, show: null, id: '' }, t = 0, plan = null, shift = 0, told = '', forced = null, near = 1e9, dirty = true, idle = 0;
  const F = Array.from({ length: N }, () => ({ on: false, x: 0, z: 0, yaw: 0, go: false, d: 0, y: 0, A: null, wait: false, L: 0, R: 0, lift: 0, arm: 0 })), hits = [];

  // ---- the frame of the gate: x east, z south from its middle
  const X = (x, z) => gate.x + gate.c * x + gate.s * z, Z = (x, z) => gate.z - gate.s * x + gate.c * z, lx = (x, z) => (x - gate.x) * gate.c - (z - gate.z) * gate.s, lz = (x, z) => (x - gate.x) * gate.s + (z - gate.z) * gate.c;
  function findGate() {
    const e = G().landmarks?.entries?.find(e => e.id === 'gwanghwamun'), o = e?.nearObj; if (!o) return null; let q = o; while (q.parent) q = q.parent; if (!q.isScene) return null; o.updateWorldMatrix(true, false); const m = o.matrixWorld.elements, yaw = atan2(m[8], m[10]);
    return { x: m[12], z: m[14], y: K.ground(m[12], m[14] + 20), yaw, s: sin(yaw), c: cos(yaw) };
  }
  // height of the paving on a grid of a metre, asked once for each corner
  const GX = 34, GZ = 110, GX0 = -17, GZ0 = -62, high = new Float32Array(GX * GZ).fill(NaN);
  const corner = (i, j) => { const k = i * GZ + j; if (!(high[k] === high[k])) { const x = i + GX0, z = j + GZ0; high[k] = K.ground(X(x, z), Z(x, z)) - gate.y; } return high[k]; };
  function floorAt(x, z) { const a = max(0, min(GX - 1.01, x - GX0)), b = max(0, min(GZ - 1.01, z - GZ0)), i = floor(a), j = floor(b), u = a - i, w = b - j; return (corner(i, j) * (1 - u) + corner(i + 1, j) * u) * (1 - w) + (corner(i, j + 1) * (1 - u) + corner(i + 1, j + 1) * u) * w; }

  async function build() {
    building = true; const T = shapes(THREE); T.floor = floorAt; for (let i = 0; i < N; i++) { figure(T, THREE, i); if (i % 3 === 2) { await pause(K.signal); if (dead) return; } } drum(T, THREE); await pause(K.signal); if (dead) return;
    const map = new THREE.CanvasTexture(paint(L)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; await pause(K.signal); if (dead) return map.dispose();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0, envMapIntensity: .6, map, alphaTest: .5, side: THREE.DoubleSide });
    mat.onBeforeCompile = s => { s.uniforms.uFlag = uT; s.vertexShader = 'attribute float aWave;uniform float uFlag;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float ph=float(skinIndex.x)*.7;transformed.z+=aWave*(.17*sin(uFlag*3.4-position.x*5.+ph)+.05*sin(uFlag*7.1-position.x*9.+position.y*4.+ph));transformed.y-=aWave*aWave*(.16+.05*sin(uFlag*1.7+ph));}'); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if(vMapUv.x>=-.5){vec4 tx=texture2D(map,vMapUv);diffuseColor*=tx;}'); }; mat.customProgramCacheKey = () => 'visit-guards';
    const list = Array.from({ length: BONES }, () => new THREE.Object3D()); skel = new THREE.Skeleton(list, list.map(() => new THREE.Matrix4())); skel.boneMatrices.fill(0); skel.computeBoneTexture(); skel.update = () => {}; bones = skel.boneMatrices;
    const m = new THREE.SkinnedMesh(T.finish(), mat); m.name = 'visit-guards'; m.bindMode = 'detached'; m.bind(skel, new THREE.Matrix4()); m.raycast = () => {}; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 70); m.geometry.boundingSphere = m.boundingSphere.clone(); m.castShadow = true; m.receiveShadow = true; m.position.set(gate.x, gate.y, gate.z); m.rotation.y = gate.yaw; api.triangles = T.triangles;
    const box = (x, z, w, d, top) => solid([[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => [X(x + a, z + b), Z(x + a, z + b)]), gate.y + top); extra = [box(...R.DRUM, .78, .48, 1.8), box(...BOARD, .82, .12, 1.7)]; G().streamer?.collider?.extra?.push(...extra);
    mesh = K.show(m); put(DRUM, R.DRUM[0], floorAt(...R.DRUM) + DRUM_Y, R.DRUM[1]); put(FIX, 0, 0, 0); building = false;
  }
  function takeDown() { for (const f of F) sendOff(f); const ex = G().streamer?.collider?.extra; if (ex) for (const w of extra) { const i = ex.indexOf(w); if (i >= 0) ex.splice(i, 1); } extra = []; if (mesh) { K.drop(mesh); skel.dispose(); } mesh = skel = bones = null; }

  // ---- bones. put() writes one in the frame of the mesh
  const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), root = new THREE.Matrix4(), M = new THREE.Matrix4(), inv = new THREE.Matrix4(), AHEAD = new THREE.Vector3(0, 0, 1);
  function put(b, x, y, z, yaw = 0, rx = 0, rz = 0, s = 1) { M.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, yaw, rz, 'YXZ')), w.setScalar(s)).toArray(bones, b * 16); }
  const hide = b => bones.fill(0, b * 16, b * 16 + 16);
  function limb(b, x, y, z, rx, rz = 0) { M.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, 0, rz, 'YXZ')), one).premultiply(root).toArray(bones, b * 16); }
  function drawFigure(f, i) {
    const b = i * PART; if (!f.on) { for (let k = 0; k < PART; k++) hide(b + k); return; }
    const step = f.go ? sin(clock * R.V * PI / .62) : 0, bob = f.go ? abs(cos(clock * R.V * PI / .62)) * .018 - .012 : 0; if (f.A?.d) return drawGear(f, i);
    root.compose(v.set(f.x, f.y + bob, f.z), q.setFromEuler(e.set(0, f.yaw, 0, 'YXZ')), one); root.toArray(bones, (b + BODY) * 16); root.toArray(bones, (b + HAT) * 16); root.toArray(bones, (b + BELT) * 16);
    limb(b + LEG_L, .09, HIP, 0, -step * .40); limb(b + LEG_R, -.09, HIP, 0, step * .40);
    if (i === DRUMMER) { limb(b + ARM_L, .205, SHOULDER, 0, -.75 * (1 - f.L)); limb(b + ARM_R, -.205, SHOULDER, 0, -.75 * (1 - f.R)); hide(b + HELD); return; }
    limb(b + ARM_L, .205, SHOULDER, 0, step * .38, .05); limb(b + ARM_R, -.205, SHOULDER, 0, -f.arm * 1.1); held(f, b, -.355, .28);
  }
  /** the weapon stands on the ground beside the foot; on the march it is carried a hand above it, leaning back a little */
  function held(f, b, x, z) { const up = (f.go ? .10 : 0) + f.lift; if (f.arm) limb(b + HELD, x, .55 * f.arm, z + .1 * f.arm, -.5 * f.arm); else limb(b + HELD, x, up, z, f.go ? -.05 : 0); }
  const bone = (A, name) => (A.bone ||= {})[name] ??= A.o.getObjectByName(name) || null;
  function drawGear(f, i) {
    const b = i * PART, A = f.A; for (const k of [BODY, ARM_L, ARM_R, LEG_L, LEG_R]) hide(b + k); A.o.updateWorldMatrix(false, true); const head = bone(A, 'Head'), hips = bone(A, 'Hips'), hand = bone(A, 'WristR');
    if (!head || !hand || !hips) { hide(b + HAT); hide(b + BELT); hide(b + HELD); return; }
    // the hat was drawn for a skull whose joint lies at 1.535 m; the joint is turned as the figure when the head is level
    const S = (A.height || 1.72) / 1.74; M.copy(head.matrixWorld); level(M, S * 1.06); M.premultiply(inv); w.set(0, -1.535 + HAT_UP, HAT_ON).applyMatrix4(M); M.setPosition(w); M.toArray(bones, (b + HAT) * 16);
    const h = local(hips, w); M.compose(v.set(h.x + sin(f.yaw) * .02, h.y - 1.03 * S + BELT_UP, h.z + cos(f.yaw) * .02), q.setFromEuler(e.set(0, f.yaw, 0, 'YXZ')), w.set(S * 1.24, S, S * 1.42)).toArray(bones, (b + BELT) * 16);
    if (i === DRUMMER) { hide(b + HELD); for (const [s, n] of [['L', 0], ['R', 1]]) stick(STICKS + 2 + n, bone(A, 'Wrist' + s), s === 'L' ? f.L : f.R, f.yaw, s === 'L' ? 1 : -1, -SKIN_Z); return; }
    const g = local(hand, w), c = cos(f.yaw), s = sin(f.yaw), x = g.x + s * .085 + c * .02, z = g.z + c * .085 - s * .02; root.compose(v.set(x, KIND[i].held === 'baton' ? g.y - 1.09 : f.y, z), q.setFromEuler(e.set(0, f.yaw, 0, 'YXZ')), one); held(f, b, 0, 0);
  }
  const HAT_UP = -.065, HAT_ON = .012, BELT_UP = .01;          // set by eye on the real heads and robes
  const local = (o, out) => out.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);
  function level(m, s) { const x = m.elements; for (let k = 0; k < 3; k++) { const l = hypot(x[k * 4], x[k * 4 + 1], x[k * 4 + 2]) || 1; for (let j = 0; j < 3; j++) x[k * 4 + j] *= s / l; } }
  /** a stick from the wrist towards the skin of the drum. k: 1 on the skin */
  const to = new THREE.Vector3(), from = new THREE.Vector3();
  function stick(b, wrist, k, yaw, side, skin) {
    if (!wrist) return hide(b); local(wrist, from); const c = cos(yaw), s = sin(yaw); from.x += s * .07; from.z += c * .07; to.set(R.DRUM[0] + c * side * .06, floorAt(...R.DRUM) + DRUM_Y + .02 + (1 - k) * .42, R.DRUM[1] + skin).sub(from); const far = to.length() || 1; to.divideScalar(far);
    q.setFromUnitVectors(AHEAD, to); const len = min(1.25, max(.8, (far - .03) / .41)); M.compose(from, q, w.set(1, 1, k > .8 ? len : 1)).toArray(bones, b * 16);
  }

  // ---- who stands where at second t
  const pose = {}; const place = (i, x, z, yaw) => { const f = F[i]; f.on = true; f.x = x; f.z = z; f.yaw = yaw; f.go = false; }, walk = (i, walks) => { R.along(walks, t, pose); const f = F[i]; f.on = pose.z > R.INSIDE + .3; f.x = pose.x; f.z = pose.z; f.yaw = turn(f.yaw, pose.yaw); f.go = pose.go; };
  let DT = .016; const turn = (a, b) => { const d = atan2(sin(b - a), cos(b - a)); return a + max(-5 * DT, min(5 * DT, d)); };
  function cast() {
    for (const f of F) { f.on = false; f.lift = 0; f.arm = 0; } if (!prog.on) return; const A = shift ? 7 : 0, G1 = shift ? 12 : 1, B = shift ? 0 : 7, G2 = shift ? 1 : 12;
    if (!wet) place(DRUMMER, R.DRUM[0], R.DRUM[1] - SKIN_Z - .72, 0);
    if (prog.show === 'change' && plan) {
      walk(A, plan.first); walk(B, plan.chief); for (let i = 0; i < 6; i++) { walk(G1 + i, plan.old[i]); walk(G2 + i, plan.fresh[i]); } for (let i = 0; i < 4; i++) walk(8 + i, plan.flags[i]);
      const s = max(0, 1 - abs(t - R.AT.second - 6.5) / 1.6); F[A].arm = F[B].arm = smooth(s * 1.6); for (let i = 0; i < 6; i++) { const u = t - plan.swap[i] - 1.2, k = u > 0 && u < 1.2 ? sin(u / 1.2 * PI) * .22 : 0; F[G1 + i].lift = F[G2 + i].lift = k; } return;
    }
    const S = wet ? R.SHELTER : R.POSTS; for (let i = 0; i < 6; i++) place(G1 + i, S[i][0], S[i][1], 0); if (wet) return;
    if (prog.show === 'watch') { walk(A, R.ROUND); for (let i = 0; i < 6; i++) { const f = F[G1 + i], d = hypot(f.x - F[A].x, f.z - F[A].z); f.lift = F[A].go && d < 2.6 ? smooth((2.6 - d) / 1) * .16 : 0; } } else place(A, ...R.CHIEF, 0);
  }

  // ---- real bodies near the player, one at a time, only while the picture can afford them
  function sendOff(f) { f.wait = false; f.n = (f.n || 0) + 1; f.A?.leave(); f.A = null; dirty = true; }
  function bodies() {
    const p = P(), x = lx(p.x, p.z), z = lz(p.x, p.z), touch = D.body.classList.contains('mb-touch'), calls = G().renderer?.info?.render?.calls || 0, order = []; for (let i = 0; i < N; i++) { const f = F[i]; f.far = f.on ? hypot(f.x - x, f.z - z) : 1e9; if (f.far < REAL) order.push(i); }
    order.sort((a, b) => F[a].far - F[b].far); const most = near < 60 ? touch ? 1 : 3 : 0, now = F.filter(f => f.A || f.wait).length; let n = 0;
    F.forEach((f, i) => { if ((f.A || f.wait) && (!f.on || f.far > REAL + 5 || order.indexOf(i) > most + 1 || f.far > 8 && calls > (touch ? 125 : 232))) sendOff(f); else if (f.A || f.wait) n++; });
    if (now > n || F.some(f => f.wait)) return; const i = order.slice(0, most).find(i => !F[i].A); if (i === undefined || !room(calls, touch)) return;
    if (n >= most) { const far = F.filter(f => f.A).sort((a, b) => b.far - a.far)[0]; if (far && far.far > F[i].far + 2) sendOff(far); return; }
    const f = F[i], k = KIND[i], n0 = f.n = (f.n || 0) + 1; f.wait = true;
    K.person({ id: 'royal-guard-' + i, age: k.chief ? 41 : 22 + i * 7 % 14, body: 'm', outfit: uniform(k), x: X(f.x, f.z), z: Z(f.x, f.z), y: gate.y + f.y, yaw: f.yaw + gate.yaw })
      .then(A => { if (dead || f.n !== n0) return A?.leave(); f.wait = false; if (!A) return; f.A = A; K.keepDoing(A, i === DRUMMER ? 'guard_drum' : 'guard_pole', { arg: A.arg = { L: 0, R: 0, point: [0, DRUM_Y, .74] } }); dirty = true; }).catch(() => { f.wait = false; });
  }

  // ---- the sound of the drum: a low skin with a knock at the start
  const thumps = { t: -9, hard: 0 };
  function thump(gain = 1, rate = 1) {
    thumps.t = performance.now(); thumps.hard = gain; const c = globalThis.__koopAC, p = P(), d = hypot(p.x - X(...R.DRUM), p.z - Z(...R.DRUM)), g0 = gain * .5 / (1 + (d / 16) ** 2); if (!globalThis.__koopSfx?.on || c?.state !== 'running' || g0 < .004) return;
    const a = c.currentTime, o = c.createOscillator(), g = c.createGain(), k = c.createOscillator(), h = c.createGain(); o.frequency.setValueAtTime(104 * rate, a); o.frequency.exponentialRampToValueAtTime(52 * rate, a + .16); g.gain.setValueAtTime(g0, a); g.gain.exponentialRampToValueAtTime(.0008, a + 1.1); k.type = 'triangle'; k.frequency.setValueAtTime(330 * rate, a); k.frequency.exponentialRampToValueAtTime(90, a + .05); h.gain.setValueAtTime(g0 * .55, a); h.gain.exponentialRampToValueAtTime(.0008, a + .08);
    o.connect(g).connect(c.destination); k.connect(h).connect(c.destination); o.start(a); k.start(a); o.stop(a + 1.15); k.stop(a + .1); o.onended = () => { g.disconnect(); h.disconnect(); };
  }

  // ---- words over a place
  if (!D.getElementById('gd-css')) { const c = D.createElement('style'); c.id = 'gd-css'; c.textContent = '.gd-say{position:fixed;left:0;top:0;z-index:4;max-width:min(320px,88vw);padding:8px 14px;border-radius:12px;background:rgba(255,252,244,.95);color:#1d1a16;font:600 14px/1.45 system-ui,sans-serif;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.28);text-align:center;word-break:keep-all}.gd-say i{display:inline-block;width:15px;height:15px;margin:6px 4px 0;border-radius:50%;border:2px solid #9b2a22;box-sizing:border-box}.gd-say i.a{background:#9b2a22}.gd-say i.g{background:#2f8a4c;border-color:#2f8a4c}.gd-say i.o{background:#d79a1e;border-color:#d79a1e}.gd-say i.b{background:#8a8580;border-color:#8a8580}.gd-pic{position:fixed;left:50%;top:46%;z-index:6;max-width:min(320px,64vw);border:9px solid #fff;border-bottom-width:30px;border-radius:3px;box-shadow:0 8px 28px rgba(0,0,0,.45);pointer-events:none;transform:translate(-50%,-50%) rotate(-3deg);animation:gdp 4.5s both}@keyframes gdp{0%{opacity:0}8%,88%{opacity:1}100%{opacity:0}}.gd-fl{position:fixed;inset:0;z-index:5;background:#fff;pointer-events:none;animation:gdf .3s forwards}@keyframes gdf{from{opacity:.6}to{opacity:0}}'; D.head.append(c); }
  let say = null; const words = { x: 0, y: 0, z: 0 };
  function speak(x, y, z, text, s, dots = 0) { if (!say) { say = D.createElement('div'); say.className = 'gd-say'; say.setAttribute('role', 'status'); say.translate = false; D.body.append(say); } say.replaceChildren(text); if (dots) { say.append(D.createElement('br')); for (let i = 0; i < dots; i++) say.append(D.createElement('i')); } say.w = 0; words.x = X(x, z); words.y = gate.y + y; words.z = Z(x, z); words.t = s; }
  const mark = (i, c) => { const el = say?.querySelectorAll('i')[i]; if (el) el.className = c; };
  function wordsStep(dt) { if (!say) return; if ((words.t -= dt) <= 0) { say.remove(); say = null; return; } const n = v.set(words.x, words.y, words.z).project(G().camera), back = n.z > 1; say.w ||= say.offsetWidth; const x = back ? innerWidth / 2 : (n.x + 1) / 2 * innerWidth, y = back ? 96 : (1 - n.y) / 2 * innerHeight; say.style.transform = `translate(${max(8, min(innerWidth - say.w - 8, x - say.w / 2)) | 0}px,${max(84, min(innerHeight * .6, y - 60)) | 0}px)`; }

  // ---- the drum in the hands of the player: the signal is beaten once, then it is the player's turn
  let game = null;
  const wait = s => pause(K.signal, s * 1000), alive = g => game === g && !dead && !g.over;
  async function play() {
    if (game || !K.onFoot()) return; const g = game = { over: false, live: false, turn: null, arg: null, hand: 0, L: -9e9, R: -9e9, own: true }, [x, z] = R.DRUM, y = gate.y + floorAt(x, z) + DRUM_Y;
    const held = G().hands.do('guard_drum', { x: X(x, z + SKIN_Z), y, z: Z(x, z + SKIN_Z) }, { stand: { x: X(x, AT_DRUM), z: Z(x, AT_DRUM) }, facing: gate.yaw + PI, reach: .5, back: .4, hold: .1, until: () => g.over || dead, arg: { L: 0, R: 0 }, touch: d => { g.live = true; g.arg = d.arg; } }).catch(() => false).then(ok => { g.over = true; return ok; });
    listen(true); while (!g.live && !g.over) await wait(.05); let sum = 0;
    try {
      for (const [n, name] of R.PHRASES.entries()) {
        const beat = R.SIGNALS[name], k = beat.length; if (!alive(g)) break; speak(x, 2.35, z, L(['초엄. 먼저 들어 보세요', '중엄. 들어 보세요', '삼엄. 들어 보세요'][n]), 30, k); await wait(1.1); const a = performance.now(); g.demo = { a, beat };
        for (let i = 0; i < k; i++) { while (performance.now() < a + beat[i] * 1000 && alive(g)) await wait(.012); if (!alive(g)) break; thump(.8); mark(i, 'a'); } g.demo = null; await wait(.9); if (!alive(g)) break;
        speak(x, 2.35, z, L('이제 같은 박자로 치세요. E 키나 화면 누르기'), 30, k); const turn = g.turn = { beat, hits: [] }, from = performance.now();
        while (alive(g) && turn.hits.length < k) { const last = turn.hits.length ? turn.hits.at(-1) : from; if (performance.now() - last > (turn.hits.length ? 3500 : 12000)) break; await wait(.03); } g.turn = null; if (!alive(g)) break;
        const j = R.judge(name, turn.hits.map(h => (h - turn.hits[0]) / 1000)); sum += j.grade; await wait(.35); if (!alive(g)) break; speak(x, 2.35, z, L(j.grade > 1 ? '박자가 딱 맞습니다!' : j.grade ? '좋습니다. 조금만 더 고르게' : j.n < k ? '{n}번 쳐야 하는 신호입니다' : '박자가 흐트러졌습니다', { n: k }), 2.2); globalThis.__koopSfx?.cue?.(j.grade > 1 ? 'ripple_chime' : 'note', .25); await wait(1.7);
      }
      if (alive(g)) {
        const s = K.kept, best = s.drum || 0, day = K.kst().toISOString().slice(0, 10); s.drum = max(best, sum);
        K.say(sum > 4 ? '세 신호를 모두 울렸습니다. 수문장이 고개를 끄덕입니다' : sum > 2 ? '북소리가 광화문에 울렸습니다. {n}점, 만점은 6점' : '북소리가 광화문에 울렸습니다. 다시 하면 더 잘 맞을 거예요', { n: sum });
        if (sum > 2) {
          K.fun();
          if (s.day !== day) { s.day = day; K.reward(sum > 4 ? 40 : 20); }
        }
        K.save();
      }
    } finally { g.over = true; listen(false); await held; if (game === g) game = null; if (say && words.t > 3) words.t = 1.5; }
  }
  function strike() {
    const g = game; if (!g?.live || g.over) return; const now = performance.now(); g[g.hand++ & 1 ? 'L' : 'R'] = now; const turn = g.turn; thump(turn ? 1 : .45, turn ? 1 : 1.1); if (!turn || turn.hits.length >= turn.beat.length) return;
    turn.hits.push(now); const i = turn.hits.length - 1, off = abs((now - turn.hits[0]) / 1000 - turn.beat[i]); mark(i, off < .13 ? 'g' : off < .28 ? 'o' : 'b');
  }
  const onKey = ev => { if (ev.code !== 'KeyE' && ev.code !== 'Space' && ev.code !== 'Enter' || !game?.live || game.over) return; ev.preventDefault(); ev.stopImmediatePropagation(); if (!ev.repeat && ev.type === 'keydown') strike(); }, onTap = ev => { if (game?.live && !game.over && (ev.target?.id === 'c' || ev.target?.closest?.('canvas'))) strike(); };
  function listen(on) { const f = on ? 'addEventListener' : 'removeEventListener'; globalThis[f]('keydown', onKey, true); globalThis[f]('pointerdown', onTap, true); }
  const palm = (T0, now) => R.swing((now - T0) / 1000);
  function drumStep() {
    const now = performance.now(), f = F[DRUMMER], g = game; f.L = f.R = 0; const demo = g?.demo || show.demo; if (demo) demo.beat.forEach((b, i) => { const k = R.swing((now - demo.a) / 1000 - b); if (i & 1) f.L = max(f.L, k); else f.R = max(f.R, k); }); if (f.A?.arg) { f.A.arg.L = f.L; f.A.arg.R = f.R; }
    const me = G().getPerson?.(), p = P(); if (g?.live && hypot(p.x - X(...R.DRUM), p.z - Z(...R.DRUM)) > 3) g.over = true; if (g?.live && !g.over && me) { g.arg.L = palm(g.L, now); g.arg.R = palm(g.R, now); for (const s of ['L', 'R']) { const o = (g.bones ||= {})[s] ??= wristOf(me, s); if (o) o.updateWorldMatrix(true, false); stick(STICKS + (s === 'L' ? 0 : 1), o, g.arg[s], PI, s === 'L' ? 1 : -1, SKIN_Z); } } else { hide(STICKS); hide(STICKS + 1); }
    if (!F[DRUMMER].A) { hide(STICKS + 2); hide(STICKS + 3); } const u = (now - thumps.t) / 1000, k = u < .5 ? sin(u * 70) * .03 * thumps.hard * (1 - u * 2) : 0; put(DRUM, R.DRUM[0], floorAt(...R.DRUM) + DRUM_Y, R.DRUM[1] + k * .4); return u < .6 || !!g || !!demo;
  }
  function wristOf(p, s) { let r = null; const re = new RegExp(`^Wrist\\.?${s}$`); p.traverse(b => { if (r || !re.test(b.name)) return; let o = b; while (o && o !== p) { if (!o.visible) return; o = o.parent; } r = b; }); return r; }

  // ---- a photograph beside a guard. The guard looks straight ahead and does not move
  let shot = false;
  async function photo(i) {
    const f = F[i]; if (shot || game || !K.onFoot() || !f.on || f.go) return; shot = true; const p = P(), x = lx(p.x, p.z), s = x >= f.x ? 1 : -1, sx = f.x + s * .82, sz = f.z + .06, st = G().st, cam = [st.camYaw, st.camPitch]; let on = false, done = false; const cj = G().cj; if (cj?.fp && cj.setFp) cj.setFp(false, true);
    const current = visitor(K), posing = () => !dead && !done && current() && G().hands?.busy;
    const go = G().hands.do('v_sign', { x: X(sx, sz + .5), y: gate.y + f.y + 1.3, z: Z(sx, sz + .5) }, { stand: { x: X(sx, sz), z: Z(sx, sz) }, facing: gate.yaw + f.yaw, side: s > 0 ? 'L' : 'R', reach: .45, hold: .2, mustFinish: true, valid: current, until: () => done || dead, touch: () => { on = true; } }).catch(() => false).then(ok => { done = true; return ok; });
    while (!on && posing()) await wait(.05);
    if (on && posing()) {
      st.camYaw = gate.yaw + f.yaw - s * .12; st.camPitch = .10; st.lastMouse = performance.now(); await wait(1.6);
      if (posing()) { globalThis.__koopSfx?.cue?.('shutter', .6); const fl = D.createElement('div'); fl.className = 'gd-fl'; D.body.append(fl); defer(K.signal, 320, () => fl.remove());
        await print(posing);
        if (posing()) {
          const k = K.kept, first = !k.photo; k.photo = (k.photo || 0) + 1; K.save(); K.fun();
          K.say(first ? '찰칵. 수문군은 눈 한 번 깜빡이지 않았습니다' : '찰칵. 광화문 수문군과 한 장 더'); if (first) K.reward(20); await wait(1.2);
        }
      }
      if (posing()) { st.camYaw = cam[0]; st.camPitch = cam[1]; }
    } done = true; await go; shot = false;
  }
  async function print(current) {
    if (!await pause(K.signal) || !await pause(K.signal, 'frame') || dead || !current()) return;
    try { const src = G().renderer.domElement, c = D.createElement('canvas'), h = src.height * .8, wide = min(src.width, h * 4 / 3); c.width = 400; c.height = 400 * h / wide | 0; const x = c.getContext('2d'); x.drawImage(src, (src.width - wide) / 2, src.height * .12, wide, h, 0, 0, c.width, c.height); const px = x.getImageData(0, 0, c.width, c.height).data; let lit = 0; for (let i = 0; i < px.length; i += 4004) lit = max(lit, px[i]); if (lit > 8) { c.className = 'gd-pic'; c.setAttribute('aria-hidden', 'true'); D.body.append(c); defer(K.signal, 4500, () => c.remove()); } } catch { /* the picture is lost, the moment is not */ }
  }

  // ---- the ceremony: signals, and the slow beat under the march
  const show = { demo: null, done: {}, beat: 0 }, CALL = { first: '초엄. 교대할 수문군이 문 안에서 나옵니다', second: '중엄. 두 수문장이 신분을 확인합니다', third: '삼엄. 임무를 마친 수문군이 들어갑니다' };
  function ceremony() {
    if (prog.show !== 'change') { show.demo = null; if (prog.show === 'watch' && told !== prog.id && near < 70) { told = prog.id; K.say('광화문 파수의식. 수문장이 초소를 돌아봅니다'); } return; } const now = performance.now();
    for (const n of R.PHRASES) if (!show.done[n] && t >= R.AT[n] && t < R.AT[n] + 8) { show.done[n] = 1; const a = now + 250 - max(0, t - R.AT[n] - .3) * 1000; show.demo = { a, beat: R.SIGNALS[n], next: 0 }; if (near < 80) K.say(CALL[n]); }
    const d = show.demo; if (d) { while (d.next < d.beat.length && now >= d.a + d.beat[d.next] * 1000) { if (now - d.a - d.beat[d.next] * 1000 < 400) thump(1); d.next++; } if (now > d.a + (d.beat.at(-1) + .5) * 1000) show.demo = null; }
    else if (!game && F.some(f => f.on && f.go) && (t > R.AT.first + 7 && t < 60 || t > R.AT.third + 5 && t < R.AT.home) && (show.beat -= DT) <= 0) { show.beat = 1.24 / R.V; show.demo = { a: now + 160, beat: [0], next: 0 }; }
  }

  const label = { drum: ['🥁'], photo: ['📷'] }, api = {
    triangles: 0, get figures() { return F; }, get playing() { return game; }, get gate() { return gate; }, play, photo, strike,
    destination() {
      if (dead || !mesh || !gate || game || shot) return null;
      const at = (a, b, r, text) => ({ x: X(a, b), z: Z(a, b), r, label: L(text) });
      // Use the live gate transform. While the relief owns the drum, the timetable is still accessible.
      if (!prog.on || prog.show === 'change' && t < R.AT.home) return at(BOARD[0], BOARD[1] + .6, 1.4, '교대의식 시간 보기');
      if (K.kept.drum && !K.kept.photo) {
        const i = F.findIndex((f, j) => j < DRUMMER && f.on && !f.go);
        if (i >= 0) return at(F[i].x + .82, F[i].z + .06, 1.25, KIND[i].chief ? '수문장 옆에 서서 사진 찍기' : '수문군 옆에 서서 사진 찍기');
      }
      return at(R.DRUM[0], AT_DRUM, 1.5, '큰북으로 신호 울리기');
    },
    /** for pictures and tests: the hour is pretended to be the one of a ceremony, t seconds into it. null: back to the clock */
    rehearse(kind, sec = 0) { forced = kind ? { on: true, show: kind === 'duty' ? null : kind, t: sec, id: 'x' + kind + sec } : null; slow = 9; },
    near(x, z, out) {
      if (!mesh || near > 70 || game || shot || G().hands?.busy) return; const a = lx(x, z), b = lz(x, z), dd = hypot(a - R.DRUM[0], b - R.DRUM[1] - SKIN_Z - .5);
      if (dd < 2.2) out.push({ kind: 'visit', s: key[0], x: X(R.DRUM[0], R.DRUM[1] + SKIN_Z), z: Z(R.DRUM[0], R.DRUM[1] + SKIN_Z), d: dd, r: 2.2, low: -1, icon: label.drum[0], label: L('큰북으로 신호 울리기'), run: () => prog.show === 'change' && t < R.AT.home ? K.say('의식이 진행 중입니다. 수문군이 들어간 뒤에 칠 수 있습니다') : play() });
      const db = hypot(a - BOARD[0], b - BOARD[1] - .6); if (db < 1.9) out.push({ kind: 'visit', s: key[1], x: X(...BOARD), z: Z(...BOARD), d: db, r: 1.9, low: 1, icon: '📜', label: L('교대의식 시간 보기'), run: tell });
      let best = -1, bd = 2.3; for (let i = 0; i < DRUMMER; i++) { const f = F[i]; if (!f.on || f.go) continue; const d = hypot(f.x - a, f.z - b); if (d < bd) { bd = d; best = i; } } if (best >= 0 && !(prog.show === 'change' && t < R.AT.home)) out.push({ kind: 'visit', s: posts[best], x: X(F[best].x, F[best].z), z: Z(F[best].x, F[best].z), d: bd, r: 2.3, low: 0, icon: label.photo[0], label: L(KIND[best].chief ? '수문장 옆에 서서 사진 찍기' : '수문군 옆에 서서 사진 찍기'), run: () => photo(best) });
    },
    step(dt) {
      const p = P(); if (!p || dead) return; DT = dt; if ((slow += dt) > .5) { slow = 0; minute(p); } if (!mesh) return; const seen = near < SEEN; if (mesh.visible !== seen) mesh.visible = seen; if (!seen) return;
      clock += dt; uT.value = clock; if (prog.show) t += dt; const moving = prog.show === 'change' || prog.show === 'watch'; if (moving) ceremony(); const live = near < 60 && drumStep(); idle += dt;
      if (moving || live || dirty || idle > 1 || F.some(f => f.A)) {
        idle = 0; dirty = false; cast(); mesh.updateWorldMatrix(true, false); inv.copy(mesh.matrixWorld).invert();
        for (let i = 0; i < N; i++) { const f = F[i]; if (f.on) { f.y = floorAt(f.x, f.z); const A = f.A; if (A?.d) { A.x = X(f.x, f.z); A.z = Z(f.x, f.z); A.y = gate.y + f.y; A.yaw = f.yaw + gate.yaw; A.step(dt, f.go ? R.V : 0); } } drawFigure(f, i); } skel.boneTexture.needsUpdate = true;
      }
      wordsStep(dt); keepOff(p);
    },
    dispose() { dead = true; if (game) game.over = true; listen(false); say?.remove(); say = null; takeDown(); K.clear(); },
  };
  function tell() { const d = K.kst(), n = R.next(d.getUTCDay(), K.hour()), h = String(n.h).padStart(2, '0') + ':00'; K.say(n.kind === 'change' ? n.day === 0 ? '다음 수문장 교대의식은 오늘 {h}입니다' : n.day === 1 ? '다음 수문장 교대의식은 내일 {h}입니다' : '다음 수문장 교대의식은 모레 {h}입니다' : n.day === 0 ? '다음 파수의식은 오늘 {h}입니다' : '다음 파수의식은 내일 {h}입니다', { h }); }
  /** nobody walks through a guard */
  function keepOff(p) { if (near > 60 || !K.onFoot() || G().hands?.busy) return; const x = lx(p.x, p.z), z = lz(p.x, p.z); for (const f of F) { if (!f.on) continue; const dx = x - f.x, dz = z - f.z, d = hypot(dx, dz); if (d < .5 && d > .001) { const a = f.x + dx / d * .5, b = f.z + dz / d * .5; p.x = X(a, b); p.z = Z(a, b); return; } } }
  function minute(p) {
    if (!gate) { gate = findGate(); if (!gate) return; } near = hypot(p.x - X(0, 22), p.z - Z(0, 22)); if (!mesh) { if (near < SEEN && !building) build().catch(er => { console.warn('[guards]', er); }); if (!mesh) return; }
    const sky = G().weather?.mode, was = prog, off = wet; wet = sky === 'rain' || sky === 'snow' || sky === 'storm'; if ((api.age = (api.age || 0) + 1) % 30 === 0 && !prog.show) { high.fill(NaN); dirty = true; } const h = K.hour(); prog = forced || R.program(K.kst().getUTCDay(), h, wet);
    if (prog.id !== was.id || prog.show && !forced && abs(prog.t - t) > 6) { t = prog.t; if (prog.id !== was.id) show.done = {}; show.demo = null; if (prog.show === 'change') { shift = h >= 12 && !forced ? 1 : 0; plan = R.change(1200); } } if (prog.show !== 'change') shift = forced ? 0 : R.setAt(h);
    if (prog.on !== was.on || prog.show !== was.show || wet !== off) dirty = true; bodies(); mesh.castShadow = near < 110;
  }
  return api;
}
