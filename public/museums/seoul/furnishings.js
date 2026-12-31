import { black, paper, walnut, bronze, gold, sides, points, cord } from './mounts.js';

const red = [0.595, 0.133, 0.081],
  silk = [0.248, 0.313, 0.233],
  shell = [0.749, 0.839, 0.767];
const { sin, cos } = Math;
function book(F, w, d, h, colour) {
  F.as('cloth').box(0, 0, 0, w, h, d, colour);
  F.box(0.004, 0.004, 0, w - 0.003, h - 0.008, d + 0.002, paper);
  F.box(-w * 0.311, h, 0, 0.039, 0.002, d * 0.77, paper);
  for (let i = -2; i <= 2; i++) F.box(w * 0.443, 0, d * i * 0.172, 0.014, h + 0.003, 0.006, walnut);
}

function cabinet(F, width, height, panels) {
  F.as('wood').box(0, 0, 0, width, height, 0.41, black);
  for (let i = 0; i < panels; i++) {
    const x = ((i - (panels - 1) / 2) * width) / panels;
    F.box(x, 0.014, 0.21, width / panels - 0.028, height - 0.028, 0.024, walnut);
    F.as('gilt')
      .box(x, height * 0.48, 0.233, 0.031, 0.041, 0.036, gold)
      .as('wood');
  }
}

// Pearl tendrils run around the front and both short sides.
function inlay(F, w, h, d) {
  for (const dir of [0, 1, -1])
    F.on({ ry: (dir * Math.PI) / 2 }, () => {
      const len = dir ? d : w,
        z = (dir ? w : d) / 2 + 0.002;
      const n = Math.floor(len / 0.074);
      for (let i = 0; i < n; i++)
        F.on({ x: len * ((i + 0.5) / n - 0.5), y: h * 0.51, z }, () => {
          const t = i % 2 ? -1 : 1;
          cord(
            F.as('jade'),
            points(6, (k) => [(k - 2.5) * 0.015, t * 0.019 * sin(k * 1.22), 0]),
            0.0025,
            shell,
          );
          for (const s of sides)
            F.plate(
              [
                [-0.018, s * 0.025],
                [0.006, s * 0.051],
                [0.021, s * 0.042],
                [0, s * 0.028],
              ],
              0.003,
              shell,
            );
        });
    });
}

