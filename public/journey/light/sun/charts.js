import {
  surface, box, circle, shape, line, text, gradient, group, gold, mint, cream, ink, code
} from '../shadow/draw.js';
import { clock, unit, seasons } from './solar.js';
import { footprint, roofs } from './garden.js';
import { landing, opening, tiles } from './window.js';

const coral = '#ff8997';
const muted = '#a7bdd0';
const accent = ['#87eade', '#ffaf9b', '#f6d16d', '#d4aaff'];
const degrees = value => Math.round(value) + '°';

function star(parent, x, y, size, color) {
  const g = group(parent, 'translate(' + x + ' ' + y + ') scale(' + size / 10 + ')');
  shape(g, 'M0 -12 Q2 -2 12 0 Q2 2 0 12 Q-2 2 -12 0 Q-2 -2 0 -12Z', color);
}

function dial(parent, model, view, focus, label, t) {
  const art = surface(parent, 480, 480, label);
  const { turn, season, height } = view.inputs;
  const { samples } = view;
  const center = 240;
  const dial = gradient(art, ['#244860', '#113244', '#142237'], true);
  const bezel = gradient(art, ['#ffe1a3', '#855840', '#e8a45e']);
  circle(art, center, center, 235, bezel);
  circle(art, center, center, 224, dial);
  const largest = Math.max(1.8, ...[...samples, ...model.target].map(p => Math.hypot(p.x, p.y)));
  const rings = Math.ceil(largest * 2);
  const scale = 390 / rings;
  const point = ({ x, y }) => [center + scale * x, center + scale * y];
  for (let j = 1; j <= rings; j++) {
    circle(art, center, center, j * scale / 2, 'none', j % 2 ? '#31566c' : '#487189', 1);
  }
  for (let i = 0; i < 60; i++) {
    const g = group(art, 'rotate(' + (turn + i * 6) + ' 240 240)');
    line(g, 240, 19, 240, i % 5 ? 24 : 32, gold, i % 5 ? 1 : 3);
    if (i % 15 === 0) {
      line(g, 240, 52, 240, 240, '#6891a6', 1, '5 5');
      const letter = text(g, 240, 49, 'NESW'[i / 15], 16, i ? cream : gold);
      letter.setAttribute('transform', 'rotate(' + -(turn + i * 6) + ' 240 43)');
    }
  }
  model.target.forEach((p, i) => {
    const [x, y] = point(p);
    if (i) line(art, ...point(model.target[i - 1]), x, y, muted, 2, '5 5');
    circle(art, x, y, i === focus ? 14 : 10, ink, accent[i], i === focus ? 4 : 2);
    text(art, x, y + 5, code(i), 14, accent[i]);
  });
  samples.forEach((p, i) => {
    const [x, y] = point(p);
    line(art, center, center, x, y, '#091222', i === focus ? 11 : 5);
    line(art, center, center, x, y, accent[i], i === focus ? 3 : 1.5);
    circle(art, x, y, i === focus ? 8 : 5, accent[i], ink, 2);
    if (view.matches[i]) star(art, x, y, 9, cream);
  });
  circle(art, center, center, 9, gold, '#875536', 3);
  circle(art, center, center, 4, cream);
  const current = samples[focus], goal = model.target[focus];
  const xy = p => unit(p.x) + ', ' + unit(p.y);
  return [
    t(seasons[season]) + ' / ' + clock(current.hour) + ' / ' +
      t(['태양 고도', 'Sun elevation']) + ' ' + degrees(current.altitude) + ' / ' +
      t(['막대', 'Rod']) + ' ' + unit(height),
    code(focus) + ' / ' + t(['현재 점', 'Current dot']) + ' (' + xy(current) + ') / ' +
      t(['목표 고리', 'Target ring']) + ' (' + xy(goal) + ')',
    t(['오른쪽과 아래가 양수예요. 고리 중심에서 2.5cm 안에 들어가세요. 원 간격은 0.5m예요.',
      'Positive axes point right and down. Stay within 2.5 cm of the target. Rings are 0.5 m apart.'])
  ];
}

