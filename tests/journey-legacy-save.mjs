// Small, independent v1 fixture. In particular, the city spot key includes
// the historical journey group, while rail stamps use a bare station name.
import assert from 'node:assert/strict';
import { CITY_DATA } from '../public/journey/city-data.js';
import { PHOTO_DATA } from '../public/journey/photo-data.js';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { VIEW_DATA } from '../public/journey/view-data.js';
import { VIEW_TOP } from '../public/journey/view-top.js';
import { createCityCore } from '../public/journey/city-core.js';
import { createPhotoCore } from '../public/journey/photo-core.js';
import { createRailCore } from '../public/journey/rail-core.js';
import { createViewCore } from '../public/journey/view-core.js';
import { createAlbum, scenicSpots, nearestScenic } from '../public/journey/scenic-core.js';
import { applyInPlace, decode, encode, merge } from '../public/journey/save-code.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';

// Previous rail coordinates, not current targets. A save must follow the
// station when its map point moves, even across the game's arrival radius.
const historic = [
  ['공주', '충남 공주시', 36.3748, 127.0983],
  ['진영', '경남 창원시', 35.3033, 128.72892],
  ['창원중앙', '경남 창원시', 35.242, 128.696],
  ['마산', '경남 창원시', 35.23642, 128.58075],
  ['만종', '강원 원주시', 37.3758, 127.878],
  ['진부', '강원 평창군', 37.645, 128.559],
  ['원주', '강원 원주시', 37.3197, 127.959],
  ['안동', '경북 안동시', 36.565, 128.712],
];
const sight = '경북 경주시/경주 첨성대', postcard = 's:' + sight;
const saved = {
  cities: { '경북 경주시': 1 },
  spots: { [sight]: 2 },
  photo: { '부산:영도 전망대': 3 },
  view: { '설악산 대청봉': 4 },
  album: { [postcard]: { p: '경주 첨성대', k: '🖼️', t: 5, l: 9, n: 2 } },
  post: { [postcard]: 2 },
  rail: {},
};
for (const [i, [name, city]] of historic.entries()) {
  saved.cities[city] ??= 10 + i;
  saved.spots[city + '/' + name + '역'] = 20 + i;
  saved.rail[name] = 30 + i;
}

const core = createCityCore(CITY_DATA, toWorld, {});
const photo = createPhotoCore(PHOTO_DATA, toWorld, core.saved);
const views = createViewCore(VIEW_DATA, toWorld, core.saved, VIEW_TOP);
const rail = createRailCore(RAIL_DATA, toWorld, core.saved);
const album = createAlbum(core.saved);
const scenes = scenicSpots(CITY_DATA.cities, toWorld, {
  projected: core.cities, skipCities: PHOTO_DATA.cities.map(c => c.id), avoid: [...photo.spots, ...views.views],
});
for (const key of ['id', 'name']) assert.equal(new Set(scenes.map(s => s[key])).size, scenes.length, key);
for (const s of scenes) assert.equal(nearestScenic(scenes, s.x, s.z), s, s.id);

// Import into a running game. Existing feature objects hold references to
// maps, so merely round-tripping the encoded bytes is insufficient.
for (const compress of [false, true]) {
  const { data, dropped } = await decode(await encode(saved, { compress }));
  assert.deepEqual(dropped, []);
  assert.deepEqual(data, saved);
  applyInPlace(core.saved, data);
  assert.equal(core.stampCount(), Object.keys(saved.cities).length);
  assert.equal(core.cities.reduce((sum, c) => sum + core.progress(c).got, 0), Object.keys(saved.spots).length);
  assert.equal(rail.progress().got, historic.length);
  assert.equal(views.progress().got, 1);
  assert.equal(photo.progress().got, 1);
  const oldPhoto = photo.spots.find(s => s.id === '부산:영도 전망대');
  assert.equal(photo.shoot(oldPhoto.x, oldPhoto.z, true, 100).stamped, null);
  const oldScene = scenes.find(s => s.id === sight);
  assert.ok(album.has(postcard));
  assert.equal(album.add(postcard, oldScene.name, '🖼️', 101).first, false);
  assert.equal(album.saved[postcard].n, 3);
  assert.equal(album.saved[postcard].t, 5);
  assert.equal(core.saved.post[postcard], 2);
}

const fresh = createRailCore(RAIL_DATA, toWorld, {});
for (const [name, city, lat, lon] of historic) {
  const station = rail.stations.find(s => s.name === name);
  const spot = core.cities.find(c => c.id === city).spots.find(s => s.name === name + '역');
  assert.equal(spot.id, city + '/' + name + '역');
  assert.deepEqual([spot.x, spot.z], [station.x, station.z], 'station and city stamp agree: ' + name);
  assert.equal(core.cityAt(station.x, station.z)?.id, city, 'saved journey group: ' + name);
  assert.equal(fresh.stamp(...toWorld(lat, lon), 102).stamped.some(s => s.name === name), false);
  assert.equal(rail.stamp(station.x, station.z, 103).stamped.length, 0, name);
  assert.equal(core.step(spot.x, spot.z, 104).found.some(s => s.id === spot.id), false);
  assert.equal(rail.saved[name], saved.rail[name]);
  assert.equal(core.saved.spots[spot.id], saved.spots[spot.id]);
}
for (const [name] of historic) {
  const station = fresh.stations.find(s => s.name === name);
  assert.deepEqual(fresh.stamp(station.x, station.z, 105).stamped.map(s => s.name), [name]);
}
const combined = merge({ cities: { '경기 동두천시': 150 }, rail: { '공주': 151 } }, saved);
assert.equal(combined.cities['경기 동두천시'], 150);
assert.deepEqual(combined.rail, saved.rail);
assert.deepEqual(combined.album, saved.album);
console.log(`[PASS] legacy journey saves: ${historic.length} relocated stations, ${scenes.length} distinct scenic destinations`);
