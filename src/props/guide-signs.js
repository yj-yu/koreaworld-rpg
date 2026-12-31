// 문형 도로 안내표지판(highway-gantry) 실제 행선지 글자
// - 행선지: public/data/guide-sign-dests.json (scripts/build-guide-sign-dests.mjs, 자치구 중심, 수도권 시청, 한강 교량, 지하철역 실제 좌표)
// 본체는 번들 밖 public/app-ext/guide-signs.js (번들 줄이기 2회차 2026-12-13). 이 파일(번들 안, 작음)은 자료 받기(J)와 의존성을 넘겨 본체를 한 번 불러
// make 를 부르고 같은 이름을 내보낸다. 게임은 loadGuideSigns() 를 기다린 뒤 씀(옥상 소품 loadRooftopProps 가 먼저 부름), node 는 불러올 때 받아 둠.
import { hanDecks } from '../han-geo.js';
import * as THREE from '../three-ns.js';
import { SEOUL_HERO_LANDMARKS } from '../districts.js';
import { getSignAtlas, getSignMaterial } from '../sign-glyphs.js';

// 본체 주소: 게임(브라우저)은 페이지 기준 URL, node(테스트,bake)는 저장소의 public/app-ext 파일(일부 node 테스트가 document.baseURI 를 http 로 두므로 process 로 가름)
const appExtUrl = n => (globalThis.process?.versions?.node ? import.meta.url.replace(/\/src\/.*$/, '/public/app-ext/') + n : new URL('app-ext/' + n, document.baseURI).href);
// 자료(JSON) 받기는 이 파일에 둠: 본체는 J 로 받아 씀
const J = { 'data/guide-sign-dests.json': () => fetch('data/guide-sign-dests.json') };
let G, gP;
// The list of one-post signs comes with the module, so a portal never shows first and then turns into a post.
const getMasts = () => Promise.resolve().then(() => fetch('data/guide-masts.json')).then(r => r.json()).catch(() => null);
export const loadGuideSigns = () => (gP ||= Promise.all([
  import(/* @vite-ignore */ appExtUrl('guide-signs.js')), getMasts(),
  import(/* @vite-ignore */ appExtUrl('street-draw.js')).catch(() => ({}))
]).then(([m, masts, { groupStreet }]) => (G = m.default({ masts, groupStreet, THREE, hanDecks, sceneryKit: new URL('./scenery-kit.js', import.meta.url), getSignAtlas, getSignMaterial, J, getHeroLandmarks: () => SEOUL_HERO_LANDMARKS }))));
if (!import.meta.env?.PROD) await loadGuideSigns();
export const createRoofBillboards = host => G.createRoofBillboards(host);
export const createAptNumbers = (scene, heightAt) => G.createAptNumbers(scene, heightAt);
export const createBridgeNames = scene => G.createBridgeNames(scene);
export const createTowerNames = (scene, heightAt) => G.createTowerNames(scene, heightAt);
export const pickDests = (...a) => G.pickDests(...a);
export const faceDests = (...a) => G.faceDests(...a);
export const createGuideSigns = (...a) => G.createGuideSigns(...a);
