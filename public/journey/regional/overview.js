import { offset } from './plan.js';

const colors = { rural:'#f7d88e', islands:'#8bceff', trails:'#99ecd2' };
export const color = kind => colors[kind] || 'var(--dim)';

// Plot the selected stops, with no line between them. The player's position
// is included only when it would not compress the itinerary into one dot.
export function overview(stops, position, t, current) {
  const root = document.createElement('div');
  const known = stops.filter(Boolean);
  if (known.length < 2) return root;
  const anchor = known[0];
  const points = stops.map(stop => offset(anchor, stop));
  const extent = Math.max(1000, ...points.map(p => p?.distance ?? 0));
  const me = offset(anchor, position);
  const showMe = me && me.distance < extent * 1.6;
  const all = points.filter(Boolean);
  if (showMe) all.push(me);
  const min = axis => Math.min(...all.map(p => p[axis]));
  const max = axis => Math.max(...all.map(p => p[axis]));
  const dx = max('east') - min('east'), dy = max('north') - min('north');
  const scale = Math.min(220 / Math.max(dx, 1), 95 / Math.max(dy, 1), .15);
  const x = p => 144 + (p.east - min('east') - dx / 2) * scale;
  const y = p => 74 - (p.north - min('north') - dy / 2) * scale;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 288 158');
  svg.setAttribute('width', '100%');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'display:block;background:var(--surface);border-radius:14px';
  function draw(tag, attrs, text) {
    const node = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text) node.textContent = text;
    svg.append(node);
  }
  const label = (px, py, text, fill) => draw('text', { x:px, y:py, fill, 'font-size':12,
    'font-weight':700, 'text-anchor':'middle' }, text);
  draw('path', { d:'M268 29V12l-5 6m5-6 5 6', stroke:'#c2d0df', 'stroke-width':1.5, fill:'none' });
  label(268, 43, 'N', '#c2d0df');
  const metres = [100000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100].find(m => m * scale <= 72);
  const len = metres * scale;
  draw('path', { d:'M12 140v4h' + len + 'v-4', stroke:'#c2d0df', fill:'none' });
  label(42 + len, 148, metres >= 1000 ? metres / 1000 + ' km' : metres + ' m', '#c2d0df');
  if (showMe) draw('circle', { cx:x(me), cy:y(me), r:5, stroke:'white', fill:'#416cec', 'stroke-width':2 });
  const used = [];
  for (const [i, p] of points.entries()) {
    if (!p) continue;
    const px = x(p), py = y(p);
    const ink = color(stops[i].kind);
    let cx = px, cy = py;
    // Separate coincident pier and farm labels without shifting the anchor.
    for (let step = 1; step <= 72 && used.some(([a, b]) => Math.hypot(cx-a, cy-b) < 23); step++) {
      const r = 24 * Math.ceil(step / 12);
      cx = Math.min(251, Math.max(15, px + r * Math.cos(step * Math.PI / 6)));
      cy = Math.min(122, Math.max(15, py + r * Math.sin(step * Math.PI / 6)));
    }
    used.push([cx, cy]);
    draw('line', { x1:px, y1:py, x2:cx, y2:cy, stroke:ink });
    if (i === current) draw('circle', { cx, cy, r:13, stroke:'#fff', 'stroke-width':1.5, fill:'none' });
    draw('circle', { cx, cy, r:10, fill:i < current ? '#9fb0c7' : ink });
    label(cx, cy + 4, i < current ? '✓' : String(i + 1), '#102236');
  }
  root.append(svg);
  const note = document.createElement('small');
  note.style.color = 'var(--dim)';
  note.textContent = t('번호는 방문 순서이며 거리는 직선 기준이에요.');
  root.append(note);
  return root;
}
