// Old Waegwan tunnel, Chilgok (1905): single track tunnel of the first Gyeongbu line. Horseshoe section 4.84 m wide and 3.15 m high, dark
// squared stone for the walls and red brick for the vault. The game cannot dig, so the bore lies on the slope under a grassed bank.
import { finish, source } from '../churches-east/parts-finish.mjs';
import { board } from '../churches-east/parts-yard.mjs';
import { ring, spandrel } from '../bridges/parts-arch.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { arborvitae, cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { bank } from '../works/parts-kiln.mjs';
import { extendSite, groundGrid, range, shifted } from '../works/parts-site.mjs';
import { causeway, lining, vaultLine } from './parts-tunnel.mjs';

const { abs, max, min } = Math, ry = -1.816, { lat, lon } = shifted(35.99957, 128.397877, -17, -4.1), G = groundGrid(lat, lon, ry, [-20, 20, -40, 28], 4);
const k = new Kit({ seed: 1905, rough: .93 }), R = 2.42, WALL = 1, RISE = 2.15, L = 10.5, F = 1.45, END = 23.4, coll = [], plat = [];
const GRANITE = ['#8b877c', '#7d796f', '#989387', '#726f67', '#8f8878'], BRICK = ['#9a4f3b', '#a65a44', '#8c4635', '#b0654d', '#7c4236', '#a1553f'];
const floor = z => F - z * .015, path = z => (z < 1.5 ? F : F - (z - 1.5) * .2);
// Crest of the bank: level over the bore, then falling back until the hill meets it. The portal wall has the same outline.
const TOP = F + 4.3, crest = z => TOP - max(0, -z - L - .5) * .14, profile = x => max(0, abs(x) - 3.7) * .72;

// ---- bore ----
lining(k, { r: R, wall: WALL, rise: RISE, L, floor, brick: BRICK, patch: t => t > .62 && t < .76 });
k.at(R * .93, -2.4, -Math.PI / 2, F + 1.05).poly([[-.75, .05, .12], [.75, .05, .12], [.75, .95, .3], [-.75, .95, .3]], '#8f854e'); // information panel on the vault
for (const z of [-3.6, -7.4]) k.box(1.2, 1.32, floor(z) + 2.72, floor(z) + 2.8, z - .5, z + .5, '#f2ead2', { bucket: 2, skip: '' });

// ---- portal: ring of stone voussoirs, a second ring of brick, squared stone up to a raking coping, buttresses beside the mouth ----
const f = k.at(0, 0), W = 9.6, high = x => TOP + .25 - profile(x), arch = { cx: 0, r: R, y: F + WALL, foot: F - .1, rise: RISE, t: .5, n: 19, block: .36 };
const inner = vaultLine({ r: R, wall: F + WALL, rise: RISE }, 24), outer = vaultLine({ r: R + .6, wall: F + WALL, rise: RISE + .6 }, 24); // mortar behind the rings
range(24, i => f.poly([inner[i], outer[i], outer[i + 1], inner[i + 1]].map(p => [...p, .004]), '#6b665c')); for (const s of [-1, 1]) f.box(min(s * R, s * (R + .6)), max(s * R, s * (R + .6)), F - .3, F + WALL, -.3, .004, '#6b665c', { skip: 'nb' });
ring(f, arch, { tones: ['#a09b8f', '#949084', '#aba597'], proud: .09, wild: .06, lip: .02 });
ring(f, { ...arch, r: R + .5, rise: RISE + .5, foot: F + WALL - .05, t: .24, n: 34 }, { tones: BRICK, proud: .06, wild: .02, gap: .02, lip: .02 });
spandrel(f, -W, W, x => G(x, 0) - .5, high, [{ ...arch, t: .74 }], { tones: GRANITE, mortar: '#5f5b52', style: 'squared', size: .62, row: .38, deep: -3 });
range(16, i => { const at = i / 16, x = u => -W + 2 * W * u, a = x(at), c = x(at + 1 / 16), m = (a + c) / 2; if (high(m) < G(m, 0) - .1) return; const t = [[a, high(a), 0], [c, high(c), 0]]; f.beam([t[0][0], t[0][1] + .08, -.12], [t[1][0], t[1][1] + .08, -.12], .62, .24, '#a39e92', { ends: 'both' }); });
for (const s of [-1, 1]) { const a = s * 3.62; f.box(a - .36, a + .36, -2, TOP - .15, 0, .34, '#89857a', { skip: 'nb', amt: .04 }); f.box(a - .44, a + .44, TOP - .15, TOP + .1, 0, .44, '#a39e92', { skip: 'n' }); for (let y = 0; y < TOP - .4; y += .42) f.box(a - .37, a + .37, y, y + .02, .34, .352, '#5f5b52', { skip: 'nb' }); }
f.box(-.62, .62, F + 3.98, F + 4.36, .02, .1, '#b1aca0', { skip: 'n' }); // blank stone above the crown

