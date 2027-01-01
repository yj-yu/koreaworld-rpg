#!/usr/bin/env node
// 교통 그래프 지도 도로(manifest.mapRoads)마다 버스전용차로 종류를 매겨 public/data/bus-lane-roads.json 으로 쓴다.
// 입력: data/roads/seoul-bus-lanes-oa22396.bin (서울 열린데이터광장 OA-22396 버스전용차로 위치정보, scripts/build-seoul-bus-lanes.mjs 와 같은 형식).
//   code bit0 = 중앙버스전용차로(017), 0 = 가로변(005).
// 도로 길이의 40% 이상이 나란한(cos >= .9) 버스차로 선에서 차도 반폭 + 4 m 이내에 있으면 그 종류를 단다.
// 출력: { n, sig, order, v } v 는 지도 도로마다 한 글자: '0' 없음, '1' 중앙, '2' 가로변, '3' 둘 다. sig 는 build-speed-limits 와 같은 지도 도로 지문.
// 지도에 청크 차도 폭(mapW)이 있으면 교통 그래프와 같은 폭을 쓴다.
// 폭이 좁아져도 중앙버스차로가 실제 차도 안을 지나고 기본 폭 기준 40%를 채우면 기존 중앙 표시를 유지한다.
// order는 도로 순서, 통행 방향, 차도 폭과 0.1 m 단위의 모든 점을 확인한다.
// 쓰는 곳: public/traffic-ext/autopilot.js (자동 주행이 중앙 버스차로에 들어가지 않고, 출퇴근 시간 가로변 버스차로는 우회전 직전에만 쓴다).
// 사용: node scripts/build-bus-lane-roads.mjs [--check]
import fs from 'node:fs';
import { busLaneRoads } from './lib/map-road-data.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const SRC = path.join(ROOT, 'data/roads/seoul-bus-lanes-oa22396.bin'), OUT = path.join(ROOT, 'public/data/bus-lane-roads.json');
if (!fs.existsSync(SRC)) throw new Error('Missing data/roads/seoul-bus-lanes-oa22396.bin');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const roads = man.mapRoads;
const table = busLaneRoads(roads, fs.readFileSync(SRC), man.mapOW, man.mapW);
const nC = table.v.match(/[13]/g)?.length || 0, nK = table.v.match(/[23]/g)?.length || 0;
const out = JSON.stringify(table) + '\n';
if (CHECK) { const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (cur !== out) { console.error('[bus-lane-roads] 다시 만들어야 함: node scripts/build-bus-lane-roads.mjs'); process.exit(1); } console.log('[bus-lane-roads] 최신'); }
else { fs.writeFileSync(OUT, out); console.log(`[bus-lane-roads] 지도 도로 ${roads.length}개 중 중앙 버스차로 ${nC}, 가로변 ${nK}`); }
