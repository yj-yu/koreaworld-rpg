import { pigments } from '../ornament.js';
import { radiusAt } from '../wheel.js';

const tau = Math.PI * 2;
const span = 75;

function disc(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, tau);
  ctx.fill();
}

function polygon(ctx, points, color) {
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function village(ctx, road, travel) {
  const { setting, index } = road;
  const sky = ctx.createLinearGradient(0, 0, 0, 170);
  sky.addColorStop(0, setting.sky[0]);
  sky.addColorStop(1, setting.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 320, 200);
  if (index === 2) {
    for (let i = 0; i < 58; i++) disc(ctx, i * 37 % 320, i * 61 % 90, i % 3 ? .45 : .9, '#ffeed1');
  }
  disc(ctx, 250 - travel * .021, 43, index === 2 ? 13 : 20, '#ffdfa2');
  if (index === 2) disc(ctx, 245 - travel * .021, 40, 12, '#21385b');
  for (const depth of [1, 2]) {
    const points = [];
    for (let x = -2; x <= 324; x += 3) {
      const phase = x + travel * (.07 * depth);
      points.push([x, 74 + 18 * depth + 16 * Math.cos(phase / 35 + depth) +
        7 * Math.sin(phase / 13 + depth) - 5 * Math.abs(Math.cos(phase / 5))]);
    }
    polygon(ctx, [...points, [324, 200], [-2, 200]], depth === 1 ? setting.hill : setting.bank);
  }
  if (index === 0) {
    ctx.fillStyle = '#598e92';
    ctx.fillRect(0, 125, 320, 55);
    ctx.fillStyle = '#d4e2ca';
    for (let n = 0; n < 42; n++) {
      const x = ((n * 93 - travel * .45) % 370 + 370) % 370 - 25;
      ctx.fillRect(x, 127 + n * 17 % 38, 5 + n % 24, .6);
    }
  }
  for (let i = 0; i < 22; i++) {
    const x = i * 65 - travel * .61;
    if (x < -55 || x > 370) continue;
    ctx.save();
    ctx.translate(x, 116 + (i * 17 % 12));
    if (index === 0 && i % 3 !== 2) {
      ctx.strokeStyle = '#493c31';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-9, -17, 3, -41);
      ctx.stroke();
      for (let j = -3; j <= 3; j++) {
        ctx.beginPath();
        ctx.moveTo(2, -36);
        ctx.quadraticCurveTo(j * 10, -63, j * 7, -10 - (j * j + i) % 20);
        ctx.lineWidth = 3;
        ctx.strokeStyle = j % 2 ? '#567749' : '#87a760';
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = index === 2 ? '#503943' : '#69483c';
      ctx.fillRect(-18, -23, 36, 23);
      for (const shift of [-13, 4]) {
        ctx.fillStyle = index ? '#ffc678' : '#af9874';
        ctx.fillRect(shift, -18, 9, 12);
        ctx.fillStyle = '#513947';
        ctx.fillRect(shift + 4, -18, 1, 12);
        ctx.fillRect(shift, -12, 9, 1);
      }
      polygon(ctx, [[-26,-22], [-15,-26], [-7,-36], [8,-36], [17,-26], [26,-22], [0,-20]], '#182937');
      if (index === 2) {
        ctx.fillStyle = '#e7c497';
        ctx.fillRect(19, -21, 1, 6);
        disc(ctx, 20, -13, 5, i % 2 ? '#fd8554' : '#ffd470');
      }
    }
    ctx.restore();
  }
}

export function track(road) {
  const levels = [0];
  for (const step of road.stops) levels.push(levels.at(-1) - step.grade * 12);
  return x => {
    const p = x / span;
    if (p <= 0) return levels[0];
    if (p >= road.stops.length) return levels.at(-1);
    const k = Math.floor(p);
    const t = p - k;
    const ramp = t * t * (3 - 2 * t);
    const noise = Math.sin(t * Math.PI * 4) * Math.sin(t * Math.PI) ** 2;
    return levels[k] * (1 - ramp) + levels[k + 1] * ramp + noise * road.stops[k].bump * .86;
  };
}

function wheel(ctx, x, y, travel) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(travel / 11);
  disc(ctx, 0, 0, 12, '#231b1e');
  disc(ctx, 0, 0, 9, '#ba8151');
  ctx.strokeStyle = '#633722';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.stroke();
  }
  disc(ctx, 0, 0, 3, '#ffc87f');
  ctx.restore();
}

