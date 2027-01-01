import { sheet } from './shapes.js';
import { batch } from './gocheok-mesh.js';
import { panels, scale, point, TIERS, levels, gap, wallTop, DECK, N, lifts } from './gocheok-plan.js';
import { signage } from './gocheok-signs.js';

const steel = '#afb8c1',
  rail = '#bac4cf',
  yellow = '#f8cd4c',
  pad = '#133253';
const { ceil, sin, cos, abs } = Math;

// The treads, the ends of the seat rows and the walking surface all follow
// the same section rays. The 2F entrance cuts through the two rear banks.
export function buildStands(T, group) {
  const B = batch(T),
    concrete = batch(T),
    boards = signage(T),
    { sign } = boards;
  for (const p of panels) {
    const at = (t, d, y) => point(p, t, d, y),
      W = (d) => p.length * scale(d);
    const strip = (d, D, y, color, light, a = 0, b = 1, u = a, v = b) =>
      B.quad(at(a, d, y), at(b, d, y), at(v, D, y), at(u, D, y), color, null, light);
    const wall = (d, y, h, color, light, a = 0, b = 1) => B.wall(at(a, d, y), at(b, d, y), h, color, null, light);
    const cut = p.i === 0 ? 1 : p.i === N - 1 ? -1 : 0;
    const ends = (d, w) => [cut === 1 ? w / W(d) : 0, cut === -1 ? 1 - w / W(d) : 1];
    const across = (d, y, r, color, a = 0, b = 1) => B.beam(at(a, d, y), at(b, d, y), r, color);
    const guard = (d, y, a, b, h) => {
      const n = ceil((W(d) * (b - a)) / 1.58);
      for (let j = 0; j <= n; j++) {
        const t = a + ((b - a) * j) / n;
        B.beam(at(t, d, y), at(t, d, y + h), 0.045, rail);
      }
      for (const k of [0.12, 0.55, 1]) across(d, y + h * k, k === 1 ? 0.054 : 0.03, steel, a, b);
    };
    const top = wallTop(p),
      [l, r] = ends(0, 1.76);
    if (p.dugout) {
      wall(1.28, 0, top, '#122339', [0.27, 0.27, 1, 1]);
      strip(0, 1.3, top - 0.41, '#3e4c63');
      for (const a of [0, 1]) B.wall(at(a, 0, 0), at(a, 1.3, 0), top, '#313c50');
      for (const h of [0.45, 1.76]) strip(0.76, 1.25, h, '#a6b1b1');
      wall(0.74, 0.26, 0.19, '#4f616c');
      wall(0, -0.01, 0.59, pad);
      for (let j = 0; j < 9; j++) {
        const a = j / 9 + 0.003,
          b = (j + 1) / 9 - 0.003;
        wall(1.24, 0.53, 1.07, '#314e71', [0.38, 0.38, 1, 1], a, b);
        wall(1.24, 1.89, 0.21, '#687b8b', 1, a, b);
        wall(0.75, 2.24, 0.042, '#e1e8e9', 1, a + 0.02, b - 0.02);
        strip(0.64, 1.06, 0.49, '#af714e', 1, a, b);
        across(0.72, 0.47, 0.064, '#814930', a, b);
      }
      for (let j = 0; j <= 7; j++) {
        B.beam(at(j / 7, 0, 0.4), at(j / 7, 0, 1.08), 0.054, steel);
        B.beam(at(j / 7, 0, 1.08), at(j / 7, 0, top), 0.021, '#5f7075');
      }
      across(0, 1.09, 0.117, pad);
      wall(0, top - 0.42, 0.42, pad);
      sign(p.i < 8 ? 'third' : 'first', at(0.18, -0.035, top - 0.385), at(0.82, -0.035, top - 0.385), 0.35);
    } else {
      const n = ceil(((r - l) * p.length) / 1.08);
      wall(0, -0.05, top + 0.05, '#112438', 1, l, r);
      for (let j = 0; j < n; j++) {
        const t = l + ((r - l) * j) / n;
        wall(-0.045, 0.015, top - 0.04, pad, [0.46, 0.43, 1.24, 1.12], t, t + (r - l) / n - 0.001);
      }
      const name = p.eye ? '122' : p.section === 8 ? '99' : ['home', 'seoul', 'ball', 'sky', 'city', 'zone'][p.i % 6];
      const mid = (l + r) / 2,
        width = (r - l) * (p.eye || p.section === 8 ? 0.23 : 0.41);
      sign(name, at(mid - width, -0.073, top * 0.25), at(mid + width, -0.073, top * 0.25), top * 0.48);
    }
    across(-0.045, top, 0.086, p.out ? yellow : pad, l, r);
    strip(0, 1.5, top, '#42546a', 1, l, r, ...ends(1.5, 1.76));
    wall(1.5, top, 0.18, '#6b737c', 1, ...ends(1.5, 1.76));
    if (p.eye) {
      wall(1.48, top, 12.4, '#0c1d2a', [0.76, 0.76, 1, 1]);
      strip(1.48, 27, 16.38, '#1f2c38');
      const t = p.i === 13 ? 0 : 1;
      B.wall(at(t, 1.48, top), at(t, 27, top), 12.4, '#142137');
    } else {
      for (let k = 0; k < (p.upper ? 4 : 2); k++) {
        const { d, rows, top: y } = TIERS[k],
          f = levels(p, k),
          light = k === 1 && p.upper ? 0.62 : 1;
        const end = [17.5, 27, 25, 36.6][k],
          g = k === 1 ? 4.57 : 0;
        for (let j = 0; j < rows; j++) {
          const h = f(j),
            rise = f(j + 1) - h,
            a = d + j;
          const [u, v] = ends(a, g),
            [U, V] = ends(a + 1, g);
          // Footwell, contact shadow under each bank, and bounce from the riser.
          const span = (d, w) => [(cut === 1 && g ? g : w) / W(d), 1 - (cut === -1 && g ? g : w) / W(d)];
          const [l, r] = span(a, 1.12),
            [L, R] = span(a + 1, 1.12);
          strip(
            a,
            a + 1,
            h,
            '#8d9190',
            [0.78, 0.78, 0.35, 0.35].map((v) => v * light),
            u,
            l,
            U,
            L,
          );
          strip(
            a,
            a + 1,
            h,
            '#8d9190',
            [0.78, 0.78, 0.35, 0.35].map((v) => v * light),
            r,
            v,
            R,
            V,
          );
          const bands = [
            [0, 0.97],
            [0.24, 0.64],
            [0.52, 0.18],
            [0.76, 0.12],
            [1, 0.24],
          ];
          for (let n = 1; n < bands.length; n++) {
            const [b, k] = bands[n - 1],
              [c, m] = bands[n];
            concrete.quad(
              at(span(a + b, 1.12)[0], a + b, h),
              at(span(a + b, 1.12)[1], a + b, h),
              at(span(a + c, 1.12)[1], a + c, h),
              at(span(a + c, 1.12)[0], a + c, h),
              '#a3a8ac',
              [0, b, W(a) / 2, c],
              [k * light, k * light, m * light, m * light],
            );
          }
          wall(
            a + 1,
            h,
            rise,
            '#7c8185',
            [0.33, 0.33, 0.89, 0.89].map((v) => v * light),
            ...ends(a + 1, g),
          );
          for (const side of [0, 1]) {
            const w = gap(p, k, side);
            if (w > 4) {
              const edge = (b) => (side ? 1 - g / W(b) : g / W(b));
              B.wall(at(edge(a), a, DECK), at(edge(a + 1), a + 1, DECK), f(j + 1) - DECK, '#414d65');
              continue;
            }
            const span = (b) => (side ? [1 - w / W(b), 1] : [0, w / W(b)]);
            const steps = ceil(rise / 0.235);
            for (let n = 0; n < steps; n++) {
              const lo = a + n / steps,
                hi = a + (n + 1) / steps,
                b = h + (n * rise) / steps + 0.004;
              if (n) {
                strip(lo, hi, b, '#a4aaad', [1, 1, 0.61, 0.61], ...span(lo), ...span(hi));
                wall(lo, b - rise / steps, rise / steps, '#606974', light, ...span(lo));
              }
              strip(lo, lo + 0.048, b + 0.006, '#dfbf5b', light, ...span(lo), ...span(lo + 0.048));
            }
            if (!(j % 3)) {
              const t = side ? 1 - (w - 0.16) / W(a + 1) : (w - 0.16) / W(a + 1);
              wall(a + 0.977, h + rise - 0.116, 0.048, '#fff7c4', 1, t - 0.065 / W(a), t + 0.065 / W(a));
            }
          }
        }
        const [u, v] = ends(d + rows, g),
          [U, V] = ends(end, g);
        const bright = k === 0 && p.upper ? 0.81 : light;
        concrete.quad(
          at(u, d + rows, y),
          at(v, d + rows, y),
          at(V, end, y),
          at(U, end, y),
          '#969fa5',
          [0, 0, W(end) * 0.51, (end - d - rows) * 0.5],
          [bright, bright, 0.44 * light, 0.44 * light],
        );
        for (const side of [0, 1]) {
          const w = gap(p, k, side);
          if (w > 4) continue;
          const inset = w === 1.85 ? 1.73 : 0.29;
          const edge = (a, h) => at(side ? 1 - inset / W(a) : inset / W(a), a, h);
          for (let j = 0; j <= rows; j += 2) B.beam(edge(d + j, f(j)), edge(d + j, f(j) + 0.87), 0.036, steel, 6);
          B.beam(edge(d, f(0) + 0.87), edge(d + rows, f(rows) + 0.87), 0.042, rail, 6);
        }
        if (k === 0 || k === 2) {
          const a = gap(p, k, false) / W(d),
            b = 1 - gap(p, k, true) / W(d);
          guard(d + rows + 0.05, y, a, b, 0.9);
          const id = p.i < 8 ? p.i : 27 - p.i + 8;
          if (p.upper) {
            const n = 's' + (id + (k === 2 ? 16 : 0)),
              left = a + 0.031,
              right = left + 1.07 / W(d + rows);
            sign(n, at(left, d + rows - 0.018, y + 0.19), at(right, d + rows - 0.018, y + 0.19), 0.54);
            sign(n, at(right, d + rows + 0.107, y + 0.19), at(left, d + rows + 0.107, y + 0.19), 0.54);
          }
        }
      }
      // Close changes of height at the ends of the dugouts and outfield.
      const q = panels[(p.i + 1) % N];
      if (wallTop(q) !== top) {
        B.quad(at(1, 0, 0), at(1, 1.5, 0), at(1, 1.5, 4.18), at(1, 0, 4.18), pad);
        B.quad(at(1, 1.5, 1.74), at(1, 13.5, DECK), at(1, 13.5, DECK + 0.06), at(1, 1.5, 4.18), '#606c7b');
      }
    }
    if (p.upper) {
      // Shadowed underside, club windows, thin LED fascia and concrete lip.
      wall(27, TIERS[1].top, 6, '#2a394b', 1, ...ends(27, 4.57));
      strip(13.52, 27, 12.46, '#46505b', [1, 1, 0.29, 0.29]);
      for (let j = 0; j < 6; j++) {
        B.beam(at(j / 6, 13.52, 12.35), at(j / 6, 27, 12.35), 0.18, '#525e70');
        B.beam(at(j / 6, 14.25, 12.26), at(j / 6 + 0.092, 14.25, 12.26), 0.061, '#fff6dc');
      }
      wall(13.52, 12.45, 3.57, '#25334a');
      const n = ceil(W(13.52) / 2.1);
      for (let j = 0; j < n; j++) {
        const a = j / n + 0.003,
          b = (j + 1) / n - 0.003;
        wall(13.5, 12.69, 1.55, j % 5 === 1 ? '#6f7985' : '#698899', [0.21, 0.27, 0.81, 0.85], a, b);
        wall(13.48, 14.04, 0.052, '#ffedc7', 1, a + 0.012, b - 0.012);
      }
      wall(13.46, 14.43, 1.46, '#dae2de');
      sign(p.gate ? 'welcome' : p.section % 2 ? 'deck' : 'home', at(0.01, 13.43, 14.55), at(0.99, 13.43, 14.55), 1.21);
      strip(13.46, 14.5, 16, '#878e96');
      guard(13.63, 16, 0, 1, 1.06);
      wall(36.6, 27.1, 8, '#536379', [0.32, 0.32, 0.86, 0.86]);
      for (let j = 0; j < 9; j++) {
        wall(36.56, 27.65, 4.3, '#24394e', [0.61, 0.61, 1, 1], j / 9 + 0.003, (j + 1) / 9 - 0.003);
        wall(36.53, 31.38, 0.19, '#94adbb', 1, j / 9 + 0.012, (j + 1) / 9 - 0.012);
      }
      if (p.section === 7) {
        const t = p.i === 7 ? 1 : 0;
        B.quad(at(t, 13.5, 12.46), at(t, 36.6, 12.46), at(t, 36.6, 27.1), at(t, 13.5, 16), '#273652');
        B.wall(at(t, 13.5, 12.45), at(t, 27, 12.45), 3.55, '#202d42');
        for (const k of [2, 3]) {
          const { d, rows } = TIERS[k],
            f = levels(p, k);
          for (let j = 0; j <= rows; j++) B.beam(at(t, d + j, f(j)), at(t, d + j, f(j) + 1), 0.05, rail);
          B.beam(at(t, d, f(0) + 1), at(t, d + rows, f(rows) + 1), 0.06, rail);
        }
      }
    } else {
      wall(27, TIERS[1].top, 25, '#495568', [0.28, 0.28, 1, 1]);
      for (let j = 0; j < 13; j++)
        wall(26.96, 13, 17.3, j % 2 ? '#42546a' : '#394b60', [0.49, 0.49, 1, 1], j / 13 + 0.002, (j + 1) / 13 - 0.002);
      for (const h of [14, 24, 31]) across(26.9, h, 0.22, '#6a7884');
      if (p.section === 11) {
        const [x, , z] = at(0.5, 23, 0),
          w = 23.2,
          y = 14.2;
        for (const t of [0.15, 0.38, 0.62, 0.85]) B.beam(at(t, 23, TIERS[1].top), at(t, 23, y), 0.35, steel);
        B.box(x, y, z, w + 1.12, 12.85, 1.54, '#141e2e', p.yaw);
        const corner = (s) => [x + (s * cos(p.yaw) * w) / 2 + 0.85 * sin(p.yaw), y + 0.6, z - (s * sin(p.yaw) * w) / 2 + 0.85 * cos(p.yaw)];
        sign(p.i === 11 ? 'score' : 'dome', corner(-1), corner(1), 11.6);
      }
    }
  }
  const map = sheet(T, 256, 256, (c, w, h) => {
    const image = c.getImageData(0, 0, w, h),
      a = image.data;
    let seed = 125234;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = (j * w + i) * 4;
        seed = Math.imul(seed, 16807) >>> 0;
        const v = i % 128 === 0 || j % 128 === 0 ? 162 : 225 + (seed >>> 27) + 5 * sin(i * 0.14 + j * 0.05) * cos(j * 0.12);
        a[k] = a[k + 1] = a[k + 2] = v;
        a[k + 3] = 255;
      }
    c.putImageData(image, 0, 0);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  gate(B, sign, concrete);
  group.add(concrete.mesh('gocheok-concrete', map));

  backstop(T, group, B);
  group.add(B.mesh('gocheok-grandstand'), boards.mesh());
}

function gate(B, sign, concrete) {
  const y = DECK;
  // Open field stair down through the backstop.
  for (let j = 0; j < 10; j++) {
    const z = -13.25 - j * 0.325,
      h = (j + 1) * 0.174;
    B.box(0, h - 0.176, z - 0.1625, 3.54, 0.176, 0.337, '#8a9297');
    B.box(0, h + 0.002, z - 0.03, 3.54, 0.007, 0.056, yellow);
  }
  for (const s of [-1, 1]) {
    const x = s * 1.68;
    for (let i = 0; i <= 5; i++) B.beam([x, i * 0.348, -13.25 - i * 0.65], [x, i * 0.348 + 1, -13.25 - i * 0.65], 0.043, steel);
    B.beam([x, 1, -13.25], [x, 2.74, -16.5], 0.057, rail, 6);
    B.box(s * 1.78, 0, -15.7, 0.12, 1.7, 1.66, pad);
    B.box(s * 4.53, y, -37.68, 0.18, 4.72, 10.42, '#525e73');
    B.wall([s * 4.425, y, -42.83], [s * 4.425, y, -32.49], 4.6, '#87929c', [0.24, 0.32, 0.83, 0.71]);
    B.box(s * 4.39, y + 3.96, -37.68, 0.1, 0.055, 10.33, '#ffeeca');
    B.box(s * 4.4, y, -37.68, 0.14, 0.27, 10.42, navy);
    B.box(s * 4.4, y + 1.1, -37.68, 0.13, 0.15, 10.42, '#a3254c');
    for (let i = 0; i < 7; i++) {
      B.box(s * 4.42, y, -33 - i * 1.5, 0.08, 4.63, 0.032, '#364359');
      B.box(s * 2.72, y + 4.51, -33.2 - i * 1.5, 0.21, 0.05, 1.31, '#ffeccf');
    }
    B.box(s * 1.93, y + 0.01, -37.7, 0.065, 0.012, 10.2, yellow);
    B.box(s * 1.9, y + 0.01, -30.5, 0.065, 0.012, 4.2, yellow);
    B.box(s * 1.83, y, -42.71, 3.44, 3.06, 0.14, '#27384a');
    for (let i = 0; i < 2; i++) {
      const t = s * (0.96 + 1.71 * i);
      B.box(t, y + 0.25, -42.58, 1.59, 2.72, 0.07, '#7996a6');
      B.box(t, y + 0.99, -42.5, 1.62, 0.12, 0.064, steel);
      B.box(t - 0.55 * s, y + 0.87, -42.42, 0.046, 0.72, 0.09, rail);
    }
  }
  for (let j = 0; j < 10; j++) {
    const x = (j - 5) * 0.9;
    const light = (i) => 0.42 + 0.38 * cos(i * 0.31) + 0.24 * sin(i * 0.81) ** 2;
    concrete.quad(
      [x, y - 0.007, -43],
      [x + 0.9, y - 0.007, -43],
      [x + 0.9, y - 0.007, -32],
      [x, y - 0.007, -32],
      '#8998a5',
      [j * 0.45, 0, (j + 1) * 0.45, 5.5],
      [0.7 * light(j - 5), 0.7 * light(j - 4), light(j - 4), light(j - 5)],
    );
  }
  B.box(0, y + 4.59, -37.68, 8.96, 0.14, 10.51, '#384655');
  B.box(0, y, -42.94, 9, 4.75, 0.25, '#405065');
  sign('exit', [-3.42, y + 3.24, -42.7], [3.42, y + 3.24, -42.7], 1.02);
  sign('field', [3.8, y + 3.41, -32.65], [-3.8, y + 3.41, -32.65], 1.16);
  sign('exit', [-3.78, y + 3.41, -32.54], [3.78, y + 3.41, -32.54], 1.16);
  for (const { x } of lifts)
    for (const up of [false, true]) {
      const h = up ? 20.8 : y,
        a = up ? -39.06 : -31.56;
      B.box(x, h, a - 0.72, 2.92, up ? 3.85 : 4.59, 1.95, '#22334c');
      B.box(x, h + 3.14, a + 0.28, 2.91, 0.055, 0.04, '#fff4ce');
      for (let j = 0; j < 6; j++) B.box(x, h + 3.26 + j * 0.085, a + 0.28, 2.61, 0.035, 0.04, '#101f2e');
      for (const s of [-1, 1]) {
        B.box(x + s * 0.56, h + 0.05, a + 0.27, 1.09, 2.38, 0.08, '#8792a0');
        B.wall([x + s * 0.026, h + 0.05, a + 0.313], [x + s * 1.096, h + 0.05, a + 0.313], 2.38, '#b0bcc5', [0.51, 0.38, 0.93, 0.81]);
        B.box(x + s * 1.13, h, a + 0.31, 0.046, 2.46, 0.079, '#c1cbd0');
      }
      B.box(x, h + 0.016, a + 0.41, 2.29, 0.018, 0.28, '#c3ccce');
      B.box(x + 1.24, h + 1.1, a + 0.28, 0.17, 0.29, 0.1, '#fff09a');
      sign(up ? 'down' : 'up', [x - 1.39, h + 2.51, a + 0.3], [x + 1.39, h + 2.51, a + 0.3], 0.52);
    }
}
const navy = '#19293e';

// Dark braided nylon. Mipmaps average the filaments into a soft veil at a
// distance. Leave the bottom of the backstop open over the tour staircase.
function backstop(T, group, B) {
  const net = batch(T);
  const map = sheet(T, 128, 128, (c, w, h) => {
    c.strokeStyle = '#101927';
    c.lineWidth = 1.1;
    for (let i = 0; i <= 4; i++) {
      c.beginPath();
      c.moveTo(i * 32, 0);
      c.lineTo(i * 32, h);
      c.moveTo(0, i * 32);
      c.lineTo(w, i * 32);
      c.stroke();
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  for (const p of panels) {
    if (p.section > 5) continue;
    const at = (t, y) => point(p, t, 0.12, y);
    const panel = (l, r, h) => {
      if (r === l) return;
      const top = 11.85;
      net.wall(at(l, h), at(r, h), top - h, '#182331', [0, 0, (p.length * (r - l)) / 0.32, (top - h) / 0.32]);
    };
    const t = 1.79 / p.length,
      l = p.i === 0 ? t : 0,
      r = p.i === 27 ? 1 - t : 1;
    panel(l, r, wallTop(p));
    panel(0, l, 4.25);
    panel(r, 1, 4.25);
    B.beam(at(0, 11.85), at(1, 11.85), 0.026, '#485564');
    if (!p.i) continue;
    B.beam(at(0, 1.55), at(0, 11.88), 0.047, '#46545c', 6);
    B.beam(at(0, 11.88), point(p, 0, 13.54, 15.6), 0.016, '#57606d');
  }
  const m = net.mesh('gocheok-backstop', map);
  Object.assign(m.material, { transparent: true, opacity: 0.54, depthWrite: false });
  group.add(m);
}
