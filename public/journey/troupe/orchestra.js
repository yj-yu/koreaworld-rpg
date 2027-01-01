import { workers, tradeName } from './roster.js';
import { prepare } from './screen.js';
import { techniques } from './baton.js';

const curtains = ['wharf', 'river', 'forest', 'winter', 'loom', 'moon'];

function figure(ctx, x, y, color, role, active) {
  ctx.save();
  ctx.translate(x, y);
  const scale = active ? 1.14 : .86;
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#24172e';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-14, 10);
  ctx.lineTo(-18, 48);
  ctx.moveTo(14, 10);
  ctx.lineTo(18, 48);
  ctx.stroke();
  ctx.fillStyle = '#271730';
  ctx.beginPath();
  ctx.arc(0, -66, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fill(new Path2D('M-7 -48 L-24 -39 L-32 18 Q0 31 32 18 L24 -39 L8 -48 Z'));
  ctx.stroke(new Path2D('M-15 -35 L-43 -11 L-60 -20'));
  const arm = active ? 'M14 -36 L44 -45 L55 -73' : 'M14 -36 L41 -10 L49 7';
  ctx.stroke(new Path2D(arm));
  ctx.fillStyle = color;
  ctx.fill(new Path2D('M-24 -41 Q4 -26 25 -42 L20 -34 Q-2 -23 -25 -34 Z M-28 6 H28 L30 15 H-30 Z'));
  ctx.beginPath();
  ctx.arc(10, -70, 3.5, 0, Math.PI * 2);
  ctx.fill();
  if (active) {
    ctx.translate(55, -73);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    if (role === 0) {
      ctx.stroke(new Path2D('M0 0 V-52 M-14 -16 H14'));
      ctx.fill(new Path2D('M0 -52 L-18 -78 L-7 -73 Q0 -90 7 -73 L18 -78 Z'));
    } else if (role === 1) {
      ctx.stroke(new Path2D('M0 0 L-22 -32 H22 Z'));
      ctx.beginPath();
      ctx.arc(0, -42, 15, 0, Math.PI * 2);
      ctx.fill();
    } else if (role === 2) {
      ctx.fill(new Path2D('M-6 0 V-34 Q-15 -50 0 -51 Q15 -50 6 -34 V0 Z'));
      ctx.stroke(new Path2D('M17 -51 Q27 -46 22 -35 M26 -60 Q43 -49 33 -29'));
    } else {
      ctx.stroke(new Path2D('M0 0 L-7 -47'));
      ctx.fill(new Path2D('M-25 -35 V-51 H8 V-35 Z'));
    }
  }
  ctx.restore();
}

export function orchestra(canvas, t, show, session, move) {
  const ctx = canvas.getContext('2d');
  const number = session.history.length;
  const note = show.notes[number];
  const cast = show.castList;
  ctx.drawImage(prepare(canvas, curtains[Math.floor(number / 2) % curtains.length]), 0, 0, 800, 450);
  ctx.fillStyle = '#170e2b86';
  ctx.fillRect(22, 24, 756, 384);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#fff5ce';
  ctx.fillText(note ? t(...note.text) : t('마지막 인사', 'Final bow'), 400, 63, 710);
  for (const [i, person] of cast.entries()) {
    const x = 60 + 680 * (i + .5) / cast.length;
    const star = !note || move.lead === i;
    const help = note && move.helper === i;
    const worker = workers.get(person.id);
    if (star || help) {
      const lamp = ctx.createLinearGradient(x, 85, x, 354);
      lamp.addColorStop(0, '#fff8c86b');
      lamp.addColorStop(1, help ? '#84d8ff9e' : '#ffc879ad');
      ctx.fillStyle = lamp;
      ctx.beginPath();
      ctx.moveTo(x - 13, 90);
      ctx.lineTo(x + 13, 90);
      ctx.lineTo(x + 76, 334);
      ctx.lineTo(x - 76, 334);
      ctx.fill();
    }
    figure(ctx, x, 272, worker.color, note?.trade ?? person.assigned, star);
    ctx.fillStyle = '#211733';
    ctx.fillRect(x - 76, 337, 152, 59);
    ctx.fillStyle = worker.color;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(t(...worker.name), x, 357, 145);
    for (let j = 0; j < person.stamina; j++) {
      ctx.fillStyle = session.energy[i] > j ? worker.color : '#554c66';
      ctx.fillRect(x - 13 * person.stamina + j * 26 + 2, 377, 22, 9);
    }
  }
  ctx.restore();
  canvas.setAttribute('aria-label', note ?
    t(...note.text) + ' / ' + tradeName(t, note.trade) + ' / ' + t(...techniques[move.style].title) :
    t('마지막 인사', 'Final bow'));
}
