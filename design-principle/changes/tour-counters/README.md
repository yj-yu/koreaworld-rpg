# 관광안내소 도로명과 부가서비스 / Visitor information centres

Before `73911ff9cb4114d0019c85d59162831286623ec1`
After `cd9b65cd8d5dde3f96c0b0188445820031654d5f`

PC 1280 x 720 (mouse), mobile 360 x 680 (touch), Chrome.
동일한 지역 안내 화면을 한국어와 영어로 비교했습니다. 기존 525개 핀과 처음 표시하는 다섯 항목은 유지합니다. 도로명과 부가서비스는 요청 시 불러옵니다.
The same first five cards appear on opening. Street addresses and services load on demand.

- Open / 처음 열기
- Road / 남당항로213번길 1-1 검색. 변경 후에만 휠체어 대여 필터를 사용합니다. Before has no address match. After enables the additional lookup and selects wheelchair loan.
- Registration / 남당항 안내소 상세. 이전 화면에서는 같은 안내소를 이름으로 찾습니다. The original search uses the name to reach the same centre. Both mark the original coordinates.

실제 패널 모듈과 CSS를 로컬에서 비교했습니다. 전체 3D 장면, 실기기 키보드, 실제 통신 시간과 현장 대여 가능 여부는 확인하지 않았습니다.
Local panel fixture using the game modules and CSS. Excludes the 3D scene, physical keyboards, network latency and real-time service availability.

| View | Before | After | Diff |
|---|---|---|---|
| open-ko pc | [before](pc-before.png) | [after](pc-after.png) | [diff](pc-diff.png) |
| open-ko mobile | [before](mobile-before.png) | [after](mobile-after.png) | [diff](mobile-diff.png) |
| open-en pc | [before](open-en/pc-before.png) | [after](open-en/pc-after.png) | [diff](open-en/pc-diff.png) |
| open-en mobile | [before](open-en/mobile-before.png) | [after](open-en/mobile-after.png) | [diff](open-en/mobile-diff.png) |
| road-ko pc | [before](road-ko/pc-before.png) | [after](road-ko/pc-after.png) | [diff](road-ko/pc-diff.png) |
| road-ko mobile | [before](road-ko/mobile-before.png) | [after](road-ko/mobile-after.png) | [diff](road-ko/mobile-diff.png) |
| road-en pc | [before](road-en/pc-before.png) | [after](road-en/pc-after.png) | [diff](road-en/pc-diff.png) |
| road-en mobile | [before](road-en/mobile-before.png) | [after](road-en/mobile-after.png) | [diff](road-en/mobile-diff.png) |
| registration-ko pc | [before](registration-ko/pc-before.png) | [after](registration-ko/pc-after.png) | [diff](registration-ko/pc-diff.png) |
| registration-ko mobile | [before](registration-ko/mobile-before.png) | [after](registration-ko/mobile-after.png) | [diff](registration-ko/mobile-diff.png) |
| registration-en pc | [before](registration-en/pc-before.png) | [after](registration-en/pc-after.png) | [diff](registration-en/pc-diff.png) |
| registration-en mobile | [before](registration-en/mobile-before.png) | [after](registration-en/mobile-after.png) | [diff](registration-en/mobile-diff.png) |
