# 군포 산본역 로데오거리 / Sanbon Station, Gunpo

산본 중심상가의 세 건물을 가로지르는 골목에서 외벽 3면, 점포 15칸을 작업했습니다. 카카오맵 2026년 6월 로드뷰를 2026년 12월 31일에 확인했습니다. 사진의 간판과 기존 지도 상호를 대조해 간판 9개의 방향과 위치를 바꿨습니다. 건물 중심에 모여 있던 점포 좌표와 상호는 유지했습니다.

## 현장과 비교하기 / Compare with Road View

| 촬영 방향 | 확인한 모습과 구현 범위 |
| --- | --- |
| [멀티커피 236°](https://map.kakao.com/?panoid=1211965547&pan=236&zoom=0&map_attribute=ROADVIEW) | 회색 옷가게와 검은 카페 차양, 오른쪽 과일 매대의 노란 천막을 차례로 배치했습니다. 사진의 과일 가게 상호는 게임 명부에서 확인되지 않아 진열대와 천막만 재현했습니다. 이 칸에는 게임이 옆 가게의 멀티커피 간판을 반복해서 표시합니다. |
| [내과 입구 250°](https://map.kakao.com/?panoid=1211965550&pan=250&zoom=0&map_attribute=ROADVIEW) | 베이지색 석재, 나란히 꺾이는 은색 덕트와 환기구, 흰 간판과 파란 글씨를 반영했습니다. 주차장 입구는 게임의 기존 벽과 문을 유지했습니다. |
| [노래연습장 236°](https://map.kakao.com/?panoid=1211965553&pan=236&zoom=0&map_attribute=ROADVIEW) | 루나코인노래연습장의 밝은 간판과 왼쪽 입구를 확인했습니다. |
| [양꼬치집 56°](https://map.kakao.com/?panoid=1211965553&pan=56&zoom=0&map_attribute=ROADVIEW) | 경성양꼬치의 노란 간판과 붉은 차양, 손가네의 검은 간판, 상층부의 푸른 띠와 붉은 세로판을 반영했습니다. |
| [깡우동 모퉁이 56°](https://map.kakao.com/?panoid=1211965556&pan=56&zoom=0&map_attribute=ROADVIEW) | 어두운 벽과 옅은 차양, 금속 배관을 작업했습니다. 게임에서는 건물 사이 통로가 사진보다 넓어 정면을 보려면 같은 위치에서 왼쪽으로 더 돌아야 합니다. |
| [나주설렁탕 236°](https://map.kakao.com/?panoid=1211965559&pan=236&zoom=0&map_attribute=ROADVIEW) | 녹색 글씨와 옆집의 붉은 글씨, 이어지는 아이보리색 간판 위의 붉은 돌출부와 갈색 창 사이 기둥을 구현했습니다. |

The June 2026 panoramas above were reviewed on 31 December 2026. Nine existing business names were matched to the photographed sides of three buildings. The project retains its shop records and building footprints. Shortened signs use the in-game names. Hidden storeys, exact dimensions, colours and displays are estimates. The garage opening, passage width, upper lettering and businesses absent from the map differ. Only game captures are included.

## 게임 화면 / In-game views

카메라 좌표는 `scripts/sanbon/views.json`에 있습니다. 상호가 없는 곳에는 게임의 기본 간판이 보일 수 있습니다.

Desktop 1120 × 630, medium, 13:00. The previous build included the independent Moran changes outside this scene. Traffic and opening hours can vary.

| View | Before | After |
| --- | --- | --- |
| 커피와 과일 / Coffee | ![Coffee before](coffee-before.jpg) | ![Coffee after](coffee-after.jpg) |
| 내과 / Clinic | ![Clinic before](clinic-before.jpg) | ![Clinic after](clinic-after.jpg) |
| 모퉁이 / Passage | ![Passage before](udon-before.jpg) | ![Passage after](udon-after.jpg) |
| 골목 / Lane | ![Lane before](lane-before.jpg) | ![Lane after](lane-after.jpg) |

## 점포 정면 / Storefront details

양꼬치집과 설렁탕집 정면은 자동 카메라 보정으로 다른 거리로 이동하지 않도록 카메라를 고정했습니다. The skewers and soup views use fixed cameras on the lane. See `scripts/sanbon/views.json` for coordinates.

![경성양꼬치와 손가네 / Skewers](skewers-after.jpg)

![깡우동 / Noodle shop](corner-after.jpg)

![나주설렁탕 / Soup shop](soup-after.jpg)

## 모바일 야간 / Mobile at night

Touch emulation, 844 × 390, 21:00.

![멀티커피 / Coffee](coffee-night.jpg)

![양꼬치와 깡우동 / Skewers and noodles](skewers-night.jpg)

![설렁탕과 감자탕 / Soup](soup-night.jpg)
