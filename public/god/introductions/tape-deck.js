import { player } from './band-audio.js';
import { screen } from './band-scene.js';

const inks = ['#ffda89', '#b3e6aa', '#93cfff', '#ffa4a5', '#ceb9ff', '#6de1d0'];

export function waveform(g, score, position) {
  if (!g) return;
  const columns = Math.min(score.beats, 16);
  const start = Math.min(score.beats - columns, Math.floor(position / columns) * columns);
  const x = beat => 20 + (beat - start) * 440 / columns;
  g.fillStyle = '#0c222a';
  g.fillRect(0, 0, 480, 260);
  for (let i = 0; i < columns; i++) {
    g.fillStyle = i % 4 === 0 ? '#2a5056' : '#193840';
    g.fillRect(x(start + i), 26, 440 / columns - 1, 201);
    if (i % 4 === 0) {
      g.fillStyle = '#bfdddc';
      g.font = 'bold 15px system-ui';
      g.fillText(String(1 + (start + i) / 4), x(start + i) + 3, 19);
    }
  }
  for (const e of score.events) {
    if (e.beat < start || e.beat >= start + columns) continue;
    const y = 217 - (e.pitch - 30) * 3;
    g.fillStyle = inks[e.part];
    g.fillRect(x(e.beat) + 1, y, Math.max(2, e.length * 440 / columns - 2), 6);
  }
  g.fillStyle = '#ffffff';
  g.fillRect(x(position) - 1, 24, 2, 203);
  for (const [i, section] of score.sections.entries()) {
    g.fillStyle = inks[i % inks.length];
    g.fillRect(20 + section.start / score.beats * 440, 240,
      (section.end - section.start) / score.beats * 440 - 1, 6);
  }
  g.fillStyle = '#ffffff';
  g.fillRect(18 + 440 * position / score.beats, 236, 4, 14);
}

export function deck(root, { add, button, tr }, signal) {
  const box = add(root, 'article');
  box.hidden = true;
  const label = add(box, 'strong');
  const g = screen(box, add, tr('음높이와 박자', 'Pitch and beat'));
  const line = add(box, 'p');
  line.dataset.key = 'deckTime';
  const slider = add(box, 'input');
  slider.type = 'range';
  slider.min = 1;
  slider.step = 1;
  slider.dataset.key = 'deckBar';
  slider.style.cssText = 'width:100%;height:32px;accent-color:#87dab8';
  slider.setAttribute('aria-label', tr('마디 이동', 'Seek to bar'));
  let audio, score, raf, playing = false, sound = false, last = -1;
  const nav = add(box, 'nav');
  const start = button(nav, 'deckPlay', '', () => playing ? pause() : play());
  const mute = button(nav, 'deckSound', '', () => {
    sound = !sound;
    if (playing) play();
    else controls();
  });
  const message = add(box, 'small');
  message.setAttribute('role', 'status');
  const detail = add(box, 'details');
  add(detail, 'summary', tr('이 마디의 음높이 숫자로 읽기', 'Read this bar as pitch numbers'));
  const text = add(detail, 'p');
  function controls() {
    start.textContent = playing ? tr('일시 정지', 'Pause') : tr('재생', 'Play');
    mute.textContent = sound ? tr('소리 끄기', 'Mute') : tr('소리 켜기', 'Enable audio');
    mute.setAttribute('aria-pressed', String(sound));
  }
  function paint(beat) {
    const bar = Math.min(score.beats / 4 - 1, Math.floor(beat / 4));
    const section = score.sections.findIndex(s => bar * 4 >= s.start && bar * 4 < s.end);
    waveform(g, score, beat);
    if (bar !== last) {
      slider.value = bar + 1;
      line.textContent = tr('조각 ', 'Clip ') + (section + 1) + '/' + score.sections.length +
        tr(' / 마디 ', ' / Bar ') + (bar + 1) + '/' + score.beats / 4 + ' / ' + score.bpm + ' BPM';
      const notes = score.events.filter(e => Math.floor(e.beat / 4) === bar);
      text.textContent = Array.from({ length: 8 }, (_, i) =>
        notes.filter(e => e.beat - bar * 4 === i / 2).map(e => e.pitch).join('+') || '_').join(' / ');
      last = bar;
    }
  }
  function pause() {
    cancelAnimationFrame(raf);
    audio?.pause();
    playing = false;
    controls();
  }
  function frame() {
    if (!playing || signal.aborted) return;
    if (!root.isConnected || document.hidden) return pause();
    const beat = audio.tick();
    paint(beat);
    if (sound && !audio.audible() && beat < score.beats) {
      sound = false;
      message.textContent = tr('소리 없이 재생합니다.', 'Playing without audio.');
      controls();
    }
    if (beat >= score.beats) pause();
    else raf = requestAnimationFrame(frame);
  }
  function play() {
    cancelAnimationFrame(raf);
    message.textContent = '';
    audio.start(sound);
    playing = true;
    controls();
    frame();
  }
  function load(next, title, autoplay = false) {
    pause();
    box.hidden = !next;
    audio = score = null;
    if (!next) return;
    score = next;
    audio = player(next);
    last = -1;
    message.textContent = '';
    label.textContent = title;
    slider.max = next.beats / 4;
    slider.disabled = next.beats === 4;
    paint(0);
    if (autoplay) play();
  }
  slider.oninput = () => {
    const beat = (Number(slider.value) - 1) * 4;
    audio.seek(beat);
    if (playing) play();
    else paint(beat);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, { signal });
  signal.addEventListener('abort', pause, { once: true });
  return { load, pause };
}
