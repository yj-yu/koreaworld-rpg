# 정류장에서 인사하고 버스 타기 / Greeting and boarding at the stop

[한국어](#한국어) | [English](#english)

| | Before | After | Diff |
| --- | --- | --- | --- |
| EN 667x375 | ![EN 667x375 before](en-before.png) | ![EN 667x375 after](en-after.png) | ![EN 667x375 diff](en-diff.png) |
| KO 667x375 | ![KO 667x375 before](ko-before.png) | ![KO 667x375 after](ko-after.png) | ![KO 667x375 diff](ko-diff.png) |
| EN 568x320 | ![EN 568x320 before](short-before.png) | ![EN 568x320 after](short-after.png) | ![EN 568x320 diff](short-diff.png) |
| EN 844x390 | ![EN 844x390 before](wide-before.png) | ![EN 844x390 after](wide-after.png) | ![EN 844x390 diff](wide-diff.png) |
| EN 320x568 | ![EN 320x568 before](narrow-before.png) | ![EN 320x568 after](narrow-after.png) | ![EN 320x568 diff](narrow-diff.png) |

| Before | After |
| --- | --- |
| `2c85c36ee571fd1c97a724a6e1a9dba5f02b3a22` | `7260311b5071b544951a19801112e8afed57a2bb` |

## 한국어

선릉역 8번 출구에서 146번, 341번, 360번 버스를 기다리는 상황이다. 가로 667px에서는 영문 탑승 버튼의 터치 범위가 오른쪽 동작 버튼과 약 9px 겹쳤다. 이제 6px 이상 떨어져 있다. 가로 568px에서는 인사가 같이 보일 때 화면 아래로 밀려났던 세 가지 버스 동작도 모두 누를 수 있다. 세로 320px에서 화면 왼쪽을 벗어나던 2px도 확인했다.

Chromium의 터치 모드에서 같은 정류장 문구, 화면 크기와 HUD 너비로 비교했다. 각 버전의 스타일을 쓰고 배경과 버스 도착 시각은 고정했다. 수정 후 보이는 버튼을 하나씩 눌러 해당 버튼만 입력을 받는지 확인했다. 모바일 전용 변경이다.

## English

The folded notice at Seolleung Station exit 8 shows routes 146, 341 and 360. At 667px in English, the extended boarding target overlapped a contextual button by nearly 9px. They now have 6px of clearance. At 568px all three actions stay on screen with Greet visible. At 320px in portrait the left edge of the targets moved from -2px to 0.

The Chromium touch comparison uses `npm run ui:visual` with the styles from each revision. It isolates `#bus-bar` and `#mb-ctx` against a plain background. For each pair the stop, times, labels and HUD width stay fixed. Tapping each visible control on the revised page fired the matching button in order. Only the phone layout changed.

Build the game and run `npm run ui:verify -- --vp sport --lang en`. The journey check rotates the phone through 844x390 and 667x375 and back to portrait. Repeat with `--lang ko`.
