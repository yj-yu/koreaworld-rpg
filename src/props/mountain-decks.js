// 본체는 번들 밖 public/app-ext/decks.js (번들 줄이기 2회차 2026-12-13): 게임은 src/lazy-entry.js 가 URL로 불러 make(의존성)을 부른다.
// 이 파일은 node 테스트,스크립트가 예전처럼 여기서 같은 이름을 가져가도록 같은 make 를 불러 내보낸다(게임 번들에는 안 들어감)
import * as THREE from '../three-ns.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assetUrl } from '../streamer.js';
import make from '../../public/app-ext/decks.js';
export const { MOUNTAIN_DECKS, createMountainDecks } = make({ THREE, GLTFLoader, assetUrl, propLevels: null });
