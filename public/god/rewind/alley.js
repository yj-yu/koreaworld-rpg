// A schematic view of the reconstruction. The skyline and radial clock
// indicate the selected hour, not the weather outside the notebook.
const NS = 'http://www.w3.org/2000/svg';

function shape(parent, tag, attrs) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent.append(node);
  return node;
}

const rect = (p, x, y, width, height, fill, rx = 0) =>
  shape(p, 'rect', { x, y, width, height, fill, rx });
const dot = (p, cx, cy, r, fill) => shape(p, 'circle', { cx, cy, r, fill });
const path = (p, d, fill) => shape(p, 'path', { d, fill });
const line = (p, d, stroke, width = 1) => shape(p, 'path', {
  d, stroke, 'stroke-width': width, 'stroke-linecap': 'round', fill: 'none',
});

function clock(p, hour) {
  const c = shape(p, 'g', { transform: 'translate(321 47)' });
  dot(c, 0, 0, 33, '#163b40');
  dot(c, 0, 0, 29, '#fff5cf');
  for (let angle = 0; angle < 360; angle += 30) {
    const mark = line(c, 'M0 -25V-22', '#173840', 1.5);
    mark.setAttribute('transform', 'rotate(' + angle + ')');
  }
  line(c, 'M0 3V-19', '#183d43', 2);
  const hand = line(c, 'M0 3V-12', '#a43c27', 3);
  hand.setAttribute('transform', 'rotate(' + hour * 30 + ')');
  dot(c, 0, 0, 2.5, '#122d39');
}

function fronts(p, night) {
  const light = night ? '#fdd588' : '#c2ddd6';
  const shadow = night ? '#27415c' : '#406363';
  path(p, 'M0 46L59 58V98H0Z', shadow);
  path(p, 'M59 58L82 50V98H59Z', '#172d3b');
  path(p, 'M0 52L58 63V90L0 86Z', '#edb668');
  for (const x of [4, 21, 38]) {
    const y = 57 + x / 5;
    rect(p, x, y, 14, 16, '#274650');
    rect(p, x + 2, y + 2, 4, 12, light);
    rect(p, x + 8, y + 2, 4, 12, light);
  }
  path(p, 'M83 79L112 68L141 75V96H83Z', '#31505b');
  line(p, 'M79 79L112 67L145 75', '#183441', 4);
  rect(p, 100, 79, 13, 15, '#182d39');
  rect(p, 117, 78, 17, 9, light);
  rect(p, 238, 53, 46, 43, shadow);
  rect(p, 234, 50, 55, 5, '#132f3c');
  rect(p, 249, 40, 19, 10, '#20384c');
  for (const x of [242, 256, 270]) {
    rect(p, x, 59, 9, 10, light);
    rect(p, x, 76, 9, 10, '#182f43');
  }
  path(p, 'M284 68L371 44V101H284Z', '#153342');
  path(p, 'M281 69L371 43V48L281 75Z', '#b36347');
  path(p, 'M0 91L158 84H239L370 96V128H0Z', '#244353');
  path(p, 'M0 102L147 86L0 94Z', '#81a69f');
  path(p, 'M370 110L222 86L370 97Z', '#567c7d');
  for (const [x, y, w] of [[192, 90, 3], [195, 98, 6], [199, 112, 11]]) {
    path(p, 'M' + x + ' ' + y + 'h' + w + 'l4 6h-' + (w + 2) + 'Z', '#f3c784');
  }
}

function bicycle(p) {
  const bike = shape(p, 'g', { transform: 'translate(58 95)' });
  for (const x of [0, 23]) {
    dot(bike, x, 0, 9, '#122834');
    dot(bike, x, 0, 7, '#466973');
    dot(bike, x, 0, 1.5, '#fff0bb');
  }
  line(bike, 'M0 0L8 -11L13 0H0M13 0L20 -12H8M23 0L19 -15H23', '#73daf0', 2);
  line(bike, 'M6 -14H11', '#192933', 3);
}

function lamp(p, x, night) {
  const pole = shape(p, 'g', { transform: 'translate(' + x + ' 0)' });
  if (night) {
    const light = path(pole, 'M-4 34L-43 102H12L2 34Z', '#ffe596');
    light.setAttribute('opacity', '.18');
  }
  line(pole, 'M8 101V36Q8 27 -1 27H-8', '#173443', 3);
  path(pole, 'M-13 33L-10 27H-5L-2 33Z', '#152f40');
  dot(pole, -8, 34, 2.5, night ? '#fff1aa' : '#f7d28a');
}

export function alley(parent, hour, showBike) {
  const svg = shape(parent, 'svg', {
    viewBox: '0 0 370 120', 'aria-hidden': 'true', class: 'rw-alley',
  });
  const night = hour >= 18 || hour < 7;
  const dusk = hour === 7 || hour >= 16;
  const sky = night ? '#263955' : dusk ? '#ed9870' : '#96d9da';
  const horizon = night ? '#806f96' : dusk ? '#ffe09b' : '#fbefc5';
  const grad = shape(shape(svg, 'defs', {}), 'linearGradient', {
    id: 'rw-sky', x2: '0%', y2: '100%',
  });
  shape(grad, 'stop', { offset: '0%', 'stop-color': sky });
  shape(grad, 'stop', { offset: '100%', 'stop-color': horizon });
  rect(svg, 0, 0, 370, 93, 'url(#rw-sky)');
  if (night) {
    dot(svg, 172, 23, 12, '#fff3c8');
    dot(svg, 167, 19, 11, sky);
    for (const [x, y] of [[30, 13], [50, 31], [210, 14], [231, 27], [132, 18]]) {
      dot(svg, x, y, 1.1, '#fff5e4');
    }
  } else {
    const t = (hour - 7) / 11;
    dot(svg, 122 + 127 * t, 60 - 36 * Math.sin(Math.PI * t), 15, '#fff2ac');
  }
  path(svg, 'M0 72L63 30L122 69L154 54L186 63L224 37L265 59L314 32L370 60V93H0Z',
    night ? '#414766' : '#6e9993');
  path(svg, 'M0 88L126 55L176 72L222 57L278 72L370 57V98H0Z',
    night ? '#353f58' : '#56847f');
  line(svg, 'M0 1Q75 47 133 19T289 16', '#24404a');
  line(svg, 'M0 9Q80 49 136 20T289 19', '#24404a');
  fronts(svg, night);
  lamp(svg, 92, night);
  lamp(svg, 254, night);
  if (showBike) bicycle(svg);
  clock(svg, hour);
  return svg;
}
