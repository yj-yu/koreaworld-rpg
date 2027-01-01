// Put the station façades on the *same* lots as the shops, roof props and
// collision. Sites with verified heights use building-register values.
// See blender/station_facades.md for provenance and remaining estimates.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, decodeHLOD, encodeHLOD, BFLAG_GLASS } from '../src/chunk-format.js';
import { markFittedBlock } from './lib/skyline-lots.mjs';
import { monacoPlan } from './lib/monaco-plan.mjs';
import { heightAt } from './bake-props.mjs';

const edits = new Map();
const hash = b => createHash('sha256').update(b).digest('hex');
const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
function edit(name) {
  const text = read(name).toString();
  const data = JSON.parse(text);
  const save = () => JSON.stringify(data, (_, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v,
    text.startsWith('{\n') ? 2 : undefined).replaceAll('"__NEG_ZERO__"', '-0') + (text.endsWith('\n') ? '\n' : '');
  assert.ok(save() === text, 'Refusing to reformat ' + name);
  edits.set(name, save);
  return data;
}

const intersection = {
  id: 'gangnam-crossing', name: '강남역 사거리', gu: '서초구', inline: true,
  lat: 37.49795, lon: 127.0276, ry: .365, h: 102, r: 165,
  near: 600, pre: 270, ev: 600, far: false, hostChunk: [8, 15],
  approxFacade: true, approxDims: true, glb: 'models/heroes/gangnam-crossing.glb', coll: [],
};
const avenue = {
  ...intersection, id: 'gangnam-avenue', name: '강남역 북쪽 강남대로', gu: '강남구',
  lat: 37.49910, lon: 127.02761, h: 96, r: 116, hostChunk: [8, 14],
  glb: 'models/heroes/gangnam-avenue.glb', coll: [],
};
const south = {
  ...intersection, id: 'gangnam-south', name: '강남역 남쪽 강남대로', gu: '강남구',
  h: 102, r: 114, glb: 'models/heroes/gangnam-south.glb', coll: [],
};
const west = {
  ...intersection, id: 'gangnam-seocho', name: '강남대로 서초동', h: 110, r: 94,
  glb: 'models/heroes/gangnam-seocho.glb', coll: [],
};
const east = {
  ...intersection, id: 'gangnam-yeoksam', name: '강남대로 역삼동', gu: '강남구',
  h: 96, r: 80, hostChunk: [9, 15], glb: 'models/heroes/gangnam-yeoksam.glb', coll: [],
};
function stationBlock(name, title, h, r, tz = 15) {
  const id = 'gangnam-' + name;
  return { ...east, id, name:title, h, r, hostChunk:[9, tz], glb:'models/heroes/'+id+'.glb', coll:[] };
}
const cambridge = stationBlock('cambridge','테헤란로 캠브리지 강남빌딩 일대',92,78);
const central = stationBlock('central','강남역 센트럴 푸르지오 시티',74,42);
const teheran = stationBlock('teheran','테헤란로 역삼빌딩 일대',89,64);
const kb = stationBlock('kb','테헤란로 KB손해보험빌딩 일대',95,64,14);
const gukgiwon = stationBlock('gukgiwon','국기원사거리 서쪽',116,46,14);
const pagoda = {
  ...avenue, id: 'gangnam-pagoda', name: '강남대로 파고다타워 일대', gu: '서초구',
  glb: 'models/heroes/gangnam-pagoda.glb', h: 87, r: 108, coll: [],
};
const city = {
  ...avenue, id: 'gangnam-city', name: '강남대로 씨티빌딩 일대', gu: '강남구',
  glb: 'models/heroes/gangnam-city.glb', h: 59, r: 94, coll: [],
};
const starplex = {
  ...avenue, id: 'gangnam-starplex', name: '강남대로 스타플렉스 일대', gu: '강남구',
  glb: 'models/heroes/gangnam-starplex.glb', h: 81, r: 103, coll: [],
};
const yuhwa = {
  ...avenue, id: 'gangnam-yuhwa', name: '강남대로 유화빌딩 일대', gu: '서초구',
  glb: 'models/heroes/gangnam-yuhwa.glb', h: 80, r: 66, coll: [],
};
const monaco = {
  ...intersection, id: 'gangnam-monaco', name: '부띠크 모나코', h: 109, r: 44,
  glb: 'models/heroes/gangnam-monaco.glb', coll: [],
};
const greits = {
  ...intersection, id: 'gangnam-greits', name: '서초대로 강남빌딩과 그레이츠 강남', h: 90, r: 48,
  glb: 'models/heroes/gangnam-greits.glb', coll: [],
};
const westHosts = new Set([86, 87, 88, 89]);
const southHosts = new Set([33, 85, 106, 108, 110]);
const sources = new Map([
  // index, ring digest, original height in dm, optional replacement in dm
  [7, ['cb09fda44257b045', 1059]], // Boutique Monaco
  [38, ['55866799ab408223', 831]], // Gangnam Building
  [43, ['4fa054993621c5d3', 814]], // Greits Gangnam
  [21, ['8b491752a8e8eb99', 670]],
  [26, ['37f04d6ee7abe71e', 525]],
  [27, ['cef765164ab638b5', 43, 999]], // 343 Gangnam, Gangnam-daero 403
  [28, ['75f9563c12404c8f', 331]],
  [29, ['6406d705a40efff5', 751]],
  [30, ['8bcf1112b4114b71', 43, 778]], // AHN385, Gangnam-daero 385
  [32, ['2045555925fb6d53', 838]],
  [33, ['eb2a82c5677cb363', 981]], // Seocho Hyundai Tower
  [85, ['130e0b04482af091', 826]], // Hongwoo
  [86, ['129707539b19e510', 1022]], // DF Tower
  [87, ['a1356214fed7ff83', 1018]], // Dossie Bit I
  [88, ['ee3a7eafc5ee100a', 687]], // 363 Gangnam Tower
  [89, ['976c3c32250131fc', 898]], // Dossie Bit II
  [96, ['d7a1d63da13d883a', 406]],
  [97, ['c22c1e96b09ad9ee', 576]],
  [98, ['0771ae58ef0092a7', 533]],
  [99, ['5994cd38c883f8da', 635]], // A Tower
  [100, ['870aebf073aec03c', 622]], // Medi Tower
  [101, ['122c52888a05e869', 976]],
  [104, ['ef6ebce52004cfc9', 1433]], // Meritz Tower, Gangnam-daero 382
  [106, ['9013d5e17199d994', 102, 722]], // 8258, Gangnam-daero 376
  [108, ['510975f4ab0888c2', 518]], // Jun
  [110, ['babaa7b490e51eca', 258, 988]], // K-Square Gangnam 2, 98.79 m
  [109, ['8f822cfb8d650a42', 825]],
]);
const north = new Map([
  [29, ['294d8393796d8df4', 569]], // 대동빌딩
  [28, ['26239ae989e40e03', 802]], // 파고다타워
  [26, ['014b66aa4cf2132c', 314]], // 삼영빌딩
  [24, ['b0f084df0160bef1', 428]], // 한승빌딩
  [23, ['b115c284ab1870f7', 425]], // 효봉빌딩
  [21, ['dabb25e7d70694af', 341]], // 유창빌딩
  [321, ['4265cf20942b23c3', 179]], // 우신빌딩
  [318, ['cbeacd2ed5b37ce4', 196]], // 규정빌딩
  [257, ['0d0c99f778c23a32', 233]], // 창림빌딩
  [256, ['ff8c4b359247c5de', 144]], // 역삼빌딩
  [255, ['5b7db802e745ce48', 471]], // 씨티빌딩
  [254, ['ee80f1b97c1580f7', 277]], // 진우빌딩
  [252, ['d7b32b076c9f487c', 245, 398]], // 만이빌딩
  [251, ['9158ad0f8f98f4ab', 346]], // 에이비씨마트빌딩
  [250, ['5895415c1b04915b', 461]], // 점프밀라노
  [249, ['3d687e2cd359b37a', 700]], // 스타플렉스
  [248, ['5b2747e839ab818a', 288, 300]], // 흥국화재빌딩
  [19, ['64e4638830728991', 200]], // 강남대로 433
  [18, ['86337190acfecec9', 602]], // 주류성빌딩
  [16, ['20bc51b432efd203', 392]], // 대원빌딩
  [15, ['249750fb45ae3460', 591]], // 유화빌딩
  [14, ['19e61ac9666ec381', 698]], // 서산빌딩
  [101, ['8e4aff52505f30c1', 568, 946]], // DS Tower
  [102, ['3c715862ed8c6a62', 533, 946]], // Opus 407
  [322, ['1760f4eb887ca45a', 569]], // Gangnam-daero 408
  [323, ['012a9f8cbfd013dd', 822]], // Gangnam-daero 406
]);
// Fourth field marks a model estimate. Keep it separate from register heights.
const eastern = new Map([
  [170, ['49d70eb784f4c284', 350, null, true]], // 108
  [114, ['e3e66fc9aa6ed7fd', 402]], // 109
  [171, ['4f592004a4fbd14d', 836]], // 110
  [115, ['e954cb52f829cbe4', 334, null, true]], // 111
  [146, ['7d46a4b36c003a49', 708, 809]], // 114
  [158, ['e2281a51b5f8ef25', 490, null, true]], // 116
  [159, ['ec6fe34665472243', 490, null, true]], // 120
  [406, ['dc8a499b6bc8cafb', 665, null, true]], // Teheran-ro 4-gil 6
  [185, ['397828f31880a190', 901]], // Daeryung Gangnam Tower
  [186, ['8afbc6123c2b69cb', 189]], // Dongin
  [187, ['3d256e4e766a2ec9', 240]], // Gangnam-daero 370
  [189, ['3b2c1fa26430731c', 681]], // Fine Tower
  [407, ['9e65333d051586b0', 630, 855]], // Miwang
]);
const northeast = new Map([
  [348, ['faa319aafec4c58d', 836]], // 113
  [331, ['e6df8342a304e767', 663]], // 115
  [332, ['0eb214d24287ff4c', 858]], // 117
  [333, ['7d13257fcc260c7c', 120, 840, true]], // 119, unfinished concrete frame
  [322, ['65dd437d46004f83', 557]], // 121
]);
// Use distinct street numbers for lots with overlapping chunk indices.
const eastId = i => ({ 170:1108,114:1109,171:1110,115:1111,146:1114,158:1116,159:1120,406:1825,407:364 }[i] ?? i);
const eastOwner = i => i === 406 ? central : [146,158,159].includes(i) ? teheran : eastId(i)>1000 ? cambridge : east;
const northeastId = i => ({ 348:1113,331:1115,332:1117,333:1119,322:1121 }[i]);
const northId = i => ({ 101:411, 102:407, 29:415, 28:419, 26:421, 24:423, 23:651, 21:429 }[i] ?? i);
const northOwner = i =>
  [29,28,26,24,23,21].includes(i) ? pagoda :
  [321,318,257,256,255,254].includes(i) ? city :
  [252,251,250,249,248].includes(i) ? starplex :
  [19,18,16,15,14].includes(i) ? yuhwa : avenue;
const arch = edit('data/arch-map/index.json');
function checkLots(key, sources) {
  const chunk = 'c_' + key + '.bin', buf = read('chunks/' + chunk), oldHash = hash(buf);
  assert.equal(buf.toString('ascii', 0, 4), 'SEOU');
  const count = buf.readUInt16LE(10);
  for (let i = 0, p = 20; i < count; i++) {
    const end = p + 6 + 4 * buf.readUInt16LE(p + 4);
    if (sources.has(i)) {
      const [ring, from, to, estimated] = sources.get(i);
      assert.equal(hash(buf.subarray(p + 4, end)).slice(0, 16), ring, 'Site outline changed at ' + i);
      assert.ok([from, to].includes(buf.readUInt16LE(p)), 'Height changed at ' + i);
      if (to) buf.writeUInt16LE(to, p);
      if (estimated) buf[p + 2] |= 128;
      else if (to) {
        buf[p + 2] &= 127; // Height from the register. Keep the use code.
        buf[p + 3] |= BFLAG_GLASS;
      }
    }
    p = end;
  }
  // Preserve every archetype id and offset. No corrected site is instanced.
  const record = arch.chunks[chunk], digest = hash(buf);
  const path = 'data/arch-inst/' + key + '.bin';
  const inst = read(path);
  assert.equal(record.count, count);
  assert.equal(inst.length, 48 + inst.readUInt16LE(12)*28);
  assert.ok([oldHash, digest].includes(record.chunkSha256));
  assert.ok([oldHash, digest].includes(inst.toString('hex', 16, 48)));
  for (let i = 48; i < inst.length; i += 28) {
    assert.ok(!sources.has(inst.readUInt16LE(i+26)), 'New archetype on a fitted site');
  }
  record.chunkSha256 = digest;
  inst.write(digest, 16, 'hex');
  edits.set('chunks/' + chunk, () => buf);
  edits.set(path, () => inst);
  return decodeChunk(Uint8Array.from(buf).buffer).buildings;
}
const sections = [
  ['8,15', sources, i => i, i => i === 7 ? monaco : i === 38 || i === 43 ? greits : westHosts.has(i) ? west : southHosts.has(i) ? south : intersection],
  ['8,14', north, northId, northOwner],
  ['9,15', eastern, eastId, eastOwner],
  ['9,14', northeast, northeastId, i => i===333 || i===322 ? gukgiwon : kb],
];
const manifest = edit('chunks/manifest.json');
const { lat, lon, kx, kz } = manifest.origin;
const x0 = (intersection.lon - lon) * kx, z0 = (lat - intersection.lat) * kz;
const c = Math.cos(intersection.ry), s = Math.sin(intersection.ry);
for (const [site, x, z] of [[south, 0, 172], [west, -44, 308], [east, 46, 293],
  [pagoda, -40, -268], [city, 43, -227], [starplex, 45, -404], [yuhwa, -40, -424],
  [monaco, -271, -44], [greits, -272, 55],
  [cambridge, 152, 0], [central, 126, 83], [teheran, 255, 42], [kb, 240, -45], [gukgiwon, 324, -45]]) {
  site.lat = intersection.lat - (z*c-x*s)/kz;
  site.lon = intersection.lon + (x*c+z*s)/kx;
}

function plan(i, rows, center) {
  const { h, pts } = rows[i];
  const x0 = (center.lon - lon) * kx, z0 = (lat - center.lat) * kz;
  const base = heightAt(x0, z0);
  const n = pts.length / 2;
  let cx = 0, cz = 0, sum = 0, crest = -Infinity;
  const ring = [], street = [];
  for (let j = 0; j < n; j++) {
    const x = pts[2*j], z = pts[2*j+1], t = (j+1)%n * 2;
    const g = heightAt(x,z);
    sum += g;
    crest = Math.max(crest, g);
    cx += x / n;
    cz += z / n;
    ring.push([c*(x-x0)-s*(z-z0), s*(x-x0)+c*(z-z0)]);
    street.push(heightAt((x+pts[t])/2, (z+pts[t+1])/2)-base);
  }
  // Same roof plane as chunk-worker, even when the ground slopes.
  const roof = Math.max(Math.min(sum/n, heightAt(cx,cz)) + h, crest + 2.6);
  return { cx, cz, ring, street, h, top: roof - base };
}
const lots = {}, hosts = {}, owners = {}, parcels = {};
for (const [key, indices, alias, center] of sections) {
  const rows = checkLots(key.replace(',', '_'), indices);
  for (const i of indices.keys()) {
    const id = alias(i);
    assert.ok(!hosts[id], 'Repeated lot ' + id);
    hosts[id] = rows[i];
    parcels[id] = key + '#' + i;
    owners[id] = center(i);
    lots[id] = plan(i, rows, owners[id]);
  }
}

// Share the offset along each directed wall with the Blender doorway.
const approach = {1114:[13,.229], 1116:[4,.17], 1120:[4,.846]};
for (const [id,[edge,t]] of Object.entries(approach)) {
  const lot = lots[id], p = hosts[id].pts, i = 2*edge, j = (i+2)%p.length;
  const x = p[i]+(p[j]-p[i])*t, z = p[i+1]+(p[j+1]-p[i+1])*t;
  lot.door = {
    u:(.5-t)*Math.hypot(p[j]-p[i],p[j+1]-p[i+1]),
    g:heightAt(x,z)-heightAt((owners[id].lon-lon)*kx,(lat-owners[id].lat)*kz),
  };
}

// Retain the surveyed ground-floor units and the service kiosk behind 8258.
// Above the retail floors the new office plates are wider. The side return
// at 376 is estimated from OSM way 561457411, aligned to the mapped street.
// The replacement at 374 has a regular upper plate estimated from photos.
// The same outlines close the GLB soffits, aerial colliders and distant mass.
for (const [id, outline, sill] of [
  [106, [[27.3,176],[45.65,176],[45.65,164.7],[54,164.7],[54,191],[27.3,191]], 10.68],
  [110, [[29.7,201.5],[57.5,201.5],[57.5,227.1],[29.7,227.1]], 12.4],
]) {
  const site = lots[id], low = site.top - site.h + sill;
  const pts = outline.map(([x,z]) => [x,z-172]);
  site.upper = { ring: pts, low };
  south.coll.push({ pts, low, h: site.top });
}
// Fine Tower has a narrower entrance and a continuous glazed upper plate.
// The two stair runs sit parallel and perpendicular to the Dossie Bit II lot.
const fine = lots[189];
fine.upper = { ring: [[-16.8,-57.98],[19.33,-57.98],[19.33,-32.57],[-16.8,-32.57]],
  low: fine.top-fine.h+9.8 };
east.coll.push({ pts: fine.upper.ring, low: fine.upper.low, h: fine.top });
// The four arcade columns stand under the overhang, away from the doors.
for (const i of [1,5]) {
  const [x,z] = fine.ring[i], [x1,z1] = fine.ring[i+1];
  const dx = x1-x, dz = z1-z, span = Math.hypot(dx,dz);
  for (const t of [.15,.85]) {
    const cx = x+t*dx+2.32*dz/span, cz = z+t*dz-2.32*dx/span;
    const pts = [[-.32,-.32],[.32,-.32],[.32,.32],[-.32,.32]].map(([u,v]) =>
      [cx+(u*dx-v*dz)/span, cz+(u*dz+v*dx)/span]);
    east.coll.push({ pts, h:fine.upper.low });
  }
}
west.coll.push({ pts: [[15.42,54.52],[17.68,54.52],[17.68,64.14],[15.42,64.14]], h: lots[89].street[1]+4.29 },
  { pts: [[-10.51,47.18],[-7.87,47.18],[-7.87,54.71],[-10.51,54.71]], h: lots[89].street[5]+.89 });
// Fractions of the surveyed edges keep both wings aligned with the skewed
// lot. Feed Blender this source layout and the worker its world polygons.
lots[104].crown = {
  height:143.3, deck:119.8,
  pieces:[
    [.64,0,1,.69,119.8,140.91,[.049,.052,.064]],
    [0,.76,.61,1,119.8,140.91,[.045,.047,.055]],
    [0,0,1,1,140.91,143.3,[.39,.42,.44]],
  ],
};
lots[7].terraces = monacoPlan();
for (const {x,z,y,angle,w,d} of lots[7].terraces.walks) {
  const sn = Math.sin(angle), cs = Math.cos(angle);
  const pts = [[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v]) =>
    [x+(u*cs+v*sn)/2,z+(v*cs-u*sn)/2]);
  const height = lots[7].top-lots[7].h+y;
  monaco.coll.push({pts, low:height-.29, h:height+.02});
}
// Equipment rooms use estimated dimensions and positions in the street
// frame. Keep them inside each roof and away from the rooftop displays.
// x, z, width, depth, overall height above deck, including the fan housings.
const plant = {
  1108:[-23,50,8,8,3.42], 1109:[-1,-52,9,9,3.57], 1110:[-1,52,9,9,4.06], 1111:[24,-47,8,8,3.2],
  1113:[-38,-7,11,9,4.28], 1115:[-6,-5,10,7,4.02], 1117:[32,0,15,9,4.17],
  1119:[-13,-4,9,8,4.61], 1121:[21,-3,8,9,3.15],
  1114:[-35,7,14,9,4.26], 1116:[10,0,9,8,3.63], 1120:[40,-2,9,8,3.67],
  1825:[22,6,11,13,4.03],
  7:[-16.5,-2,10,12,3.82], 38:[-11,4,14,13,5.24], 43:[15,9,13,15,3.08],
  415:[0,61,8,8,3.63], 419:[-2,32,9,10,4.19], 421:[7,0,4.8,8,3.37],
  423:[-2,-26,8,11,3.53], 651:[0,-51,7,6,3.42], 429:[-1,-84,7,12,3.17],
  321:[-5,74,5,4,2.64], 318:[-9,57,4,7,2.63], 257:[-3,19,6,11,3.03],
  256:[2,-17,4,7,2.67], 255:[9,-46,10,8,4.12], 254:[-6,-72,5,8,3.14],
  252:[7,83,11,7,3.66], 251:[-4,66,5,5,3.12], 250:[9,34,14,10,4.05],
  249:[-1,-22,11,11,4.61], 248:[-6,-70,7,12,3.45],
  19:[1,43,6,6,2.83], 18:[-1,25,10,6,3.74], 16:[1,4,8,8,3.24],
  15:[-6,-18,8,9,3.92], 14:[0,-42,10,8,4.08],
  21:[-87,-49,11,8,4.1], 26:[-41,-115,9,7,3.55], 27:[-41,-79,10,6,3.91],
  28:[-51,-59,7,6,3.44], 29:[-45,65,10,8,4.12], 30:[-44,87,11,5,3.84],
  32:[-41,134,9,12,4.37], 33:[-41,-2,10,11,4.06], 85:[-38,45,9,8,3.74],
  86:[3,-49,8,13,4.35], 87:[1,-13,10,9,4.21], 88:[1,13,8,7,3.4], 89:[4,48,8,13,4.37],
  96:[46,-81.4,9,4,3.07], 97:[63,-59,7,5,3.16], 98:[89,-34,6,5,3.27],
  99:[106,-48,6,10,3.81], 100:[126,-41,9,7,3.53], 101:[81,46,11,9,4.24],
  106:[39,11,11,6,3.7], 108:[39,-5,5,6,3.28], 109:[50,78,13,9,4.06], 110:[46,42,10,9,4.27],
  185:[2,38,12,11,4.73], 186:[5,-10,6,4,2.82], 187:[4,-25,6,4,2.74],
  189:[3,-44,10,9,3.71], 322:[0,-14,12,9,4.02], 323:[-4,17,9,10,3.68],
  364:[-4,8,12,7,4.25], 407:[-85,-21,12,7,4.19], 411:[-83,-44,9,7,4.29],
};
for (const [id, dims] of Object.entries(plant)) {
  const lot = lots[id], [x,z,w,d,h] = dims;
  lot.plant = dims;
  const round = n => Math.round(n*1000)/1000;
  owners[id].coll.push([x-w/2,x+w/2,z-d/2,z+d/2,round(lot.top+h),null,round(lot.top)]);
}
// Roof displays and round cooling units also intercept landing feet.
// The screen offsets are in the street frame, with the long face on the west.
const roofShape = (id, h, pts) => owners[id].coll.push({
  pts, low: lots[id].top, h: lots[id].top + h,
});
roofShape(318,9.11,[[-12.8,49],[-12.7,65],[-12,66.4],[-11,66.72],[-7.72,66.72],
  [-7.72,65.6],[-10.85,65.6],[-10.85,48.39],[-7.72,48.39],[-7.72,47.27],[-11,47.27],[-12,47.6]]);
