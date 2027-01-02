import { button, element } from '../../directory-controls.js';
import { tray } from '../tea/tray.js';
import { expose, switchAt } from '../gallery/light.js';
import { floor } from '../gallery/floor.js';

export function playback(root, t) {
  const label = element('strong', root);
  const canvas = element('canvas', root);
  canvas.width = 640;
  canvas.setAttribute('role', 'img');
  const step = element('div', root, null, 'kc-status');
  step.setAttribute('role', 'status');
  const tools = element('div', root, null, 'kc-tools');
  const prev = button(tools, t('이전 수', 'Previous'), () => show(index - 1));
  const next = button(tools, t('다음 수', 'Next'), () => show(index + 1));
  const seek = element('input', root);
  seek.type = 'range';
  seek.min = '0';
  seek.setAttribute('aria-label', t('기록 탐색', 'Browse moves'));
  seek.oninput = () => show(Number(seek.value));
  button(root, t('기록 닫기', 'Close replay'), () => {
    root.hidden = true;
    trigger?.focus();
  });
  let index, frames, book, task, trigger;

  function show(i) {
    if (i < 0 || i >= frames.length) return;
    index = i;
    seek.value = String(index);
    prev.disabled = index === 0;
    next.disabled = index === frames.length - 1;
    let note = t('시작', 'Start');
    const now = frames[i];
    if (task.group === 'tea') {
      const before = frames[i - 1];
      const from = i ? now.findIndex((value, id) => value < before[id]) : -1;
      const to = i ? now.findIndex((value, id) => value > before[id]) : -1;
      if (i) note = 'ABCD'[from] + ' → ' + 'ABCD'[to] + ' (' + (before[from] - now[from]) + ')';
      tray(canvas, book, task.slot.game, now, to);
      canvas.setAttribute('aria-label', note + ' / ' + now.join(', '));
    } else {
      const { room, record } = task.slot;
      const result = expose(room, now);
      floor(canvas, book, room, result);
      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      if (i) note = t('거울 ', 'Mirror ') + (1 + record[i - 1]);
      room.glass.forEach(([x, y], j) => {
        const lit = i && room.groups[record[i - 1]].includes(j);
        const cy = 40 * (y + 1), cx = 40 * (x + 1);
        ctx.fillStyle = lit ? '#985a32' : '#18384b';
        ctx.fillRect(cx - 17, cy - 17, 34, 34);
        ctx.fillStyle = '#f8f4db';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(j + 1), cx - 7, cy + 5);
        const dy = now & (1 << j) ? 9 : -9;
        ctx.beginPath();
        ctx.moveTo(cx + 2, cy - dy);
        ctx.lineTo(cx + 12, cy + dy);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.stroke();
      });
      ctx.restore();
      canvas.setAttribute('aria-label', note + ' / ' + result.lit.filter(Boolean).length + '/3');
    }
    step.textContent = index + '/' + (frames.length - 1) + ' / ' + note;
  }
  return (current, entry, source) => {
    book = current;
    task = entry;
    trigger = source;
    const { slot } = task;
    label.textContent = t(...task.title) + t(' / 최고 기록', ' / Best run');
    if (task.group === 'tea') {
      frames = slot.record;
      canvas.height = 412;
    } else {
      canvas.height = 640;
      frames = [slot.start];
      for (const id of slot.record) frames.push(switchAt(slot.room, frames.at(-1), id));
    }
    seek.max = String(frames.length - 1);
    root.hidden = false;
    show(0);
    next.focus({ preventScroll: true });
    root.scrollIntoView({ block: 'center' });
  };
}
