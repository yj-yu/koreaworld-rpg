import { size } from './plates.js';
import { projection } from '../trail/plot.js';

export function cells(layers) {
  return Array.from({ length: size * size }, (_, i) => {
    const bit = 1n << BigInt(i);
    return layers.findIndex(mask => mask & bit);
  });
}

// Fixed grain makes an impression reproducible when replayed or exported.
export function ink(canvas, trip, layers, seal = false) {
  const width = 440;
  canvas.width = canvas.height = width;
  const c = canvas.getContext('2d');
  c.fillStyle = '#f7e7c7';
  c.fillRect(0, 0, width, width);
  const tiles = cells(layers);
  let seed = 729;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  tiles.forEach((id, i) => {
    if (id < 0) return;
    const x = 20 + i % size * 20, y = 20 + Math.floor(i / size) * 20;
    c.fillStyle = trip.colors[id];
    c.fillRect(x, y, 20, 20);
    c.fillStyle = '#fff4cc44';
    for (let f = 0; f < 3; f++) c.fillRect(x + random() * 9, y + random() * 19, 3 + random() * 7, 1);
  });
  for (let i = 0; i < 1750; i++) {
    c.fillStyle = i % 2 ? '#47270c12' : '#fffdf029';
    c.fillRect(random() * width, random() * width, random() * 7, 1.3);
  }
  c.strokeStyle = '#745f40';
  c.lineWidth = 2;
  c.strokeRect(15, 15, 410, 410);
  if (seal) {
    c.fillStyle = '#a43127';
    c.fillRect(357, 357, 52, 52);
    c.strokeStyle = '#fff2cb';
    c.strokeRect(361, 361, 44, 44);
    c.fillStyle = '#fff2cb';
    c.font = 'bold 28px serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('月', 383, 384);
  }
}

export function map(canvas, trip, moves, candidate, sealed) {
  const { points, labels } = projection([trip.home, ...trip.stops]);
  canvas.width = 704;
  canvas.height = 464;
  const c = canvas.getContext('2d');
  c.scale(2, 2);
  c.fillStyle = '#172e40';
  c.fillRect(0, 0, 352, 232);
  c.strokeStyle = '#254357';
  c.lineWidth = 1;
  for (let x = 16; x < 352; x += 20) for (let y = 16; y < 232; y += 20) c.strokeRect(x, y, 20, 20);
  const path = [0, ...moves.map(id => 1 + (id >> 2))];
  if (sealed) path.push(0);
  function connect(a, b, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }
  path.slice(1).forEach((to, i) => connect(points[path[i]], points[to], '#78dbbd', 3));
  if (!sealed && candidate !== null) {
    c.setLineDash([6, 4]);
    connect(points[path.at(-1)], points[candidate], '#ffd891', 2);
    c.setLineDash([]);
  }
  c.font = 'bold 16px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  labels.forEach((p, i) => {
    connect(points[i], p, '#c0d4db', 1);
    c.fillStyle = '#fff7de';
    c.fillRect(points[i].x - 2, points[i].y - 2, 4, 4);
    c.beginPath();
    c.arc(p.x, p.y, 13, 0, Math.PI * 2);
    c.fillStyle = i === candidate ? '#ffdb8a' : path.includes(i) ? '#95e4c0' : '#f1e8d4';
    c.fill();
    c.fillStyle = '#162e3a';
    c.fillText(i || '⌂', p.x, p.y + 1);
  });
}
