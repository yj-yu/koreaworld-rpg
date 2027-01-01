import { nodes, streets } from './street-course.js';

function surface(ui, parent, width, height, label) {
  const canvas = ui.add(parent, 'canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  canvas.width = width * 2;
  canvas.height = height * 2;
  canvas.style.cssText = 'display:block;width:100%;height:auto;border-radius:10px;margin:8px 0';
  const c = canvas.getContext('2d');
  if (!c) {
    canvas.replaceWith(document.createTextNode(label));
    return null;
  }
  c.scale(2, 2);
  return c;
}

function tools(c) {
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function dot(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  }
  function shape(color, ...points) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fill();
  }
  function label(value, x, y, color, size = 16) {
    c.fillStyle = color;
    c.font = 'bold ' + size + 'px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(value, x, y);
  }
  return { rect, dot, shape, label };
}

export function streetMap(ui, parent, path, reports, built, preview = []) {
  const { tr } = ui;
  const text = tr('솔빛역부터 솔빛병원까지 다섯 구간', 'Five links from Solbit station to hospital') +
    ' / ' + tr('선택 ', 'Taken ') + path.map(i => 'ABC'[i]).join(' ') +
    ' / ' + tr('제보 ', 'Reports ') + reports.size;
  const c = surface(ui, parent, 600, 166, text);
  if (!c) return;
  const { rect, dot, label } = tools(c);
  rect(0, 0, 600, 166, '#102f36');
  for (let j = 0; j < 5; j++) {
    const x = 40 + j * 104;
    for (const i of [0, 1, 2]) {
      const y = 80 + (i - 1) * 47;
      const active = path[j] === i;
      const predicted = j >= path.length && preview[j - path.length] === i;
      const site = streets[j][i].obstacle;
      c.beginPath();
      c.moveTo(x, 80);
      c.lineTo(x + 27, y);
      c.lineTo(x + 77, y);
      c.lineTo(x + 104, 80);
      c.lineWidth = active || predicted ? 6 : 2;
      c.strokeStyle = active ? '#86f1c0' : predicted ? '#ffdf95' : '#57828c';
      c.setLineDash(predicted ? [6, 4] : []);
      c.stroke();
      c.setLineDash([]);
      const reported = reports.has(site), fixed = built.has(site);
      dot(x + 52, y, 14, fixed ? '#9ff0d0' : reported ? '#ffc788' : '#26505c');
      label('ABC'[i], x + 52, y + 6, reported || fixed ? '#0f2b31' : '#f1f7f9', 17);
      if (fixed) label('✓', x + 73, y - 8, '#9ff0d0');
    }
  }
  for (let i = 0; i <= 5; i++) {
    const x = 40 + i * 104;
    dot(x, 80, 9, i === path.length ? '#fff2a5' : '#709aa3');
    if (i === path.length) dot(x, 80, 4, '#103d43');
    label(String(i + 1), x, 62, '#e6f6f8');
  }
  label(tr(...nodes[0]), 66, 157, '#e6f6f8', 14);
  label(tr(...nodes[5]), 533, 157, '#e6f6f8', 14);
}

