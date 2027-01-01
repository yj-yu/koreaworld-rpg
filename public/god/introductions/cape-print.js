import { places, exposure } from './cape-walk.js';

// The viewfinder and the souvenir use the same deterministic ink layers.
// All coordinates are on a 720 x 400 print, independent of the display.
export function landscape(ctx, s, shot, x = 0, y = 0, w = 720) {
  const { time, place } = shot || s;
  const g = ctx;
  g.save();
  g.translate(x, y);
  g.scale(w / 720, w / 720);
  g.beginPath();
  g.rect(0, 0, 720, 400);
  g.clip();
  let seed = place.charCodeAt(0) * 117 + time;
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function poly(fill, ...points) {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.closePath();
    g.fill();
  }
  function oval(fill, a, b, r, v = r, angle = 0) {
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(a, b, r, v, angle, 0, 2 * Math.PI);
    g.fill();
  }
  function line(color, size, ...points) {
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.lineWidth = size;
    g.strokeStyle = color;
    g.stroke();
  }
  const { early, late, ebb } = exposure(s, time);
  const ink = '#173844', white = '#fff5d6', rust = '#cc5536', sun = '#f9be62', green = '#34615a';
  const sky = g.createLinearGradient(0, 0, 0, 230);
  sky.addColorStop(0, late ? '#586286' : early ? '#628699' : '#458db0');
  sky.addColorStop(1, late ? '#ff9e64' : early ? '#ffd8a2' : '#cae7df');
  g.fillStyle = sky;
  g.fillRect(0, 0, 720, 400);
  const light = 74 + (time % 1440 - 360) * .79;
  const high = 164 - 123 * Math.sin((time % 1440 - 340) / 780 * Math.PI);
  oval(white, light, high, 37);
  for (let i = 0; i < 12; i++) oval('#fff4da45', rand() * 720, 30 + rand() * 125, 12 + rand() * 96, 2 + rand() * 6);
  const shore = 'BEHKMO'.includes(place);
  const horizon = shore ? 205 : 236;
  const depth = place === 'J' ? 6 : 3;
  for (let band = 0; band < depth; band++) {
    const ridge = [-15, 412];
    const phase = rand() * 6;
    for (let i = -15; i <= 750; i += 9) {
      const slope = 28 * Math.sin(i / 84 + phase) + 9 * Math.sin(i / 23 + phase);
      ridge.push(i, horizon - 92 + band * 33 + slope + rand() * 5);
    }
    const color = ['#8ea3a4', '#678996', '#486f77', '#346169', '#254f56', ink][band];
    poly(color, ...ridge, 750, 412);
    if (band < 2) g.fillStyle = '#fdd3b524';
    else g.fillStyle = '#d6e0d608';
    g.fillRect(0, 125, 720, 290);
  }
  if (shore) {
    const sea = g.createLinearGradient(0, horizon, 0, 400);
    sea.addColorStop(0, late ? '#db9572' : '#679da5');
    sea.addColorStop(1, '#155766');
    g.fillStyle = sea;
    g.fillRect(0, horizon, 720, 200);
    for (let i = 0; i < 210; i++) {
      const a = rand() * 720, b = horizon + rand() * 200;
      const shine = Math.abs(a - light) < 32 + (b - horizon) * .35;
      oval(shine ? '#fff0c48a' : '#c0ece834', a, b, rand() * (b - 160) / 7 + 4, rand() * 1.6);
    }
    if (ebb && 'BEH'.includes(place)) {
      poly('#d0ad79', -10, 313, 290, 269, 525, 284, 240, 319, 758, 351, 750, 410, -10, 410);
      line('#fae6b2', 3, 0, 313, 291, 269, 523, 284, 239, 319, 720, 349);
    }
  }
  function house(a, b, size, roof) {
    poly(white, a, b, a, b - size * .5, a + size, b - size * .5, a + size, b);
    poly(roof, a - 10, b - size * .46, a + size * .16, b - size * .75,
      a + size * .84, b - size * .75, a + size + 10, b - size * .46);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i === 1 ? ink : '#597378';
      g.fillRect(a + size * (.09 + i * .29), b - size * .34, size * .18, size * (i === 1 ? .34 : .21));
    }
  }
  function pine(a, b, size) {
    line(ink, size / 21, a, b, a + size / 15, b - size * .7, a, b - size);
    for (let i = 0; i < 5; i++) {
      const t = size * (.21 - i * .024);
      const row = b - size * (.42 + .135 * i);
      poly(i % 2 ? green : ink, a - t, row, a + i, row - size * .3, a + t * 1.3, row - 5);
    }
  }
  if (place === 'A' || place === 'I') {
    for (let i = 0; i < 6; i++) house(138 * i - 45, 278 - i % 2 * 24, 134, i % 3 ? rust : ink);
    poly('#c29a66', 0, 270, 720, 264, 720, 410, 0, 410);
    line(ink, 4, 28, 394, 42, 124, 327, 171, 670, 130, 685, 395);
    for (let i = 0; i < 10; i++) {
      const a = 53 + 61 * i, b = 130 + Math.min(i, 9 - i) * 9;
      const color = [sun, ink, white, rust][i % 4];
      poly(color, a, b, a + 55, b + 2, a + 49, b + 65, a - 2, b + 56);
      if (place === 'A') {
        g.fillStyle = '#785a42';
        g.fillRect(a, 315, 59, 41);
        for (let j = 0; j < 7; j++) oval(j % 2 ? sun : rust, a + rand() * 50, 315 - rand() * 12, 8);
      }
    }
  } else if (place === 'B') {
    for (let i = 0; i < 90; i++) {
      const a = rand() ** 2 * 310, b = 117 + rand() * 230;
      line(green, 3, a, 409, a + 24, b);
      oval('#e4c28f', a + 26, b - 10, 4, 19, .32);
    }
    line(ink, 4, 457, 350, 480, 275, 483, 353);
    oval(white, 467, 263, 53, 21, -.13);
    line(white, 13, 502, 261, 527, 233, 509, 199, 527, 178);
    oval(white, 530, 179, 18, 11);
    oval(ink, 537, 177, 3);
    poly(sun, 545, 175, 603, 181, 544, 185);
  } else if (place === 'C') {
    for (let i = 0; i < 22; i++) {
      poly([green, '#cf973e', '#94a95d'][i % 3], i * 38 - 50, 230,
        i * 38 - 9, 230, 112 * i - 725, 414, 112 * i - 845, 414);
    }
    house(425, 241, 105, rust);
    pine(563, 255, 129);
  } else if (place === 'D' || place === 'N') {
    poly(green, 0, 248, 720, 228, 720, 410, 0, 410);
    line('#d5bb83', 34, 368, 417, 511, 350, 260, 299, 390, 251);
    for (let i = 0; i < 22; i++) pine(i % 2 ? rand() * 200 : 570 + rand() * 160,
      260 + rand() * 165, (place === 'D' ? 200 : 45) + rand() * 110);
    if (place === 'D') for (let i = 0; i < 9; i++) oval('#f6f6e934', rand() * 720, 170 + rand() * 124, 235, 12);
  } else if (place === 'E' || place === 'O') {
    const a = place === 'E' ? 270 : 452;
    poly(ink, a - 122, 263, a + 120, 263, a + 86, 292, a - 69, 292);
    line(rust, 7, a - 120, 262, a + 118, 262);
    line(ink, 5, a, 265, a, 85);
    if (place === 'O') {
      poly(white, a - 6, 93, a - 8, 250, a - 108, 250);
      poly(sun, a + 7, 120, a + 9, 249, a + 90, 247);
    } else house(a - 83, 259, 72, rust);
    for (let i = 0; i < 15; i++) oval('#142b3355', a + rand() * 18, 300 + i * 4, 73 - i * 4, 2);
  } else if (place === 'F') {
    for (let i = 0; i < 5; i++) for (let j = 0; j < 10; j++) {
      oval((i + j) % 3 ? '#726b5c' : '#948572', j * 90 - (i % 2) * 42, 238 + i * 39, 47, 23);
    }
    for (const [a, size] of [[130, 76], [337, 102], [540, 68]]) {
      oval('#5b3026', a, 365 - size, size * .78, size);
      oval('#9a5940', a, 365 - size * 1.9, size * .55, 13);
      oval(ink, a, 359 - size * 1.9, size * .5, 8);
      oval('#e2b78252', a - size * .47, 347 - size, 8, 32, .3);
    }
  } else if (place === 'H') {
    for (let i = 0; i < 12; i++) oval('#593f3077', 67 + i * 23, 383 - i * 9 + i % 2 * 14, 12 - i * .6, 4, -.45);
  } else if (place === 'K') {
    for (let i = 0; i < 9; i++) {
      const a = 39 + i * 83, b = 242 + i * 14;
      oval('#172f4255', a, b + 14, 22, 6);
      oval(rust, a, b, 15 + i);
      oval(white, a - 4, b - 6, 5);
    }
  } else if (place === 'L') {
    for (let i = 0; i < 270; i++) {
      const a = rand() * 720, b = 210 + rand() * 210;
      oval(i % 2 ? green : ink, a, b, 32, 13, rand() * 3);
      if (i % 9) continue;
      for (let j = 0; j < 6; j++) oval(rust, a + 10 * Math.cos(j), b + 10 * Math.sin(j), 10);
      oval(sun, a, b, 6);
    }
  } else if (place === 'M') {
    poly(ink, 0, 320, 520, 271, 590, 311, 0, 411);
    poly(white, 437, 279, 454, 101, 503, 101, 523, 279);
    g.fillStyle = rust;
    g.fillRect(448, 146, 61, 45);
    g.fillRect(442, 87, 74, 20);
    g.fillStyle = sun;
    g.fillRect(455, 52, 48, 35);
    poly(rust, 438, 54, 481, 25, 520, 54);
  } else if (place === 'G' || place === 'J') {
    poly(ink, 0, 320, 167, 288, 282, 349, 523, 332, 720, 302, 720, 400, 0, 400);
    if (place === 'G') poly(ink, 240, 67, 328, 84, 374, 110, 429, 72, 527, 48, 406, 115,
      391, 135, 407, 168, 372, 150, 340, 166, 355, 127);
  }
  for (let i = 0; i < 4700; i++) {
    g.fillStyle = i % 2 ? '#fffde715' : '#18102e10';
    g.fillRect(rand() * 720, rand() * 400, 1 + rand() * 2, 1 + rand());
  }
  g.restore();
}

export function contactSheet(canvas, s, tr, when) {
  canvas.width = 1520;
  canvas.height = 1110;
  const g = canvas.getContext('2d');
  g.fillStyle = '#122b34';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#fff0c8';
  g.font = 'bold 46px system-ui';
  g.fillText(tr('땅끝까지 네 장', 'Four frames to the cape'), 32, 65);
  g.font = '26px system-ui';
  g.fillText(when(s.depart) + '  /  ' + s.score + ' ★', 1050, 60);
  s.shots.forEach((shot, i) => {
    const a = 28 + i % 2 * 744, b = 98 + Math.floor(i / 2) * 496;
    landscape(g, s, shot, a, b);
    g.fillStyle = '#ffedcb';
    g.fillText(tr(...places[shot.place].slice(4, 6)), a, b + 442, 405);
    g.fillText(when(shot.time) + '  ' + '★'.repeat(shot.points), a + 436, b + 442, 280);
  });
  canvas.style.cssText = 'width:100%;height:auto;display:block';
  canvas.setAttribute('aria-label', s.shots.map(p => tr(...places[p.place].slice(4, 6))).join(' / '));
}
