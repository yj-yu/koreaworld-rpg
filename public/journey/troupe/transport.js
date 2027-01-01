import { button, element, select, checkbox } from '../directory-controls.js';
import { beatMs } from './score.js';

export function playback(parent, t, signal, editor, draw, finish) {
  const clock = element('output', parent);
  const slider = element('input', parent);
  slider.type = 'range';
  slider.min = '0';
  slider.step = '1';
  slider.setAttribute('aria-label', t('연출 시간', 'Direction timeline'));
  const bar = element('div', parent, null, 'st-tools st-transport');
  const play = button(bar, '', toggle);
  button(bar, t('처음', 'Start'), () => seek(0));
  button(bar, t('이 장면 편집', 'Edit this cue'), () => {
    stop();
    editor.seek(line.sample(time).index);
    finish();
  });
  const repeat = checkbox(bar, t('반복', 'Loop'));
  const rate = select(bar, [.25, .5, 1, 2].map(r => [r, r + '×']));
  rate.setAttribute('aria-label', t('재생 배속', 'Playback speed'));
  rate.value = '1';
  let line, cast, time = 0, last, job = null, inspecting = false;
  function update() {
    const frame = line.sample(time, repeat.checked);
    slider.value = String(time);
    clock.textContent = t('장면 ', 'Cue ') + (frame.index + 1) + ' / ' + line.marks.length +
      '   ' + (time / 1000).toFixed(2) + ' / ' + (line.length / 1000).toFixed(2) + ' s';
    if (inspecting) draw(cast, frame, null);
  }
  function tick(now) {
    if (signal.aborted || job === null) return;
    time += Math.max(0, now - last) * Number(rate.value);
    last = now;
    if (time >= line.length && !repeat.checked) {
      time = line.length;
      update();
      stop();
      return;
    }
    time %= line.length;
    update();
    job = requestAnimationFrame(tick);
  }
  function stop() {
    if (job !== null) cancelAnimationFrame(job);
    job = null;
    play.textContent = t('상영', 'Play');
  }
  function seek(ms) {
    stop();
    inspecting = true;
    time = Math.min(line.length, Math.max(0, ms));
    update();
  }
  function toggle() {
    if (job !== null) return stop();
    if (time === line.length) time = 0;
    inspecting = true;
    last = performance.now();
    play.textContent = t('일시 정지', 'Pause');
    job = requestAnimationFrame(tick);
  }
  function refresh() {
    stop();
    inspecting = false;
    line = editor.timeline;
    cast = editor.score.cast;
    slider.max = String(line.length);
    time = line.marks[editor.index].start;
    update();
  }
  slider.oninput = () => seek(Number(slider.value));
  repeat.onchange = update;
  signal.addEventListener('abort', stop, { once: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }, { signal });
  return { refresh, stop, seek, step: n => seek(time + n * beatMs) };
}
