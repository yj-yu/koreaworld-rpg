#!/usr/bin/env node
// Places finished Jeolla and Jeju landmark GLBs that had no site in the game, and applies
// small corrections to landmarks that are already placed. Safe to run again: same input, same bytes.
//   public/data/world-static.json       heroLandmarks (kr 1, est 1) and landmarkDemY
//   public/data/landmarks-meta.json     meta (one minified line, -0 kept)
//   public/data/landmark-tree-clear.json  one tree free circle per site
//   public/i18n/en.json                 English site names
//   node scripts/patches/place-honam-landmarks.mjs [--check]
//
// lat, lon  WGS84. demY is the ground from scripts/palaces/sample-dem.mjs, yOff sinks the base to the lowest corner.
// ry        yaw of model +Z. 0 is south, atan2(sin az, -cos az) for a front that faces true azimuth az.
// coll      [x0, x1, z0, z1, top, own yaw or null, underside], model metres.
// Every site is an estimate (est 1): no footing, bearing or grade here has been surveyed.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { iccWalk } from '../lib/jeju-icc-porch.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const box = (x, z, top) => [[-x, x, -z, z, top]];

export const HONAM_PLACEMENTS = [
  { id: 'damyang-namsanri-pagoda', lat: 35.319924, lon: 126.991802, demY: 52.49, ry: 0, r: 3, excl: 3, near: 600, yOff: -.29, h: 7,
    coll: box(1.91, 1.91, 7), gu: '담양', ko: '담양 남산리 오층석탑', en: 'Five-story Stone Pagoda in Namsan-ri, Damyang',
    evidence: 'KHS locator of the pagoda. Open field with no mapped building or road within 27 m. Square plan, bearing not needed.' },
  { id: 'gimje-geumsansa-flagpole-supports', lat: 35.722115, lon: 127.053057, demY: 134.58, ry: 1.186, r: 3, excl: 3, near: 600, yOff: -.29, h: 4.3,
    coll: box(1.96, 1.57, 4.33), gu: '김제', ko: '김제 금산사 당간지주', en: 'Flagpole Supports at Geumsansa Temple, Gimje',
    evidence: 'KHS locator, 23 m clear of the nearest mapped hall. The posts face each other north and south (AKS E0007800), set on the 22 degree grid of the mapped halls.' },
  { id: 'gokseong-gagokri-pagoda', lat: 35.2492608, lon: 127.1434779, demY: 172.55, ry: 0, r: 3, excl: 3, near: 600, yOff: -.74, h: 6.2,
    coll: box(1.67, 1.67, 6.2), gu: '곡성', ko: '곡성 가곡리 오층석탑', en: 'Five-story Stone Pagoda in Gagok-ri, Gokseong',
    evidence: 'KHS locator, and the county pin is 10 m away. Square plan, documented recesses on the south face.' },
  { id: 'gokseong-taeansa-gwangja-stupa', lat: 35.131163, lon: 127.386936, demY: 275.15, ry: 0, r: 2, excl: 2, near: 600, yOff: -.1, h: 2.8,
    coll: box(.89, .89, 2.8), gu: '곡성', ko: '곡성 태안사 광자대사탑', en: 'Stupa of Master Gwangja at Taeansa Temple, Gokseong',
    evidence: 'KHS locator, 16 m from the mapped temple approach. The county page pin is 1.3 km off and is not used. Octagonal plan.' },
  { id: 'gurye-hwaeomsa-gakhwangjeon-lantern', lat: 35.257153, lon: 127.497445, demY: 261.95, ry: 1.134, r: 3, excl: 2, near: 600, yOff: -.78, h: 6.4,
    coll: box(1.46, 1.46, 6.36), gu: '구례', ko: '구례 화엄사 각황전 앞 석등', en: 'Stone Lantern at Gakhwangjeon Hall of Hwaeomsa Temple, Gurye',
    evidence: 'KHS locator. It lies within 1 m of the centre line of the mapped Gakhwangjeon footprint, 22 m in front of the hall centre. An opening faces along that line (115 degrees).' },
  { id: 'hwasun-ssangbongsa-cheolgam-stupa', lat: 34.8882937, lon: 127.0592222, demY: 217.09, ry: 0, r: 2, excl: 2, near: 600, yOff: -.41, h: 2.3,
    coll: box(.8, .8, 2.3), gu: '화순', ko: '화순 쌍봉사 철감선사탑', en: 'Stupa of Master Cheolgam at Ssangbongsa Temple, Hwasun',
    evidence: 'KHS locator of the stupa, on the slope 118 m north-west of the mapped temple building. Octagonal plan.' },
  { id: 'iksan-mireuksa-west-flagpole-supports', lat: 36.011972, lon: 127.030453, demY: 48.2, ry: -.29, r: 2, excl: 3, near: 600, yOff: -.26, h: 4.6,
    coll: box(1.51, .99, 4.64), gu: '익산', ko: '익산 미륵사지 서편 당간지주', en: 'Western Flagpole Supports at Mireuksa Temple Site, Iksan',
    evidence: 'KHS locator, 4 m from the axis of the placed west pagoda and 49 m south of it. AKS E0019919: the posts face each other east and west, so the pair takes the yaw of the pagodas.' },
  { id: 'jangheung-borimsa-bojo-stupa', lat: 34.808499, lon: 126.89749, demY: 116.49, ry: 0, r: 2, excl: 2, near: 600, yOff: -.34, h: 4.1,
    coll: box(.94, .94, 4.1), gu: '장흥', ko: '장흥 보림사 보조선사탑', en: 'Stupa of Master Bojo at Borimsa Temple, Jangheung',
    evidence: 'KHS locator of the stupa, above the mapped halls on the north-east side of the temple. Octagonal plan, door side estimated.' },
  { id: 'jeju-biyangdo-lighthouse', lat: 33.4098528, lon: 126.2272078, demY: 96.17, ry: 0, r: 2, excl: 2, near: 600, yOff: -.23, h: 7,
    coll: [[-1, 1, -1, 1.04, 7.04]], gu: '제주', ko: '제주 비양도 등대', en: 'Biyangdo Lighthouse, Jeju',
    evidence: 'Centre of the round summit footprint in the building tiles, 4 m from the Admiralty Notice 13/2025 position (33 24.59 N, 126 13.63 E). Round tower, door side estimated.' },
  { id: 'jeju-chujado-lighthouse', lat: 33.955266, lon: 126.296661, demY: 122.33, ry: -2.512, r: 15, excl: 11, near: 657, yOff: -2.5, h: 21.5,
    coll: [[-7.6, 2.2, -8.7, -1, 5.8], [-7.6, -2.8, -1, 8.7, 5.8], [-10.13, 10.13, -10.25, 10.25, 10.95, null, 5.8], [3.4, 6.6, -5.6, -2.4, 21.45, null, 10.9]],
    gu: '제주', ko: '제주 추자도 등대', en: 'Chujado Lighthouse, Jeju',
    evidence: 'OSM way 1298753357, also in the building tiles: 20.3 x 20.5 m, the size of the model. The footprint gives the axes, the trail approach the front (324 degrees, estimated among four sides).' },
  { id: 'naju-old-nampyeong-station', lat: 35.0569408, lon: 126.8716902, demY: 40.37, ry: -.349, r: 9, excl: 8, near: 600, yOff: -.95, h: 5.8,
    coll: [[-7, 7, -3.1, 3.55, 5.83]], gu: '나주', ko: '나주 구 남평역', en: 'Old Nampyeong Station House, Naju',
    evidence: 'Mapped 20.5 x 9.5 m footprint beside the track, 11 m from the KHS pin. Its long side runs 110 degrees, the rails 108 to 110. The forecourt front faces away from the rails, 200 degrees.' },
  { id: 'namwon-old-seodo-station', lat: 35.4897618, lon: 127.3306659, demY: 116.63, ry: -.768, r: 10, excl: 9, near: 600, yOff: -.66, h: 4.6,
    coll: [[-7.87, 7.87, -2.6, 2.2, 4.55]], gu: '남원', ko: '남원 구 서도역', en: 'Old Seodo Station, Namwon',
    evidence: 'Mapped 15.5 m long footprint, 8 m from the Film Korea pin and 17 m from the abandoned Jeolla line, parallel to it within 4 degrees. The track side faces 224 degrees. The mapped depth is only 3.5 m.' },
  { id: 'seogwipo-marado-lighthouse', lat: 33.1165949, lon: 126.269474, demY: 32.26, ry: 0, r: 8, excl: 6, near: 784, yOff: -.82, h: 32,
    coll: [[-2.75, 2.75, -2.75, 2.75, 32]], gu: '서귀포', ko: '서귀포 마라도 등대', en: 'Marado Lighthouse, Seogwipo',
    evidence: 'Busan maritime office position (126 16 09.8 E, 33 07 00.0 N), moved 11 m into the open middle of the mapped curved building around it so the tower stands clear of its wall. Round tower.' },
  { id: 'sinan-gageodo-lighthouse', lat: 34.094707, lon: 125.099205, demY: 72.04, ry: .175, r: 3, excl: 3, near: 600, yOff: -.22, h: 7.8,
    coll: [[-1.21, 1.21, -1.21, 1.98, 7.79]], gu: '신안', ko: '신안 소흑산도 등대', en: 'Gageodo Lighthouse, Sinan',
    evidence: 'Round part of OSM way 744657174, also in the building tiles, 12 m from the KHS pin. The porch edge in the same outline faces 170 degrees.' },
  { id: 'sinan-hongdo-lighthouse', lat: 34.71144, lon: 125.20379, demY: 73.86, ry: 0, r: 4, excl: 4, near: 600, yOff: -1, h: 10.5,
    coll: [[-2, 2, -1.9, 2.76, 10.52]], gu: '신안', ko: '신안 홍도 등대', en: 'Hongdo Lighthouse, Sinan',
    evidence: 'OSM lighthouse node 10279523701, rounded to about 1 m. The ground agrees with the published 89 m light. Square tower, entrance side estimated.' },
  { id: 'suncheon-old-wonchang-station', lat: 34.8647515, lon: 127.4471687, demY: 4.94, ry: -1.823, r: 10, excl: 9, near: 600, yOff: -.62, h: 5.1,
    coll: [[-7.4, 7.2, -3.4, 3.4, 5.1], [-7.4, -.5, 3.4, 4.3, 4.2], [2.6, 7.2, 3.4, 5, 4], [1.6, 5, -4.2, -3.4, 3.3]],
    gu: '순천', ko: '순천 구 원창역사', en: 'Former Wonchang Station House, Suncheon',
    evidence: 'Main block of the mapped footprint, 13 x 7.5 m, 9 m west of the rails and parallel to them (14 degrees), 19 m from the KHS pin. Its southern wing towards the forecourt matches the annex. Front 284 degrees.' },
  { id: 'yeosu-odongdo-lighthouse', lat: 34.7442796, lon: 127.7676447, demY: 34.89, ry: -2.836, r: 9, excl: 8, near: 724, yOff: -1.17, h: 27,
    coll: [[-3.3, 3.3, -3.3, 3.3, 27], [-8.81, -3.3, -2.35, 2.35, 21.2], [-4.78, 4.78, -4.78, 4.78, 21.2, null, 17.7]],
    gu: '전남 여수시', ko: '여수 오동도 등대', en: 'Yeosu Odongdo Lighthouse',
    evidence: 'Centre of the round 8.2 m footprint mapped at 27 m high, the published tower height, 31 m from the city pin. Replaces a shared model 146 m away. The lift lobby facing the exhibition building (342 degrees) is estimated.' },
  { id: 'yeosu-baekyado-lighthouse', lat: 34.609083, lon: 127.654306, demY: 37.39, ry: 0, r: 5, excl: 4, near: 696, yOff: -.86, h: 24.7,
    coll: box(2.1, 2.1, 24.72), gu: '여수', ko: '여수 백야도 등대', en: 'Baekyado Lighthouse, Yeosu',
    evidence: 'Yeosu maritime office position to a tenth of a second, about 3 m (127 39 15.5 E, 34 36 32.7 N). Round tower, window side estimated.' },
  { id: 'yeosu-sorido-lighthouse', lat: 34.4114444, lon: 127.8007222, demY: 69.48, ry: -2.111, r: 4, excl: 3, near: 600, yOff: -1.5, h: 9.2,
    coll: [[-1.93, 1.93, -1.68, 2.32, 9.2]], gu: '여수', ko: '여수 소리도 등대', en: 'Sorido Lighthouse, Yeosu',
    evidence: 'OSM lighthouse node 10250073670, with a 2025 aerial photo filed 2 m from it. The maritime office figure is rounded and 220 m off. Entrance turned to the mapped access path, estimated.' },
];

