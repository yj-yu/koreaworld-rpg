import {
  surface, gradient, circle, box, line, text, group, shape, code, gold, ink, mint
} from '../../shadow/draw.js';
import { columns, opaque, displacement } from './curtain.js';

const ribbon = '#92484b';
const paper = '#15233c';
const colors = [
  ['#527aba', '#f7ac7c', '#ffe1a6'],
  ['#655792', '#e78070', '#ffce87'],
  ['#393968', '#c6647c', '#ffb065']
];

export function miniature(parent, piece, flipped, title) {
  const art = surface(parent, 90, 60, title);
  box(art, 0, 0, 90, 60, '#ffe0b2', 8);
  for (let i = 0; i < 4; i++) {
    const x = i < 2 ? 6 : 84;
    const y = i % 2 ? 54 : 6;
    circle(art, x, y, 2, '#ab684e');
  }
  const rows = piece.rows;
  const y = (60 - rows.length * 10) / 2;
  rows.forEach((row, j) => {
    for (let i = 0; i < 5; i++) {
      if (row[flipped ? 4 - i : i] === '#') box(art, 20 + i * 10, y + j * 10, 10.25, 10.25, paper);
    }
  });
}

// A framed projection screen. The lanterns and reflected buildings sit
// outside the measured cells. The grid itself is the only scoring area.
function frame(parent, hour, bottom, label) {
  const art = surface(parent, 580, bottom + 95, label);
  const palette = colors[hour <= 14.5 ? 0 : hour <= 15.5 ? 1 : 2];
  const sky = gradient(art, palette);
  const water = gradient(art, ['#8b5a73', '#324460', '#152338']);
  const brass = gradient(art, ['#ffeabd', '#bf7152', '#8f4348']);
  box(art, 0, 0, 580, bottom + 95, sky, 19);
  box(art, 0, bottom + 12, 580, 83, water);
  // The skyline repeats below the screen as a reflected miniature.
  const skyline = [
    [3, 22, 26], [27, 41, 36], [71, 17, 29], [90, 25, 19], [117, 16, 40],
    [136, 49, 22], [189, 37, 28], [231, 16, 16], [250, 42, 23], [295, 30, 30],
    [329, 37, 25], [369, 14, 17], [386, 27, 29], [417, 43, 17], [464, 17, 32],
    [486, 28, 42], [519, 32, 18], [555, 23, 22]
  ];
  for (const [x, w, h] of skyline) {
    box(art, x, bottom + 17, w, h, '#272d4e');
    for (let y = 24; y < h + 13; y += 9) {
      line(art, x + 6, bottom + y, x + Math.min(14, w - 5), bottom + y, '#ad7076', 3);
    }
  }
  for (let i = 0; i < 15; i++) {
    const x = 30 + i * 35;
    const y = bottom + 48 + (i * 13) % 32;
    line(art, x, y, x + 7 + (i * 5) % 16, y, i % 3 ? '#747794' : '#f6ab7d', 2);
  }
  const hut = group(art, 'translate(285 ' + (bottom + 6) + ')');
  for (const x of [-17, 17]) line(hut, x, 0, x, 18, paper, 4);
  line(hut, -57, 17, 57, 17, paper, 3);
  shape(hut, 'M-34 4 Q-9 6 0 -6 Q9 6 34 4 L24 10 H-24Z', '#632f43', gold, 1);
  for (const side of [18, 562]) {
    box(art, side - 6, 32, 12, bottom, '#793d41', 4);
    for (const y of [44, bottom - 37]) {
      box(art, side - 11, y, 22, 32, '#e06b52', 9);
      box(art, side - 6, y, 12, 32, '#ffb26d', 6);
      line(art, side - 9, y + 2, side + 9, y + 2, ribbon, 4);
      line(art, side - 9, y + 31, side + 9, y + 31, ribbon, 4);
      line(art, side, y + 33, side, y + 43, '#f9bb69', 3);
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = 35 + i * 45;
    shape(art, 'M' + x + ' 15 q22 26 45 0', 'none', '#f1c494', 2);
    circle(art, x + 23, 28, 4, '#fff0ac');
  }
  box(art, 10, 7, 560, 12, brass, 5);
  box(art, 29, 33, 522, bottom - 28, '#703440', 6);
  box(art, 35, 38, 510, bottom - 38, sky);
  box(art, 9, bottom, 562, 12, brass, 4);
  return art;
}

export function curtain(parent, model, reading, moment, selected, label) {
  const bottom = 38 + model.height * 30;
  const art = frame(parent, model.scene.hours[moment], bottom, label);
  for (let i = 0; i < columns * model.height; i++) {
    const x = 35 + 30 * (i % columns);
    const y = bottom - 30 * (Math.floor(i / columns) + 1);
    if (opaque(reading.mask, i)) box(art, x, y, 30.25, 30.25, paper);
    else box(art, x + 1, y + 1, 28, 28, '#fffac9', 2).setAttribute('opacity', .22);
    if (opaque(selected, i)) {
      const margin = box(art, x + 2, y + 2, 26, 26, 'none', 3);
      margin.setAttribute('stroke', mint);
      margin.setAttribute('stroke-width', 1.6);
    }
    const nx = x + 15, ny = y + 15;
    if (opaque(reading.missing, i)) {
      circle(art, nx, ny, 8, 'none', '#4b2440', 3);
      circle(art, nx, ny, 5, '#ffe5b8');
    }
    if (opaque(reading.extra, i)) {
      line(art, nx - 6, ny - 6, nx + 6, ny + 6, '#ff949e', 3);
      line(art, nx - 6, ny + 6, nx + 6, ny - 6, '#ff949e', 3);
    }
  }
}

export function rig(parent, scene, moment, selected, label) {
  const art = surface(parent, 580, 164, label);
  box(art, 0, 0, 580, 164, '#111e32', 13);
  const x = i => 36 + i * 28;
  const y = distance => 25 + distance * 54;
  line(art, x(-.5), y(0), x(16.5), y(0), gold, 4);
  for (let i = 0; i < 17; i++) line(art, x(i), 20, x(i), 30, ink, 1);
  text(art, 546, 30, 'E', 17, gold);
  text(art, 546, 150, 'W', 17, gold);
  for (const d of [.5, 1, 1.5, 2]) {
    line(art, 20, y(d), 530, y(d), '#485e78', 1, '4 4');
  }
  scene.hooks.forEach(([col, , distance], i) => {
    const { dx } = displacement(distance, scene.hours[moment]);
    const a = x(col);
    const b = y(distance);
    const tip = x(col + dx);
    const color = i === selected ? mint : '#98b3cf';
    line(art, a, b, tip, y(0), color, i === selected ? 3 : 1.5);
    circle(art, tip, y(0), 5, color, ink, 1.5);
    circle(art, a, b, 13, ink, color, i === selected ? 3 : 1.5);
    text(art, a, b + 5, code(i), 15, color);
  });
}
