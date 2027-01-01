# 선착장 환승 안내 화면 비교

Before `9a7012086e937e317de4b0416506bde67c99b9da`

After `3ee3e91fafd01bc395a56e7d02bfcc72ac161439`

섬과 항구에서 육상 연결은 선착장 사이를 이동하는 기능입니다. 버스나 별도 정류장이 없어 기존의 연계버스 문구와 전용 변환 모듈을 제거했습니다. 선착장을 여러 번 바꾸면 각 구간의 양 끝을 보여 주고, 다시 배를 탈 때만 출발 선착장과 예정 시각을 안내합니다.

게임 시각 08:00, 새 여정으로 우도와 산이수동에서 완도항까지의 첫 귀항 경로를 비교했습니다. 성산항에서 완도항을 방문해 60분 머무르는 당일치기의 귀로도 확인했습니다. 가로 넘침은 없었으며 PC 클릭과 모바일 탭으로 선택한 경로의 최종 목적지가 완도항인지 확인했습니다.

The latest build uses commas after transfer waits. The island return panel distinguishes changes of pier from ferry departures. The two mainland routes cover a ferry followed by a road leg and two consecutive road legs. The day trip ends overland without another ferry. We exercised the save callback with a supplied location and clock. This test does not include a live crossing or persistent storage.

`npm run ui:visual` ran against two isolated Vite builds of the return panel with the phone CSS and controls, Korean and English, DPR 1, Asia/Seoul, reduced motion. The capture starts at the first mainland option or the return portion of the day trip.

Chromium 158, 390×844, DPR 2, CPU 4배 감속, ABBA 각 60표본. 성산항, 산이수동, 우도 세 경로를 한 묶음으로 비교했습니다. 첫 시안은 출발 예정 시각을 별도 줄로 더해 처리 p95가 127.6 → 165.5ms로 늘었습니다. 최종안은 대기 시간과 출발 정보를 같은 줄에 표시합니다. GC 전 임시 메모리는 소폭 늘었습니다. 실기기 전체 게임은 측정 범위 밖입니다.

| Simulated mobile, median / p95 | Before | After |
| --- | ---: | ---: |
| Render and layout (ms) | 78.8 / 138.3 | 70.3 / 138.0 |
| Next animation frame (ms) | 83.2 / 148.0 | 72.7 / 144.7 |
| JS heap and buffers (bytes) | 117,896 / 120,120 | 119,260 / 121,480 |
| Retained after GC (bytes) | 0 / 1,456 | 0 / 1,456 |

| Route | View | Before | After | Diff |
| --- | --- | --- | --- | --- |
| sani-en | 1280×720 | ![before](sani-en/pc-before.png) | ![after](sani-en/pc-after.png) | ![diff](sani-en/pc-diff.png) |
| sani-en | 390×844 | ![before](sani-en/mobile-before.png) | ![after](sani-en/mobile-after.png) | ![diff](sani-en/mobile-diff.png) |
| sani-ko | 1280×720 | ![before](sani-ko/pc-before.png) | ![after](sani-ko/pc-after.png) | ![diff](sani-ko/pc-diff.png) |
| sani-ko | 390×844 | ![before](sani-ko/mobile-before.png) | ![after](sani-ko/mobile-after.png) | ![diff](sani-ko/mobile-diff.png) |
| stay-en | 1280×720 | ![before](stay-en/pc-before.png) | ![after](stay-en/pc-after.png) | ![diff](stay-en/pc-diff.png) |
| stay-en | 390×844 | ![before](stay-en/mobile-before.png) | ![after](stay-en/mobile-after.png) | ![diff](stay-en/mobile-diff.png) |
| stay-ko | 1280×720 | ![before](stay-ko/pc-before.png) | ![after](stay-ko/pc-after.png) | ![diff](stay-ko/pc-diff.png) |
| stay-ko | 390×844 | ![before](stay-ko/mobile-before.png) | ![after](stay-ko/mobile-after.png) | ![diff](stay-ko/mobile-diff.png) |
| udo-en | 1280×720 | ![before](udo-en/pc-before.png) | ![after](udo-en/pc-after.png) | ![diff](udo-en/pc-diff.png) |
| udo-en | 390×844 | ![before](udo-en/mobile-before.png) | ![after](udo-en/mobile-after.png) | ![diff](udo-en/mobile-diff.png) |
| udo-ko | 1280×720 | ![before](udo-ko/pc-before.png) | ![after](udo-ko/pc-after.png) | ![diff](udo-ko/pc-diff.png) |
| udo-ko | 390×844 | ![before](udo-ko/mobile-before.png) | ![after](udo-ko/mobile-after.png) | ![diff](udo-ko/mobile-diff.png) |
