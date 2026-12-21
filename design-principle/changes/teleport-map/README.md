# 순간이동 지도 화면 비교 / Teleport map comparison

- Before `64f9f1d719cf48326779f22030e94165cabcfc3d` (main)
- After `c98e66ca22d2f75747b56fb4afd601821c7324a0` (feature)
- Chromium, ko-KR, Asia/Seoul, DPR 1. PC 1280 × 720, mobile 390 × 844.
- [전국 / Korea](nation) · [부산 / Busan](busan) · [서울 / Seoul](seoul)

같은 지도 모듈 실행 환경에서 각 버전의 지도와 화면 제어 코드를 불러와 `npm run ui:visual`로 촬영했다. 전국은 서울에 있는 플레이어가 전국 탭을 열었을 때, 부산과 서울은 각각 서면과 용산에서 내 위치를 눌렀을 때다. 기존 지도는 부산에서 전국 범위를 유지하고 새 지도는 주변 도로와 건물까지 확대한다. 서울의 기본 확대율과 배경색도 바뀌었다. 밝은 배경의 영향으로 Diff의 변화율이 높다.

두 버전 모두 동일한 지형, 도로, 역 자료를 사용했다. 비교 대상은 지도 캔버스다. 3D 월드, 외곽 검색창 및 HUD는 별도의 전체 게임 검증 대상이며 이 이미지에는 포함하지 않았다. 실제 기기가 아닌 브라우저 터치 에뮬레이션을 사용했다.

The isolated map harness loads each revision's map and screen controls with the same game data. The national tab opens with the player in Seoul. The locate action uses Seomyeon (35.1578, 129.06) and Yongsan (37.5273, 126.9927). Busan now opens at street scale instead of retaining the country extent. The Seoul default zoom also changes. The lighter palette accounts for much of the diff.

The visual runner captures the map canvas only. The outer search UI, HUD and 3D world are outside this comparison. Mobile uses touch emulation. The scenario expects the local harness to expose `window.ready` and `window.gotoPoint(lat, lon, scope)` to set the player, select the scope and invoke locate.
