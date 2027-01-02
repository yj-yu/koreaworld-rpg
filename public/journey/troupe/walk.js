import { columns } from './blocking.js';
import { inBetween, neutral } from './rig.js';
import { paint } from './screen.js';

const location = at => ({
  x: (at % columns - 3) * 2,
  y: 2 - Math.floor(at / columns),
});

export function poseAt(at, light = false) {
  return { ...neutral, ...location(at), light: light ? 2 : -1, depth: light ? 1 : 0 };
}

function salute(model, gift) {
  switch (model.id) {
    case 'heron': return { neck: 3, lean: 2, wing: 2, tip: -2 };
    case 'magpie': return { wing: 3, tip: 1, tail: gift ? -2 : 1 };
    case 'fox': return { step: 2, tail: 2, neck: -2, lean: -1 };
    default: return { wing: 2, tip: -1, lean: gift ? 2 : -1, neck: 2 };
  }
}

// A cue may cross several cells. Give every segment its own footfall;
// the beats for collecting a prop and bowing are deliberately longer.
export function timeline(scene, changes) {
  const segments = [];
  let duration = 0;
  let here = poseAt(changes[0].state.at, changes[0].state.light);
  function append(end, ms, info) {
    segments.push({ start: here, end, from: duration, to: duration + ms, ...info });
    here = end;
    duration += ms;
  }
  append(here, 320, { move: 0, at: changes[0].state.at, kind: 'opening' });
  for (let i = 1; i < changes.length; i++) {
    const prior = changes[i - 1].state;
    const { state, via } = changes[i];
    const stepTime = via.length > 1 ? 190 : 320;
    for (const [j, at] of via.entries()) {
      const light = j + 1 === via.length ? state.light : prior.light;
      const next = poseAt(at, light);
      const mid = inBetween(here, next, .5);
      const sign = (i + j) % 2 ? 1 : -1;
      const flight = scene.model.beak;
      const info = { move: i, at, kind: 'cross' };
      append({
        ...mid, step: sign * 2, wing: flight ? 2 * sign : sign, tip: -sign,
        tail: sign, neck: next.y < here.y ? 1 : -1, lean: Math.sign(next.x - here.x),
        y: Math.min(3, mid.y + (flight ? .32 : .18)),
      }, stepTime / 2, info);
      append(next, stepTime / 2, info);
    }
    if (state.gift !== prior.gift || state.next !== prior.next) {
      const gift = state.gift !== prior.gift;
      const info = { move: i, at: state.at, kind: gift ? 'gift' : 'bow' };
      const rest = here;
      append({ ...rest, ...salute(scene.model, gift) }, gift ? 390 : 270, info);
      append(rest, 220, info);
    }
  }
  append(here, 350, { move: changes.length - 1, at: changes.at(-1).state.at, kind: 'close' });
  return { segments, duration };
}

export function sample(track, time, reduced = false) {
  const clamped = Math.max(0, Math.min(track.duration, time));
  let lo = 0, hi = track.segments.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (track.segments[mid].to <= clamped) lo = mid + 1;
    else hi = mid;
  }
  const part = track.segments[lo];
  const phase = (clamped - part.from) / (part.to - part.from);
  const pose = reduced ? part.end : inBetween(part.start, part.end, phase);
  return { pose, at: part.at, move: part.move, kind: part.kind, phase };
}

export function projectionist(canvas, signal, notify) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let show, reel, frame, last, playing = false, speed = 1;
  let time = 0;
  function draw() {
    const part = sample(reel, time, reduced.matches);
    paint(canvas, { scene: show.scene, model: show.model, pose: part.pose });
    notify({ ...part, time, duration: reel.duration, playing });
  }
  function pause() {
    playing = false;
    cancelAnimationFrame(frame);
  }
  function tick(now) {
    if (signal.aborted || !canvas.isConnected) return pause();
    if (document.hidden) {
      pause();
      draw();
      return;
    }
    const delta = Math.min(100, Math.max(0, now - last));
    last = now;
    time = Math.min(reel.duration, time + speed * delta);
    if (time === reel.duration) pause();
    draw();
    if (playing) frame = requestAnimationFrame(tick);
  }
  function load(scene, changes, end = false) {
    pause();
    show = scene;
    reel = timeline(scene, changes);
    time = end ? reel.duration : 0;
    draw();
  }
  function play() {
    if (!reel || playing) return;
    if (time === reel.duration) time = 0;
    last = performance.now();
    playing = true;
    frame = requestAnimationFrame(tick);
  }
  function seek(point) {
    if (!reel || !Number.isFinite(point)) return;
    pause();
    time = Math.max(0, Math.min(reel.duration, point));
    draw();
  }
  signal.addEventListener('abort', pause, { once: true });
  return {
    load, play, seek,
    pause() { pause(); if (reel) draw(); },
    toggle() { if (playing) { pause(); draw(); } else play(); },
    setSpeed(rate) { if ([.5, 1, 2, 4].includes(rate)) speed = rate; },
  };
}
