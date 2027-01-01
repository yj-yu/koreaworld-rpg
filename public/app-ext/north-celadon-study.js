// Deoksu 20. One model unit is 10 cm. The radial profile and all ornament
// are original drawings after the published object record and section.
const TAU = Math.PI * 2;
const W = 2048;
const SEGMENTS = 240;

function sequence(seed) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  };
}

function surface(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function ramp(x, a, b) {
  const v = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return v * v * (3 - 2 * v);
}

function fade(x, a, b, c, d) {
  return ramp(x, a, b) * ramp(x, d, c);
}

function gradient(g, stops) {
  const grad = g.createLinearGradient(0, stops[0][0], 0, stops.at(-1)[0]);
  for (const [v, tone] of stops) {
    grad.addColorStop((v - stops[0][0]) / (stops.at(-1)[0] - stops[0][0]), tone);
  }
  return grad;
}

function wash(g, x, y, width, height, tone) {
  for (const i of [x, x < width ? x + W : x - W]) {
    if (i + width < 0 || i - width > W) continue;
    g.save();
    g.translate(i, y);
    g.scale(width, height);
    const color = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    color.addColorStop(0, tone);
    color.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = color;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
}

// A rolled, tea-coloured mouth, smoky shoulder and green pools in the foot.
function glaze(g, rand) {
  g.fillStyle = gradient(g, [
    [0, '#698778'], [106, '#64766a'], [163, '#817e60'], [236, '#919379'],
    [285, '#a6a17e'], [320, '#989573'], [352, '#989366'], [390, '#8c9670'],
    [425, '#819274'], [524, '#80947d'], [610, '#83997e'], [756, '#8ba486'],
    [790, '#8da48d'], [804, '#4b8877'], [816, '#64a38a'], [820, '#9aa68b'],
    [845, '#699784'], [914, '#97ad93'], [990, '#97a58c'], [1141, '#8da58e'],
    [1277, '#829e8d'], [1375, '#79a090'], [1506, '#739c8f'], [1521, '#588d80'],
    [1538, '#8da69b'], [1547, '#659689'], [1560, '#aec2ad'], [1626, '#bbc1a8'],
    [1693, '#a1b39e'], [1710, '#528776'], [1749, '#8caa8c'], [1758, '#b4b691'], [1764, '#b98d62'],
    [1772, '#dbb382'], [1803, '#d8a775'], [1818, '#c8b898'], [1836, '#88b7a5'],
    [1915, '#80af95'], [1994, '#699a86'], [2011, '#4d947f'], [2023, '#86ad94'],
    [W, '#699b83'],
  ]);
  g.fillRect(0, 0, W, W);
  wash(g, 1253, 892, 756, 684, '#73533155');
  wash(g, 1668, 628, 260, 370, '#97683863');
  wash(g, 1530, 1312, 224, 485, '#51412746');
  wash(g, 525, 1160, 298, 223, '#87b3a460');
  wash(g, 980, 1675, 370, 210, '#93664562');
  for (let i = 0; i < 680; i++) {
    const bright = i % 3 === 0;
    wash(g, rand() * W, rand() * W, 12 + rand() * 83, 9 + rand() * 74,
      bright ? '#f8e6b420' : i % 3 === 1 ? '#39250e19' : '#24695816');
  }
  for (let i = 0; i < 8; i++) {
    const x = i * 256;
    wash(g, x, 1140, 31, 318, '#326d6180');
    wash(g, x, 1127, 9, 338, '#48817085');
    wash(g, x + 81, 1004, 59, 231, '#d2d1a929');
    wash(g, x, 362, 13, 37, '#37644d65');
    wash(g, x + 82, 1774, 143, 19, '#99502475');
  }
  for (let i = 0; i < 17; i++) {
    const x = 4 + i * (121 + rand() * 4);
    wash(g, x, 686, 54, 139, '#4327080a');
    for (let j = 0; j < 2; j++) {
      const y = 613 + rand() * 33;
      g.save();
      g.translate(x + j * 39, y);
      g.rotate(-.36 - rand() * .31);
      g.fillStyle = i % 3 ? '#5635083a' : '#7540031e';
      g.beginPath();
      g.ellipse(0, 0, 3 + rand() * 3, 16 + rand() * 13, 0, 0, TAU);
      g.fill();
      g.restore();
    }
  }
  // Two inlaid lines. The collar is a separate narrow bead in the profile.
  for (const [row, w] of [[573, 8.1], [595, 8.8], [820, 8]]) {
    g.fillStyle = row === 820 ? '#e1ddc9' : '#cdcfab';
    const wav = x => 1.7 * Math.sin(x * TAU * 5 / W) + 1.3 * Math.sin(x * TAU * 2 / W + row);
    g.beginPath();
    for (let x = 0; x <= W; x += 4) g.lineTo(x, row + wav(x) + rand());
    for (let x = W; x >= 0; x -= 4) g.lineTo(x, row + wav(x) + w + rand() * 1.8);
    g.fill();
  }
}

function inlay(g, rand) {
  const light = '#d6dcc3', cream = '#deddb8', jade = '#93a58c';
  const coal = '#303029', brown = '#393929';
  function line(path, width = 3, tone = coal) {
    g.strokeStyle = tone;
    g.lineWidth = width;
    g.stroke(new Path2D(path));
  }
  function fill(path, tone, edge, width = 1.7) {
    const p = new Path2D(path);
    g.fillStyle = tone;
    g.fill(p);
    if (edge) { g.lineWidth = width; g.strokeStyle = edge; g.stroke(p); }
  }
  function pathAt(x, y, angle, sx, sy, callback) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(sx, sy);
    callback();
    g.restore();
  }
  function oval(x, y, a, b, tone) {
    g.beginPath();
    g.ellipse(x, y, a, b, (rand() - .5) * .6, 0, TAU);
    g.fillStyle = tone;
    g.fill();
  }

  // Each curl is drawn with a comb of short white strokes on the inside.
  function shoulder(k) {
    pathAt(128 + 256 * k, 837, rand() * .045 - .024, 1, .96 + rand() * .06, () => {
      line('M-82 46L-129 79L-172 50 M-88 36L-130 62L-175 35', 4.7, cream);
      for (const sign of [-1, 1]) pathAt(0, 0, 0, sign, .97 + rand() * .07, () => {
        line('M0 10C33 -8 76 4 86 25C96 44 72 60 46 57Q36 79 0 84', 4.5, light);
        line('M0 22Q15 9 35 15C61 19 79 33 59 43Q44 48 27 41C32 52 24 66 1 68', 4.1, cream);
        line('M0 22C-4 38 30 37 31 28Q30 21 12 24 M30 42L13 32', 2.7, light);
        line('M25 15L22 23 M41 17L31 26 M54 22L35 30 M65 30L38 34 M63 40L34 37', 3.6, light);
        line('M24 55L11 42 M11 61L4 44', 3.1, light);
      });
    });
  }

  // A stem with cleft offshoots. The flowers are white clay and the leaves
  // and calyx are dark clay. Minor slips change the cut of each sprig.
  function leaf(x, y, angle, size, sign = 1, tone = coal) {
    pathAt(x, y, angle, size * sign, size * (.90 + rand() * .22), () => {
      fill('M0 0Q9 -7 18 -4L13 -2Q24 -2 31 7L28 12Q19 8 15 8L18 12Q11 9 0 0Z', tone);
    });
  }
  function split(x, y, angle, size, sign = 1) {
    pathAt(x, y, angle, size * sign, size, () => {
      line('M0 0Q12 -12 36 -9', 3.1);
      leaf(20, -8, -.51, .84);
      leaf(28, -10, .27, 1.06, 1, brown);
      leaf(30, -8, .78, .81);
    });
  }
  function shoot(x, y, angle, size, tone = light) {
    pathAt(x, y, angle, size, size, () => {
      fill('M-3 2Q-12 -2 -12 -10L-7 -7L-6 -15L-2 -12L1 -24L6 -15L12 -9L10 -3L3 2Z', tone);
      line('M-12 -5Q-7 5 0 4Q8 6 13 -6 M0 4L1 9', 2.9, brown);
    });
  }

  function peony(k) {
    // Curled base and top bud precede the overlapping bowl of petals.
    line(k === 0
      ? 'M13 361C23 380 58 354 34 338C13 322 -21 331 -21 298Q-22 280 -4 254Q5 239 2 201'
      : 'M15 366Q-21 369 7 345C30 327 -15 319 -4 298C9 269 48 281 19 254Q2 236 -2 205',
    3.1, brown);
    if (k === 0) {
      split(-20, 301, -.34, .97);
      split(-20, 300, -.12, .85, -1);
      leaf(-11, 263, .14, .93, -1);
    } else {
      line('M7 325C39 318 10 286 38 276 M16 325Q-3 313 -37 308', 2.7);
      leaf(18, 310, -.2, .85);
      leaf(18, 319, .3, 1.1, -1);
      shoot(39, 276, .47, .85);
      shoot(-37, 308, -.74, .76);
      leaf(17, 261, .25, .94);
    }
    line('M-2 215Q-19 193 -54 183 M-1 225Q22 203 55 187 M-7 218Q4 241 2 257 M-12 254Q9 244 -6 215', 3.5);
    split(-2, 251, -.192, 1.04);
    split(-1, 244, .205, .90, -1);
    split(40, 186, .08, .97);
    split(-45, 194, -.32, .92, -1);
    split(3, 146, -.69, 1.13);
    split(-3, 134, .33, 1.13, -1);
    line('M0 178C-11 156 6 153 -10 138L-15 132L-7 119L-13 108L-6 101L-12 93L-7 86L-4 72', 4);
    leaf(-10, 101, -.65, .85);
    leaf(-10, 98, .22, .74, -1);
    pathAt(-5, 73, (rand() - .5) * .42, 1, 1, () => {
      fill('M-18 -2Q-19 -24 -12 -20L-8 -27Q2 -27 3 -21Q15 -26 15 -18L20 -12L15 -3Q0 10 -18 -2Z', cream, jade);
      line('M-14 -16Q-3 -12 -4 -1 M9 -19L1 -9', 1.7, jade);
      line('M-22 -4Q-5 17 20 -6', 4.3, brown);
    });
    // The upper lobes and folded lower petals have a little celadon between them.
    const petals = [
      'M-12 186Q-42 174 -59 155L-47 154L-42 148L-26 152Q-25 141 -17 146L-10 139Q1 156 -12 186Z',
      'M5 181Q2 158 22 145L26 151L42 142L44 148L56 145L66 158Q54 179 5 181Z',
      'M-11 192Q-22 172 -2 145Q14 162 14 185L4 197Z',
      'M32 191Q38 170 68 166L64 172L71 177L65 182L71 185L53 197Z',
      'M-22 191Q-56 196 -66 171L-60 160Q-32 163 -22 191Z',
      'M-19 202Q-6 168 10 178Q26 180 33 199L6 210Z',
      'M-20 208L-56 196L-58 190L-68 185L-57 183Q-45 173 -36 180Z',
      'M0 217Q12 194 33 189L48 190Q58 186 68 194Q46 212 0 217Z',
      'M8 215Q-7 190 -30 191Q-43 191 -42 196L-57 199Q-43 212 8 215Z',
      'M-12 216L-42 207L-62 212L-58 220L-46 219L-49 229Q-20 228 -12 216Z',
      'M-6 217Q14 207 44 210L59 208L56 216L44 218L44 223Q21 235 -6 217Z',
      'M-12 211L13 222Q1 230 -15 229L-24 224Z',
    ];
    for (const [i, p] of petals.entries()) {
      fill(p, i % 3 === 0 ? light : i % 3 === 1 ? cream : '#cfd9b7', '#849c83', 2.5 + rand());
    }
    line('M-40 157L-25 174 M18 155Q21 161 31 165 M-27 191L-20 199 M49 195L43 201', 1.9, jade);
  }

  function chrysanthemum(k) {
    line('M35 368C-5 360 28 306 4 280C-16 261 -3 229 -12 201 M5 275C-32 268 -18 244 -46 235 M3 271Q29 257 36 228', 3.1, brown);
    leaf(13, 285, -.4, .91);
    leaf(11, 289, .30, .82, -1);
    leaf(21, 257, -.21, .86);
    leaf(-13, 262, .54, .9, -1, brown);
    shoot(-45, 239, -.63, .87);
    shoot(36, 227, .51, .80, cream);
    for (const s of [-1, 1]) {
      pathAt(0, 0, 0, s, .995 + rand() * .02, () => {
        line('M-3 163Q24 140 27 107L36 100L29 84L34 71', 3.6, brown);
        leaf(28, 109, -.78, .78);
        leaf(31, 91, -.76, .64);
        leaf(20, 126, .20, .64, -1);
        shoot(35, 73, .05 + rand() * .34, 1.03);
        split(2, 219, -.35, .94);
        leaf(29, 136, -.55, .78);
        leaf(43, 155, .12, 1.1);
        leaf(42, 173, .41, .88, 1, brown);
        leaf(37, 199, .44, .8, 1, brown);
      });
    }
    line('M-1 130L-5 117L-1 106L-6 95L1 85L-4 79L3 62L-5 53L0 37', 4);
    for (let j = 1; j < 5; j++) leaf(j % 2 ? 1 : -2, 35 + 17 * j, j % 2 === 0 ? .21 : -.92, .66, j % 2 ? -1 : 1);
    shoot(0, 40, -.09, 1.2, cream);
    pathAt(0, 168, .12 * k, 1, .94, () => {
      // The little fan blades stop at a green reserve with pale seeds.
      for (let j = 0; j < 18; j++) {
        pathAt(0, 0, j * TAU / 18 + rand() * .065, .91 + rand() * .21, .9 + rand() * .19, () => {
          fill('M-4 -24Q-11 -38 -8 -52L-3 -56L-1 -50L6 -54Q10 -39 4 -25Z',
            j % 2 ? light : cream, jade, 1.7);
          if (j % 3) line('M-1 -32L0 -46', 1.1, jade);
        });
      }
      oval(0, 0, 26, 27, cream);
      oval(0, -1, 23, 24, '#93ab93');
      oval(-2, 0, 3.8, 5, light);
      for (let j = 0; j < 6; j++) oval(14 * Math.cos(j * TAU / 6), 15 * Math.sin(j * TAU / 6) - 1, 3.2, 4.4, cream);
    });
  }

  // Reverse inlay. White slip fills the gaps between broad, dotted lotus
  // petals and narrow petals set over the eight grooves.
  function lotus(k) {
    pathAt(128 + k * 256, 1377, 0, 1, 1, () => {
      const margin = gradient(g, [[0, '#d9dcb9'], [82, '#c6d6b3'], [124, '#98b6a0']]);
      const ink = gradient(g, [[0, '#503e29'], [42, '#2e302b'], [122, '#344b3b']]);
      for (const s of [-1, 1]) pathAt(0, 0, 0, s, 1, () => {
        fill('M0 0Q102 7 128 -9L128 0C84 23 84 69 81 120L71 120C69 60 62 18 0 4Z', margin);
        line('M1 7C67 19 67 74 69 118', 5 + rand(), ink);
        line('M127 4C100 17 87 34 88 76', 4.3, ink);
        line('M0 3Q91 9 127 -7', 1.5, '#ae7856');
        line('M67 30L73 14L104 2 M73 14L74 62', 1.2, '#ac895f');
      });
      const offset = k % 3 ? 17 : -9;
      for (const [x, y] of [[5, 64], [3, 83], [-8, 102], [14, 103]]) {
        oval(offset + x, y, 13, 10.8, '#b5cdb8');
        oval(offset + x, y, 10.3, 8.1, '#77a18f');
        oval(offset + x, y, 4.8, 4.1, '#374839');
      }
    });
  }
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (let k = 0; k < 8; k++) {
    shoulder(k);
    pathAt(k * 256 + 126 + rand() * 6, 995, (rand() - .5) * .048,
      .96 + rand() * .08, .994 + rand() * .019,
      () => k % 2 ? chrysanthemum(k) : peony(k));
    lotus(k);
  }
  // Carry the two fine links between the first and last ruyi over the seam.
  line('M2048 916L2002 887 M2048 899L2001 872', 4.4, cream);
  g.restore();
}

// Hairlines branch on the turned lip and neck. The positions of individual
// cracks, abrasion and mottling are illustrative.
function firing(g, rand) {
  function hair(x, y, end, dx, opacity) {
    const n = Math.ceil((end - y) / 11);
    g.beginPath();
    g.moveTo(x, y);
    for (let j = 0; j < n; j++) {
      x += dx * 9 + (rand() - .5) * 8;
      y += 8 + rand() * 5;
      g.lineTo(x, y);
      if (j > 1 && rand() < .09) {
        const k = rand() > .44 ? 1 : -1;
        g.lineTo(x + 8 * k, y + 6);
        g.lineTo(x + (18 + rand() * 22) * k, y + 7 + rand() * 16);
        g.moveTo(x, y);
      }
    }
    g.strokeStyle = 'rgba(114,70,27,' + opacity + ')';
    g.lineWidth = .48 + rand() * 1.42;
    g.stroke();
    g.translate(1.4, .6);
    g.lineWidth = .8;
    g.strokeStyle = 'rgba(242,222,164,.21)';
    g.stroke();
    g.translate(-1.4, -.6);
  }
  for (let x = 0; x < W; x += 14 + rand() * 40) {
    hair(x, 162 + rand() * 141, 330 + rand() * 124, (rand() - .50) * .32, .22 + rand() * .47);
    hair(x, 367 + rand() * 129, 508 + rand() * 167, -.07 + rand() * .74, .12 + rand() * .22);
  }
  for (let n = 0; n < 210; n++) {
    const x = rand() * W, y = 640 + rand() * 790;
    hair(x, y, y + 15 + rand() * 93, (rand() - .5) * 2, .08 + rand() * .17);
  }
  for (const x of [614, 748, 1140, 1429]) {
    wash(g, x, 1156, 52, 43, '#9f643727');
    for (let j = 0; j < 3; j++) hair(x - 27, 1126 + j * 12, 1172 + j * 9, 1.3, .6);
  }
  // Buff patches on the rim and a partly unglazed resting ring.
  for (const x of [8, 675, 1138]) {
    wash(g, x, 308, 67, 40, '#e4cdc0dd');
    wash(g, x + 14, 330, 37, 21, '#d7bba6ad');
  }
  for (let i = 0; i < 100; i++) {
    const x = rand() * W;
    wash(g, x, 1765 + rand() * 59, 8 + rand() * 94, 3 + rand() * 21, i % 2 ? '#875b258b' : '#d6cfad9e');
  }
  for (const center of [311, 725, 1176, 1591, 2012]) {
    wash(g, center, 1791, 83, 46, '#744728a1');
    for (let i = 0; i < 257; i++) {
      const x = center + (rand() + rand() - 1) * 56, y = 1795 + (rand() + rand() - 1) * 28;
      g.fillStyle = ['#302011d0', '#673811bc', '#fece86d0', '#fff9e1ea'][i % 4];
      g.fillRect(x, y, .55 + rand() * 5.9, .66 + rand() * 4.1);
    }
  }
  for (let i = 0; i < 87; i++) {
    const x = rand() * W;
    wash(g, x, 1766 + rand() * 35, 8 + 93 * rand(), 8 + 26 * rand(), i % 2 ? '#b3c8b2ab' : '#dfa94f98');
    wash(g, x, 1748 + rand() * 14, 4 + 30 * rand(), 6 + 14 * rand(), i % 4 ? '#cb945048' : '#97400e89');
  }
  for (let i = 0; i < 4500; i++) {
    g.fillStyle = i % 3 ? '#4d36114f' : '#f5f7e530';
    g.fillRect(rand() * W, rand() * W, 1.4 + rand() * 2, .75 + rand() * 1.4);
  }
}

// Small correlated changes to the edges stop the slip from looking printed.
// A smaller map supplies both relief and the glaze roughness.
function skin(T) {
  const canvas = surface(W), rand = sequence(0x53c1391);
  const g = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  glaze(g, rand);
  inlay(g, rand);
  firing(g, rand);
  const grain = surface(512);
  const b = grain.getContext('2d', { alpha: false, willReadFrequently: true });
  const fine = b.createImageData(512, 512);
  const field = new Uint8Array(128 * 128);
  for (let i = 0; i < field.length; i++) field[i] = rand() * 255;
  function ripple(x, y) {
    const ix = x & 127, iy = (y & 127) << 7;
    const nx = (ix + 1) & 127, ny = (iy + 128) & 16383;
    const a = x - Math.floor(x), c = y - Math.floor(y);
    return ((1 - a) * field[iy + ix] + a * field[iy + nx]) * (1 - c)
      + ((1 - a) * field[ny + ix] + a * field[ny + nx]) * c;
  }
  const noise = new Int8Array(512 * 512);
  const shift = new Int8Array(512 * 512);
  for (let y = 0, p = 0; y < 512; y++) for (let x = 0; x < 512; x++, p++) {
    const slow = ripple(x / 16 + 22, y / 16);
    const fast = ripple(x / 4, y / 4);
    const spot = (rand() - .5) * 14;
    noise[p] = (fast - 128) * .039 + (slow - 128) * .027 + spot;
    shift[p] = Math.round((slow - 128) / 137 + (fast - 128) / 175);
    // Red carries slight glaze undulation. Green controls the duller
    // unglazed ring and softens reflections deep inside the vessel.
    fine.data[4 * p] = 128 + (slow - 128) * .2 + (fast - 128) * .07 + spot * .9;
    fine.data[4 * p + 1] = 46 + 155 * fade(y, 438, 443, 452, 457)
      + 39 * ramp(y, 48, 16) + spot * .64;
    fine.data[4 * p + 3] = 255;
  }
  b.putImageData(fine, 0, 0);
  const data = g.getImageData(0, 0, W, W);
  const src = data.data;
  const pending = [new Uint8ClampedArray(W * 4), new Uint8ClampedArray(W * 4)];
  for (let y = 1; y < W - 1; y++) {
    const base = 4 * W * y, row = pending[y % 2];
    for (let x = 0; x < W; x++) {
      const p = (x & 511) + ((y & 511) << 9);
      const j = 4 * x, k = base + j;
      const q = base + 4 * ((x + shift[p] + W) % W) + 4 * W * shift[(p + 38149) & 262143];
      const n = noise[p] * (y < 135 || y > 1989 ? .29 : 1);
      row[j] = src[k] * .28 + src[q] * .72 + n;
      row[j + 1] = src[k + 1] * .28 + src[q + 1] * .72 + n;
      row[j + 2] = src[k + 2] * .28 + src[q + 2] * .72 + n;
      row[j + 3] = 255;
    }
    // Defer the write so shifted samples always read the undistorted row.
    if (y > 1) src.set(pending[(y - 1) % 2], base - W * 4);
    if (y === W - 2) src.set(row, base);
  }
  g.putImageData(data, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.anisotropy = 4;
  const bumpMap = new T.CanvasTexture(grain);
  bumpMap.wrapS = T.RepeatWrapping;
  return { map, bumpMap, roughnessMap: bumpMap };
}

// A small studio reflection painted in longitude and latitude. This stays
// on the ceramic material and does not replace the scene's environment.
function reflection(T) {
  const c = surface(256, 128), g = c.getContext('2d');
  g.fillStyle = gradient(g, [[0, '#424242'], [64, '#131617'], [82, '#090d10'], [128, '#232527']]);
  g.fillRect(0, 0, 256, 128);
  for (const [x, y, w, h, tone] of [
    [8, 26, 17, 21, '#b1bdc0'], [34, 32, 3, 39, '#718384'],
    [72, 30, 19, 18, '#f3f7f5'], [94, 31, 9, 17, '#c9dadf'],
    [136, 28, 8, 32, '#828d8e'], [167, 34, 14, 27, '#f1f7ff'],
    [184, 34, 5, 26, '#fff7e8'], [215, 23, 18, 28, '#a3b6bd'],
  ]) {
    g.fillStyle = tone;
    g.fillRect(x, y, w, h);
  }
  // The tree-shaken game namespace omits this three.js mapping constant.
  const equirectangular = 303;
  const env = new T.CanvasTexture(c, equirectangular);
  env.colorSpace = T.SRGBColorSpace;
  return env;
}

// Radius, elevation, vertical paint coordinate and subdivisions. The path
// starts in the recessed underside, rolls over the lip, then descends into
// the hollow vessel. Each flower has its own uninterrupted surface interval.
const profile = [
  [0, .271, 2047, 1], [.078, .274, 2032, 1], [.137, .274, 2019, 1],
  [.154, .277, 2010, 2], [.168, .273, 2000, 2], [.189, .25, 1982, 2],
  [.216, .197, 1942, 2], [.271, .119, 1896, 2], [.321, .071, 1863, 2],
  [.348, .035, 1832, 2], [.361, .009, 1815, 2], [.37, .002, 1807, 2],
  [.405, 0, 1789, 2], [.446, .004, 1773, 2], [.46, .013, 1764, 2],
  [.47, .04, 1748, 2], [.466, .065, 1733, 2], [.45, .08, 1723, 2],
  [.428, .094, 1708, 2], [.403, .128, 1685, 2], [.336, .244, 1617, 2],
  [.296, .331, 1567, 2], [.283, .366, 1547, 2], [.281, .378, 1541, 2],
  [.286, .393, 1534, 2], [.291, .412, 1520, 2], [.293, .438, 1505, 2],
  [.311, .49, 1478, 2], [.363, .598, 1416, 2], [.395, .675, 1376, 2],
  [.456, .85, 1280, 3], [.508, 1.038, 1179, 3], [.536, 1.16, 1115, 2],
  [.545, 1.239, 1073, 2], [.543, 1.312, 1034, 2], [.53, 1.391, 994, 2],
  [.503, 1.461, 957, 2], [.467, 1.509, 928, 2], [.421, 1.545, 900, 2],
  [.361, 1.57, 871, 2], [.307, 1.584, 846, 2], [.275, 1.588, 834, 2],
  [.262, 1.595, 828, 2], [.255, 1.606, 823, 2], [.233, 1.613, 814, 2],
  [.219, 1.626, 804, 2], [.212, 1.654, 791, 2], [.208, 1.702, 770, 2],
  [.198, 1.763, 740, 2], [.195, 1.869, 692, 2], [.2, 2.061, 599, 3],
  [.205, 2.117, 572, 2], [.217, 2.19, 537, 2], [.245, 2.302, 484, 2],
  [.271, 2.393, 440, 2], [.298, 2.446, 414, 2], [.335, 2.477, 394, 2],
  [.365, 2.481, 380, 2], [.407, 2.471, 361, 2], [.432, 2.47, 351, 2],
  [.451, 2.483, 340, 2], [.455, 2.503, 331, 2], [.446, 2.53, 317, 2],
  [.425, 2.552, 304, 2], [.392, 2.56, 289, 2], [.355, 2.555, 271, 2],
  [.313, 2.535, 250, 2], [.268, 2.489, 224, 2], [.231, 2.426, 201, 2],
  [.192, 2.309, 170, 2], [.161, 2.156, 147, 2], [.15, 1.965, 129, 2],
  [.153, 1.768, 116, 2], [.165, 1.651, 109, 2], [.184, 1.593, 104, 2],
  [.227, 1.552, 100, 2], [.32, 1.522, 95, 2], [.381, 1.491, 91, 2],
  [.419, 1.448, 88, 2], [.445, 1.367, 82, 2], [.453, 1.239, 74, 2],
  [.448, 1.143, 68, 2], [.421, 1.005, 59, 3], [.365, .827, 46, 2],
  [.277, .615, 31, 3], [.225, .498, 23, 2], [.198, .417, 17, 2],
  [.17, .38, 13, 2], [.111, .358, 9, 2], [.046, .354, 4, 1], [0, .357, 1, 1],
];

function rings() {
  const rows = [profile[0]];
  // Monotone cubic tangents keep the maxima at the documented dimensions.
  const slope = (a, b) => a * b > 0 ? 2 * a * b / (a + b) : 0;
  for (let i = 1; i < profile.length; i++) {
    const l = profile[i - 1], r = profile[i];
    const a = profile[i - 2] || l, b = profile[i + 1] || r;
    for (let step = 1; step <= r[3]; step++) {
      const t = step / r[3], s = 1 - t;
      const coord = j => {
        const dl = (l[j] - a[j]) / l[3], dr = (b[j] - r[j]) / b[3];
        const dc = (r[j] - l[j]) / r[3];
        return l[j] + (r[j] - l[j]) * t * t * (1 + 2 * s)
          + t * s * r[3] * (s * slope(dl, dc) - t * slope(dc, dr));
      };
      rows.push([coord(0), coord(1), l[2] * s + r[2] * t]);
    }
  }
  return rows;
}

function clay(T, root) {
  const rows = rings();
  const n = SEGMENTS, stride = n + 1, count = stride * rows.length;
  const pos = new Float32Array(count * 3), uv = new Float32Array(count * 2);
  const color = new Float32Array(count * 3), nor = new Float32Array(count * 3);
  const cut = [];
  const angles = Array.from({ length: stride }, (_, i) => {
    const theta = (i % n) * TAU / n - TAU / 16;
    const groove = .5 - .5 * Math.cos(8 * theta);
    return {
      theta, groove, scallop: groove ** 14, pool: groove ** 16,
      depth: .02 * groove + .011 * groove ** 4,
      fold: 40 * theta + .38 * Math.sin(theta * 7 + 1) + .25 * Math.sin(theta * 13),
      twist: .004 * Math.cos(theta * 3),
    };
  });
  for (const [j, [radius, h, v]] of rows.entries()) {
    if (h === 1.239) cut.push(j);
    const lobes = fade(v, 829, 955, 1339, 1521);
    const pleat = fade(v, 1542, 1559, 1685, 1709);
    const lip = fade(v, 271, 314, 365, 390);
    const mouth = fade(v, 146, 248, 378, 550);
    const neck = fade(v, 380, 457, 766, 807);
    const foot = fade(v, 1750, 1773, 1812, 1833);
    const turn = fade(v, 78, 91, 110, 145) + fade(v, 385, 489, 755, 815)
      + fade(v, 1823, 1856, 1985, 2023);
    const ambient = (.23 + .77 * ramp(v, 154, 238)) * (1 + 2.47 * fade(v, 1750, 1780, 1818, 1847) + .56 * ramp(v, 1830, 2021))
      * (1 - .19 * fade(v, 769, 803, 809, 818) - .13 * fade(v, 1531, 1543, 1554, 1561));
    for (let i = 0; i <= n; i++) {
      const a = angles[i], theta = a.theta;
      const t = lobes ? theta + .003 * Math.sin(theta * 13 + h) * lobes : theta;
      const notch = lip * a.scallop;
      let ridge = 0;
      if (pleat) {
        const flute = .5 + .5 * Math.cos(a.fold + (v - 1625) * a.twist);
        ridge = (.52 * flute ** 2 + .48 * flute ** 5) * pleat;
      }
      // Across the upper body only the outside is carved. The inner ring
      // of the horizontal section remains a circle.
      let r = radius - lobes * a.depth - .017 * ridge - .012 * notch - lip * .002 * a.groove;
      if (turn) r += .00088 * Math.cos(h * 94 + .28 * Math.sin(t * 2)) * turn;
      if (neck || pleat) {
        const ripple = Math.sin(theta * 3 + h * 4.3) + .34 * Math.sin(theta * 9 - h * 2.3);
        r += .0014 * ripple * (neck + pleat);
      }
      const y = h + mouth * .003 * (Math.sin(3 * t + .73) - 1) + .009 * notch * ramp(v, 306, 334)
        + foot * .0007 * (1 + Math.sin(t * 21)) + neck * .0018 * Math.cos(t * 3);
      const k = j * stride + i;
      pos[3 * k] = r * Math.sin(t);
      pos[3 * k + 1] = y;
      pos[3 * k + 2] = r * Math.cos(t);
      const pool = .85 * ridge + .43 * lobes * a.pool + .18 * notch;
      color[3 * k] = ambient * (1 - pool * .79);
      color[3 * k + 1] = ambient * (1 - pool * .42);
      color[3 * k + 2] = ambient * (1 - pool * .41);
      uv[2 * k] = i / n;
      uv[2 * k + 1] = 1 - v / W;
    }
  }

  // Average before separating the pieces. The joining circles have the
  // same tangent and lighting, including at the wrapped texture seam.
  const point = new T.Vector3(), t = new T.Vector3(), d = new T.Vector3(), e = new T.Vector3();
  const read = (v, i) => v.fromArray(pos, 3 * i);
  for (let j = 0; j < rows.length; j++) for (let i = 0; i <= n; i++) {
    const k = j * stride + i;
    if (j === 0 || j === rows.length - 1) {
      nor[3 * k + 1] = j === 0 ? -1 : 1;
      continue;
    }
    read(point, k);
    read(t, j * stride + (i + 1) % n).sub(read(e, j * stride + (i + n - 1) % n));
    read(d, k + stride).sub(point).normalize().add(read(e, k - stride).sub(point).normalize().negate());
    t.cross(d).normalize().toArray(nor, k * 3);
  }

  const material = new T.MeshStandardMaterial({
    ...skin(T), vertexColors: true, metalness: 0, roughness: 1, color: 0xe6ecec, bumpScale: .0017,
    envMap: reflection(T), envMapIntensity: 4.34,
  });
  const attrs = {
    position: new T.BufferAttribute(pos, 3), normal: new T.BufferAttribute(nor, 3),
    uv: new T.BufferAttribute(uv, 2), color: new T.BufferAttribute(color, 3),
  };
  function mesh(name, geo, material) {
    const part = new T.Mesh(geo, material);
    part.name = name;
    root.add(part);
  }
  const Index = count > 65535 ? Uint32Array : Uint16Array;
  const upper = new Index((cut[1] - cut[0]) * n * 6);
  const lower = new Index((rows.length - 2) * n * 6 - upper.length);
  let top = 0, bottom = 0;
  for (let j = 0; j < rows.length - 1; j++) {
    const above = j >= cut[0] && j < cut[1];
    const index = above ? upper : lower;
    let at = above ? top : bottom;
    for (let i = 0; i < n; i++) {
      const a = j * stride + i, b = a + stride;
      if (j > 0) {
        index[at++] = a;
        index[at++] = a + 1;
        index[at++] = b;
      }
      if (j < rows.length - 2) {
        index[at++] = b;
        index[at++] = a + 1;
        index[at++] = b + 1;
      }
    }
    if (above) top = at;
    else bottom = at;
  }
  for (const [name, index] of [['upperBody', upper], ['lowerBody', lower]]) {
    const geo = new T.BufferGeometry();
    for (const [key, value] of Object.entries(attrs)) geo.setAttribute(key, value);
    geo.setIndex(new T.BufferAttribute(index, 1));
    mesh(name, geo, material);
  }
  // In section view only, a light stoneware core between thin glaze layers.
  const face = new T.BufferGeometry(), xyz = [], colours = [], idx = [];
  const rand = sequence(0xa514bd), shade = new T.Color();
  const bands = [
    [0, 0x638a7c], [.025, 0xacc2af], [.047, 0xaca594],
    [.20, 0xb9afa1], [.78, 0xb9afa1], [.957, 0xaca594], [1, 0x688879],
  ];
  for (const [j, [ratio, rgb]] of bands.entries()) for (let i = 0; i < n; i++) {
    read(point, cut[0] * stride + i).lerp(read(e, cut[1] * stride + i), ratio).toArray(xyz, xyz.length);
    shade.setHex(rgb).multiplyScalar(.944 + rand() * .108).toArray(colours, colours.length);
    if (j === 0) continue;
    const a = (j - 1) * n + i, b = (j - 1) * n + (i + 1) % n;
    idx.push(a, b, a + n, a + n, b, b + n);
  }
  face.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  face.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  face.setIndex(idx);
  face.computeVertexNormals();
  mesh('crossSection', face, new T.MeshStandardMaterial({ vertexColors: true, roughness: .94 }));
}

export function build(T) {
  const root = new T.Group();
  clay(T, root);
  const caption = [
    '개성 부근에서 출토된 것으로 전하는 13세기 고려청자입니다. 지금은 서울 국립중앙박물관에 있습니다.',
    'This 13th-century Goryeo celadon was reportedly found near Kaesong. It is now at the National Museum of Korea in Seoul.',
  ];
  function orbit(label, note, position, target, fov, hide = ['crossSection']) {
    return { label, note, position, target, fov, mode: 'orbit', hide };
  }
  const views = [
    orbit(['참외 모양 병', 'Melon-shaped bottle'],
      ['높이 25.6cm인 병입니다. 여덟 갈래의 몸통에 국화와 모란을 번갈아 새겼습니다.',
        'The bottle stands 25.6 cm tall. Chrysanthemums and peonies alternate on its eight lobes.'],
      [.47, 3.08, 7.53], [0, 1.261, 0], 22),
    orbit(['모란 꽃가지', 'Peony sprig'],
      ['흰 흙으로 채운 모란 꽃잎 사이로 검은 줄기가 구불구불 이어집니다.',
        'A winding dark stem runs between peony petals inlaid with white clay.'],
      [.123, 1.22, 1.65], [0, .947, 0], 44),
    orbit(['국화와 꽃봉오리', 'Chrysanthemum and buds'],
      ['둥근 꽃술에서 가는 꽃잎이 퍼지고 그 위에 꽃봉오리 셋이 맺혔습니다.',
        'Slender petals fan out from a round centre. Three buds rise above the flower.'],
      [1.17, 1.17, 1.20], [0, 1.011, 0], 44),
    orbit(['어깨의 여의두무늬', 'Ruyi band'],
      ['목 아래로 볼록한 띠가 둘러져 있고 그 둘레에 구름처럼 말린 흰 무늬가 여덟 번 이어집니다.',
        'Eight white scrolls curl like clouds around the raised collar at the base of the neck.'],
      [-.17, 2.14, 1.13], [0, 1.332, 0], 43),
    orbit(['연꽃잎과 주름 굽', 'Lotus petals and pleated foot'],
      ['연꽃잎 사이의 바탕을 파내고 흰 흙을 채운 역상감입니다. 아래에는 주름진 굽이 있습니다.',
        'White clay fills the spaces between the lotus petals in a technique called reverse inlay. A pleated foot supports the bottle.'],
      [1.958, .632, -.727], [0, .389, 0], 36),
    orbit(['나팔처럼 벌어진 입', 'Flared mouth'],
      ['목에 두른 흰 선 두 줄 위로 아가리가 벌어지고 끝이 바깥으로 둥글게 젖혀집니다.',
        'Above two white inlaid lines the neck opens like a trumpet and the rim rolls outwards.'],
      [.94, 3.103, 1.201], [0, 2.35, 0], 46),
    orbit(['굽 안쪽', 'Inside the foot'],
      ['유약이 고여 짙어진 홈과 굽 가장자리에 드러난 흙을 볼 수 있습니다.',
        'Glaze pools in a dark groove inside the foot. Bare clay shows around its edge.'],
      [-.24, -1.331, .949], [0, .077, 0], 46),
    orbit(['몸통의 가로 단면', 'Body cross-section'],
      ['CT에서 확인된 둥근 안벽과 골이 진 겉면을 비교해 보세요. 벽의 두께는 추정했습니다.',
        'A CT scan showed a circular interior inside the lobed exterior. The wall thickness here is an estimate.'],
      [.074, 2.999, .572], [0, 1.123, 0], 47, ['upperBody']),
  ];
  return { root, views, caption };
}
