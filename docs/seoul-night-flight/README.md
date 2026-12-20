# 서울 야간 비행 / Seoul night flight

강남에서 한강을 향해 본 같은 장면이다. 왼쪽부터 기준 화면, 수정 화면, 차이 강조 화면이다.
각 이미지는 1200x720 PC 화면과 390x844 터치 화면을 DPR 1로 촬영해 WebP로 변환했다.
게임 로더로 건물 9개 구역과 지형 4개 구역을 불러왔다. 수트와 조명, 하늘, 한강을 고정한 WebGL 비교이며 전체 게임 UI, 후처리와 이동 중 프레임 시간은 포함하지 않는다.
건물 위치와 높이는 원본 청크를 따르며 추정 높이도 포함한다. 외곽선 단순화, 옥상 구조, 창문 점등과 차량 불빛은 시각적 근사치다.

The camera looks north from Gangnam. Columns show the base, change and highlighted difference.
The WebGL fixture uses the game loader for nine near chunks and four terrain tiles, plus the suit, sky, Han River and skyline. It excludes the full HUD, post-processing chain and moving frame times. The building source includes estimated heights. Simplified footprints, mechanical crowns, window occupancy and traffic lights are visual estimates.

The camera starts at (4340, y, 8300), looks at (1800, 0, 2700) and pitches down another 0.20 radians. The vertical field of view is 65 degrees. Both captures use the night preset, 28 seconds for water and light motion, Korean locale and DPR 1. The visual review tool compares PNG captures before WebP conversion.

| View | Before | After | Difference |
| --- | --- | --- | --- |
| PC 500 m | ![Before](before-500.webp) | ![After](after-500.webp) | ![Diff](diff-500.webp) |
| PC 850 m | ![Before](before-850.webp) | ![After](after-850.webp) | ![Diff](diff-850.webp) |
| Mobile 500 m | ![Before](mobile-before-500.webp) | ![After](mobile-after-500.webp) | ![Diff](mobile-diff-500.webp) |
| Mobile 850 m | ![Before](mobile-before-850.webp) | ![After](mobile-after-850.webp) | ![Diff](mobile-diff-850.webp) |
