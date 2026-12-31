import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readPack} from '../../public/journey/regional-pass/heritage-pack.js';
import {decodeTransit} from '../../public/journey/regional-pass/transit-extra.js';
import {decodePorts} from '../../public/journey/regional-pass/port-extra.js';
import {asJourney,indexMarkets} from '../../public/journey/regional-pass/market-records.js';
import {routes as heritage} from '../../public/journey/regional-pass/tourism.js';
import {routes as scenery} from '../../public/journey/regional-pass/trails.js';
import {routes as bus} from '../../public/journey/regional-pass/bus.js';
import {routes as ferry} from '../../public/journey/regional-pass/ferry.js';
import {routes as delivery} from '../../public/journey/regional-pass/delivery.js';
import {decodeAtlas,categoryFor} from '../../public/journey/regional-pass/atlas-index.js';

const directory = new URL('../../public/data/regional-pass/',import.meta.url);
const read = key=>JSON.parse(readFileSync(new URL(key+'.json',directory)));
const target = new URL('atlas.json',directory);

// Original routes predate the area field. These districts describe the
// starting stop. Multi-county trips do not grant multiple district stamps.
const legacy = new Map([
  ['buyeo',['충남 부여군','Buyeo, Chungnam']],
  ['gochang',['전북 고창군','Gochang, Jeonbuk']],
  ['haman',['경남 함안군','Haman, Gyeongnam']],
  ['uiseong',['경북 의성군','Uiseong, Gyeongbuk']],
  ['boeun',['충북 보은군','Boeun, Chungbuk']],
  ['sunchang',['전북 순창군','Sunchang, Jeonbuk']],
  ['yeongyang',['경북 영양군','Yeongyang, Gyeongbuk']],
  ['gangjin',['전남 강진군','Gangjin, Jeonnam']],
  ['yecheon',['경북 예천군','Yecheon, Gyeongbuk']],
  ['damyang',['전남 담양군','Damyang, Jeonnam']],
  ['yeongwol',['강원 영월군','Yeongwol, Gangwon']],
  ['goesan',['충북 괴산군','Goesan, Chungbuk']],
  ['yangyang',['강원 양양군','Yangyang, Gangwon']],
  ['danyang',['충북 단양군','Danyang, Chungbuk']],
  ['muju',['전북 무주군','Muju, Jeonbuk']],
  ['cheongsong',['경북 청송군','Cheongsong, Gyeongbuk']],
  ['jinan',['전북 진안군','Jinan, Jeonbuk']],
  ['wando',['전남 완도군','Wando, Jeonnam']],
  ['namhae',['경남 남해군','Namhae, Gyeongnam']],
  ['boseong',['전남 보성군','Boseong, Jeonnam']],
  ['pyeongchang',['강원 평창군','Pyeongchang, Gangwon']],
  ['haenam',['전남 해남군','Haenam, Jeonnam']],
  ['chungju',['충북 충주시','Chungju, Chungbuk']],
  ['yangpyeong',['경기 양평군','Yangpyeong, Gyeonggi']],
  ['jeju',['제주 제주시','Jeju, Jeju']],
  ['seogwipo',['제주 서귀포시','Seogwipo, Jeju']],
  ['yeosu',['전남 여수시','Yeosu, Jeonnam']],
]);

function areaFor(route) {
  if (route.area) {
    if (!route.areaEn) throw Error('No English area for '+route.id);
    if (route.id.startsWith('cargo-extra-')) {
      const [province,...name] = route.areaEn.split(' ');
      return [route.area,name.join(' ')+', '+province];
    }
    return [route.area,route.areaEn];
  }
  let [type,key] = route.id.split('-');
  if (type==='ferry') key = 'yeosu';
  if (key==='jeju' && route.id!=='bus-jeju-stone') key = 'seogwipo';
  if (!legacy.has(key)) throw Error('No district for '+route.id);
  return legacy.get(key);
}

export function sourceRoutes() {
  return [
    ...heritage,...scenery,...bus,...ferry,...delivery,
    ...readPack(read('heritage-tourism'),'tourism'),
    ...readPack(read('heritage-trails'),'trails'),
    ...decodeTransit(read('transit-bus')),
    ...decodePorts(read('port-yeosu')),
    ...indexMarkets(read('market-circuits')).rows.map(asJourney)
  ];
}

export function assemble(routes) {
  const groups = new Map();
  for (const route of routes) {
    const [area,en] = areaFor(route);
    if (!groups.has(area)) groups.set(area,[area,en,[]]);
    const [,,lat,lon] = route.stops[0];
    groups.get(area)[2].push([route.id,lat,lon,route.stops[0][0],route.stops[0][1]]);
  }
  const areas = [...groups.values()].sort(([a],[b])=>a<b?-1:a>b?1:0);
  for (const row of areas) {
    row[2].sort(([a],[b])=>a<b?-1:a>b?1:0);
    // Only repeated themes need a stop label to tell their choices apart.
    for (const ref of row[2]) {
      const category = categoryFor(ref[0]);
      if (!row[2].some(other=>other!==ref && categoryFor(other[0])===category)) ref.length=3;
    }
  }
  const document = {v:1,areas};
  decodeAtlas(document);
  return document;
}

// Coordinates are published to six decimals or fewer. Offset microdegrees
// fit into two seven-digit fields, well below Number.MAX_SAFE_INTEGER.
export function packAtlas(doc) {
  const groups = new Map();
  for (const [area,en,refs] of doc.areas) {
    const province = area.split(' ')[0];
    const region = en.split(', ').at(-1);
    if (!groups.has(province)) groups.set(province,[province,region,[]]);
    const group = groups.get(province);
    if (group[1]!==region) throw Error('Inconsistent province: '+en);
    const points = refs.map(([id,lat,lon,...names])=>{
      const y = Math.round(lat*1e6), x = Math.round(lon*1e6);
      if (y/1e6!==lat || x/1e6!==lon) throw Error('Coordinate precision: '+id);
      return [id,(y-33e6)*1e7+x-124e6,...names];
    });
    group[2].push([area.slice(province.length+1),en.slice(0,-region.length-2),points]);
  }
  const result = {v:2,groups:[...groups.values()]};
  if (JSON.stringify(decodeAtlas(result))!==JSON.stringify(decodeAtlas(doc))) {
    throw Error('Regional atlas round trip failed');
  }
  return result;
}

export function build(check) {
  const routes = sourceRoutes();
  const doc = assemble(routes);
  const text = JSON.stringify(packAtlas(doc))+'\n';
  const size = gzipSync(text).length;
  if (size>9000) throw Error('Regional atlas exceeds 9000 gzip bytes');
  if (check) {
    if (text!==readFileSync(target,'utf8').replaceAll('\r','')) throw Error('Rebuild the regional atlas');
  } else writeFileSync(target,text);
  return {routes:routes.length,areas:doc.areas.length,gzip:size};
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  console.log(build(process.argv.includes('--check')));
}
