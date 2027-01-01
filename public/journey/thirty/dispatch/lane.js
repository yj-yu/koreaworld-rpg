// The lane depicts the selected trip, compressed to a few seconds.
// Its clock is cosmetic. The simulation never depends on frame timing.
const ns = 'http://www.w3.org/2000/svg';
const xAt = index => 75 + 150 * index;

function add(parent, tag, attrs, text) {
  const node = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  if (text != null) node.textContent = text;
  parent.append(node);
  return node;
}

function rect(parent, x, y, width, height, fill, rx = 0) {
  return add(parent, 'rect', { x, y, width, height, fill, rx });
}

function circle(parent, cx, cy, r, fill) {
  add(parent, 'circle', { cx, cy, r, fill });
}

function line(parent, x1, y1, x2, y2, stroke, width = 2) {
  add(parent, 'line', { x1, y1, x2, y2, stroke, 'stroke-width': width });
}

function label(parent, x, y, text, fill, size = 16) {
  add(parent, 'text', {
    x, y, fill, 'font-size': size, 'font-weight': 700,
    'text-anchor': 'middle', 'dominant-baseline': 'middle'
  }, text);
}

function skyline(svg, scene) {
  const hour = scene.start[0];
  const night = hour > 18;
  const dusk = hour < 8 || hour > 15;
  rect(svg, 0, 0, 600, 75, night ? '#172541' : dusk ? '#79505b' : '#426682');
  const orb = 105 + (scene.level * 73) % 400;
  circle(svg, orb, 21, 14, night ? '#f1efde' : '#ffcc85');
  if (night) {
    circle(svg, orb - 7, 16, 11, '#172541');
    for (let i = 0; i < 19; i++) circle(svg, i * 32, 5 + i * 17 % 25, 1.1, '#d4e5fa');
  }
  for (let i = 0; i < 23; i++) {
    const x = i * 27;
    const y = 19 + (scene.level * 7 + i * 23 + i * i) % 31;
    rect(svg, x, y, 25, 75 - y, i % 2 ? '#263d55' : '#2f4962');
    for (let j = 0; j < 3; j++) {
      const light = (j + i + scene.level) % 4 === 0;
      rect(svg, x + 4 + j * 7, y + 4, 4, 6, light ? '#ffda88' : '#50718a');
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = i * 150 + 6;
    rect(svg, x, 48, 4, 25, '#544533');
    circle(svg, x + 1, 43, 12, '#307364');
    circle(svg, x + 5, 39, 8, '#438572');
  }
  rect(svg, 0, 72, 600, 7, '#839baf');
  rect(svg, 0, 79, 600, 57, '#1f3145');
  for (let i = 0; i < 24; i++) line(svg, i * 26, 129, i * 26 + 14, 129, '#677d90');
  for (let i = 0; i < 5; i++) rect(svg, 558 + 8 * i, 83, 4, 38, '#c3d1de');
}

function person(group, x, color) {
  circle(group, x, 52, 3.6, '#f5cbaa');
  rect(group, x - 3.5, 55.5, 7, 10, color, 2);
  line(group, x - 2, 65, x - 2, 72, '#122235', 2.7);
  line(group, x + 2, 65, x + 2, 72, '#122235', 2.7);
}

function shelter(svg, trip, i) {
  const x = xAt(i);
  const event = trip.stops[i];
  const crowd = event.boarded + event.left;
  rect(svg, x - 52, 35, 85, 37, '#172d40');
  rect(svg, x - 56, 32, 94, 6, '#76a2bd', 2);
  rect(svg, x - 51, 38, 3, 35, '#a0b2c3');
  rect(svg, x + 29, 38, 3, 35, '#a0b2c3');
  rect(svg, x + 45, 41, 4, 32, '#aac6d9');
  const sign = event.left ? '#ffc28c' : '#8ce6d0';
  rect(svg, x + 28, 22, 38, 26, sign, 6);
  label(svg, x + 47, 36, i < 3 ? crowd : 'D', '#13263c', 19);
  const queue = add(svg, 'g', {});
  const people = Math.min(7, crowd);
  const left = Math.min(people, event.left);
  for (let j = 0; j < people; j++) {
    person(j < left ? svg : queue, x - 41 + j * 10, j < left ? '#ff9b69' : j % 2 ? '#9bd3ff' : '#80e3c5');
  }
  return queue;
}

function vehicle(svg, route, number) {
  const bus = add(svg, 'g', { class: 'td-bus' });
  rect(bus, -39, 88, 78, 30, '#71e3bf', 5);
  rect(bus, -37, 91, 74, 16, '#142338', 3);
  for (let i = 0; i < 4; i++) {
    const x = -35 + 13 * i;
    rect(bus, x, 93, 11, 12, '#385369', 1);
    circle(bus, x + 5, 98, 2.4, '#c7dbe5');
    rect(bus, x + 2, 101, 6, 4, '#8eb2d2', 1);
  }
  rect(bus, 18, 93, 9, 21, '#192b40', 1);
  line(bus, 22, 94, 22, 113, '#66849a', 1);
  rect(bus, 29, 93, 7, 12, '#89c4de', 1);
  rect(bus, -13, 84, 25, 5, '#b7d8da', 2);
  rect(bus, 33, 110, 6, 4, '#ffe3a8', 1);
  rect(bus, -39, 109, 4, 5, '#ff9084', 1);
  for (const x of [-26, 22]) {
    circle(bus, x, 118, 6.5, '#111c2e');
    circle(bus, x, 118, 3, '#a6b7c8');
  }
  label(bus, -5, 113, route + '/' + number, '#112d3d', 9);
  return bus;
}

export function lane(scene, trip, description) {
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 600 136');
  svg.setAttribute('class', 'td-lane');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', description);
  skyline(svg, scene);
  const queues = trip.stops.map((_, i) => shelter(svg, trip, i));
  const bus = vehicle(svg, scene.route, trip.next.bus);
  const position = i => 'translateX(' + xAt(i) + 'px)';
  bus.style.transform = position(0);
  const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const effects = [];
  function cancel() {
    for (const effect of effects) effect.cancel();
    effects.length = 0;
  }
  function play() {
    cancel();
    if (reduced() || !bus.animate) {
      bus.style.transform = position(3);
      return;
    }
    bus.style.transform = position(0);
    const start = trip.stops[0].time;
    const units = trip.stops[3].time - start + 3;
    const duration = Math.min(3600, units * 245);
    const frames = [];
    for (const [i, stop] of trip.stops.entries()) {
      const arrive = (stop.time - start + i * .5) / units;
      const depart = (stop.depart - start + (i + 1) * .5) / units;
      frames.push({ transform: position(i), offset: arrive });
      frames.push({ transform: position(i), offset: depart, easing: 'ease-in-out' });
      if (stop.boarded) {
        effects.push(queues[i].animate([
          { opacity: 1, offset: arrive }, { opacity: 0, offset: depart }, { opacity: 0, offset: 1 }
        ], { duration, fill: 'forwards' }));
      }
    }
    frames.push({ transform: position(3), offset: 1 });
    effects.push(bus.animate(frames, { duration, fill: 'forwards' }));
  }
  return { svg, play, cancel };
}