for (const z of [-49.97,-42.18]) {
  roofShape(255,2.34,Array.from({length:12}, (_,i)=>{
    const angle = i*Math.PI/6;
    return [Math.round((-1.83+2.19*Math.cos(angle))*100)/100,Math.round((z+2.19*Math.sin(angle))*100)/100];
  }));
}
// The crane is stationary. Its open lattice and sloping boom have
// conservative solid collision volumes, using the same poses as Blender.
const crane = lots[1119].crane = { x:-21.7, z:-4.8, yaw:.628, bearing:13.35,
  length:26.4, counter:8.44, slope:.329, depth:1.564 };
function cranePart(from,to,left,right,low,h) {
  const { x,z,yaw } = crane, c = Math.cos(yaw), s = Math.sin(yaw);
  const pts = [[from,left],[to,left],[to,right],[from,right]].map(([u,v]) => [
    +(x+u*c+v*s).toFixed(3), +(z-u*s+v*c).toFixed(3),
  ]);
  gukgiwon.coll.push({ pts,low:lots[1119].top+low,h:lots[1119].top+h });
}
cranePart(-.938,.938,-.938,.938,0,crane.bearing);
cranePart(-1.48,1.48,-1.46,2.49,crane.bearing-.43,crane.bearing+2.93);
cranePart(-crane.counter,-1.48,-1.07,1.07,crane.bearing-.855,crane.bearing+1.112);
for (let i=0; i<12; i++) {
  const a = crane.length*i/12, b = crane.length*(i+1)/12;
  cranePart(a,b,-.78,.78,crane.bearing+crane.slope*a,crane.bearing+crane.slope*b+crane.depth);
}
if (process.argv.includes('--plan')) {
  console.log(JSON.stringify(lots));
  process.exit(0);
}