// Fixed focal length, eye height above the path in centimetres. Project
// the same objects for each traveller, including their near occlusion.
export function perspective(ui, parent, person, lane, view, index) {
  const { tr } = ui;
  const labelText = tr(...lane.name) + ' / ' + tr('눈높이 약 ', 'Eye level about ') + person.eye + ' cm';
  const c = surface(ui, parent, 600, 254, labelText);
  if (!c) return;
  const { rect, dot, shape, label } = tools(c);
  const horizon = 97, focal = 315;
  const x = (metres, z) => 300 + focal * metres / z;
  const y = (cm, z) => horizon + focal * (person.eye - cm) / (100 * z);
  function ground(left, right, near, far, cm, color) {
    shape(color, x(left, near), y(cm, near), x(right, near), y(cm, near),
      x(right, far), y(cm, far), x(left, far), y(cm, far));
  }
  function face(left, right, z, top, base, color) {
    rect(x(left, z), y(top, z), (right - left) * focal / z, (top - base) * focal / (100 * z), color);
  }
  const sky = c.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#88cfdf');
  sky.addColorStop(1, '#fce9c9');
  rect(0, 0, 600, horizon, sky);
  dot(444, 47, 21, '#fff5c7');
  for (let i = 0; i < 24; i++) {
    const h = 14 + (i * 23 + index * 7) % 43;
    rect(i * 26, horizon - h, 29, h, i % 3 ? '#8ab2b8' : '#a2bfc0');
    for (let j = 8; j < h - 3; j += 10) rect(i * 26 + 5, horizon - h + j, 15, 4, '#ccdbd0');
  }
  rect(0, horizon, 600, 158, '#c5b8a2');
  ground(-2, 2, 1, 70, 0, '#eadbc2');
  ground(-.14, .14, 1, 40, 0, '#e7b44e');
  for (let z = 26; z > 2; z -= 1) ground(-2, 2, z, z + .019, 0, '#ac9e88');
  for (const z of [20, 13, 8, 5]) {
    for (const s of [-1, 1]) {
      const mid = 4.1 * s;
      face(mid - 2, mid + 2, z, 660, 0, s > 0 ? '#c48463' : '#f0c891');
      face(mid - 1.65, mid + 1.65, z, 221, 12, '#315869');
      face(mid - 1.5, mid + .45, z, 205, 94, '#67929a');
      face(mid - 1.65, mid + 1.65, z, 448, 322, '#486679');
      for (let j = 0; j < 8; j++) {
        const a = mid - 2 + j / 2;
        face(a, a + .5, z - .36, 287, 224, j % 2 ? '#fff1cd' : s > 0 ? '#ae5249' : '#287b70');
      }
      if (z !== 8) continue;
      face(1.8 * s - .08, 1.8 * s + .08, z, 260, 0, '#765545');
      dot(x(1.8 * s, z), y(270, z), 41, '#3a7860');
      dot(x(1.8 * s, z) - 13, y(300, z), 27, '#61995e');
    }
  }
  if (lane.signals.length) {
    ground(-6, 6, 4, 12, 0, '#526574');
    for (let z = 4.3; z < 12; z += 1) ground(-1.8, 1.8, z, z + .52, 0, '#f4f1e6');
    face(1.54, 1.61, 4.3, 244, 0, '#32434b');
    face(1.38, 1.77, 4.3, 249, 169, '#192e37');
    const enter = view.lights[0].possible && !view.lights[0].wait;
    dot(x(1.575, 4.3), y(230, 4.3), 10, enter ? '#59454a' : '#fa736b');
    dot(x(1.575, 4.3), y(190, 4.3), 10, enter ? '#70efb2' : '#275456');
  }
  const site = view.fixed ? null : lane.obstacle;
  if (site === 'screen') {
    face(-2, .42, 3.4, 69, 0, '#ae6944');
    face(-2, .46, 3.4, 74, 59, '#db8b57');
    for (let i = 0; i < 11; i++) {
      dot(x(-2 + i * .23, 3.4), y(93, 3.4), 20, i % 2 ? '#356d46' : '#5e9b4f');
      dot(x(-2 + i * .23, 3.4), y(99, 3.4), 6, i % 2 ? '#fff3ba' : '#e2857f');
    }
  } else if (site === 'boxes') {
    for (const [a, b, h] of [[-2, -.7, 110], [.05, 1.9, 72], [.51, 1.5, 130]]) {
      face(a, b, 3.7, h, h === 130 ? 72 : 0, '#ad7343');
      face(a, b, 3.7, h, h - 6, '#73462e');
      face((a + b) / 2 - .09, (a + b) / 2 + .09, 3.7, h, h - 24, '#f2d198');
    }
  } else if (site === 'steps' || site === 'kerb') {
    const h = site === 'steps' ? 14 : 9;
    for (let n = site === 'steps' ? 1 : 0; n >= 0; n--) {
      const z = 3.5 + n * .42;
      ground(-2, 2, z, z + .42, h * (n + 1), '#d0c7ba');
      face(-2, 2, z, h * (n + 1), h * n, '#81766d');
      face(-2, 2, z, h * (n + 1), h * (n + 1) - 3, '#ffe183');
    }
  } else if (site === 'slope') {
    shape('#b69579', x(-2, 3.5), y(0, 3.5), x(2, 3.5), y(0, 3.5), x(2, 10), y(180, 10), x(-2, 10), y(180, 10));
  }
  rect(0, 222, 600, 32, '#102b32ed');
  label(labelText, 300, 244, '#f7f4de', 17);
}
