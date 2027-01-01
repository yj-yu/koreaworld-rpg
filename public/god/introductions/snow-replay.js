import { createAlley, throwAt, walkTo, pack, tick, apologise, matchTicks, ticks } from './snow-alley.js';

// Only local decisions are stored. Bot routes, snow arcs and intervening
// visits are regenerated from fixed simulation ticks, never a wall clock.
const allowed = new Set(['walk', 'throw', 'pack', 'sorry']);
function apply(game, cmd) {
  if (!allowed.has(cmd.action)) return false;
  switch (cmd.action) {
    case 'walk': return walkTo(game, 0, cmd.cell);
    case 'throw': {
      if (!Number.isInteger(cmd.id) || cmd.id < 1 || cmd.id > 3 || typeof cmd.high !== 'boolean') return false;
      const target = game.kids[cmd.id];
      return target.side !== game.kids[0].side && throwAt(game, 0, target, cmd.high);
    }
    case 'pack': return pack(game, 0);
    case 'sorry': return apologise(game);
  }
}

export function recorder(game) {
  const events = [];
  return {
    act(cmd) {
      if (!cmd || game.stage === 'clear' || !apply(game, cmd)) return false;
      // Multiple direction changes before the next tick reduce to the
      // final target because no one has moved yet.
      const last = events.at(-1);
      if (last?.at === game.frame && last.action === 'walk' && cmd.action === 'walk') events.pop();
      events.push({ ...cmd, at: game.frame });
      return true;
    },
    finish() {
      return { level: game.level, short: game.limit !== matchTicks, end: game.frame,
        events: events.map(e => ({ ...e })) };
    },
  };
}

export function replay(movie) {
  if (!movie || typeof movie.short !== 'boolean' || !Array.isArray(movie.events) ||
      !Number.isInteger(movie.end) || movie.end < 0 || movie.events.length > (movie.end + 1) * 5) return null;
  const game = createAlley(movie.level, movie.short);
  if (!game || movie.end > game.limit) return null;
  const end = movie.end;
  const commands = movie.events.map(e => ({ ...e }));
  let previous = 0;
  for (const cmd of commands) {
    if (!Number.isInteger(cmd.at) || cmd.at < previous || cmd.at > movie.end) return null;
    previous = cmd.at;
  }
  const events = [], checkpoints = [];
  let cursor = 0;
  // Snapshots are taken after physics but before inputs stamped at that
  // tick. In particular the paused instant remains visible in playback.
  for (let frame = 0; frame <= movie.end; frame++) {
    if (!(frame % (10 * ticks))) checkpoints.push({ state: structuredClone(game), cursor });
    if (game.stage === 'sorry') events.push({ at: frame, kind: 'sorry' });
    while (commands[cursor]?.at === frame) {
      if (!apply(game, commands[cursor++])) return null;
    }
    if (frame < movie.end) {
      if (game.stage !== 'play') return null;
      tick(game);
    }
  }
  if (cursor !== commands.length || game.stage === 'sorry') return null;
  events.push(...game.logs.map(e => ({ ...e })));
  events.sort((a, b) => a.at - b.at);
  let cache, index;
  function seek(frame) {
    if (!Number.isInteger(frame) || frame < 0 || frame > end) return null;
    const slot = checkpoints[Math.floor(frame / (10 * ticks))];
    if (!cache || cache.frame > frame || slot.state.frame > cache.frame) {
      cache = structuredClone(slot.state);
      index = slot.cursor;
    }
    while (cache.frame < frame) {
      while (commands[index]?.at === cache.frame) apply(cache, commands[index++]);
      tick(cache);
    }
    return structuredClone(cache);
  }
  return { events, seek, end };
}

export function replayControls(ui, tape, show, restore) {
  const { add, parent, button, tr, name, signal } = ui;
  const player = replay(tape);
  if (!player) return restore();
  const title = add(parent, 'p');
  const scrub = add(parent, 'input');
  scrub.type = 'range';
  scrub.dataset.key = 'snowTime';
  scrub.min = 0;
  scrub.max = player.end;
  scrub.value = 0;
  scrub.style.cssText = 'width:100%;min-height:36px';
  scrub.setAttribute('aria-label', tr('경기 시점', 'Match time'));
  const bar = add(parent, 'nav');
  let active = true, request = 0, frame = 0;
  function pause() {
    cancelAnimationFrame(request);
    request = 0;
    play.textContent = tr('느리게 재생', 'Half speed');
  }
  function draw(t) {
    frame = t;
    const view = player.seek(t);
    scrub.value = t;
    const current = player.events.findLast(e => e.at <= t);
    let text = (t / ticks).toFixed(1) + ' / ' + (player.end / ticks).toFixed(1) + ' s';
    if (current && t - current.at < ticks * 2) {
      text += ' / ' + (current.kind === 'sorry' ? tr('다 함께 사과', 'Everyone apologises') :
        name(current.actor) + ' → ' + name(current.target));
    }
    title.textContent = text;
    show(view);
    back.disabled = !player.events.some(e => e.at < t);
    next.disabled = !player.events.some(e => e.at > t);
  }
  const back = button(bar, 'PrevEvent', tr('이전 장면', 'Previous moment'), () => {
    pause();
    draw(player.events.findLast(e => e.at < frame).at);
  });
  const next = button(bar, 'NextEvent', tr('다음 장면', 'Next moment'), () => {
    pause();
    draw(player.events.find(e => e.at > frame).at);
  });
  const play = button(bar, 'Slow', tr('느리게 재생', 'Half speed'), () => {
    if (request) return pause();
    if (frame === player.end) draw(0);
    const start = performance.now(), from = frame;
    play.textContent = tr('멈춤', 'Pause');
    function run(now) {
      if (signal.aborted || !active) return;
      const current = Math.min(player.end, from + Math.floor(Math.max(0, now - start) * ticks / 2000));
      if (current !== frame) draw(current);
      if (current < player.end) request = requestAnimationFrame(run);
      else pause();
    }
    request = requestAnimationFrame(run);
  });
  scrub.oninput = () => { pause(); draw(Number(scrub.value)); };
  button(bar, 'Back', tr('제설로 돌아가기', 'Back to cleanup'), () => {
    pause();
    active = false;
    restore();
  });
  draw(0);
}
