import { element, button } from '../../directory-controls.js';
import { projection } from './plot.js';
import { range } from './survey.js';

// Only the earned prefix is passed here. Keep map positions separate from
// the numbered seals so neighbouring museums can still be read individually.
export function printCard(canvas, preview, stops, names, code, title) {
  canvas.width = 1440;
  canvas.height = 1240;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  const ink = '#133f42', gold = '#e6bb78', paper = '#fff3d6', red = '#ab4935';
  function text(s, x, y, size, color, width, align = 'left') {
    ctx.fillStyle = color;
    ctx.font = 'bold ' + size + 'px sans-serif';
    ctx.textAlign = align;
    ctx.fillText(s, x, y, width);
  }
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 720, 620);
  ctx.fillStyle = ink;
  ctx.fillRect(12, 12, 696, 326);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, 676, 306);
  text(title, 40, 67, 30, gold, 436);
  const meters = stops.slice(1).map((stop, i) => range(stops[i], stop));
  text((meters.reduce((a, b) => a + b, 0) / 1000).toFixed(2) + ' km', 678, 67, 25, paper, 178, 'right');
  ctx.drawImage(preview, 36, 88, 304, 219);
  ctx.save();
  ctx.translate(344, 82);
  const { points, labels } = projection(stops);
  ctx.strokeStyle = '#275657';
  for (let x = 14; x <= 334; x += 32) {
    for (let y = 20; y <= 212; y += 32) ctx.strokeRect(x, y, 1, 1);
  }
  ctx.beginPath();
  points.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = paper;
  ctx.lineWidth = 1.5;
  points.forEach((p, i) => {
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(labels[i].x, labels[i].y);
    ctx.stroke();
    ctx.fillStyle = paper;
    ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
  });
  labels.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
    ctx.fillStyle = i ? red : ink;
    ctx.fill();
    ctx.stroke();
    text(String(i), p.x, p.y + 6, 17, paper, 24, 'center');
  });
  ctx.restore();
  const pitch = 196 / stops.length;
  names.forEach((name, i) => {
    const y = 350 + pitch * (i + .5);
    ctx.fillStyle = i ? red : ink;
    ctx.fillRect(35, y - 16, 32, 32);
    text(String(i), 51, y + 7, 20, paper, 24, 'center');
    text(name, 82, y + 8, 23, ink, 462);
    if (i) text(meters[i - 1] + ' m', 677, y + 7, 20, red, 118, 'right');
  });
  ctx.fillStyle = ink;
  ctx.fillRect(12, 556, 696, 52);
  text(code, 360, 590, 22, paper, 648, 'center');
}

export function postcard(parent, t, preview) {
  const panel = element('details', parent, null, 'kc-postcard');
  const title = t('답사 엽서', 'Trail postcard');
  element('summary', panel, title);
  const canvas = element('canvas', panel);
  canvas.setAttribute('role', 'img');
  const status = element('small', panel);
  status.setAttribute('role', 'status');
  const actions = element('div', panel, null, 'kc-tools');
  button(actions, t('엽서 저장', 'Save postcard') + ' (PNG)', () => {
    try {
      const link = document.createElement('a');
      link.download = 'moonware-' + (data.stops.length - 1) + '.png';
      link.href = canvas.toDataURL('image/png');
      if (!link.href.startsWith('data:image/png')) throw Error('PNG');
      link.click();
    } catch {
      status.textContent = t('저장할 수 없으면 엽서 화면을 캡처하세요.', 'If saving fails, take a screenshot of the postcard.');
    }
  });
  let data;
  function paint() {
    if (!panel.open || !data) return;
    const { stops, names, code } = data;
    printCard(canvas, preview, stops, names, code, title);
    canvas.setAttribute('aria-label', title + ' / ' + names.join(' → ') + ' / ' + code);
  }
  panel.ontoggle = paint;
  return (stops, name, code) => {
    status.textContent = t('0은 출발지입니다. 각 거리는 이전 지점부터 잰 직선거리입니다.',
      'Zero marks departure. Each leg shows direct distance from the previous stop.');
    data = { stops, names: stops.map(name), code };
    paint();
  };
}
