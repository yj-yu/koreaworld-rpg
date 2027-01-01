import { beam, colorNames, paint, sensors, shadow, wall } from './penumbra.js';
import { box, circle, code, cream, gold, gradient, ink, line, mint, shape, surface, text } from './draw.js';

export const symbols = ['×', 'R', 'C', '+'];
const x = value => 288 + 31 * value;
const y = depth => 57 + 18 * depth;

function lampArt(parent, origin, light) {
  const color = paint[light + 1];
  const cx = x(origin);
  const halo = gradient(parent, [color, '#18243a'], true);
  circle(parent, cx, y(0), 31, halo).setAttribute('opacity', .56);
  box(parent, cx - 24, 7, 48, 33, color, 8);
  box(parent, cx - 14, 36, 28, 13, '#59667f', 5);
  text(parent, cx, 31, symbols[light + 1], 21, ink);
  circle(parent, cx, y(0), 9, color, cream, 2);
}

// Each color covers the receiver except for the union of its projected
// shutter intervals. Draw these intervals independently of the detectors.
export function bandsFor(lamp, shutters) {
  const intervals = shutters.map(item => shadow(lamp, item)).sort((a, b) => a[0] - b[0]);
  const openIntervals = [];
  let cursor = -8.5;
  for (const [a, b] of intervals) {
    if (a > cursor && cursor < 8.5) openIntervals.push([cursor, Math.min(8.5, a)]);
    cursor = Math.max(cursor, b);
  }
  if (cursor < 8.5) openIntervals.push([cursor, 8.5]);
  return openIntervals;
}

function swatch(parent, cx, cy, mask, selected) {
  const square = box(parent, cx - 14, cy, 28, 33, paint[mask], 4);
  square.setAttribute('stroke', selected ? '#fff' : '#576882');
  square.setAttribute('stroke-width', selected ? 2.5 : 1);
  text(parent, cx, cy + 23, symbols[mask], 18, mask === 0 ? cream : ink);
}

export function screen(parent, model, view, selected, allRays, t) {
  const abbr = masks => masks.map(mask => symbols[mask]).join(' ');
  const description = t(['현재 빛', 'Observed']) + ' ' + abbr(view.light) + '. ' +
    t(['목표', 'Target']) + ' ' + abbr(model.target);
  const art = surface(parent, 576, 420, description);
  const night = gradient(art, ['#18243a', '#091429']);
  box(art, 0, 0, 576, 420, night, 17);
  for (let n = -8; n <= 8; n++) {
    line(art, x(n), y(0), x(n), y(wall), n === 0 ? '#45587a' : '#23304a', 1);
    if (n % 2 === 0) text(art, x(n), 75, n, 12, '#b7c6e0');
  }
  for (let i = 0; i <= wall; i += 2) {
    line(art, 23, y(i), 553, y(i), '#293854');
    text(art, 11, y(i) + 4, i, 12, '#b7c6e0');
  }
  view.lamps.forEach((lamp, index) => {
    const color = paint[index + 1];
    // Subtle cones before the first shutter are deliberately separated
    // from the exact rays so the blocked region stays dark.
    const depth = Math.min(...view.shutters.map(s => s.depth));
    const left = lamp + (-8.5 - lamp) * depth / wall;
    const right = lamp + (8.5 - lamp) * depth / wall;
    shape(art, 'M' + x(lamp) + ' ' + y(0) + ' L' + x(left) + ' ' + y(depth) +
      ' H' + x(right) + ' Z', color).setAttribute('opacity', .11);
    for (const [i, detector] of sensors.entries()) {
      if (i === selected || !allRays) continue;
      const ray = beam(lamp, detector, view.shutters);
      line(art, x(lamp), y(0), x(ray.x), y(ray.depth), color, 1.5).setAttribute('opacity', .37);
    }
    for (const [lo, hi] of bandsFor(lamp, view.shutters)) {
      box(art, x(lo), y(wall) + index * 6, x(hi) - x(lo), 4, color, 1);
    }
  });
  view.lamps.forEach((lamp, index) => {
    const detector = sensors[selected];
    const color = paint[index + 1];
    const ray = beam(lamp, detector, view.shutters);
    if (ray.stopped) {
      line(art, x(ray.x), y(ray.depth), x(detector), y(wall), '#9aabc8', 1.5, '3 5');
    }
    line(art, x(lamp), y(0), x(ray.x), y(ray.depth), color, 3.4);
    lampArt(art, lamp, index);
  });
  view.shutters.forEach((block, index) => {
    const w = 31 * block.width / 2;
    const left = x(block.x) - w / 2;
    const cx = x(block.x);
    const cy = y(block.depth);
    line(art, 27, cy, 549, cy, '#78839a', 1, '3 8');
    box(art, left, cy - 7, w, 14, ink, 2);
    line(art, left, cy - 5, left + w, cy - 5, gold, 3.5);
    box(art, cx - 11, cy + 6, 22, 20, '#374560', 6);
    text(art, cx, cy + 21, code(index), 14, gold);
  });
  view.lamps.forEach((lamp, index) => {
    const ray = beam(lamp, sensors[selected], view.shutters);
    circle(art, x(ray.x), y(ray.depth), 5, paint[index + 1], ink, 1.5);
  });
  const pointer = x(sensors[selected]);
  line(art, pointer, 285, pointer, 396, '#fff', 2);
  sensors.forEach((sensor, i) => {
    const cx = x(sensor);
    swatch(art, cx, 291, view.light[i], i === selected);
    swatch(art, cx, 348, model.target[i], i === selected);
    const match = view.light[i] === model.target[i];
    text(art, cx, 342, match ? '✓' : '!', 16, match ? mint : '#ffb28c');
    text(art, cx, 405, sensor, 15, i === selected ? gold : '#c1d1e4');
  });
}

export function traceNote(view, i, index, t) {
  const ray = beam(view.lamps[index], sensors[i], view.shutters);
  const stop = view.shutters.indexOf(ray.stopped);
  const source = t(index === 0 ? ['빨강', 'Red'] : ['청록', 'Cyan']);
  return source + ' / ' + (stop < 0 ? t(['도달', 'Arrives']) :
    t(['막힘', 'Blocked']) + ' ' + code(stop));
}

export function namesAt(model, view, selected, t) {
  return t(colorNames[view.light[selected]]) + ' → ' + t(colorNames[model.target[selected]]);
}
