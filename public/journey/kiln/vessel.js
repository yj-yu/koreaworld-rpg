import { radiusAt } from './wheel.js';
import { imprint, pigments } from './ornament.js';

const tau = 2 * Math.PI;
const clamp = n => Math.max(0, Math.min(255, n));
function oval(ctx, x, y, a, b, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, a, b, 0, 0, tau);
  ctx.fill();
}

function workshop(ctx, intensity) {
  const wall = ctx.createLinearGradient(0, 0, 0, 230);
  wall.addColorStop(0, '#192939');
  wall.addColorStop(.69, '#405358');
  wall.addColorStop(1, '#784937');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 320, 230);
  ctx.save();
  ctx.beginPath();
  ctx.arc(223, 69, 95, 0, tau);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, '#37576d');
  sky.addColorStop(1, '#ffcb96');
  ctx.fillStyle = sky;
  ctx.fillRect(80, 0, 240, 170);
  oval(ctx, 263, 49, 22, 22, '#ffdea2');
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ['#8d776b', '#56656a', '#334e52'][i];
    ctx.beginPath();
    ctx.moveTo(100, 180);
    for (let x = 100; x <= 326; x += 2) {
      ctx.lineTo(x, 83 + i * 18 + 13 * Math.sin(x / 23 + i) + 6 * Math.cos(x / 11 + i));
    }
    ctx.lineTo(326, 180);
    ctx.fill();
  }
  ctx.fillStyle = '#24363b';
  for (let x = 137; x < 320; x += 45) ctx.fillRect(x, 0, 3, 172);
  for (let y = 15; y < 170; y += 70) ctx.fillRect(100, y, 220, 3);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(223, 69, 95, 0, tau);
  ctx.strokeStyle = '#132c35';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#684737';
  ctx.fillRect(0, 170, 320, 60);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#744f39' : '#513b30';
    ctx.fillRect(0, 173 + i * 7, 320, 1.6);
  }
  const flame = ctx.createRadialGradient(8, 138, 1, 8, 138, 169);
  flame.addColorStop(0, '#ffb160');
  flame.addColorStop(1, '#ff740000');
  ctx.globalAlpha = .17 + intensity * .65;
  ctx.fillStyle = flame;
  ctx.fillRect(0, 0, 192, 230);
  ctx.globalAlpha = 1;
  oval(ctx, 154, 211, 119, 14, '#372b29');
  oval(ctx, 159, 206, 114, 15, '#956447');
  oval(ctx, 159, 201, 114, 15, '#c79666');
  for (let i = 0; i < 5; i++) {
    oval(ctx, 159, 201, 108 - i * 10, 14 - i, i % 2 ? '#ca9968' : '#b98255');
  }
  oval(ctx, 166, 199, 81, 10, '#56382c99');
}

// Continuous decorations in angular coordinates, also used on the flat
// tracing chart. Render a four-petal flower, a lozenge or a curled wave.
export function pigment(mark, u, v) {
  if (Math.abs(v) >= .9) return 1;
  if (Math.abs(v) >= .78) return 2;
  const x = Math.abs(u), y = Math.abs(v);
  if (mark === '1') {
    if (x * x + y * y < .025) return 2;
    return (x - .26) ** 2 + (y - .26) ** 2 < .084 ? 1 : 0;
  }
  if (mark === '2') {
    const d = x + y;
    return d < .26 ? 2 : d < .69 ? 1 : 0;
  }
  if (mark === '3') {
    const d = v - Math.sin(Math.PI * u) * .28;
    return Math.abs(d) < .13 ? 1 : Math.abs(d - .32) < .08 ? 2 : 0;
  }
  return 0;
}

// Revolve the profile about its vertical axis and project it from above.
// Draw back to front from foot to rim. Overlapping strips hide the lower
// half of a shoulder. Normals come from the local radius derivative.
export function vessel(canvas, order, shape, positions, paint, angle, heat = 0, isolated = false) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const scale = 2;
  canvas.width = 320 * scale;
  canvas.height = 230 * scale;
  ctx.scale(scale, scale);
  if (!isolated) workshop(ctx, heat / 14);
  const glazed = paint !== null;
  const color = glazed ? pigments[paint] : { base: [196, 128, 91], ink: [107, 59, 40] };
  const gold = [248, 207, 125];
  const bands = imprint(order, positions);
  const height = order.form.height;
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = frame.data;
  const radius = t => radiusAt(shape, t) * 8.7;
  const sin = Math.sin(angle);
  const previous = new Int32Array(canvas.width).fill(-1);
  let previousWidth = -1;
  for (let v = 0; v <= height * scale; v++) {
    const t = v / (height * scale);
    const size = radius(t);
    const slope = (radius(t + .003) - radius(t - .003)) / (.006 * height);
    const inv = 1 / Math.hypot(1, slope);
    const band = Math.round((t - .28) / .22);
    const local = (t - .28 - .22 * band) / .09;
    const decorate = glazed && band >= 0 && band < 3 && Math.abs(local) <= 1;
    for (let dx = -Math.floor(size * scale); dx <= size * scale; dx++) {
      const x = 160 * scale + dx;
      const u = dx / (scale * size);
      const z = Math.sqrt(Math.max(0, 1 - u * u));
      const y = Math.round((198 - height * t + z * size * .17) * scale);
      // A column can disappear at the neck and reappear at the rim.
      // Never interpolate over the open air between the two surfaces.
      const last = Math.abs(dx) <= previousWidth ? previous[x] : -1;
      previous[x] = y;
      const diffuse = Math.max(0, (-.64 * u + .68 * z - .42 * slope) * inv);
      const gloss = Math.max(0, (-.34 * u + .9 * z - .27 * slope) * inv);
      const shine = (glazed ? 83 : 21) * gloss ** 43 + 23 * (1 - z) ** 3;
      const light = .48 + diffuse * .68 + Math.sin(v * 1.25) * .012;
      let pigmentColor = color.base;
      if (decorate) {
        const phase = (Math.asin(u) / tau + angle / tau + 2) * 8;
        const index = Math.floor(phase);
        const mark = bands[band][index % 8];
        const ink = pigment(mark, 2 * (phase - index) - 1, local);
        if (ink) pigmentColor = ink === 1 ? color.ink : gold;
      }
      const noise = ((x * 173 + v * 71 + x * v * 5) % 29 - 14) * (glazed ? .18 : .48);
      const lower = last < 0 ? y : Math.min(y, last);
      const upper = last < 0 ? y : Math.max(y, last);
      for (let row = lower; row <= upper; row++) {
        const p = (row * canvas.width + x) * 4;
        pixels[p] = clamp(pigmentColor[0] * light + shine + noise + heat * (1 - u) * 1.8);
        pixels[p + 1] = clamp(pigmentColor[1] * light + shine + noise);
        pixels[p + 2] = clamp(pigmentColor[2] * light + shine + noise + sin * 2);
        if (isolated) pixels[p + 3] = 255;
      }
    }
    previousWidth = size * scale;
  }
  ctx.putImageData(frame, 0, 0);
  const rim = radius(1);
  const top = 198 - height;
  const [r, g, b] = color.base;
  const tint = k => 'rgb(' + [r, g, b].map(n => Math.round(n * k)).join(',') + ')';
  oval(ctx, 160, top, rim, rim * .17, tint(1.16));
  const inner = ctx.createLinearGradient(160, top - rim * .14, 160, top + rim * .14);
  inner.addColorStop(0, tint(.68));
  inner.addColorStop(1, tint(.24));
  oval(ctx, 160, top, rim - 3, (rim - 3) * .17, inner);
}
