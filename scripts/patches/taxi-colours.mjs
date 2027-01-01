// [BLDG-A] 지방 택시 몸 색(public/data/traffic-meta.json taxiPal). 셰이더는 그대로, 택시 칸 instanceColor(0~1 색)만 도시마다 바꾼다(src/traffic/index.js taxiColours).
//   흔한 일반 색(흰색, 은색, 회색 계열 + 도시마다 한두 색)으로 고른 추정값이다. 회사,조합 표시,상표,글자 없음. 대구,부산,광주는 따로, 다른 지방은 generic.
//   서울은 기존 agentSpec 팔레트(주황, 은색, 흰색, 검정)를 그대로 쓴다.
// 사용: node scripts/patches/taxi-colours.mjs (여러 번 돌려도 같음)
import fs from 'node:fs';
const P = 'public/data/traffic-meta.json', J = JSON.parse(fs.readFileSync(P, 'utf8'));
// 16진 sRGB, 비율은 같은 색을 여러 번 넣어 맞춤
J.taxiPal = {
  '대구': [0xf4f6f8, 0xf4f6f8, 0xc9ced3, 0xf4f6f8, 0x8fb8de, 0xc9ced3, 0xf4f6f8, 0x8fb8de],
  '부산': [0xf4f6f8, 0xc9ced3, 0xf4f6f8, 0xe3d7bd, 0xf4f6f8, 0xc9ced3, 0xe3d7bd, 0x1b1d21],
  '광주': [0xf4f6f8, 0xf4f6f8, 0x5f9e72, 0xc9ced3, 0xf4f6f8, 0x5f9e72, 0xc9ced3, 0xf4f6f8],
  generic: [0xf4f6f8, 0xc9ced3, 0xf4f6f8, 0xf4f6f8, 0x9aa1a8, 0xc9ced3],
};
fs.writeFileSync(P, JSON.stringify(J));
console.log('[taxi-colours] taxiPal for', Object.keys(J.taxiPal).join(', '));
