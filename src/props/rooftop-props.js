// Push 7..12: 서울 옥상,입면,도로,보도,따릉이,공원,문주,빌라현관 통합 인스턴서
// 본체는 번들 밖 public/app-ext/rooftops.js (번들 줄이기 2회차 2026-12-13). 이 파일(번들 안, 작음)은 자료 받기(J)와 의존성을 넘겨 본체를 한 번 불러
// make 를 부르고 같은 이름을 내보낸다. 게임은 loadRooftopProps()(안내표지판 본체 먼저)를 기다린 뒤 createRooftopProps, node 는 불러올 때 받아 둠.
import { treeSeason } from '../season.js';
import { tex } from '../shell-pool.js';
import * as THREE from '../three-ns.js';
import { assetUrl, pointInPoly } from '../streamer.js';
import { loadGlbGeometries } from '../glb-lite.js';
import { createGuideSigns, createRoofBillboards, createAptNumbers, createBridgeNames, createTowerNames, loadGuideSigns } from './guide-signs.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../districts.js';

// 본체 주소: 게임(브라우저)은 페이지 기준 URL, node(테스트,bake)는 저장소의 public/app-ext 파일(일부 node 테스트가 document.baseURI 를 http 로 두므로 process 로 가름)
const appExtUrl = n => (globalThis.process?.versions?.node ? import.meta.url.replace(/\/src\/.*$/, '/public/app-ext/') + n : new URL('app-ext/' + n, document.baseURI).href);
const importExt = n => import(/* @vite-ignore */ appExtUrl(n));
// 자료(JSON) 받기는 이 파일에 둠: 본체는 J 로 받아 씀(그 밖 chunks/bake-tiles.json 은 본체가 그대로 받음)
const J = {
  'data/rooftop-props-meta.json': options => fetch('data/rooftop-props-meta.json', options),
  'data/prop-levels.json': options => fetch('data/prop-levels.json', options),
  'data/seoul-streams.json': options => fetch('data/seoul-streams.json', options),
  'data/seoul-markets.json': options => fetch('data/seoul-markets.json', options),
  'data/seoul-community-props.json': options => fetch('data/seoul-community-props.json', options),
};
let B, bP;
export const loadRooftopProps = () => (bP ||= Promise.all([loadGuideSigns(), importExt('rooftops.js'), importExt('prop-levels.js'), importExt('prop-wear.js')]).then(([, m, levels, { wearProp, soften }]) => (levels.useThree(THREE), B = m.default({ THREE, tex, createLevelPage: levels.createLevelPage, attachLevels: levels.attachLevels, assetUrl, pointInPoly, loadGlbGeometries, createGuideSigns, createRoofBillboards, createAptNumbers, createBridgeNames, createTowerNames, SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion, J, wearProp, soften, season: treeSeason, importExt }))));
if (!import.meta.env?.PROD) await loadRooftopProps();
export function createRooftopProps(o) { return B.createRooftopProps(o); }
