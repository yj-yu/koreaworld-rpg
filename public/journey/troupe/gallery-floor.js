import { arrows } from './exhibition.js';

const marks = { '@': '◎', '!': '⚑', '^': '↑', '>': '→', v: '↓', '<': '←', '.': '' };
const dx = { E: 1, W: -1, N: 0, S: 0 };
const dy = { E: 0, W: 0, N: -1, S: 1 };

export function floorDrawing(canvas, plan, walk, tip) {
  const ctx = canvas.getContext('2d');
  const step = Math.min(700 / plan.width, 402 / plan.height);
  const gap = step * .055;
  const left = (800 - step * plan.width) / 2;
  const top = (450 - step * plan.height) / 2;
  function point(i) {
    return { x: left + step * (i % plan.width + .5), y: top + step * (Math.floor(i / plan.width) + .5) };
  }
  ctx.fillStyle = '#171728';
  ctx.fillRect(0, 0, 800, 450);
  const lantern = ctx.createRadialGradient(400, 200, 30, 400, 200, 450);
  lantern.addColorStop(0, '#573c45');
  lantern.addColorStop(1, '#211e31');
  ctx.fillStyle = lantern;
  ctx.fillRect(left - 12, top - 12, step * plan.width + 24, step * plan.height + 24);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const i of plan.tiles) {
    const { x, y } = point(i);
    ctx.fillStyle = walk.visited.has(i) ? '#a74938' : '#383753';
    const mark = plan.map[i];
    if (mark === 'A' || mark === 'B') ctx.fillStyle = walk[mark.toLowerCase()] ? '#1f716c' : '#772a4f';
    const inset = step / 2 - gap;
    ctx.fillRect(x - inset, y - inset, 2 * inset, 2 * inset);
    ctx.strokeStyle = walk.visited.has(i) ? '#ffbc70' : '#77768d';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - inset, y - inset, 2 * inset, 2 * inset);
  }
  ctx.beginPath();
  let location = plan.start;
  ctx.moveTo(point(location).x, point(location).y);
  for (const direction of walk.path) {
    location = plan.links[location][direction];
    const p = point(location);
    ctx.lineTo(p.x, p.y);
  }
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.lineWidth = step * .098;
  ctx.strokeStyle = '#ffbd6b';
  ctx.stroke();
  for (const i of plan.tiles) {
    const { x, y } = point(i);
    const mark = plan.map[i];
    const icon = marks[mark] ?? mark;
    if (!icon) continue;
    const current = walk.at === i;
    const size = current ? .24 : .43;
    ctx.font = 'bold ' + step * size + 'px sans-serif';
    ctx.fillStyle = mark === String(walk.next) ? '#72ffe4' : '#fff3c8';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#312539';
    const at = current ? x - step * .27 : x, row = current ? y - step * .27 : y;
    ctx.strokeText(icon, at, row);
    ctx.fillText(icon, at, row);
  }
  const { x, y } = point(walk.at);
  ctx.beginPath();
  ctx.arc(x, y, step * .21, 0, 2 * Math.PI);
  ctx.fillStyle = '#fff7ba';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#63263b';
  ctx.stroke();
  if (tip?.direction) {
    ctx.fillStyle = '#8dfbe4';
    ctx.font = 'bold ' + step * .43 + 'px sans-serif';
    ctx.fillText(arrows[tip.direction], x + dx[tip.direction] * step * .5, y + dy[tip.direction] * step * .5);
  }
  return (px, py) => {
    const col = Math.floor((px - left) / step), row = Math.floor((py - top) / step);
    if (col < 0 || row < 0 || col >= plan.width || row >= plan.height) return null;
    return Object.entries(plan.links[walk.at]).find(([, to]) => to === row * plan.width + col)?.[0];
  };
}
