// Three building sites of Jongno 3-ga that had old houses on the map: the block east of Seun Sangga, across from Jongmyo, the block of the former
//   cinema on Donhwamun-ro, and a row at Cheonggyecheon. Hoarding stands round each of them, with its gates.
//   MEASURED: the outlines of the first two (construction areas of OpenStreetMap through Overture Maps 2026-12-16.0, ODbL) and that the houses are gone
//     (scripts/lib/seoul-new-estates.json). SEEN by eye in road view of Kakao Map, June/July 2026, nothing stored: the sheet printed like a palace wall under a band
//     of roof tiles, white ribbed sheets, the painted royal procession, navy gates, black and yellow kerbs, red silos behind the wall.
//   ESTIMATED: every height and size, the places of gates and silos to a few metres, the order of the painted figures. Company names and slogans are left out.
//   Drawing: two meshes (east and west of Seun Sangga), +1 draw call and a shadow each within SHOW metres of their middle, the fine parts within NEAR.
import { createSite, rnd } from './site-kit.js';

export const SHOW = 420, NEAR = 230, STEP = 6;
// style of each side, from corner i to corner i + 1. The outline of the first runs over the pavement of the game's streets: its corner and its south side are moved in by 4 to 7 m
export const SITES = [
  { id: 'jongmyo-front', h: 5, inset: 1.4, gates: [[1649, -262], [1690, -268], [1735, -378]],
    ring: [[1531, -435], [1680, -444.5], [1686, -442], [1693, -437], [1724, -410], [1735.5, -399], [1743, -358], [1746.5, -296], [1745, -290], [1741, -285.5], [1736, -283], [1551.5, -259.5]],
    sides: ['palace', 'palace', 'palace', 'palace', 'palace', 'palace', 'palace', 'palace', 'ribbed', 'ribbed', 'ribbed', 'ribbed'] },
  { id: 'cinema', h: 6.6, inset: .6, gates: [[1215, -321], [1250, -340]], silos: [[1205, -326], [1208.6, -326.3], [1212.2, -326.6], [1215.8, -326.8]],
    ring: [[1206, -386], [1228, -386], [1249, -384.5], [1248.6, -353], [1249, -340], [1248, -326], [1246, -314], [1206, -313], [1191, -321], [1194, -365], [1199.5, -372]],
    sides: Array(11).fill('procession') },
  { id: 'gwansu', h: 3.4, inset: .2, gates: [[1079, -217]], through: true,
    ring: [[1030, -230], [1031, -214.2], [1035.4, -212.6], [1042, -212], [1064, -215], [1077, -217], [1106, -218.4], [1105.2, -227.8]], open: true, sides: Array(7).fill('plain') },
];
const STONE = [0xb9b8b4, 0xc2c1bd, 0xb1b0ad], JOINT = 0xdad9d5, TILE = 0x5a5f6c, TILE2 = 0x474b57, NET = 0x8fa5b8, POST = 0x6a6e74, WHITE = 0xcfd1d1, PLAIN = 0xa4a9ac, RIB = 0xb6b9bb, NAVY = 0x36445c, SKY = 0xb9bfae, GREEN = 0x7b8168, ROBE = [0x7c2f38, 0x86343a, 0x6f2a33], TEAL = 0x3f6a5c, SKIN = 0xc99b7c, HAT = 0x2a2426, HORSE = 0x8a6a58, RED = 0xa8382e, POLE = 0x8c5a4c;