// The original four columns identify a building for home and district
// lookups. The optional last two place walkers outside its modeled doors.
// These positions are estimates derived from the same directed edges used
// in Blender. Keep the centres and the order of existing records intact.
const entries = {
  1108:['영림빌딩',5], 1109:['강남제일빌딩',0], 1110:['캠브리지 강남빌딩',4], 1111:['대건빌딩',3],
  1113:['목화밀라트',0], 1114:['역삼빌딩 114',13], 1115:['서림빌딩',11], 1116:['동경빌딩',4],
  1117:['KB손해보험빌딩',1], 1119:['테헤란로 119 신축 현장',1], 1120:['상경빌딩',4],
  1121:['원빌딩',1], 1825:['강남역 센트럴 푸르지오 시티',0],
  7:['부띠크 모나코',6], 38:['강남빌딩',10], 43:['그레이츠 강남',4],
  415: ['대동빌딩',0], 419: ['파고다타워',15], 421: ['삼영빌딩',0],
  423: ['한승빌딩',0], 651: ['효봉빌딩',3], 429: ['유창빌딩',3],
  321: ['우신빌딩',4], 318: ['규정빌딩',4], 257: ['창림빌딩',1],
  256: ['역삼빌딩',8], 255: ['씨티빌딩',15], 254: ['진우빌딩',8],
  252: ['만이빌딩',4], 251: ['에이비씨마트빌딩',2], 250: ['점프밀라노',14],
  249: ['스타플렉스',1], 248: ['흥국화재빌딩',13],
  19: ['강남대로 433',0], 18: ['주류성빌딩',3], 16: ['대원빌딩',0],
  15: ['유화빌딩',1], 14: ['서산빌딩',3],
  21: ['아라타워',0], 26: ['통영빌딩',3], 27: ['343 GANGNAM',3], 28: ['몬테소리빌딩',4],
  29: ['대각빌딩',4], 30: ['AHN385',0], 32: ['두산베어스텔',3], 33: ['서초현대타워아파트',2],
  85: ['홍우빌딩',3], 96: ['시계탑빌딩',23], 97: ['이즈타워',1], 98: ['인춘재단빌딩',5],
  99: ['강남A타워',3], 100: ['메디타워',0], 101: ['미진프라자',2], 104: ['메리츠타워',2],
  106: ['강남8258빌딩',1], 108: ['준빌딩',1], 109: ['강남센터빌딩',10], 110: ['케이스퀘어 강남2',4],
  86: ['디에프타워',9], 87: ['대우도씨에빛',0], 88: ['363강남타워',4], 89: ['대우도씨에빛2',1],
  185: ['대륭강남타워',1], 186: ['동인빌딩',1], 187: ['강남대로 370',6], 189: ['화인타워',3],
  364: ['미왕빌딩',6],
  322: ['YBM강남센터',1], 323: ['글라스타워',1], 407: ['오퍼스407',3], 411: ['DS타워',7],
};
for (const [id,[label,edge]] of Object.entries(entries)) {
  const site = lots[id], p = hosts[id].pts, i = 2*edge, j = (i+2)%p.length;
  const dx = p[j]-p[i], dz = p[j+1]-p[i+1], step = 1.8/Math.hypot(dx,dz);
  const [face,t] = approach[id] || [edge,.5];
  assert.equal(edge,face);
  const px = Math.round(10*(p[i]+dx*t+dz*step))/10;
  const pz = Math.round(10*(p[i+1]+dz*t-dx*step))/10;
  // Reserve the approach to the modelled doors and steps in the street prop layers.
  site.porch = [px,pz,({ 7:3.38, 38:3.31, 43:3.82 })[id] || 2.55];
  const hits = manifest.namedBuildings.filter(([x,z]) => Math.hypot(x-site.cx,z-site.cz)<4);
  assert.ok(hits.length<=1);
  const row = hits[0] || [Math.round(site.cx),Math.round(site.cz)];
  assert.ok(!hits[0] || (id==='1115' && row[3]==='동원빌딩') || [label,'그레이츠 강남(GREITS GANGNAM)','동양화재 신사옥','강남센타','DF Tower(DF타워)','363강남빌딩'].includes(row[3]),id);
  row.splice(2,4,Math.round(site.h),label,px,pz);
  if (!hits[0]) manifest.namedBuildings.push(row);
}

