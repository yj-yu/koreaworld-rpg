import { box, circle, gold, gradient, group, ink, line, mint, shape, surface, text } from './draw.js';
import { cast, screenDistance } from './theatre.js';

// Original paper cutouts. Coordinates are in centimeters relative to
// the mount, with the design contained in the vertical range -10..10.
const outlines = {
  rabbit: 'M-9 1 Q-14 -2 -14 2 Q-14 5 -10 5 Q-10 9 -6 9 L-1 9 Q1 10 4 10 H9 Q10 8 6 7 L5 3 Q11 3 11 0 Q11 -3 8 -4 C9 -10 5 -13 4 -5 C-1 -13 -5 -10 0 -3 Q-7 -4 -9 1 Z',
  fish: 'M-12 -8 Q-8 -7 -5 -4 Q-2 -6 2 -6 L4 -10 Q8 -8 8 -5 Q13 -3 15 0 Q11 6 5 6 L0 10 L-1 6 Q-4 5 -6 3 Q-9 8 -14 8 L-11 0 Z',
  crane: 'M-15 4 L-4 -1 L-9 -10 Q-1 -8 4 -1 Q6 2 8 -5 Q10 -8 12 -5 L17 -4 L11 -3 Q10 -4 9 -1 Q7 5 1 4 L-6 10 L-7 4 Z',
  pine: 'M0 -10 L-7 -3 L-4 -3 L-10 2 L-6 2 L-13 7 L-2 6 L-2 10 L2 10 L2 6 L12 7 L6 2 L10 2 L4 -3 L8 -3 Z',
  boat: 'M-15 5 H-2 V-10 H-1 V5 H15 L10 10 H-9 Z M-3 -9 L-3 3 H-13 Z M0 -7 Q10 -3 12 3 H0 Z',
  kite: 'M-8 -10 L0 -9 L8 -10 L7 6 L4 10 L2 6 H-2 L-4 10 L-7 6 Z M0 -5 A3 3 0 1 0 0 1 A3 3 0 1 0 0 -5 Z',
  cat: 'M-3 8 C-17 9 -15 -7 -10 -4 C-8 -2 -13 5 -4 5 L-5 2 Q-5 -1 -2 -3 L-3 -10 L2 -7 L8 -10 L8 -5 Q11 -1 7 1 L8 8 L10 10 H-3 Z',
  fox: 'M-6 0 Q-14 0 -16 -8 Q-17 7 -5 6 L-4 10 L-2 10 L0 5 H5 L7 10 H9 L8 3 Q12 3 15 -2 L11 -3 L10 -10 L6 -6 L2 -9 L3 -3 Q-1 -4 -6 0 Z'
};

function silhouette(parent, name, x, y, zoom, goal, done) {
  const actor = group(parent, 'translate(' + x + ' ' + y + ') scale(' + zoom + ')');
  const cutout = shape(actor, outlines[name], goal ? 'none' : '#181b31',
    goal ? '#7b2945' : done ? '#0a645f' : '#14152b', goal ? 3 : 1.4);
  cutout.setAttribute('vector-effect', 'non-scaling-stroke');
  cutout.setAttribute('fill-rule', 'evenodd');
  if (goal) cutout.setAttribute('stroke-dasharray', '6 5');
}

function backdrop(view) {
  const dusk = gradient(view, ['#de8476', '#ffc080', '#ffeda1', '#98c8ac']);
  box(view, 0, 0, 632, 340, dusk, 20);
  circle(view, 485, 81, 47, '#ffefb6').setAttribute('opacity', .83);
  shape(view, 'M0 249 L86 202 L153 247 L237 220 L380 270 L492 198 L632 236 V340 H0 Z', '#ae786d66');
  shape(view, 'M0 270 Q112 239 222 274 T431 274 T632 268 V340 H0 Z', '#52507966');
  shape(view, 'M0 291 Q159 271 326 292 T632 276 V340 H0 Z', '#23304c77');
  for (const [x, y] of [[106, 74], [134, 83], [298, 48], [559, 101], [261, 244], [381, 236]]) {
    shape(view, 'M' + x + ' ' + y + 'q9 -4 12 3 q5 -9 16 -7', 'none', '#73304a', 1.8);
  }
  for (const x of [0, 632]) {
    const side = group(view, x ? 'translate(632 0) scale(-1 1)' : '');
    shape(side, 'M0 0 H79 Q73 117 29 155 Q58 229 54 340 H0 Z', '#6b2847');
    shape(side, 'M0 0 H37 Q48 92 19 156 Q37 215 27 340 H0 Z', '#983b54');
    shape(side, 'M0 146 L29 151 L33 159 L0 161 Z', '#efb258');
    line(side, 28, 156, 46, 175, gold, 3);
    circle(side, 45, 176, 5, '#f4bf70');
  }
  for (let n = 0; n < 8; n++) {
    const x = n * 79;
    shape(view, 'M' + x + ' 0 h79 q-39.5 48 -79 0', '#782d50');
    circle(view, x + 39.5, 24, 4, '#ffd88f');
  }
}

