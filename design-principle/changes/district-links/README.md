# 시군 연결 코스 화면 비교

Before `26aef5b76f4c539a4e3a29256c4168de7886ce20`

After `a1f6f2f8e7047f0675e7efaaaf4292153bbcfd3f`

동해시의 숨은 산책을 마치면 동해시와 삼척시를 잇는 코스가 생깁니다. 삼척을 검색해 두 도시의 이름과 시작 버튼을 확인하고, 주변 시설에서 경유지 다섯 곳을 조회했습니다. 완주한 연결 코스는 다시 시작할 수 없고 기존 삼척시 코스는 그대로 시작할 수 있습니다. 잠금 상태의 목록은 한글과 영어, 두 화면 크기에서 모두 차이가 없었습니다.

Completing the Donghae walk unlocks a five-stop circuit through Samcheok. Search for Samcheok, open the nearby facilities and check the completed route. Only the completed link disables Start. The locked catalogue is unchanged in all four views.

연결 코스 34개를 복원하고 시설 데이터를 검증했습니다. 숨은 산책, 기존 시군 코스와 도시별 저장 호환 검사도 통과했습니다. 166개 코스의 별칭 검색 11,180건을 이전 결과와 대조했습니다.

Chromium 141 모바일 모의 환경에서 390×844, DPR 2, CPU 4배 감속으로 실행했습니다. 목록을 열고 삼척을 검색한 뒤 다음 프레임까지 측정했습니다. ABBA 순서로 각 40회씩 측정했고 힙은 GC 전 증가량 중앙값입니다. 닫은 뒤 GC 후 잔류 중앙값은 모두 0B였습니다. 실기기와 실제 네트워크는 측정하지 않았습니다.

| 기준 및 해금 상태 | 중앙값 ms | p95 ms | 임시 힙 B |
| --- | ---: | ---: | ---: |
| main 대비 잠금 | 48.9 → 45.3 | 110.5 → 63.7 | 330785 → 180073 |
| main 대비 동해시 | 55.0 → 56.3 | 116.1 → 110.6 | 330593 → 200705 |
| main 대비 전체 | 56.6 → 61.3 | 102.7 → 105.5 | 330593 → 265477 |
| d4a7b32f 대비 잠금 | 39.7 → 34.6 | 74.5 → 51.0 | 345661 → 180073 |
| d4a7b32f 대비 동해시 | 63.2 → 61.0 | 163.1 → 139.9 | 407909 → 200705 |
| d4a7b32f 대비 전체 | 43.9 → 35.5 | 58.3 → 59.3 | 559705 → 265477 |

두 비교는 별도로 실행했습니다. 기존 PR보다 전체 해금 시 임시 힙은 53% 줄고 중앙값은 8.4ms 단축됐습니다. 전체 해금 시 main보다 검색 결과에 연결 카드가 추가되고 중앙값은 4.7ms, p95는 2.8ms 늘었습니다. 기존 PR 대비 전체 해금 p95도 1ms 늘어 지연이 모든 조건에서 개선됐다고 볼 수 없습니다.

| Route | View | Before | After | Diff |
| --- | --- | --- | --- | --- |
| facilities-en | 1280×720 | ![before](facilities-en/pc-before.png) | ![after](facilities-en/pc-after.png) | ![diff](facilities-en/pc-diff.png) |
| facilities-en | 390×844 | ![before](facilities-en/mobile-after.png) | ![after](facilities-en/mobile-after.png) | ![diff](facilities-en/mobile-diff.png) |
| facilities-ko | 1280×720 | ![before](facilities-ko/pc-before.png) | ![after](facilities-ko/pc-after.png) | ![diff](facilities-ko/pc-diff.png) |
| facilities-ko | 390×844 | ![before](facilities-ko/mobile-before.png) | ![after](facilities-ko/mobile-after.png) | ![diff](facilities-ko/mobile-diff.png) |
| finished-en | 1280×720 | ![before](finished-en/pc-before.png) | ![after](finished-en/pc-after.png) | ![diff](finished-en/pc-diff.png) |
| finished-en | 390×844 | ![before](finished-en/mobile-before.png) | ![after](finished-en/mobile-after.png) | ![diff](finished-en/mobile-diff.png) |
| finished-ko | 1280×720 | ![before](finished-ko/pc-before.png) | ![after](finished-ko/pc-after.png) | ![diff](finished-ko/pc-diff.png) |
| finished-ko | 390×844 | ![before](finished-ko/mobile-before.png) | ![after](finished-ko/mobile-after.png) | ![diff](finished-ko/mobile-diff.png) |
| locked-en | 1280×720 | ![before](locked-en/pc-after.png) | ![after](locked-en/pc-after.png) | ![diff](locked-en/pc-diff.png) |
| locked-en | 390×844 | ![before](locked-en/mobile-after.png) | ![after](locked-en/mobile-after.png) | ![diff](locked-en/mobile-diff.png) |
| locked-ko | 1280×720 | ![before](locked-ko/pc-after.png) | ![after](locked-ko/pc-after.png) | ![diff](locked-ko/pc-diff.png) |
| locked-ko | 390×844 | ![before](locked-ko/mobile-after.png) | ![after](locked-ko/mobile-after.png) | ![diff](locked-ko/mobile-diff.png) |
| open-en | 1280×720 | ![before](open-en/pc-before.png) | ![after](open-en/pc-after.png) | ![diff](open-en/pc-diff.png) |
| open-en | 390×844 | ![before](finished-en/mobile-before.png) | ![after](open-en/mobile-after.png) | ![diff](open-en/mobile-diff.png) |
| open-ko | 1280×720 | ![before](open-ko/pc-before.png) | ![after](open-ko/pc-after.png) | ![diff](open-ko/pc-diff.png) |
| open-ko | 390×844 | ![before](finished-ko/mobile-before.png) | ![after](open-ko/mobile-after.png) | ![diff](open-ko/mobile-diff.png) |
