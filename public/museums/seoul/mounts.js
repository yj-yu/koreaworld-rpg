import { dice } from '../forms.js';

export const black = [0.115, 0.108, 0.108],
  paper = [0.91, 0.865, 0.77],
  walnut = [0.35, 0.18, 0.104];
export const gold = [0.95, 0.71, 0.28],
  jade = [0.53, 0.68, 0.58],
  bronze = [0.364, 0.402, 0.292];
export const sides = [-1, 1];
export const points = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
export const cord = (F, path, radius, colour) => F.tube(path, radius, colour, { seg: 5, caps: false });

// Flush diffusers only need a downward face.
export function lamp(F, x, y, z, w, d, colour) {
  const a = w / 2,
    b = d / 2;
  F.as('glow')
    .quad([x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], colour)
    .as('plain');
}

const walls = {
  ink: [0.135, 0.133, 0.14],
  sand: [0.86, 0.796, 0.7],
  walnut: [0.445, 0.31, 0.235],
  blue: [0.262, 0.369, 0.397],
  slate: [0.29, 0.302, 0.309],
  red: [0.544, 0.225, 0.154],
  marble: [0.85, 0.84, 0.81],
  screen: [0.926, 0.841, 0.721],
};

// A continuous rail down each aisle, with a second wash over the displays.
// The dark reveals stop adjacent finishes bleeding through at the partitions.
export function finishRoom(F, bay) {
  const { side, y, start, end, wall } = bay,
    half = (end - start) / 2 - 0.13;
  const cold = ['slate', 'ink', 'marble', 'blue'].includes(wall);
  const light = cold ? [0.81, 0.88, 0.92] : [0.99, 0.854, 0.682];
  F.on({ x: 23.5 * side, y, z: -(start + end) / 2, ry: (-side * Math.PI) / 2 }, () => {
    F.as(cold ? 'tile' : 'wood').quad(
      [-half, 0.009, 5.3],
      [half, 0.009, 5.3],
      [half, 0.009, -5.3],
      [-half, 0.009, -5.3],
      cold ? [0.298, 0.294, 0.298] : [0.58, 0.373, 0.24],
    );
    // Panel seams, kick plate and a recessed shadow gap above the wall.
    F.as('plain').quad([-half, 0.01, -5.156], [half, 0.01, -5.156], [half, 0.152, -5.156], [-half, 0.152, -5.156], black);
    if (wall !== 'screen')
      for (let i = -Math.floor(half / 1.37); i <= half / 1.37; i++) {
        const x = i * 1.37;
        F.quad([x, 0, -5.176], [x + 0.012, 0, -5.176], [x + 0.012, 5.13, -5.176], [x, 5.13, -5.176], black);
      }
    F.as(wall === 'screen' ? 'glow' : 'plain').box(0, 0, -5.23, half * 2, 5.13, 0.1, walls[wall]);
    F.as('plain').box(0, 5.13, 0, half * 2, 0.2, 10.53, cold ? black : [0.33, 0.295, 0.274]);
    for (const s of sides) {
      if (wall === 'screen') for (let i = 1; i < 38; i++) F.box((s * i * half) / 38, 0, -5.14, 0.038, 5.1, 0.05, walnut);
      F.box(s * (half - 0.01), 0, -2.1, 0.03, 5.13, 6.14, walls[wall]);
      F.box(0, 5, 1.65 * s, 2 * half, 0.13, 0.09, black);
      lamp(F, 0, 5.04, 4.86 * s, 2 * half - 0.28, 0.061, light);
      for (let x = -half + 0.9; x < half; x += 2.6) {
        // Spot housings are open to the track at the top and to the diffuser below.
        const z = 1.65 * s;
        for (const t of sides) {
          F.quad([x - 0.09, 4.8, z + t * 0.09], [x + 0.09, 4.8, z + t * 0.09], [x + 0.09, 5, z + t * 0.09], [x - 0.09, 5, z + t * 0.09], black);
          F.quad([x + t * 0.09, 4.8, z - 0.09], [x + t * 0.09, 4.8, z + 0.09], [x + t * 0.09, 5, z + 0.09], [x + t * 0.09, 5, z - 0.09], black);
        }
        lamp(F, x, 4.8, z, 0.18, 0.18, light);
      }
    }
  });
}

// A soft contact patch with a feathered edge, baked into the same solid mesh.
export function contact(F, x, y, z, w, d, colour) {
  const ring = (i, r) => [x + w * r * Math.sin((i * Math.PI) / 6), y, z + d * r * Math.cos((i * Math.PI) / 6)];
  const shade = colour.map((v) => v * 0.74);
  for (let i = 0; i < 12; i++) {
    const a = ring(i, 0.57),
      b = ring(i + 1, 0.57),
      c = ring(i + 1, 1),
      e = ring(i, 1);
    F.as('plain').tri([x, y, z], a, b, shade).tri(a, e, c, [shade, colour, colour]).tri(a, c, b, [shade, colour, shade]);
  }
}

