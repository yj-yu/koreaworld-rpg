import { wharf, loom } from './backcloth.js';
import { cutout } from './players.js';
import { landmarks, projection, skeleton } from './rig.js';

const styles = {
  wharf: ['#ffefaf', '#ffc58d', '#bb777b', '#60527a', '#3a3153', '#221e3f'],
  loom: ['#ffefbb', '#edac72', '#be6262', '#96434e', '#4e3347', '#261b31'],
  river: ['#ffefbe', '#f7b66c', '#b36359', '#78394b', '#39253e', '#201931'],
  forest: ['#faf2c5', '#bddea9', '#589d93', '#35676b', '#1a4052', '#12293b'],
  moon: ['#fcf5cd', '#accfe4', '#7479af', '#57467b', '#312d54', '#191930'],
  winter: ['#fff7df', '#e4dcea', '#a1a5ba', '#697998', '#384b68', '#182c48'],
};

function disc(ctx, x, y, r, ink) {
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function mountain(ctx, baseline, offset, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 450);
  for (let i = -1; i <= 17; i++) {
    const x = i * 52;
    const y = baseline - 29 * Math.sin(i * .7 + offset) - 21 * Math.cos(i * 1.6 + offset);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 14, y - 8);
    ctx.lineTo(x + 28, y + 4);
  }
  ctx.lineTo(810, 450);
  ctx.fill();
}

function branch(ctx, x, y, direction, len, count, color) {
  const endX = x + len * Math.cos(direction);
  const endY = y + len * Math.sin(direction);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 6, y - len * .43, endX, endY);
  ctx.strokeStyle = color;
  ctx.lineWidth = .7 + count * 1.5;
  ctx.stroke();
  if (!count) {
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      disc(ctx, endX + Math.cos(angle) * 5, endY + Math.sin(angle) * 4, 3.4, color);
    }
    return;
  }
  branch(ctx, endX, endY, direction + .54, len * .69, count - 1, color);
  branch(ctx, endX, endY, direction - .41, len * .72, count - 1, color);
}

function frieze(ctx, top, border, edge) {
  ctx.save();
  if (!top) {
    ctx.translate(800, 450);
    ctx.rotate(Math.PI);
  }
  ctx.fillStyle = border;
  ctx.fillRect(0, 0, 800, 21);
  ctx.fillStyle = edge;
  ctx.fillRect(0, 20, 800, 2);
  for (let i = 0; i < 25; i++) {
    const x = 16 + 32 * i;
    ctx.beginPath();
    ctx.moveTo(x - 14, 10);
    ctx.lineTo(x, 3);
    ctx.lineTo(x + 14, 10);
    ctx.lineTo(x, 17);
    ctx.closePath();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1;
    ctx.stroke();
    disc(ctx, x, 10, 2, edge);
  }
  ctx.restore();
}

function scenery(ctx, scene) {
  const [paper, halo, sky, hills, wood, ink] = styles[scene];
  const glow = ctx.createRadialGradient(386, 200, 30, 400, 218, 442);
  glow.addColorStop(0, paper);
  glow.addColorStop(.68, halo);
  glow.addColorStop(1, sky);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 800, 450);
  disc(ctx, 622, 106, 58, paper);
  if (scene === 'moon') disc(ctx, 600, 91, 48, halo);
  ctx.globalAlpha = .32;
  mountain(ctx, 286, 2, sky);
  mountain(ctx, 328, .2, hills);
  ctx.globalAlpha = .54;
  mountain(ctx, 370, 2.4, wood);
  ctx.globalAlpha = 1;
  if (scene === 'river' || scene === 'moon') {
    ctx.fillStyle = hills;
    ctx.fillRect(0, 352, 800, 98);
    ctx.fillStyle = halo;
    for (let i = 0; i < 30; i++) {
      ctx.fillRect(588 + Math.cos(i * 2) * 44, 355 + 2 * i, 21 + (i * 17) % 60, 1.3);
    }
  }
  if (scene === 'winter') {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 372, 800, 78);
    for (let i = 0; i < 94; i++) {
      disc(ctx, (i * 233) % 800, 24 + (i * 178) % 344, 1 + i % 3, paper);
    }
  }
  if (scene === 'wharf') wharf(ctx, styles[scene]);
  if (scene === 'loom') loom(ctx, styles[scene]);
  branch(ctx, 31, 397, -1.4, 105, 4, wood);
  branch(ctx, 806, 403, -1.92, 73, 3, wood);
  ctx.fillStyle = ink;
  ctx.fillRect(0, 412, 800, 38);
  for (let i = 0; i < 45; i++) {
    disc(ctx, i * 19, 420, 10 + 7 * Math.sin(i), ink);
  }
  ctx.fillRect(0, 0, 22, 450);
  ctx.fillRect(778, 0, 22, 450);
  frieze(ctx, true, wood, halo);
  frieze(ctx, false, wood, halo);
}

// A cached background belongs to its canvas. Discarding the view
// releases both without retaining a scene buffer for every show.
const backdrops = new WeakMap();
export function prepare(canvas, scene) {
  const stored = backdrops.get(canvas);
  if (stored?.scene === scene) return stored.image;
  const image = document.createElement('canvas');
  image.width = 1600;
  image.height = 900;
  const ctx = image.getContext('2d');
  ctx.scale(2, 2);
  scenery(ctx, scene);
  backdrops.set(canvas, { image, scene });
  return image;
}

export function silhouette(ctx, pose, model, scene, guide) {
  const { scale, lamp } = projection(pose);
  const colors = styles[scene];
  ctx.save();
  ctx.translate(lamp.x, lamp.y);
  ctx.scale(scale, scale);
  ctx.translate(-lamp.x, -lamp.y);
  if (guide) ctx.globalAlpha = .32;
  cutout(ctx, model, skeleton(pose, model), guide ? '#046b81' : colors[5], colors[0]);
  ctx.restore();
}

export function paint(canvas, { scene, model, pose, desired, handles = [] }) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / 800, 0, 0, canvas.height / 450, 0, 0);
  ctx.drawImage(prepare(canvas, scene), 0, 0, 800, 450);
  ctx.save();
  ctx.beginPath();
  ctx.rect(22, 22, 756, 390);
  ctx.clip();
  if (desired) silhouette(ctx, desired, model, scene, true);
  silhouette(ctx, pose, model, scene, false);
  if (handles.length) {
    const points = landmarks(pose, model);
    const target = desired && landmarks(desired, model);
    for (const key of handles) {
      const { x, y } = points[key];
      if (target) {
        const end = target[key];
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(end.x, end.y);
        ctx.strokeStyle = '#0e747f';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        disc(ctx, end.x, end.y, 10, '#f9ffff');
        disc(ctx, end.x, end.y, 7, '#0e747f');
      }
      disc(ctx, x, y, 10, '#361737');
      disc(ctx, x, y, 7, '#ffbd43');
    }
  }
  ctx.restore();
}
