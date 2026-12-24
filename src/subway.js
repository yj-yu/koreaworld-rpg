// 서울 도시철도 1~9호선 + 신분당선 50개 주요역 네트워크 & S-Map 지하 승강장 Cutaway 투시
// 본체는 번들 밖 public/app-ext/subway.js (번들 줄이기 2회차 2026-12-13). 이 파일(번들 안, 작음)은 자료 받기(J: subway-meta.json)와 의존성을 넘겨
// 본체를 한 번 불러 make 를 부르고 같은 이름을 내보낸다. loadSubwayMeta() 가 본체와 메타를 같이 받으므로, 예전처럼 그것을 기다린 뒤 createSubwaySystem 을 부르면 된다.
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEOUL_ORIGIN } from './districts.js';
import { pointInPoly as pip, quadsOf, fmt, segProj, getSh, colGeo, mkCv, mkEl, n3 } from './streamer.js';
import { matchKorean } from './search/index.js';
import './subway.css';

// 본체 주소: 게임(브라우저)은 페이지 기준 URL, node(테스트,bake)는 저장소의 public/app-ext 파일(일부 node 테스트가 document.baseURI 를 http 로 두므로 process 로 가름)
const appExtUrl = n => (globalThis.process?.versions?.node ? import.meta.url.replace(/\/src\/.*$/, '/public/app-ext/') + n : new URL('app-ext/' + n, document.baseURI).href);
// 자료(JSON) 받기는 이 파일에 둠: 본체는 J 로 받아 씀
const J = {
  'data/subway-meta.json': () => fetch('data/subway-meta.json'),
  planner: () => import(/* @vite-ignore */ appExtUrl('../journey/transit-panel.js')),
};
let B, bP;
const body = () => (bP ||= Promise.all([
  import(/* @vite-ignore */ appExtUrl('subway.js')),
  import(/* @vite-ignore */ appExtUrl('../metro/metro-walk.js')),
  import(/* @vite-ignore */ appExtUrl('../metro/metro-entrance.js')),
  import(/* @vite-ignore */ appExtUrl('../metro/capital-network.js')),
  import(/* @vite-ignore */ appExtUrl('prop-wear.js')),
  import(/* @vite-ignore */ appExtUrl('../lib/fresh-sheet.js')),
]).then(([m, { createMetroWalk }, entrances, { capitalNetwork }, { wearProp }, { freshSheet }]) => (B = m.default({ capitalNetwork, entrances, createMetroWalk, THREE, mergeGeometries, SEOUL_ORIGIN, pip, quadsOf, fmt, segProj, getSh, colGeo, mkCv, mkEl, n3, matchKorean, J, wearProp, freshSheet }))));
export let SEOUL_METRO_LINES = {};
export const loadSubwayMeta = () => body().then(b => b.loadSubwayMeta());
if (!import.meta.env?.PROD) await loadSubwayMeta();
export function createSubwaySystem(o) { return B.createSubwaySystem(o); }
