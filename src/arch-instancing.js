// 건물 아키타입 인스턴싱 (?arch=1 전용). ARCHETYPES.md 계약은 본체 머리말 참고.
// 본체는 번들 밖 public/app-ext/arch-instancing.js (번들 줄이기 2회차 2026-12-13). 이 파일(번들 안, 작음)은 자료 받기(J)와 의존성을 넘겨 본체를 한 번 불러
// make 를 부르고 같은 이름을 내보낸다. streamer 는 ?arch=1 일 때만 이 파일을 불러 loadArchPool() 을 기다린 뒤 createArchPool, node 는 불러올 때 받아 둠.
import * as THREE from './three-ns.js';
import { tex, planes, inSphere, fr } from './shell-pool.js'; // 공유 헬퍼(부팅 streamer 청크)
import { loadGlbGeometries } from './glb-lite.js';
import { startBuffer } from './steady-fetch.js';

// 본체 주소: 게임(브라우저)은 페이지 기준 URL, node(테스트,bake)는 저장소의 public/app-ext 파일(일부 node 테스트가 document.baseURI 를 http 로 두므로 process 로 가름)
const appExtUrl = n => (globalThis.process?.versions?.node ? import.meta.url.replace(/\/src\/.*$/, '/public/app-ext/') + n : new URL('app-ext/' + n, document.baseURI).href);
// 자료(JSON) 받기는 이 파일에 둠: 본체는 createArchPool 이 받은 assetUrl 로 J 를 부름
const ask = url => startBuffer(url).then(b => new Response(b));
const J = {
  'data/building-archetypes.json': assetUrl => ask(assetUrl('data/building-archetypes.json')),
  'data/arch-shaders.json': assetUrl => ask(assetUrl('data/arch-shaders.json')),
};
let B, bP;
export const loadArchPool = () => (bP ||= import(/* @vite-ignore */ appExtUrl('arch-instancing.js')).then(m => (B = m.default({ THREE, tex, planes, inSphere, fr, loadGlbGeometries, J }))));
if (!import.meta.env?.PROD) await loadArchPool();
export function createArchPool(o) { return B.createArchPool(o); }
