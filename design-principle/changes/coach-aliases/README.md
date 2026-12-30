## Coach destination search / 고속버스 행선지 검색

Before `3a56e4322e2bd88f2c0accfca2f993e42fd8a9b3`
After `b3da4c5edde2d7edcaf62636d3a44253c5e0f0fa`

The repository visual review tool ran in Chrome on desktop (1280 x 720) and emulated touch (390 x 844), DPR 1. Both versions use the real picker and Chungnam terminal data, a single Taean destination at (-59566, 90821) and a sample fare and distance. This isolated view does not simulate the whole trip.

The test holds the province response until after the player types the Korean terminal alias or Chungnam in English. On main the list stays empty. With the fix, Taean appears without reopening. Input focus and text stay unchanged, and clicking the result returns the original destination.

Chrome에서 데스크톱(1280 x 720)과 터치 모의 화면(390 x 844)을 배율 1로 비교했습니다. 두 버전 모두 실제 행선지 선택창과 충남 터미널 자료를 사용했습니다. 태안행 한 곳에 거리와 운임 예시를 넣은 화면으로 전체 승차 과정은 포함하지 않았습니다.

검색어를 입력한 다음 충남 자료가 도착하도록 했습니다. 기존에는 결과가 계속 비어 있었습니다. 수정 후에는 검색어와 입력 초점이 유지되고 태안이 나타납니다. 선택하면 실제 행선지 이름인 태안이 반환됩니다.

### terminal-ko / pc

| Before | After | Diff |
|---|---|---|
| ![terminal-ko pc before](terminal-ko/pc-before.png) | ![terminal-ko pc after](terminal-ko/pc-after.png) | ![terminal-ko pc diff](terminal-ko/pc-diff.png) |

### terminal-ko / mobile

| Before | After | Diff |
|---|---|---|
| ![terminal-ko mobile before](terminal-ko/mobile-before.png) | ![terminal-ko mobile after](terminal-ko/mobile-after.png) | ![terminal-ko mobile diff](terminal-ko/mobile-diff.png) |

### terminal-en / pc

| Before | After | Diff |
|---|---|---|
| ![terminal-en pc before](terminal-en/pc-before.png) | ![terminal-en pc after](terminal-en/pc-after.png) | ![terminal-en pc diff](terminal-en/pc-diff.png) |

### terminal-en / mobile

| Before | After | Diff |
|---|---|---|
| ![terminal-en mobile before](terminal-en/mobile-before.png) | ![terminal-en mobile after](terminal-en/mobile-after.png) | ![terminal-en mobile diff](terminal-en/mobile-diff.png) |