export function mount(F, G, c) {
  const { w, h, d, style, base, model } = c;
  const dark = ['crown', 'samurai', 'burner', 'gilt', 'melon', 'axe', 'mask', 'bamboo', 'orchid', 'water'].includes(model);
  const felt = dark ? [0.215, 0.206, 0.194] : paper;
  const rim = [0.46, 0.394, 0.29],
    light = [0.97, 0.895, 0.75];
  const glass = !['stage', 'open', 'screen'].includes(style);
  F.as('plain').box(0, 0, 0, w - 0.14, 0.115, d - 0.14, black);
  if (style === 'screen') {
    F.box(0, 0.11, 0, w, h - 0.11, d, black);
  } else {
    F.as(style === 'stage' ? 'wood' : 'plain').box(0, 0.115, 0, w, base - 0.144, d, style === 'stage' ? walnut : black);
    F.as('plain').box(0, base - 0.029, 0, w, 0.029, d, felt);
  }
  if (glass) {
    G.box(0, base, 0, w - 0.02, h - base - 0.08, d - 0.02, paper);
    if (style !== 'desk') {
      F.box(0, h - 0.08, 0, w, 0.08, d, black);
      lamp(F, 0, h - 0.092, 0.11, w * 0.91, d * 0.47, light);
      for (const s of sides)
        for (const t of sides) F.as('plain').box(s * (w / 2 - 0.014), base, t * (d / 2 - 0.014), 0.027, h - base - 0.08, 0.027, rim);
    }
    if (style === 'wall' || style === 'niche') {
      F.box(0, base, 0.05 - d / 2, w, h - base - 0.08, 0.1, felt);
      for (const s of sides) F.box(s * (w / 2 - 0.03), base, 0, 0.06, h - base - 0.08, d, felt);
    }
  }
  if (model === 'royal' || model === 'table') {
    F.as('wood').box(
      model === 'royal' ? 2.65 : 0.74,
      model === 'royal' ? 0.69 : 1.06,
      -1.49,
      model === 'royal' ? 1.02 : 1.54,
      model === 'royal' ? 1.58 : 1.11,
      model === 'royal' ? 0.18 : 0.096,
      walnut,
    );
  }
  if (style === 'stage' && model !== 'royal') {
    F.as('plain').box(0, base, -1.58, w, 3.41, 0.08, model === 'table' ? paper : [0.247, 0.213, 0.186]);
  }
  if (style === 'niche') {
    F.as('plain').box(0, base, 0, 1.06, 0.31, 0.98, paper);
    F.on({ y: 2.82, z: -1.11, rx: Math.PI / 2 }, () =>
      F.as('glow').lathe(
        [
          [0, 0],
          [0.103, 0.001],
        ],
        paper,
      ),
    );
  }
  if (style === 'wall' && !['helmet', 'orchid', 'mask', 'mural', 'fan', 'amitabha', 'gojong'].includes(model)) {
    for (const s of sides) {
      const u = s * (w / 2 - 0.167);
      F.as('plain').box(u, base, -0.535, 0.31, h - base - 0.09, 0.063, dark ? walnut : [0.605, 0.551, 0.463]);
      F.as('glow').box(u - s * 0.145, base, -0.499, 0.012, h - base - 0.11, 0.006, light);
    }
  }
  if (['helmet', 'orchid'].includes(model)) {
    // Open storage wall in the two donor galleries. Leave a double bay for the highlight.
    for (const s of sides) {
      for (let i = 0; i < 4; i++) F.as('plain').box(s * (0.77 + 0.59 * i), base, 0, 0.024, h - base - 0.09, 0.88, rim);
      for (let j = 0; j < 3; j++) {
        const y = base + 0.56 * j;
        F.as('plain').box(s * 1.95, y, 0, 2.36, 0.023, 0.91, rim);
        for (let i = 0; i < 4; i++) {
          const n = dice(i + 7 * s, j);
          F.on({ x: s * (1.06 + 0.59 * i), y: y + 0.023, s: 0.64 + n * 0.55 }, () => {
            F.as('jade').lathe(
              [
                [0.068, 0],
                [0.148, 0.104],
                [0.14, 0.17],
                [0.052, 0.2 + n * 0.13],
                [0.059, 0.23 + n * 0.13],
                [0.041, 0.23 + n * 0.13],
                [0, 0.14],
              ],
              n > 0.5 ? paper : jade,
              { seg: 9 },
            );
          });
        }
      }
    }
  }
  const feet = {
    comb: [-0.56, 0, 0.56],
    cup: [-0.88, -0.44, 0, 0.44, 0.88],
    dagger: [0.36],
    melon: [-0.38, 0.38],
    dragon: [-0.47, 0.47],
    tile: [-0.38, 0.398],
    bell: [-0.19],
    ding: [-0.195, 0.298],
    brick: [-0.35, 0.447],
    gilt: [-0.39, 0.455],
    axe: [],
    knife: [],
    mural: [0.883],
    mask: [],
    fan: [],
    amitabha: [],
    gojong: [0.536],
  };
  if (!['stage', 'screen'].includes(style))
    for (const x of feet[model] || [0]) {
      const size = ['box', 'chest', 'book', 'bust', 'rain', 'gaya', 'samurai', 'seals', 'brush', 'type'].includes(model) ? 0.42 : 0.192;
      contact(F, x, base + (style === 'niche' ? 0.312 : 0.002), 0, size, size * 0.82, felt);
    }
}
