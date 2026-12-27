# 전국 고층 건물 27동 / 27 regional towers

![위는 초안, 아래는 수정안 / Draft above, revision below](regional-highrises-review.jpg)
![낮과 밤 / Day and night](regional-highrises.jpg)

왼쪽부터 고양 백석동 2동, 파주 운정역 3동, 속초 동명항 1동, 청주 오창호수공원 7동, 대전 석봉동 3동, 광주 첨단지구 3동, 여수 웅천 2동, 울산 태화로터리 1동, 송도 캠퍼스타운역 일대 5동이다. 사진은 각 지역 첫 동을 화면 높이에 맞춰 렌더링한 것이다. 지면 아래로 내려가는 기초도 보인다.

Each column shows the first tower in a group, fitted to the frame including its foundation. Left to right are Goyang, Paju, Sokcho, Cheongju, Daejeon, Gwangju, Yeosu, Ulsan and Songdo. Compare vertically within each column. A-G distinguish models on the map and do not denote official building numbers.

## 검토와 수정 / Review

초안은 높은 벽을 같은 창으로 채워 모서리가 흐려지고 밤에는 옥상이 사라졌다. 좁은 벽에 기둥을 세우고 층을 묶는 돌출 띠를 둘렀다. 해안의 경사진 프레임, 단차가 있는 상부, 이중 레일을 두른 개방형 옥상으로 윤곽을 구분했다. 옥상 설비에는 환기구를 추가하고 상부 띠와 현관 위에 빛을 넣었다.

The draft lost corners in the window grid and the roof edge went dark at night. Projecting piers and floor bands break up the walls. Raked, stepped and double-rail crowns give the three profiles different outlines. The revised roofs have louvred plant rooms and light below the rail. The pictures use a fixed camera per pair in Three.js.

## 근거와 한계 / Evidence and limits

게임의 전국 건물 타일에서 각 동의 외곽과 높이(125~245m)를 불러오고, 지반은 Terrarium 지형 자료를 시가지 방식으로 보간했다. 도로와 차양 자리의 여유를 확인했다. 공식 동명, 실제 높이와 층수, 출입구 위치, 외벽과 옥상 설비, 조명은 현장 사진이나 건축 도면으로 검증하지 않았다. 글자는 지도에서 구분하기 위한 표기다.

The generator selects one existing polygon per site from public/korea/m_*.bin, including adjacent cells, and keeps its encoded height. The same polygon drives collision and replacement. See [data credits](../../LICENSE-DATA.md) and [site samples](../../scripts/lib/regional-tower-sites.mjs). Ground uses the project's urban Terrarium sampler. The facades, floor divisions, entrances, colours, roof equipment, lights and distant silhouettes are estimates. No elevation photographs or architectural plans were verified. No interior is added.

프로젝트 루트에서 아래 명령으로 재생성하고 검사한다. Run from the repository root to regenerate and check.

```sh
node scripts/gen-regional-highrises.mjs
node tests/regional-highrises.mjs
```

## 송도 캠퍼스타운역 일대 5동 / Five additional towers near Campus Town Station

![송도 초안과 수정안 / Songdo draft above, revision below](songdo-east-review.jpg)
![송도 낮과 밤 / Songdo day and night](songdo-east.jpg)

인천 연수구에서 지형 표본의 중심 고도가 양수이고, 중심이 건물 안에 있으며, 차양 앞 5m에 도로나 다른 건물이 없는 5동을 골랐다. 왼쪽부터 A-E이고 지도 높이는 185, 145, 170, 250, 170m다. 바닷가의 낮은 표고와 지도에 기록된 높이는 현장 확인이 필요하다.

The five additional buildings use positive centre elevations from the urban DEM sampler. The open roof rails disappeared against the sky in the draft. The revised screen has dark backing, bronze louvres, a warm light strip and a variable height along the perimeter. Paired fins separate the wide window fields. A-E follow the station area from north to south. The 145~250 m heights are encoded map values, with no independent confirmation of true heights or elevations.

송도 5동만 다시 생성하는 명령이다. Regenerate just these five in Bash.

```sh
node scripts/gen-regional-highrises.mjs songdo-campustown-rise-{a,b,c,d,e}
```
