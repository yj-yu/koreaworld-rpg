import { player } from './band-audio.js';
import { arrange, cues } from './band-score.js';
import { section, focusBars, timing, take } from './band-record.js';

export function feedback(tr, ms) {
  if (ms === null) return tr('박수 없음', 'No clap');
  if (!ms) return tr('정박', 'On beat');
  return Math.abs(ms) + ' ms ' + (ms < 0 ? tr('빠름', 'early') : tr('늦음', 'late'));
}

export function practice(root, ui, record, back, range = null) {
  const { add, tr, button, signal } = ui;
  const score = arrange(record.song ?? record.index, record.state);
  let first = range?.first ?? focusBars(record), bars = range?.width ?? 4, speed = .75;
  let sound = true, frame, audio, round, excerpt;
  const options = add(root, 'nav');
  const startAt = picker('From', tr('시작 마디', 'Start bar'), cues.map((_, i) => [i, tr('마디 ', 'Bar ') + (i + 1)]),
    first, n => { first = n; });
  picker('Length', tr('구간 길이', 'Length'), [1, 2, 4].map(n => [n, n + tr('마디', n === 1 ? ' bar' : ' bars')]),
    bars, n => { bars = n; });
  picker('Speed', tr('속도', 'Speed'), [.5, .75, 1].map(n => [n, 100 * n + '%']), speed, n => { speed = n; });
  function picker(id, label, pairs, current, update) {
    const el = add(options, 'select');
    el.dataset.key = 'bandLoop' + id;
    el.setAttribute('aria-label', label);
    for (const [value, text] of pairs) add(el, 'option', text).value = value;
    el.value = current;
    el.onchange = () => {
      update(Number(el.value));
      setup();
    };
    return el;
  }
  const auto = button(root, 'bandWeak', '', () => {
    first = focusBars(record, bars);
    setup();
  });
  const target = add(root, 'article');
  const dial = add(root, 'div');
  dial.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:5px;text-align:center';
  const beats = [1, 2, 3, 4].map(n => {
    const el = add(dial, 'strong', n === 3 ? '3 ★' : n);
    el.style.cssText = 'padding:12px 0;border-radius:10px';
    return el;
  });
  const controls = add(root, 'nav');
  const soundButton = button(controls, 'bandLoopSound', tr('소리 끄기', 'Mute'), () => {
    sound = !sound;
    soundButton.textContent = sound ? tr('소리 끄기', 'Mute') : tr('소리 켜기', 'Enable sound');
    setup();
  });
  const run = button(controls, 'bandLoopStart', '', () => {
    if (audio) return setup();
    round = take();
    audio = player(excerpt);
    const playing = audio.start(sound);
    report.replaceChildren();
    run.textContent = tr('중지', 'Stop');
    pad.disabled = false;
    message.textContent = playing ? tr('연습 중', 'Rehearsing') : tr('무음 연습', 'Silent rehearsal');
    update();
  });
  const pad = button(controls, 'bandLoopTap', tr('박수', 'Clap'), () => {
    if (!audio) return;
    const value = round.press(audio.position());
    if (!value) {
      message.textContent = tr('다음 별을 기다리세요', 'Wait for the next star');
      return;
    }
    const tick = round.taps.at(-1);
    const offset = tick - cues[Math.floor(tick / 4000)] * 1000;
    message.textContent = feedback(tr, timing(offset, excerpt.seconds));
  });
  pad.className = 'go';
  const message = add(root, 'p');
  message.setAttribute('role', 'status');
  const report = add(root, 'div');
  add(root, 'small', tr('세 번째 박자에 박수를 치세요. 연습은 공연 횟수와 최고 기록에 포함되지 않습니다.',
    'Clap on beat three. Practice does not count as a concert or a personal best.'));
  button(root, 'bandLoopBack', tr('공연 기록으로', 'Back to recording'), () => {
    dispose();
    back();
  });
  function stop() {
    cancelAnimationFrame(frame);
    audio?.close();
    audio = null;
    pad.disabled = true;
    run.textContent = tr('구간 연습', 'Play section');
    for (const el of beats) {
      el.style.background = '#183339';
      el.style.color = '#fff';
    }
  }
  function setup() {
    stop();
    first = Math.min(first, cues.length - bars);
    for (const option of startAt.options) option.disabled = Number(option.value) + bars > cues.length;
    startAt.value = first;
    auto.textContent = tr('점수가 낮은 구간 찾기', 'Find lowest-scoring section');
    excerpt = section(score, first, bars, speed);
    target.replaceChildren();
    report.replaceChildren();
    message.textContent = '';
    add(target, 'strong', tr('마디 ', 'Bars ') + (first + 1) + ' ~ ' + (first + bars) + ' / ' + excerpt.bpm + ' BPM');
    for (let i = first; i < first + bars; i++) {
      add(target, 'small', (i + 1) + ' / ' + tr('원래 기록 ', 'Original ') + feedback(tr, timing(record.offsets[i], score.seconds)));
    }
  }
  function update() {
    const beat = audio.tick();
    if (beat >= excerpt.beats) {
      stop();
      let points = 0;
      for (let i = 0; i < bars; i++) {
        const tick = round.taps.find(n => Math.floor(n / 4000) === i);
        const ms = tick == null ? null : timing(tick - cues[i] * 1000, excerpt.seconds);
        points += round.hits.get(i) || 0;
        add(report, 'p', (first + i + 1) + ' / ' + feedback(tr, ms));
      }
      message.textContent = tr('연습 결과 ', 'Practice result ') + points + '/' + bars * 2;
      report.dataset.key = 'bandLoopResult';
      return;
    }
    for (const [i, el] of beats.entries()) {
      const active = i === Math.round(beat) % 4;
      el.style.background = active ? i === 2 ? '#ffdd90' : '#b5d4d1' : '#183339';
      el.style.color = active ? '#14252c' : '#fff';
    }
    frame = requestAnimationFrame(update);
  }
  function hide() {
    if (document.hidden && audio) setup();
  }
  function dispose() {
    stop();
    document.removeEventListener('visibilitychange', hide);
    signal.removeEventListener('abort', dispose);
  }
  document.addEventListener('visibilitychange', hide);
  signal.addEventListener('abort', dispose, { once: true });
  setup();
}
