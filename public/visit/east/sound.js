// Sounds of the southern and eastern sights, made on the spot: skins, gongs, bells, water, a crowd. No recordings.
const ctx = () => { const c = globalThis.__koopAC; return globalThis.__koopSfx?.on && c?.state === 'running' ? c : null; };
let noise = null;
const hiss = c => { if (noise?.sampleRate === c.sampleRate) return noise; const b = noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
/** loudness at the player for something at (x, z) that is heard well within `near` metres */
export function heard(P, x, z, near = 18) { return 1 / (1 + (Math.hypot(P.x - x, P.z - z) / near) ** 2); }

function tone(c, { f, to = f, type = 'sine', gain, long, bend = .12, wait = 0 }) {
  const a = c.currentTime + wait, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, a); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, a + bend);
  g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(gain, a + .004); g.gain.exponentialRampToValueAtTime(.0002, a + long); o.connect(g).connect(c.destination); o.start(a); o.stop(a + long + .03); o.onended = () => g.disconnect();
}
function rush(c, { f, q = 1, type = 'bandpass', gain, long, rise = .005, wait = 0 }) {
  const a = c.currentTime + wait, s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss(c); s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q;
  g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(gain, a + rise); g.gain.exponentialRampToValueAtTime(.0002, a + long); s.connect(k).connect(g).connect(c.destination); s.start(a, Math.random() * .5); s.stop(a + long + .03); s.onended = () => g.disconnect();
}
const VOICE = {
  // the deep side and the bright side of the hourglass drum, the barrel drum, the small and the large gong
  janggu: (c, g, w) => { tone(c, { f: 150, to: 88, gain: g * .5, long: .4, wait: w }); rush(c, { f: 500, gain: g * .12, long: .05, wait: w }); },
  chae: (c, g, w) => { tone(c, { f: 420, to: 330, type: 'triangle', gain: g * .22, long: .09, wait: w }); rush(c, { f: 2600, q: 2, gain: g * .2, long: .05, wait: w }); },
  buk: (c, g, w) => { tone(c, { f: 110, to: 58, gain: g * .7, long: .7, wait: w }); rush(c, { f: 260, gain: g * .2, long: .07, wait: w }); },
  kkwaenggwari: (c, g, w) => { for (const [f, k] of [[1180, .1], [1870, .07], [2710, .05], [3990, .03]]) tone(c, { f, to: f * 1.012, type: 'square', gain: g * k * .5, long: .22, wait: w }); },
  jing: (c, g, w) => { for (const [f, k, l] of [[176, .34, 3.4], [353, .2, 2.6], [521, .1, 1.8], [747, .05, 1.1]]) tone(c, { f: f * .97, to: f, gain: g * k, long: l, bend: .5, wait: w }); },
  // wood on steel wire, water against a hull, a wave on the shore, sand
  wire: (c, g, w) => { tone(c, { f: 640, to: 520, type: 'triangle', gain: g * .16, long: .25, wait: w }); tone(c, { f: 1530, gain: g * .06, long: .4, wait: w }); rush(c, { f: 1900, q: 3, gain: g * .12, long: .12, wait: w }); },
  slosh: (c, g, w) => rush(c, { f: 420, q: .7, gain: g * .35, long: 1.1, rise: .25, wait: w }),
  surf: (c, g, w) => { rush(c, { f: 380, q: .5, gain: g * .5, long: 3.6, rise: 1.2, wait: w }); rush(c, { f: 2300, q: .4, gain: g * .16, long: 2.6, rise: 1.5, wait: w + .4 }); },
  // many voices at once; a shell that opens far away; the hum of a thousand propellers; a stamp or a slot of iron
  cheer: (c, g, w) => { for (const [f, k] of [[620, .4], [980, .3], [1500, .16]]) rush(c, { f, q: 2.2, gain: g * k, long: 2.8, rise: .35, wait: w + Math.random() * .1 }); },
  clap: (c, g, w) => { for (let i = 0; i < 14; i++) rush(c, { f: 1100 + Math.random() * 900, q: 1.5, gain: g * .13, long: .06, wait: w + Math.random() * 1.5 }); },
  shell: (c, g, w) => { tone(c, { f: 95, to: 38, gain: g * .7, long: .8, wait: w }); rush(c, { f: 700, q: .4, gain: g * .5, long: .9, wait: w }); for (let i = 0; i < 9; i++) rush(c, { f: 3200, q: 1, gain: g * .08, long: .05, wait: w + .5 + Math.random() }); },
  hum: (c, g, w) => { for (const f of [182, 196, 367]) tone(c, { f, to: f * 1.03, type: 'sawtooth', gain: g * .035, long: 2.6, bend: 2, wait: w }); },
  iron: (c, g, w) => { tone(c, { f: 310, to: 270, type: 'triangle', gain: g * .3, long: .35, wait: w }); tone(c, { f: 890, gain: g * .1, long: .5, wait: w }); },
  gear: (c, g, w) => { rush(c, { f: 160, q: 3, gain: g * .5, long: .5, rise: .1, wait: w }); tone(c, { f: 64, to: 60, type: 'sawtooth', gain: g * .1, long: .5, wait: w }); },
  // a hoof on turf
  hoof: (c, g, w) => { tone(c, { f: 170, to: 80, gain: g * .5, long: .08, bend: .05, wait: w }); rush(c, { f: 800, q: 1.2, gain: g * .22, long: .04, wait: w }); },
  bubble: (c, g, w) => { for (let i = 0; i < 4; i++) tone(c, { f: 260 + Math.random() * 200, to: 520 + Math.random() * 200, gain: g * .08, long: .07, bend: .06, wait: w + Math.random() * .5 }); },
};
export const VOICES = Object.keys(VOICE);
/** plays a voice; gain 0 to 1 as heard, wait in seconds */
export function sound(name, gain = .5, wait = 0) { const c = ctx(); if (!c || !(gain > .006)) return false; VOICE[name](c, Math.min(1, gain) * .8, wait); return true; }
