// Original small studies drawn into spare cells of the sign atlas.
// Framing, palette and composition follow the museum photos. No external assets.
import { dice } from '../forms.js';

export function artworks(g, paint) {
  const { sin, cos, PI } = Math;
  const gilt = '#d4af66',
    ink = '#252020',
    red = '#963828',
    jade = '#376c5a';
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  function dot(x, y, r, c, h = r) {
    g.beginPath();
    g.ellipse(x, y, r, h, 0, 0, 2 * PI);
    g.fillStyle = c;
    g.fill();
  }
  function path(points, c, w) {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke();
  }
  const panel = (x, y, w, h, bg, draw) =>
    paint(x, y, w, h, () => {
      rect(0, 0, w, h, bg);
      g.save();
      g.scale(w / 200, h / 300);
      draw();
      g.restore();
      for (let i = 0; i < 1800; i++) rect(dice(i, 2) * w, dice(i, 8) * h, 1, 2, i % 2 ? '#2b191316' : '#ecdea221');
    });
  function face(x, y, s, robe, halo) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    if (halo) {
      dot(0, 0, 47, gilt, 39);
      dot(0, 0, 44, jade, 37);
      dot(0, 0, 40, '#af8048', 34);
      dot(0, -16, 14, ink);
      dot(0, -7, 23, ink, 20);
    } else {
      rect(-23, -17, 46, 22, ink);
      dot(0, -18, 20, ink, 12);
    }
    dot(0, 64, 45, robe, 48);
    for (const a of [-1, 1]) {
      dot(a * 31, 73, 22, robe, 34);
      dot(a * 16, 4, 5, '#d7a373', 8);
      for (let i = 0; i < 5; i++)
        path(
          [
            [a * (12 + i * 3), 31],
            [a * (4 + i * 4), 58],
            [a * (38 + i * 2), 84 + i * 2],
          ],
          gilt,
          1,
        );
    }
    dot(0, 4, 17, '#e3b384', 20);
    path(
      [
        [-13, 0],
        [-6, -1],
        [-3, 1],
        [-1, 9],
        [3, 9],
      ],
      '#674632',
      1,
    );
    path(
      [
        [4, 0],
        [8, -1],
        [13, 0],
      ],
      ink,
      1,
    );
    path(
      [
        [-4, 15],
        [4, 15],
      ],
      red,
      1.6,
    );
    if (!halo) {
      path(
        [
          [-11, 13],
          [0, 15],
          [11, 13],
          [8, 24],
          [0, 37],
          [-7, 26],
          [-11, 13],
        ],
        ink,
        5,
      );
      dot(0, 63, 17, gilt);
      dot(0, 63, 15, robe);
      for (let i = 0; i < 20; i++) dot(11 * sin(i), 63 + 10 * cos(i), 2, gilt);
    }
    g.restore();
  }
  function portrait(x, robe) {
    return panel(x, 0, 180, 287, '#ac8450', () => {
      rect(7, 18, 186, 266, '#e1cd99');
      rect(19, 77, 162, 177, red);
      for (let i = 0; i < 13; i++) for (let j = 0; j < 15; j++) dot(25 + i * 12, 81 + j * 12, 2, gilt);
      rect(33, 154, 134, 96, robe);
      face(100, 86, 1.28, robe, false);
      for (let i = 0; i < 8; i++)
        path(
          [
            [45 + i * 16, 187],
            [38 + i * 17, 238],
          ],
          gilt,
          1,
        );
    });
  }
  const taejo = portrait(1536, '#24498b'),
    gojong = portrait(1716, '#dda33e');
  const peaks = panel(768, 535, 466, 330, '#34464d', () => {
    dot(36, 43, 7, '#eee8cd', 10);
    dot(164, 43, 7, '#d95136', 10);
    for (let i = 0; i < 200; i++) {
      const y = 32 + 0.005 * (100 - i) ** 2 + 53 * (1 - cos(((i - 100) * PI) / 19)) + 3 * sin(i * 0.63);
      rect(i, y, 1, 300 - y, '#928454');
      rect(i, y + 17, 1, 280 - y, '#396755');
      for (let j = 0; j < 10; j++) rect(i, y + j * 9 + 7 * cos(j + i * 0.5), 1, 2, '#dfcd8e');
      if (Math.abs(Math.abs(i - 100) - 51) < 2) rect(i, y + 18, 1, 194 - y, '#d9e4cc');
      for (let j = 0; j < 7; j++) rect(i, 202 + j * 12 + sin(i * 0.32) * 5, 1, 3, '#b9d2bb');
    }
    for (let j = 1; j < 6; j++) rect((j * 200) / 6, 0, 1, 300, '#1c211d');
    for (const s of [18, 182]) {
      path(
        [
          [s, 270],
          [s - 5, 187],
          [s + 2, 143],
          [s, 81],
        ],
        '#793823',
        4,
      );
      for (let i = 0; i < 24; i++) dot(s + 14 * sin(i), 87 + i * 4, 8, '#174436');
    }
  });
  // Lacquer lattice, dragon roundels and the painted eaves above the dais.
  const screen = panel(1237, 535, 294, 166, '#521c17', () => {
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 8; k++) {
        const x = 12.5 + 25 * k,
          y = 37.5 + 75 * j;
        rect(x - 11, y - 33, 22, 66, '#942c1d');
        rect(x - 10, y - 30, 20, 60, '#541913');
        for (let q = 0; q < 21; q++) {
          const a = (q * PI) / 10;
          dot(x + 7 * cos(a), y + 21 * sin(a), 1, q % 2 ? gilt : '#a65524', 3);
          dot(x + 3 * sin(a * 2), y + 10 * cos(a), 0.72, '#e4a346', 2.1);
        }
      }
  });
  const eaves = paint(1237, 705, 294, 47, () => {
    rect(0, 0, 294, 47, '#283e37');
    for (let j = 0; j < 19; j++) {
      const x = 8 + j * 15.5;
      rect(x - 6, 1, 12, 45, '#964333');
      for (let t = 1; t <= 3; t++) {
        dot(x, 12 * t, 6, '#31766d');
        dot(x, 12 * t, 4, gilt);
        dot(x, 12 * t, 2, red);
      }
    }
  });
  function sutra(y, mural) {
    return panel(1536, y, 242, 360, mural ? '#a45839' : '#662e20', () => {
      rect(7, 6, 186, 288, gilt);
      rect(10, 9, 180, 282, mural ? '#914929' : jade);
      for (let i = 0; i < 100; i++) dot(16 + dice(i, 8) * 167, 26 + dice(i, 7) * 242, 4, '#b68d4f');
      face(99, 91, 1.24, red, true);
      dot(99, 212, 67, '#b2462e', 19);
      for (let i = 0; i < 15; i++) dot(36 + i * 9, 228 + 9 * sin(i * 0.23), 5, '#cf9b6a', 9);
      for (const s of [-1, 1]) {
        face(99 + s * 65, 49, 0.39, '#b56731', true);
        face(99 + s * 61, 161, 0.84, s < 0 ? '#d7be91' : '#97341e', true);
      }
    });
  }
  const amitabha = sutra(288, false),
    mural = sutra(650, true);
  const fan = panel(1779, 294, 268, 166, '#e2d7c3', () => {
    g.beginPath();
    g.arc(100, 303, 270, -2.03, -1.11);
    g.arc(100, 303, 141, -1.11, -2.03, true);
    g.clip();
    rect(0, 0, 200, 300, '#ad9474');
    for (let i = 0; i < 34; i++)
      path(
        [
          [100, 303],
          [i * 9 - 50, 5],
        ],
        '#826f59',
        0.46,
      );
    for (let i = 0; i < 180; i++) {
      const y = 103 + 24 * cos(i * 0.09) + 9 * sin(i * 0.42);
      rect(i, y, 1, 35 * dice(i, 8), '#4d402e75');
      if (i % 11 === 0) {
        rect(i, y - 27, 1, 35, ink);
        for (let j = 0; j < 14; j++) dot(i + 6 * cos(j), y - 28 + dice(i, j) * 19, 1.9, '#302a22');
      }
    }
    rect(93, 101, 15, 24, '#584432');
    path(
      [
        [87, 100],
        [100, 84],
        [114, 100],
      ],
      ink,
      5,
    );
    rect(143, 81, 6, 9, red);
  });
  const map = panel(1779, 463, 268, 188, '#eadbb8', () => {
    for (let i = 0; i < 18; i++) {
      rect(i * 12, 0, 0.5, 300, '#71583388');
      rect(0, i * 17, 200, 0.8, '#71583388');
    }
    for (let i = 0; i < 480; i++) dot(17 + dice(i, 19) * 160, 54 + dice(i, 20) * 167, 1.4, '#846236');
    for (let i = 0; i < 16; i++)
      path(
        Array.from({ length: 48 }, (_, j) => [14 + j * 3.7, 57 + i * 12 + 14 * sin(i + j * 0.23) + 7 * cos(j * 0.5)]),
        i % 3 ? jade : red,
        0.9,
      );
  });
  const space = panel(1779, 655, 268, 268, '#101122', () => {
    for (let i = 0; i < 9630; i++) {
      const r = 17 + 120 * dice(i, 17);
      dot(100 + r * cos(i), 150 + 1.5 * r * sin(i), 1.76, 'rgba(190,221,255,' + (0.19 + 0.16 * cos(r * 0.152)) + ')');
    }
    dot(100, 150, 24, '#cedff2', 36);
    dot(104, 146, 19, '#192433', 29);
  });
  // Local coordinates are [cell, across, height above floor, forward, width, height].
  return {
    royal: [
      [peaks, 0, 0.451, -1.405, 4.16, 2.66],
      [screen, 0, 0.645, -1.164, 2.65, 1.57],
      [eaves, 0, 3.153, 0.652, 4.53, 0.466],
      [taejo, 2.65, 0.724, -1.392, 0.948, 1.51],
    ],
    gojong: [[gojong, -0.39, 1.115, -0.57, 1.087, 1.73]],
    amitabha: [[amitabha, 0, 0.975, -0.57, 1.395, 2.08]],
    mural: [[mural, -0.66, 1.013, -0.57, 1.24, 1.84]],
    space: [[space, 0, 0.13, 0.226, 3.75, 3.75]],
    fan: [[fan, 0, 1.137, -0.57, 2.04, 1.26]],
    table: [[map, 0.74, 1.104, -1.44, 1.46, 1.02]],
  };
}