export const area2 = P => P.reduce((s, [x, z], i) => { const [u, v] = P[(i + 1) % P.length]; return s + x * v - u * z; }, 0);
/** Sides moved inwards, cut into pieces: { a, b, u: along, n: outward normal, style, s: metres from the corner, gate } */
export function pieces(site) {
  const { ring: R, inset: d, open } = site, n = R.length, turn = Math.sign(area2(R));
  const dir = i => { const [a, b] = [R[(i + n) % n], R[(i + 1 + n) % n]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const out = i => { const [x, z] = dir(i); return [z * turn, -x * turn]; };
  // a corner moves along the middle of its two sides' normals
  const corner = i => { const p = R[(i + n) % n], [a, b] = open && i === 0 ? [out(0), out(0)] : open && i === n - 1 ? [out(n - 2), out(n - 2)] : [out(i - 1), out(i)], k = 1 + a[0] * b[0] + a[1] * b[1]; return [p[0] - (a[0] + b[0]) * d / k, p[1] - (a[1] + b[1]) * d / k]; };
  const list = [];
  for (let i = 0; i < (open ? n - 1 : n); i++) {
    const a = corner(i), b = corner(i + 1 === n && !open ? 0 : i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / STEP)), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = [u[1] * turn, -u[0] * turn];
    for (let k = 0; k < m; k++) {
      const at = t => [a[0] + u[0] * l * t / m, a[1] + u[1] * l * t / m], c = at(k + .5);
      list.push({ a: at(k), b: at(k + 1), c, len: l / m, n: o, style: site.sides[i], s: l * k / m, side: i });
    }
  }
  for (const g of site.gates) { let best = null, far = 14; for (const p of list) { const q = Math.hypot(p.c[0] - g[0], p.c[1] - g[1]); if (q < far) { far = q; best = p; } } if (best) best.gate = true; }
  return list;
}

// one painted figure of the procession, 1.75 m tall, flat on the sheet. Own simple drawing
function figure(K, x, y, z, i, seed) {
  const robe = ROBE[i % 3], q = (a, b, c, d, col) => K.quad([x + a[0], y + a[1], z], [x + b[0], y + b[1], z], [x + c[0], y + c[1], z], [x + d[0], y + d[1], z], col, 0, [0, 0, 1]);
  const r = (x0, x1, y0, y1, col) => q([x0, y0], [x1, y0], [x1, y1], [x0, y1], col), kind = Math.floor(rnd(seed, i) * 6);
  if (kind === 5) { // on horseback
    q([-.72, .72], [.5, .68], [.62, 1.12], [-.66, 1.14], HORSE); q([.36, .8], [.62, .86], [.92, 1.5], [.7, 1.56], HORSE); q([.72, 1.3], [1.12, 1.16], [1.14, 1.32], [.76, 1.58], HORSE); q([-.98, .5], [-.86, .5], [-.62, 1.12], [-.72, 1.12], HAT);
    for (const [l, t] of [[-.6, -.16], [-.5, .1], [.3, -.12], [.38, .22]]) q([l + t, .04], [l + t + .09, .04], [l + .16, .76], [l - .02, .76], HORSE);
    q([-.26, .95], [.24, .95], [.14, 1.62], [-.14, 1.62], TEAL); r(-.1, .1, 1.62, 1.84, SKIN); q([-.2, 1.84], [.2, 1.84], [.08, 2.04], [-.08, 2.04], HAT); return;
  }
  r(-.16, -.04, .02, .3, HAT); r(.05, .17, .02, .3, HAT);
  q([-.32, .26], [.32, .26], [.17, 1.36], [-.17, 1.36], robe); q([.02, .86], [.4, .92], [.36, 1.12], [.06, 1.2], ROBE[(i + 1) % 3]);
  r(-.1, .1, 1.36, 1.6, SKIN); q([-.24, 1.58], [.24, 1.58], [.09, 1.76], [-.09, 1.76], HAT);
  r(.35, .39, .8, 3.1, POLE);
  if (kind < 2) q([.39, 2.5], [1.1, 2.42], [1.18, 3], [.39, 3.08], kind ? RED : 0xc9a59a);
  else if (kind === 2) { q([.2, 3.08], [.54, 3.08], [.6, 3.5], [.14, 3.5], 0xd9c6b4); q([.14, 3.5], [.6, 3.5], [.5, 3.78], [.24, 3.78], 0xd9c6b4); }
  else if (kind === 3) { r(.1, .64, 2.9, 3.6, RED); r(.2, .54, 3.6, 3.7, HAT); }
  else for (let k = 0; k < 4; k++) q([.18, 2.5 + k * .3], [.56, 2.5 + k * .3], [.48, 2.66 + k * .3], [.26, 2.66 + k * .3], k & 1 ? HAT : RED);
}

function gate(K, w, h) {
  K.box(0, h - .75, .02, w, .75, .3, WHITE); for (const s of [-1, 1]) K.box(s * (w / 2 - .12), -.6, 0, .24, h + .5, .24, POST);
  K.box(0, -.5, 0, w - .4, 2.9, .08, NAVY); K.box(0, 2.4, 0, w - .4, h - 3.15, .06, SKY);
  K.near(() => { for (let a = -w / 2 + .3; a < w / 2 - .2; a += .5) K.box(a, .08, .07, .05, h - .84, .05, 0x2c3850, { skip: 'btn' }); });
}

export function* build(K, { ground }, sites = SITES) {
  for (const site of sites) {
    const list = pieces(site), h = site.h;
    for (const [i, p] of list.entries()) {
      const g = [p.a, p.c, p.b].map(q => ground(...q)), y = Math.max(...g), low = Math.min(...g) - y - .4, w = p.len, yaw = Math.atan2(p.n[0], p.n[1]);
      K.at(p.c[0], y, p.c[1], yaw, () => {
        if (p.gate && site.through) { for (const s of [-1, 1]) K.box(s * (w / 2 - .1), low, 0, .2, h - low, .2, POST); return; } // an alley of the game comes out here: its gate stands open
        K.solid([[-w / 2, -.12], [w / 2, -.12], [w / 2, .12], [-w / 2, .12]], h);
        if (p.gate) return gate(K, w, Math.min(h, 5.2));
        const palace = p.style === 'palace', col = palace ? JOINT : p.style === 'plain' ? PLAIN : WHITE;
        K.box(0, low, 0, w + .02, h - low, .1, col);
        if (site.id === 'jongmyo-front') {
          K.quad([-w / 2, h, 0], [w / 2, h, 0], [w / 2, h + 1.5, 0], [-w / 2, h + 1.5, 0], NET); // net above the sheet
          K.near(() => { for (const s of [0, .5]) K.box(-w / 2 + s * w, h, .03, .07, 1.55, .07, POST); K.box(0, h + 1.5, .03, w, .05, .05, POST);
            // kerb of black and yellow blocks
            for (let a = 0, n = Math.round(w / .8); a < n; a++) K.box(-w / 2 + (a + .5) * w / n, -.05, .17, w / n, .23, .2, a & 1 ? 0x2b2b2a : 0xd6b02e, { skip: 'bnew' }); });
        }
        if (palace) {
          const top = h - 1; K.box(0, top + .12, .03, w, .88, .12, TILE); K.box(0, h, .02, w + .02, .1, .2, TILE2);
          K.near(() => {
            const n = Math.round(w / 1.25), b = w / n;
            for (let r = 0; r * .74 + .5 < top; r++) for (let a = 0; a < n; a++) { const u = -w / 2 + (a + .5) * b, k = Math.floor(rnd(i * 7 + a, r) * 3), v = .1 + r * .74, e = (rnd(a, i + r * 3) - .5) * .08; K.quad([u - b / 2 + .05, v, .056], [u + b / 2 - .05 + e, v, .056], [u + b / 2 - .05 + e, v + .65, .056], [u - b / 2 + .05, v + .65, .056], STONE[k], 0, [0, 0, 1]); }
            // round ends of the roof tiles
            for (let a = 0, m = Math.round(w / .75); a < m; a++) { const u = -w / 2 + (a + .5) * w / m, q = .3; K.quad([u - q, top + .2, .095], [u - q * .6, top - .02, .095], [u + q * .6, top - .02, .095], [u + q, top + .2, .095], TILE, 0, [0, 0, 1]); K.quad([u - .09, top + .14, .1], [u, top + .05, .1], [u + .09, top + .14, .1], [u, top + .23, .1], 0x8b90a0, 0, [0, 0, 1]); K.quad([u - .04, top + .3, .1], [u + .04, top + .3, .1], [u + .04, h, .1], [u - .04, h, .1], TILE2, 0, [0, 0, 1]); }
          });
        } else if (p.style === 'procession') {
          K.quad([-w / 2, 0, .054], [w / 2, 0, .054], [w / 2, .5, .054], [-w / 2, .5, .054], GREEN, 0, [0, 0, 1]);
          K.near(() => { for (let k = 0, n = Math.max(1, Math.round(w / 2.1)); k < n; k++) figure(K, -w / 2 + (k + .5) * w / n, .3, .062, i * 3 + k, 31); });
        } else {
          const gap = p.style === 'plain' ? 2 : .9;
          K.near(() => { for (let a = 0, n = Math.round(w / gap); a < n; a++) K.box(-w / 2 + (a + .5) * w / n, low, .06, p.style === 'plain' ? .05 : .32, h - low, .04, p.style === 'plain' ? 0xa9adb0 : RIB, { skip: 'btn' }); });
          if (p.style === 'plain') K.box(0, -.05, .14, w, .14, .16, i & 1 ? 0xcf5a36 : 0x3f9468);
        }
      });
      if (i % 8 === 7) yield;
    }
    for (const [x, z] of site.silos || []) { const y = ground(x, z); K.cyl(x, y, z, 1.6, 8.6, 0xb8432f, { n: 12 }); for (const t of [2.6, 5.4]) K.lathe(x, z, [[1.65, y + t], [1.65, y + t + .12]], 0x8f3022, { n: 12 }); }
    yield;
  }
}

const place = (id, x, z, sites) => ({ id, x, z, show: SHOW, near: NEAR, shadow: false, build: (K, ctx) => build(K, ctx, sites), probes: sites.flatMap(s => [s.ring[0], s.ring[Math.floor(s.ring.length / 2)]]) });
export const PLACES = [place('jongno-hoarding-east', 1640, -350, SITES.slice(0, 1)), place('jongno-hoarding-west', 1160, -290, SITES.slice(1))];

export function createJongnoSites(_deps, scene) {
  const all = PLACES.map(p => createSite(scene, p)), tick = setInterval(() => { for (const p of all) p.update(); }, 500);
  return { get stats() { return all.map(p => p.stats); }, dispose() { clearInterval(tick); for (const p of all) p.dispose(); } };
}
