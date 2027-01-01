import { listenDesk } from './tour-album.js';
import { screen, stage } from './band-scene.js';
import { players, roster } from './band-walk.js';
import { feedback } from './band-practice.js';

export function listeningRoom(root, ui, helpers, tracks, initial, leave, detail) {
  const { tr, add, signal } = ui;
  const { button, select, heading, day, label } = helpers;
  const deck = listenDesk(tracks);
  deck.choose(initial);
  heading(tr('순회 감상실', 'Listening room'));
  const title = add(root, 'strong');
  title.dataset.key = 'listenTitle';
  const g = screen(root, add, tr('공연 다시 보기', 'Performance replay'));
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const output = add(root, 'p');
  output.dataset.key = 'listenScore';
  const seek = add(root, 'input');
  seek.type = 'range';
  seek.style.cssText = 'display:block;width:100%;height:38px';
  seek.min = 0;
  seek.step = 1;
  seek.dataset.key = 'listenSeek';
  seek.setAttribute('aria-label', tr('재생 위치', 'Playback position'));
  const tap = add(root, 'p');
  const nav = add(root, 'nav');
  const prev = button(nav, 'ListenPrev', tr('이전', 'Previous'), () => choose(deck.index - 1));
  const play = button(nav, 'ListenPlay', '', () => {
    if (deck.playing) pause();
    else {
      deck.play();
      update();
    }
  });
  const next = button(nav, 'ListenNext', tr('다음', 'Next'), () => choose(deck.index + 1));
  const sound = button(nav, 'ListenSound', '', () => { deck.toggleSound(); update(); });
  const settings = add(root, 'nav');
  const items = () => deck.queue.map((t, i) => [i, day(t.day) + ' / ' + label(t.index)]);
  const picker = select(settings, 'ListenTrack', tr('공연', 'Show'), items(), deck.index, v => choose(Number(v)));
  select(settings, 'ListenOrder', tr('순서', 'Order'), [
    ['day', tr('공연순', 'Tour order')], ['points', tr('높은 점수순', 'Highest scores')],
    ['listeners', tr('관객 많은 순', 'Largest audiences')], ['practice', tr('낮은 점수순', 'Lowest scores')],
  ], 'day', value => {
    deck.order(value);
    picker.replaceChildren();
    for (const [i, name] of items()) add(picker, 'option', name).value = i;
    update();
  });
  select(settings, 'ListenRepeat', tr('반복', 'Repeat'), [
    ['all', tr('끝까지', 'Play through')], ['one', tr('한 곡 반복', 'Repeat track')],
    ['repeat', tr('전체 반복', 'Repeat all')],
  ], 'all', mode => deck.repeat(mode));
  select(settings, 'ListenSpeed', tr('재생 속도', 'Speed'), [[.5, '50%'], [.75, '75%'], [1, '100%']], 1,
    n => { deck.speed(Number(n)); update(); });
  const volume = add(root, 'input');
  volume.type = 'range';
  volume.value = '65';
  volume.style.maxWidth = '100%';
  volume.setAttribute('aria-label', tr('음량', 'Volume'));
  volume.oninput = () => deck.level(Number(volume.value) / 100);
  const mix = add(root, 'nav');
  const status = add(root, 'small');
  add(root, 'small', tr('공연 때의 악기 편성과 박수 시점으로 재생합니다. 음량과 음소거 설정은 감상실에서만 적용됩니다.',
    'Replays the original line-up and clap timing. Volume and mute settings are local to this room.'));
  if (detail) button(root, 'ListenDetail', tr('이 공연 분석', 'Review this show'), () => {
    const track = deck.current;
    dispose();
    detail(track);
  });
  button(root, 'ListenBack', tr('앨범으로', 'Album'), () => { dispose(); leave(); });

  let frame, prior, lastBar = -1, lastTime = -Infinity;
  function choose(index) {
    deck.choose(index);
    update();
  }
  function syncMix() {
    mix.replaceChildren();
    for (const part of roster(deck.current.state)) {
      const control = button(mix, 'ListenPart' + part, tr(...players[part].part), () => {
        deck.toggle(part);
        sync();
      });
      function sync() {
        const on = !deck.muted.has(part);
        control.setAttribute('aria-pressed', String(on));
        control.style.textDecoration = on ? '' : 'line-through';
      }
      sync();
    }
  }
  function update(force = true) {
    cancelAnimationFrame(frame);
    const state = deck.tick();
    if (!state) return;
    const { track, beat, stats, playing, audible } = state;
    const bar = Math.min(track.bars.length - 1, Math.floor(beat / 4));
    const changed = prior !== track;
    if (changed) {
      title.textContent = day(track.day) + ' / ' + label(track.index);
      seek.max = track.score.beats - 1;
      syncMix();
      prior = track;
    }
    const now = performance.now();
    if (force || changed || !playing || now - lastTime >= (reduced ? 250 : 40)) {
      stage(g, track.state, beat, stats.listeners, reduced);
      lastTime = now;
      seek.value = Math.floor(beat);
      const offset = track.offsets[bar];
      const seen = offset !== null && beat >= bar * 4 + 2 + offset / 1000;
      const cue = seen ? feedback(tr, track.bars[bar].ms) :
        beat >= bar * 4 + 2.55 ? feedback(tr, null) : tr('박수 대기', 'Waiting for clap');
      const text = tr('마디 ', 'Bar ') + (bar + 1) + ' / ' + cue;
      if (tap.textContent !== text) tap.textContent = text;
    }
    if (force || changed || !playing || lastBar !== bar) {
      lastBar = bar;
      picker.value = deck.index;
      prev.disabled = !deck.index;
      next.disabled = deck.index === tracks.length - 1;
      play.textContent = playing ? tr('일시 정지', 'Pause') : tr('재생', 'Play');
      sound.textContent = deck.sound ? tr('소리 끄기', 'Mute') : tr('소리 켜기', 'Enable sound');
      status.textContent = playing ? audible ? tr('재생 중', 'Playing') : tr('무음 재생', 'Silent playback') :
        beat === track.score.beats ? tr('재생 끝', 'Finished') : tr('정지', 'Stopped');
      output.textContent = stats.points + '/32' + tr(' / 관객 ', ' / Listeners ') + stats.listeners +
        tr(' / 최고 연속 ', ' / Best streak ') + stats.streak;
    }
    if (playing) frame = requestAnimationFrame(() => update(false));
  }
  seek.oninput = () => { deck.seek(Number(seek.value)); update(); };
  function pause() {
    deck.pause();
    update();
  }
  function hidden() {
    if (document.hidden && deck.playing) pause();
  }
  function dispose() {
    cancelAnimationFrame(frame);
    deck.close();
    document.removeEventListener('visibilitychange', hidden);
    signal.removeEventListener('abort', dispose);
  }
  document.addEventListener('visibilitychange', hidden);
  signal.addEventListener('abort', dispose, { once: true });
  update();
}
