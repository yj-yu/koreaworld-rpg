// A walk with the off-duty performer. Distances and positions stay in this
// encounter. Only four pentatonic scale degrees go into the player's journal.
const names = ['C', 'D', 'E', 'G', 'A'];
const hz = [261.63, 293.66, 329.63, 392, 440];
export const songOffer = '홍대에서 이기셨죠? 잠깐 서서 곡 하나 만들어요!';
export const phrase = notes => '♪ ' + notes.map(i => names[i]).join(' ');

// Use the city's opt-in sound setting and shared context. No sample fetch,
// scheduler or audio graph runs between notes.
export function chime(index, env = globalThis) {
  const ctx = env.__koopAC;
  if (env.document?.hidden || !env.__game?.ui?.settings?.snd || ctx?.state !== 'running') return;
  if (env.__koopSfx?.cue?.('note', .5, undefined, undefined, { own: true, rate: hz[index] / 262.4 })) return; // 녹음 칼림바 한 음(도)을 그 높이로
  try {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = 'triangle';
    o.frequency.value = hz[index];
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(.055, t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t + .48);
    o.connect(g); g.connect(ctx.destination);
    o.onended = () => { o.disconnect(); g.disconnect(); };
    o.start(t); o.stop(t + .5);
  } catch {} // The note names still work without Web Audio.
}

// The park centre has no sidewalk network. Meet in the open passage at
// world-static's peace-gate search pin, a little north of the arrival point.
export const gate = { lat:37.518302, lon:127.115351 };
export function parkArtist(npc, win, now) {
  return win?.place === 'bk:37.55395' && npc.anchors?.leisure?.label === '올림픽공원' &&
    win.at <= now && now - win.at < 7 * 86400000;
}

// Start only after the invitation actually won the on-screen bubble.
export function stepSong(actor, win, start, journal, sound = chime, clock = Date.now) {
  let finish = 0, still = 0, armed = false, walked = 0, radius = 0, pitch = 2, last = start;
  const notes = [];
  actor.gl = songOffer;
  actor.gm = actor.gw = start + 14;
  actor.wv = 1.5;
  function cancel() {
    if (actor.gm === start + 14) actor.gm = 0;
    if (actor.gw === start + 14) actor.gw = last + 3;
  }
  function step(t, dt, player, travel, visible) {
    const d = Math.hypot(actor.x - player.x, actor.z - player.z);
    if (actor.gm !== start + 14 || d > 7.5 || t >= start + 13 || t - last > .5) {
      cancel();
      return false;
    }
    if (!visible) {
      still = walked = 0;
      radius = d;
      return true;
    }
    last = t;
    if (finish) {
      if (t < finish) return true;
      actor.gl = '이 네 음으로 홍대 공연을 시작할게요!';
      actor.gm = t + 4;
      actor.gw = t + 90;
      actor.wv = 1.6;
      return false;
    }
    if (!armed) {
      still = travel < dt * .15 ? still + dt : 0;
      if (still < .85) return true;
      armed = true;
      radius = d;
      actor.gl = '네 걸음! 다가오면 높게, 멀어지면 낮게.';
      return true;
    }
    walked += travel;
    if (walked + 1e-9 < .7) return true;
    walked -= .7;
    pitch = Math.max(0, Math.min(4, pitch + (Math.abs(d - radius) < .12 ? 0 : d < radius ? 1 : -1)));
    radius = d;
    notes.push(pitch);
    if (notes.length % 2) actor.nodAt = t;
    actor.gl = phrase(notes) + ' _'.repeat(4 - notes.length);
    sound(pitch);
    if (notes.length === 4) {
      finish = t + .85;
      if (!journal.apply({type:'stepSong', id:actor.npc.uuid, ref:win.at, place:win.place, notes, at:clock()})) {
        cancel();
        return false;
      }
    }
    return true;
  }
  return { actor, step, cancel };
}
