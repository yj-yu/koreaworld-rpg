# 서울 시네마틱 화질 비교 / Cinematic rendering in Seoul

| 빌드 / Build | 최고화질 / Ultra | 시네마틱 / Cinematic |
| --- | --- | --- |
| main [`266c794764`](https://github.com/yj-yu/koreaworld-rpg/commit/266c7947645ba2a04f1c875d44268abeabf7a2e9) | `*-before.jpg` | 미지원 / Unavailable |
| PR [`0b35398f37`](https://github.com/yj-yu/koreaworld-rpg/commit/0b35398f375ab77c66977f4b90b8bbe5438c770b) | `*-ultra.jpg` | `*-after.jpg` |

같은 화질에서 달라진 부분은 왼쪽과 가운데 사진에서, 시네마틱을 켰을 때의 변화는 가운데와 오른쪽에서 확인할 수 있습니다. 여름, 한국어, HUD 숨김, Chrome Metal, 1920 x 1080, DPR 1로 촬영했습니다. 브라우저에서도 데스크톱 앱의 최고화질을 비교할 수 있도록 게임의 화질 설정 함수로 양쪽 빌드에 `ultra`를 적용했습니다. 시네마틱에서는 RGBA16F 렌더 타깃을 확인했습니다. 카메라 위치와 회전, 시야각, 시간대, 날씨는 일치합니다. 차량과 사람, 물결의 움직임은 각각 다릅니다.

Compare the left and middle images for changes at Ultra, then the middle and right for the effect of enabling Cinematic. Both builds ran in Chrome on Metal at 1920 x 1080, DPR 1, with Korean UI, summer and the HUD hidden. The game quality API selected the desktop app's Ultra preset in both browser runs. We checked the RGBA16F render target in Cinematic and matched camera positions, rotations, field of view, time of day and weather. Traffic, pedestrians and waves move independently.

## 카메라 / Cameras

| 장면 / Scene | X, Z (m) | 눈높이 / Eye (m) | 방위각, 기울기, 시야각 / Heading, tilt, FOV (°) | 시간과 날씨 / Time, weather |
| --- | --- | --- | --- | --- |
| [한강에서 본 여의도 / Yeouido from the Han River](#water) | -3850, 3420 | 4 | -145, -4, 49 | sunset, clear |
| [강남역 대각빌딩 / Daegak Building near Gangnam Station](#rooms) | 4354, 7651 | 15 | 160, 3, 47 | noon, clear |
| [강남역 교차로 / Gangnam Station intersection](#wet) | 4376, 7605 | 0.81 | 60, -6, 54 | sunset, rain |
| [한강 교각 / Han River bridge pier](#pier) | -3670, 3687 | 10 | -43, -18, 54 | noon, clear |
| [석촌호수 / Seokchon Lake](#lake) | 10656, 6470 | 5 | 25, -6, 52 | sunset, clear |
| [여의도 산책로 / Yeouido footpath](#grass) | -4743, 4380 | 1.23 | -21, -23, 62 | noon, clear |
| [역삼동 가로수 / Yeoksam street trees](#office) | 4412, 7566 | 1.65 | 54, 27, 59 | noon, clear |
| [강남대로 야간 / Gangnam-daero at night](#lights) | 4341, 7568 | 1.65 | -39, 1, 51 | night, rain |
| [남산 노을 / Namsan at sunset](#sky) | 1350, 1590 | 171 | -91, -6, 49 | sunset, clear |

## 그래픽과 소리 / Graphics and sound

같은 빌드에서 `npm run ui:visual`로 한국어 설정 메뉴의 그래픽 화질을 촬영했습니다. PC는 마우스로 자동에서 시네마틱으로 바꿨을 때 선택 표시와 GPU 사용량 안내가 보입니다. 터치 화면은 가로와 세로 모두 자동을 유지하며 시네마틱 버튼이 없습니다. 실시간 미리보기와 시계도 차이 이미지에 표시됩니다. 터치 화면은 브라우저로 재현했으며 휴대폰에서 성능을 측정하지 않았습니다.

The UI comparison uses the same builds and the Korean settings menu captured with `npm run ui:visual`. On desktop, selecting Cinematic with the mouse changes the active button and reveals the GPU usage hint. Both touch layouts stay on Auto without a Cinematic button. The diff includes changes in the live preview and clock. Touch layouts were emulated in the browser. Phone performance was not measured.

### PC 1280 x 720

| 이전 / Before | 변경 / After | 차이 / Diff |
| --- | --- | --- |
| ![pc before](pc-before.png) | ![pc after](pc-after.png) | ![pc diff](pc-diff.png) |

### 터치 세로 / Touch portrait 390 x 844

| 이전 / Before | 변경 / After | 차이 / Diff |
| --- | --- | --- |
| ![mobile before](mobile-before.png) | ![mobile after](mobile-after.png) | ![mobile diff](mobile-diff.png) |

### 터치 가로 / Touch landscape 844 x 390

| 이전 / Before | 변경 / After | 차이 / Diff |
| --- | --- | --- |
| ![landscape before](landscape-before.png) | ![landscape after](landscape-after.png) | ![landscape diff](landscape-diff.png) |

## 게임 화면 / In-game views

### water

한강에서 본 여의도 / Yeouido from the Han River

| main 최고화질 / Ultra | PR 최고화질 / Ultra | PR 시네마틱 / Cinematic |
| --- | --- | --- |
| ![Yeouido from the Han River main](water-before.jpg) | ![Yeouido from the Han River Ultra](water-ultra.jpg) | ![Yeouido from the Han River Cinematic](water-after.jpg) |

### rooms

강남역 대각빌딩 / Daegak Building near Gangnam Station

| main 최고화질 / Ultra | PR 최고화질 / Ultra | PR 시네마틱 / Cinematic |
| --- | --- | --- |
| ![Daegak Building near Gangnam Station main](rooms-before.jpg) | ![Daegak Building near Gangnam Station Ultra](rooms-ultra.jpg) | ![Daegak Building near Gangnam Station Cinematic](rooms-after.jpg) |

### wet

강남역 교차로 / Gangnam Station intersection

| main 최고화질 / Ultra | PR 최고화질 / Ultra | PR 시네마틱 / Cinematic |
| --- | --- | --- |
| ![Gangnam Station intersection main](wet-before.jpg) | ![Gangnam Station intersection Ultra](wet-ultra.jpg) | ![Gangnam Station intersection Cinematic](wet-after.jpg) |

### pier

한강 교각 / Han River bridge pier

| main 최고화질 / Ultra | PR 최고화질 / Ultra | PR 시네마틱 / Cinematic |
| --- | --- | --- |
| ![Han River bridge pier main](pier-before.jpg) | ![Han River bridge pier Ultra](pier-ultra.jpg) | ![Han River bridge pier Cinematic](pier-after.jpg) |

### lake

석촌호수 / Seokchon Lake

| main 최고화질 / Ultra | PR 최고화질 / Ultra | PR 시네마틱 / Cinematic |
| --- | --- | --- |
| ![Seokchon Lake main](lake-before.jpg) | ![Seokchon Lake Ultra](lake-ultra.jpg) | ![Seokchon Lake Cinematic](lake-after.jpg) |

### grass

여의도 산책로 / Yeouido footpath

| main 최고화질 / Ultra | PR 최고화질 / Ultra | PR 시네마틱 / Cinematic |
| --- | --- | --- |
| ![Yeouido footpath main](grass-before.jpg) | ![Yeouido footpath Ultra](grass-ultra.jpg) | ![Yeouido footpath Cinematic](grass-after.jpg) |

### office

역삼동 가로수 / Yeoksam street trees

| main 최고화질 / Ultra | PR 최고화질 / Ultra | PR 시네마틱 / Cinematic |
| --- | --- | --- |
| ![Yeoksam street trees main](office-before.jpg) | ![Yeoksam street trees Ultra](office-ultra.jpg) | ![Yeoksam street trees Cinematic](office-after.jpg) |

### lights

강남대로 야간 / Gangnam-daero at night

| main 최고화질 / Ultra | PR 최고화질 / Ultra | PR 시네마틱 / Cinematic |
| --- | --- | --- |
| ![Gangnam-daero at night main](lights-before.jpg) | ![Gangnam-daero at night Ultra](lights-ultra.jpg) | ![Gangnam-daero at night Cinematic](lights-after.jpg) |

### sky

남산 노을 / Namsan at sunset

| main 최고화질 / Ultra | PR 최고화질 / Ultra | PR 시네마틱 / Cinematic |
| --- | --- | --- |
| ![Namsan at sunset main](sky-before.jpg) | ![Namsan at sunset Ultra](sky-ultra.jpg) | ![Namsan at sunset Cinematic](sky-after.jpg) |
