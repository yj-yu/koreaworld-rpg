// Illustrative small Korean stationery shops and neighbourhood markets.
// The stock and the plan are estimates. Use the doorway's stable fit, even on a return visit.
import { createKit } from '../room-kit.js';
import { cassette, clock, clockArt, flip, place, settle } from './shop-bits.js';
import { bag, bagArt, boxArt, carton, pack, register, screenArt, sign, words, wrapArt } from '../room-goods.js';

const { PI } = Math, RIGHT = PI / 2;
const palettes = ['#ba3d34', '#e5a42e', '#347b8a', '#5666a4', '#cf6257', '#7b9852', '#516577', '#863955', '#368367', '#ab9653', '#cd8337', '#338080'];
const labels = [0, 1, 2, 3, 4, 5].map(i => [i % 4 * 2, i < 4 ? 3 : 6, 2, .55]);
const ticket = i => [i, 7, 1, .4], posters = [[4, 6, 1, 1], [5, 6, 1, 1]];
const mast = [0, 5, 4, .72], screen = [3, 4, 1, 1], hands = [4, 4, 1, 1];
const wrap = i => i < 8 ? [i, 2, 1, 1] : [i - 4, 5, 1, 1];

export function market({ THREE, name, sk, fit, variant, opt }) {
  const paper = sk === 'stat', low = opt.low, direction = fit.booth ? 1 : -1, W = paper ? 7.8 : 8.8, D = paper ? 9.2 : 10, H = 2.92;
  const edge = W / 2, front = D / 2, accent = (paper ? ['#365983', '#8a4b3f', '#317470'] : ['#406745', '#a1382e', '#204c6e'])[variant];
  const cream = '#f7f2e1', frame = paper ? '#d4c6ad' : '#c2c8c5', trim = paper ? '#875537' : '#434a4d';
  const kind = paper ? ['필기구', '공책', '생활용품'] : ['봉지라면', '우유', '두부', '사과', '쌀', '계란'];
  const kit = createKit(THREE, { W, D, H, low, seed: fit.seed, hour: opt.hour, floor: ['porcelain', paper ? '#d0c3b3' : '#c9cac4'], wall: ['paint', '#ece5d9'], ceil: ['acoustic', '#ebe7df'], level: 1 });
  kit.front({ dw: 1.8, dh: 2.24, sill: .38, head: 2.54, frame: paper ? '#505755' : '#404947' });
  const K = flip(kit, direction), { box, glow, rnd } = K, solid = [], shelves = [], spots = [], cast = [];
  const thin = { bevel: 0, cast: false };
  const stop = (x, z, yaw, i) => {
    shelves.push([x, z, yaw]);
    spots.push([x, z, 'shelf', paper ? '✏️' : '🛒', i]);
  };

  // Wall signs and a pair of rows of fluorescents with a return grille between them.
  for (const x of [-edge / 2, edge / 2]) for (const z of [-2.9, -.94, 1.02, 2.98]) {
    box(x, H - .028, z, .46, .052, 1.32, '#9d9d96', 'metal');
    for (const dx of [-.1, .1]) glow(x + dx, H - .061, z, .155, .018, 1.23, paper ? '#fff9ec' : '#f6fbff', 1.26);
  }
  cassette(K, 0, 1.35);
  K.print(0, 2.55, -front + .015, 3.48, .59, 0, mast);
  clock(K, -edge + .72, 2.56, -front + .06, 0, hands);

  // One shelf in its own coordinates, facing the aisle. Keep the same products
  // on both detail levels. The back row and pen clips cost nothing at a distance.
  function stock(P, i, x, y, z, v, close) {
    const shade = palettes[v], cell = wrap(v);
    if (!paper) {
      if (i === 0) bag(P, x, y, z, 0, .178, .216 + .016 * (v % 2), cell);
      if (i === 1) carton(P, x, y, z, 0, .134, .268, cell);
      if (i === 2) for (let n = 0; n < 3; n++) {
        P.box(x, y + n * .063 + .026, z, .191, .053, .145, cream, 'gloss', thin);
        pack(P, x, y + n * .063 + .053, z, 0, .201, .009, .153, cell, shade);
      }
      if (i === 3) {
        // Loose apples nested in the crate, bagged on purchase.
        P.box(x, y + .036, z, .309, .072, .303, '#bc8752', 'wood', thin);
        for (const q of [-1, 1]) {
          P.box(x, y + .066, z + q * .15, .31, .115, .011, '#d6a16b', 'wood', thin);
          P.box(x + q * .152, y + .066, z, .01, .115, .286, '#d6a16b', 'wood', thin);
        }
        for (let j = 0; j < (low ? 5 : 9); j++) {
          const u = x + (low ? (j % 2 - .5) * .13 : (j % 3 - 1) * .093);
          const a = z + (low ? (.5 - (j >> 1)) * .12 : (1 - Math.floor(j / 3)) * .09);
          const fruit = ['#c33522', '#b3211b', '#db5430', '#c8482d'][(j + v) % 4];
          P.lathe(u, y + (j === 4 ? .133 : .107), a, [[.02, -.04], [.042, -.015], [.045, .022], [.03, .045], [.006, .038]], fruit, 'gloss', { seg: low ? 5 : 7, cap: false });
        }
      }
      if (i === 4) {
        bag(P, x, y, z, 0, .284, .419, cell);
        P.box(x, y + .41, z, .283, .011, .025, cream, 'cloth', thin);
      }
      if (i === 5) {
        P.box(x, y + .036, z, .29, .072, .265, '#b79568', 'paper', thin);
        P.box(x, y + .054, z, .297, .047, .274, '#dfcfb0', 'paper', thin);
        // Leave the front of each egg tray open under a paper band.
        for (let j = 0; j < 6; j++) {
          P.lathe(x + (j - 2.5) * .046, y + .076, z + .107, [[.021, 0], [.017, .019], [.004, .03]], '#c8894e', 'matte', { seg: 6, cap: false });
        }
        pack(P, x, y + .079, z - .02, 0, .292, .028, .185, cell, cream, 'paper');
      }
    } else if (i === 0) {
      P.box(x, y + .048, z, .153, .096, .146, shade, 'plastic', thin);
      const n = close ? 7 : low ? 3 : 5;
      for (let j = 0; j < n; j++) {
        const u = x + .018 * (j - (n - 1) / 2), h = .145 + .028 * ((j + v) % 3) / 2, d = z + (j % 2 ? .03 : -.025);
        const ink = palettes[(j + v) % 8];
        P.box(u, y + .107, d, .014, h, .014, j % 3 ? ink : '#f6f3e8', 'plastic', thin);
        if (close || !low) P.box(u, y + .097 + h / 2, d, .016, .025, .016, ink, 'gloss', thin);
      }
    } else if (i === 1) {
      pack(P, x, y, z, 0, .185, .255, .055, cell, '#fcfaf3', 'paper');
      P.box(x - .089, y + .127, z + .029, .013, .25, .007, trim, 'cloth', thin);
      if (close && !low) for (let j = 0; j < 10; j++)
        P.box(x - .089, y + .023 + j * .023, z + .036, .02, .003, .007, '#b5b6ab', 'metal', thin);
    } else {
      pack(P, x, y, z, 0, .188, .19, .164, cell, '#fffcf8', 'paper');
      P.box(x, y + .194, z, .194, .013, .168, shade, 'gloss', thin);
    }
  }

  function bay(x, z, yaw, w, i, height, chilled = false) {
    const P = place(K, x, z, yaw), depth = chilled ? .68 : .48;
    const half = w / 2, d = depth / 2, tall = height > 1.45;
    const head = height - .21, rack = head - .204;
    const rows = i === 4 ? (tall ? 3 : 2) : i === 3 ? 3 : tall ? 5 : 3;
    solid.push(P.solid(-half, -d, half, d));
    P.box(0, .102, 0, w, .204, depth, trim, 'metal');
    P.box(0, .204 + rack / 2, -d + .028, w - .088, rack, .056, chilled ? '#c7dee0' : frame, paper ? 'wood2' : 'metal');
    for (const q of [-1, 1]) {
      P.box(q * (half - .022), .204 + rack / 2, 0, .044, rack, depth, frame, 'metal');
      if (chilled) P.glow(q * (half - .06), 1.04, d - .12, .02, 1.6, .015, '#e5fcff', 2.2);
    }
    const n = Math.floor((w - .12) / (i >= 3 ? .327 : .222));
    const spacing = (w - .104) / n;
    for (let t = 0; t < rows; t++) {
      const y = .239 + t * (head - .239) / rows;
      P.box(0, y - .016, .03, w - .09, .032, depth - .06, i === 3 ? '#985d35' : '#e5e3d9', 'metal', thin);
      for (let j = 0; j < n; j++) {
        const u = (j - (n - 1) / 2) * spacing, v = i * 2 + (j + t) % 2;
        if (j % 3 === 1) P.print(u, y - .023, d + .004, .185, .067, 0, ticket(i));
        if (rnd() < .072 && j !== 1 && i !== 3) continue;
        const out = d - (chilled || i >= 3 ? .196 : .128) - .018 * ((j + t) % 3);
        stock(P, i, u, y, out, v, false);
        if (chilled && !low && i === 1 && t > 0) stock(P, i, u, y, d - .398, v, false);
      }
    }
    P.box(0, height - .105, 0, w, .21, depth, accent, 'plastic');
    P.print(0, height - .105, d + .005, Math.min(w - .08, 1.28), .196, 0, labels[i]);
    if (chilled) {
      for (const side of [-1, 1]) {
        P.glass(side * w / 4, 1.04, d + .012, half - .06, 1.62);
        P.box(side * .055, 1.11, d + .043, .027, .422, .052, '#444b4c', 'metal');
      }
      P.box(0, 1.04, d, .045, 1.64, .04, trim, 'metal');
    }
  }
  const width = (W - .32) / 3, end = -front + (paper ? .26 : .36);
  for (let i = -1; i <= 1; i++) {
    const item = !paper && i < 0 ? 5 : i + 1;
    bay(i * width, end, 0, width - .035, item, 2.13, !paper);
    stop(i * width, end + 1.03, PI, item);
  }
  for (const side of [-1, 1]) {
    const x = side * (edge - .28);
    for (let j = 0; j < 2; j++) {
      const z = -1.78 + 1.84 * j;
      const item = paper ? side < 0 ? 0 : 2 : side < 0 ? (j ? 0 : 4) : (j ? 3 : 5);
      const cold = item === 5;
      bay(cold ? x - side * .1 : x, z, -side * RIGHT, 1.8, item, item === 3 ? 1.37 : 1.99, cold);
      stop(x - side * (cold ? 1.1 : .9), z, side * RIGHT, item);
    }
  }
  // Both ends of each run open onto cross aisles. The front panels can be read from the door.
  for (const side of [-1, 1]) {
    const x = side * 1.42, z = -.75 + (variant - 1) * .22;
    for (const face of [-1, 1]) {
      const i = paper ? (face < 0 ? 1 : 0) : (face < 0 ? 4 : 0);
      bay(x + face * .242, z, face * RIGHT, 2.42, i, 1.37);
      stop(x + face * 1.01, side === face ? -.86 : z, -face * RIGHT, i);
    }
    const face = z + 1.21, item = side < 0 ? 0 : paper ? 1 : 4;
    box(x, .69, face + .01, .961, 1.34, .02, frame, paper ? 'wood2' : 'metal', thin);
    K.print(x, .8, face + .022, .754, .873, 0, posters[side < 0 ? 0 : 1]);
    K.print(x, .266, face + .022, .45, .148, 0, ticket(item));
  }

  // Till in the window, with the queue parallel to the street.
  const tx = -edge + 1.42, tz = front - 1.94, y = .945;
  box(tx, .46, tz, .66, .92, 2.26, accent, 'wood2');
  box(tx, y - .024, tz, .734, .048, 2.34, '#eee9df', 'stone');
  box(tx + .334, .12, tz, .018, .16, 2.25, trim, 'metal');
  K.print(tx + .334, .59, tz, 1.82, .33, RIGHT, mast);
  solid.push([tx - .37, tz - 1.17, tx + .37, tz + 1.17]);
  register(K, tx - .05, y, tz - .02, RIGHT, screen);
  const counter = [tx + 1.02, tz], till = { x: tx + .16, y, z: tz - .43, yaw: RIGHT };
  cast.push({ x: tx - .81, z: tz, yaw: RIGHT, m: 'staff', y0: 0, top: accent, role: 'staff' });
  for (const q of [-1, 1]) stock(place(K, tx, tz + q * .96, RIGHT), 0, 0, y, 0, 5, true);

  // A small local display, not a second order. A regular's last paid item
  // can be picked here at today's price. The rest of the aisles never move.
  const stand = edge - 1.47, z = tz + .13, P = place(K, stand, z, -RIGHT);
  const pick = opt.pick;
  solid.push(P.solid(-.84, -.46, .84, .46));
  P.box(0, .421, 0, 1.58, .842, .85, frame, 'wood2');
  P.box(0, .863, 0, 1.68, .042, .92, trim, 'wood');
  if (Number.isInteger(pick) && pick >= 0 && pick < kind.length) {
    const per = pick >= 3 ? 4 : 6;
    for (let t = 0; t < 2; t++) {
      const shelf = .912 + .181 * t, depth = .16 - .37 * t;
      P.box(0, shelf - .014 - t * .09, depth, 1.51, .028 + t * .18, .364, accent, 'wood');
      for (let j = 0; j < per; j++)
        stock(P, pick, (j - (per - 1) / 2) * 1.4 / per, shelf, depth, 2 * pick + (j + t) % 2, true);
    }
    if (!paper && [1, 2, 5].includes(pick)) {
      // A small refrigerated case for dairy, tofu and eggs.
      for (const q of [-1, 1]) P.box(q * .785, 1.18, 0, .045, .6, .83, '#d0dada', 'metal');
      P.box(0, 1.48, 0, 1.61, .055, .846, '#d0dada', 'metal');
      P.box(0, 1.168, -.422, 1.61, .58, .026, '#acc4c7', 'metal');
      P.glow(0, 1.448, .3, 1.51, .014, .036, '#f1fdff', 1.95);
      P.glass(0, 1.171, .41, 1.5, .575);
    }
    P.print(0, .636, .428, 1.12, .238, 0, labels[pick]);
    P.print(0, .385, .428, .54, .18, 0, ticket(pick));
    stop(stand - 1.02, z, RIGHT, pick);
  } else {
    // Nested baskets.
    for (const q of [-1, 1]) {
      const x = q * .37;
      for (let i = 0; i < 5; i++) {
        P.box(x, .993 + i * .045, 0, .476, .205, .353, accent, 'plastic', thin);
        P.box(x, 1.10 + i * .045, 0, .506, .019, .377, frame, 'plastic', thin);
      }
      P.box(x, 1.292, 0, .441, .01, .322, '#243b46', 'plastic', thin);
    }
  }

  function art(at, r) {
    const texts = paper ? ['유성펜', '사인펜', '기록장', '공책', '정리함', '수납함']
      : ['얼큰라면', '쫄깃면', '저지방 우유', '우유', '손두부', '두부', '사과', '햇사과', '우리쌀', '쌀', '계란', '달걀'];
    for (let i = 0; i < texts.length; i++) {
      const a = palettes[i], b = palettes[(i + 5) % palettes.length];
      if (paper) {
        at(...wrap(i), boxArt(texts[i], a, b, ['#fbce74', cream, b], r));
      } else if (i < 2) {
        at(...wrap(i), bagArt(texts[i], a, b, ['#fcd169', '#f89d39', '#d26a2c'], r));
      } else if (i !== 6 && i !== 7) {
        at(...wrap(i), wrapArt(texts[i], a, '#f9f8ed'));
      }
    }
    kind.forEach((label, i) => {
      at(...labels[i], sign(label, accent));
      const n = opt.stock?.[i]?.[1]?.[0]?.[1];
      at(...ticket(i), (g, w, h) => {
        g.fillStyle = paper ? '#fff5dc' : '#ffdf69'; g.fillRect(0, 0, w, h);
        words(g, n ? n.toLocaleString('ko-KR') + '원' : label, w * .5, h * .55, .93 * w, .68 * h, '#341f19');
      });
    });
    for (const i of [0, 1]) at(...posters[i], (g, w, h) => {
      const ink = i ? '#204f5c' : '#a52e28';
      g.fillStyle = i ? '#f6e7c0' : '#f9d458'; g.fillRect(0, 0, w, h);
      g.fillStyle = ink; g.fillRect(0, 0, w, h * .23);
      words(g, (paper ? ['필기구', '공책'] : ['봉지라면', '우리 쌀'])[i], w / 2, h * .122, w * .8, h * .139, '#fff');
      g.save(); g.translate(w * .5, h * .62); g.rotate(-.18);
      if (paper && !i) {
        for (let j = 0; j < 5; j++) {
          const x = (.12 * j - .28) * w;
          g.fillStyle = palettes[j]; g.fillRect(x, -.24 * h, .094 * w, h * .47);
          g.fillStyle = '#fff9ed'; g.fillRect(x, -.13 * h, .094 * w, h * .04);
          g.fillStyle = '#393334'; g.fillRect(x + .033 * w, .23 * h, .028 * w, h * .052);
        }
      } else {
        g.translate(-.23 * w, -.24 * h);
        const pack = paper ? boxArt('기록장', '#416679', '#3c364a', ['#f5db8b', '#ddd', '#d65547'], r)
          : i ? wrapArt('10 kg', '#1e6a57', '#fffbe2') : bagArt('얼큰라면', '#c73122', '#eba451', ['#fff3cd', '#f67731', '#db382a'], r);
        pack(g, .46 * w, .48 * h);
      }
      g.restore();
    });
    at(...mast, sign(name, accent)); at(...screen, screenArt); at(...hands, clockArt);
  }
  return settle(direction, { kit, art, W, D, H, solid, seats: [], spots, cast, shelves, counter, c1: accent, till });
}
