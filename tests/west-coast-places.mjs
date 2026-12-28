// The hand built parts of four west coast beaches (public/props-ext/west-coast): decks clear of the ground, boats only in the season,
// straw shades off the large pieces, and the sand flats of the beaches between the mud flats round them.
import assert from 'node:assert/strict';
import { flatAt } from '../public/nature/tidal-flats.js';
import { buildAll, shapes } from '../public/props-ext/site-kit.js';
import { frames, freeOf, off } from '../public/props-ext/west-coast/kit.js';

const RealDate = Date;
const on = day => {
  const t = RealDate.parse(`${day}T12:00:00+09:00`);
  globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } };
};
const build = async (name, ground, streamer = {}) => {
  const { site } = await import(`../public/props-ext/west-coast/${name}.js`);
  return { site, K: buildAll(site, shapes(site.x, site.z), { ground, streamer }) };
};

// a line walked southwards has the sea, west, on its right
const [f] = frames([[126.5, 36.3], [126.5, 36.29]], 5);
assert.ok(f.nx < -.99 && Math.abs(f.nz) < .01);
assert.ok(off(f, 10)[0] < f.x);

// a house takes the place of a piece
const house = { pts: Float32Array.from([-5, -5, 5, -5, 5, 5, -5, 5]) };
const free = freeOf({ collider: { byChunk: new Map([['0,0', [house]]]) } }, [[0, 0]]);
assert.equal(free(0, 0), false);
assert.equal(free(6, 0, 2), false);
assert.equal(free(9, 0, 2), true);

// Eurwangni: banana boats and jet skis in summer only, the timber deck above the rocks and carrying
on('2026-08-01');
const summer = await build('eurwangni', () => 2);
const mark = summer.site.sign({ streamer: {} });
on('2026-12-01');
const winter = await build('eurwangni', () => 2);
assert.ok(summer.K.tris > winter.K.tris + 300);
assert.notEqual(mark, winter.site.sign({ streamer: {} }), 'built again when the season turns');
globalThis.Date = RealDate;
const decks = winter.K.solids.filter(s => s.walkableRoof);
assert.ok(decks.length > 80 && decks.every(s => s.top > 2.5 && s.top < 5));

// Daecheon: the rail stays well above the shore, whatever the ground does
const rough = (x, z) => 2 + 2 * Math.sin(x / 40) * Math.cos(z / 33);
const { K } = await build('daecheon', rough);
assert.ok(K.tris < 20000, `${K.tris} triangles`);
const piers = K.solids.filter(s => s.top > 6 && s.top < 20 && s.x1 - s.x0 < 2);
assert.ok(piers.length > 60);
for (const s of piers) assert.ok(s.top - rough((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2) > 3.5, `a pier of ${s.top} m`);

// Sand at Eurwangni inside the mud of Yeongjongdo; Mallipo and Byeonsan fall dry for some 250 m
const eur = flatAt(37.447, 126.370, 8);
assert.ok(eur.mud < .25 && eur.width < 400, JSON.stringify(eur));
assert.ok(flatAt(37.443, 126.40, 8).mud > .9);
for (const [lat, lon] of [[36.788, 126.140], [35.680, 126.528]]) {
  const { width, mud } = flatAt(lat, lon, 6);
  assert.ok(width > 200 && width < 300 && mud < .25, JSON.stringify({ width, mud }));
}
console.log('west coast places ok');