// The detailed models supply their own rooftop equipment. The narrowed
// floors of the two open towers also use the lot's original level datum.
manifest.roofParts ??= {};
for (const [key, indices, alias] of sections) {
  const roofs = manifest.roofParts[key] ??= {};
  for (const i of indices.keys()) {
    const lot = lots[alias(i)];
    if (lot.plant) roofs[i] = { height:Math.round(lot.h*10)/10, fitted:true };
  }
}
// Bake all non-rectangular parts once. The live worker only extrudes them.
// The Meritz dimensions are fractions of the two skew lot axes.
const fitted = manifest.roofParts['8,15'];
const pt = v => Math.round(v*1000)/1000;
function meritzWing(a,b,c,d,low,high,tint) {
  const P = hosts[104].pts, mix = (a,b,t) => a+(b-a)*t;
  const vertex = (u,v) => [0,1].map(i=>pt(mix(mix(P[6+i],P[i],u),mix(P[4+i],P[2+i],u),v)));
  return [[...vertex(a,b),...vertex(c,b),...vertex(c,d),...vertex(a,d)], low, high, tint];
}
fitted[104] = {
  height:lots[104].crown.height, deck:lots[104].crown.deck, corners:4,
  pieces: lots[104].crown.pieces.map(part => meritzWing(...part)),
};
const {deck,step,slabs} = lots[7].terraces;
const mapPoint = ([x,z]) => [pt((monaco.lon-lon)*kx+c*x+s*z), pt((lat-monaco.lat)*kz-s*x+c*z)];
fitted[7] = {
  height: 105.9, deck, corners: 27,
  pieces: slabs.map(({i,j,ring}) => [ring.flatMap(mapPoint),pt(deck+i*step),pt(deck+j*step),[.12,.18,.21]]),
};

