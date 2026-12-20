# 좁은 창의 시계와 뉴스 / Clock and news at narrow widths

- Before `0cb0573b10a61a07b034238ed3d2719fe96c3817` (main)
- After `94e64704fccde01029a7400f4e8f126f846b9d15` (fix/clock-news-gaps)
- `npm run ui:visual -- --before <main> --after <branch> --scenario design-principle/clock-news.mjs --out design-principle/changes/clock-news`

## 한국어

마우스 탐색 화면에서 661px의 시계와 첫 명령, 320px의 뉴스와 프로필 사이 가로 간격을 비교했다. 661px에서는 이미 두 항목이 다른 줄에 있어 가로 간격이 음수여도 서로 가리지 않는다. 320px에서는 같은 줄의 뉴스와 프로필이 겹쳤다. 글꼴과 버튼 크기는 제품에서 바꾸지 않았다. 창을 좁혔을 때만 표시 사이의 간격을 조정했다. 터치 화면에는 이 변경이 적용되지 않는다.

두 빌드에서 같은 시민(06f517), 동일한 기분과 생활 수치(80%), 인근 시민 18명, 시각 11:11, 뉴스 9개를 표시했다. 안내를 닫고 글자 폭이 넓은 Linux 환경을 재현하기 위해 시계와 프로필에 DejaVu Sans를 사용했다. 화면 배율은 1이며, 3D 캔버스는 비교에서 제외했다. 수치는 각 버튼의 클릭 영역 사이 거리다. 음수는 두 영역의 가로 범위가 겹친 길이다.

## English

Both builds use mouse input, the same citizen (06f517), matching mood and needs (80%), 18 nearby citizens, 11:11, nine news items, the guide closed and device scale 1. DejaVu Sans in the time and profile groups reproduces wider font metrics on Linux. The comparison isolates the controls from the 3D canvas. The table records the horizontal gaps between hit areas. Negative values mean overlapping horizontal spans. At 661px the current baseline already puts the clock on a separate row, so the hit areas are vertically clear. At 320px the controls shared a row and overlapped. The change leaves type sizes, button sizes and touch layouts intact. Only the two affected mouse widths are pictured.

| View | Gap in pixels | Before | After | Diff |
| --- | --- | --- | --- | --- |
| 한국어 661 × 729 | Clock to commands, separate rows | [−3.39](clock-news/ko-before.png) | [+10.61](clock-news/ko-after.png) | [Diff](clock-news/ko-diff.png) |
| English 320 × 729 | News to profile | [−1.39](clock-news/en-before.png) | [+6.61](clock-news/en-after.png) | [Diff](clock-news/en-diff.png) |
