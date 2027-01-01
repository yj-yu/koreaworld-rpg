import { clock, duration } from '../people/journey.js';
import { eventNames } from './archive.js';

const colors = ['#ffcb84', '#91dfd2', '#baaaf3'];
const ink = '#18283b';
const white = '#edf6fc';
export const paper = id => colors[id];

function draw(parent, tag, attrs, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

function line(parent, x1, y1, x2, y2, stroke, width, dash) {
  const item = draw(parent, 'line', { x1, y1, x2, y2, stroke, 'stroke-width': width,
    'stroke-linecap': 'round' });
  if (dash) item.setAttribute('stroke-dasharray', dash);
}

function label(parent, x, y, color, text, size = 15) {
  draw(parent, 'text', {
    x, y, fill: color, 'text-anchor': 'middle', 'font-family': 'system-ui,sans-serif',
    'font-size': size, 'font-weight': 600
  }, text);
}

function face(parent, cx, cy, time, tone) {
  draw(parent, 'circle', { cx, cy, r: 24, fill: ink, stroke: tone, 'stroke-width': 3 });
  for (let n = 0; n < 12; n++) {
    const angle = n * Math.PI / 6;
    const dx = Math.sin(angle), dy = -Math.cos(angle);
    line(parent, cx + 18 * dx, cy + 18 * dy, cx + 20 * dx, cy + 20 * dy, tone, 1.5);
  }
  if (time === null) {
    label(parent, cx, cy + 7, tone, '?', 20);
    return;
  }
  const minute = (time % 3600) * Math.PI / 1800;
  const hour = (time % 43200) * Math.PI / 21600;
  line(parent, cx, cy, cx + 15 * Math.sin(minute), cy - 15 * Math.cos(minute), white, 2);
  line(parent, cx, cy, cx + 10 * Math.sin(hour), cy - 10 * Math.cos(hour), tone, 3);
  draw(parent, 'circle', { cx, cy, r: 2.5, fill: tone });
}

// A ticket shows a known or tentatively reconstructed clock and a missing
// stamp. Its direction follows the arithmetic, including reverse chains.
export function evidence(parent, file, board, card) {
  const svg = draw(parent, 'svg', { viewBox: '0 0 316 95', 'aria-hidden': 'true', focusable: 'false' });
  const tone = paper(card.who);
  const guessed = board.indexOf(card.depends);
  const start = card.anchor ?? file.stamps[guessed] ?? null;
  const target = file.stamps[board.indexOf(card.id)] ?? null;
  const first = card.sign > 0 ? 54 : 262;
  const last = 316 - first;
  draw(svg, 'path', { d: 'M10 1 H306 Q315 1 315 10 V39 a8 8 0 0 0 0 16 V85 Q315 94 306 94 H10 Q1 94 1 85 V55 a8 8 0 0 0 0 -16 V10 Q1 1 10 1 Z', fill: tone });
  for (const x of [106, 210]) line(svg, x, 5, x, 90, '#23364b77', 1.5, '2 5');
  face(svg, first, 35, start === null ? null : file.scene.start + start, tone);
  face(svg, last, 35, target === null ? null : file.scene.start + target, tone);
  label(svg, first, 81, ink, start === null ? '?' : clock(file.scene, start));
  label(svg, last, 81, ink, target === null ? '?' : clock(file.scene, target));
  line(svg, 127, 53, 189, 53, ink, 3);
  const x = card.sign > 0 ? 189 : 127;
  line(svg, x, 53, x - 9 * card.sign, 46, ink, 3);
  line(svg, x, 53, x - 9 * card.sign, 60, ink, 3);
  label(svg, 158, 35, ink, (card.sign > 0 ? '+' : '-') + duration(card.distance), 19);
}

// Fixed scales show actual time shifts, including overnight travel.
// The accessible list beside the graphic contains both exact timestamps.
export function comparison(parent, file, who, t) {
  const items = file.cards.filter(card => card.who === who);
  const low = Math.min(...items.flatMap(c => [c.time, c.opposite]));
  const high = Math.max(...items.flatMap(c => [c.time, c.opposite]));
  const scale = time => 23 + 270 * (time - low) / (high - low || 1);
  const height = 56 * items.length + 8;
  const svg = draw(parent, 'svg', {
    viewBox: '0 0 316 ' + height, 'aria-hidden': 'true', focusable: 'false'
  });
  items.forEach((card, i) => {
    const y = 42 + 56 * i;
    const a = scale(card.time);
    const b = scale(card.opposite);
    label(svg, 158, y - 18, white, t(eventNames[card.kind]), 14);
    line(svg, 16, y, 300, y, '#536b86', 2);
    line(svg, a, y, b, y, paper(who), 4);
    draw(svg, 'rect', { x: b - 7, y: y - 7, width: 14, height: 14, rx: 2,
      fill: ink, stroke: white, 'stroke-width': 2 });
    draw(svg, 'circle', { cx: a, cy: y, r: 5, fill: paper(who) });
  });
}