for (const [key, indices, alias] of sections) {
  for (const i of indices.keys()) manifest.roofParts[key][i].porch = lots[alias(i)].porch;
}

// Projection of the upper storey sign rail from each host wall, in cm.
// The first vertex of a directed edge is identical in shop and facade
// batches. Use the existing decimetre grid so flooring and names never
// depend on a nearest-building guess or on the time the GLB finishes.
const mounts = {
  1109: {0:46}, 1110: {5:29}, 1111: {3:74},
  1113: {3:106}, 1115: {16:12,18:36}, 1116: {2:32},
  1117: {11:80}, 1120: {4:75}, 1121: {5:12,9:34}, 1825: {1:71,4:20,5:20,6:20},
  7: { 15:86, 19:21, 20:13, 21:21, 23:21 },
  38: { 9:36, 15:33 }, 43: { 5:20 },
  321: { 4:35, 5:30 }, 318: { 4:26 }, 257: { 1:74 }, 255: { 19:39, 4:24 },
  415: { 7:21 }, 419: { 8:65, 27:45 }, 421: { 0:47 },
  423: { 6:41, 10:43 }, 429: { 1:21 },
  252: { 5:21, 6:39 }, 251: { 6:23 }, 250: { 4:30 }, 248: { 13:43 },
  19: { 0:60 }, 18: { 0:39 }, 16: { 0:35 }, 14: { 2:21 },
  26: { 1:69, 2:69, 3:55 }, 27: { 0:35, 1:31 }, 28: { 1:36 },
  29: { 5:27 }, 30: { 5:66 }, 32: { 0:19, 1:47, 2:19, 3:47 },
  85: { 1:23, 2:23, 3:23 },
  86: { 3:21, 15:35 }, 87: { 2:21, 6:24 }, 88: { 3:18, 4:21, 5:18 },
  89: { 1:21, 5:85 },
  96: { 12:43, 23:22 }, 97: { 1:68, 12:19, 13:19, 14:19, 16:19 },
  98: { 0:24, 1:21, 5:51, 7:37, 9:21 },
  99: { 2:23, 4:23 }, 100: { 0:63, 1:23, 2:23, 3:43 },
  101: { 2:30, 3:30, 5:30, 6:26, 7:66 }, 104: { 2:67 }, 106: { 1:39 },
  108: { 0:39, 1:60, 3:14 }, 109: { 10:45 }, 110: { 0:39, 1:39 },
  185: { 1:22 }, 187: { 5:43 }, 189: { 6:61 },
  323: { 1:68 },
};
// Shop fronts beside the fitted columns have their own projection. Lower
// the board just under the canopy where necessary. Values are cm from the
// original wall and below the original lintel. Keep the shop record and
// lookup point on the registered frontage.
const ground = {
  1109: {0:[166,0]}, 1110: {4:[39,0],5:[13,0]}, 1111: {3:[54,0],8:[33,0],10:[33,0]},
  1113: {1:[29,0],3:[29,0]}, 1115: {16:[12,0],18:[33,0]}, 1116: {2:[28,0],4:[91,0]},
  1117: {11:[101,0]}, 1120: {4:[108,58],8:[29,0]}, 1121: {5:[12,0],9:[30,0]},
  1825: {0:[71,0],1:[70,0],2:[29,0],3:[20,0],4:[20,0],5:[20,0],6:[20,0],8:[20,0],
         10:[20,0],13:[29,0]},
  7: { 6:[39,0], 15:[62,0], 19:[61,0], 20:[61,0], 21:[62,0], 22:[38,0], 23:[27,0] },
  15: { 0:[0,15], 1:[0,15], 2:[0,15], 3:[0,29] }, 16: { 0:[0,56] },
  18: { 3:[68,15] }, 19: { 0:[0,42], 4:[0,15] },
  29: { 4:[30,0] }, 38: { 9:[40,0], 11:[24,0], 14:[24,0], 15:[37,0] },
  43: { 2:[24,0], 5:[24,0] }, 86: { 9:[0,15] }, 87: { 0:[0,15] },
  89: { 5:[100,0] }, 96: { 12:[0,15] }, 110: { 3:[29,0] },
  189: { 2:[182,0] },
  248: { 2:[0,15], 13:[0,29] }, 250: { 14:[169,0], 24:[0,15] },
  252: { 2:[0,15], 3:[0,15], 5:[0,15], 6:[6,15] }, 254: { 1:[0,15] },
  255: { 15:[0,42] }, 256: { 8:[50,56] }, 257: { 1:[47,42] },
  318: { 4:[52,15] }, 321: { 4:[0,56], 5:[0,15] },
  419: { 8:[0,15], 15:[49,56], 27:[52,0] }, 421: { 0:[0,15] },
  423: { 0:[43,29] }, 429: { 3:[0,15] },
};
// The side of a projecting sign can hit a corner column that misses the
// flat board on the same wall. Use the outer face of that column in cm.
// Where a canopy crosses the stack, give its lower and upper limits in
// cm above the ground-floor lintel. Other storeys keep their spacing.
const blades = {
  7: {19:[45],20:[45],21:[45]}, 29: {5:[48]}, 43: {5:[43]},
  87: {2:[39]}, 89: {1:[35]}, 96: {26:[43]}, 99: {4:[38]}, 100: {1:[30]},
  108: {0:[39,620,659]}, 185: {1:[38]}, 250: {4:[37]}, 318: {4:[39]},
  421: {0:[48,0,147]}, 1111: {3:[74,0,55]}, 1116: {2:[58]},
};
manifest.signMountCm ??= {};
for (const [key, indices, alias] of sections) {
  // Both the station and the office towers use 9,14. Refresh the mounts
  // owned by station walls, leaving the other buildings in the tile alone.
  const previous = manifest.signMountCm[key] ?? {};
  const rows = manifest.signMountCm[key] = {};
  const owned = new Set();
  for (const i of indices.keys()) {
    const p = hosts[alias(i)].pts;
    const wall = edge => Math.round(p[2*edge]*10) + ',' + Math.round(p[2*edge+1]*10);
    for (let j = 0; j < p.length / 2; j++) owned.add(wall(j));
    const upper = mounts[alias(i)] || {}, shops = ground[alias(i)] || {};
    const projecting = blades[alias(i)] || {};
    for (const edge of Object.keys({...upper,...shops,...projecting})) {
      const id = wall(edge);
      assert.ok(!(id in rows) && !id.includes('NaN'));
      if (projecting[edge]) {
        const [front = 0, drop = 0] = shops[edge] || [];
        rows[id] = [upper[edge] ?? null, front, drop, 0, projecting[edge]];
      } else rows[id] = shops[edge] ? [upper[edge] || 0,...shops[edge]] : upper[edge];
    }
  }
  for (const [id, cm] of Object.entries(previous)) if (!owned.has(id)) rows[id] = cm;
}

