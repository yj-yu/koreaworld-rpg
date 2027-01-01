# 지방 도보길과 자전거길 / Regional walking and cycling routes

| | Before | After |
|---|---|---|
| Git | 3a56e4322e2bd88f2c0accfca2f993e42fd8a9b3 | 319b809ed4f078a110fd7cacc6f5192dd131567d |
| Search | [PC](pc-before.png) / [Mobile](mobile-before.png) | [PC](pc-after.png) / [Mobile](mobile-after.png) |
| Routes | [PC](routes/pc-before.png) / [Mobile](routes/mobile-before.png) | [PC](routes/pc-after.png) / [Mobile](routes/mobile-after.png) |
| Course | [PC](course/pc-before.png) / [Mobile](course/mobile-before.png) | [PC](course/pc-after.png) / [Mobile](course/mobile-after.png) |

## 비교 방법

- `npm run ui:visual`로 한국어 Chromium 1280x720과 터치 390x844에서 비교했다.
- 같은 신안군 위치와 비어 있는 최근 검색 기록으로 검색창을 열었다. 내 위치와 서울 바로가기를 그대로 두고 전국 바로가기 위에 코스 진입 버튼을 추가했다.
- 코스 목록에서 제주를 입력하고 첫 결과인 제주환상자전거길 20번 구간을 열었다. 좁은 화면에서는 도표와 선택 도구 아래로 스크롤하면 안내를 시작할 수 있다.
- 양쪽 모두 실제 검색 모듈, 프로젝트 스타일과 같은 모의 플레이어를 사용했다. 새 창은 기존 화면에 대응 요소가 없어 배경과 비교했다. 3D 장면, 실제 이동, 기기별 키보드와 안전 영역은 촬영하지 않았다.
- [검색 차이](pc-diff.png) / [모바일 검색 차이](mobile-diff.png) / [목록](routes/mobile-diff.png) / [구간](course/mobile-diff.png)

## Comparison method

- Ran `npm run ui:visual` in Korean Chromium at 1280x720 and touch 390x844.
- Opened the existing search at the same mock position in Sinan with empty history. The route button sits above nationwide shortcuts. GPS and Seoul shortcuts retain their positions.
- Filtered the atlas for 제주 and opened section 20 of the Jeju cycling route. On narrow screens scroll past the chart and range controls to start guidance.
- Both sides use the game search module and project styles in an isolated fixture. The new panels have no previous counterpart, so their baseline is a blank matte. No 3D scene, real travel, native keyboard or device safe area is captured.
- [Search](pc-diff.png) / [Mobile search](mobile-diff.png) / [Routes](routes/pc-diff.png) / [Course](course/pc-diff.png)