export function plant(parent, x, y, size, color) {
  const g = group(parent, 'translate(' + x + ' ' + y + ') scale(' + size / 14 + ')');
  shape(g, 'M0 11 Q-17 9 -12 -6 Q0 -6 0 6 Q0 -7 12 -9 Q16 6 0 11Z', color);
  shape(g, 'M-8 0 L0 9 L9 -3 M0 9V-10', 'none', '#173940', 1.6);
  circle(g, 0, -10, 4, '#fff5c2');
}

export function planter(art, x, y, shaded, wanted) {
  const bg = shaded ? '#253b53' : '#ffe5ac';
  const fg = shaded ? '#99c5df' : '#9d553a';
  box(art, x - 27, y - 27, 54, 54, bg, 9);
  if (shaded) shape(art, 'M' + (x - 6) + ' ' + (y - 14) +
    'a15 15 0 1 0 21 20 a18 18 0 0 1 -21 -20Z', fg);
  else {
    circle(art, x, y, 8, fg);
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4;
      line(art, x + 13 * Math.cos(a), y + 13 * Math.sin(a), x + 18 * Math.cos(a), y + 18 * Math.sin(a), fg, 2.5);
    }
  }
  if (shaded !== wanted) {
    const frame = box(art, x - 24, y - 24, 48, 48, 'none', 9);
    frame.setAttribute('stroke', shaded ? gold : '#af2e4a');
    frame.setAttribute('stroke-width', 4);
    circle(art, x + 15, y - 15, 10, '#9b233d');
    text(art, x + 15, y - 10, '!', 15);
  }
}

function garden(parent, model, view, focus, label, t) {
  const art = surface(parent, 480, 480, label);
  box(art, 0, 0, 480, 480, '#143743', 18);
  for (let i = 0; i < 8; i++) {
    const coord = 30 + 60 * i;
    text(art, coord, 20, i, 15);
    text(art, 14, coord + 5, i, 15);
  }
  text(art, 467, 20, 'E', 15, gold);
  text(art, 14, 472, 'S', 15, gold);
  let sunlit = 0;
  const needs = [];
  for (let index = 0; index < 49; index++) {
    const k = focus * 49 + index;
    const col = index % 7, row = Math.floor(index / 7);
    const x = 60 + col * 60, y = 60 + row * 60;
    planter(art, x, y, view.samples[k], model.target[k]);
    if (!view.samples[k]) sunlit++;
    if (!view.matches[k]) needs.push({ col, row, shade: model.target[k] });
  }
  const sky = model.skies[focus];
  const canopies = roofs(model.sizes, view.inputs);
  canopies.forEach((roof, i) => {
    const { x, y, width, depth } = roof;
    const shadow = footprint(roof, sky);
    const a = 30 + 60 * x, b = 30 + 60 * y;
    const frame = box(art, a - 30 * width, b - 30 * depth, 60 * width, 60 * depth, 'none', 7);
    frame.setAttribute('stroke', accent[i]);
    frame.setAttribute('stroke-width', 4);
    frame.setAttribute('stroke-dasharray', '10 6');
    line(art, a, b, 30 + 60 * shadow.x, 30 + 60 * shadow.y, ink, 4);
    line(art, a, b, 30 + 60 * shadow.x, 30 + 60 * shadow.y, accent[i], 2);
    circle(art, a, b, 13, ink, accent[i], 3);
    text(art, a, b + 5, code(i), 15, accent[i]);
  });
  const next = needs[0];
  return [
    t(seasons[model.season]) + ' / ' + clock(model.hours[focus]) + ' / ' +
      t(['햇빛', 'Sun']) + ' ' + sunlit + ' / ' + t(['그늘', 'Shade']) + ' ' + (49 - sunlit),
    next ? t(['첫 느낌표', 'First mismatch']) + ' (' + (next.col + .5) + ', ' + (next.row + .5) + ') / ' +
      (next.shade ? t(['그늘 필요', 'Needs shade']) : t(['햇빛 필요', 'Needs sun'])) :
      t(['이 시각은 다 맞았어요.', 'This time matches.']),
    canopies.map((r, i) => code(i) + ' (' + r.x + ', ' + r.y + ') / ' +
      t(['높이', 'Height']) + ' ' + unit(r.h)).join('   ')
  ];
}

