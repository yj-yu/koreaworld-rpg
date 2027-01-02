import { batch } from './gocheok-mesh.js';
import { lightSheet } from './expo-light.js';
import { sheet } from './shapes.js';

// One private sheet per visit, including the light spilling through the roof,
// floor panels and booth signs. No requests for a sign or a reflection map.
export function surfaces(T, site, rooms, hour) {
  const cells = {},
    day = hour >= 7 && hour < 18,
    co = site === 'coex';
  const paper = '#faf9f4',
    ink = '#172939';
  const texture = sheet(T, 2048, 2048, (g) => {
    function cell(name, x, y, w, h, draw) {
      cells[name] = [(x + 2) / 2048, 1 - (y + h - 2) / 2048, (x + w - 2) / 2048, 1 - (y + 2) / 2048];
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      draw(w, h);
      g.restore();
    }
    const fill = (c, x, y, w, h) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    function text(s, x, y, size, c = paper, align = 'left', limit = 1000) {
      g.fillStyle = c;
      g.font = 'bold ' + size + 'px Arial, sans-serif';
      g.textAlign = align;
      g.textBaseline = 'middle';
      g.fillText(s, x, y, limit);
    }
    function ramp(h, ...colors) {
      const a = g.createLinearGradient(0, 0, 0, h);
      colors.forEach((c, i) => a.addColorStop(i / (colors.length - 1), c));
      return a;
    }
    let state = 173;
    const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (const [tile, id] of ['stone', 'concrete'].entries())
      cell(id, tile * 512, 0, 512, 512, (w, h) => {
        fill(tile ? '#7d7771' : '#898989', 0, 0, w, h);
        const n = tile ? 2 : 8,
          d = w / n;
        for (let x = 0; x < w; x += d)
          for (let y = 0; y < h; y += d) {
            const c = (tile ? 147 : 196) + Math.floor(rand() * 11);
            fill('rgb(' + c + ',' + (c + 1) + ',' + (c - (tile ? 1 : 4)) + ')', x + 1, y + 1, d - 1, d - 1);
            fill('#ffffff75', x + 1, y + 1, d - 1, 1);
          }
        for (let i = 0; i < 18500; i++)
          fill(i % 2 ? '#111a2312' : '#fffff826', rand() * w, rand() * h, rand() * 2 + 1, 1);
        if (tile)
          for (let i = 0; i < 4; i++) {
            fill('#646365', 0, i * 128 + 2, 512, 6);
            fill('#b6b5b4', 0, i * 128 + 2, 512, 2);
            for (let j = 0; j < 16; j++) fill('#514f4b', 32 * j, i * 128 + 4, 2, 4);
          }
      });
    cell('glass', 1024, 0, 512, 512, (w, h) => {
      fill(
        ramp(
          h,
          ...(day ? ['#78b4d6', '#d7ecf4', '#fffef2', '#a0bbcc'] : ['#13283c', '#27415c', '#49657a', '#344350']),
        ),
        0,
        0,
        w,
        h,
      );
      for (let i = 0; i < 15; i++) {
        const x = rand() * w,
          y = h * (0.44 + rand() * 0.32),
          a = 30 + rand() * 80;
        fill(day ? '#728e9d66' : '#101e2d8a', x, y, a, h - y);
        for (let j = y + 5; j < h; j += 8)
          fill(day ? '#eef7fa77' : rand() < 0.3 ? '#ffd995b0' : '#4c687d', x, j, a, 2);
      }
      fill(ramp(h, '#ffffff40', '#ffffff10', '#ffffff55', '#18222d44'), 0, 0, w, h);
    });
    cell('panel', 1536, 0, 512, 256, (w, h) => {
      fill(ramp(h, '#707278', '#a5aab0', '#b1b3b4', '#797e87'), 0, 0, w, h);
      for (let i = 0; i < 512; i += 8) {
        fill('#ffffff36', i, 0, 2, h);
        fill('#2c323640', i + 3, 0, 1, h);
      }
    });
    cell('lamp', 1536, 256, 256, 256, (w, h) => {
      const a = g.createRadialGradient(128, 128, 4, 128, 128, 126);
      ['#fffffa', '#d7d7d7', '#878889', '#777778'].forEach((c, j) => a.addColorStop([0, 0.23, 0.74, 1][j], c));
      fill(a, 0, 0, w, h);
    });
    cell('sky', 1792, 256, 256, 256, (w, h) => {
      fill(ramp(h, ...(day ? ['#9bc3d9', '#d6effa', '#fffefb'] : ['#132a3f', '#2d4966', '#527087'])), 0, 0, w, h);
      for (let i = 0; i < 12; i++) fill('#ffffff26', 0, i * 22, w, 2);
    });
    rooms.forEach((r, i) => {
      const y = 512 + 256 * i;
      cell('gate' + r.id, 0, y, 1024, 256, (w, h) => {
        fill(r.color, 0, 0, w, h);
        for (let k = 0; k < 60; k++) {
          g.lineWidth = 4;
          g.strokeStyle = 'rgba(249,238,209,' + (0.08 + k * 0.006) + ')';
          g.beginPath();
          g.moveTo(200, h + k * 2);
          g.bezierCurveTo(430, 340 - k * 6, 710, 570 - k * 8, 1040, 8 + k * 3);
          g.stroke();
        }
        text(r.id, 116, 139, 222, paper, 'center', 192);
        fill('#ffffff88', 243, 36, 2, 177);
        text((co ? 'COEX' : 'KINTEX') + '    /    HALL ' + r.id, 290, 65, 36);
        text(r.show, 287, 153, 76, paper, 'left', 688);
      });
      cell('art' + r.id, 1024, y, 512, 256, (w, h) => {
        fill(r.color, 0, 0, w, h);
        for (let j = 0; j < 10; j++) {
          g.beginPath();
          g.arc(392, 162, 205 - j * 19, 0, 7);
          g.fillStyle = ['#ffcc80', '#5ba59e', r.color, '#faf2df', '#ff754c'][j % 5];
          g.fill();
        }
        text(r.show.split(' ')[0], 21, 71, 43, paper, 'left', 240);
        text('HALL  /  ' + r.id, 23, 202, 27);
      });
      cell('number' + r.id, 1536, y, 256, 256, (w, h) => {
        fill(r.color, 0, 0, w, h);
        text('HALL', 128, 42, 32, paper, 'center');
        text(r.id, 128, 156, 176, paper, 'center', 217);
      });
      cell('info' + r.id, 1792, y, 256, 256, (w, h) => {
        fill('#f2eee4', 0, 0, w, h);
        fill(r.color, 0, 0, w, 66);
        text(r.show, 14, 33, 28, paper, 'left', 224);
        for (let j = 0; j < 5; j++) {
          fill(ink, 16, 85 + j * 31, 38, 12);
          fill('#8e9694', 64, 85 + j * 31, 110 + rand() * 62, 5);
          fill('#aab3af', 64, 93 + j * 31, 72 + rand() * 73, 4);
        }
      });
    });
    const lines = co
      ? ['↑     Hall A     1F', '↑     Hall C     3F', '3F   ↑   C   D', '1F   ↓   A   B']
      : site === 'k1'
        ? ['↑    Hall 1', '↑    Hall 5', 'KINTEX    1', 'HALL   1  2  3  4  5']
        : ['↑    Hall 6', '↑    Hall 8   /   9', 'KINTEX    2', 'HALL   6   /   EXIT'];
    for (const [i, l] of [
      ...lines,
      'INFORMATION     i',
      'EXIT   /   나가는 곳',
      '↑     Hall B     1F',
      '↑     Hall D     3F',
    ].entries()) {
      cell('sign' + i, (i % 4) * 512, 1792 + Math.floor(i / 4) * 124, 512, 124, (w, h) => {
        fill(i === 5 ? '#007357' : ink, 0, 0, w, h);
        text(l, 256, 64, 47, paper, 'center', 464);
        fill('#feac49', 0, h - 6, w, 6);
      });
    }
  });
  return { cells, texture, day, spill: lightSheet(T) };
}

// Wall art faces the incoming visitor (-z) by default. All coordinates in the
// architectural drawing stay local to the room, even across a turn of 90 degrees.
export function studio(T, atlas, group) {
  const b = batch(T),
    uv = atlas.cells;
  function sign(id, x, y, z, w, h, angle = Math.PI, tint = '#ffffff') {
    const u = (Math.cos(angle) * w) / 2,
      v = (-Math.sin(angle) * w) / 2;
    b.wall([x - u, y, z - v], [x + u, y, z + v], h, tint, uv[id]);
  }
  function floor(x, y, z, w, d, tint, id, shade) {
    const l = x - w / 2,
      r = x + w / 2,
      f = z - d / 2,
      k = z + d / 2;
    b.quad([r, y, f], [l, y, f], [l, y, k], [r, y, k], tint, uv[id], shade);
  }
  function finish(name) {
    const m = b.mesh(name, atlas.texture);
    group.add(m);
    return m;
  }
  return { ...b, sign, floor, finish, uv };
}
