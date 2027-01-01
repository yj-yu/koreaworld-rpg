// 시도 생활비 배율 (public/lib/kr-life-economy.js REGIONS costIdx): 2024 지역소득(잠정) 시도별 민간소비 / 추계인구의 전국 대비
import assert from 'node:assert/strict';
import { REGIONS } from '../public/lib/kr-life-economy.js';
// [민간소비 십억원, 추계인구 천명] (2024p, 지역소득 통계표 5와 1인당 지역내총생산에서 구한 인구)
const D = { seoul: [269600, 9393], busan: [78246, 3265], daegu: [53858, 2376], incheon: [67194, 3049], gwangju: [34871, 1455], daejeon: [35840, 1473], ulsan: [26597, 1103], sejong: [9734, 389], gyeonggi: [327335, 13860], gangwon: [33515, 1518], chungbuk: [35834, 1630], chungnam: [47982, 2224], jeonbuk: [37262, 1759], jeonnam: [37035, 1757], gyeongbuk: [56707, 2575], gyeongnam: [73070, 3249], jeju: [16515, 675] };
const nat = Object.values(D).reduce((a, b) => a + b[0], 0) / Object.values(D).reduce((a, b) => a + b[1], 0);
for (const [id, [c, p]] of Object.entries(D)) assert.ok(Math.abs(REGIONS[id].costIdx - c / p / nat) < 0.006, `${id} ${REGIONS[id].costIdx} vs ${(c / p / nat).toFixed(3)}`);
assert.equal(REGIONS.national.costIdx, 1);
assert.ok(REGIONS.gangnam.costIdx > REGIONS.seoul.costIdx, '강남권은 서울보다 높게(추정)');
console.log('[PASS] region-spend');
