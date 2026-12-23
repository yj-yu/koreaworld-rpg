// [BLDG-D 91] 제주시 기본 건물(리드 요청: 원도심 33.5130,126.5270, 노형동 33.4850,126.4800). 모두 추정, 일반(실측 아님)
// JEJU_BOX [위도0, 경도0, 위도1, 경도1]: 제주도 사각(src/korea-stream.js JEJU_BOX와 같아야 함, tests/regional-jeju-town.mjs가 봄)
// JEJU_TOWNS [id, 위도, 경도, 반경 m]: 돌담(public/props/jeju-walls.js)을 놓는 구역 원(가운데 = 리드 좌표, 반경 추정)
export const JEJU_BOX = [33.10, 126.10, 33.60, 127.00];
export const JEJU_TOWNS = [['jeju-old', 33.5130, 126.5270, 900], ['nohyeong', 33.4850, 126.4800, 600], ['seongeup', 33.3877, 126.8009, 345]];
const lin = c => c.map(v => v ** 2.2);
// 현무암 돌담 3색(짙은 회흑, 구멍 많은 돌 = 거친 윗단으로), 가게 앞 현무암 받침
export const BASALT = [[0.17, 0.17, 0.18], [0.21, 0.2, 0.2], [0.14, 0.14, 0.15]].map(lin);
// 제주 가게 차양 4색(감귤 주황, 바다 파랑, 흰색, 짙은 초록)
export const JEJU_AWN = [[0.93, 0.55, 0.13], [0.13, 0.42, 0.62], [0.9, 0.9, 0.86], [0.16, 0.38, 0.26]].map(lin);
// 세계 x, z 사각(manifest origin) [x0, z0, x1, z1]
export const jejuBoxXZ = O => { const xs = [JEJU_BOX[1], JEJU_BOX[3]].map(lo => (lo - O.lon) * O.kx), zs = [JEJU_BOX[0], JEJU_BOX[2]].map(la => -(la - O.lat) * O.kz); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; };
