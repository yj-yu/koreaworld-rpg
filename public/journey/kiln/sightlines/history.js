import { button, element } from '../../directory-controls.js';
import { renderHall } from './hall.js';

// Scrubbing is a read-only preview. Seeking moves the history cursor but
// preserves every later move until a new height is entered.
export function timeline(root, t, jump) {
  let game, sprites, rotation;
  const section = element('div', root, null, 'kc-timeline');
  const label = element('label', section, t('배치 되감기', 'Review placement history'));
  const slider = element('input', label);
  slider.type = 'range';
  slider.min = 0;
  slider.step = 1;
  const readout = element('output', section);
  const preview = element('canvas', section);
  preview.setAttribute('role', 'img');
  const tools = element('div', section, null, 'kc-tools');
  const previous = button(tools, t('이전 수', 'Previous move'), () => show(Number(slider.value) - 1));
  const next = button(tools, t('다음 수', 'Next move'), () => show(Number(slider.value) + 1));
  const cancel = button(tools, t('현재로', 'Current'), () => show(game.cursor));
  const resume = button(tools, t('여기서 이어 하기', 'Continue here'), () => {
    if (game.seek(Number(slider.value))) jump();
  });
  function show(i) {
    const frame = game.frame(i);
    if (!frame) return;
    slider.value = i;
    previous.disabled = !i;
    next.disabled = i === game.length;
    preview.hidden = resume.disabled = cancel.disabled = i === game.cursor;
    const before = game.frame(i - 1);
    const id = i ? frame.findIndex((n, j) => n !== before[j]) : -1;
    const move = id < 0 ? '' : ' / ' + 'ABCD'[id % 4] + (1 + Math.floor(id / 4)) +
      ' / ' + (before[id] || '-') + ' → ' + (frame[id] || '-');
    readout.textContent = i + '/' + game.length + move;
    slider.setAttribute('aria-valuetext', readout.textContent);
    if (!preview.hidden) {
      renderHall(preview, frame, sprites, rotation, id, -1);
      preview.setAttribute('aria-label', readout.textContent + ' / ' + frame.join(' '));
    }
  }
  slider.oninput = () => show(Number(slider.value));
  return (session, images, angle) => {
    game = session;
    sprites = images;
    rotation = angle;
    section.hidden = !game.length;
    slider.max = game.length;
    show(game.cursor);
  };
}
