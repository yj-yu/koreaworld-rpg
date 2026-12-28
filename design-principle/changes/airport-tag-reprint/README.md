# 지방 공항 탑승권 재발급 / Regional boarding pass reprint

- Before `98de5512cadc3078690453181279fcb771bcfabd`
- After `a4cb545facb21d9fec2fd88774a3a00093fc3478`

김포행 시험편 KO8132에서 창가 11A를 선택하고 가방을 부친 뒤 같은 편의 통로 11C로 바꿨습니다. 재발급 알림에 이미 맡긴 가방의 수하물표 KO000629가 표시됩니다. 휴대폰에서는 변경 전후 모두 두 줄에 들어갑니다.

On test flight KO8132 to Gimpo, the passenger chose window seat 11A, checked a bag and switched to aisle seat 11C. The reprint now shows the original bag tag KO000629. The message fits on two lines in portrait and one on desktop.

| 언어 / Language | PC 1280 × 720 | Touch 390 × 844 |
| --- | --- | --- |
| 한국어 | 0.43% | 0.38% |
| English | 0.34% | 0.30% |

수속 모듈과 게임 알림 스타일을 별도 페이지에서 실행했습니다. Chromium의 배율은 1이며 휴대폰은 터치 에뮬레이션입니다. 위 값은 전체 화면 중 달라진 픽셀 비율입니다. 문구와 너비에 따른 정렬 외에 다른 차이는 발견하지 못했습니다. 전체 3D 화면과 실기기는 비교하지 않았습니다.

The repository’s `ui:visual` script captured isolated pages with the check-in module, toast markup and styles in Chromium at scale 1 with emulated touch on mobile. The inputs from `5eeea993990` and `07fc48b1712` were verified unchanged against the revisions above before repeating the capture. The table shows the fraction of viewport pixels changed. Differences follow the revised text and its alignment. This check excludes the 3D scene and physical devices.

### ko · pc

| Before | After | Diff |
| --- | --- | --- |
| ![Before](reprint-ko/pc-before.png) | ![After](reprint-ko/pc-after.png) | ![Diff](reprint-ko/pc-diff.png) |

### ko · mobile

| Before | After | Diff |
| --- | --- | --- |
| ![Before](reprint-ko/mobile-before.png) | ![After](reprint-ko/mobile-after.png) | ![Diff](reprint-ko/mobile-diff.png) |

### en · pc

| Before | After | Diff |
| --- | --- | --- |
| ![Before](reprint-en/pc-before.png) | ![After](reprint-en/pc-after.png) | ![Diff](reprint-en/pc-diff.png) |

### en · mobile

| Before | After | Diff |
| --- | --- | --- |
| ![Before](reprint-en/mobile-before.png) | ![After](reprint-en/mobile-after.png) | ![Diff](reprint-en/mobile-diff.png) |
