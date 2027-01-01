# 환승 탑승권 / Boarding pass guidance

Before `3f4534efb58991f9e17345a4b818e7f1a459be0d`

After `52fde4d454690cccf19caa50878baa8fe8c030c0`

김포행 KO531편, 1번 탑승구, 14A석, 위탁 수하물, 탑승 15분 전으로 고정했습니다. 직항에는 기내 안전 안내가 추가됩니다. 환승은 제주행 KO213편과 7번 게이트를 표시합니다. 만료 시각에 다시 열면 다음 편명과 게이트 대신 안내 데스크 문구가 남습니다. 한국어와 영어 모두 가로 넘침 없이 클릭 또는 터치로 닫았습니다. 가로 모드에서는 스크롤 전후를 함께 비교했습니다. 동일한 이미지는 한 파일을 공유합니다.

We ran `npm run ui:visual` on separate Vite builds of the boarding pass dialog. Both builds used the same KO531 fixture to Gimpo with checked luggage, gate 1 and seat 14A. We supplied a connecting pass to Jeju, then tested a pass at its expiry time. Only the valid connection displayed KO213 and gate 7. Landscape content scrolled by 34 px before the change and by 78, 141 and 104 px for direct, connecting and expired trips after it. The footer remained usable. Identical captures share a file.

Chromium 158, Asia/Seoul, DPR 1, reduced motion. The test covers the isolated dialog with supplied data. It does not test ticket issuance or the full game on a physical phone.

한국어 환승 탑승권을 별도로 측정했습니다. 390×844, DPR 2, CPU 4배 감속, ABBA 순서로 워밍업 뒤 각 80회 측정했습니다. 레이아웃 p95가 0.5ms 늘었습니다. 실기기 성능은 확인하지 않았습니다.

| Simulated mobile, median / p95 | Before | After |
| --- | ---: | ---: |
| Open and layout (ms) | 12.0 / 17.1 | 10.7 / 17.6 |
| Next animation frame (ms) | 14.2 / 21.5 | 13.7 / 21.1 |
| JS heap and buffers (bytes) | 34,545 / 35,689 | 31,605 / 32,753 |
| Retained after GC (bytes) | 0 / 696 | 0 / 744 |

| Route / 언어 | View | Before | After | Diff |
| --- | --- | --- | --- | --- |
| direct ko | 1280×720 | ![before](direct-ko/pc-before.png) | ![after](direct-ko/pc-after.png) | ![diff](direct-ko/pc-diff.png) |
| direct ko | 390×844 | ![before](direct-ko/mobile-before.png) | ![after](direct-ko/mobile-after.png) | ![diff](direct-ko/mobile-diff.png) |
| direct ko | 320×640 | ![before](direct-ko/small-before.png) | ![after](direct-ko/small-after.png) | ![diff](direct-ko/small-diff.png) |
| direct ko | 844×390 | ![before](direct-ko/landscape-before.png) | ![after](direct-ko/landscape-after.png) | ![diff](direct-ko/landscape-diff.png) |
| direct ko | 844×390 end | ![before](direct-ko-end/landscape-before.png) | ![after](direct-ko-end/landscape-after.png) | ![diff](direct-ko-end/landscape-diff.png) |
| direct en | 1280×720 | ![before](direct-en/pc-before.png) | ![after](direct-en/pc-after.png) | ![diff](direct-en/pc-diff.png) |
| direct en | 390×844 | ![before](direct-en/mobile-before.png) | ![after](direct-en/mobile-after.png) | ![diff](direct-en/mobile-diff.png) |
| direct en | 320×640 | ![before](direct-en/small-before.png) | ![after](direct-en/small-after.png) | ![diff](direct-en/small-diff.png) |
| direct en | 844×390 | ![before](direct-en/landscape-before.png) | ![after](direct-en/landscape-after.png) | ![diff](direct-en/landscape-diff.png) |
| direct en | 844×390 end | ![before](direct-en-end/landscape-before.png) | ![after](direct-en-end/landscape-after.png) | ![diff](direct-en-end/landscape-diff.png) |
| transfer ko | 1280×720 | ![before](transfer-ko/pc-before.png) | ![after](transfer-ko/pc-after.png) | ![diff](transfer-ko/pc-diff.png) |
| transfer ko | 390×844 | ![before](direct-ko/mobile-before.png) | ![after](transfer-ko/mobile-after.png) | ![diff](transfer-ko/mobile-diff.png) |
| transfer ko | 320×640 | ![before](direct-ko/small-before.png) | ![after](transfer-ko/small-after.png) | ![diff](transfer-ko/small-diff.png) |
| transfer ko | 844×390 | ![before](direct-ko/landscape-before.png) | ![after](direct-ko/landscape-after.png) | ![diff](direct-ko/landscape-diff.png) |
| transfer ko | 844×390 end | ![before](direct-ko-end/landscape-before.png) | ![after](transfer-ko-end/landscape-after.png) | ![diff](transfer-ko-end/landscape-diff.png) |
| transfer en | 1280×720 | ![before](direct-en/pc-before.png) | ![after](transfer-en/pc-after.png) | ![diff](transfer-en/pc-diff.png) |
| transfer en | 390×844 | ![before](direct-en/mobile-before.png) | ![after](transfer-en/mobile-after.png) | ![diff](transfer-en/mobile-diff.png) |
| transfer en | 320×640 | ![before](direct-en/small-before.png) | ![after](transfer-en/small-after.png) | ![diff](transfer-en/small-diff.png) |
| transfer en | 844×390 | ![before](direct-en/landscape-before.png) | ![after](direct-en/landscape-after.png) | ![diff](direct-en/landscape-diff.png) |
| transfer en | 844×390 end | ![before](direct-en-end/landscape-before.png) | ![after](transfer-en-end/landscape-after.png) | ![diff](transfer-en-end/landscape-diff.png) |
| expired ko | 1280×720 | ![before](transfer-ko/pc-before.png) | ![after](expired-ko/pc-after.png) | ![diff](expired-ko/pc-diff.png) |
| expired ko | 390×844 | ![before](direct-ko/mobile-before.png) | ![after](expired-ko/mobile-after.png) | ![diff](expired-ko/mobile-diff.png) |
| expired ko | 320×640 | ![before](direct-ko/small-before.png) | ![after](expired-ko/small-after.png) | ![diff](expired-ko/small-diff.png) |
| expired ko | 844×390 | ![before](direct-ko/landscape-before.png) | ![after](direct-ko/landscape-after.png) | ![diff](direct-ko/landscape-diff.png) |
| expired ko | 844×390 end | ![before](direct-ko-end/landscape-before.png) | ![after](expired-ko-end/landscape-after.png) | ![diff](expired-ko-end/landscape-diff.png) |
| expired en | 1280×720 | ![before](direct-en/pc-before.png) | ![after](expired-en/pc-after.png) | ![diff](expired-en/pc-diff.png) |
| expired en | 390×844 | ![before](direct-en/mobile-before.png) | ![after](expired-en/mobile-after.png) | ![diff](expired-en/mobile-diff.png) |
| expired en | 320×640 | ![before](direct-en/small-before.png) | ![after](expired-en/small-after.png) | ![diff](expired-en/small-diff.png) |
| expired en | 844×390 | ![before](direct-en/landscape-before.png) | ![after](direct-en/landscape-after.png) | ![diff](direct-en/landscape-diff.png) |
| expired en | 844×390 end | ![before](direct-en-end/landscape-before.png) | ![after](expired-en-end/landscape-after.png) | ![diff](expired-en-end/landscape-diff.png) |
