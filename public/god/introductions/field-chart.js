import { projection } from './atlas.js';
import { checkRadius } from './field-course.js';

export const letter = n => 'ABCDEF'[n];
export function cardinal(tr, n) {
  return tr(['북','북동','동','남동','남','남서','서','북서'][n],
    ['N','NE','E','SE','S','SW','W','NW'][n]);
}

function shape(root, tag, attrs, text) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  if (text != null) el.textContent = text;
  root.append(el);
  return el;
}

export function fieldChart(parent, tr, course, state) {
  const { project, scale } = projection(course.stops.map(s => s.place));
  const svg = shape(parent, 'svg', { viewBox: '0 0 360 244', role: 'img',
    'aria-label': tr('방위와 축척이 표시된 약속 장소', 'Meeting points with compass and scale'),
    style: 'display:block;width:100%;max-width:520px;margin:auto' });
  shape(svg, 'rect', { width: 360, height: 244, rx: 10, fill: '#152a31' });
  const step = [100,250,500,1000,2000,5000].find(m => m * scale >= 28) ?? 5000;
  for (let x = 14; x < 355; x += step * scale) {
    shape(svg, 'path', { d: 'M' + x + ' 0v244', stroke: '#294751' });
  }
  for (let y = 14; y < 244; y += step * scale) {
    shape(svg, 'path', { d: 'M0 ' + y + 'h360', stroke: '#294751' });
  }
  shape(svg, 'path', { d: 'M14 227v5h' + (step * scale) + 'v-5', fill: 'none', stroke: '#f4d292' });
  shape(svg, 'text', { x: 19 + step * scale, y: 236, fill: '#f4d292', 'font-size': 13 }, step + ' m');
  shape(svg, 'path', { d: 'M343 7l-7 22 7-5 7 5z', fill: '#ffb48c' });
  shape(svg, 'text', { x: 343, y: 43, fill: '#ffcda2', 'text-anchor': 'middle', 'font-size': 12 }, cardinal(tr, 0));
  const points = course.stops.map(s => project(s.place));
  if (state.draft.length > 1) shape(svg, 'polyline', {
    points: state.draft.map(i => points[i].join(',')).join(' '),
    fill: 'none', stroke: state.route ? '#91ebc6' : '#f2c789', 'stroke-dasharray': '6 4', 'stroke-width': 2.5,
  });
  const placed = [];
  for (const [n, [x, y]] of points.entries()) {
    const order = state.draft.indexOf(n);
    const color = n === state.target ? '#ffd577' : order < 0 ? '#c9dfeb' :
      order < state.visits ? '#85ebc3' : '#ffb48c';
    let cx = x, cy = y;
    for (let j = 0; j < 64 && placed.some(([a,b]) => Math.hypot(cx-a, cy-b) < 28); j++) {
      const r = 28 * (1 + Math.floor(j / 8));
      cx = Math.min(324, Math.max(16, x + r * Math.cos(j * Math.PI / 4)));
      cy = Math.min(206, Math.max(16, y + r * Math.sin(j * Math.PI / 4)));
    }
    placed.push([cx, cy]);
    shape(svg, 'line', { x1: x, y1: y, x2: cx, y2: cy, stroke: color });
    shape(svg, 'circle', { cx: x, cy: y, r: 3, fill: color });
    shape(svg, 'circle', { cx, cy, r: 12, fill: color });
    shape(svg, 'text', { x: cx, y: cy + 5, 'text-anchor': 'middle', 'font-size': 14,
      'font-weight': 700, fill: '#10242c' }, letter(n));
  }
  return svg;
}

// Register just the next circle, with no reference to an NPC or to the
// simulation's destination. Replacing a course reuses the same callback.
export function fieldLayer(world = globalThis) {
  let current = null;
  function draw(ctx, X, Z) {
    const o = world.__game?.manifest?.origin;
    if (!current || !o || ![o.kx,o.kz,o.lat,o.lon].every(Number.isFinite)) return;
    const east = (current.lon - o.lon) * o.kx;
    const north = (current.lat - o.lat) * o.kz;
    const x = X(east), y = Z(-north);
    const radius = Math.abs(X(east + checkRadius) - x);
    if (![x, y, radius].every(Number.isFinite)) return;
    const size = Math.max(1, ctx.canvas.width / (ctx.canvas.getBoundingClientRect?.().width || ctx.canvas.width || 1));
    ctx.save();
    try {
      if (current.rail) {
        const xy = p => [X((p.lon-o.lon)*o.kx), Z((o.lat-p.lat)*o.kz)];
        const { start, exit, segments } = current.rail;
        ctx.lineJoin = 'round';
        for (const { color, points } of segments) {
          ctx.beginPath();
          points.forEach((p,i) => i ? ctx.lineTo(...xy(p)) : ctx.moveTo(...xy(p)));
          for (const [stroke, weight] of [['#fff',6], [color,4]]) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = weight * size;
            ctx.stroke();
          }
        }
        for (const [i,p] of [start,exit,...segments.slice(1).map(s => s.points[0])].entries()) {
          const [a,b] = xy(p);
          ctx.beginPath();
          ctx.arc(a,b,7 * size,0,2*Math.PI);
          ctx.fillStyle = i === 0 ? '#7effbd' : i === 1 ? '#ffd577' : '#fff';
          ctx.fill();
          ctx.strokeStyle = '#10252d';
          ctx.lineWidth = 2 * size;
          ctx.stroke();
        }
      }
      if (current.turns?.length) {
        ctx.beginPath();
        current.turns.forEach((t, i) => {
          const a = X((t.lon - o.lon) * o.kx), b = Z((o.lat - t.lat) * o.kz);
          if (i === 0) ctx.moveTo(a,b);
          else ctx.lineTo(a,b);
        });
        ctx.lineJoin = 'round';
        for (const [stroke, width] of [['#13242a',6], ['#88f4c0',3]]) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = width * size;
          ctx.stroke();
        }
      }
      ctx.beginPath();
      ctx.arc(x, y, Math.max(9 * size, radius), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(254,196,94,0.22)';
      ctx.fill();
      ctx.strokeStyle = '#402c1d';
      ctx.lineWidth = 5 * size;
      ctx.stroke();
      ctx.strokeStyle = '#ffcb7a';
      ctx.lineWidth = 2 * size;
      ctx.stroke();
      ctx.font = 'bold ' + 15 * size + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3 * size;
      ctx.strokeStyle = '#192c31';
      ctx.fillStyle = '#ffe4ac';
      ctx.strokeText(current.label, x, y);
      ctx.fillText(current.label, x, y);
    } finally {
      ctx.restore();
    }
  }
  function mark(course, target, turns = null, rail = null) {
    const point = course.stops[target]?.place;
    if (!point || !letter(target)) return false;
    const list = world.__mapLayers ??= [];
    if (!Array.isArray(list)) return false;
    if (!list.includes(draw)) list.push(draw);
    current = { lat: point.lat, lon: point.lon, label: letter(target), turns, rail };
    return true;
  }
  function clear() {
    const list = world.__mapLayers;
    if (Array.isArray(list) && list.includes(draw)) list.splice(list.indexOf(draw), 1);
    current = null;
  }
  return { mark, clear, active: () => !!current && Array.isArray(world.__mapLayers) && world.__mapLayers.includes(draw) };
}
