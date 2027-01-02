import { coordinate, width, height } from './boards.js';
import { delta } from './trace.js';
import { amber, beam, blue, circle, coral, cyan, glint, group, ink, ivory, path, rect, sheet, text } from './art.js';

export const cellSize = 70;
const palette = [cyan, amber];

export function center(id) {
  const { x, y } = coordinate(id);
  return { x: (x + 0.5) * cellSize, y: (y + 0.5) * cellSize };
}

function lamp(item) {
  const { x, y } = center(item.id);
  const lamp = group(x, y, item.dir * 90);
  const tone = palette[item.color];
  lamp.append(
    circle(0, 0, 29, tone + '1a'),
    circle(-3, 0, 22, '#172e43', tone, 2),
    path('M 6 -13 H 21 L 25 -8 V 8 L 21 13 H 6 Z', tone, 2, ink),
    path('M 21 -9 V 9', tone, 5),
    circle(-4, 0, 13, tone),
    path('M -8 -5 L 1 0 L -8 5 Z', ink, 2, ink)
  );
  return lamp;
}

function receiver(index, met, mode, power) {
  const target = group(0, 0);
  const tone = met ? cyan : amber;
  const active = power.some(p => p > 0);
  target.append(
    circle(0, 0, 29, met ? '#184845' : '#322e32', tone, 1.5),
    circle(0, 0, 23, ink, tone, 1),
    path('M 0 -22 L 5 -7 L 20 -9 L 10 3 L 15 18 L 0 10 L -15 18 L -10 3 L -20 -9 L -5 -7 Z',
      tone, 1.8, mode ? '#14263b' : met ? tone : '#514231')
  );
  if (mode) {
    target.append(circle(0,0,15,met ? tone : '#112133'),
      text(0, 7, index + 1, met ? ink : ivory, 21));
    if (power[0]) target.append(path('M -17 -22 A 28 28 0 0 0 -17 22', cyan, 5));
    if (power[1]) target.append(path('M 17 -22 A 28 28 0 0 1 17 22', amber, 5));
  } else if (active) target.append(glint(0, 0, ivory));
  return target;
}

function stamp(n, result) {
  const active = result.visits.includes(n);
  const met = result.visits[n - 1] === n;
  const color = active ? (met ? cyan : coral) : '#9fbce0';
  const mark = group(0,0);
  mark.append(
    path('M -22 -14 L 0 -26 L 22 -14 V 14 L 0 26 L -22 14 Z', color, 2.5, active ? '#173648' : '#112035'),
    circle(0,0,17,active && met ? cyan : ink,color,1.5),
    text(0,8,n,active && met ? ink : ivory,23)
  );
  return mark;
}

function optic(control, value, selected, hint) {
  const device = group(0, 0);
  const tone = control.type === 'cyan' ? cyan : control.type === 'amber' ? amber : '#b2d8ff';
  const rim = hint ? amber : selected ? cyan : '#486180';
  device.append(circle(0, 0, 29, '#102138af', rim, hint || selected ? 3 : 1.5));
  if (value) {
    const surface = group(0, 0, value === 1 ? -45 : 45);
    if (control.type === 'split') {
      surface.append(rect(-26,-7,52,14,'#6b93ad70',4),
        path('M -24 -5 H 24 M -24 5 H 24',tone,3));
    } else {
      surface.append(rect(-26,-5,52,10,'#1c4164',4,tone),
        path('M -23 -2 H 23',tone,4), path('M -16 4 H 12', '#7699c2',1.5));
    }
    surface.append(circle(-24,0,3,tone),circle(24,0,3,tone));
    device.append(surface);
  } else {
    device.append(circle(0, 0, 17, 'none', '#7792b1', 2.5), path('M -7 0 H 7 M 0 -7 V 7','#7896be',2.5));
  }
  device.append(circle(-22, -21, 12, hint ? amber : '#243c58', rim, 1.5),
    text(-22, -15, control.label, hint ? ink : ivory, 17));
  return device;
}

function block() {
  const tile = group(0, 0);
  tile.append(rect(-27, -27, 54, 54, '#182941', 9, '#3e5369'),
    path('M -22 2 L 2 -22 M -22 17 L 17 -22 M -12 22 L 22 -12 M 4 22 L 22 4', '#2b4059', 5));
  return tile;
}

function lightPaths(result) {
  // Sum coincident rays to draw feedback only once. The simulation
  // retains each contribution for receiver accounting.
  const lanes = new Map();
  for (const segment of result.segments) {
    const { from, dir, color, power } = segment;
    const key = from * 4 + dir;
    if (!lanes.has(key)) lanes.set(key, { ...segment, powers: [0, 0] });
    lanes.get(key).powers[color] += power;
  }
  const rays = group(0,0);
  for (const { from, dir, powers, outside } of lanes.values()) {
    const both = powers[0] && powers[1];
    const { x, y } = center(from);
    const [dx, dy] = delta[dir];
    const length = outside ? cellSize / 2 : cellSize;
    powers.forEach((power, color) => {
      if (!power) return;
      const shift = both ? color ? -3 : 3 : 0;
      const start = 'M ' + (x - dy * shift) + ' ' + (y + dx * shift);
      const d = start + ' l ' + dx * length + ' ' + dy * length;
      beam(rays, d, palette[color], 1.3 + Math.min(3.5, Math.sqrt(power)));
    });
  }
  return rays;
}

export function gridArt(board, values, result, label, selected = null, hint = null) {
  const diagram = sheet(width * cellSize, height * cellSize, label);
  const base = group(0,0);
  const foreground = group(0,0);
  board.cells.forEach((cell, id) => {
    const { x, y } = center(id);
    const tile = group(x, y);
    base.append(rect(x-34, y-34, 68, 68, id % 2 ? '#112037' : '#101e33', 7, '#1e324b'));
    if (cell.kind === 'empty') {
      if ((id + board.level) % 13 === 0) base.append(glint(x, y, '#38516d', .62));
      else base.append(circle(x, y, 2, '#29415d'));
    }
    if (cell.kind === 'wall') tile.append(block());
    if (cell.kind === 'stamp') tile.append(stamp(cell.number, result));
    if (cell.kind === 'goal') tile.append(receiver(cell.index, result.checks[cell.index], board.mode, result.received[cell.index]));
    if (cell.kind === 'control') {
      tile.append(optic(board.controls[cell.index], values[cell.index], selected === cell.index, hint === cell.index));
    }
    if (tile.childElementCount) foreground.append(tile);
  });
  for (const item of board.emitters) foreground.append(lamp(item));
  diagram.append(base, lightPaths(result), foreground);
  return diagram;
}
