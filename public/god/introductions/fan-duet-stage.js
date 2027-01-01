import { arrange, crowd, cues } from './band-score.js';
import { player } from './band-audio.js';
import { stage, screen } from './band-scene.js';
import { duet, pairStage, target } from './fan-duet.js';
import { fanSong } from './fan-pass.js';
import { timing } from './band-record.js';
import { feedback } from './band-practice.js';

// Both pads use the same audio clock. In relay mode, feed the other
// listener's validated taps to the display only as the cursor reaches them.
export function duetStage(root, ui, helpers, trip, n, sides, back) {
  const { signal, tr, add } = ui;
  const { button, heading, label } = helpers;
  const id = n ? trip.plan.second : trip.plan.first;
  const state = pairStage(trip.plan, n);
  const score = arrange(fanSong(id), state);
  const audio = player(score);
  const round = duet(), prior = trip.records[n], cursor = [0, 0];
  let running = false, sound = true, ended = false, frame, lastDraw = -Infinity;
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  heading(label(id));
  add(root, 'p', tr('A는 두 번째 박, B는 네 번째 박에 누르세요. 네 마디마다 마지막 마디는 둘 다 세 번째 박입니다.',
    'A plays beat two, B beat four. In every fourth bar, both play beat three.'));
  const g = screen(root, add, tr('두 사람의 박수 무대', 'Two-listener concert'));
  const line = add(root, 'strong');
  line.dataset.key = 'duetScore';
  const barMeter = add(root, 'progress');
  barMeter.max = score.beats;
  barMeter.style.cssText = 'display:block;width:100%;height:14px;accent-color:#ffdb85';
  barMeter.setAttribute('aria-label', tr('곡 진행', 'Song progress'));
  const hint = add(root, 'p');
  const grid = add(root, 'div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:5px;text-align:center';
  const lamps = Array.from({ length: 4 }, () => {
    const cell = add(grid, 'strong');
    cell.style.cssText = 'border-radius:8px;padding:10px 0';
    return cell;
  });
  const keys = add(root, 'div');
  keys.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0';
  const pads = [], notes = [];
  for (const side of [0, 1]) {
    const box = add(keys, 'div');
    const pad = button(box, 'DuetPad' + side, side === 0 ? 'A  (D)' : 'B  (K)', () => {});
    pad.style.cssText = 'width:100%;min-height:78px;font-size:18px;touch-action:none;user-select:none;' +
      'border:2px solid ' + (side === 0 ? '#88d2ff' : '#ffd789');
    pad.onpointerdown = e => {
      if (e.button !== 0) return;
      e.preventDefault();
      clap(side);
    };
    pad.onclick = e => { if (!e.detail) clap(side); };
    pads.push(pad);
    notes.push(add(box, 'small', sides.includes(side) ? tr('직접 연주', 'Your pad') :
      prior[side] ? tr('기록 재생', 'Replay') : tr('친구 차례 대기', 'Friend pending')));
  }
  const nav = add(root, 'nav');
  const play = button(nav, 'DuetPlay', '', () => {
    if (ended) return;
    if (running) return pause();
    audio.start(sound);
    running = true;
    controls();
    update();
  });
  const mute = button(nav, 'DuetMute', '', () => {
    if (running) pause();
    sound = !sound;
    controls();
  });
  button(nav, 'DuetLeave', tr('동행표로', 'Pair tickets'), () => {
    dispose();
    back();
  });
  const message = add(root, 'p');
  message.setAttribute('role', 'status');
  function controls() {
    play.disabled = mute.disabled = ended;
    play.textContent = running ? tr('일시 정지', 'Pause') : tr('시작 / 계속', 'Start / resume');
    mute.textContent = sound ? tr('무음으로', 'Mute') : tr('소리 켜기', 'Enable sound');
    pads.forEach((p, i) => { p.disabled = !running || !sides.includes(i); });
  }
  function clap(side) {
    if (!running || !sides.includes(side)) return;
    const hit = round.press(side, audio.position());
    notes[side].textContent = hit ? feedback(tr, timing(hit.offset, score.seconds)) : tr('다음 박을 기다리세요', 'Wait for the cue');
  }
  function keydown(event) {
    if (!running || event.altKey || event.ctrlKey || event.metaKey || !root.isConnected) return;
    const side = ['KeyD', 'KeyK'].indexOf(event.code);
    if (side < 0) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) clap(side);
  }
  function update() {
    if (!root.isConnected || signal.aborted) return dispose();
    const beat = audio.tick();
    for (const [side, list] of prior.entries()) {
      while (list && list[cursor[side]] <= beat * 1000) {
        const hit = round.press(side, list[cursor[side]++] / 1000);
        if (hit) notes[side].textContent = feedback(tr, timing(hit.offset, score.seconds));
      }
    }
    const now = performance.now();
    if (now - lastDraw >= (reduced ? 120 : 32) || beat >= score.beats || !running) {
      lastDraw = now;
      const bar = Math.min(cues.length - 1, Math.floor(beat / 4));
      const stats = round.report(beat);
      const fans = crowd(state, stats.hits, beat);
      stage(g, state, beat, fans.listeners, reduced);
      line.textContent = (bar + 1) + '/16  ' + stats.points + '/80' + tr(' / 합주 ', ' / Sync ') + stats.bonus;
      barMeter.value = beat;
      hint.textContent = bar % 4 === 3 ? tr('이번 마디는 함께!', 'Together this bar!') :
        bar % 4 === 2 ? tr('다음 마디는 함께', 'Together next bar') : tr('번갈아 연주', 'Take turns');
      lamps.forEach((lamp, i) => {
        const names = [0, 1].filter(side => target(bar, side) % 4 === i).map(side => side ? 'B' : 'A');
        const on = Math.round(beat) % 4 === i;
        lamp.textContent = names.join('+') || String(i + 1);
        lamp.style.color = on ? '#102832' : '#fff';
        lamp.style.background = on ? '#ffdb85' : names.length ? '#346764' : '#203845';
      });
    }
    if (beat >= score.beats) {
      running = false;
      ended = true;
      controls();
      dispose();
      const taps = round.taps.map((list, side) => sides.includes(side) ? list : null);
      if (trip.record(n, taps)) {
        const result = trip.result(n);
        message.textContent = 'A ' + result.scores[0] + '/32 / B ' + result.scores[1] + '/32' +
          tr(' / 호흡 보너스 ', ' / Sync bonus ') + result.bonus;
        message.dataset.key = 'duetFinished';
      }
    } else if (running) frame = requestAnimationFrame(update);
  }
  function pause() {
    cancelAnimationFrame(frame);
    audio.pause();
    running = false;
    controls();
  }
  function hidden() {
    if (document.hidden && running) pause();
  }
  function dispose() {
    cancelAnimationFrame(frame);
    running = false;
    audio.close();
    signal.removeEventListener('abort', dispose);
    document.removeEventListener('visibilitychange', hidden);
    document.removeEventListener('keydown', keydown, true);
  }
  document.addEventListener('visibilitychange', hidden);
  document.addEventListener('keydown', keydown, true);
  signal.addEventListener('abort', dispose, { once: true });
  controls();
  update();
}
