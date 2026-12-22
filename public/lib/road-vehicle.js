// 도로 교통 규칙(제한속도 표지, 과속과 단속 카메라, 검문)은 길 위를 달리는 탈것에만 적용한다.
// 비행기, 헬기, 배처럼 여기 없는 종류는 길 위를 지나가도 해당 없음. 사양(currentSpec)이 없으면 기본 차로 본다.
const KINDS = new Set(['car', 'bus', 'moto']);
export const roadVehicle = () => KINDS.has(globalThis.__game?.fleet?.currentSpec?.kind ?? 'car');
