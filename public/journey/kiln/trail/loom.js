import { pigments } from '../ornament.js';

// Lay out the vessel from the rim at the top to the foot at the bottom.
// Match the mark shapes on the pottery wheel without relying on color.
export function loom(canvas, frame, t) {
  canvas.width = 704;
  canvas.height = 310;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  const { thread, model } = frame;
  const glaze = pigments[model.paint];
  const ink = 'rgb(' + glaze.ink.join(',') + ')';
  const ground = 'rgb(' + glaze.base.join(',') + ')';
  const x = c => 36 + c * 40, y = r => 120 - r * 43;
  ctx.fillStyle = '#132330';
  ctx.fillRect(0, 0, 352, 155);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cells = [];
  const marks = [t('빈칸', 'Gap'), t('위', 'Up'), t('직진', 'Across'), t('아래', 'Down')];
  for (let r = 2; r >= 0; r--) {
    const row = [];
    for (let c = 0; c < 8; c++) {
      const mark = Number(model.bands[r][c]);
      const cx = x(c), cy = y(r);
      const active = thread.path[c]?.row === r;
      const end = c === thread.col && r === thread.row;
      ctx.fillStyle = active ? '#ffebbc' : end ? '#ff9c88' : ground;
      ctx.fillRect(cx - 19, cy - 20, 38, 40);
      ctx.fillStyle = active || end ? '#362a26' : ink;
      ctx.font = 'bold 16px system-ui';
      ctx.fillText(['×', '↑', '→', '↓'][mark], cx, cy - 5);
      ctx.font = '10px system-ui';
      ctx.fillText(['', '✿', '◆', '≈'][mark], cx, cy + 10);
      row.push(marks[mark]);
    }
    cells.push(row.join(' '));
  }
  ctx.beginPath();
  ctx.moveTo(3, y(1));
  ctx.lineTo(16, y(1));
  for (const step of thread.path) {
    ctx.lineTo(x(step.col) + 17, y(step.row) + 15);
    ctx.lineTo(x(step.col) + 20, y(step.next) + 15);
  }
  for (const [color, width] of [['#573925', 4], ['#ffbc52', 2]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.fillStyle = thread.stop === 'joined' ? '#9fffd4' : '#ffbc52';
  ctx.font = 'bold 16px system-ui';
  ctx.fillText('▶', 8, y(1));
  ctx.fillText('◀', 344, y(1));
  canvas.setAttribute('aria-label', t('위에서 아래 순서 ', 'Top to bottom ') + cells.join(' / '));
}
