import { ornaments, rodName } from './balance.js';
import { bounds, geometry } from './swing.js';

const shapes = {
  seed: [
    'M0 -24 C4 -15 18 -6 14 9 Q10 22 0 24 Q-16 20 -15 3 Q-13 -11 0 -24Z',
    'M0 18 Q-7 4 2 -14 M0 5 L7 -2',
  ],
  fan: [
    'M0 23 L-28 -6 Q-20 -25 0 -26 Q22 -25 28 -6Z',
    'M-19 -15 L0 19 L19 -15 M-9 -21 L0 19 L9 -21 M-22 -5 Q0 -21 22 -5',
  ],
  drop: [
    'M0 -29 C-5 -11 -22 -2 -17 12 C-13 32 13 32 17 12 C22 -2 5 -11 0 -29Z',
    'M-3 -9 Q-19 8 -6 16',
  ],
  gourd: [
    'M-5 -26 H5 L4 -19 Q18 -12 8 -2 C28 8 17 28 0 26 C-17 28 -28 8 -8 -2 Q-18 -12 -4 -19Z',
    'M-9 -2 Q0 2 9 -2 M-7 -23 H7 M-15 10 Q0 19 15 10',
  ],
  carp: [
    'M-30 0 Q-19 -18 0 -13 L12 -20 L8 -9 L18 -3 L28 -13 L25 0 L28 13 L17 4 Q-6 26 -30 0Z',
    'M-19 -3 h2 M-11 -10 Q-4 1 -13 10 M0 -9 Q9 -4 0 1 Q9 4 0 11 M9 -4 Q15 0 9 5',
  ],
  drum: [
    'M-26 -17 Q0 -2 26 -17 V17 Q0 2 -26 17Z',
    'M-25 -15 L-11 10 L0 -9 L12 10 L25 -15 M-21 -15 V15 M21 -15 V15',
  ],
  ship: [
    'M-29 8 L28 8 L18 21 L-14 21Z M-3 -24 L-3 4 H-24Z M2 -17 L21 4 H2Z',
    'M0 8 V-27 L8 -24 L0 -21 M-17 15 H17',
  ],
  cloud: [
    'M-20 14 C-35 12 -31 -6 -18 -4 Q-18 -17 -8 -14 Q4 -32 14 -11 C31 -13 34 11 19 13Z',
    'M-19 4 Q-8 -3 4 4 Q15 10 19 2 M-8 -6 Q0 -15 6 -6',
  ],
  moon: [
    'M-24 0 A24 24 0 1 0 24 0 A24 24 0 1 0 -24 0',
    'M-10 -14 Q-25 7 -4 17 M6 -6 L8 0 L14 2 L8 4 L6 10 L4 4 L-2 2 L4 0Z',
  ],
};
const paths = new Map();
function cut(name) {
  if (!paths.has(name)) paths.set(name, shapes[name].map(text => new Path2D(text)));
  return paths.get(name);
}

function cord(ctx, from, to, color, width) {
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function pin(ctx, x, y, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ornament(ctx, item, point, scale, selected, shadow) {
  const [shape, motif] = cut(item.shape);
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.scale(scale, scale);
  if (selected) pin(ctx, 0, 0, 36, '#fff1c3');
  ctx.fillStyle = shadow ? '#271f35' : ornaments[item.shape].color;
  ctx.fill(shape);
  ctx.strokeStyle = '#251c31';
  ctx.lineWidth = 2;
  ctx.stroke(shape);
  ctx.strokeStyle = shadow ? '#ffcf95' : '#52314a';
  ctx.lineWidth = 2.5;
  ctx.stroke(motif);
  ctx.restore();
}

function suspend(ctx, rig, layout, active, selected, shadow) {
  const line = shadow ? '#211b31' : '#c8b08c';
  ctx.lineCap = ctx.lineJoin = 'round';
  cord(ctx, { x: 0, y: -55 }, { x: 0, y: 0 }, line, 2);
  for (const item of layout.slots) cord(ctx, item.pin, item.end, line, 2);
  for (const bar of layout.rods) {
    const hot = bar.index === active && !shadow;
    cord(ctx, bar.first, bar.last, shadow ? '#211b31' : hot ? '#f7ce81' : '#b98968', hot ? 9 : 6);
    for (const hook of layout.hooks.get(bar.index)) {
      pin(ctx, hook.x, hook.y, hot ? 3 : 2, '#413044');
    }
    pin(ctx, bar.cx, bar.cy, 7, shadow ? '#2d1b32' : '#d99560');
    if (!shadow) {
      pin(ctx, bar.cx, bar.cy - 22, 13, hot ? '#ffdb91' : '#484160');
      ctx.fillStyle = hot ? '#1c1c30' : '#fff6d9';
      ctx.font = 'bold 16px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rodName(bar.index), bar.cx, bar.cy - 21);
    }
  }
  for (const row of layout.slots) {
    const item = rig.slots[row.id];
    const hot = !shadow && selected === row.id;
    const radius = Math.max(3, Math.min(8, row.pitch * .15));
    pin(ctx, row.pin.x, row.pin.y, radius, hot ? '#fff2b1' : shadow ? '#211b31' : '#70d7ce');
    if (item.child === null) ornament(ctx, item, row.end, Math.min(.92, row.pitch / 69), hot, shadow);
  }
}

function frame(ctx, area, width, height) {
  const scale = Math.min(width / area.width, height / area.height);
  const dx = (width - scale * area.width) / 2 - scale * area.left;
  const dy = (height - scale * area.height) / 2 - scale * area.top;
  ctx.translate(dx, dy);
  ctx.scale(scale, scale);
  return { dx, dy, scale };
}

export function diagram(canvas, rig, state, angles, active, selected, zoom) {
  const ctx = canvas.getContext('2d');
  const layout = geometry(rig, state, angles, zoom ? active : 0);
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const background = ctx.createLinearGradient(0, 0, 0, 480);
  background.addColorStop(0, '#191a31');
  background.addColorStop(1, '#483145');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 800, 480);
  for (let y = 30; y < 480; y += 35) {
    cord(ctx, { x: 0, y }, { x: 800, y }, '#ffffff0a', 1);
  }
  ctx.save();
  const tf = frame(ctx, bounds(layout), 800, 480);
  suspend(ctx, rig, layout, active, selected, false);
  ctx.restore();
  return { layout, ...tf };
}

export function locate(drawing, x, y, kind, active) {
  const { dx, dy, scale, layout } = drawing;
  const px = (x - dx) / scale, py = (y - dy) / scale;
  const options = kind === 'peg' ? layout.hooks.get(active) : layout.slots;
  let min = 44 / scale, best = null;
  for (const item of options || []) {
    const candidates = kind === 'peg' ? [item] : [item.pin, item.end];
    const error = Math.min(...candidates.map(p => Math.hypot(px - p.x, py - p.y)));
    if (error < min) {
      min = error;
      best = kind === 'peg' ? item.r : item.id;
    }
  }
  return best;
}

export function decoration(ctx, mobile, tick) {
  const { rig, state } = mobile;
  const angles = rig.bars.map(bar => ({
    angle: .045 * Math.sin(tick / (640 + 50 * bar.index) + bar.index * .8),
  }));
  const layout = geometry(rig, state, angles);
  ctx.save();
  ctx.translate(494, 18);
  frame(ctx, { left: -500, top: -60, width: 1000, height: 445 }, 276, 128);
  suspend(ctx, rig, layout, null, null, true);
  ctx.restore();
}
