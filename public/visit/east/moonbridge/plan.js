// Woryeonggyo in Andong: light on the bridge, the fountain, moon boats for hire. Pure.
//   Media art on Fridays, Saturdays and Sundays, eight works in about 25 minutes, from 20:00 in November to February and from 20:30 in March to
//   October (newsis.com NISX20261223_0003920313; release of the city of Andong, 24 December 2026). Fountain at weekends from April to October at
//   12:00, 14:00, 18:00 and 20:00, ten minutes each, from July to September on weekdays too (kbmaeil.com 202103220302376; metroseoul.co.kr
//   20230328500024). Moon boats for three at Gaemok-naru, 28,000 won for 30 minutes, weekdays 12 to 23, Saturday 11 to 24, Sunday 10 to 23
//   (mom-mom.net 6406ad0b). The bridge is 387 m long and 3.6 m wide.
//   Estimates: what the eight works show (the patterns here are invented), number and reach of the jets, where on the shore the landing is,
//   speed of the boats. An hour of the clock lasts 90 seconds for one who plays alone: 25 minutes of light are told in 96 seconds.
export const PRICE = 28000, HIRE = 150, WORKS = 8, WORK = 12, SHOW_SECONDS = WORKS * WORK, JET_SECONDS = 45;
const weekend = d => d.dow === 0 || d.dow === 6, art = d => d.dow === 0 || d.dow > 4, winter = d => d.m > 10 || d.m < 3;
export const LIGHT = [{ id: 'art', from: 20, to: 20.42, on: d => art(d) && winter(d) }, { id: 'art', from: 20.5, to: 20.92, on: d => art(d) && !winter(d) }];
export const FOUNTAIN = [12, 14, 18, 20].map(h => ({ id: 'jet' + h, from: h, to: h + 1 / 6, on: d => d.m > 3 && d.m < 11 && (weekend(d) || d.m > 6 && d.m < 10) }));
export const boatsOut = d => (d.dow === 6 ? d.h >= 11 : d.dow ? d.h >= 12 && d.h < 23 : d.h >= 10 && d.h < 23);

// ---- the line of the bridge as the model has it (scripts/lib/andong/wolyeonggyo.mjs): two bends, the pavilion in the middle. Metres from there
export const DECK = 8.6, HALF = 1.9;
const LINE = [[-72.7 - 104 * Math.cos(.2097), -53.7 - 104 * Math.sin(.2097)], [-72.7, -53.7], [71.6, 52.9], [71.6 + 40 * Math.cos(.1775), 52.9 + 40 * Math.sin(.1775)]];
const LEN = LINE.slice(1).map((p, i) => Math.hypot(p[0] - LINE[i][0], p[1] - LINE[i][1]));
export const LONG = LEN.reduce((a, b) => a + b);
/** u: metres from the western end, side: metres to the right of the way there -> [x, z, x and z of the way] */
export function along(u, side = 0) { let i = 0; while (i < 2 && u > LEN[i]) u -= LEN[i++]; const [a, b] = [LINE[i], LINE[i + 1]], dx = (b[0] - a[0]) / LEN[i], dz = (b[1] - a[1]) / LEN[i]; return [a[0] + dx * u - dz * side, a[1] + dz * u + dx * side, dx, dz]; }

// ---- the eight works: colour of a light at share s of the bridge, row r (0 water line, 1 rail), i its number. Returns [hex, strength]
const moon = [0xffe6a0, 0xfff6dc], deep = 0x1b3fa8, wave = (s, n, p = 0) => (1 + Math.sin(s * n * 6.283 + p)) / 2;
export const ART = [
  ['달이 뜨다', (s, r) => { const d = Math.abs(s - .5) * 9; return d < 1 ? [moon[r > .5 ? 1 : 0], 1.3 - d * .5] : [deep, .35]; }],
  ['별이 내리다', (s, r, i) => ((i * 7919) % 11 === 0 ? [0xffffff, 1.4] : [0x2a2f8a, .25])],
  ['물결', (s, r) => (wave(s, 7, r * 2) > .5 ? [0x35c4d8, .9] : [0x1450b0, .5])],
  ['연꽃', (s, r) => { const p = wave(s, 9); return p > .45 + r * .3 ? [0xf07ab0, 1] : [0x2f9a5a, .5]; }],
  ['단풍', (s, r, i) => [[0xe0452f, 0xf0902a, 0xf0c840][(i * 31 + Math.floor(s * 40)) % 3], .8]],
  ['눈 오는 밤', (s, r, i) => ((i * 131) % 5 === 0 ? [0xffffff, 1.2] : [0x7fa8d8, .3])],
  ['색동', s => [[0xe0452f, 0xf0c840, 0x35a860, 0x2f6fd0, 0xf4f4f0][Math.floor(s * 45) % 5], .85]],
  ['달빛', (s, r) => [moon[r > .5 ? 1 : 0], .7 + .4 * wave(s, 3)]],
];

// ---- a boat: goes where it is pointed, slowly; free(x, z): water wide enough there
export function createBoat(x, z, yaw) {
  const b = { x, z, yaw, v: 0, bump: 0, step(dt, want, speed, free) {
    const d = Math.atan2(Math.sin(want - b.yaw), Math.cos(want - b.yaw)); b.yaw += Math.max(-.55, Math.min(.55, d * 1.2)) * dt * (.4 + Math.abs(b.v)); b.v += (speed - b.v) * Math.min(1, dt * .8);
    const nx = b.x + Math.sin(b.yaw) * b.v * dt, nz = b.z + Math.cos(b.yaw) * b.v * dt; b.bump = Math.max(0, b.bump - dt);
    if (free(nx + Math.sin(b.yaw) * 1.7, nz + Math.cos(b.yaw) * 1.7)) { b.x = nx; b.z = nz; return ''; } b.v = 0; if (b.bump > 0) return ''; b.bump = 3; return 'bump';
  } };
  return b;
}
