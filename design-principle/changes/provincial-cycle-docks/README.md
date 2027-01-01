# 지역 공공자전거 / Regional bike share

Before `db67bbe0f91d102e05c3d2b5c8a9a13366b03e08`

After `05eb365083f035386bf4672464ee54cfd0c00a13`

## 한국어

게임 휴대폰을 열고 자전거를 빌릴 수 있는 곳을 확인하는 과정입니다. 거창군청에서는 공공자전거 앱에 대여 버튼과 주변 5곳이 표시됩니다. 강진의 비교 지점은 2km 안에 검증한 대여소가 없어 안내를 표시합니다. 서울의 기존 따릉이 대여 버튼에서 주거용 문구인 ‘한 달 월세’를 ‘자전거 대여’로 바로잡았습니다.

`npm run ui:visual`로 Chrome PC 1280×720과 터치 에뮬레이션 360×680에서 한국어로 비교했습니다. 두 버전 모두 오전 10시 30분, 도보 상태입니다. 게임 휴대폰 코드와 화면 크기를 사용한 독립 실행 환경에 도로와 3D 배경을 제공하지 않아 지도 바탕은 비어 있습니다. 별도로 영어 화면과 대여와 반납을 검사했습니다. 실물 휴대폰은 사용하지 않았습니다.

## English

The player opens the phone and checks where to rent a bike. Geochang County Office now offers a rental and lists nearby stations. The Gangjin sample has no verified station within 2 km. The Seoul action now says “Rent bike” instead of “Monthly rent”.

The paired Korean captures use the actual phone modules and frame styles on Chrome desktop (1280×720) and touch emulation (360×680), on foot at 10:30 KST. The isolated phone fixture omits the streamed roads and 3D world, so the street map background is blank. English layout and the payment and return flow were tested separately. The comparison does not measure physical handset performance.

| Location | Game x | Game z |
|---|---:|---:|
| Geochang | 82196 | 208566 |
| Gangjin | -18051 | 326864 |
| Seoul | -101.5 | -4.9 |

### 거창 실행 화면 / Geochang launcher

| Device | Before | After | Diff |
|---|---|---|---|
| pc | ![거창 실행 화면 pc before](geochang-launcher/pc-before.png) | ![거창 실행 화면 pc after](geochang-launcher/pc-after.png) | ![거창 실행 화면 pc diff](geochang-launcher/pc-diff.png) |
| mobile | ![거창 실행 화면 mobile before](geochang-launcher/mobile-before.png) | ![거창 실행 화면 mobile after](geochang-launcher/mobile-after.png) | ![거창 실행 화면 mobile diff](geochang-launcher/mobile-diff.png) |

### 거창군청 대여 / Geochang County Office

| Device | Before | After | Diff |
|---|---|---|---|
| pc | ![거창군청 대여 pc before](geochang-rental/pc-before.png) | ![거창군청 대여 pc after](geochang-rental/pc-after.png) | ![거창군청 대여 pc diff](geochang-rental/pc-diff.png) |
| mobile | ![거창군청 대여 mobile before](geochang-rental/mobile-before.png) | ![거창군청 대여 mobile after](geochang-rental/mobile-after.png) | ![거창군청 대여 mobile diff](geochang-rental/mobile-diff.png) |

### 강진 빈 목록 / Gangjin empty list

| Device | Before | After | Diff |
|---|---|---|---|
| pc | ![강진 빈 목록 pc before](gangjin-empty/pc-before.png) | ![강진 빈 목록 pc after](gangjin-empty/pc-after.png) | ![강진 빈 목록 pc diff](gangjin-empty/pc-diff.png) |
| mobile | ![강진 빈 목록 mobile before](gangjin-empty/mobile-before.png) | ![강진 빈 목록 mobile after](gangjin-empty/mobile-after.png) | ![강진 빈 목록 mobile diff](gangjin-empty/mobile-diff.png) |

### 서울 대여 버튼 / Seoul rental action

| Device | Before | After | Diff |
|---|---|---|---|
| pc | ![서울 대여 버튼 pc before](seoul-rental/pc-before.png) | ![서울 대여 버튼 pc after](seoul-rental/pc-after.png) | ![서울 대여 버튼 pc diff](seoul-rental/pc-diff.png) |
| mobile | ![서울 대여 버튼 mobile before](seoul-rental/mobile-before.png) | ![서울 대여 버튼 mobile after](seoul-rental/mobile-after.png) | ![서울 대여 버튼 mobile diff](seoul-rental/mobile-diff.png) |
