## 화면 비교 / Visual comparison

Before `f54bf48834b092616229944bb765e7d7a842c5b9`

After `9cc9cefad21ac40f5b54769ac2c6cbba9860afe8`

지역 여행의 여행 코스 탭을 열어 영월군 봉래산로를 선택했습니다. 기존 화면에는 두 지점 방문 기능이 없어 같은 코스 목록을 비교 기준으로 유지했습니다.

Ran `npm run ui:visual` with the same regional travel panel, test character at x=0 z=0, 10:00 game time, Korean and English, Chrome PC 1280x720 and touch 320x640. The baseline stays at the course picker for views only available after this change. The district view uses Yeongwol and the last view shows the selected endpoints on Bongnaesan-ro.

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

### 영월군 / Yeongwol

| 기기 / Device | Before | After | Diff |
|---|---|---|---|
| ko pc | ![district-ko/pc before](district-ko/pc-before.png) | ![district-ko/pc after](district-ko/pc-after.png) | ![district-ko/pc diff](district-ko/pc-diff.png) |
| ko mobile | ![district-ko/mobile before](district-ko/mobile-before.png) | ![district-ko/mobile after](district-ko/mobile-after.png) | ![district-ko/mobile diff](district-ko/mobile-diff.png) |
| en pc | ![district-en/pc before](district-en/pc-before.png) | ![district-en/pc after](district-en/pc-after.png) | ![district-en/pc diff](district-en/pc-diff.png) |
| en mobile | ![district-en/mobile before](district-en/mobile-before.png) | ![district-en/mobile after](district-en/mobile-after.png) | ![district-en/mobile diff](district-en/mobile-diff.png) |

### 도로 정보 / Section

| 기기 / Device | Before | After | Diff |
|---|---|---|---|
| ko pc | ![preview-ko/pc before](preview-ko/pc-before.png) | ![preview-ko/pc after](preview-ko/pc-after.png) | ![preview-ko/pc diff](preview-ko/pc-diff.png) |
| ko mobile | ![preview-ko/mobile before](preview-ko/mobile-before.png) | ![preview-ko/mobile after](preview-ko/mobile-after.png) | ![preview-ko/mobile diff](preview-ko/mobile-diff.png) |
| en pc | ![preview-en/pc before](preview-en/pc-before.png) | ![preview-en/pc after](preview-en/pc-after.png) | ![preview-en/pc diff](preview-en/pc-diff.png) |
| en mobile | ![preview-en/mobile before](preview-en/mobile-before.png) | ![preview-en/mobile after](preview-en/mobile-after.png) | ![preview-en/mobile diff](preview-en/mobile-diff.png) |

### 도착 확인 / Check in

| 기기 / Device | Before | After | Diff |
|---|---|---|---|
| ko pc | ![visit-ko/pc before](visit-ko/pc-before.png) | ![visit-ko/pc after](visit-ko/pc-after.png) | ![visit-ko/pc diff](visit-ko/pc-diff.png) |
| ko mobile | ![visit-ko/mobile before](visit-ko/mobile-before.png) | ![visit-ko/mobile after](visit-ko/mobile-after.png) | ![visit-ko/mobile diff](visit-ko/mobile-diff.png) |
| en pc | ![visit-en/pc before](visit-en/pc-before.png) | ![visit-en/pc after](visit-en/pc-after.png) | ![visit-en/pc diff](visit-en/pc-diff.png) |
| en mobile | ![visit-en/mobile before](visit-en/mobile-before.png) | ![visit-en/mobile after](visit-en/mobile-after.png) | ![visit-en/mobile diff](visit-en/mobile-diff.png) |
