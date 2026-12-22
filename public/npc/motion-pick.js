// Chooses recorded clips for a person. walk-style.js still decides the style (age, mood, Big Five, phone,
// weather); this turns that style into a clip, and gives everybody their own timing.
const h = (seed, k) => { let x = Math.imul((seed ^ k) >>> 0, 0x9e3779b1); x ^= x >>> 15; x = Math.imul(x, 0x85ebca6b); return ((x ^ x >>> 13) >>> 0) / 4294967296; };
const of = (list, u) => list[Math.min(list.length - 1, Math.floor(u * list.length))];

// every style name of walk-style.js has a clip; plain walkers are spread over four different people's gaits
export const WALK = { plain: ['plain', 'plain2', 'plain3', 'plain4'], reserved: ['reserved'], lively: ['lively'], brisk: ['brisk'], power: ['power'], pocket: ['pocket'], shuffle: ['shuffle', 'shuffle', 'shuffle', 'shuffle', 'old', 'old', 'old', 'old', 'old', 'stooped'], swagger: ['swagger'],
  kid: ['kid'], call: ['call', 'callR'], screen: ['screen'], stroll: ['stroll'], low: ['low'], heavy: ['heavy'], tired: ['tired'], behind: ['behind'] };
const STAND = { pocket: ['standPocket'], behind: ['standBehind'], call: ['standCall', 'standCallR'], screen: ['standScreen'], shuffle: ['standOld'], low: ['standLow'], tired: ['standLow', 'stand'], swagger: ['standProud', 'standHips'], reserved: ['standFolded', 'stand'] };

export function walkClip(style, { seed = 0, female = false, cane = 0, tipsy = false, running = 0, kid = false } = {}) {
  if (running) return kid ? 'runKid' : running > 3.6 ? 'sprint' : running > 2.8 ? 'run' : 'jog';
  if (cane) return cane < 0 ? 'caneL' : 'caneR';
  if (tipsy) return 'tipsy';
  const list = style === 'plain' && female ? [...WALK.plain, 'narrow'] : WALK[style] || WALK.plain;
  return of(list, h(seed, 0x51));
}
// `slot` counts up every time the person settles again (say every 10 to 20 s), so nobody keeps one pose for good.
export function standClip(style, { seed = 0, slot = 0, waiting = false, talking = 0, cane = 0 } = {}) {
  if (cane) return 'standCaneR';
  const holds = style === 'call' || style === 'screen';
  if (talking && !holds) return talking > 1 ? of(['talk', 'talk2'], h(seed, slot * 7 + 3)) : 'listen';
  const u = h(seed, slot * 13 + 5);
  if (STAND[style] && (holds || u < .7)) return of(STAND[style], h(seed, 0x51));
  if (waiting && u > .96) return 'peek'; // leaning out for the bus is a rare thing to do
  return waiting ? of(['stand', 'wait', 'standHips', 'look', 'standPocket', 'standFolded'], u / .96) : of(['stand', 'stand', 'wait', 'standPocket', 'standBehind'], u);
}
export function sitClip({ seed = 0, slot = 0, talking = 0, phone = false, back = false, skirt = false } = {}) {
  if (skirt === 'short') return talking > 1 ? 'sitTalk' : 'sit'; // skirt: true for one below the knee
  if (phone) return 'sitScreen';
  if (talking) return talking > 1 ? 'sitTalk' : 'sit';
  return of(back ? ['sit', 'sitBack', 'sitBack'] : skirt ? ['sit'] : ['sit', 'sit', 'sit', 'sitChin'], h(seed, slot * 13 + 9));
}
// Own starting point and own tempo (6% either way, for standing and sitting only: steps follow the ground),
// so two neighbours with the same clip drift apart instead of moving as one.
export const timing = seed => ({ phase: h(seed, 0x77), tempo: .94 + .12 * h(seed, 0x99) });
// If the person beside you already shows this clip, take the next slot. `near` holds the clips in use close by.
export function unlike(near, pick, slot = 0, tries = 4) { let c = pick(slot); for (let i = 1; i <= tries && near.has(c); i++) c = pick(slot + i); return c; }
