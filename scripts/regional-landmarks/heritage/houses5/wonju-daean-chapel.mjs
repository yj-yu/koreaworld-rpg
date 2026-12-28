// Daeanri chapel station of Heungeop church, Wonju (1900 to 1906): a long low Korean timber hall with white plaster between red brown bent
// logs, a plastered entrance box under its own small tiled roof at the north end, a cross on the ridge and a steel bell tower.
import { clipped, shrub, statue, terrace } from '../churches-east/parts-yard.mjs';
import { door } from '../modern-east/parts-openings.mjs';
import { arborvitae } from '../modern-east/parts-yard.mjs';
import { climb } from '../houses4/parts-mission.mjs';
import { platform, tiledRoof, tint, whiteHouse } from './parts-frame.mjs';
import { bellTower } from './parts-bell.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(140), b = k.b, WOOD = '#80492f', WHITE = '#eeece6', Y = .4, TOP = 2.85, X = 6.6, Z = 2.35, zc = -1.3, coll = [];
tint({ wood: WOOD, tip: '#c9a184', gable: '#b07a4c', soffit: '#d8cfc0', tile: '#2c3037', tileHi: '#555c66', ridge: '#24282e' });

// ---- hall, drawn with its ridge along x and turned: its front looks to the west side of the site ----
const h = k.at(0, zc, Math.PI / 2), px = [-6.6, -4.35, -2.15, .05, 2.25, 4.45, 6.6], pz = [-Z, 0, Z], win = { w: 1.2, h: .82, y: Y + 1.25, grid: [1, 1], bar: '#3d352f', wood: '#4a3528', glass: '#7f8a80' };
platform(h, -X - .5, X + .4, -Z - .55, Z + .55, Y - .08, { hex: '#a19a8c', top: '#aaa294', block: .7 }); coll.push([-Z - .55, Z + .55, zc - X - .4, zc + X + .5, Y - .08]);
whiteHouse(h, px, pz, Y, TOP, {
  front: [[win], [win], [{ ...win, lit: true }], [win], [win], [{ ...win, w: .8, h: .95 }]], back: [[{ ...win, w: .8, h: .95 }], [win], [{ ...win, lit: true }], [win], [win], [win]],
  right: [[{ ...win, w: .85, h: 1.05, wood: '#2f7a5c' }], [{ ...win, w: .8, h: .95 }]], left: [[], []],
}, { wood: WOOD, white: WHITE, rails: [Y + .5, Y + 1.18], wave: .07, thick: .11, post: .2, foot: [.18, '#d8d3c8'] });
tiledRoof(h, X, Z, TOP, { over: .92, rise: 1.95, split: .5, lift: .3 });

// ---- entrance box: white walls, a wide glazed door of dark timber, hip and gable roof across the ridge line ----
const z0 = zc + X, z1 = z0 + 2.55, w = 1.75, f = k.at(0, z1);
k.box(-w, w, -2.5, 2.72, z0, z1, WHITE, { skip: 'nbt', amt: .02 }); door(f, 0, 1.75, 2.05, { y: .34, n: 2, hex: '#5a3a28', glaze: .34, lit: true, rows: 3 });
for (const s of [-1, 1]) f.box(s * w - .06, s * w + .06, .2, 2.72, -.06, .03, '#dedad0', { skip: 'nb' });
tiledRoof(k.at(0, z0 + 1.05, Math.PI / 2), 1.5, w, 2.72, { over: .62, rise: 1.25, split: .42, lift: .2, rafters: .7, pitch: .4 });
// Cross of steel with rays, standing on the ridge just behind the entrance.
{
  const y = TOP + .12 + 1.95 + .2, z = z0 - 1.35, c = '#33343a'; k.box(-.04, .04, y, y + 1.7, z - .04, z + .04, c); k.box(-.5, .5, y + 1.06, y + 1.14, z - .035, z + .035, c, { skip: '' });
  for (const s of [-1, 1]) k.beam([-.26, y + 1.1 - s * .26, z], [.26, y + 1.1 + s * .26, z], .03, .03, c, { ends: 'both' });
}

// ---- terrace before the door, rounded towards the bell tower, with steps down to the yard on the west and north ----
const ROUND = [[-3, z0], ...Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (1 - i / 6); return [3 * Math.cos(a), z1 + .1 + 1.5 * Math.sin(a)]; }), [3, z0]];
terrace(k, ROUND, .3, { deep: 3, top: '#8f8a80', side: '#5f5a52', rim: '#a09a8f' }); coll.push({ pts: ROUND, h: .3 });
climb(b, coll, 0, z1 + 1.55, 2.2, .3, -.5, { n: 5, tread: .32, hex: '#a39d91', dark: '#7b756a' });

// ---- yard: bell tower, Virgin on the slope side, conifers, stacked timber and stools along the west wall ----
bellTower(k, -5.6, 10.2, 8.4, { foot: -1.2 }); coll.push([-6.4, -4.8, 9.4, 11, 8]);
statue(k, -5, 1.2, -.35, { h: 1.35, base: .7, w: .7 }); clipped(k, -5.2, -1.2, -.4, 2.6, { seed: 4 });
for (const [x, z, r] of [[-5.2, 3.2, .6], [-4.8, 4.4, .45], [-5.4, -3, .7], [-5, -5, .55], [4.9, -6.4, .7]]) shrub(k, x, z, -.35, r, { hex: x < 0 ? '#56713d' : '#48663a', seed: Math.round(z * 3) + 30 });
arborvitae(k, -7.4, 5.6, 9.5, { seed: 2, y: -.7, r: 1.35, clear: 1 }); arborvitae(k, -7.6, 1, 7.6, { seed: 5, y: -.8, r: 1.2, clear: .8 });
for (let i = 0; i < 7; i++) { const r = i % 3; h.beam([1.5 + r * .1, .1 + (i / 3 | 0) * .17, Z + .85 + r * .2], [4.3 - r * .13, .1 + (i / 3 | 0) * .17, Z + .85 + r * .2], .17, .15, '#8d7a63', { ends: 'both' }); }

coll.push([-Z, Z, zc - X, zc + X, 4.4], [-w, w, z0, z1, 3.6]);
await publish(k, {
  id: 'wonju-daean-chapel', place: 'wonju', record: '79-0001400000000-32', name: '원주 흥업성당 대안리공소', en: 'Daeanri Chapel Station of Heungeop Catholic Church, Wonju',
  ...anchor([37.3081, 127.880372], 0, [.2, 1], Math.PI - .012), town: false,
  footprint: [[-3.4, -9], [3.4, -9], [3.4, 9.4], [-3.4, 9.4]], coll,
  documented: 'Catholic chapel station in a Korean timber frame, built between 1900 and 1906 and consecrated in 1910, one storey, 73.92 m2, with a hall, a vestry and an entrance room (two bays were added in the 1950s, the windows are of 1986). It once had thatch, slate sheets followed in the 1970s, and the model shows the tiled roof of the later photographs. The bent logs in the white walls, the entrance box with its own roof, the rounded terrace, the cross on the ridge, the steel bell tower and the statue on the slope side follow the photographs of the record. Place, heading and size from the regional map.',
  estimated: 'that the entrance looks north (from the slope and the shadows of the photographs), the spacing of the bays, heights, the exact place of tower, statue and trees. The long flight of steps down the slope is left out.',
});
