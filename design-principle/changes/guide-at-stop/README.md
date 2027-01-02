# 정류장의 처음 가이드 / First walk at a bus stop

[한국어](#한국어) | [English](#english)

| | Before | After | Diff |
| --- | --- | --- | --- |
| 390x664 | ![Before](mobile-before.png) | ![After](mobile-after.png) | ![Changes](mobile-diff.png) |
| 320x568 | ![Before narrow](compact-before.png) | ![After narrow](compact-after.png) | ![Changes narrow](compact-diff.png) |

| Before | After |
| --- | --- |
| `2c85c36ee571fd1c97a724a6e1a9dba5f02b3a22` | `7260311b5071b544951a19801112e8afed57a2bb` |

## 한국어

한국어 세로 화면에서 처음 가이드 두 번째 단계와 서울역버스환승센터의 접힌 버스 대기 줄을 같이 띄웠다. 7016번 버스가 약 4분 뒤에 도착하는 상황이다. Chromium에서 같은 `#ui-coach`와 `#bus-bar`를 `npm run ui:visual`로 비교했다. 두 버전의 실제 가이드 마크업, 스타일과 메시지 모듈을 사용했다. 정류장 정보와 HUD 높이는 고정했고 3D 배경은 제외했다.

390px에서는 건너뛰기 가운데를 누르면 버스 대기 단추가 눌렸다. 320px에서는 대기 단추가 다음 줄로 내려가 가이드 글을 가렸다. 수정 후에는 두 크기 모두 버스 줄과 가이드 사이가 약 14px다. 건너뛰기로 가이드를 닫고 대기 단추를 누를 수 있다. 실제 가이드와 대기 단추를 함께 확인하려면 `node tests/activity-phone.mjs`를 실행한다.

## English

Use a Korean portrait screen at guide step two with the folded bus notice at Seoul Station. Route 7016 is four minutes away. The manual Chromium comparison uses the guide markup, styles and message module from each revision. It fixes the stop and HUD height, isolates `#ui-coach` and `#bus-bar` and omits the 3D scene.

At 390px the bus button took the tap meant for Skip. At 320px it wrapped onto the lesson text. Both widths now leave about 14px between the two boxes, including room for the extra 9px bus touch target. The player can dismiss the guide and tap the wait button in place. Run `node tests/activity-phone.mjs` for the regression case.
