# 무주 태권도원 T1경기장 / T1 Arena, Taekwondowon, Muju

## 확인한 모습

- [태권도진흥재단 T1경기장 소개](https://www.tpf.or.kr/t1/contents/tkdfacility1_1.do)의 시설 안내와 연못 방향 사진을 참고했다. 재단은 연면적 18,107㎡, 경기장 면적 2,360㎡, 관람석 4,571석으로 소개한다. 밖으로 기울어진 유리벽, 가로 창틀, 안쪽의 따뜻한 빛과 푸른 반사, 아래층의 비스듬한 색판과 흰 차양이 보인다.
- [태권도원 공식 가상 탐방](https://www.tpf.or.kr/tkdwon_vr/index.html)의 장면 01과 01_1에서 회전하는 세 지붕선과 태양광 패널, 주차 데크와 광장 쪽을 대조했다. 장면 69의 광장에서는 은색 판벽, 좁은 유리창과 환기구, 곡선 처마, 기울어진 원기둥, 낮은 계단과 포장 띠를 확인했다. 장면 70에서는 반대편 산책로와 난간이 보인다. 공개 사진은 눈으로만 참고했고 촬영 날짜는 단정하지 않는다.
- 기존에 위성영상과 대조한 중심점, 약 100m 지름, 세 갈래 지붕, 주차장과 옆 건물을 살렸다. 광장 쪽과 연못 쪽을 구분하고 추정 글자는 뺐다. 실제 방문 범위는 광장, 닫힌 문 앞, 아래쪽 외부 산책로다. 실내 관람이나 수역은 추가하지 않았다.

## 제작과 추정

사진에서 알 수 없는 문짝 수와 치수, 기둥 간격, 현관과 산책로의 높이, 조도, 난간과 줄눈의 치수는 게임 축척에 맞춰 추정했다. 광장 쪽은 반지름 43.6m에 출입면을 두고, 계단 높이는 16cm씩 여덟 단으로 나눴다. 건물 중심 지면을 기준으로 광장 포장은 +4.20m, 현관은 +5.48m, 아래 산책로는 +0.64m다. 보행 표면과 충돌면은 같은 설계값으로 만든다. 지붕의 12개 충돌면은 처마 높이에서 시작해 그 아래 보행로와 겹치지 않는다.

10m 간격 게임 표고에서 중심 높이가 상세 312.224m, 대체 385.875m로 달랐다. 이 숫자는 현장 측량값이 아니다. 중심 보간에 쓰이는 네 점을 그대로 두고 주변 82개 격자점을 한 기준점 대비 상대 높이로 정했다. 일반 도로, 수역, 주차장 위치와 나무 제거 범위는 바꾸지 않았다. 시야 경계는 비스듬한 유리, 처마, 양쪽 문설주와 돌출된 문 위 가로틀도 막는다.

## Sources and scope

The [Taekwondo Promotion Foundation](https://www.tpf.or.kr/t1/contents/tkdfacility1_1.do) lists a floor area of 18,107 square metres, a 2,360 square metre arena and 4,571 seats. Its dusk view shows the inclined curtain wall, warm inner drum, coloured lower panels and pale canopy. The [official tour](https://www.tpf.or.kr/tkdwon_vr/index.html) shows the pinwheel roof and solar arrays in aerial scenes 01 and 01_1, the metal cladding, narrow openings, sloping posts and bands of paving in scene 69, and the railing on the lower walk in scene 70. The images were visual references only.

The original roof, planted parking terrace, service building, orientation and name remain in place. Floor elevations, door count, dimensions, exact lighting and pavement details are estimates. The two outdoor approaches use relative heights on the game's terrain. The model stops at closed doors. The lower walk follows the pond side of the real venue without changing game hydrology. Blender creates the curved envelope and its UV layout. The three procedural maps contain original colour, emission and surface finishes. One mesh uses a shorter index range beyond 236 m. The close range is available on low settings too.

## 재현 / Reproduction

Use Blender 4.3.2 on PATH and the repository's Node dependencies and generated shaders.

```sh
node scripts/gen-muju-taekwondowon.mjs
node scripts/patches/place-honam-landmarks.mjs --check
node tests/muju-arena.mjs
```

The generator updates the existing landmark, regional placement override, relative grade and watermark. Set HERO_OUT to a separate directory to preview only the model.
