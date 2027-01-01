import { total } from './year.js';

const roofs = ['#475f77', '#a1533c', '#236875', '#414264'];
const foliage = ['#e6a7af', '#549468', '#bd6230', '#bdced9'];
const terrain = ['#a2bb85', '#74a376', '#d39b55', '#d4e1e6'];

function painter(ctx) {
  function poly(color, ...points) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  function oval(x, y, w, h, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function line(color, thickness, ...points) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.stroke();
  }
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function slope(x, y, scale, render) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    render();
    ctx.restore();
  }
  return { poly, oval, line, box, slope };
}

function house(p, roof, snow, open) {
  const { poly, oval, line, box } = p;
  oval(5, 0, 97, 16, '#3b35273d');
  box(-72, -72, 144, 66, '#f3d5a6');
  box(-78, -13, 156, 11, '#75685d');
  box(-72, -72, 144, 21, '#41251f55');
  for (const x of [-70, -23, 23, 70]) box(x - 4, -69, 8, 58, '#693829');
  for (const x of [-47, 0, 47]) {
    box(x - 16, -46, 32, 34, '#623b2f');
    box(x - 13, -44, 26, 29, open && !x ? '#342524' : '#ffdf94');
    if (!open || x) {
      for (let i = -8; i <= 8; i += 8) box(x + i, -44, 2, 29, '#864537');
      box(x - 14, -33, 28, 2, '#864537');
    }
  }
  poly(roof, [-105, -75], [-74, -76], [-47, -109], [47, -109], [74, -76], [105, -75], [77, -59], [-77, -59]);
  for (let x = -45; x <= 45; x += 9) line('#ffffff42', 3, [x, -108], [x * 1.7, -62]);
  line(snow ? '#f8fbff' : '#253542', 7, [-55, -111], [55, -111]);
  line(snow ? '#eaf6fd' : '#2c303d', 6, [-103, -75], [-72, -63], [0, -60], [72, -63], [103, -75]);
  for (const x of [-81, 81]) {
    line('#3f3026', 3, [x, -65], [x, -53]);
    oval(x, -47, 7, 10, '#e35e39');
    box(x - 4, -49, 8, 4, '#ffe09c');
  }
}

function tree(p, season, x, y, scale) {
  p.slope(x, y, scale, () => {
    p.oval(0, 1, 35, 9, '#4f472f33');
    p.line('#623c34', 9, [0, 0], [1, -43], [-12, -61]);
    p.line('#623c34', 5, [0, -20], [16, -49]);
    for (const [u, v, r] of [[-20, -52, 20], [20, -50, 23], [3, -73, 26], [2, -47, 21]]) {
      p.oval(u, v + 5, r, r, '#405949');
      p.oval(u, v, r, r, foliage[season]);
      p.oval(u - 5, v - 8, r * .55, r * .4, '#fff0c94d');
    }
  });
}

function furnace(p, hot, improved) {
  p.oval(0, 0, 94, 20, '#4436294f');
  const h = improved ? 140 : 100;
  p.box(31, -h, 25, h, '#8e4c37');
  p.box(27, -h - 6, 33, 11, '#623c34');
  for (let y = 8; y < h - 55; y += 11) p.box(31, -h + y, 25, 2, '#d6885f');
  if (hot) for (let i = 0; i < 7; i++) {
    p.oval(44 + 5 * i, -h - 16 - i * 10, 8 + i * 2, 7 + i, '#fffee85a');
  }
  p.oval(0, -16, 76, 61, '#b65e3e');
  p.box(-76, -16, 152, 34, '#ae5439');
  for (let x = -59; x < 70; x += 18) p.box(x, -39, 3, 47, '#64352160');
  for (let y = -36; y < 15; y += 15) p.box(-69, y, 138, 3, '#70392680');
  p.oval(0, -9, 39, 42, '#6c3226');
  p.box(-40, -9, 80, 28, '#6c3226');
  p.oval(0, -9, 31, 32, '#2c242b');
  p.box(-31, -9, 62, 29, '#2c242b');
  if (hot) {
    p.poly('#ff7b34', [-27, 15], [-15, -21], [0, 1], [9, -31], [27, 15]);
    p.poly('#ffe279', [-16, 15], [-4, -8], [5, 7], [16, -2], [16, 15]);
  }
}

