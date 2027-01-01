import { take } from './band-record.js';
import { arrange, crowd, cues } from './band-score.js';
import { player } from './band-audio.js';
import { stage, screen } from './band-scene.js';
import { players, roster } from './band-walk.js';

export function show(root, ui, state, index, finish, leave, opponent = null, leaveLabel = null) {
  const { add, button, tr, signal } = ui;
  const score = arrange(index, state);
  const music = player(score);
  const { hits, press, taps } = take();
  const rival = opponent ? add(root, 'p') : null;
  if (rival) rival.dataset.key = 'bandRival';
  let frame, running = false, sound = true, ended = false;
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const g = screen(root, add, tr('저녁 무대와 관객', 'Evening stage and audience'));
  const line = add(root, 'strong');
  line.dataset.key = 'bandCount';
  const bar = add(root, 'progress');
  bar.style.cssText = 'display:block;width:100%;height:18px;accent-color:#91e9bd';
  bar.setAttribute('aria-label', tr('곡 진행', 'Song progress'));
  bar.max = score.beats;
  add(root, 'p', tr('네 박자 중 세 번째 박자에 박수를 치세요. 듣기만 해도 공연은 끝까지 이어집니다.',
    'Clap on beat three of each bar. Listening alone also completes the concert.'));
  const lights = add(root, 'div');
  lights.style.cssText = 'display:flex;gap:6px;text-align:center';
  const lamps = [1, 2, 3, 4].map(n => {
    const el = add(lights, 'span', n === 3 ? '3 ★' : n);
    el.style.cssText = 'flex:1;padding:8px;border-radius:10px;border:1px solid #7bacad';
    return el;
  });
  const controls = add(root, 'nav');
  const play = button(controls, 'bandPlay', tr('공연 시작', 'Perform'), () => running ? pause() : start());
  const pad = button(controls, 'bandClap', tr('박수', 'Clap'), () => {
    const beat = music.position();
    const points = press(beat);
    comment.textContent = points === 2 ? tr('정확해요!', 'Right on time!') :
      points === 1 ? tr('좋아요!', 'Nice!') : tr('다음 별을 기다려요', 'Wait for the next star');
  });
  pad.className = 'go';
  pad.disabled = true;
  const comment = add(root, 'p');
  comment.setAttribute('role', 'status');
  const audio = add(root, 'nav');
  const mute = button(audio, 'bandSound', '', () => {
    if (running) pause();
    sound = !sound;
    setSound();
  });
  function setSound() {
    mute.textContent = sound ? tr('소리 끄기', 'Use silent mode') : tr('소리 켜기', 'Enable sound');
  }
  setSound();
  const volume = add(audio, 'input');
  volume.type = 'range';
  volume.value = '65';
  volume.style.maxWidth = '100%';
  volume.setAttribute('aria-label', tr('음량', 'Volume'));
  volume.oninput = () => music.level(Number(volume.value) / 100);
  const mix = add(root, 'nav');
  for (const part of roster(state)) {
    const b = button(mix, 'bandMix' + part, tr(...players[part].part), () => {
      const enabled = music.toggle(part);
      b.setAttribute('aria-pressed', String(enabled));
      b.style.textDecoration = enabled ? '' : 'line-through';
    });
    b.setAttribute('aria-pressed', 'true');
  }
  const result = add(root, 'div');
  button(root, 'bandLeave', leaveLabel ?? tr('골목으로 돌아가기', 'Back to the streets'), () => {
    dispose();
    leave();
  });
  function start() {
    if (ended || signal.aborted) return;
    const audible = music.start(sound);
    running = true;
    play.textContent = tr('일시 정지', 'Pause');
    comment.textContent = audible ? tr('연주 중', 'Playing') : tr('무음 공연', 'Silent performance');
    pad.disabled = false;
    update();
  }
  function pause() {
    cancelAnimationFrame(frame);
    music.pause();
    running = false;
    pad.disabled = true;
    play.textContent = tr('이어 연주', 'Resume');
    comment.textContent = tr('일시 정지', 'Paused');
  }
  function hidden() {
    if (document.hidden && running) pause();
  }
  function dispose() {
    cancelAnimationFrame(frame);
    music.close();
    document.removeEventListener('visibilitychange', hidden);
    signal.removeEventListener('abort', dispose);
  }
  signal.addEventListener('abort', dispose, { once: true });
  document.addEventListener('visibilitychange', hidden);
  let lastBeat = -1, lastFrame = -1, lastBar = -1, lastHits = -1;
  function update() {
    const beat = music.tick();
    const stats = crowd(state, hits, beat);
    if (beat - lastFrame >= 1 / 18 || beat === score.beats) {
      stage(g, state, beat, stats.listeners, reduced);
      lastFrame = beat;
      bar.value = beat;
    }
    const nearest = Math.round(beat);
    const completed = Math.floor(beat / 4);
    if (nearest !== lastBeat || completed !== lastBar || lastHits !== hits.size) {
      lastBar = completed;
      lastHits = hits.size;
      if (rival) {
        const other = crowd(opponent.stage || state, opponent.hits, beat);
        rival.textContent = tr('마친 마디 ', 'Bars played ') + completed +
          tr(' / 나 ', ' / You ') + stats.points + tr(' / 상대 ', ' / Rival ') + other.points;
      }
      lastBeat = nearest;
      line.textContent = score.bpm + ' BPM / ' + tr('관객 ', 'Audience ') + stats.listeners +
        tr(' / 박수 ', ' / Claps ') + hits.size + '/' + cues.length;
      for (const [i, el] of lamps.entries()) {
        const on = i === lastBeat % 4 && beat < score.beats;
        el.style.background = on ? i === 2 ? '#ffdd90' : '#b5d4d1' : '#192c34';
        el.style.color = on ? '#17282c' : '#fff';
      }
    }
    if (beat >= score.beats) {
      running = false;
      ended = true;
      dispose();
      play.disabled = pad.disabled = mute.disabled = volume.disabled = true;
      for (const b of mix.children) b.disabled = true;
      comment.textContent = '';
      result.dataset.key = 'bandResult';
      add(result, 'strong', stats.encore ? tr('한 곡 더!', 'Encore!') : tr('공연을 마쳤어요', 'Concert complete'), 'ok');
      add(result, 'p', tr('연속 박수 ', 'Longest streak ') + stats.streak + tr(' / 박자 점수 ', ' / Timing ') + stats.points + '/32');
      finish(stats, taps, result);
    } else if (running) frame = requestAnimationFrame(update);
  }
  update();
}
