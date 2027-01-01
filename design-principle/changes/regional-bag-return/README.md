# 여수공항 수하물 찾기 / Yeosu baggage claim

- Before `2372e58151fcc3063a533f7f21548f0073aa1440`
- After `a2298f25f89f5aa877effa8bd9b5494295093acd` + `6c4d11d1ecddf5bfa4954b5a042902844339c26b`

여수공항(RSU)에 도착해 14C에서 일어난 승객과 좌석 기록이 없어 탑승교 입구에서 내린 승객을 비교했습니다. 두 경우 모두 도착 즉시 가방을 받았다는 기존 문구 대신 1층 중앙 벨트를 안내합니다. 14C 승객은 통로와 탑승교를 지나 중앙 계단을 내려갔습니다. 벨트에서 수하물표 KO000629와 수령 알림을 확인했습니다. 번호가 없는 이전 기록도 수령 안내가 나옵니다. 기존 버전은 벨트에서 알림이 없어 비교 화면이 비어 있습니다.

At Yeosu (RSU), passengers arriving at 14C and at the bridge entrance without a seat record now get directions to the central belt on 1F. The 14C passenger walked forward, crossed the bridge and descended the stairs. Pickup showed KO000629 or a confirmation without a number for older tickets. Both pickup baselines are blank because the previous version had already returned the bag on arrival.

저장소의 `ui:visual` 도구로 두 버전의 실제 도착과 보행 로직, 번역, 알림 스타일을 불러와 알림만 비교했습니다. Chromium 배율 1, PC 1280 × 720, 터치 에뮬레이션 390 × 844 환경에서 화면 밖으로 벗어난 안내는 없었습니다. 아래 비율은 전체 화면 중 달라진 픽셀 비율입니다. 실기기와 전체 3D 장면은 비교하지 않았습니다.

The repository’s `ui:visual` tool isolated the game toast using each revision’s arrival and walking logic, translations and styles. Chromium at scale 1 kept each notice inside the 1280 × 720 desktop and 390 × 844 emulated touch viewports. Percentages measure changed viewport pixels. This comparison excludes physical devices and full 3D scenes.

## 14C 하차 / Arrival at 14C

| View | Before | After | Diff |
| --- | --- | --- | --- |
| ko pc 0.48% | ![aisle-ko pc before](aisle-ko/pc-before.png) | ![aisle-ko pc after](aisle-ko/pc-after.png) | ![aisle-ko pc diff](aisle-ko/pc-diff.png) |
| ko mobile 0.93% | ![aisle-ko mobile before](aisle-ko/mobile-before.png) | ![aisle-ko mobile after](aisle-ko/mobile-after.png) | ![aisle-ko mobile diff](aisle-ko/mobile-diff.png) |
| en pc 0.32% | ![aisle-en pc before](aisle-en/pc-before.png) | ![aisle-en pc after](aisle-en/pc-after.png) | ![aisle-en pc diff](aisle-en/pc-diff.png) |
| en mobile 0.75% | ![aisle-en mobile before](aisle-en/mobile-before.png) | ![aisle-en mobile after](aisle-en/mobile-after.png) | ![aisle-en mobile diff](aisle-en/mobile-diff.png) |

## 좌석 미기록 / No seat record

| View | Before | After | Diff |
| --- | --- | --- | --- |
| ko pc 0.41% | ![bridge-ko pc before](bridge-ko/pc-before.png) | ![bridge-ko pc after](bridge-ko/pc-after.png) | ![bridge-ko pc diff](bridge-ko/pc-diff.png) |
| ko mobile 0.86% | ![bridge-ko mobile before](bridge-ko/mobile-before.png) | ![bridge-ko mobile after](bridge-ko/mobile-after.png) | ![bridge-ko mobile diff](bridge-ko/mobile-diff.png) |
| en pc 0.32% | ![bridge-en pc before](bridge-en/pc-before.png) | ![bridge-en pc after](bridge-en/pc-after.png) | ![bridge-en pc diff](bridge-en/pc-diff.png) |
| en mobile 0.80% | ![bridge-en mobile before](bridge-en/mobile-before.png) | ![bridge-en mobile after](bridge-en/mobile-after.png) | ![bridge-en mobile diff](bridge-en/mobile-diff.png) |

## 수하물표 확인 / Tagged bag

| View | Before | After | Diff |
| --- | --- | --- | --- |
| ko pc 1.40% | ![belt-ko pc before](belt-ko/pc-before.png) | ![belt-ko pc after](belt-ko/pc-after.png) | ![belt-ko pc diff](belt-ko/pc-diff.png) |
| ko mobile 4.58% | ![belt-ko mobile before](belt-ko/mobile-before.png) | ![belt-ko mobile after](belt-ko/mobile-after.png) | ![belt-ko mobile diff](belt-ko/mobile-diff.png) |
| en pc 1.61% | ![belt-en pc before](belt-en/pc-before.png) | ![belt-en pc after](belt-en/pc-after.png) | ![belt-en pc diff](belt-en/pc-diff.png) |
| en mobile 4.58% | ![belt-en mobile before](belt-en/mobile-before.png) | ![belt-en mobile after](belt-en/mobile-after.png) | ![belt-en mobile diff](belt-en/mobile-diff.png) |

## 번호 없는 수하물 / Legacy ticket

| View | Before | After | Diff |
| --- | --- | --- | --- |
| ko pc 0.77% | ![legacy-ko pc before](legacy-ko/pc-before.png) | ![legacy-ko pc after](legacy-ko/pc-after.png) | ![legacy-ko pc diff](legacy-ko/pc-diff.png) |
| ko mobile 1.96% | ![legacy-ko mobile before](legacy-ko/mobile-before.png) | ![legacy-ko mobile after](legacy-ko/mobile-after.png) | ![legacy-ko mobile diff](legacy-ko/mobile-diff.png) |
| en pc 1.04% | ![legacy-en pc before](legacy-en/pc-before.png) | ![legacy-en pc after](legacy-en/pc-after.png) | ![legacy-en pc diff](legacy-en/pc-diff.png) |
| en mobile 2.61% | ![legacy-en mobile before](legacy-en/mobile-before.png) | ![legacy-en mobile after](legacy-en/mobile-after.png) | ![legacy-en mobile diff](legacy-en/mobile-diff.png) |