export function scene(parent, model, view, focus, t) {
  const desc = model.actors.map((actor, i) => {
    const current = view.images[i];
    return [t(cast[actor.shape]), t(['그림자 높이', 'Shadow height']), current.height,
      t(['중심', 'Center']), current.center, t(['목표', 'Target']), actor.height, actor.center].join(' ');
  }).join(', ');
  const stage = surface(parent, 632, 340, desc);
  backdrop(stage);
  const bay = 522 / model.actors.length;
  model.actors.forEach((actor, i) => {
    const x = 55 + bay * (i + .5);
    const item = view.images[i];
    if (i) line(stage, x - bay / 2, 35, x - bay / 2, 292, '#613d5d80', 1.5, '6 6');
    silhouette(stage, actor.shape, x, 165 - 1.68 * item.center, 1.68 * item.scale, false, item.match);
    if (!item.match) silhouette(stage, actor.shape, x, 165 - 1.68 * actor.center,
      1.68 * actor.height / 20, true, false);
    box(stage, x - 68, 291, 136, 35, i === focus ? '#152438' : '#152438c0', 12);
    text(stage, x, 315, (item.match ? '✓ ' : '') + t(cast[actor.shape]), 21, item.match ? mint : gold);
  });
}

export function rayDiagram(parent, model, view, focus, t) {
  const item = view.images[focus];
  const actor = model.actors[focus];
  const description = [t(['등불 높이', 'Lamp height']), view.lamp, t(['거리', 'Distance']), item.distance,
    t(['높이', 'Height']), item.elevation, t(['확대율', 'Magnification']), item.scale].join(' ');
  const art = surface(parent, 440, 225, description);
  const x0 = 31, end = 386;
  const y = value => 111 - value * 1.17;
  const x = x0 + (end - x0) * item.distance / screenDistance;
  box(art, 0, 0, 440, 225, '#0d192b', 12);
  line(art, x0, y(0), end, y(0), '#697e97', 1.3, '4 5');
  for (let n = 0; n <= screenDistance; n += 20) {
    const point = x0 + (end - x0) * n / screenDistance;
    line(art, point, 18, point, 190, '#294358', 1);
    text(art, point, 214, n, 13, '#b2c5dc');
  }
  const center = item.center;
  const top = y(center + item.height / 2);
  const bottom = y(center - item.height / 2);
  const lamp = y(view.lamp);
  shape(art, 'M' + x0 + ' ' + lamp + ' L' + end + ' 13 V193 Z', '#ffc87a24');
  shape(art, 'M' + x + ' ' + y(item.elevation + 10) + ' L' + end + ' ' + top +
    ' V' + bottom + ' L' + x + ' ' + y(item.elevation - 10) + ' Z', ink);
  for (const edge of [top, bottom]) line(art, x0, lamp, end, edge, gold, 1.7);
  line(art, x0, 73, x0, 148, '#9b7657', 5);
  circle(art, x0, lamp, 13, '#ffd97b38');
  circle(art, x0, lamp, 6, '#fff3bf');
  line(art, x, y(item.elevation - 10), x, y(item.elevation + 10), '#ff8180', 7);
  line(art, x, y(item.elevation - 10) + 4, x, 191, '#aa7484', 2);
  box(art, x - 10, 189, 20, 7, '#ff8180', 3);
  line(art, end, 16, end, 190, '#d3dee8', 7);
  line(art, end, top, end, bottom, ink, 8);
  line(art, end + 13, y(actor.center - actor.height / 2), end + 13,
    y(actor.center + actor.height / 2), mint, 4, '5 4');
  text(art, 15, 25, t(cast[actor.shape]) + '  ×' + item.scale, 16, mint, 'start');
  text(art, 424, 214, 'cm', 13, '#b2c5dc');
  text(art, x, 55, item.distance + ' cm', 14, '#ffb195');
}
