// One mixer for the current visit. The game owns the context and its mute switch.
import { chamber, dripInterval, footing, waterAt, waterSources } from './acoustics.js';
import { sampleBank } from './samples.js';

const context = () => {
  const c = globalThis.__koopAC;
  return globalThis.__koopSfx?.on && !globalThis.document?.hidden && c?.state === 'running' ? c : null;
};

function position(c, output) {
  if (!c.createStereoPanner) return null;
  const p = c.createStereoPanner();
  p.connect(output);
  return p;
}

function runningWater(c, buffer) {
  const source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
  const stereo = position(c, c.destination);
  source.buffer = buffer;
  source.loop = true;
  filter.type = 'lowpass';
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(stereo || c.destination);
  source.start();
  let level = 0, cutoff = 0, pan = 0;
  return {
    adjust(target) {
      // Accumulate small changes against the last scheduled value. Always fade to zero.
      if (Math.abs(level - target.level) >= .001 || !!level !== !!target.level) gain.gain.setTargetAtTime(level = target.level, c.currentTime, .065);
      if (Math.abs(cutoff - target.cutoff) >= 10) filter.frequency.setTargetAtTime(cutoff = target.cutoff, c.currentTime, .08);
      if (stereo && Math.abs(pan - target.pan) >= .01) stereo.pan.setTargetAtTime(pan = target.pan, c.currentTime, .055);
    },
    stop() {
      source.stop();
      source.disconnect(); filter.disconnect(); gain.disconnect(); stereo?.disconnect();
    },
  };
}

function mixer(c, R, low) {
  const bank = sampleBank(c), playing = new Set(), falls = waterSources(R), target = {};
  let water, dry = 0, last = -1, angle = NaN;

  // Sources are single-use. Recycle only silent gain/pan pairs so overlapping
  // strikes keep their own position and volume until the echo ends.
  const idle = [];
  let releaseAt = 0;
  function release(voice) {
    voice.gain.disconnect();
    voice.stereo?.disconnect();
  }
  function trim() {
    while (idle.length) release(idle.pop());
  }
  function channel() {
    if (idle.length) return idle.pop();
    const gain = c.createGain(), stereo = low ? null : position(c, c.destination);
    gain.connect(stereo || c.destination);
    return { gain, stereo };
  }
  function play(kind, s, pan, volume, rate) {
    if (playing.size >= 5) return;
    const buffer = bank.get(kind, chamber(R, s));
    if (!buffer) return;
    const source = c.createBufferSource(), voice = channel(), { gain, stereo } = voice;
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    if (stereo) stereo.pan.value = pan;
    source.connect(gain);
    source.onended = () => {
      source.onended = null;
      playing.delete(source);
      source.disconnect();
      if (idle.length < 2) {
        idle.push(voice);
        releaseAt = c.currentTime + 1;
      } else release(voice);
    };
    playing.add(source);
    source.start();
  }

  return {
    c, play,
    startWater() {
      if (target.level && !water) {
        const loop = bank.get('water', 0);
        if (loop) {
          water = runningWater(c, loop);
          water.adjust(target);
        }
      }
    },
    listen(s, yaw) {
      if (idle.length && c.currentTime >= releaseAt) trim();
      // Reuse the loop across short gaps. Fade before releasing it on dry land.
      if (last !== s || angle !== yaw) {
        last = s; angle = yaw;
        waterAt(R, falls, s, yaw, target);
        bank.prepare(footing(R, s), chamber(R, s), target.level > 0);
        if (target.level) dry = 0;
        water?.adjust(target);
      }
      if (water && !target.level && ++dry >= 5) {
        water.stop();
        water = null;
      }
    },
    stop() {
      bank.stop();
      water?.stop();
      for (const source of playing) {
        source.stop();
        source.onended();
      }
      trim();
    },
  };
}

export function createCaveSound(R, low = false) {
  let mix, ended = false, poll = 0, wait = 1, path = 0, side = 1;
  function silence() {
    mix?.stop();
    mix = null;
    poll = path = 0;
    wait = 1;
  }
  // A hidden tab may stop ticking before control() can observe the change.
  const hidden = () => { if (globalThis.document?.hidden) silence(); };
  globalThis.document?.addEventListener?.('visibilitychange', hidden);
  return {
    step(dt, s, yaw = 0, distance = 0) {
      if (ended) return;
      const c = context();
      if (mix && c !== mix.c) silence();
      if (!c) return;
      mix ||= mixer(c, R, low);
      if ((poll -= dt) <= 0) {
        poll = low ? .2 : .1;
        mix.listen(s, yaw);
      }
      mix.startWater();
      if ((wait -= dt) <= 0) {
        wait = dripInterval(R, s, Math.random());
        mix.play('drop', s, Math.random() * 1.5 - .75, .074, .88 + .54 * Math.random());
      }
      // Only the movement made by control() counts, never a warp or a room rebase.
      if (distance > 0 && dt > 0) {
        const fast = distance > dt * 3;
        path += distance;
        const stride = fast ? .94 : .69;
        if (path >= stride) {
          path %= stride;
          side *= -1;
          mix.play(footing(R, s), s, side * .13, fast ? .17 : .12, 1 + .035 * side);
        }
      }
    },
    stop() {
      ended = true;
      globalThis.document?.removeEventListener?.('visibilitychange', hidden);
      silence();
    },
  };
}
