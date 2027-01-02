# 도착한 자리에서 이어서 하기 / Picking up at the destination

First comparison used the latest main when the captures started.

Before `780c45f967178d0882ef77b2fe86460c674259b7`
After `95ec6cb6f60afa837e5c5caff8de6d8a7f7377ea`

집에서는 침대 가까이 가서 잠들기와 낮잠 중에 고릅니다. 이동 직후에는 현장의 다음 동작이 우선입니다. 입장료와 마지막 입장 시각은 누를 때 다시 확인합니다. 다른 시민으로 바뀌거나 자리를 떠나면 이전 선택이 새 시민을 움직이거나 결제하지 않습니다. 단골 식당에서는 혼자 시켰던 메뉴와 친구와 같이 먹었던 메뉴를 구별합니다.

The bedside prompt opens the sleep choices. An activity points to the next action at the destination. Tapping a gate checks the current price and last entry time. Changing bodies or leaving the site cancels stale actions. A regular's solo order stays distinct from the last dish shared with a friend.

각 폴더에서 `before`, `after`, `diff`를 비교하세요. 한 그림 안에서 위는 한국어, 아래는 영어입니다. PC는 1280 x 720, 터치는 390 x 844, 회전한 길 안내는 667 x 375입니다. 각 원본을 같은 크기로 이어 붙이고 픽셀을 대조했습니다.

Compare the three images per device in each folder. The upper view is Korean and the lower view English. Each desktop view is 1280 x 720, each touch view 390 x 844, and the rotated route view 667 x 375. Both original frames in each image were checked pixel for pixel.

같은 입력으로 Chromium에서 게임 모듈을 실행해 화면을 비교했습니다. 동작별로 시간, 위치, 요금, 저장 상태, 다른 참가자나 지연을 고정했습니다. 일부는 조작부와 소품을 분리해 확인한 화면입니다. 실기기, 두 기기 간 통신이나 전 구간의 걸음은 이 사진으로 검증하지 않았습니다.

Chromium ran the game modules with matching inputs. Each scenario controls the relevant clock, location, fare, save state, peer or delay. Some views isolate controls or props. These images do not test physical devices, a live connection between two players or the entire walk to each place.

## 제기동 휴점 처리 반영 뒤 / After the Jegi shop hours change

Before `9f9f3c45f845c7aea137f2a7606cbe8fde446f75`
After `93341c92367f9b93084a8d67bced112b615d4cd5`

제기동 휴점 처리와 방문 규칙은 같은 파일의 import 자리에서 충돌했습니다. 양쪽 변경을 보존하고 문, 가게, 지도상의 활동을 다시 확인했습니다. 다음 폴더들은 재촬영했거나 추가로 찍은 사진입니다.

These folders use the later pair above. Activities away from these shops keep their original comparison. Both sets use the respective main snapshot at capture time.

- `door`
- `downstairs`
- `shortcut`
- `action`
- `cafe-recall`
- `food-recall`
- `peer`
- `kbo-scorebook-focused`
- `kbo-scorebook-return`

## 재현 조건 / Reproduction

- 집에서 침대 옆으로 접근하거나 누른 채로 가구 사이를 이동합니다. 첫 데이터 요청이 실패한 경우는 다음 출입 때 회복되는지도 봅니다.
- Visit a bedside or hold a touch while moving between the bed and the wardrobe. The door case fails the first rules request with HTTP 503, then tries again.
- 식당과 카페는 같은 친구와 주문한 뒤 혼자 다른 메뉴를 고르고 마지막 주문을 묻습니다. 고척은 관람 중 경기 기록에 초점을 둔 채 키나 스틱으로 움직인 뒤 기록을 닫습니다.
- Order with a friend, order something else alone and ask about the previous visit. For the Gocheok record book, use the stick or keyboard with the panel focused, then close the panel. The game day for this pair is January 1, 2027 at noon KST.
- 낚시는 화천의 1월 낮 시간대에 20cm, 35cm의 물고기가 걸리는 입력을 사용합니다. 옆자리 모습은 플레이어의 실제 전송값을 다른 브라우저 화면에서 다시 그립니다.
- For Hwacheon, use a January daytime ticket and set the two catches to 20 and 35 cm. The second page replays the sender's packed gear. The independent retry uses the same script and tap timeout.
- 앱에서 이동하는 경우 목적지에서 실제로 표시된 조작을 누릅니다. 안내판, 다음 표식, 매표소와 체험 위치가 다르면 별도 단계로 기록합니다.
- After an app jump, press the displayed action at the destination. Information, directions to the next stop and entry are separate views where appropriate.
