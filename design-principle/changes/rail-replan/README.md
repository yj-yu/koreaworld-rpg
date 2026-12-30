# 철도 환승 진행 유지 / Rail itinerary progress

기준은 7ece674cf2ce2cb9c74d0b78055c9c526444d66e입니다. b988c396b7에서 동일한 철도 모듈을 확인했습니다. 두 화면 모두 Chromium에서 실제 길찾기 모듈과 역 자료, 세션 저장 경로를 사용해 대화상자만 격리했습니다. 오송에서 철암으로 가면서 동백산에 도착한 상태에서 '환승 적게'를 '예상 시간 우선'으로 바꿨습니다. `npm run ui:visual`의 화면 차이는 한국어 PC 0.06%, 모바일 0.18%, 영어 PC 0.14%, 모바일 0.39%입니다. 전환 전에는 오송으로 되돌아가라고 안내했으나 수정 후에는 철암을 다음 목적지로 유지합니다. 수정본 커밋 ID는 PR 본문에 기록합니다.

The isolated Chromium views use the same railway modules, stations and saved journey from Osong to Cheoram at Dongbaeksan. Switching from fewer transfers to faster travel previously pointed back to Osong. The updated planner keeps Cheoram as the next destination when both preferences produce the same itinerary. The PR records the feature revision. No layout or label changes are included.

### KO 1280 x 720

| Before | After | Diff |
| --- | --- | --- |
| ![ko pc before](rail-mode-ko/pc-before.png) | ![ko pc after](rail-mode-ko/pc-after.png) | ![ko pc diff](rail-mode-ko/pc-diff.png) |

### KO 390 x 844

| Before | After | Diff |
| --- | --- | --- |
| ![ko mobile before](rail-mode-ko/mobile-before.png) | ![ko mobile after](rail-mode-ko/mobile-after.png) | ![ko mobile diff](rail-mode-ko/mobile-diff.png) |

### EN 1280 x 720

| Before | After | Diff |
| --- | --- | --- |
| ![en pc before](rail-mode-en/pc-before.png) | ![en pc after](rail-mode-en/pc-after.png) | ![en pc diff](rail-mode-en/pc-diff.png) |

### EN 390 x 844

| Before | After | Diff |
| --- | --- | --- |
| ![en mobile before](rail-mode-en/mobile-before.png) | ![en mobile after](rail-mode-en/mobile-after.png) | ![en mobile diff](rail-mode-en/mobile-diff.png) |
