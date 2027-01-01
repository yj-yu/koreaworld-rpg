import { coordinates, point, shops, signal, storeNames } from './block-game.js';

export const size = 486;
const coats = ['#914f42', '#3a696e', '#887343', '#665685', '#3d694a', '#326597'];
const awnings = ['#a3463b', '#368269', '#456294', '#946443'];
const roofs = ['#b96655', '#7e9c96', '#7991ab', '#878098', '#e1b073'];

function brushes(c) {
  function rect(x, y, w, h, color, radius = 0) {
    c.fillStyle = color;
    if (!radius || !c.roundRect) c.fillRect(x, y, w, h);
    else {
      c.beginPath();
      c.roundRect(x, y, w, h, radius);
      c.fill();
    }
  }
  function disc(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function line(x, y, a, b, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  }
  function label(x, y, value, color, font = 16) {
    c.fillStyle = color;
    c.textAlign = 'center';
    c.font = 'bold ' + font + 'px system-ui,sans-serif';
    c.fillText(value, x, y);
  }
  return { rect, disc, line, label };
}

// Paint the static neighbourhood once per instance. No image downloads.
export function backdrop(doc, tr) {
  const layer = doc.createElement('canvas');
  layer.width = layer.height = size * 2;
  const c = layer.getContext('2d');
  c.scale(2, 2);
  const { rect, disc, line, label } = brushes(c);
  rect(0, 0, size, size, '#bed2ae');
  for (const axis of [0, 1]) {
    c.save();
    if (axis) c.transform(0, 1, 1, 0, 0, 0);
    for (const pos of coordinates) {
      rect(0, pos - 25, size, 50, '#adac92');
      rect(0, pos - 23, size, 46, '#f0e1c2');
      for (let x = 9; x < size; x += 17) rect(x, pos - 23, 1, 46, '#ddcbae');
    }
    c.restore();
  }
  for (const axis of [0, 1]) {
    c.save();
    if (axis) c.transform(0, 1, 1, 0, 0, 0);
    rect(0, 210, size, 66, '#394d58');
    rect(0, 213, size, 60, '#506574');
    rect(0, 242, size, 2, '#f6c972');
    for (const pos of coordinates) {
      for (let x = -18; x <= 18; x += 8) rect(pos + x, 215, 5, 56, '#e1e7df');
      rect(pos - 25, 216, 2, 24, '#c6d7d5');
      rect(pos + 23, 246, 2, 24, '#c6d7d5');
    }
    c.restore();
  }
  rect(210, 210, 66, 66, '#506574');
  function tree(x, y) {
    disc(x + 3, y + 5, 10, '#35473442');
    disc(x, y, 10, '#2f6c59');
    disc(x - 2, y - 3, 8, '#548d5d');
    disc(x - 4, y - 5, 4, '#98b963');
  }
  for (let j = 0; j < 4; j++) {
    const x = j % 2 ? 337 : 83, y = j < 2 ? 83 : 337;
    rect(x + 4, y + 6, 66, 66, '#39443c47', 6);
    rect(x, y, 66, 66, '#faf0d9', 4);
    rect(x + 3, y + 3, 60, 49, roofs[j], 3);
    rect(x + 9, y + 8, 20, 9, '#ffffff80', 2);
    rect(x + 39, y + 8, 17, 9, '#262b343b', 2);
    rect(x - 2, y + 22, 70, 24, '#192f38', 5);
    label(x + 33, y + 39, tr(...storeNames[j]), '#ffffff', 15);
    for (let i = 0; i < 10; i++) rect(x - 2 + i * 7, y + 52, 7, 12,
      i % 2 ? '#fff5de' : awnings[j], 1);
    const [a, b] = point(shops[j]);
    line(a - 11, b, a + 11, b, awnings[j], 3);
    line(a, b - 11, a, b + 11, awnings[j], 3);
  }
  for (const v of [14, 85, 124, 195, 293, 362, 401, 471]) {
    for (const edge of [14, 472]) {
      tree(v, edge);
      tree(edge, v);
    }
  }
  return layer;
}

// Keep numbered badges independently selectable even in a queue.
// Use a leader when a badge had to leave the pedestrian's position.
export function badges(walkers) {
  const output = [];
  const clamp = n => Math.max(15, Math.min(size - 15, n));
  for (const p of walkers) {
    let choice;
    for (let ring = 0; ring <= 7 && !choice; ring++) {
      const radius = 18 + ring * 22;
      const count = 8 + 6 * ring;
      for (let j = 0; j < count; j++) {
        const angle = j * Math.PI * 2 / count;
        const x = clamp(p.x + Math.sin(angle) * radius), y = clamp(p.y - Math.cos(angle) * radius);
        if (output.some(q => (q.x - x) ** 2 + (q.y - y) ** 2 < 28 ** 2)) continue;
        if (walkers.some(q => (q.x - x) ** 2 + (q.y - y) ** 2 < 15 ** 2)) continue;
        choice = { id: p.id, x, y };
        break;
      }
    }
    output.push(choice || { id: p.id, x: clamp(p.x), y: clamp(p.y) });
  }
  return output;
}

export function hit(points, x, y) {
  let best = -1, distance = 22 ** 2;
  for (const p of points) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < distance) { best = p.id; distance = d; }
  }
  return best;
}