export const furnishings = {
  royal(F) {
    F.as('wood').box(0, 0, -1.47, 4.25, 2.87, 0.116, walnut);
    for (let i = 0; i < 3; i++) F.box(0, i * 0.125, 0.42 - i * 0.26, 2.47 - i * 0.09, 0.125, 2.06 - i * 0.41, red);
    F.box(0, 0.375, -0.52, 1.39, 0.43, 0.89, red);
    F.box(0, 0.77, -0.52, 1.56, 0.079, 0.96, gold);
    F.box(0, 0.849, -0.52, 1.48, 0.092, 0.929, red);
    F.box(0, 0.92, -0.914, 1.46, 0.732, 0.133, red);
    F.box(0, 0.35, -1.22, 2.76, 1.64, 0.098, red);
    for (let i = -4; i <= 4; i++) F.box(i * 0.335, 0.35, -1.146, 0.026, 1.61, 0.053, red);
    for (let i = 0; i <= 4; i++) F.box(0, 0.35 + i * 0.394, -1.14, 2.716, 0.026, 0.049, red);
    for (let i = -3; i <= 3; i++) {
      F.box(i * 0.189, 1.02, -0.84, 0.154, 0.514, 0.019, walnut);
      for (let j = 0; j < 3; j++) F.box(i * 0.189, 1.055 + j * 0.161, -0.82, 0.104, 0.087, 0.022, red);
    }
    for (const [y, w, z] of [
      [1.611, 0.764, -0.803],
      [1.954, 1.41, -1.126],
    ]) {
      cord(
        F.as('gilt'),
        points(27, (i) => [(w * (i - 13)) / 13, y + 0.051 * cos(i * 0.48) + 0.061 * cos((i - 13) * 0.24), z]),
        0.038,
        gold,
      );
      F.as('wood').box(0, y - 0.067, z, 2 * w, 0.054, 0.109, red);
    }
    for (const s of sides) {
      F.box(s * 0.708, 0.91, -0.481, 0.092, 0.349, 0.919, red);
      F.box(s * 0.708, 1.257, -0.48, 0.122, 0.052, 1.04, gold);
      for (let i = -2; i <= 2; i++) F.box(s * 1.56, 0, i * 0.485, 0.071, 0.83, 0.071, red);
      F.box(s * 1.56, 0.02, 1.05, 0.105, 0.987, 0.105, red);
      F.as('gilt').ball(s * 1.56, 1.015, 1.05, 0.084, gold, { seg: 8, rows: 5 });
      F.as('wood').box(s * 1.56, 0.81, 0, 0.11, 0.076, 2.16, red);
      F.box(s * 1.94, 0, -1.178, 0.152, 3.294, 0.152, red);
    }
    for (let i = 0; i < 4; i++) F.box(0, 2.843 + i * 0.137, -0.532, 4.28 + i * 0.17, 0.135, 2.07 + i * 0.094, i % 2 ? red : gold);
  },
  gojong(F) {
    F.as('bronze').box(0.536, 0, 0.072, 0.153, 0.049, 0.15, bronze);
    cord(
      F,
      points(11, (i) => [0.536 + 0.053 * cos(i * 0.314), 0.048 + 0.072 * sin(i * 0.314), 0.072]),
      0.021,
      bronze,
    );
    F.ball(0.48, 0.091, 0.095, [0.03, 0.02, 0.028], bronze);
  },
  rain(F) {
    const rock = [0.659, 0.592, 0.543];
    for (const y of [0, 0.38]) F.as('stone').box(0, y, 0, 0.923, 0.267, 0.829, rock, { top: y ? 0.91 : 1.01 });
    F.box(0, 0.253, 0, 0.851, 0.144, 0.776, rock);
    F.as('bronze').lathe(
      [
        [0.079, 0.647],
        [0.079, 0.94],
        [0.085, 0.946],
        [0.072, 0.951],
        [0.07, 0.664],
        [0, 0.664],
      ],
      bronze,
    );
    for (const y of [0.721, 0.862])
      F.lathe(
        [
          [0.08, y],
          [0.081, y + 0.012],
        ],
        gold,
      );
  },
  type(F) {
    for (const s of sides) for (const t of sides) F.as('wood').box(-0.427 + s * 0.578, 0, t * 0.236, 0.079, 1.27, 0.078, walnut);
    F.box(-0.427, 0.24, 0, 1.21, 1.05, 0.52, black);
    for (let j = 0; j < 9; j++) F.box(-0.427, 0.24 + 0.129 * j, 0.25, 1.25, 0.031, 0.127, walnut);
    for (let i = -3; i <= 3; i++) F.box(-0.427 + i * 0.199, 0.24, 0.25, 0.029, 1.06, 0.117, walnut);
    for (let i = 0; i < 8; i++) F.on({ x: 0.68, y: i * 0.045, z: 0.123 }, () => book(F, 0.257, 0.393, 0.045, [0.683, 0.507, 0.329]));
  },
  book(F) {
    F.on({ rz: 0, ry: 0.14 }, () => book(F, 0.348, 0.482, 0.089, silk));
  },
  brush(F) {
    F.as('stone').box(0.182, 0, 0, 0.165, 0.042, 0.281, black);
    F.as('jade').box(0.182, 0.043, 0, 0.116, 0.003, 0.205, [0.174, 0.182, 0.18]);
    for (let i = 0; i < 3; i++) {
      const z = 0.061 * i;
      cord(
        F.as('wood'),
        [
          [-0.329, 0.013, z],
          [-0.081, 0.013, z],
        ],
        0.009,
        walnut,
      );
      cord(
        F.as('cloth'),
        [
          [-0.081, 0.013, z],
          [-0.061, 0.013, z],
          [-0.018, 0.013, z],
        ],
        [0.009, 0.012, 0.001],
        i ? paper : black,
      );
    }
  },
  box(F) {
    F.as('wood').box(0, 0, 0, 0.536, 0.163, 0.239, black);
    inlay(F, 0.536, 0.163, 0.239);
    F.as('gilt').box(0, 0.034, 0.127, 0.058, 0.099, 0.012, gold);
    for (const s of sides) F.box(s * 0.249, 0, 0, 0.012, 0.165, 0.244, gold);
  },
  chest(F) {
    cabinet(F, 1.31, 0.426, 4);
    for (const y of [0.057, 0.296]) F.on({ y, z: 0.024 }, () => inlay(F, 1.31, 0.126, 0.41));
  },
  seals(F) {
    for (let i = 0; i < 7; i++) {
      const x = 0.091 * i - 0.143,
        h = 0.151 - i * 0.014;
      F.as('stone').box(x, 0, 0, 0.054, h, 0.054, i % 2 ? red : walnut);
      F.as('bronze').ball(x, h, 0, [0.03, 0.027, 0.021], bronze, { seg: 7, rows: 4 });
    }
    for (let i = 0; i < 2; i++)
      F.on({ x: -0.456 + 0.158 * i }, () =>
        F.as('wood').lathe(
          [
            [0.064, 0],
            [0.071, 0.043],
            [0.068, 0.062],
            [0, 0.069],
          ],
          walnut,
          { seg: 16 },
        ),
      );
  },
  table(F) {
    F.on({ x: -0.86 }, () => {
      for (const s of sides) for (const t of sides) F.as('wood').box(s * 0.218, 0, t * 0.216, 0.037, 1.75, 0.038, walnut);
      for (const y of [0.069, 0.582, 1.237, 1.735]) F.box(0, y, 0, 0.49, 0.032, 0.49, walnut);
      F.on({ y: 0.638 }, () => cabinet(F, 0.436, 0.592, 2));
    });
  },
};
