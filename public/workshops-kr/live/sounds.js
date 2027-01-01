// What is heard at the crafts: the hammers of the smiths, the stick on the bark, the beater of the loom, the crackle of the kiln. Every blow is laid out half a second
// ahead from the loops of those who strike, so it falls with the tool that is seen to land.
// ESTIMATED: pitch and length of all sounds.
import { context, snap } from '../../retreats/live/voices.js';

const FAR = 60; // metres
/** partials: [hertz, share, seconds]; noise: share of a dull knock */
const BLOWS = {
  smith: { gain: .2, partials: [[1180, .6, .5], [2930, .5, .3], [4710, .3, .16]], noise: .5 },
  beater: { gain: .16, partials: [[150, 1, .09]], noise: 1 },
  weaver: { gain: .1, partials: [[320, .7, .06], [840, .3, .04]], noise: .8 },
};

let thud = null;
function knock(c) {
  if (thud?.sampleRate !== c.sampleRate) {
    thud = c.createBuffer(1, Math.floor(c.sampleRate * .05), c.sampleRate);
    const d = thud.getChannelData(0);
    let low = 0;
    for (let i = 0; i < d.length; i++) {
      low += (Math.random() * 2 - 1 - low) * .35;
      d[i] = low * Math.exp(-i / d.length * 6);
    }
  }
  const s = c.createBufferSource();
  s.buffer = thud;
  return s;
}

function blow(c, { gain, partials, noise }, loud, after) {
  const at = c.currentTime + Math.max(.01, after);
  const out = c.createGain();
  out.gain.value = gain * loud;
  out.connect(c.destination);
  for (const [hertz, share, long] of partials) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.value = hertz * (.985 + .03 * Math.random());
    g.gain.setValueAtTime(share, at);
    g.gain.exponentialRampToValueAtTime(.001, at + long);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + long);
  }
  const s = knock(c);
  const g = c.createGain();
  g.gain.value = noise;
  s.connect(g).connect(out);
  s.start(at);
  const last = Math.max(.05, ...partials.map(p => p[2]));
  setTimeout(() => out.disconnect(), (after + last + .2) * 1000);
}

export function createSounds(folk) {
  let until = 0;
  return {
    /** twice a second. fire: metres to the nearest kiln or hearth that burns */
    tick(x, z, fire) {
      const now = folk.seconds();
      // the first look, or one after a pause of the game: nothing is made up for
      if (until < now || until > now + 2) until = now;
      const from = until;
      until = now + .7;
      const c = context();
      if (!c) return;
      for (const { role, x: a, z: b, after } of folk.blows(from, until, now)) {
        const d = Math.hypot(a - x, b - z);
        if (d < FAR) blow(c, BLOWS[role], 1 / (1 + (d / 7) ** 2), after);
      }
      if (fire < 25) for (let i = 0; i < 3; i++) if (Math.random() < .6) snap(c, 1.4 / (1 + (fire / 5) ** 2));
    },
  };
}
