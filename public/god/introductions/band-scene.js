import { lanes, players, streets, has, roster } from './band-walk.js';

const colors = ['#ffcb83', '#b3e6aa', '#93cfff', '#ffa4a5', '#ceb9ff', '#6de1d0'];
export function screen(parent, add, title) {
  const el = add(parent, 'canvas');
  el.width = 960;
  el.height = 520;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', title);
  el.style.cssText = 'width:100%;height:auto;display:block;background:#192e3f;border-radius:14px';
  const g = el.getContext('2d');
  if (!g) return null;
  g.scale(2, 2);
  return g;
}
function line(g, x, y, a, b, color, width) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(a, b);
  g.stroke();
}
function circle(g, x, y, radius, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, radius, 0, 2 * Math.PI);
  g.fill();
}
function box(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
function text(g, x, y, label, color, size = 15) {
  g.font = 'bold ' + size + 'px system-ui';
  g.textAlign = 'center';
  g.fillStyle = color;
  g.fillText(label, x, y);
}
export function map(g, night, state, tr, hint) {
  if (!g) return;
  const spots = streets.map(([ko, en, x, y]) => [18 + x * 4.45, 6 + y * 2.45, tr(ko, en)]);
  for (const [a, b, cost] of lanes) {
    const [x, y] = spots[a], [u, v] = spots[b];
    const next = (a === state.at && b === hint) || (b === state.at && a === hint);
    line(g, x, y, u, v, next ? '#fbcb7f' : '#526976', next ? 6 : 3);
    const mx = (x + u) / 2 - (a === 5 ? 13 : 0), my = (y + v) / 2;
    circle(g, mx, my, 11, '#142534');
    text(g, mx, my + 5, cost, '#cde6df', 13);
  }
  for (const [i, [x, y, title]] of spots.entries()) {
    const part = players.findIndex(p => p.at === i);
    if (state.at === i) circle(g, x, y, 16, '#ffe5ac');
    const color = part > 0 && !has(state, part) ? colors[part] : '#94aeb2';
    circle(g, x, y, 12, color);
    text(g, x, y + 5, i === night.stage ? '★' : i + 1, '#102126');
    const label = (state.at === i ? '▶ ' : '') + title;
    const ty = i < 4 ? y - 17 : i === 5 ? y + 39 : y + 28;
    g.font = 'bold 15px system-ui';
    const w = g.measureText(label).width + 6;
    const mx = Math.max(w / 2, Math.min(480 - w / 2, x));
    box(g, mx - w / 2, ty - 14, w, 18, '#192e3f');
    text(g, mx, ty, label, state.at === i ? '#ffe5ac' : '#fff');
  }
}
function musician(g, x, y, part, pulse) {
  const skin = ['#edbb91', '#ffcfaa', '#ce9573'][part % 3];
  const coat = colors[part], ink = '#17232f';
  g.save();
  g.translate(x, y);
  for (const dir of [-1, 1]) {
    line(g, dir * 7, -15, dir * 9, -1, ink, 7);
    box(g, dir * 10 - 5, -4, 11, 5, '#eee8d4');
  }
  g.translate(0, pulse * 2);
  box(g, -12, -40, 24, 23, coat);
  circle(g, 0, -49, 13, part === 1 ? '#dad8cc' : ink);
  circle(g, 0, -46, 10, skin);
  box(g, -11, -56, 19, 6, part === 1 ? '#dad8cc' : ink);
  for (const dir of [-1, 1]) {
    circle(g, dir * 4, -46, 1.2, ink);
    line(g, dir * 10, -36, dir * 13, -24 - pulse * 4, coat, 6);
    circle(g, dir * 13, -24 - pulse * 4, 3.5, skin);
  }
  if (part === 0 || part === 3) {
    const wood = part === 0 ? '#cf7439' : '#913f59';
    circle(g, -6, -23, 11, wood);
    circle(g, 3, -26, 8, wood);
    line(g, 3, -26, 28, -38, '#91563a', 6);
    line(g, -8, -21, 29, -38, '#ffe8ba', 1);
    circle(g, -2, -24, 4, ink);
    circle(g, -7, -29 + pulse * 8, 3, skin);
  } else if (part === 1) {
    box(g, -6, -20, 14, 10, '#9d5b31');
    line(g, 3, -13, 7, -47, '#8e522e', 4);
    line(g, -19 + pulse * 8, -22, 12 + pulse * 8, -25, '#fff3d3', 2);
  } else if (part === 2) {
    for (const dir of [-1, 1]) {
      line(g, dir * 10, -23, dir * 20, -36 + pulse * 14, '#fff0cb', 2);
      box(g, dir * 15 - 9, -20, 18, 10, '#457baf');
    }
    circle(g, 0, -12, 13, '#467597');
    circle(g, 0, -12, 10, '#ece4ce');
  } else if (part === 4) {
    line(g, -14, -22, 14, 0, ink, 3);
    line(g, 14, -22, -14, 0, ink, 3);
    box(g, -23, -26, 46, 9, '#fffaed');
    for (let i = 0; i < 10; i++) box(g, -21 + 4 * i, -26, 2, i % 3 ? 6 : 2, ink);
  } else {
    for (const dir of [-1, 1]) circle(g, dir * 17, -28 - pulse * 7, 5, '#f9bf59');
  }
  g.restore();
}

export function stage(g, state, beat, count, reduced) {
  if (!g) return;
  const sky = g.createLinearGradient(0, 0, 0, 195);
  sky.addColorStop(0, '#152548');
  sky.addColorStop(.8, '#c16b73');
  sky.addColorStop(1, '#efaa78');
  box(g, 0, 0, 480, 260, sky);
  circle(g, 390, 41, 20, '#ffe7ac');
  for (let i = 0; i < 15; i++) {
    const h = 24 + (i * 41) % 65;
    box(g, i * 33, 150 - h, 34, h, '#28354b');
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k < h / 16; k++) {
        if ((i + j * 5 + k) % 3) box(g, i * 33 + 4 + j * 10, 155 - h + k * 14, 5, 8, '#dea279');
      }
    }
  }
  let prev = 12;
  for (let i = 1; i <= 20; i++) {
    const y = 12 + 35 * Math.sin(i * Math.PI / 20);
    line(g, (i - 1) * 24, prev, i * 24, y, '#1f2436', 2);
    circle(g, i * 24, y + 3, 3.6, colors[i % 6]);
    prev = y;
  }
  box(g, 0, 150, 480, 110, '#192a3b');
  box(g, 12, 147, 456, 16, '#945f47');
  box(g, 12, 146, 456, 4, '#ecb175');
  const band = roster(state);
  for (const [i, part] of band.entries()) {
    const x = 240 + (i - (band.length - 1) / 2) * 73;
    musician(g, x, 146, part, reduced ? 0 : Math.max(0, Math.cos((beat + i * .12) * Math.PI * 2)));
  }
  for (let i = 0; i < count; i++) {
    const x = 35 + (i * 5 % 12) * 37 + (Math.floor(i / 12) % 2 ? 10 : 0);
    const y = 184 + Math.floor(i / 12) * 29 - (reduced ? 0 : Math.max(0, Math.sin(beat * Math.PI - i * .55)) * 6);
    circle(g, x, y + 15, 13, colors[i % 6]);
    circle(g, x, y, 10, i % 2 ? '#835842' : '#40394d');
  }
}
