// Marine City in Busan. See audit/regional-landmarks/marine-city.md.
// Run node scripts/regional-landmarks/register-bespoke.mjs afterwards.
import fs from 'node:fs';
import { registerFiles } from './watermark-assets.mjs';
import { exportLeveled } from './lib/leveled-kit.mjs';
import { finishSite, farBox } from './lib/modern-kit.mjs';
import { towers, additions } from './lib/marine-city/sites.mjs';
import { tower } from './lib/marine-city/tower.mjs';
import { additional } from './lib/marine-city/additions.mjs';

const read = path => JSON.parse(fs.readFileSync('public/' + path + '.json'));
const world = read('data/world-static'), catalog = read('data/landmarks-meta');
const trees = read('data/landmark-tree-clear'), origin = read('chunks/manifest').origin;
const ll = (x, z) => [+(origin.lat - z / origin.kz).toFixed(7), +(origin.lon + x / origin.kx).toFixed(7)];
const put = (a, v) => {
  const i = a.findIndex(e => e.id === v.id);
  if (i < 0) a.push(v);
  else a[i] = v;
};
const gu = '부산 해운대구', enGu = 'Haeundae-gu, Busan';
const source = 'Original geometry and generated lighting by scripts/gen-marine-city.mjs. ' +
  'Plans derived from OpenStreetMap contributors (ODbL). Materials, crown details and occupancy are estimates. ';

for (const site of towers) {
  const { num, id, x, z, plan, dem, last, top, night } = site;
  const { b, d, coll, finish } = tower(site);
  const s = await exportLeveled({ b, d, everyDevice: true, fineMargin: 78 }, id, { finish });
  console.log(id, s.full, 'triangles, standard', s.standard, s.drawCalls, 'parts,', s.bytes, 'bytes');
  const sail = num < 100, hotel = num === 4;
  const name = hotel ? '파크 하얏트 부산' : '해운대 ' + (sail ? '아이파크 ' : '두산위브더제니스 ') + num + '동';
  const title = hotel ? 'Park Hyatt Busan' : 'Haeundae ' + (sail ? 'I Park Tower ' : 'Doosan We’ve the Zenith ') + num;
  const [lat, lon] = ll(x, z), glb = 'models/heroes/' + id + '.glb';
  put(world.heroLandmarks, { id, name, gu, lat, lon, h: top, exclusionRadius: 26,
    exclusionPoly: plan.map(([u, v]) => ll(x + u, z + v)), kr: 1, est: 1 });
  world.landmarkDemY[id] = dem;
  put(catalog.meta, { id, r: 48, far: true, near: 2450, pre: 300, ev: 650, approxDims: true, approxFacade: true,
    emissiveNight: night, glb, ry: 0, coll, yOff: 0 });
  const u = hotel ? 24 : 29, v = hotel ? 26 : 29;
  catalog.farShapes[id] = [
    ['f', 0, -4, 0, u, v, u, v, last + 4, 12, 0, sail ? 0x597a94 : 0x657e92],
    ['f', 0, last, 0, u, v, hotel ? 20 : sail ? 4 : 23, hotel ? 22 : sail ? 8 : 23, top - last, 12, 0, 0x839aac],
  ];
  catalog.skyline.walls[id] = [2, 10];
  const label = '지방 랜드마크 ' + name;
  const circle = trees.circles.findIndex(c => c[3] === label);
  trees.circles[circle < 0 ? trees.circles.length : circle] = [lat, lon, 32, label];
  const article = hotel ? '파크_하얏트_부산' : sail ? '해운대_아이파크' : '해운대_두산위브더제니스';
  const manifest = { id, kind: 'landmark', name: title + ' (' + name + ')', files: [glb],
    license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)', author: 'yj-yu',
    ownWork: true, noBrands: true, aiAssisted: true, origin: [lon, lat],
    notes: source + 'See https://ko.wikipedia.org/wiki/' + article + ' and the linked building survey.' };
  fs.writeFileSync('contributions/assets/' + id + '.json', JSON.stringify(manifest, null, 2) + '\n');
}
registerFiles(towers.map(({ id }) => 'public/models/heroes/' + id + '.glb'));