// ---- bank over the bore, running out into the hill ----
bank(k, [-12, 12, -32, -.3], (x, z) => crest(z) - profile(x), G, { nu: 24, nv: 22, tones: ['#66733f', '#7d7a4b', '#5c6a3c'], bury: .5 });
for (const [x, z, h] of [[-5.6, -4.2, 4.6], [5.4, -9.5, 5.2], [-3.2, -17.5, 4.2]]) cloudPine(k, x, z, h, { seed: h * 10 | 0, y: max(crest(z) - profile(x), G(x, z)) - .1 });
for (const [x, z, r] of [[-1.4, -1.6, .55], [1.9, -2.4, .7], [4.6, -3, .6], [-4.4, -8, .8], [2.6, -13, .9], [-6.8, -11.5, .7], [7.2, -5, .75], [.4, -7, .5]]) shrub(k, x, z, r, { y: max(crest(z) - profile(x), G(x, z)) - .08, hex: ['#55703a', '#6c8444', '#48622f'][(r * 20 | 0) % 3], seed: r * 90 | 0, sub: r > .7 ? 1 : 0 });

// ---- way in: the old track bed as a paved ramp on a low embankment, drain covers, kerbs, board, two evergreens ----
causeway(k, { w: 2.4, z0: 0, z1: END, top: path, ground: G });
for (const s of [-1, 1]) range(8, i => { const a = 1.5 + i * (END - 1.5) / 8, c = a + (END - 1.5) / 8 - .05; k.beam([s * 2.3, path(a) + .04, a], [s * 2.3, path(c) + .04, c], .18, .2, '#aeaa9f', { ends: 'both' }); });
for (const z of [6, 12, 18]) k.poly([[-.4, path(z + .5) + .012, z + .5], [.4, path(z + .5) + .012, z + .5], [.4, path(z) + .012, z], [-.4, path(z) + .012, z]], '#4c4b47');
board(k, -4.4, 13.4, G(-4.4, 13.4), .3); arborvitae(k, 6.4, 3.4, 4.2, { seed: 3, y: G(6.4, 3.4) }); arborvitae(k, -7, 4.2, 3.6, { seed: 8, y: G(-7, 4.2) });

// ---- collision: walls and end of the bore, its roof hanging free above the floor, the bank as low terraces one can climb ----
const slab = (x0, x1, z0, z1, h, low) => coll.push({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], h, ...(low && { low }) });
slab(-R, R, -L, 0, TOP, F + 3.2); slab(-R, R, -L - .6, -L, TOP);
for (const s of [-1, 1]) for (const [z0, z1] of [[-L - .6, 0], ...range(4, i => [-L - .6 - (i + 1) * 3.8, -L - .6 - i * 3.8])]) range(6, i => {
  const a = i ? 3.7 + (i - 1) * .75 : z1 === 0 ? R : 0, c = 3.7 + i * .75, h = crest((z0 + z1) / 2) - .54 * i; if (h > G(s * c, z1) + .2) slab(min(s * a, s * c), max(s * a, s * c), z0, z1, h);
});
const deck = (z0, z1, y0, y1) => plat.push({ pts: [[-R, z0], [R, z0], [R, z1], [-R, z1]], slope: [y0, 0, z0, 0, (y1 - y0) / (z1 - z0)] });
deck(-L, 0, floor(-L), F); deck(0, 1.5, F, F); deck(1.5, END, F, path(END));

const entry = await finish(k, { id: 'chilgok-waegwan-tunnel', name: '칠곡 구 왜관터널', en: 'Old Waegwan Tunnel, Chilgok', gu: '칠곡', enGu: 'Chilgok', lat, lon, ry, town: false, near: 1200, night: 1,
  footprint: [[-8.4, -27], [8.4, -27], [9, 1], [4.4, 3], [4.2, 23.8], [-4.2, 23.8], [-4.6, 3], [-9, 1]], coll,
  notes: `${source(285, '79/0002850000000/37')}: horseshoe tunnel of stone and red brick, opened in 1905 for the Gyeongbu line, 4.84 m wide, 3.15 m high and 70 to 80 m long. Width, height, the dark squared stone of the walls, the brick vault with its patch of stone, the concrete floor and the panel on the vault follow the record and its photograph. Estimated: the only photograph shows the inside, so the portal (stone ring, brick ring, coping, buttresses) is a plain one of its time and not a copy. The mouth is set beside the official point facing the old river bridge. The game cannot dig into the hill: the bore stands on the slope under a grassed bank, is reached by a ramp and ends in the dark after ${L} m; the rest of its length and the other mouth are left out.` });
extendSite(entry, { plat, roofs: true });
