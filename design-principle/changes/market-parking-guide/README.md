## 상설시장 공영주차장 화면 비교 / Public parking near permanent markets

Before `eaf264cd02dd8d8d0a3f057dfef92754826e6051`

After `d7adc26cf7f7324d6b95e4ee973beae8d03848ae`

같은 위치에서 강원을 선택하고 강릉서부시장을 확인했습니다. 가까운 곳은 49m 거리의 유료 54면, 무료만 선택하면 78m 거리의 무료 14면으로 바뀝니다. 주차장 기능이 없던 변경 전에는 같은 시장을 기준으로 비교합니다. 새 안내에서는 가장 가까운 주차장과 무료로 등록된 주차장을 번갈아 표시합니다. 무료 필터를 바꿀 때는 자료를 다시 요청하지 않습니다.

The fixture opens the permanent market directory at game position (168780, -20925) and selects Gangwon. Each comparison keeps the original market list or centers the first card. The new control opens parking details and switches to the nearest free option. The previous version keeps the corresponding market card in view. The map action was checked separately. At Gangneung Seobu Market the 49 m paid lot (54 spaces) changes to a free lot 78 m away (14 spaces).

PC 1280 x 720, mouse. Mobile 320 x 640, touch. Korean and English. Captured with `npm run ui:visual`.

| View | Before | After | Diff |
| --- | --- | --- | --- |
| 시장 목록 / Directory ko pc | ![directory ko pc before](directory-ko/pc-before.png) | ![directory ko pc after](directory-ko/pc-after.png) | ![directory ko pc diff](directory-ko/pc-diff.png) |
| 시장 목록 / Directory ko mobile | ![directory ko mobile before](directory-ko/mobile-before.png) | ![directory ko mobile after](directory-ko/mobile-after.png) | ![directory ko mobile diff](directory-ko/mobile-diff.png) |
| 시장 목록 / Directory en pc | ![directory en pc before](directory-en/pc-before.png) | ![directory en pc after](directory-en/pc-after.png) | ![directory en pc diff](directory-en/pc-diff.png) |
| 시장 목록 / Directory en mobile | ![directory en mobile before](directory-en/mobile-before.png) | ![directory en mobile after](directory-en/mobile-after.png) | ![directory en mobile diff](directory-en/mobile-diff.png) |
| 가까운 곳 / Nearest lot ko pc | ![nearest ko pc before](nearest-ko/pc-before.png) | ![nearest ko pc after](nearest-ko/pc-after.png) | ![nearest ko pc diff](nearest-ko/pc-diff.png) |
| 가까운 곳 / Nearest lot ko mobile | ![nearest ko mobile before](nearest-ko/mobile-before.png) | ![nearest ko mobile after](nearest-ko/mobile-after.png) | ![nearest ko mobile diff](nearest-ko/mobile-diff.png) |
| 가까운 곳 / Nearest lot en pc | ![nearest en pc before](nearest-en/pc-before.png) | ![nearest en pc after](nearest-en/pc-after.png) | ![nearest en pc diff](nearest-en/pc-diff.png) |
| 가까운 곳 / Nearest lot en mobile | ![nearest en mobile before](nearest-en/mobile-before.png) | ![nearest en mobile after](nearest-en/mobile-after.png) | ![nearest en mobile diff](nearest-en/mobile-diff.png) |
| 무료만 / Free only ko pc | ![free ko pc before](free-ko/pc-before.png) | ![free ko pc after](free-ko/pc-after.png) | ![free ko pc diff](free-ko/pc-diff.png) |
| 무료만 / Free only ko mobile | ![free ko mobile before](free-ko/mobile-before.png) | ![free ko mobile after](free-ko/mobile-after.png) | ![free ko mobile diff](free-ko/mobile-diff.png) |
| 무료만 / Free only en pc | ![free en pc before](free-en/pc-before.png) | ![free en pc after](free-en/pc-after.png) | ![free en pc diff](free-en/pc-diff.png) |
| 무료만 / Free only en mobile | ![free en mobile before](free-en/mobile-before.png) | ![free en mobile after](free-en/mobile-after.png) | ![free en mobile diff](free-en/mobile-diff.png) |
