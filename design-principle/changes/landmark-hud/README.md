# 비행 중 장소 이름표 / Place labels in flight

가까운 주요 장소 한 곳은 밝은 바탕에 이름, 유형, 지상 거리를 표시합니다. 다른 장소는 한 줄로 줄이고 가는 선과 점으로 위치를 표시합니다. PC에서 비행 중 최대 8개, 보행 중 6개, 작은 화면에서는 4개까지 표시합니다.

One nearby place shows its name, category and horizontal distance on a light background. Other names occupy a single line with a short stem and dot marking each location. Desktop shows up to eight labels in flight and six on foot. Small screens show up to four.

## 촬영 조건 / Capture conditions

서울 중구에서 북쪽을 향한 한국어 수트 비행 화면입니다. PC 1280x720, 터치 390x844, 위치 (0, 620, 1300), 카메라 각도 0.43 라디안입니다. 비행 모드로 직접 진입했습니다. 시간과 로딩에 따라 배경, 행사와 주변 건물에도 차이가 있습니다.

Korean Sky Suit view facing north in Jung-gu, Seoul. PC 1280x720, touch 390x844, position (0, 620, 1300), camera pitch 0.43 radians. Flight mode was selected directly. Time and terrain streaming also affect buildings, events and the background.

Before d588c0ca, After 80e4571e. Both views use the same local public assets from 87f8cfb0. The previous design is in adf400b9. Walking and English views were not captured.

변경 전 d588c0ca, 변경 후 80e4571e 기준으로 두 화면에 같은 로컬 공용 자료(87f8cfb0)를 사용했습니다. 이전 디자인은 adf400b9에서 확인할 수 있습니다. 보행과 영어 화면은 촬영하지 않았습니다.

| | Before | After | Diff |
| --- | --- | --- | --- |
| PC | ![](pc-before.png) | ![](pc-after.png) | ![](pc-diff.png) |
| Touch | ![](mobile-before.png) | ![](mobile-after.png) | ![](mobile-diff.png) |
