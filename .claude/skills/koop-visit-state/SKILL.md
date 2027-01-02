---
name: koop-visit-state
description: Follow a KO-OP visit through payment, interrupted input, seat release and saving. Use for duplicate charges, stale controls, lost tickets or rewards going to a different player. 중복 청구, 입장권 유실, 시민 변경 뒤 남은 조작과 보상을 추적합니다.
---

# 방문자와 결제 / Visits and payments

[한국어](#한국어) | [English](#english)

## 한국어

경복궁에서 표를 사다가 일어났다. 다시 돈을 내야 할까? 카드 승인이 끝났는지 먼저 확인한다. 결제 전 취소라면 청구와 저장이 모두 0회다. 3,000원을 냈다면 손동작이 끊겨도 그날 입장권은 남는다. `node tests/visit-ticket-interrupt.mjs`로 두 경우를 비교한다.

이태원 램프 배달 수고비가 사라지거나 다른 시민이 이어서 들면 `node tests/places.mjs`로 확인한다. `public/places/itaewon-hill.js`에서 구매한 시민과 짐만 옮기는 시민의 주문을 번갈아 중단한다. 원래 시민에게만 다시 들기가 뜬다. 4만 8천 원을 중복 결제하지 않고 첫 배달 수고비 5천 원은 재시도해도 남는다. 차에 싣기를 끝내야 재미가 15 오른다.

손에 든 새 물건이 사라지면 `node tests/hands-contact.mjs`에서 같은 동작으로 짐을 연달아 든다. `public/interact/hands.js`는 이전 짐을 놓는 요청이 와도 지금 든 짐의 손 모양을 유지해야 한다.

이태원 사방치기 중 시민을 바꾸면 끌려가요. `node tests/places.mjs`에서 첫 점프 도중 시민을 교체하거나 12m 떨어진 곳으로 옮긴다. `public/places/itaewon-hill.js`는 위치를 쓰기 전에 방문자와 거리를 확인해야 한다. 다음 칸 안내와 보상이 남지 않아야 한다. 아홉 칸을 밟고 출발점에 돌아오면 재미가 한 번에 30 오른다.

여행 활동은 시작할 때 `kit.here()`로 방문자를 기억한다. `public/journey/visit/climb.js`와 `public/journey/visit/surf.js`는 이동 중인 사람을 확인한다. `public/journey/visit/stones.js`와 `public/journey/visit/sunrise.js`는 잡아 둔 좌석도 확인한다. `public/journey/visit/temple.js`처럼 접촉이 늦게 오면 완료와 취소 양쪽에서 예전 접촉을 막는다. `node tests/journey-visit.mjs`로 확인한다.

강릉단오제에서 수리취떡 맛보기나 창포물에 머리 감기 액티비티가 멈추면 `public/visit/east/danoje/index.js`에서 공연 상태가 `public/visit/east/site.js`의 `S.act`를 가리지 않는지 본다. `node tests/visit-east2.mjs`로 한 사람이 자리를 떠난 뒤 다시 시작하고, 지난 타이머를 먼저 끝낸다. 새 행동은 계속되고 완료할 때마다 재미가 오른다. 경험치는 같은 날 종목별 첫 완료에만 준다. `node tests/visit-east.mjs`로 간절곶 떡국, 드론 사진, 모래시계 소원도 확인한다.

결제를 기다리다 F키를 눌렀을 때 차량이 호출되면 `node tests/nearby-actions.mjs`로 첫 날짜 갱신 전을 확인한다. `public/visit/east/site.js`에서 일반 결제는 즉시 입력을 잡고, 날짜가 필요한 활동은 달력이 준비될 때까지 기다린다.

1. 안내를 만든 시민과 버튼을 누른 시민을 구별한다. `public/lib/visitor.js`의 `visitor(ctx)`를 안내를 만들 때 호출하고, 반환한 함수를 입력과 비동기 대기 뒤에 다시 확인한다. 같은 좌표에 돌아와도 지하철을 다녀오면 이전 방문은 끝난다. `node tests/nearby-actions.mjs`에서 시민 변경, 순간이동, 지하철 왕복을 비교한다.
2. 지갑 응답을 보류한다. 같은 버튼을 두 번 누르고 응답을 풀어 청구 내역과 발급 건수를 센다. 다음에는 기다리는 동안 멀리 걷거나 장면을 닫는다. `public/visit/kit.js`의 `K.pay`는 세 번째 인자로 거절 처리를 받는다. `public/journey/visit/kit.js`의 `kit.pay`는 같은 자리에 승인 직후 실행하는 함수를 받는다. `node tests/journey-visit-hanbok.mjs`에서 결제가 끝나기 전에 다른 옷으로 바꿔 본다.
3. 자리를 잡은 뒤에도 같은 조작인지 본다. 환선굴은 `public/caves/room.js`에서 입장 직전에 입구와의 거리를, 입장 뒤에는 방과 좌석을 확인한다. 퇴장 직전에 다른 좌석이나 카메라로 바꾼다. 종료 처리를 두 번 호출해 새 조작과 시점이 그대로인지 확인한다.
4. 보상이 확정된 순간에 `samePlayer(ctx)`를 호출한다. 응답이 돌아오면 반환한 함수로 같은 시민인지 확인한다. 완료 뒤 자리를 떠나도 받을 수 있는 보상에만 쓴다. 새 결제를 시작할 때는 방문, 거리와 영업 조건을 다시 검사한다. [플레이 검증](../koop-playtest/SKILL.md#한국어)으로 재미와 저장값을 대조한다.
5. 장소 활동은 `node tests/places.mjs`로 확인한다. `public/places/starfield-library.js`의 공연을 두 번 끝내면 `public/places/places.js`의 `K.reward`가 생활 효과를 두 번, 경험치는 한 번 보낸다. 재미가 안 오르면 `public/data/life.json`의 `acts`에 효과 이름이 있는지 본다. 시민, 거리, 영업 상태를 하나씩 바꿔 이전 안내가 작동하지 않고 새 안내만 작동하는지 확인한다. `public/places/haebangchon-roof.js`에서 유자차를 두 번 주문하고 지갑 응답을 풀면 6,000원만 빠져야 한다.
6. 돗자리 보증금 문제는 `node tests/places.mjs`로 재현한다. `public/places/forest-park.js`에서 손동작 취소, 지갑 지연, 반납, 시민 교체를 시험한다. 20,000원에서 대여료와 보증금으로 8,000원이 빠지면 12,000원이다. `koop:body-save` 때 원래 지갑으로 5,000원을 돌려주고, 이전 반납 버튼을 다시 눌러도 두 지갑의 잔액이 그대로여야 한다.
7. 실내에서 나갔는데도 사진이 찍히거나 오락기 요금이 빠진다면 `node tests/places-hall.mjs`를 실행한다. `public/places/hall.js`에서 입장 중 시민을 바꾸고 이전 안내를 다시 누른다. 별마당도서관은 화면을 그리기 전에 촬영을 취소하면 사진과 보상이 모두 0건이다. 해방촌 오락기(`public/places/haebangchon-market.js`)에서는 거절된 결제를 다시 시도할 수 있어야 한다. 500원 결제 중 일어나면 요금과 새 판 모두 0건이다.
8. 출렁다리 건너기는 `node tests/visit-day-sales.mjs`로 확인한다. `public/skywalks/guide.js`에서 다리 한쪽에 선 시민을 바꾸거나 반대편으로 순간이동한다. 이전 안내가 끼어들거나 완주 기록이 남으면 안 된다. 같은 시민이 걸어서 왕복하면 재미는 두 번, 하루 경험치는 한 번 오른다.

고속터미널 의자가 바뀌면 `node tests/places-hall.mjs`에서 `public/places/express-terminal-hall.js`의 이웃한 두 좌석을 고른다. 앞서 본 좌석이 바뀌거나 찼으면 이전 버튼은 무시한다. 새 안내로 앉은 좌표와 일어난 뒤의 위치도 확인한다.

환선굴에서 입장권이 사라지거나 돈을 두 번 내면 `node tests/visit-day-sales.mjs`로 확인한다. 같은 날 두 번 눌러도 결제와 저장은 한 번이다. 지갑이 열리기 전에 시민을 바꾸면 새 지갑에서 돈이 빠지지 않아야 한다. 다음 날 표를 산 뒤 날짜를 되돌려도 두 날짜의 표가 남아야 한다.

택시를 취소했는데 요금이 빠지면 `node tests/arrival-cancel.mjs`로 위치가 바뀌기 전과 후를 나눈다. 이동 전에 취소하면 청구가 없고 도착 후 구역 로딩 중에 취소하면 이미 한 번 청구된 상태다. 호출을 취소하고 다시 부르는 동작은 `node tests/called-taxi.mjs`로 확인한다.

광장시장에서 마지막 한 입을 먹는 도중 시민이 바뀌면 `node tests/visit-gwangjang-order.mjs`로 확인한다. 음식이 입에 닿기 전엔 재미가 오르지 않는다. 같은 음식을 두 번 주문해 끝까지 먹으면 각각 한 번씩 오른다.

자리를 바꾸면 이전 주문 중 받지 않은 음식만 취소한다. `node tests/shop-advice-run.mjs`에서 직원이 오는 도중 일어났다가 같은 의자와 다른 탁자에 앉아 본다. 이미 대기 중인 타이머가 나중에 울려도 식사와 영수증은 실제로 받은 음식과 일치해야 한다.

새 경계 사례를 찾으면 입력과 응답 순서, 청구 횟수, 남는 표나 조작을 해당 테스트에 고정한다. 이 절차에 바뀐 판단 기준과 재현 명령을 두 언어로 남기고 [안내서](../../../docs/GAME-SKILLS.md#한국어)를 점검한다.

놀이기구에서 외부 시점으로 전환한 다음 순간이동한다. 같은 시민이 계속 걷고 놀이기구가 지정한 거리도 그대로라면 이전 거리로 복귀한다. 새 시민, 새 카메라나 지하철의 시점은 유지한다. `node tests/ride-streaming.mjs`로 롯데월드와 에버랜드에서 늦은 시점 전환 입력까지 확인한다. 구현은 `public/rides/visit.js`에 있다.

## English

A player stands up while buying a Gyeongbokgung ticket. Check whether the card was accepted. Cancelling before payment leaves zero charges and zero saves. After the 3,000 won debit, the day ticket survives an interrupted hand movement. Compare both outcomes with `node tests/visit-ticket-interrupt.mjs`.

For a missing Itaewon lamp delivery fee or an order that follows another visitor, run `node tests/places.mjs`. In `public/places/itaewon-hill.js` alternate between a buyer and a courier. Interrupt both. Only the original visitor can resume their order. The buyer pays 48,000 won once. Keep the 5,000 won first delivery fee through a retry. Award 15 fun only after loading the van.

If a new item disappears from the hands, use `node tests/hands-contact.mjs` to carry two loads in sequence with the same pose. In `public/interact/hands.js` a delayed release for the first item must leave the second in place.

If changing players during Itaewon hopscotch pulls the next player back, run `node tests/places.mjs`. Switch players or move 12 m away mid-hop. Check the visitor and distance in `public/places/itaewon-hill.js` before writing the position. Expect no next-square prompt or reward. Finish nine beats and return to the start to gain 30 fun once.

Capture the visitor with `kit.here()` at the start of a regional activity. Check the moving player in `public/journey/visit/climb.js` and `public/journey/visit/surf.js`. Check the held seat as well in `public/journey/visit/stones.js` and `public/journey/visit/sunrise.js`. For delayed contact in `public/journey/visit/temple.js`, reject old callbacks after success or cancellation. Run `node tests/journey-visit.mjs`.

If washing or tasting rice cake at Gangneung Dano stops working, check that the mask play in `public/visit/east/danoje/index.js` leaves `S.act` from `public/visit/east/site.js` callable. In `node tests/visit-east2.mjs`, walk away, start again and finish the old timer first. The new action stays active. Each completion gives fun and only the first per activity per day earns XP. Run `node tests/visit-east.mjs` for Ganjeolgot soup, drone photos and hourglass wishes.

If F calls a car during payment, run `node tests/nearby-actions.mjs` before the first calendar tick. In `public/visit/east/site.js` the wallet needs the input immediately. A scheduled activity waits for its date.

1. Record the player who saw the offer and the one who used it. Call `visitor(ctx)` in `public/lib/visitor.js` when creating the offer. Check the returned function on input and after each wait. A subway round trip can end a visit at the original coordinates. Use `node tests/nearby-actions.mjs` to compare a body change, a teleport and a subway round trip.
2. Hold the wallet response. Press twice, release the response and count charges and tickets. Repeat while walking away or closing the scene. The third argument of `K.pay` in `public/visit/kit.js` handles a decline. In `public/journey/visit/kit.js`, the third argument of `kit.pay` runs on acceptance. Use `node tests/journey-visit-hanbok.mjs` to switch outfits before the wallet responds.
3. Check who owns the controls during the activity. For Hwanseon Cave, `public/caves/room.js` checks the distance to the entrance before arrival and the room and seat once inside. Replace a seat or camera just before leaving. Run cleanup twice and verify the new controls and view survive.
4. For a completed reward that can arrive after departure, call `samePlayer(ctx)` at completion and check its result function after the wait. For a new payment, check the visit, distance and opening conditions. Follow [Playtest](../koop-playtest/SKILL.md#english) to compare fun with the saved value.
5. Run `node tests/places.mjs` for place activities. Finish the performance in `public/places/starfield-library.js` twice in quick succession. In `public/places/places.js`, `K.reward` should send two need effects and one XP award. If fun stays flat, check the effect name against `acts` in `public/data/life.json`. Change the player, distance and opening status separately. Only a fresh prompt should still work. Order tea twice in `public/places/haebangchon-roof.js` before the wallet responds. Expect a single 6,000 won charge.
6. Check the mat deposit with `node tests/places.mjs`. In `public/places/forest-park.js`, interrupt the handoff, delay the wallet, return the mat and switch bodies. Starting with 20,000 won, paying 8,000 leaves 12,000. On `koop:body-save` the outgoing wallet gets 5,000 back. Press the old return button again and check both balances stay unchanged.
7. For late indoor actions run `node tests/places-hall.mjs`. Switch bodies during entry in `public/places/hall.js` and replay the old prompt. Cancel a Starfield Library photo before the next frame. Expect no print and no reward. Retry a declined payment at the arcade in `public/places/haebangchon-market.js`. Stand up while the 500 won charge is pending and check for zero charges and zero new rounds.
8. For a suspension bridge crossing run `node tests/visit-day-sales.mjs`. In `public/skywalks/guide.js`, change players at one end or teleport to the other. Check for stale board messages and unearned crossings. Walking there and back as the same player earns fun twice and daily XP once.

For a changed terminal seat, use `node tests/places-hall.mjs` with two adjacent seats from `public/places/express-terminal-hall.js`. Ignore a stale prompt if the seat changed or is occupied. Verify the coordinates after sitting with a fresh prompt and after standing up.

On a ride, switch to the outside view and teleport. Restore the original distance only for the same walker with the ride's zoom still in effect. Preserve the view for another person, a replacement camera or the metro. Run `node tests/ride-streaming.mjs` at Lotte World and Everland, including one late camera input. See `public/rides/visit.js`.

If a Hwanseon ticket disappears or payment repeats, run `node tests/visit-day-sales.mjs`. Two taps on the same day must charge and save once. When switching players with a ticket payment pending, check the new wallet stays untouched. Buy tomorrow's pass and return to today. Both passes must survive.

If the wallet was charged for a cancelled taxi ride, use `node tests/arrival-cancel.mjs` to separate cancellation before a move from interruption after it. Expect zero charges before the move and one after it. Check cancelling and calling again with `node tests/called-taxi.mjs`.

If players switch while eating the last bite at Gwangjang Market, run `node tests/visit-gwangjang-order.mjs`. Expect no fun before food reaches the mouth and one gain for each of two finished meals.

When a diner changes seats, cancel only the undelivered part of the order. In `node tests/shop-advice-run.mjs`, stand up while the server is on the way, return to the same chair and then change tables. Even if an old timer fires, the meals and receipt must match the dishes actually served.

For a new boundary case, keep the input order, response order, charge count and surviving ticket or controls in the relevant test. Record the new decision and reproducer here in both languages and check the [guide](../../../docs/GAME-SKILLS.md#english).
