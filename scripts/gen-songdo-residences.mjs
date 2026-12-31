// See audit/regional-landmarks/songdo-waterfront.md. KR plans from
// OpenStreetMap contributors (ODbL). Local x and z are metres.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';
import { registerFiles } from './watermark-assets.mjs';
import { residence, skyline } from './lib/songdo/residences.mjs';
import { centralPark, parkTower } from './lib/songdo-central-park.mjs';

const read = path => JSON.parse(fs.readFileSync('public/' + path + '.json'));
const world = read('data/world-static'), catalog = read('data/landmarks-meta');
const trees = read('data/landmark-tree-clear'), names = read('i18n/en');
const { origin } = read('chunks/manifest');
const ll = (x, z) => [+(origin.lat - z / origin.kz).toFixed(7), +(origin.lon + x / origin.kx).toFixed(7)];
const towers = [
  // -62,38 #6
  {art: true, dir: 'north', x: -30564, z: 19264,
    plan: [[-18.8,-28.6],[-30.9,-11.9],[-13.4,0.8],[-18.2,32.8],[1.5,35.4],[5.5,7.5],[38.7,-2.7],[32.5,-22.6],[2.2,-13.3]]},
  // -62,38 #7
  {art: true, dir: 'south', x: -30540, z: 19341,
    plan: [[-16.5,-30.7],[-31.0,-15.0],[-11.6,2.9],[-17.2,34.1],[-0.4,36.8],[6.1,5.5],[38.0,-2.0],[33.6,-19.0],[3.4,-11.8]]},
  // -59,38 #28
  {art: false, dir: 'north', x: -29100, z: 19378,
    plan: [[-2.8,-32.1],[29.0,-4.2],[12.8,14.2],[16.6,17.6],[8.6,26.7],[-23.7,-1.7],[-17.0,-9.4],[-20.2,-12.3]]},
  // -59,38 #31
  {art: false, dir: 'west', x: -29255, z: 19463,
    plan: [[7.2,6.5],[16.4,15.5],[5.0,27.8],[-34.9,-8.8],[-11.7,-34.0],[18.7,-5.9]]},
  // -59,39 #1
  {art: false, dir: 'south', x: -29087, z: 19556,
    plan: [[11.1,-10.6],[17.9,-18.3],[26.9,-10.5],[-1.5,21.7],[-7.9,16.1],[-12.0,20.7],[-31.8,3.3],[-6.2,-25.8]]},
  // -58,38 #88
  {art: false, dir: 'east', x: -28923, z: 19468,
    plan: [[27.2,-3.8],[1.8,25.9],[-27.2,3.1],[-3.5,-24.3]]},
];

function put(list, value) {
  const i = list.findIndex(e => e.id === value.id);
  if (i < 0) list.push(value);
  else list[i] = value;
}

const files = [];
for (const tower of [...towers, ...centralPark]) {
  const { art, dir, x, z, plan, phase } = tower;
  const top = tower.top ?? (art ? 208 : 237);
  const id = 'songdo-' + (phase ? 'central-' + phase : art ? 'artwin' : 'first-world') + '-' + dir;
  const side = { north: '북측', south: '남측', east: '동측', west: '서측', middle: '중앙' }[dir];
  const district = phase ? '더샵 센트럴파크' : art ? '아트윈 푸르지오' : '더샵 퍼스트월드';
  const project = phase ? 'The Sharp Central Park ' + phase : art ? 'Artwin Prugio' : 'The Sharp First World';
  const name = '송도 ' + district + (phase ? ' ' + phase + '차 ' : ' ') + side + ' 타워';
  const title = 'Songdo ' + project + ' ' + dir[0].toUpperCase() + dir.slice(1) + ' Tower';
  const [lat, lon] = ll(x, z), glb = 'models/heroes/' + id + '.glb';
  const { b, d, finish } = phase ? parkTower(tower) : residence({ ...tower, top });
  const stats = await exportLeveled({ b, d, everyDevice: true, fineMargin: 82 }, id, { finish });
  files.push('public/' + glb);
  console.log(id, stats.full, stats.standard, stats.drawCalls, stats.bytes);
  put(catalog.meta, {
    id, r: 49, far: true, near: 2450, pre: 300, ev: 650, approxDims: true, approxFacade: true,
    emissiveNight: .94, glb, ry: 0, coll: [{ pts: plan, h: top }], yOff: 0,
  });
  const shapes = skyline({ ...tower, top });
  catalog.farShapes[id] = shapes;
  catalog.skyline.walls[id] = shapes.map((_, i) => i === shapes.length - 1 ? 10 : 2);
  put(world.heroLandmarks, {
    id, name, gu: '인천 연수구', lat, lon, h: top, exclusionRadius: 49,
    exclusionPoly: plan.map(([a, c]) => ll(x + a, z + c)), kr: 1, est: 1,
  });
  // Streamed 10 m tiles put the reclaimed ground under all twelve
  // footprints at 2.6 m even without the vector layer.
  world.landmarkDemY[id] = 2.6;
  const label = '지방 랜드마크 ' + name;
  const i = trees.circles.findIndex(a => a[3] === label);
  trees.circles[i < 0 ? trees.circles.length : i] = [lat, lon, 27, label];
  names[name] ??= title;
  fs.writeFileSync('contributions/assets/' + id + '.json', JSON.stringify({
    id, kind: 'landmark', name: title + ' (' + name + ')', files: [glb],
    license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)', author: 'yj-yu',
    ownWork: true, noBrands: true, aiAssisted: true, origin: [lon, lat],
    notes: 'Original geometry and window maps by scripts/gen-songdo-residences.mjs. ' +
      'Placement from OpenStreetMap contributors (ODbL). Heights and floors from ' +
      'https://ko.wikipedia.org/wiki/송도_' + district.replaceAll(' ', '_') +
      '. See audit/regional-landmarks/songdo-waterfront.md for differing counts. Estimated facade, lighting and ornament.',
  }, null, 2) + '\n');
}
registerFiles(files);
const text = (data, space) => JSON.stringify(data, (_, n) => Object.is(n, -0) ? '__NEG_ZERO__' : n, space)
  .replaceAll('"__NEG_ZERO__"', '-0');
fs.writeFileSync('public/data/world-static.json', text(world) + '\n');
fs.writeFileSync('public/data/landmark-tree-clear.json', text(trees, 2));
fs.writeFileSync('public/data/landmarks-meta.json', text(catalog));
fs.writeFileSync('public/i18n/en.json', text(names, 2) + '\n');