// The bare elevation raster puts a 47 m spike at the waterfront outside
// the resort. Constrain only the high samples. Heights in adjacent streets,
// coast classification, water, and the fallback overview remain untouched.
function seawall() {
  const nodes = [];
  for (const [z, left, right, rise] of [
    [650, 80, 230, 1], [660, 80, 230, 2], [670, 80, 240, 4], [680, 100, 250, 5],
    [690, 110, 250, 5], [700, 120, 250, 5], [710, 130, 250, 5], [720, 150, 250, 5],
    [730, 170, 240, 12], [730, 250, 250, 6],
  ]) {
    for (let x = left; x <= right; x += 10) nodes.push([191000 + x, 267000 + z, rise]);
  }
  // Test the fixed anchor beside the hotel, on dry land in both maps.
  nodes.unshift(...nodes.splice(nodes.findIndex(([x, z]) => x === 191210 && z === 267650), 1));
  return [{ needsDem: true, cutOnly: true, level: 3, nodes }];
}

function coverage({ kind, num }) {
  if (kind === 'xi') {
    const angle = -1.385;
    return {
      treeCircles: [[-3, -20, 19], [0, 2, 16], [8, 23, 18], [10, 39, 14]],
      farShapes: [
        farBox(8, -2, 77, 21, -4, 21.6, '#aaacaa', angle),
        farBox(9.85, -.65, 67.7, 15.3, 17.6, 138.6, '#6d91a8', angle),
        farBox(-18.9, .7, 9.5, 11.8, 156.2, 5.8, '#6092b3', angle),
        farBox(37.7, .7, 11.4, 11.8, 156.2, 5.8, '#6092b3', angle),
      ],
      tags: [6, 2, 10, 10],
      notes: '49 floors and 162 m from https://ko.wikipedia.org/wiki/마린시티자이. Estimated terrace heights.',
    };
  }
  if (kind === 'resort') {
    const angle = -.336;
    return {
      treeCircles: [[10, -17, 20], [-5, 5, 18], [-14, 20, 15]],
      farShapes: [
        farBox(-7.7, 10.85, 18.5, 44.5, -4, 121, '#9ab6c2', angle),
        farBox(8.43, -15, 16.9, 30, -4, 121, '#86a5b6', angle),
        farBox(-1, -5, 24, 10, 117, 5.7, '#487389', angle),
        farBox(8, -4, .38, .38, 122.7, 7.3, '#979ea1', angle),
      ],
      tags: [2, 2, 10, 0], pads: seawall(),
      notes: 'Roof and height estimated from KR, 32F restaurant from https://www.hanwharesort.co.kr/irsweb/resort3/resort/rs_intro.do?bp_cd=0801.',
    };
  }
  return {
    treeCircles: num === 7 ? [[13, -32, 24], [11, -7, 24], [-1, 17, 27], [-3, 43, 22]]
      : [[0, -17, 23], [-6, 3, 19], [-11, 24, 17], [-8, 38, 10]],
    notes: 'Estimated height and cantilever. Studio Libeskind project reference and survey in audit/regional-landmarks/marine-city.md.',
  };
}

for (const site of additions) {
  const { b, d, coll, finish } = additional(site);
  const { tags, notes, ...position } = coverage(site);
  if (tags) catalog.skyline.walls[site.id] = tags;
  await finishSite(b, {
    gu, enGu, id: site.id, name: site.name, en: site.en, lat: site.lat, lon: site.lon,
    h: site.top, footprint: site.plan, coll, demY: site.dem, preserveRelief: true, groundsByOutline: true, ...position,
    near: site.top > 100 ? 2100 : 1200, night: site.night, notes: source + notes,
  }, { d, finish });
}

const text = (data, space) => JSON.stringify(data, (_, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v, space)
  .replaceAll('"__NEG_ZERO__"', '-0');
fs.writeFileSync('public/data/world-static.json', text(world) + '\n');
fs.writeFileSync('public/data/landmark-tree-clear.json', text(trees, 2) + '\n');
fs.writeFileSync('public/data/landmarks-meta.json', text(catalog));
