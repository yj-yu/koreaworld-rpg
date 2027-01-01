import { formatClock } from './city-calendar.js';

const ns = 'http://www.w3.org/2000/svg';
function shape(root, tag, attrs, text) {
  const node = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text != null) node.textContent = text;
  root.append(node);
  return node;
}

function dial(root, x, time, label, color) {
  const group = shape(root, 'g', { transform: 'translate(' + x + ' 53)' });
  shape(group, 'circle', { r: 33, fill: '#1d3033', stroke: color, 'stroke-width': 2 });
  for (let i = 0; i < 12; i++) {
    shape(group, 'path', { d: 'M0 -29 v' + (i % 3 ? 3 : 6), transform: 'rotate(' + i * 30 + ')',
      stroke: color, 'stroke-width': i % 3 ? 1 : 2 });
  }
  for (const [angle, length, width] of [[time * .5, 15, 4], [time * 6, 24, 2]]) {
    shape(group, 'path', { d: 'M0 3 V-' + length, transform: 'rotate(' + angle + ')',
      stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' });
  }
  shape(group, 'circle', { r: 3, fill: '#fff' });
  const style = { x: 0, fill: color, 'text-anchor': 'middle', 'font-size': 12 };
  shape(group, 'text', { ...style, y: 49, 'font-weight': 700 }, formatClock(time));
  shape(group, 'text', { ...style, y: 64 }, label);
}

export function contactPrint(ui, parent, printed, row, frame) {
  const { tr } = ui;
  const time = row.log[frame].begin;
  const a = tr('사진', 'Photo'), b = tr('약속', 'Meeting');
  const label = a + ' ' + formatClock(printed) + ' / ' + b + ' ' + formatClock(time);
  const svg = shape(parent, 'svg', { viewBox: '0 0 288 138', role: 'img', 'aria-label': label,
    style: 'display:block;width:100%;max-width:420px;margin:auto' });
  shape(svg, 'rect', { width: 288, height: 138, rx: 6, fill: '#101b21' });
  for (let x = 7; x < 282; x += 14) {
    for (const y of [5, 127]) shape(svg, 'rect', { x, y, width: 7, height: 5, rx: 1, fill: '#536c71' });
  }
  dial(svg, 68, printed, a, '#ffcb87');
  dial(svg, 220, time, b, '#91e7db');
  shape(svg, 'path', { d: 'M144 15 V122', stroke: '#758889', 'stroke-dasharray': '2 3' });
  return svg;
}

export function contactLine(ui, parent, row, frame, describe) {
  const { tr, add } = ui;
  const start = row.log[0].begin, span = row.time - start;
  const strip = add(parent, 'div');
  strip.style.cssText = 'display:flex;height:15px;border-radius:4px;overflow:hidden;margin:6px 0';
  const colors = ['#e8a379', '#6da8cb', '#9be2bd'];
  for (const [i, m] of row.log.entries()) {
    for (const [j, duration] of [m.trip.minutes, m.wait, m.end - m.begin].entries()) {
      if (!duration) continue;
      const part = add(strip, 'span');
      part.style.width = (100 * duration / span) + '%';
      part.style.background = colors[j];
      if (i === frame && j === 2) part.style.outline = '2px solid white';
    }
  }
  const legend = add(parent, 'nav');
  for (const [i, text] of [tr('이동', 'Travel'), tr('대기', 'Wait'), tr('만남', 'Visit')].entries()) {
    add(legend, 'small', '■ ' + text).style.color = colors[i];
  }
  for (const [i, m] of row.log.entries()) {
    const line = add(parent, 'p');
    const name = (i + 1) + ' / ' + describe(m.to);
    add(line, 'span', name, i === frame ? 'ok' : '');
    add(line, 'small', formatClock(m.begin) + ' ~ ' + formatClock(m.end) +
      (i ? ' / ' + (m.ride ? tr('승차 ', 'Ride ') : tr('도보 ', 'Walk ')) +
        m.trip.minutes + tr('분, 대기 ', ' min, wait ') + m.wait + tr('분', ' min') : ''));
  }
}
