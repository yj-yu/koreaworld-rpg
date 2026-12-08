// [JS-DIET] Node(스크립트·테스트)용 동기 주입: 브라우저는 부팅 시 fetch로 받는 public/data/world-static.json을
// 디스크에서 바로 읽어 src/districts.js의 SEOUL_HERO_LANDMARKS live binding을 채운다.
// 사용: SEOUL_HERO_LANDMARKS를 쓰는 스크립트/테스트에서 `import './lib/world-static.mjs'`(경로는 위치에 맞게)를 districts import 다음에 둔다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setSeoulHeroLandmarks, setSeoulDistricts, setLandmarkDemY, WORLD_STATIC_URL } from '../../src/districts.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const WORLD_STATIC = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', WORLD_STATIC_URL), 'utf8'));
setSeoulDistricts(WORLD_STATIC.districts); // [JS-DIET-3] SEOUL_DISTRICTS
setLandmarkDemY(WORLD_STATIC.landmarkDemY); // [JS-DIET-3] 랜드마크 지반 고도
setSeoulHeroLandmarks(WORLD_STATIC.heroLandmarks);