export function paint(canvas, layer, walkers, time, selected, mine, result, reveal) {
  const c = canvas.getContext('2d');
  c.setTransform(2, 0, 0, 2, 0, 0);
  const { disc, line, label, rect } = brushes(c);
  c.drawImage(layer, 0, 0, size, size);
  const phase = signal(time);
  for (const pos of coordinates) {
    for (const side of [203, 283]) {
      disc(side, pos - 20, 7, '#1a343c');
      disc(side, pos - 20, 4, phase === 'east' ? '#6bffc2' : '#ff856c');
      disc(pos + 20, side, 7, '#1a343c');
      disc(pos + 20, side, 4, phase === 'south' ? '#6bffc2' : '#ff856c');
    }
  }
  const points = badges(walkers);
  const target = walkers[selected];
  if (target) {
    const trail = target.trail.slice(-5, -1).map(point);
    trail.push([target.x, target.y]);
    c.setLineDash([5, 4]);
    for (let j = 1; j < trail.length; j++) line(...trail[j - 1], ...trail[j], '#b84c2d', 3);
    c.setLineDash([]);
  }
  for (const p of walkers) {
    const b = points[p.id];
    line(p.x, p.y, b.x, b.y, '#162b35bd', 1.5);
    const [a, d] = point(p.to);
    const angle = Math.atan2(d - p.y, a - p.x);
    c.save();
    c.translate(p.x, p.y);
    c.rotate(angle);
    const swing = p.state === 'walk' ? Math.sin(time * 9 + p.id) * 3 : 0;
    disc(1, 2, 8, '#22252a38');
    rect(-3 + swing, -5, 7, 4, '#28313c', 2);
    rect(-3 - swing, 1, 7, 4, '#28313c', 2);
    rect(-5, -7, 9, 14, coats[p.style % coats.length], 4);
    disc(1, 0, 5, '#503b30');
    disc(3, 0, 3, '#f2c597');
    c.restore();
  }
  for (const b of points) {
    const picked = selected === b.id;
    const found = result.caught.includes(b.id);
    const missed = !found && result.accused.includes(b.id);
    const marked = b.id === mine || found || reveal.includes(b.id);
    if (picked) disc(b.x, b.y, 16, '#ffae40');
    disc(b.x, b.y, 13, marked ? '#80f3c4' : missed ? '#d0d9dc' : '#142e3d');
    label(b.x, b.y + 5, b.id + 1, marked || missed ? '#173137' : '#fff', 15);
  }
  return points;
}
