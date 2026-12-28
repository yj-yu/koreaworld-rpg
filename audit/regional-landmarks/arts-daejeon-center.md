# 대전예술의전당 앞마당과 현관

대전 서구의 기존 건물 `arts-daejeon-center`를 보완했다. 건물의 위치, 넓게 휜 지붕과 무대탑, 석재 부속동과 반달 모양 채광창을 이어 썼다. 관객은 광장의 부채꼴 계단과 왼쪽 계단으로 올라와 기둥 사이를 지나 닫힌 현관 앞까지 걸을 수 있다. 공연장 내부와 지하 통로는 만들지 않았다.

## 확인한 자료

* [한국관광공사 대전예술의전당](https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=366736bd-80ec-434e-96c1-46ff92abaab9)과 [정면 사진](https://cdn.visitkorea.or.kr/img/call?cmd=VIEW&id=96bb9bdb-6d7c-4864-94b6-a098f6979654)에서 밝은 지붕의 곡률, 유리 로비의 가는 틀, 계단과 넓은 돌바닥을 비교했다.
* [Yoo Chung의 2007년 사진](https://en.wikipedia.org/wiki/File:Daejeon_Culture_and_Arts_Center.jpg)에서 네 곳의 둥근 현관과 낮은 은빛 차양, 기둥의 석재 줄눈, 유리 뒤로 보이는 층과 계단, 화단과 조명탑을 살폈다. 촬영 시점 이후 달라졌을 수 있다.
* [위성영상 서쪽](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/102609/223829)과 [동쪽](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/102609/223830)에서 기존 지붕과 앞마당 방향을 대조했다. [대전시의 객석 안내](https://www.daejeon.go.kr/english/EngContentsHtmlView.do?menuSeq=7049)는 기존 제작 기록의 출처를 유지했다.

위 자료의 이미지를 가져오거나 표지를 옮겨 그리지 않았다. 기둥 간격, 계단 15단의 높이와 너비, 양 끝 난간, 옆문, 식재와 조명탑의 위치는 게임 보행에 맞춘 추정이다. 유리에 비치는 하늘과 내부 계단은 자체 제작한 표면 무늬다. 야간 조도는 측정값이 아니다. 원지형의 표고는 게임의 지형 타일에 따라 달라지며, 계단 아래에서만 같은 기준점에 맞췄다.

## Daejeon Arts Center forecourt

The original roof, wings, fly tower, skylight and map position remain. The two outdoor flights lead to the arcade and four projecting glazed entrances. The doors stay closed. The tourism photographs and the older view by Yoo Chung informed the shape of the lobby, joints in the piers, silver canopies, stone steps, planting and lighting mast. The satellite views were used to check orientation. No photographs, logos, posters or lettering were included.

Riser count and dimensions, handrails, side doors and exact object positions are estimates. Reflections, the staircase behind the glass and the evening illumination are procedural surface details. The game adjusts the small landing area relative to the loaded ground. This is not a surveyed elevation.

## 재생성 및 검사 / Rebuild and test

Blender 4.3.2를 실행 경로에 두고 저장소 루트에서 아래 순서로 실행한다. 기존 지형 자료에 접근할 수 있어야 한다. 지역 일괄 생성 명령도 같은 모듈을 사용한다.

```sh
node scripts/regional-landmarks/chungcheong/daejeon-civic.mjs arts-daejeon-center
node scripts/regional-landmarks/register-bespoke.mjs
node tests/daejeon-stage.mjs
```

With Blender 4.3.2 on the path, run these commands at the repository root with the terrain data available. The final test uses two synthetic slopes to check the shipped mesh, walking surfaces, citizens, closed doors and camera clearance after terrain replacement at both detail levels.
