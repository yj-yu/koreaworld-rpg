import { width, height, options } from './grid.js';

const tile = 88, left = 208, top = 176;
const accents = ['#8ce6c6', '#98c4ff', '#dfa16e', '#fff8cc', '#ffa8b9'];

function line(ctx, points, color, thickness, fill = false) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  if (fill) {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.lineWidth = thickness;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}

function pane(ctx, x, y, mark, lead, tint, selected) {
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(32, 20, 4, 39, 44, 67);
  const lit = mark === '1';
  glow.addColorStop(0, lit ? '#fffde1' : '#31536c');
  glow.addColorStop(1, lit ? tint : '#0e2435');
  ctx.fillStyle = glow;
  ctx.fillRect(3, 3, 82, 82);
  if (lit) {
    line(ctx, [[3, 3], [55, 3], [3, 63]], '#ffffff60', 0, true);
    line(ctx, [[24, 85], [85, 22], [85, 85]], '#a5503025', 0, true);
    line(ctx, [[44, 19], [68, 44], [44, 69], [20, 44], [44, 19]], '#64421696', 3);
    ctx.fillStyle = '#935325';
    ctx.beginPath();
    ctx.arc(44, 44, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (mark === '0') {
    line(ctx, [[26, 26], [62, 62]], '#a9cad8', 6);
    line(ctx, [[26, 62], [62, 26]], '#a9cad8', 6);
  }
  if (lead) {
    line(ctx, [[3, 3], [33, 3], [3, 33]], '#b96929', 0, true);
    line(ctx, [[3, 3], [25, 3], [3, 25]], '#ffeb99', 0, true);
  }
  if (selected) {
    ctx.strokeStyle = '#102431';
    ctx.lineWidth = 12;
    ctx.strokeRect(7, 7, 74, 74);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#ffb648';
    ctx.strokeRect(7, 7, 74, 74);
  }
  ctx.restore();
}

export function draw(canvas, game, marks, focus, paint) {
  canvas.width = left + width * tile + 16;
  canvas.height = top + height * tile + 16;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0a1b28';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 36px system-ui';
  for (const clue of game.clues) {
    const row = clue.n < height;
    const complete = clue.ids.every(i => marks[i] !== '?');
    const invalid = !options(clue, marks).length;
    const active = clue.ids.includes(focus);
    ctx.fillStyle = invalid ? '#ff9787' : complete ? '#8cdac0' : active ? '#ffcf71' : '#e2eef5';
    if (row) {
      ctx.textAlign = 'right';
      ctx.fillText(clue.label, left - 13, top + tile * (clue.n + .5), left - 20);
    } else {
      ctx.textAlign = 'center';
      const values = clue.label.split(' ');
      values.forEach((value, i) => ctx.fillText(value, left + tile * (clue.n - height + .5),
        top - 27 - 47 * (values.length - i - 1)));
    }
  }
  for (const [i, mark] of [...marks].entries()) {
    pane(ctx, left + (i % width) * tile, top + Math.floor(i / width) * tile,
      mark, game.initial[i] !== '?', accents[paint], focus === i);
  }
}

export function reveal(canvas, focus) {
  const frame = canvas.parentElement;
  const scale = canvas.getBoundingClientRect().width / canvas.width;
  const x = (left + (focus % width) * tile) * scale;
  const extent = tile * scale + 5;
  if (x < frame.scrollLeft) frame.scrollLeft = Math.max(0, x - 5);
  else if (x + extent > frame.scrollLeft + frame.clientWidth) frame.scrollLeft = x + extent - frame.clientWidth;
}

export function hit(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) * canvas.width / rect.width - left) / tile);
  const y = Math.floor(((event.clientY - rect.top) * canvas.height / rect.height - top) / tile);
  return x >= 0 && x < width && y >= 0 && y < height ? y * width + x : null;
}

// Draw the completed glass twice, with its reflection fading into water.
// Only fixed primitives and the 48 cells enter the exported image.
export function postcard(canvas, marks, paint, dusk) {
  canvas.width = 1200;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 960);
  sky.addColorStop(0, dusk ? '#09182d' : '#3b7791');
  sky.addColorStop(.74, dusk ? '#804d64' : '#fcd9a3');
  sky.addColorStop(1, dusk ? '#22192d' : '#4d897f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1200, 960);
  ctx.fillStyle = '#ffeab8';
  ctx.beginPath();
  ctx.arc(1060, 202, 68, 0, Math.PI * 2);
  ctx.fill();
  for (let ridge = 0; ridge < 3; ridge++) {
    const points = [[0, 746]];
    for (let x = 0; x <= 1200; x += 6) {
      points.push([x, 420 + ridge * 96 + Math.sin(x / 67 + ridge) * 36 + Math.cos(x / 135 - ridge) * 87]);
    }
    points.push([1200, 746]);
    line(ctx, points, ['#475464', '#2b394f', '#192838'][ridge], 0, true);
  }
  ctx.fillStyle = '#151c28';
  ctx.fillRect(196, 90, 808, 656);
  ctx.strokeStyle = '#d6a069';
  ctx.lineWidth = 5;
  ctx.strokeRect(215, 111, 770, 612);
  for (const [i, mark] of [...marks].entries()) {
    pane(ctx, 248 + (i % width) * tile, 150 + Math.floor(i / width) * tile,
      mark, false, accents[paint], false);
  }
  for (let y = 746; y < 960; y += 2) {
    ctx.globalAlpha = .64 - (y - 746) / 395;
    const drift = Math.sin(y * 4.7) * (y - 746) / 22;
    ctx.drawImage(canvas, 16, 742 - (y - 746) * 3, 1168, 4, drift - 16, y, 1232, 2);
  }
}
