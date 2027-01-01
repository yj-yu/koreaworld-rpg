// The night at a retreat: owls by season and the crackle of a fire, made on the spot. Crickets, cicadas and the stream are those of the street sounds.
// The scops owl (소쩍새) was heard from early April to the end of September by recorders in Seoraksan, Seocheon and Mudeungsan, where the eagle owl (수리부엉이) calls
// too (Choi and Ki, Korean Journal of Environment and Ecology 33(6), 2019).
// ESTIMATED: the months of the brown hawk owl (솔부엉이) and the tawny owl (올빼미); pitch, length and pauses of all calls, set after their usual description.
const SPRING = 95;
const AUTUMN = 273;

/** gain: how loud, notes: [start in seconds, hertz at the start and end, length], pause: seconds between two calls */
export const CALLS = {
  scops: { gain: .1, pause: [3, 6], notes: [[0, 1180, 1220, .13], [.27, 1330, 1240, .3]] },                       // 소쩍
  hawk: { gain: .1, pause: [2, 5], notes: [[0, 820, 940, .2], [.42, 820, 940, .2]] },                              // two soft hoots, repeated
  eagle: { gain: .16, pause: [9, 18], notes: [[0, 330, 300, .38], [.44, 290, 250, .55]] },                         // one deep call, far through the valley
  tawny: { gain: .12, pause: [10, 20], notes: [[0, 780, 800, .5], [1.3, 760, 780, .12], [1.55, 770, 820, .9]] },
};

/** Who may call on this day of the year at this hour, or nobody by day and in the rain */
export function callers({ day, dark, rain, hour }) {
  if (!dark || rain) return [];
  if (day >= SPRING && day <= AUTUMN) return hour > 4 && hour < 12 ? ['scops'] : ['scops', 'hawk'];
  return day < 80 || day > 320 ? ['eagle', 'tawny'] : ['eagle'];
}

/** The audio of the game while its sound is on */
export const context = () => {
  const c = globalThis.__koopAC;
  return globalThis.__koopSfx?.on && c?.state === 'running' ? c : null;
};

function call(c, name, loud, pan) {
  const side = c.createStereoPanner();
  side.pan.value = pan;
  const far = c.createBiquadFilter(); // leaves swallow the high notes
  far.type = 'lowpass';
  far.frequency.value = 2200;
  far.connect(side).connect(c.destination);
  const { gain, notes } = CALLS[name];
  let last = null;
  for (const [start, from, to, long] of notes) {
    const at = c.currentTime + .05 + start;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(from, at);
    o.frequency.linearRampToValueAtTime(to, at + long);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain * loud, at + long * .25);
    g.gain.linearRampToValueAtTime(0, at + long);
    o.connect(g).connect(far);
    o.start(at);
    o.stop(at + long + .02);
    last = o;
  }
  last.onended = () => side.disconnect();
}

let grit = null;
/** One snap of burning wood */
export function snap(c, loud) {
  if (grit?.sampleRate !== c.sampleRate) {
    grit = c.createBuffer(1, Math.floor(c.sampleRate * .06), c.sampleRate);
    const d = grit.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 7);
  }
  const s = c.createBufferSource();
  const g = c.createGain();
  s.buffer = grit;
  s.playbackRate.value = .6 + Math.random();
  g.gain.value = loud * (.03 + .09 * Math.random());
  s.connect(g).connect(c.destination);
  s.onended = () => g.disconnect();
  s.start();
}

export function createVoices() {
  let next = 0;
  const heard = { calls: 0 };
  return {
    heard,
    /** twice a second. fire: metres to the nearest burning fire bowl */
    tick(moment, fire, now = performance.now() / 1000) {
      const c = context();
      if (!c) return;
      if (fire < 14) for (let i = 0; i < 2; i++) if (Math.random() < .7) snap(c, 1 / (1 + (fire / 3) ** 2));
      const birds = callers(moment);
      if (!birds.length) { next = 0; return; }
      if (!next) next = now + 2 + Math.random() * 8;
      if (now < next) return;
      const name = birds[Math.floor(Math.random() * birds.length)];
      call(c, name, .35 + .65 * Math.random(), Math.random() * 1.6 - .8);
      heard.calls++;
      const [a, b] = CALLS[name].pause;
      next = now + a + Math.random() * (b - a);
    },
  };
}
