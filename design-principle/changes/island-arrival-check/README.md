# 섬 안 이동 확인 화면 비교

Before `9a7012086e937e317de4b0416506bde67c99b9da`

After `e75eda137c9e82be697b7e35f68d739aba8cd933`

성산항에서 제주항으로 섬 안 빠른 이동을 사용한 뒤 현재 선착장에서 방문을 확인합니다. 저장된 여정 없이 이동 기록만 남은 경우에도 출발지와 도착지로 육상 구간을 판별합니다. 도착지에서 벗어나면 방문 확인 대신 거리 안내와 여정 지우기를 표시합니다. 출발지 선택 목록은 항목을 모두 채운 뒤 화면에 연결합니다.

We tested a road transfer from Seongsan to Jeju Port and a crossing from Udo to Seongsan. The departure, arrival and interrupted road transfer are shown below. We checked the save, confirmation and cancellation actions. All eight control comparisons for the ferry were pixel-identical.

`npm run ui:visual` used isolated Vite builds of the island app, phone styles, local storage, simulated movement, 08:00 game time, Korean and English, DPR 1 and reduced motion. The English mobile road instructions wrap onto a second line. The controls remained visible with no horizontal overflow.

Chromium 141, 390×844, DPR 2, CPU 4배 감속. ABBA 순서로 워밍업 후 각 60회 이동 시작, 재개, 방문 확인을 측정했습니다. 육상 처리 중앙값과 임시 힙은 줄었고 해상 처리 중앙값과 p95는 늘었습니다. 실제 단말과 전체 게임에서 성능이 유지되는지는 확인하지 못했습니다.

| Simulated mobile, median / p95 | Before | After |
| --- | ---: | ---: |
| Road interaction (ms) | 70.5 / 131.8 | 66.0 / 133.4 |
| Road next frame (ms) | 106.8 / 173.4 | 105.5 / 183.4 |
| Road heap and buffers (bytes) | 190,829 / 193,393 | 190,371 / 192,775 |
| Ferry interaction (ms) | 72.2 / 141.5 | 78.4 / 159.5 |
| Ferry next frame (ms) | 113.4 / 277.5 | 116.5 / 264.2 |
| Ferry heap and buffers (bytes) | 185,229 / 188,305 | 185,149 / 188,513 |

GC 후 힙 증가 중앙값은 모든 조건에서 0B였습니다. #3641의 선택 복원 변경과 양방향으로 합친 결과가 같았고 통합 테스트 파일 5개를 통과했습니다.

| Route | View | Before | After | Diff |
| --- | --- | --- | --- | --- |
| away-confirm-en | 1280×720 | ![before](away-confirm-en/pc-before.png) | ![after](away-confirm-en/pc-after.png) | ![diff](away-confirm-en/pc-diff.png) |
| away-confirm-en | 390×844 | ![before](away-confirm-en/mobile-before.png) | ![after](away-confirm-en/mobile-after.png) | ![diff](away-confirm-en/mobile-diff.png) |
| away-confirm-ko | 1280×720 | ![before](away-confirm-ko/pc-before.png) | ![after](away-confirm-ko/pc-after.png) | ![diff](away-confirm-ko/pc-diff.png) |
| away-confirm-ko | 390×844 | ![before](away-confirm-ko/mobile-before.png) | ![after](away-confirm-ko/mobile-after.png) | ![diff](away-confirm-ko/mobile-diff.png) |
| land-confirm-en | 1280×720 | ![before](land-confirm-en/pc-before.png) | ![after](land-confirm-en/pc-after.png) | ![diff](land-confirm-en/pc-diff.png) |
| land-confirm-en | 390×844 | ![before](land-confirm-en/mobile-before.png) | ![after](land-confirm-en/mobile-after.png) | ![diff](land-confirm-en/mobile-diff.png) |
| land-confirm-ko | 1280×720 | ![before](land-confirm-ko/pc-before.png) | ![after](land-confirm-ko/pc-after.png) | ![diff](land-confirm-ko/pc-diff.png) |
| land-confirm-ko | 390×844 | ![before](land-confirm-ko/mobile-before.png) | ![after](land-confirm-ko/mobile-after.png) | ![diff](land-confirm-ko/mobile-diff.png) |
| land-start-en | 1280×720 | ![before](land-start-en/pc-before.png) | ![after](land-start-en/pc-after.png) | ![diff](land-start-en/pc-diff.png) |
| land-start-en | 390×844 | ![before](land-start-en/mobile-before.png) | ![after](land-start-en/mobile-after.png) | ![diff](land-start-en/mobile-diff.png) |
| land-start-ko | 1280×720 | ![before](land-start-ko/pc-before.png) | ![after](land-start-ko/pc-after.png) | ![diff](land-start-ko/pc-diff.png) |
| land-start-ko | 390×844 | ![before](land-start-ko/mobile-before.png) | ![after](land-start-ko/mobile-after.png) | ![diff](land-start-ko/mobile-diff.png) |
