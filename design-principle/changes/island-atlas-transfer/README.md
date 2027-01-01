# 육상 이동 중 섬 도감 화면 비교

Before `34c7fdde63b2792d7f49f4716b92b98e3b0bf2de`

After `df0fe670ecd26d82adca1582942dd43df3fd8414`

저장된 이동 중 섬 도감을 열면 육상 구간에도 먼저 하선하라는 안내가 나왔습니다. 성산항에서 제주항으로 이동한 경우에는 도착 선착장 반경 180m 안에서 방문을 확인하도록 안내합니다. 우도에서 성산항으로 배를 타고 이동한 경우에는 하선 안내를 유지합니다. 도감에서 돌아와 방문 기록을 확인했습니다. 네 가지 해상 대조 화면은 픽셀이 일치했습니다.

We compared the island atlas in two isolated Vite builds at 08:00 game time, using the phone styles, a simulated move and local storage. The road transfer and ferry control ran in Korean and English on desktop and mobile with `npm run ui:visual`. The screenshots show the changed road guidance. No horizontal overflow was observed.

경로를 읽고 주변 선착장을 찾을 때 정적인 선착장 ID 목록을 모듈에서 한 번 생성해 공유합니다. 77개 선착장에 대해 경로 유효성 판정 17,787건과 거리 목록 비교 308건의 결과가 같았습니다. #3641과 #3695를 더한 별도 통합본도 테스트 파일 5개를 통과했습니다.

Chromium 141, 390×844, DPR 2, CPU 4배 감속. 실행 순서를 ABBA와 BAAB로 바꾸고 각 버전에서 워밍업 제외 80회 측정했습니다. 육상은 도감 열기와 복귀를 포함하고 해상은 이동 후 방문 확인까지 측정했습니다. 두 조건에서 임시 힙과 처리 p95는 줄었지만 육상 중앙값과 해상 다음 프레임 p95는 늘었습니다. 전체 게임과 실기기의 성능은 확인하지 못했습니다.

| Simulated mobile, median / p95 | Before | After |
| --- | ---: | ---: |
| Road with atlas (ms) | 87.0 / 180.1 | 88.7 / 159.1 |
| Road next frame (ms) | 114.1 / 212.3 | 116.2 / 197.7 |
| Road heap and buffers (bytes) | 287,797 / 294,041 | 282,175 / 288,423 |
| Ferry interaction (ms) | 65.3 / 155.0 | 63.3 / 153.7 |
| Ferry next frame (ms) | 95.4 / 185.7 | 93.0 / 205.8 |
| Ferry heap and buffers (bytes) | 195,632 / 201,284 | 191,908 / 197,552 |

GC 후 힙 증가 중앙값은 모두 0B입니다. 모듈 초기화 이후에 측정하므로 선착장 ID 목록 자체의 상주 비용은 포함되지 않습니다.

| Route | View | Before | After | Diff |
| --- | --- | --- | --- | --- |
| land-atlas-en | 1280×720 | ![before](land-atlas-en/pc-before.png) | ![after](land-atlas-en/pc-after.png) | ![diff](land-atlas-en/pc-diff.png) |
| land-atlas-en | 390×844 | ![before](land-atlas-en/mobile-before.png) | ![after](land-atlas-en/mobile-after.png) | ![diff](land-atlas-en/mobile-diff.png) |
| land-atlas-ko | 1280×720 | ![before](land-atlas-ko/pc-before.png) | ![after](land-atlas-ko/pc-after.png) | ![diff](land-atlas-ko/pc-diff.png) |
| land-atlas-ko | 390×844 | ![before](land-atlas-ko/mobile-before.png) | ![after](land-atlas-ko/mobile-after.png) | ![diff](land-atlas-ko/mobile-diff.png) |
