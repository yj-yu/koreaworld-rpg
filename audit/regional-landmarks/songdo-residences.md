# 송도 주거 타워 6개 동 / Six Songdo residential towers

[퍼스트월드 낮과 밤 / First World](songdo-first-world-north.jpg) | [아트윈 낮과 밤 / Artwin](songdo-artwin-north.jpg)

![초안 위, 수정 아래 / Draft above, revision below](songdo-residences-review.jpg)

## 형태와 야경 / Form and lighting

같은 시점에서 게임의 랜드마크 로더로 모델을 따로 불러 낮과 밤을 비교했다. 위쪽 초안은 퍼스트월드 옥상 안쪽이 비어 보였고 지상층은 긴 발광 띠처럼 보였다. 아래쪽 수정안에서는 옥상 개구부 안쪽에 벽과 설비 루버를 넣고 출입구에 차양과 기둥을 세웠다. 아트윈은 날개 끝만 밝아 옆에서 파란빛이 사라졌다. 경사 조명을 양옆까지 연장하고 밝은 외벽 사이에 어두운 창 열을 넣었다.

The paired views isolate the models in the game landmark loader. The first roof looked hollow and the lobby read as a strip light. The second pass adds inner faces, plant louvers, entrance framing and canopies. Artwin's blue triangles disappeared in profile. They now wrap around each wing above alternating vertical window strips. The two sheets show opposing views, the roof, typical floors and the base. Blender checks used the north tower from each group.

## 근거와 한계 / Sources and limits

- [퍼스트월드 / First World](https://ko.wikipedia.org/wiki/송도_더샵_퍼스트월드) 64층, 237 m. [상부 개구부 / Open crown](https://commons.wikimedia.org/wiki/File:Convensia_-_panoramio.jpg), [외벽 / Facade](https://commons.wikimedia.org/wiki/File:송도더샵퍼스트월드H동_2025.jpg), [야간 창 / Night windows](https://commons.wikimedia.org/wiki/File:Convensia_at_Night_from_Michihol_Park,_Songdo_IBD.jpg).
- [아트윈 / Artwin](https://ko.wikipedia.org/wiki/송도_아트윈_푸르지오) 60층, 208 m. [경사 조명과 항공등 / Blue wedges and red beacons](https://commons.wikimedia.org/wiki/File:도시의탄생.jpg).
- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. KR 자료의 평면과 지형 기준점을 사용했다. 동 이름은 단지 내 방위로 표시했다. The generator records the KR tile and feature index for each plan. Names identify relative directions within each group.
- 입면 간격, 옥상 설비와 출입구, 항공등 위치, 창 점등 비율은 추정했다. 상가와 연결동은 이번 범위에서 제외했다. Bay spacing, roof equipment, doors, beacon positions and occupancy are estimates. Only the six high rises are included. Photos informed the design. No photo textures or logos were used.

## 재생성 / Rebuild

`node scripts/gen-songdo-residences.mjs` then `node tests/songdo-residences.mjs`. Each tower uses three draws with a shared night atlas for its trim and windows.

## 송도컨벤시아 / Songdo Convensia

기존 공용 전시장 모델의 기준점은 퍼스트월드 남측 동에서 182.5 m 떨어져 있었다. 두 건물 사이의 250 m 간격 기준을 유지하면서 전시장 남서쪽에 공용 모델을 맞췄다. 전시장 전체 외형을 새로 제작한 것은 아니다.

The previous shared hall stood east of the mapped hall. Its approximate new position follows the southwest side of KR tile -59,39 feature 5. Its long edge runs from (-29329.8, 19723.7) to (-29188.3, 19853.3). The shared frontage is parallel to this edge at (-29240, 19836), approximately 22 m outside it to keep the two meshes separate. The KR terrain sample is 6.84 m. The 250 m civic clearance test is unchanged.
