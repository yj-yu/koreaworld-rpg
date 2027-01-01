# 실내 입장 / Indoor entry

[Before, main 7d22e698d](https://github.com/yj-yu/koreaworld-rpg/commit/7d22e698dfb9720b9fe2789293a0598422ddcd38)　[After, 0d9d2d85a](https://github.com/yj-yu/koreaworld-rpg/commit/0d9d2d85a44f6d79d5b8cb69a73c3d78e173845b)

집이나 가게에 들어가면 목적지와 준비 상태가 나타난다. 입장이 끝나면 화면이 사라지고 조작이 돌아온다. 막대는 대기 중임을 나타낸다. 동작 줄이기 설정에서는 막대가 움직이지 않는다.

The screen shows the destination while a room loads. Controls return after entry. The moving line indicates activity and stays still with reduced motion.

한국어 Chrome에서 같은 시민으로 입장했다. 집과 PC방의 첫 실내 모듈 요청을 각각 잠시 보류하고 0.9초 뒤에 촬영했다. 모바일은 터치 에뮬레이션이다. 네트워크 지연은 촬영에만 적용했다.

Both revisions use the same citizen and Chrome in Korean. Each capture was taken 0.9 seconds into a staged network delay on the first room module request. Mobile uses touch emulation. The delay is only for these captures.

| 장소와 화면 / Place and viewport | Before | After |
| --- | --- | --- |
| 우리 집 / Home 1280 × 720 | [<img src="home/pc-before.png" width="420" alt="home pc before">](home/pc-before.png) | [<img src="home/pc-after.png" width="420" alt="home pc after">](home/pc-after.png) |
| 우리 집 / Home 390 × 844 | [<img src="home/mobile-before.png" width="174" alt="home mobile before">](home/mobile-before.png) | [<img src="home/mobile-after.png" width="174" alt="home mobile after">](home/mobile-after.png) |
| PC방 / PC cafe 1280 × 720 | [<img src="shop/pc-before.png" width="420" alt="shop pc before">](shop/pc-before.png) | [<img src="shop/pc-after.png" width="420" alt="shop pc after">](shop/pc-after.png) |
| PC방 / PC cafe 390 × 844 | [<img src="shop/mobile-before.png" width="174" alt="shop mobile before">](shop/mobile-before.png) | [<img src="shop/mobile-after.png" width="174" alt="shop mobile after">](shop/mobile-after.png) |

## UI 비교 / Isolated UI

위와 같은 두 코드 커밋에서 [실내 진입 시나리오](../../indoor-entry.mjs)를 직접 실행했다. 한국어 Chrome, 배율 1, 동작 줄이기, 같은 시민과 시작 시각(11시 04분)을 사용했다. 첫 실내 모듈 요청을 보류하는 동안 전환 UI만 남겼다. 날씨, 카메라와 주변 NPC는 비교에서 가렸다. 집의 단색 Before는 기존에 로딩 UI가 없던 영역이고 PC방의 검은색은 기존 전환 효과다. 주황색은 RGB 중 한 채널이라도 12를 초과해 바뀐 픽셀이다. 두 곳 모두 목적지와 준비 상태가 나타나는 것이 의도한 변화다.

The [entry scenario](../../indoor-entry.mjs) ran manually against the two code revisions above in Korean Chrome at scale 1 with reduced motion, the same citizen and an 11:04 start. Only the transition layer was visible during the held module request. The mask removes weather, camera and nearby NPC variation. Home previously had no loading layer, so its baseline shows the matte. The PC cafe previously faded to black. Orange marks a difference above 12 in any RGB channel. Both destinations now show a name and loading status.

| 장면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| 우리 집 / Home 1280 × 720 | [<img alt="home pc before" width="280" src="isolated/home/pc-before.png">](isolated/home/pc-before.png) | [<img alt="home pc after" width="280" src="isolated/home/pc-after.png">](isolated/home/pc-after.png) | [<img alt="home pc diff" width="280" src="isolated/home/pc-diff.png">](isolated/home/pc-diff.png) |
| 우리 집 / Home 390 × 844 | [<img alt="home mobile before" width="145" src="isolated/home/mobile-before.png">](isolated/home/mobile-before.png) | [<img alt="home mobile after" width="145" src="isolated/home/mobile-after.png">](isolated/home/mobile-after.png) | [<img alt="home mobile diff" width="145" src="isolated/home/mobile-diff.png">](isolated/home/mobile-diff.png) |
| 우리 집 / Home 844 × 390 | [<img alt="home landscape before" width="280" src="isolated/home/landscape-before.png">](isolated/home/landscape-before.png) | [<img alt="home landscape after" width="280" src="isolated/home/landscape-after.png">](isolated/home/landscape-after.png) | [<img alt="home landscape diff" width="280" src="isolated/home/landscape-diff.png">](isolated/home/landscape-diff.png) |
| PC방 / PC cafe 1280 × 720 | [<img alt="shop pc before" width="280" src="isolated/shop/pc-before.png">](isolated/shop/pc-before.png) | [<img alt="shop pc after" width="280" src="isolated/shop/pc-after.png">](isolated/shop/pc-after.png) | [<img alt="shop pc diff" width="280" src="isolated/shop/pc-diff.png">](isolated/shop/pc-diff.png) |
| PC방 / PC cafe 390 × 844 | [<img alt="shop mobile before" width="145" src="isolated/shop/mobile-before.png">](isolated/shop/mobile-before.png) | [<img alt="shop mobile after" width="145" src="isolated/shop/mobile-after.png">](isolated/shop/mobile-after.png) | [<img alt="shop mobile diff" width="145" src="isolated/shop/mobile-diff.png">](isolated/shop/mobile-diff.png) |
| PC방 / PC cafe 844 × 390 | [<img alt="shop landscape before" width="280" src="isolated/shop/landscape-before.png">](isolated/shop/landscape-before.png) | [<img alt="shop landscape after" width="280" src="isolated/shop/landscape-after.png">](isolated/shop/landscape-after.png) | [<img alt="shop landscape diff" width="280" src="isolated/shop/landscape-diff.png">](isolated/shop/landscape-diff.png) |
