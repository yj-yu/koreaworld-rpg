// Read local assets using their production decoders. In particular, read the
// entire market index, independent of calendar ranking and UI pagination.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const categories = ['tourism', 'trails', 'bus', 'ferry', 'delivery'];

// Base journeys predate the area field. Use the departure district when a
// route crosses a boundary. Do not infer districts from English place labels.
const baseAreas = {
  buyeo: '충남 부여군', gochang: '전북 고창군', haman: '경남 함안군',
  uiseong: '경북 의성군', boeun: '충북 보은군', sunchang: '전북 순창군',
  yeongyang: '경북 영양군', gangjin: '전남 강진군', yecheon: '경북 예천군',
  damyang: '전남 담양군', yeongwol: '강원 영월군', goesan: '충북 괴산군',
  yangyang: '강원 양양군', danyang: '충북 단양군', muju: '전북 무주군',
  cheongsong: '경북 청송군', jinan: '전북 진안군', wando: '전남 완도군',
  namhae: '경남 남해군', chungju: '충북 충주시', yangpyeong: '경기 양평군',
  boseong: '전남 보성군', pyeongchang: '강원 평창군', haenam: '전남 해남군',
  jeju: '제주 서귀포시',
};

function areaOf(route, category) {
  if (route.area) return route.area;
  if (category === 'ferry') return '전남 여수시';
  if (route.id === 'bus-jeju-stone') return '제주 제주시';
  const area = baseAreas[route.id.split('-')[1]];
  if (!area) throw Error('Missing departure district: ' + route.id);
  return area;
}

export async function catalogue(root) {
  const module = name => import(pathToFileURL(resolve(root, 'public/journey/regional-pass', name + '.js')));
  const json = name => JSON.parse(readFileSync(resolve(root, 'public/data/regional-pass', name + '.json'), 'utf8'));
  const {readPack} = await module('heritage-pack');
  const {decodeTransit} = await module('transit-extra');
  const {decodePorts} = await module('port-extra');
  const {indexMarkets, asJourney} = await module('market-records');
  const {reach} = await module('progress');
  const extras = {
    tourism: readPack(json('heritage-tourism'), 'tourism'),
    trails: readPack(json('heritage-trails'), 'trails'),
    bus: decodeTransit(json('transit-bus')),
    ferry: decodePorts(json('port-yeosu')),
    delivery: indexMarkets(json('market-circuits')).rows.map(asJourney),
  };
  const routes = [];
  for (const category of categories) {
    const base = (await module(category)).routes;
    for (const route of [...base, ...extras[category]]) {
      routes.push({...route, category, area: areaOf(route, category)});
    }
  }
  return {routes, reach};
}