function cargo(ctx, road, stress) {
  const { form, glaze } = road.order;
  const height = form.height * .25;
  const pigment = pigments[glaze];
  const tone = pigment.base.join(',');
  ctx.beginPath();
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 36; i++) {
      const t = side < 0 ? i / 36 : 1 - i / 36;
      ctx.lineTo(side * radiusAt(form.shape, t) * 1.65, -height * t);
    }
  }
  const shine = ctx.createLinearGradient(-15, 0, 15, 0);
  shine.addColorStop(0, '#152b38');
  shine.addColorStop(.28, 'rgb(' + tone + ')');
  shine.addColorStop(.39, '#fff0c8');
  shine.addColorStop(.58, 'rgb(' + tone + ')');
  shine.addColorStop(1, '#231d2d');
  ctx.fillStyle = shine;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgb(' + pigment.ink.join(',') + ')';
  ctx.fillRect(-20, -height * .56, 40, 5);
  for (let n = -2; n <= 2; n++) disc(ctx, n * 6, -height * .56 + 2.5, 1.5, '#ffdb8a');
  if (road.parcel) {
    // The visible quadrants are the four patches on the folded top.
    const colors = road.parcel.colors;
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        ctx.fillStyle = colors[2 * y + x];
        ctx.fillRect((x - 1) * 24, (y - 2) * height / 2, 24, height / 2);
      }
    }
    ctx.fillStyle = 'rgb(' + pigment.ink.join(',') + ')';
    ctx.fillRect(-1, -height, 2, height);
    ctx.fillRect(-24, -height / 2 - 1, 48, 2);
    disc(ctx, 0, -height / 2, 3, '#ffdb8a');
  }
  if (stress > road.setting.limit) {
    ctx.strokeStyle = '#271320';
    ctx.beginPath();
    ctx.moveTo(2, -height);
    ctx.lineTo(-3, -height * .7);
    ctx.lineTo(4, -height * .5);
    ctx.lineTo(0, 0);
    ctx.stroke();
  }
  ctx.restore();
}

export function landscape(canvas, road, position, stress, cushion) {
  const ctx = canvas.getContext('2d');
  canvas.width = 640;
  canvas.height = 400;
  ctx.scale(2, 2);
  const travel = position * span;
  const terrain = track(road);
  const height = x => terrain(travel + x - 102) - terrain(travel) + 151;
  village(ctx, road, travel);
  const line = Array.from({ length: 161 }, (_, i) => [i * 2, height(i * 2)]);
  polygon(ctx, [...line, [320, 200], [0, 200]], '#614439');
  polygon(ctx, [...line, ...line.map(([x, y]) => [x, y + 11]).reverse()], '#c29d6e');
  for (let i = 0; i <= road.stops.length; i++) {
    const x = 102 + i * span - travel;
    if (x < -70 || x > 334) continue;
    const y = height(x);
    ctx.fillStyle = '#493429';
    ctx.fillRect(x - 1, y - 34, 3, 34);
    ctx.fillStyle = i === road.stops.length ? '#ffca79' : '#f0deb1';
    ctx.fillRect(x - 9, y - 35, 18, 14);
    ctx.font = 'bold 10px system-ui';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#241f26';
    ctx.fillText(i, x, y - 24);
    if (!road.stops[i]) continue;
    for (let j = 0; j < road.stops[i].bump * 5; j++) {
      const dx = x + 8 + (j * 13) % 60;
      disc(ctx, dx, height(dx) + 3, 1.8, '#765c47');
    }
  }
  const rear = height(80) - 12, front = height(124) - 12;
  ctx.save();
  ctx.translate(102, (rear + front) / 2);
  ctx.rotate(Math.atan2(front - rear, 44));
  ctx.fillStyle = '#4d2b21';
  ctx.fillRect(-33, -9, 66, 10);
  ctx.fillStyle = '#c9834b';
  ctx.fillRect(-34, -11, 68, 6);
  ctx.translate(0, -11);
  if (cushion) {
    ctx.fillStyle = '#ebd7a7';
    ctx.fillRect(-24, -5, 48, 5);
    ctx.translate(0, -5);
  }
  cargo(ctx, road, stress);
  ctx.restore();
  wheel(ctx, 80, rear, travel);
  wheel(ctx, 124, front, travel);
}