const skyline = read('chunks/hlod.bin');
const blocks = decodeHLOD(Uint8Array.from(skyline).buffer);
assert.ok(skyline.equals(Buffer.from(encodeHLOD(blocks))), 'HLOD layout changed');
assert.equal(blocks.length, manifest.hlod.blocks);
for (const [i, previous] of [[1114,708], [27,473], [364,630], [407,533], [411,568]]) {
  const { cx, cz, h } = lots[i];
  const hits = blocks.filter(b => Math.hypot(b.cx - cx, b.cz - cz) < 6);
  assert.equal(hits.length, 1);
  assert.ok([previous, Math.round(h*10)].includes(Math.round(hits[0].h * 10)));
  hits[0].h = h;
}
for (const i of [30, 106, 110, 1119]) {
  const site = lots[i];
  const ring = site.upper?.ring ?? site.ring;
  const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
  const x = (Math.max(...xs) + Math.min(...xs)) / 2;
  const z = (Math.max(...zs) + Math.min(...zs)) / 2;
  const cx = (owners[i].lon-lon)*kx + c*x + s*z, cz = (lat-owners[i].lat)*kz - s*x + c*z;
  markFittedBlock(manifest.hlod, blocks, parcels[i], hosts[i], cx, cz);
  const hits = blocks.filter(b => Math.hypot(b.cx - cx, b.cz - cz) < 6);
  if (!hits.length) {
    blocks.push({ cx, cz, h: site.h, kind: 3,
      w: Math.max(...xs) - Math.min(...xs), d: Math.max(...zs) - Math.min(...zs),
      r: 114, g: 135, b: 147, yaw: -intersection.ry });
  } else {
    assert.equal(hits.length, 1);
    assert.equal(Math.round(hits[0].h * 10), Math.round(site.h * 10));
  }
}
const lod = Buffer.from(encodeHLOD(blocks));
manifest.hlod.blocks = manifest.stats.hlodBlocks = blocks.length;
manifest.hlod.bytes = manifest.stats.hlodBytes = lod.length;
manifest.stats.initialBootBytes = manifest.stats.initial3x3Bytes + manifest.stats.initialTerrainBytes + lod.length;
edits.set('chunks/hlod.bin', () => lod);