// Corrections to landmarks that were already placed, with the evidence in `why`:
// { id: { why, meta, hero, demY, treeClear } }. null removes the key. demY sets landmarkDemY.
// An entry with `add: { name, gu, en }` is a new place: it starts from an empty landmark.
export const HONAM_OVERRIDES = JSON.parse(fs.readFileSync(new URL('./honam-overrides.json', import.meta.url), 'utf8'));

const REGION_EN = { 곡성: 'Gokseong' };
const NEG = '__NEG_ZERO__';
const load = file => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const keepNeg = (_, v) => Object.is(v, -0) ? NEG : v;
const text = (value, space, end) => JSON.stringify(value, keepNeg, space).replaceAll(`"${NEG}"`, '-0') + end;
const upsert = (list, item) => {
  const i = list.findIndex(v => v.id === item.id);
  if (i < 0) list.push(item); else list[i] = item;
};
const patch = (target, changes = {}) => {
  for (const [k, v] of Object.entries(changes)) if (v === null) delete target[k]; else target[k] = v;
};

export function buildHonamPatch(placements = HONAM_PLACEMENTS, overrides = HONAM_OVERRIDES) {
  const world = load('public/data/world-static.json'), catalog = load('public/data/landmarks-meta.json');
  const trees = load('public/data/landmark-tree-clear.json'), en = load('public/i18n/en.json');
  for (const p of placements) {
    const hero = { id: p.id, name: p.ko, gu: p.gu, lat: p.lat, lon: p.lon, h: p.h, exclusionRadius: p.excl, kr: 1, est: 1 };
    upsert(world.heroLandmarks, hero);
    world.landmarkDemY[p.id] = p.demY;
    upsert(catalog.meta, { id: p.id, r: p.r, far: false, near: p.near, pre: 300, ev: 600, approxDims: true,
      glb: `models/heroes/${p.id}.glb`, ry: p.ry, coll: p.coll, yOff: p.yOff });
    const tag = '지방 랜드마크 ' + p.ko, circle = [+p.lat.toFixed(6), +p.lon.toFixed(6), p.r + 3, tag];
    const at = trees.circles.findIndex(c => c[3] === tag);
    if (at < 0) trees.circles.push(circle); else trees.circles[at] = circle;
    en[p.ko] ??= p.en;
    en[p.gu] ??= REGION_EN[p.gu];
    if (!en[p.gu]) throw new Error('No English name for ' + p.gu);
  }
  for (const [id, { add }] of Object.entries(overrides)) if (add) {
    upsert(world.heroLandmarks, { id, name: add.name, gu: add.gu, kr: 1, est: 1 });
    upsert(catalog.meta, { id, far: false, near: 800, pre: 300, ev: 600, approxDims: true });
    en[add.name] ??= add.en;
    if (!en[add.gu]) throw new Error('No English name for ' + add.gu);
  }
  for (const [id, { meta, hero, demY, treeClear, clearings = [] }] of Object.entries(overrides)) {
    const m = catalog.meta.find(v => v.id === id), h = world.heroLandmarks.find(v => v.id === id);
    if (!m || !h) throw new Error('Override for a landmark that is not placed: ' + id);
    const was = h.name;
    patch(m, meta);
    // The override places the eight original masses. Restore the open east
    // approach from the same plan the ICC model uses, including its ramp.
    if (id === 'civic-jeju-icc') Object.assign(m, iccWalk(m));
    patch(h, hero);
    if (demY != null) world.landmarkDemY[id] = demY;
    // The clearing for street trees follows a landmark that moved or grew.
    // treeClear (metres) opens a wider forecourt where the forest would hide the front.
    const at = trees.circles.findIndex(c => c[3].endsWith(' ' + was) || c[3].endsWith(' ' + h.name));
    const tag = trees.circles[at]?.[3].replace(was, h.name) ?? '지방 랜드마크 ' + h.name;
    const circle = [+h.lat.toFixed(6), +h.lon.toFixed(6), treeClear ?? Math.ceil(m.r) + 3, tag];
    if (at < 0) trees.circles.push(circle); else trees.circles[at] = circle;
    // A spread out place opens further clearings: [lat, lon, metres].
    clearings.forEach((c, i) => {
      const more = `${tag} ${i + 2}`, k = trees.circles.findIndex(v => v[3] === more);
      if (k < 0) trees.circles.push([...c, more]); else trees.circles[k] = [...c, more];
    });
  }
  return {
    'public/data/world-static.json': text(world, undefined, '\n'),
    'public/data/landmarks-meta.json': text(catalog, undefined, ''),
    'public/data/landmark-tree-clear.json': text(trees, 2, fs.readFileSync(path.join(ROOT, 'public/data/landmark-tree-clear.json'), 'utf8').endsWith('\n') ? '\n' : ''),
    'public/i18n/en.json': text(en, 2, '\n'),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // An empty patch must give back every file byte for byte, so no unrelated line can move.
  for (const [file, out] of Object.entries(buildHonamPatch([], {})))
    if (out !== fs.readFileSync(path.join(ROOT, file), 'utf8')) throw new Error(file + ' would be reformatted');
  let changed = 0;
  for (const [file, out] of Object.entries(buildHonamPatch())) {
    if (out === fs.readFileSync(path.join(ROOT, file), 'utf8')) continue;
    changed++;
    if (process.argv.includes('--check')) console.log('would change', file);
    else { fs.writeFileSync(path.join(ROOT, file), out); console.log('wrote', file); }
  }
  console.log(`[honam] ${HONAM_PLACEMENTS.length} placed, ${Object.keys(HONAM_OVERRIDES).length} corrected, ${changed} files changed`);
}
