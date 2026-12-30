# 군 지역 보호수와 국가유산 / County trees and heritage

Before `d05acace97093c202ea669b072b29ca0d5463211`

After `ed8dade809d063f578b1e4575e6e9a4b333ce05c`

한국어 Chrome에서 같은 좌표, 배율과 화면 크기로 지역 지도를 비교했습니다. PC는 1280×720, 모바일은 터치 입력을 켠 390×844입니다. 인제의 석탑, 영동과 옹진의 보호수가 새로 보입니다. 봉화에서는 최대로 확대해도 기존 임기역 이름이 소나무보다 먼저 표시됩니다.

Chrome used Korean labels, identical map centers and zoom, a 1280×720 desktop and a 390×844 touch viewport. Inje gains a pagoda, and Yeongdong and Ongjin gain protected trees. At maximum zoom in Bonghwa, the existing Imgi Station label takes priority over the nearby pine.

실제 지역 지도 렌더러에 각 커밋의 지형, 도로, 지명과 지역 표지 파일을 불러왔습니다. 플레이어, HUD, 별도 작업자가 그리는 건물과 상점은 비교 대상에서 제외했습니다.

The ui:visual scenario loads each revision’s regional map renderer, terrain, roads, base names and local sheets. The isolated canvas excludes the player, HUD, hero markers and worker-rendered buildings and shops. No whole-game or physical handset comparison is implied.

### 인제 한계사지 북 삼층석탑 / Inje pagoda

(120229, -61532), 0.078 px/m

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280×720 | ![inje-monument pc before](inje-monument/pc-before.png) | ![inje-monument pc after](inje-monument/pc-after.png) | ![inje-monument pc diff](inje-monument/pc-diff.png) |
| mobile 390×844 | ![inje-monument mobile before](inje-monument/mobile-before.png) | ![inje-monument mobile after](inje-monument/mobile-after.png) | ![inje-monument mobile diff](inje-monument/mobile-diff.png) |

### 영동 용화면 자계리 느티나무 / Yeongdong zelkova

(68615, 167324), 0.078 px/m

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280×720 | ![yeongdong-tree pc before](yeongdong-tree/pc-before.png) | ![yeongdong-tree pc after](yeongdong-tree/pc-after.png) | ![yeongdong-tree pc diff](yeongdong-tree/pc-diff.png) |
| mobile 390×844 | ![yeongdong-tree mobile before](yeongdong-tree/mobile-before.png) | ![yeongdong-tree mobile after](yeongdong-tree/mobile-after.png) | ![yeongdong-tree mobile diff](yeongdong-tree/mobile-diff.png) |

### 옹진 자월면 이작리 팽나무 / Ongjin hackberry

(-66697, 42737), 0.078 px/m

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280×720 | ![ongjin-tree pc before](ongjin-tree/pc-before.png) | ![ongjin-tree pc after](ongjin-tree/pc-after.png) | ![ongjin-tree pc diff](ongjin-tree/pc-diff.png) |
| mobile 390×844 | ![ongjin-tree mobile before](ongjin-tree/mobile-before.png) | ![ongjin-tree mobile after](ongjin-tree/mobile-after.png) | ![ongjin-tree mobile diff](ongjin-tree/mobile-diff.png) |

### 봉화 임기역 / Bonghwa rail priority

(178542, 73437), 0.19 px/m

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280×720 | ![bonghwa-rail pc before](bonghwa-rail/pc-before.png) | ![bonghwa-rail pc after](bonghwa-rail/pc-after.png) | ![bonghwa-rail pc diff](bonghwa-rail/pc-diff.png) |
| mobile 390×844 | ![bonghwa-rail mobile before](bonghwa-rail/mobile-before.png) | ![bonghwa-rail mobile after](bonghwa-rail/mobile-after.png) | ![bonghwa-rail mobile diff](bonghwa-rail/mobile-diff.png) |
