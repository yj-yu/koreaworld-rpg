// [BLDG-A] V39 순찰차 문 표지를 일반 배지로(public/data/fleet-meta.json markings, src/fleet/models.js markings()가 그림).
//   전: 금테 파란 방패 + 날개 편 독수리(대칭 8조각) + 머리 + 빨강,파랑 태극 원(실제 경찰 기관 표지를 닮음, 서울,지방 모든 순찰차).
//   후: 흰 테 파란 방패 + 흰 별(5각, 대칭 반쪽) + 흰 띠, 태극 원 없음(roundel 0). 글자 "POLICE", "경찰"(일반 낱말)은 그대로.
//   방패 윤곽(shield)과 글자(texts)는 그대로 두어 data-contracts 모양 검사와 문 UV가 같다. 그림 하나라 그리기 호출,재질 변화 없음.
// 사용: node scripts/patches/police-badge.mjs (여러 번 돌려도 같음)
import fs from 'node:fs';
const P = 'public/data/fleet-meta.json', J = JSON.parse(fs.readFileSync(P, 'utf8')), M = J.markings;
if (!M || !Array.isArray(M.shield) || !Array.isArray(M.texts)) throw new Error('fleet-meta.json markings not found');
// 5각 별 오른쪽 반(가운데 (0,-4), 바깥 반지름 50, 안 20): 위 꼭짓점에서 아래 안쪽 점까지, 왼쪽은 그릴 때 거울
const R = 50, r = 20, cy = -4, half = [];
for (let k = 0; k <= 5; k++) { const a = (-90 + k * 36) * Math.PI / 180, q = k % 2 ? r : R; half.push([Math.round(q * Math.cos(a) * 10) / 10 || 0, Math.round((cy + q * Math.sin(a)) * 10) / 10]); }
M.shields = [['#f4f6f8', 1], ['#1d4fa8', 0.93]];
M.symPolys = [['#f4f6f8', half]];
M.crown = ['#f4f6f8', [[-34, 44], [34, 44], [34, 51], [-34, 51]]];
M.roundel = 0;
fs.writeFileSync(P, JSON.stringify(J));
console.log('[police-badge] generic badge: star', JSON.stringify(half));
