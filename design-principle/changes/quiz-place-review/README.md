# 우리 고장 퀴즈의 장소 / Places in a local quiz round

Before e82c6982329a8ecae3d7cebd5bdf7e5bc4d81dda

After ee076408672cd41bbb2c826ab00ca7c50af05f9e

한국어 Chrome에서 PC 1280x720과 터치 390x844로 같은 영월군 문제 세 개를 풀고 결과 화면을 비교했습니다. 기존 결과 화면을 새 장소 목록과 첫 번째 장소를 표시한 뒤의 안내 화면에도 기준으로 사용했습니다.

The Korean Chrome comparison uses a 1280x720 desktop and a 390x844 touch viewport. It answers the same three Yeongwol questions. The original results screen is the baseline for the new list and the confirmation after marking the first place.

실제 퀴즈 모듈과 지역별 자료에 고정된 난수와 메모리상의 지도를 사용한 독립 비교입니다. 게임 전체 화면과 물리 기기는 포함하지 않습니다.

The isolated ui:visual harness uses the actual quiz modules and province files, a fixed random sequence and an in-memory map. It excludes the rest of the game scene and physical devices.

### 퀴즈 결과 / Quiz results

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![results pc before](results/pc-before.png) | ![results pc after](results/pc-after.png) | ![results pc diff](results/pc-diff.png) |
| mobile 390x844 | ![results mobile before](results/mobile-before.png) | ![results mobile after](results/mobile-after.png) | ![results mobile diff](results/mobile-diff.png) |

### 영월군 장소 / Yeongwol places

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![places pc before](places/pc-before.png) | ![places pc after](places/pc-after.png) | ![places pc diff](places/pc-diff.png) |
| mobile 390x844 | ![places mobile before](places/mobile-before.png) | ![places mobile after](places/mobile-after.png) | ![places mobile diff](places/mobile-diff.png) |

### 지도에 표시 / Map marker confirmation

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280x720 | ![marked pc before](marked/pc-before.png) | ![marked pc after](marked/pc-after.png) | ![marked pc diff](marked/pc-diff.png) |
| mobile 390x844 | ![marked mobile before](marked/mobile-before.png) | ![marked mobile after](marked/mobile-after.png) | ![marked mobile diff](marked/mobile-diff.png) |
