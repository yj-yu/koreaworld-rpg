import { clock } from '../people/journey.js';

export const tones = ['#ffc97e', '#92e4d6', '#c2b0fa'];

function draw(parent, tag, attrs, text) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  if (text != null) el.textContent = text;
  parent.append(el);
  return el;
}

function rect(svg, x, y, width, height, fill, radius = 0) {
  return draw(svg, 'rect', { x, y, width, height, fill, rx: radius });
}

function text(svg, x, y, anchor, label) {
  draw(svg, 'text', {
    x, y, 'font-size': 14, fill: '#e4f0ff',
    'font-family': 'system-ui,sans-serif', 'text-anchor': anchor
  }, label);
}

// All three rows use a shared scale across midnight. Horizontal stripes
// show host availability, triangles show guest arrival and an outlined
// interval is the uncommitted placement.
export function chart(container, game) {
  const { station, preview, current } = game;
  const { start, end, show, riders, scene } = station;
  const x = time => 33 + (time - start) / (end - start) * 321;
  const width = length => 321 * length / (end - start);
  container.replaceChildren();
  const svg = draw(container, 'svg', {
    viewBox: '0 0 364 164', 'aria-hidden': 'true', focusable: 'false'
  });
  rect(svg, 0, 0, 364, 164, '#0c1c2e', 12);
  const [a, b] = show.blackout;
  for (let n = start; n < end; n += 120) rect(svg, x(n), 28, .8, 123, '#263c53');
  rect(svg, x(a), 27, width(b - a), 125, '#793c52', 2);
  for (let i = 0; i < 3; i++) {
    const y = 49 + 41 * i;
    const rider = riders[i];
    const tone = tones[i];
    draw(svg, 'circle', { cx: 16, cy: y, r: 11, fill: tone });
    draw(svg, 'text', { x: 16, y: y + 5, fill: '#0b1f34', 'font-size': 15,
      'text-anchor': 'middle', 'font-weight': 700 }, i + 1);
    rect(svg, x(start), y - 1, width(end - start), 2, '#6b7d92');
    const item = preview.items[i];
    const [open, close] = rider.windows[item?.mode ?? 0];
    rect(svg, x(open), y - 3, width(close - open), 6, tone, 2).setAttribute('opacity', '.54');
    if (current.items[i] && current.items[i] !== item) {
      const old = current.items[i];
      rect(svg, x(old.start), y - 9, width(old.end - old.start), 18, '#dceafe55', 3);
    }
    if (item) {
      const conflict = preview.issues.some(issue => issue.ids.includes(i));
      const box = rect(svg, x(item.start), y - 9, width(item.end - item.start), 18,
        conflict ? '#fa7c83' : tone, 3);
      box.setAttribute('stroke', '#f3fcff');
      box.setAttribute('stroke-width', game.who === i ? 2 : 0);
      for (let sec = 30; sec < item.end - item.start; sec += 30) {
        rect(svg, x(item.start + sec), y - 4, 1, 8, '#13253d66');
      }
    }
    const arrival = x(item?.ready ?? rider.trip.arrival);
    draw(svg, 'path', { d: 'M' + arrival + ' ' + (y + 9) + ' l-5 8 h10 Z', fill: tone });
  }
  text(svg, 8, 18, 'start', clock(scene, start));
  text(svg, 182, 18, 'middle', clock(scene, Math.round((start + end) / 2)));
  text(svg, 355, 18, 'end', clock(scene, end));
}
