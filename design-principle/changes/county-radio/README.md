# 우리 고장 방송국 화면 비교

Before `c216d984e9ad6eff030b061d93974c78b9494adc`

After `2d4d554b7082210ecc3edf19b3f50dc5d6caaeeb`

Retry verification `65ade21a862a04f3e8c5df8799fd4baab137ca0a`

지역 여행의 산지 장터에서 방송국을 열어 청송 현장을 취재하고, 취재 내용을 정정한 뒤 송고와 저장 복원을 확인했습니다. main에는 방송국이 없어 산지 장터를 기준으로 삼았습니다. Vite로 빌드한 격리된 휴대폰 패널을 사용했고 지도 이동은 좌표로 대체했습니다.

The rural market is the starting point for the new radio desk. The comparison covers reporting from Cheongsong, correcting an answer, filing the story and reopening the log. The 24 pairs compare the market on main with the original radio branch at 2d4d554b. We separately checked the retry change against that branch and found no visible differences in the same 24 pairs.

방송국 모듈의 첫 요청이 실패하면 같은 탭에서 다시 눌러도 새 요청이 발생하지 않았습니다. 이제 사용자가 다시 열 때만 요청 주소를 갱신합니다. 패널 요청을 연속 두 번 실패시킨 뒤 세 번째에 다시 열리고 그 뒤에는 추가 요청이 없는지 한글과 영어로 확인했습니다. 하위 모듈의 개별 로딩 실패는 검증하지 않았습니다.

- county-radio, rural-week, rural-handset 통과. 260px 폭에서도 실패 후 다시 열었습니다.
- npm run ui:visual로 원래 PR과 수정본을 추가로 비교했습니다. PC 및 모바일 한영 24쌍의 차이는 0.00%였습니다.
- Chromium 141, 390×844, DPR 2, CPU 4배 감속, 한글 재진입 ABBA 각 40회. 2d4d554b 대비 다음 프레임까지 중앙값 30.1 → 29.1ms, p95 50.7 → 48.9ms입니다. 진입 처리 중앙값 27.4 → 26.4ms, p95 43.2 → 45.6ms였습니다. GC 전 힙 증가 중앙값은 77937 → 78197B로 260B 늘었습니다. 닫고 GC 후 잔류 중앙값은 둘 다 0B, p95는 8528B입니다. 전체 3D 게임과 실기기는 측정하지 않았습니다.

| Route | View | Before | After | Diff |
| --- | --- | --- | --- | --- |
| editor-en | 1280×720 | ![before](editor-en/pc-before.png) | ![after](editor-en/pc-after.png) | ![diff](editor-en/pc-diff.png) |
| editor-en | 390×844 | ![before](editor-en/mobile-before.png) | ![after](editor-en/mobile-after.png) | ![diff](editor-en/mobile-diff.png) |
| editor-ko | 1280×720 | ![before](editor-ko/pc-before.png) | ![after](editor-ko/pc-after.png) | ![diff](editor-ko/pc-diff.png) |
| editor-ko | 390×844 | ![before](editor-ko/mobile-before.png) | ![after](editor-ko/mobile-after.png) | ![diff](editor-ko/mobile-diff.png) |
| entry-en | 1280×720 | ![before](entry-en/pc-before.png) | ![after](entry-en/pc-after.png) | ![diff](entry-en/pc-diff.png) |
| entry-en | 390×844 | ![before](entry-en/mobile-before.png) | ![after](entry-en/mobile-after.png) | ![diff](entry-en/mobile-diff.png) |
| entry-ko | 1280×720 | ![before](entry-ko/pc-before.png) | ![after](entry-ko/pc-after.png) | ![diff](entry-ko/pc-diff.png) |
| entry-ko | 390×844 | ![before](entry-ko/mobile-before.png) | ![after](entry-ko/mobile-after.png) | ![diff](entry-ko/mobile-diff.png) |
| home-en | 1280×720 | ![before](editor-en/pc-before.png) | ![after](home-en/pc-after.png) | ![diff](home-en/pc-diff.png) |
| home-en | 390×844 | ![before](editor-en/mobile-before.png) | ![after](home-en/mobile-after.png) | ![diff](home-en/mobile-diff.png) |
| home-ko | 1280×720 | ![before](editor-ko/pc-before.png) | ![after](home-ko/pc-after.png) | ![diff](home-ko/pc-diff.png) |
| home-ko | 390×844 | ![before](editor-ko/mobile-before.png) | ![after](home-ko/mobile-after.png) | ![diff](home-ko/mobile-diff.png) |
| published-en | 1280×720 | ![before](editor-en/pc-before.png) | ![after](published-en/pc-after.png) | ![diff](published-en/pc-diff.png) |
| published-en | 390×844 | ![before](editor-en/mobile-before.png) | ![after](published-en/mobile-after.png) | ![diff](published-en/mobile-diff.png) |
| published-ko | 1280×720 | ![before](editor-ko/pc-before.png) | ![after](published-ko/pc-after.png) | ![diff](published-ko/pc-diff.png) |
| published-ko | 390×844 | ![before](editor-ko/mobile-before.png) | ![after](published-ko/mobile-after.png) | ![diff](published-ko/mobile-diff.png) |
| retry-en | 1280×720 | ![before](editor-en/pc-before.png) | ![after](retry-en/pc-after.png) | ![diff](retry-en/pc-diff.png) |
| retry-en | 390×844 | ![before](editor-en/mobile-before.png) | ![after](retry-en/mobile-after.png) | ![diff](retry-en/mobile-diff.png) |
| retry-ko | 1280×720 | ![before](editor-ko/pc-before.png) | ![after](retry-ko/pc-after.png) | ![diff](retry-ko/pc-diff.png) |
| retry-ko | 390×844 | ![before](editor-ko/mobile-before.png) | ![after](retry-ko/mobile-after.png) | ![diff](retry-ko/mobile-diff.png) |
| story-en | 1280×720 | ![before](editor-en/pc-before.png) | ![after](story-en/pc-after.png) | ![diff](story-en/pc-diff.png) |
| story-en | 390×844 | ![before](editor-en/mobile-before.png) | ![after](story-en/mobile-after.png) | ![diff](story-en/mobile-diff.png) |
| story-ko | 1280×720 | ![before](editor-ko/pc-before.png) | ![after](story-ko/pc-after.png) | ![diff](story-ko/pc-diff.png) |
| story-ko | 390×844 | ![before](editor-ko/mobile-before.png) | ![after](story-ko/mobile-after.png) | ![diff](story-ko/mobile-diff.png) |