function well(p) {
  p.oval(0, 0, 47, 15, '#5a483b66');
  p.box(-36, -20, 72, 21, '#826d5e');
  p.oval(0, -20, 36, 13, '#dfc898');
  p.oval(0, -20, 27, 8, '#286b83');
  for (const x of [-29, 27]) p.box(x, -74, 6, 56, '#713928');
  p.box(-38, -67, 76, 6, '#693929');
  p.box(-1, -65, 3, 42, '#e2bc84');
  p.poly('#355166', [-50, -70], [0, -96], [50, -70]);
}

function rack(p, count, covered) {
  if (covered) {
    for (const x of [-75, 70]) p.box(x, -80, 7, 81, '#795441');
    p.poly('#bb744d', [-94, -68], [-60, -97], [60, -97], [94, -68]);
    p.line('#633c31', 5, [-94, -68], [94, -68]);
  }
  p.box(-68, -12, 136, 9, '#603e34');
  for (let i = 0; i < Math.min(6, count); i++) {
    const x = -54 + i * 22;
    p.oval(x, -24, 10, 13, '#e4b677');
    p.oval(x, -35, 7, 3, '#85543b');
  }
}

export function landscape(canvas, plan, state, hot) {
  const month = Math.min(11, state.month);
  const weather = plan.weather[month], snow = weather === 'snow';
  const season = snow ? 3 : Math.floor(month / 3);
  const built = id => state.built.includes(id);
  canvas.width = 1000;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  const p = painter(ctx);
  const sky = ctx.createLinearGradient(0, 0, 0, 290);
  sky.addColorStop(0, weather === 'rain' ? '#43576b' : '#51849b');
  sky.addColorStop(1, snow ? '#dbe7ef' : '#ffe3b5');
  p.box(0, 0, 1000, 540, sky);
  if (weather === 'sun') p.oval(757, 104, 57, 57, '#ffeca3');
  for (let i = 0; i < 3; i++) {
    const outline = [[0, 325]];
    for (let x = 0; x <= 1000; x += 4) {
      const y = 123 + i * 57 + 45 * Math.cos(x / 77 + i + plan.index) + 18 * Math.sin(x / 35 - i);
      outline.push([x, y]);
    }
    outline.push([1000, 325]);
    p.poly(['#8b9fa2', '#557886', '#365766'][i], ...outline);
  }
  p.box(0, 281, 1000, 259, snow ? '#e6edf2' : terrain[season]);
  p.poly('#388198', [0, 303], [1000, 281], [1000, 314], [0, 332]);
  for (let i = 0; i < 35; i++) p.box((i * 37) % 1000, 305 + i % 6 * 3 - i * .45, 16, 2, '#ceece6');
  p.poly('#dfb77c', [40, 540], [440, 356], [578, 342], [1000, 418], [1000, 455], [510, 397], [270, 540]);
  for (let i = 0; i < 13; i++) tree(p, season, i * 83, 295 - i % 2 * 7, .48 + i % 3 * .09);
  p.slope(193, 349, 1.24, () => house(p, roofs[plan.index], snow, true));
  if (built('hall')) p.slope(525, 326, 1, () => house(p, roofs[plan.index], snow, false));
  else for (let i = 0; i < 4; i++) tree(p, season, 421 + i * 56, 345 - i % 2 * 20, .77);
  p.slope(800, 369, 1.28, () => furnace(p, hot, built('flue')));
  if (built('well')) p.slope(343, 427, .96, () => well(p));
  p.slope(584, 458, 1.17, () => rack(p, total(state.dry) + total(state.wet), built('roof')));
  for (let i = 0; i < 4; i++) {
    if (!state.receipts.some(r => r.season === i)) continue;
    const x = 453 + i * 55;
    p.line('#51392c', 5, [x, 394], [x, 312]);
    p.poly(['#f7c54e', '#32b79e', '#d34e42', '#e7e4cc'][i], [x, 312], [x + 41, 327], [x, 342]);
  }
  tree(p, season, 36, 492, 1.67);
  tree(p, season, 947, 536, 1.82);
  for (let i = 0; i < 145; i++) {
    const x = i * 137 % 1000, y = i * 91 % 540;
    if (snow) p.oval(x, y, 3, 3, '#ffffffbf');
    if (weather === 'rain') p.line('#dbedfc82', 2, [x, y], [x - 8, y + 24]);
    if (weather === 'wind' && i < 17) p.line('#fff3d499', 3, [x, y], [x + 56, y - 7], [x + 97, y - 7]);
  }
}
