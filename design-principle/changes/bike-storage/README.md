## 화면 비교 / Visual comparison

Before `208a1f46f0a266a28ae381d854717a0141b8dce8`

After `067ea322bd32928d89f574a277aac161a4db31f4`

지역 여행의 여행 코스 탭을 열어 거창군을 고르고 공기 주입기와 버스를 함께 선택했습니다. 기존 화면에는 보관소 기능이 없어 같은 코스 목록을 비교 기준으로 유지했습니다.

Ran `npm run ui:visual` with the same regional travel panel, test character at x=0 z=0, 10:00 game time, Korean and English, Chrome PC 1280x720 and touch 320x640. The baseline stays at the course picker for views only available after this change. The district view uses Geochang and the last view combines air pumps with nearby bus stops.

### 여행 코스 / Courses

| 기기 / Device | Before | After | Diff |
|---|---|---|---|
| ko pc | ![picker-ko/pc before](picker-ko/pc-before.png) | ![picker-ko/pc after](picker-ko/pc-after.png) | ![picker-ko/pc diff](picker-ko/pc-diff.png) |
| ko mobile | ![picker-ko/mobile before](picker-ko/mobile-before.png) | ![picker-ko/mobile after](picker-ko/mobile-after.png) | ![picker-ko/mobile diff](picker-ko/mobile-diff.png) |
| en pc | ![picker-en/pc before](picker-en/pc-before.png) | ![picker-en/pc after](picker-en/pc-after.png) | ![picker-en/pc diff](picker-en/pc-diff.png) |
| en mobile | ![picker-en/mobile before](picker-en/mobile-before.png) | ![picker-en/mobile after](picker-en/mobile-after.png) | ![picker-en/mobile diff](picker-en/mobile-diff.png) |

### 지역 선택 / Districts

| 기기 / Device | Before | After | Diff |
|---|---|---|---|
| ko pc | ![areas-ko/pc before](areas-ko/pc-before.png) | ![areas-ko/pc after](areas-ko/pc-after.png) | ![areas-ko/pc diff](areas-ko/pc-diff.png) |
| ko mobile | ![areas-ko/mobile before](areas-ko/mobile-before.png) | ![areas-ko/mobile after](areas-ko/mobile-after.png) | ![areas-ko/mobile diff](areas-ko/mobile-diff.png) |
| en pc | ![areas-en/pc before](areas-en/pc-before.png) | ![areas-en/pc after](areas-en/pc-after.png) | ![areas-en/pc diff](areas-en/pc-diff.png) |
| en mobile | ![areas-en/mobile before](areas-en/mobile-before.png) | ![areas-en/mobile after](areas-en/mobile-after.png) | ![areas-en/mobile diff](areas-en/mobile-diff.png) |

### 거창군 / Geochang

| 기기 / Device | Before | After | Diff |
|---|---|---|---|
| ko pc | ![district-ko/pc before](district-ko/pc-before.png) | ![district-ko/pc after](district-ko/pc-after.png) | ![district-ko/pc diff](district-ko/pc-diff.png) |
| ko mobile | ![district-ko/mobile before](district-ko/mobile-before.png) | ![district-ko/mobile after](district-ko/mobile-after.png) | ![district-ko/mobile diff](district-ko/mobile-diff.png) |
| en pc | ![district-en/pc before](district-en/pc-before.png) | ![district-en/pc after](district-en/pc-after.png) | ![district-en/pc diff](district-en/pc-diff.png) |
| en mobile | ![district-en/mobile before](district-en/mobile-before.png) | ![district-en/mobile after](district-en/mobile-after.png) | ![district-en/mobile diff](district-en/mobile-diff.png) |

### 공기 주입기와 버스 / Pump and bus

| 기기 / Device | Before | After | Diff |
|---|---|---|---|
| ko pc | ![pump-ko/pc before](pump-ko/pc-before.png) | ![pump-ko/pc after](pump-ko/pc-after.png) | ![pump-ko/pc diff](pump-ko/pc-diff.png) |
| ko mobile | ![pump-ko/mobile before](pump-ko/mobile-before.png) | ![pump-ko/mobile after](pump-ko/mobile-after.png) | ![pump-ko/mobile diff](pump-ko/mobile-diff.png) |
| en pc | ![pump-en/pc before](pump-en/pc-before.png) | ![pump-en/pc after](pump-en/pc-after.png) | ![pump-en/pc diff](pump-en/pc-diff.png) |
| en mobile | ![pump-en/mobile before](pump-en/mobile-before.png) | ![pump-en/mobile after](pump-en/mobile-after.png) | ![pump-en/mobile diff](pump-en/mobile-diff.png) |