function section(parent, model, view, focus, label, t) {
  const art = surface(parent, 500, 425, label);
  const sky = model.skies[focus];
  const window = opening(view.inputs, sky);
  const { sill, head, eave, top, slope, clear } = window;
  const X = x => 128 + 78 * x, Y = z => 376 - 78 * z;
  const bg = gradient(art, ['#3b7991', '#ffc785']);
  box(art, 0, 0, 500, 425, bg, 15);
  circle(art, 47, 55, 25, '#fff6be');
  shape(art, 'M0 300 L47 205 L79 283 L125 248 V380 H0Z', '#437871');
  box(art, X(0), 0, 372, 425, '#142638');
  for (let i = 0; i <= 4; i++) {
    line(art, X(0), Y(i), X(4), Y(i), '#34495f');
    line(art, X(i), Y(0), X(i), Y(4), '#34495f');
    text(art, X(i), 413, i, 15);
    text(art, 479, Y(i) + 5, i, 15);
  }
  if (clear) {
    const start = landing(window, sill), end = landing(window, top);
    const polygon = [[0, sill], [start.x, start.z]];
    if (start.x < 4 && end.z > 0) polygon.push([4, 0]);
    polygon.push([end.x, end.z], [0, top]);
    const d = polygon.map(([x, z], i) => (i ? 'L' : 'M') + X(x) + ' ' + Y(z)).join(' ');
    shape(art, d + 'Z', '#ffcc7e').setAttribute('opacity', .28);
    for (const [z, end] of [[sill, start], [top, landing(window, top)]]) {
      line(art, X(-1.5), Y(z + slope * 1.5), X(end.x), Y(end.z), gold, 3);
    }
  } else {
    line(art, X(0), Y(top), X(-view.inputs.reach), Y(eave), '#d56135', 3, '5 4');
  }
  box(art, X(0) - 12, 0, 12, Y(head), '#bd815e', 2);
  box(art, X(0) - 12, Y(sill), 12, 382 - Y(sill), '#bd815e', 2);
  line(art, X(0), Y(sill), X(0), Y(head), mint, 4);
  line(art, X(0), Y(eave), X(-view.inputs.reach), Y(eave), '#5d3941', 9);
  line(art, X(0), Y(eave) - 2, X(-view.inputs.reach), Y(eave) - 2, gold, 3);
  let first = -1, count = 0;
  tiles.forEach(({ x, z }, i) => {
    const k = 32 * focus + i;
    if (!view.matches[k] && first < 0) first = i;
    if (view.samples[k]) count++;
    const fill = view.samples[k] ? '#ffe2a5' : '#476176';
    const a = X(x) + (i < 16 ? 0 : 9), b = Y(z) + (i < 16 ? 9 : 0);
    box(art, a - 8, b - 8, 16, 16, fill, 3);
    if (!view.matches[k]) {
      circle(art, a, b, 9, '#ac334b');
      text(art, a, b + 5, model.target[k] ? '+' : '−', 17);
    }
  });
  const [season, hour] = model.periods[focus];
  return [
    t(seasons[season]) + ' / ' + clock(hour) + ' / ' +
      t(['통과 높이', 'Open band']) + ' ' + unit(Math.max(0, top - sill)),
    t(['밝은 타일', 'Lit tiles']) + ' ' + count + '/32 / ' +
      (first < 0 ? t(['이 장면 완성', 'Matched']) :
        (first < 16 ? t(['바닥', 'Floor']) : t(['벽', 'Wall'])) + ' ' + (1 + first % 16) +
        (model.target[focus * 32 + first] ? t(['에 빛 필요', ' needs sun']) : t(['에 그늘 필요', ' needs shade']))),
    t(['노란 타일은 햇빛, 푸른 타일은 그늘이에요. +에는 빛을 더하고 −에서는 빛을 빼세요.',
      'Gold tiles get sunlight. Blue tiles are shaded. Add light at + and block it at −.'])
  ];
}

export const charts = [dial, garden, section];
