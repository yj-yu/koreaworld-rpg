import { button, element } from '../directory-controls.js';
import { orientation, fixtures, location, hues, swatches, symbols, size, span } from './optics.js';

const scale = 100;
const x = at => (at % span + .5) * scale;
const y = at => (Math.floor(at / span) + .5) * scale;
const ink = '#18182c';

export function describe(t, item, state) {
  const a = orientation(item, state);
  const hue = mask => t(...hues[mask]);
  const direction = [t('위', 'North'), t('오른쪽', 'East'), t('아래', 'South'), t('왼쪽', 'West')];
  const diagonal = [t('오른쪽 위', 'Rising'), t('오른쪽 아래', 'Falling')];
  let suffix = '';
  switch (item.type) {
    case 'lamp': suffix = direction[a] + ' / ' + hue(item.mask); break;
    case 'gel': suffix = hue(item.count === 1 ? item.mask : [1, 2, 4, 7][a]); break;
    case 'window': suffix = hue(item.mask); break;
    case 'shutter': suffix = a ? t('가로', 'Horizontal') : t('세로', 'Vertical'); break;
    case 'mirror': case 'splitter': suffix = diagonal[a]; break;
    case 'prism': suffix = a ? t('빨강을 오른쪽으로', 'Red bends right') : t('빨강을 왼쪽으로', 'Red bends left'); break;
  }
  return location(item.at) + ' / ' + t(...fixtures[item.type]) + (suffix ? ' / ' + suffix : '');
}

function line(ctx, x1, y1, x2, y2, width, color) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function circ(ctx, radius, fill) {
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function caption(ctx, text, color, font = 30) {
  ctx.font = 'bold ' + font + 'px system-ui';
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(text, 0, 1);
}

function part(ctx, item, state, mask) {
  const a = orientation(item, state);
  ctx.save();
  ctx.translate(x(item.at), y(item.at));
  if (item.count > 1) {
    ctx.fillStyle = '#ffcf83';
    ctx.fillRect(28, -43, 14, 6);
    ctx.fillRect(36, -43, 6, 14);
  }
  switch (item.type) {
    case 'mirror':
    case 'splitter': {
      const d = a ? 29 : -29;
      line(ctx, -29, -d, 29, d, 14, ink);
      if (item.type === 'splitter') ctx.setLineDash([8, 14]);
      line(ctx, -29, -d, 29, d, 8, '#f4f4fa');
      break;
    }
    case 'lamp':
      ctx.save();
      ctx.rotate(a * Math.PI / 2);
      ctx.fillStyle = swatches[item.mask];
      ctx.fill(new Path2D('M-18 -24 L0 -46 L18 -24Z'));
      ctx.restore();
      circ(ctx, 25, swatches[item.mask]);
      caption(ctx, symbols[item.mask], ink);
      break;
    case 'window':
      ctx.fillStyle = swatches[item.mask];
      ctx.fillRect(-32, -32, 64, 64);
      ctx.fillStyle = ink;
      ctx.fillRect(-24, -24, 48, 48);
      caption(ctx, mask === item.mask ? '✓' : symbols[item.mask], swatches[item.mask], 34);
      if (mask && mask !== item.mask) {
        ctx.translate(24, 24);
        circ(ctx, 16, swatches[mask]);
        caption(ctx, symbols[mask], ink, 21);
      }
      break;
    case 'safety':
      circ(ctx, 31, mask ? '#ff9891' : ink);
      caption(ctx, mask ? '!' : '×', mask ? ink : '#efcda8', 45);
      break;
    case 'wall':
      ctx.fillStyle = '#786577';
      ctx.fillRect(-40, -36, 80, 72);
      for (const row of [-13, 13]) line(ctx, -39, row, 39, row, 5, ink);
      line(ctx, 5, -36, 5, -13, 4, ink);
      line(ctx, -17, -13, -17, 13, 4, ink);
      line(ctx, 5, 13, 5, 36, 4, ink);
      break;
    case 'prism':
      ctx.fillStyle = '#ece1fc';
      ctx.fill(new Path2D('M0 -38 L35 27 L-35 27Z'));
      ctx.translate(0, 6);
      caption(ctx, a ? '↷' : '↶', '#892738', 32);
      break;
    case 'shutter':
      ctx.rotate(a * Math.PI / 2);
      for (const side of [-1, 1]) line(ctx, side * 18, -32, side * 18, 32, 13, '#ffe0ae');
      break;
    case 'gel': {
      const color = item.count === 1 ? item.mask : [1, 2, 4, 7][a];
      ctx.fillStyle = swatches[color];
      ctx.fill(new Path2D('M0 -38 L38 0 L0 38 L-38 0Z'));
      caption(ctx, symbols[color], ink, 27);
      break;
    }
  }
  ctx.restore();
}

// Combine coincident light segments before painting. Two rays that cross
// only at a point remain legible as separate, uninterrupted paths.
export function paintPlot(canvas, plan, state, beam, depth = Infinity, focus = -1) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / 700, 0, 0, canvas.height / 700, 0, 0);
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 700, 700);
  for (const { at, count } of plan.board) {
    ctx.fillStyle = at === focus ? '#76513c' : count > 1 ? '#463553' : '#25253d';
    ctx.fillRect(x(at) - 48, y(at) - 48, 96, 96);
  }
  const edges = new Map();
  const masks = new Uint8Array(size);
  for (const { at, to, mask, depth: n } of beam.rays) {
    if (n >= depth) continue;
    masks[to] |= mask;
    const id = Math.min(at, to) * size + Math.max(at, to);
    edges.set(id, (edges.get(id) || 0) | mask);
  }
  ctx.lineCap = 'round';
  for (const [id, mask] of edges) {
    const a = Math.floor(id / size), b = id % size;
    const color = swatches[mask];
    line(ctx, x(a), y(a), x(b), y(b), 20, color + '31');
    line(ctx, x(a), y(a), x(b), y(b), 8, color);
  }
  for (const item of plan.board) part(ctx, item, state, masks[item.at]);
}

export function plotGrid(parent, t, choose) {
  const frame = element('div', parent, null, 'st-beams');
  const canvas = element('canvas', frame);
  canvas.width = canvas.height = 1050;
  canvas.setAttribute('aria-hidden', 'true');
  const overlay = element('div', frame, null, 'st-beam-keys');
  const keys = Array.from({ length: size }, (_, at) => button(overlay, '', () => choose(at)));
  return (game, beam, depth, focus) => {
    const { plan, state } = game;
    paintPlot(canvas, plan, state, beam, depth, focus);
    for (const item of plan.board) {
      const key = keys[item.at];
      const label = describe(t, item, state);
      key.disabled = item.count === 1 || beam.complete;
      key.title = label;
      key.setAttribute('aria-label', label);
    }
  };
}
