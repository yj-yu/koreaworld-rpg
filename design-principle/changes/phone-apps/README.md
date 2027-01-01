# 스마트폰 / Smartphone

한국어 Chrome 기본 스폰에서 PC 1280 × 720, 모바일 390 × 844 터치 에뮬레이션으로 촬영했습니다. 기준 버전은 `2fe07f873`입니다. 홈과 폴더 4개, 활성 앱 29개, 검색과 상세 화면을 포함해 44개 장면입니다. 각 폴더에서 `pc-before.png`, `pc-after.png`, `mobile-before.png`, `mobile-after.png`를 비교하세요.

- 홈의 시간, 일정, 잔액과 바로가기를 고정된 순서로 두고 앱별로 정보의 위계와 색상을 구분했습니다. 카메라 미리보기는 중앙을 잘라 보여 주며 저장 파일은 기존 전체 프레임입니다.
- 새로 추가한 앱 검색(`library`), 지하철 요금 확인(`fare`), 택시 호출 확인(`trip`)은 기존에 독립 화면이 없어 적용 후만 있습니다. 배달은 `order`에서 메뉴와 배달팁을 확인합니다. 댓글은 추천 문구를 수정한 뒤 등록할 수 있습니다.
- 기존 홈과 각 앱은 변경 전 캡처입니다. 추가 상세 화면은 같은 기준 버전의 폰 코드와 스타일을 불러와 촬영했습니다. 수신 화면은 로컬 테스트에서 약속 장소를 지정했습니다. 시간, 날씨, 시민, 차량, 게시글, 잔액과 알림은 실행 시점과 진행 상황에 따라 다릅니다. 시뮬레이션과 예보는 로딩 상태가 포함될 수 있습니다.

Captured at the default spawn in Korean Chrome on desktop (1280 × 720) and with mobile touch emulation (390 × 844). Baseline commit `2fe07f873`. The 44 scenes cover home, four folders, all 29 active apps, search and detail views. Compare each folder's PC and mobile before and after PNGs.

- Home groups time, agenda, balance and shortcuts. Each app uses its own visual hierarchy and colors. The camera previews a center crop and keeps the full frame when saving.
- App search (`library`), subway fare confirmation (`fare`) and taxi confirmation (`trip`) have after captures only because these are new steps. Delivery (`order`) now shows the meal and delivery fee together. Players can edit suggested comments before submitting.
- Baselines for home and the apps were captured before editing. Extra detail views were reproduced with the baseline phone code and styles. The incoming call used a meeting location supplied in a local session. Time, weather, pedestrians, traffic, posts, balances and notifications vary between runs. Some simulation and forecast data may still be loading.
