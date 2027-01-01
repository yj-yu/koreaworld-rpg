import { composeDims } from '../../share/share.js';
import { towns, encounters, day } from './south-road.js';

export function stops(s) {
  return [{ to: 'seoul', time: 390 }, ...s.log.filter(a => a.to !== a.from)];
}

export function clock(n, tr) {
  const two = v => String(v).padStart(2, '0');
  const d = Math.floor(n / day) + 1;
  return tr(d + '일차', 'Day ' + d) + ' ' + two(Math.floor(n % day / 60)) + ':' + two(n % 60);
}

export function tripCard(s, canvas, tr) {
  const route = stops(s);
  const { W, H } = composeDims(1000, 445 + 104 * route.length);
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  const label = (t, x, y, size, fill, width = 880) => {
    g.fillStyle = fill;
    g.font = '600 ' + size + 'px system-ui,sans-serif';
    g.fillText(t, x, y, width);
  };
  const ink = '#143849', paper = '#fff6df', mint = '#acedd6';
  g.fillStyle = ink;
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#f7b369';
  g.beginPath();
  g.arc(805, 165, 88, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 3; i++) {
    g.fillStyle = ['#517f82', '#2a646b', '#154a58'][i];
    g.beginPath();
    g.moveTo(0, 270);
    for (let x = 0; x <= W; x += 5) {
      g.lineTo(x, 179 + 30 * i + 16 * Math.sin(x / 60 + i) + 24 * Math.cos(x / 114 - i));
    }
    g.lineTo(W, 280);
    g.lineTo(0, 280);
    g.fill();
  }
  label(tr('서울에서 땅끝까지', 'Seoul to Ttangkkeut'), 55, 90, 52, paper, 640);
  label(tr('만 원을 들고 떠난 길', 'The ₩10,000 journey'), 56, 142, 30, mint);
  g.fillStyle = paper;
  g.fillRect(0, 273, W, H - 385);
  g.fillStyle = '#39857f';
  g.fillRect(65, 332, 5, (route.length - 1) * 104);
  route.forEach(({ to, time }, i) => {
    const y = 332 + i * 104;
    g.fillStyle = s.met.includes(to) ? '#c25132' : ink;
    g.beginPath();
    g.arc(67, y, 11, 0, Math.PI * 2);
    g.fill();
    label(tr(...towns[to]), 100, y + 8, 30, ink, 230);
    label(clock(time, tr), 350, y + 8, 24, '#285959', 270);
    if (!s.met.includes(to)) return;
    const [ko, en, , , line, phrase] = encounters[to];
    label(tr(ko, en), 645, y + 8, 29, '#a43b20', 300);
    label(tr(line, phrase), 100, y + 46, 22, '#516163', 840);
  });
  label(tr('남은 돈 ', 'Left ') + '₩' + s.money.toLocaleString('en-US') +
    tr('     만난 사람 ', '     Friends ') + s.met.length, 55, H - 47, 30, paper);
  canvas.setAttribute('aria-label', route.map(a => tr(...towns[a.to])).join(' → '));
  canvas.style.cssText = 'display:block;width:100%;height:auto;max-width:500px;margin:12px auto';
}