const meta = edit('data/landmarks-meta.json'), world = edit('data/world-static.json');
for (const site of [intersection, avenue, south, west, east, pagoda, city, starplex, yuhwa, monaco, greits,
  cambridge, central, teheran, kb, gukgiwon]) {
  assert.ok(!world.heroLandmarks.some(m => m.id === site.id));
  const existing = meta.meta.filter(m => m.id === site.id);
  assert.ok(existing.length <= 1 && (!existing.length || existing[0].glb === site.glb));
  if (existing.length) Object.assign(existing[0], site);
  else meta.meta.push(site);
  world.landmarkDemY[site.id] = heightAt((site.lon-lon)*kx, (lat-site.lat)*kz);
}
for (const m of meta.meta) {
  if (['ez-tower', 'ara-tower', 'meritz-tower'].includes(m.id)) m.hostChunk = [8, 15];
  if (m.id === 'pagoda-tower') m.hostChunk = [8, 14];
}
// The rectangular labels float beyond the diagonal and
// convex edges. Their Korean names now sit on the model's actual faces.
const names = edit('data/tower-names.json');
for (let i = names.length - 1; i >= 0; i--) {
  const [x, z, , , , , , title] = names[i];
  const id = { 'KB손해보험 본사':1117, '캠브리지빌딩':1110, '강남빌딩':38, 'BNK디지털타워':43, '그레이츠 강남':43, '아라타워': 21, '이즈타워': 97, '통영빌딩': 26, '대각빌딩': 29, '미진프라자': 101, '강남센터빌딩': 109, '메리츠타워': 104,
    '서초현대타워주상복합': 33, '홍우빌딩': 85, '에이플러스에셋타워': 86, '덕흥빌딩': 88,
    '대륭강남타워': 185, '화인타워': 189, '스타플렉스': 249, '주류성빌딩': 18, '유화빌딩': 15 }[title];
  if (id && Math.hypot(x - lots[id].cx, z - lots[id].cz) < 11) names.splice(i, 1);
}
// The old building name on the map predates the tower at number 374.
const signs = edit('chunks/s_8_15.json');
const sign = signs.find(([x,z,,kind]) => x === 4493.4 && z === 7807 && kind === 6);
assert.ok(['형제빌딩', '케이스퀘어 강남2'].includes(sign[4]));
sign[4] = '케이스퀘어 강남2';
const old398 = signs.find(([x,z,,kind]) => x===4147.7 && z===7725.8 && kind===6);
assert.ok(['BNK디지털타워','그레이츠 강남'].includes(old398[4]));
old398[4] = '그레이츠 강남';
const old363 = signs.find(([x,z,,kind]) => x === 4446.8 && z === 7912.9 && kind === 6);
assert.ok(['덕흥빌딩', '363강남타워'].includes(old363[4]));
old363[4] = '363강남타워';
const old369 = signs.find(([x,z,,kind]) => x === 4455.6 && z === 7870.6 && kind === 4);
assert.ok(['에이플러스에셋타워', '디에프타워'].includes(old369[4]));
old369[4] = '디에프타워';
// Only the seven listings on the former site. A future tenant at the
// same address must never be stripped on a subsequent fit.
const oldSigns = edit('chunks/s_9_14.json');
const oldTenants = new Map([
  ['46464,74537',['김동완특허법률사무소','지산법무사사무소','핑의원','에스여성의원','강남이민']],
  ['46556,74603',['두꺼비식당']], ['46515,74633',['타이티카페']],
]);
for (let i=oldSigns.length-1; i>=0; i--) {
  const [x,z,,,name] = oldSigns[i];
  if (oldTenants.get([Math.round(x*10),Math.round(z*10)].join(','))?.includes(name)) {
    oldSigns.splice(i,1);
    manifest.chunks['9,14'].s--;
    manifest.stats.signs--;
  }
}
assert.equal(manifest.chunks['9,14'].s,oldSigns.length);
assert.equal(manifest.stats.signs,Object.values(manifest.chunks).reduce((n,t)=>n+(t.s||0),0));
const en = read('i18n/en.json').toString(), dict = JSON.parse(en);
const labels = {
  '테헤란로 캠브리지 강남빌딩 일대':'Cambridge Gangnam Building area, Teheran-ro',
  '테헤란로 역삼빌딩 일대':'Yeoksam Building area, Teheran-ro',
  '테헤란로 KB손해보험빌딩 일대':'KB Insurance Building area, Teheran-ro',
  '국기원사거리 서쪽':'West of Kukkiwon Intersection',
  '영림빌딩':'Yeongnim Building', '강남제일빌딩':'Gangnam Jeil Building',
  '캠브리지 강남빌딩':'Cambridge Gangnam Building', '대건빌딩':'Daegeon Building',
  '목화밀라트':'Mokhwa Millat', '역삼빌딩 114':'Yeoksam Building, 114 Teheran-ro',
  '서림빌딩':'Seorim Building', '동경빌딩':'Donggyeong Building', 'KB손해보험빌딩':'KB Insurance Building',
  '테헤란로 119 신축 현장':'Construction site, 119 Teheran-ro', '상경빌딩':'Sanggyeong Building',
  '원빌딩':'Won Building', '강남역 센트럴 푸르지오 시티':'Gangnam Station Central Prugio City',
  [monaco.name]:'Boutique Monaco', [greits.name]:'Gangnam Building and Greits Gangnam on Seocho-daero',
  '강남빌딩':'Gangnam Building', '그레이츠 강남':'Greits Gangnam',
  [pagoda.name]: 'Pagoda Tower block',
  '대동빌딩': 'Daedong Building', '파고다타워': 'Pagoda Tower',
  '삼영빌딩': 'Samyeong Building', '한승빌딩': 'Hanseung Building',
  '효봉빌딩': 'Hyobong Building', '유창빌딩': 'Yuchang Building',
  [city.name]: 'City Building block',
  '우신빌딩': 'Wooshin Building', '규정빌딩': 'Gyujeong Building',
  '창림빌딩': 'Changnim Building', '역삼빌딩': 'Yeoksam Building',
  '씨티빌딩': 'City Building', '진우빌딩': 'Jinwoo Building',
  [starplex.name]: 'Starplex block',
  '만이빌딩': 'Mani Building', '에이비씨마트빌딩': 'ABC Mart Building',
  '점프밀라노': 'Jump Milano', '스타플렉스': 'Starplex',
  '흥국화재빌딩': 'Heungkuk Fire Building',
  [yuhwa.name]: 'Yuhwa Building block',
  '강남대로 433': '433 Gangnam-daero', '주류성빌딩': 'Juryuseong Building',
  '대원빌딩': 'Daewon Building', '유화빌딩': 'Yuhwa Building',
  '서산빌딩': 'Seosan Building',
  [east.name]: 'Gangnam-daero, Yeoksam-dong', [west.name]: 'Gangnam-daero, Seocho-dong',
  '디에프타워': 'DF Tower', '대우도씨에빛': 'Daewoo Dossie Bit', '대우도씨에빛2': 'Daewoo Dossie Bit II',
  '363강남타워': '363 Gangnam Tower', '대륭강남타워': 'Daeryung Gangnam Tower',
  '동인빌딩': 'Dongin Building', '강남대로 370': '370 Gangnam-daero',
  '화인타워': 'Fine Tower', '미왕빌딩': 'Miwang Building',
  [south.name]: 'Gangnam-daero south of Gangnam Station',
  '강남A타워': 'Gangnam A Tower', '메디타워': 'Medi Tower', '오퍼스407': 'Opus 407', 'DS타워': 'DS Tower',
  '케이스퀘어 강남2': 'K-Square Gangnam 2', '준빌딩': 'Jun Building', '강남8258빌딩': 'Gangnam 8258 Building',
  '서초현대타워아파트': 'Seocho Hyundai Tower Apartments', '홍우빌딩': 'Hongwoo Building',
  [avenue.name]: 'Gangnam-daero north of Gangnam Station',
  '시계탑빌딩': 'Clock Tower', '인춘재단빌딩': 'Inchun Foundation Building',
  '두산베어스텔': 'Doosan Bears Tel', '글라스타워': 'Glass Tower', 'YBM강남센터': 'YBM Gangnam Center',
  [intersection.name]: 'Gangnam Station Intersection', '통영빌딩': 'Tongyeong Building',
  '몬테소리빌딩': 'Montessori Building', '대각빌딩': 'Daegak Building',
  '미진프라자': 'Mijin Plaza', '강남센터빌딩': 'Gangnam Center Building',
};
const add = Object.entries(labels).filter(([k]) => !dict[k]);
if (add.length) {
  const rows = add.map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n  ');
  const next = en.replace(/\n}(\n?)$/, ',\n  ' + rows + '\n}$1');
  assert.ok(add.every(([k]) => JSON.parse(next)[k]));
  edits.set('i18n/en.json', () => next);
}
const changed = [];
for (const [file, get] of edits) {
  const bytes = Buffer.from(get());
  if (!bytes.equals(read(file))) changed.push([file, bytes]);
}
if (process.argv.includes('--check') && changed.length) {
  throw new Error('Gangnam Station out of sync in ' + changed.map(([file]) => file).join(', '));
}
for (const [file, bytes] of changed) writeFileSync(new URL('../public/' + file, import.meta.url), bytes);
console.log('Gangnam Station, lots ' + Object.keys(lots).length + ', files changed ' + changed.length);
