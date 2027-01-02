import {
  advance, aperture, baseY, direction, eyeX, lowerCenter,
  mirrorHalf, sourceX, upper
} from './periscope.js';
import { amber, beam, blue, circle, coral, cyan, glint, group, ink, ivory, path, rect, sheet, text } from './art.js';

function sky(board) {
  const top = group(0, 0);
  // A small night skyline is visible beyond the entrance window.
  top.append(rect(11, 12, 157, 142, '#142d4b', 12),
    circle(48, 44, 20, '#ffffd119'), circle(48, 44, 14, '#ffdc9a'),
    circle(54, 40, 13, '#172c46'));
  for (const [x,y] of [[96,35],[133,51],[70,81],[32,94],[147,90]]) top.append(glint(x,y,'#95b7d8',.52));
  for (let i = 0; i < 8; i++) {
    const x = 12 + i * 19;
    const h = 15 + ((i * 17 + board.level * 3) % 32);
    top.append(rect(x, 154 - h, 18, h, i % 2 ? '#203d58' : '#254662', 2));
    for (let j = 0; j < h - 12; j += 10) {
      top.append(rect(x + 4, 160 - h + j, 4, 5, '#d7b47d'), rect(x + 11, 160 - h + j, 4, 5, '#4f6d89'));
    }
  }
  return top;
}

function baffles(board, result) {
  const layer = group(0, 0);
  layer.append(path('M 170 121 V 277 M 347 121 V 277', '#2c4867', 2),
    path('M 236 104 V 308', '#6083a3', 1, 'none', { 'stroke-dasharray': '5 10' }));
  for (let i = 0; i <= 24; i++) {
    const x = 116 + i * 10;
    layer.append(path('M ' + x + ' 407 v ' + (i % 4 ? -5 : -10), '#57748d', 1.5));
  }
  board.gaps.forEach(([y, x, half], i) => {
    const missed = result.rays.some(ray => ray.reason === 'gap' && ray.index === i);
    const tone = missed ? coral : blue;
    const bar = group(0, y);
    bar.append(rect(96, -5, x-half-96, 10, '#324c67', 3),
      rect(x+half, -5, 351-x-half, 10, '#324c67', 3),
      path('M ' + (x-half) + ' -7 v 14 M ' + (x+half) + ' -7 v 14', tone, 4),
      circle(111,0,2.5,'#7796ab'), circle(338,0,2.5,'#7796ab'),
      text(79,7,i+1,tone,20));
    layer.append(bar);
  });
  return layer;
}

function pivot(center, angle, name, emphasized) {
  const mount = group(center.x, center.y);
  const metal = group(0, 0, angle);
  const tone = emphasized ? amber : blue;
  metal.append(rect(-mirrorHalf, -4, 2 * mirrorHalf, 8, '#4f728d', 2, tone),
    path('M -25 -2 H 25', ivory, 3), circle(-26,0,3,tone), circle(26,0,3,tone));
  mount.append(circle(0, 0, 33, 'none', '#456687', 1.5), metal,
    circle(-38, -24, 14, '#1d334a', tone, 1.5), text(-38, -17, name, tone));
  return mount;
}

function protractor(value, y, caption) {
  const gauge = group(472, y);
  gauge.append(path('M -40 0 A40 40 0 0 1 40 0', '#395572', 5), path('M -48 0 H 48', '#6a8aa1', 1.5));
  for (let i = 0; i <= 12; i++) {
    const v = direction(180 + i * 15);
    const start = advance({ x:0, y:0 }, v, i % 3 ? 34 : 31);
    const end = advance({ x:0, y:0 }, v, 41);
    gauge.append(path('M ' + start.x + ' ' + start.y + ' L ' + end.x + ' ' + end.y, blue, 1.4));
  }
  const needle = group(0,0,value - 180);
  needle.append(path('M 0 0 H 36', amber, 3));
  gauge.append(needle, circle(0,0,4,amber),
    text(0,26,caption + '  ' + value + '°',ivory,20));
  return gauge;
}

export function periscopeArt(board, values, result, label, hint) {
  const diagram = sheet(620, 420, label);
  const lower = lowerCenter(values);
  const base = group(0, 0);
  base.append(sky(board),
    path('M 168 22 H 345 Q 364 22 364 42 V 276 H 588 M 588 390 H 138 Q 116 390 116 368 V 151',
      '#38536d', 4, 'none'),
    rect(130, baseY-39, 216, 79, '#172b40', 8, '#34516c'),
    path('M 143 ' + lower.y + ' H 336', '#627d94', 4),
    rect(lower.x - 15, lower.y - 6, 30, 12, '#7697b7', 4),
    baffles(board, result), protractor(values[0], 74, 'A'), protractor(values[1], 190, 'B'));
  base.append(path('M 367 ' + board.eyeY + ' H ' + eyeX, '#869eb9', 1.8, 'none', { 'stroke-dasharray': '6 7' }));
  const eye = group(eyeX, board.eyeY);
  eye.append(rect(-4,-43,8,43-aperture,'#7292af',3), rect(-4,aperture,8,43-aperture,'#7292af',3),
    path('M 0 -9 V 9',result.complete ? cyan : amber,4),
    path('M 8 0 Q 21 -21 35 0 Q 21 21 8 0 Z',blue,2,ink), circle(21,0,6,result.complete ? cyan : blue));
  base.append(eye);
  diagram.append(base);
  for (const [i, ray] of result.rays.entries()) {
    const polyline = 'M ' + ray.points.map(p => p.x + ' ' + p.y).join(' L ');
    if (i === 1) beam(diagram, polyline, cyan, 3.4);
    else diagram.append(path(polyline, '#88e7df', 1.7, 'none', { opacity: .85 }));
    if (ray.reason !== 'aligned') {
      const p = ray.points.at(-1);
      diagram.append(circle(p.x, p.y, 4.5, coral, '#823337', 1.2));
    }
  }
  diagram.append(pivot(upper, values[0], 'A', hint === 0),
    pivot(lower, values[1], 'B', hint >= 1), circle(sourceX,result.rays[1].points[0].y,6,ivory));
  return diagram;
}
