## Regional atlas comparison / 전국 지도 비교

Before `b3ad60862e962bbba14922615fe735363905d4bf`
After `ec55a19a2e1817d2313475dec6cab56cc81c6780`

Chrome, 1280 x 720 desktop and 390 x 844 emulated touch, DPR 1, Korean and English. Each pair uses the same camera at 0.098 CSS pixels per game metre. The repository visual review tool ran against two local copies of the isolated atlas canvas using their actual map worker, tiles, directories and language data. This excludes the player, hero overlays, HUD and full game startup.

All 12 cases show the new destination after detail tiles arrive. A few minor stop or shop labels move or make room for the new labels. Percentages count pixels where a colour channel changed by more than 12.

Chrome에서 데스크톱 1280 x 720과 터치 모의 화면 390 x 844를 비교했습니다. 화면 배율은 1이고 게임 거리 1 m당 0.098 CSS 픽셀입니다. 실제 지도 모듈, 워커, 지도 타일, 한국어와 영어 데이터를 각 버전에서 불러왔습니다. 플레이어와 랜드마크 표시, HUD, 게임 전체 시작 과정은 포함하지 않았습니다.

태안동학농민혁명기념관, 완도수목원, 철원 고석정꽃밭은 상세 타일이 도착한 뒤에도 총 12개 비교 화면 모두에서 표시됐습니다. 일부 정류장이나 상점 이름은 위치가 달라지거나 새 지명과 겹쳐 표시되지 않습니다.

### taean-ko / pc / 2.38%

| Before | After | Diff |
|---|---|---|
| ![taean-ko pc before](taean-ko/pc-before.png) | ![taean-ko pc after](taean-ko/pc-after.png) | ![taean-ko pc diff](taean-ko/pc-diff.png) |

### wando-ko / pc / 0.98%

| Before | After | Diff |
|---|---|---|
| ![wando-ko pc before](wando-ko/pc-before.png) | ![wando-ko pc after](wando-ko/pc-after.png) | ![wando-ko pc diff](wando-ko/pc-diff.png) |

### cheorwon-ko / pc / 1.82%

| Before | After | Diff |
|---|---|---|
| ![cheorwon-ko pc before](cheorwon-ko/pc-before.png) | ![cheorwon-ko pc after](cheorwon-ko/pc-after.png) | ![cheorwon-ko pc diff](cheorwon-ko/pc-diff.png) |

### taean-en / pc / 3.99%

| Before | After | Diff |
|---|---|---|
| ![taean-en pc before](taean-en/pc-before.png) | ![taean-en pc after](taean-en/pc-after.png) | ![taean-en pc diff](taean-en/pc-diff.png) |

### wando-en / pc / 1.34%

| Before | After | Diff |
|---|---|---|
| ![wando-en pc before](wando-en/pc-before.png) | ![wando-en pc after](wando-en/pc-after.png) | ![wando-en pc diff](wando-en/pc-diff.png) |

### cheorwon-en / pc / 3.29%

| Before | After | Diff |
|---|---|---|
| ![cheorwon-en pc before](cheorwon-en/pc-before.png) | ![cheorwon-en pc after](cheorwon-en/pc-after.png) | ![cheorwon-en pc diff](cheorwon-en/pc-diff.png) |

### taean-ko / mobile / 6.06%

| Before | After | Diff |
|---|---|---|
| ![taean-ko mobile before](taean-ko/mobile-before.png) | ![taean-ko mobile after](taean-ko/mobile-after.png) | ![taean-ko mobile diff](taean-ko/mobile-diff.png) |

### wando-ko / mobile / 1.40%

| Before | After | Diff |
|---|---|---|
| ![wando-ko mobile before](wando-ko/mobile-before.png) | ![wando-ko mobile after](wando-ko/mobile-after.png) | ![wando-ko mobile diff](wando-ko/mobile-diff.png) |

### cheorwon-ko / mobile / 3.42%

| Before | After | Diff |
|---|---|---|
| ![cheorwon-ko mobile before](cheorwon-ko/mobile-before.png) | ![cheorwon-ko mobile after](cheorwon-ko/mobile-after.png) | ![cheorwon-ko mobile diff](cheorwon-ko/mobile-diff.png) |

### taean-en / mobile / 5.59%

| Before | After | Diff |
|---|---|---|
| ![taean-en mobile before](taean-en/mobile-before.png) | ![taean-en mobile after](taean-en/mobile-after.png) | ![taean-en mobile diff](taean-en/mobile-diff.png) |

### wando-en / mobile / 2.07%

| Before | After | Diff |
|---|---|---|
| ![wando-en mobile before](wando-en/mobile-before.png) | ![wando-en mobile after](wando-en/mobile-after.png) | ![wando-en mobile diff](wando-en/mobile-diff.png) |

### cheorwon-en / mobile / 3.91%

| Before | After | Diff |
|---|---|---|
| ![cheorwon-en mobile before](cheorwon-en/mobile-before.png) | ![cheorwon-en mobile after](cheorwon-en/mobile-after.png) | ![cheorwon-en mobile diff](cheorwon-en/mobile-diff.png) |
