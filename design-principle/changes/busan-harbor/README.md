# North Port, Busan / 부산 북항

초량동에서 남동쪽으로 본 북항이다. 왼쪽은 항만을 가로지르는 2 km 격자 경계 안쪽에서 바다 반사가 사라진다. 오른쪽은 물길을 따라 반사가 이어진다. 가까이에서는 물빛이 수심과 햇빛에 따라 달라지고, 위에서 보면 같은 부두와 나무가 남아 있다.

Looking southeast from Choryang, the old 2 km overview ended the sea inside the basin. The new mask follows connected water. In the view from above the quay and trees stay on land. The water still changes with depth and lighting.

| View / 시점 | Before / 수정 전 | After / 수정 후 |
| --- | --- | --- |
| 1280 x 640, 6.1 m | ![Close view with a dark corner](pc-before.png) | ![Continuous water in the close view](pc-after.png) |
| 390 x 844, 140 m | ![Dark right angle beside the quay](mobile-before.png) | ![Water beside the same quay](mobile-after.png) |

같은 프레임에서 수면 마스크만 교체했다. 맑은 날 14시 59분, Chromium WebGL 저사양 설정으로 화면 크기 두 가지와 높이 두 가지를 확인했다. 근경은 게임 좌표 (182980, 6.1, 272980), 원경은 (182830, 140, 272600)에서 (183000, 0, 273000)을 바라본다. 주변 도시를 모두 불러오기 전의 수면 비교다. 실제 휴대폰 성능이나 항만 실측 자료는 아니다.

These are frozen-frame comparisons in Chromium WebGL at low detail, clear sky, 14:59. Only the sea mask changes. The shore cover and seven samples were also checked against the streaming build. The test isolates water before distant city detail finishes loading. It does not measure device performance or survey the harbour.

- Baseline mask `dcf7ed0de420d5e70db8ae8e981c1d90df4ea8c9`, candidate `6f01765b5af8818add91b230fc8372d13d2a9f83`.
- Close camera (182980, 6.1, 272980), high camera (182830, 140, 272600), target (183000, 0, 273000), in game metres.
- Same draw calls and triangles before and after. Close 1280 x 640 used 17 draws and 57,641 triangles. High 390 x 844 used 16 draws and 44,794 triangles.
- Run `node tests/sea-map.mjs` for the water and land samples, near and far masks, and mainland estuaries.
