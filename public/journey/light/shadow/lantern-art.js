import { box, circle, gold, gradient, group, ink, line, mint, shape, surface } from './draw.js';
import { open } from './stencil.js';

export const swatches = [
  ['#ffcb69', '#fff2ac', '#eb7444'],
  ['#84efdc', '#d9fff2', '#268bb5'],
  ['#e6a4ff', '#ffe6ff', '#b752ac'],
  ['#afc9ff', '#ecf4ff', '#6879d9'],
  ['#f9839b', '#ffefcf', '#cd3f57']
];

export function hole(parent, x, y, size, color, form = 0) {
  if (form === 0) {
    const flower = group(parent, 'translate(' + x + ' ' + y + ') scale(' + size / 10 + ')');
    shape(flower, 'M0 -10 Q3 -9 4 -4 Q9 -3 10 0 Q9 3 4 4 Q3 9 0 10 Q-3 9 -4 4 Q-9 3 -10 0 Q-9 -3 -4 -4 Q-3 -9 0 -10Z', color);
  } else if (form === 1) {
    circle(parent, x, y, size * .87, color);
  } else {
    const a = size * .75;
    const tile = box(parent, x - a, y - a, a * 2, a * 2, color, 3);
    tile.setAttribute('transform', 'rotate(45 ' + x + ' ' + y + ')');
  }
}

// The same square lamp frame supports both inspected puzzles and the
// free studio. Apertures are ideal point samples, rendered as cut paper.
export function lanternArt(parent, options) {
  const { n, lit, target = null, selection = null, tint = 0, form = 0,
    description, on = true, brightness = 1 } = options;
  const art = surface(parent, 500, 500, description);
  const [color, pale, dark] = swatches[tint];
  const glow = gradient(art, [dark, '#1a2439', ink], true);
  const paper = gradient(art, [pale, color, dark], true);
  const metal = gradient(art, ['#fcd98d', '#9f5e44', '#773d35']);
  box(art, 0, 0, 500, 500, ink, 18);
  if (on) box(art, 0, 0, 500, 500, glow, 18).setAttribute('opacity', brightness);
  for (let x = 82; x < 500; x += 168) {
    const top = x === 250 ? 10 : 43;
    shape(art, 'M' + x + ' 66 Q' + x + ' ' + top + ' 250 0', 'none', '#ad6c4a', 5);
  }
  for (const x of [51, 449]) {
    line(art, x, 79, x, 394, '#663649', 9);
    for (let y = 113; y < 402; y += 65) {
      circle(art, x, y, 11, '#8c4346', '#fece78', 3);
      circle(art, x, y, 5, gold);
    }
  }
  box(art, 57, 55, 386, 390, '#6a3642', 23);
  box(art, 67, 63, 366, 371, '#172036', 17);
  box(art, 70, 67, 360, 362, 'none', 12).setAttribute('stroke', gold);
  box(art, 31, 46, 438, 13, metal, 6);
  box(art, 30, 436, 440, 13, metal, 6);
  const pitch = 350 / n;
  for (let i = 0; i < n * n; i++) {
    const x = 75 + (i % n + .5) * pitch;
    const y = 75 + (Math.floor(i / n) + .5) * pitch;
    const cut = open(lit, i);
    const wanted = target !== null && open(target, i);
    const r = pitch * .32;
    box(art, x - pitch * .47, y - pitch * .47, pitch * .94, pitch * .94, '#233248', 5);
    if (cut) {
      if (on) circle(art, x, y, pitch * .53, color).setAttribute('opacity', .15 * brightness);
      hole(art, x, y, r, on ? paper : '#344258', form);
      if (on && brightness < 1) {
        circle(art, x, y, r * 1.11, ink).setAttribute('opacity', 1 - brightness);
      }
    } else {
      circle(art, x, y, 3, '#4a6077');
    }
    if (wanted && !cut) {
      const a = pitch * .32;
      shape(art, 'M' + x + ' ' + (y - a) + 'l' + a + ' ' + a + 'l-' + a + ' ' + a +
        'l-' + a + ' -' + a + 'Z', 'none', mint, 3);
    }
    if (target !== null && cut && !wanted) {
      for (const slope of [1, -1]) {
        const r2 = r * .55;
        line(art, x - r2, y - r2 * slope, x + r2, y + r2 * slope, '#93263e', 5);
      }
    }
    if (selection === i) {
      const frame = box(art, x - pitch * .47, y - pitch * .47, pitch * .94, pitch * .94, 'none', 5);
      frame.setAttribute('stroke', '#ffffff');
      frame.setAttribute('stroke-width', 3);
    }
  }
  for (const x of [85, 250, 415]) {
    line(art, x, 448, x, 464, gold, 3);
    circle(art, x, 461, 6, '#ffba6c', '#964440', 2);
    shape(art, 'M' + x + ' 468 l-8 23 h16 Z', '#d85558', '#9c3f50', 1.5);
    line(art, x, 468, x, 492, '#ffb971', 2);
  }
  return art;
}

// A visible top notch and the pin on the left or right make the actual
// orientation and mirrored side readable even on a symmetric paper.
export function miniature(parent, n, plate, description, selection = null, color = gold) {
  const art = surface(parent, 112, 112, description);
  box(art, 0, 0, 112, 112, '#273a54', 10);
  const outline = group(art, 'rotate(' + plate.angle * 90 + ' 56 56)');
  shape(outline, 'M48 2 h16 l-8 8 Z', color);
  circle(outline, plate.mirrored ? 100 : 12, 6, 3.5, mint);
  for (let i = 0; i < n * n; i++) {
    const pitch = 90 / n;
    const x = 11 + (i % n + .5) * pitch;
    const y = 11 + (Math.floor(i / n) + .5) * pitch;
    box(art, x - pitch * .42, y - pitch * .42, pitch * .84, pitch * .84,
      open(plate.mask, i) ? color : '#101928', 2.5);
    if (selection === i) circle(art, x, y, pitch * .53, 'none', '#fff', 2);
  }
  return art;
}
