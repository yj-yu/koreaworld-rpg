---
name: koop-visit-state
description: Follow a KO-OP visit through payment, interrupted input, seat release and saving. Use for duplicate charges, stale controls, lost tickets or rewards going to a different player. 중복 청구, 입장권 유실, 시민 변경 뒤 남은 조작과 보상을 추적합니다.
---

# 방문자와 결제 / Visits and payments

[한국어](#한국어) | [English](#english)

## 한국어

경복궁에서 표를 사다가 일어났다. 다시 돈을 내야 할까? 카드 승인이 끝났는지 먼저 확인한다. 결제 전 취소라면 청구와 저장이 모두 0회다. 3,000원을 냈다면 손동작이 끊겨도 그날 입장권은 남는다. `node tests/visit-ticket-interrupt.mjs`로 두 경우를 비교한다.

1. 안내를 만든 시민과 버튼을 누른 시민을 구별한다. `public/lib/visitor.js`의 `visitor(ctx)`를 안내를 만들 때 호출하고, 반환한 함수를 입력과 비동기 대기 뒤에 다시 확인한다. 같은 좌표에 돌아와도 지하철을 다녀오면 이전 방문은 끝난다. `node tests/nearby-actions.mjs`에서 시민 변경, 순간이동, 지하철 왕복을 비교한다.
2. 지갑 응답을 보류한다. 같은 버튼을 두 번 누르고 응답을 풀어 청구 내역과 발급 건수를 센다. 다음에는 기다리는 동안 멀리 걷거나 장면을 닫는다. `public/visit/kit.js`의 `K.pay`는 세 번째 인자로 거절 처리를 받는다. `public/journey/visit/kit.js`의 `kit.pay`는 같은 자리에 승인 직후 실행하는 함수를 받는다. `node tests/journey-visit-hanbok.mjs`에서 결제가 끝나기 전에 다른 옷으로 바꿔 본다.
3. 자리를 잡은 뒤에도 같은 조작인지 본다. 환선굴은 `public/caves/room.js`에서 입장 직전에 입구와의 거리를, 입장 뒤에는 방과 좌석을 확인한다. 퇴장 직전에 다른 좌석이나 카메라로 바꾼다. 종료 처리를 두 번 호출해 새 조작과 시점이 그대로인지 확인한다.
4. 보상이 확정된 순간에 `samePlayer(ctx)`를 호출한다. 응답이 돌아오면 반환한 함수로 같은 시민인지 확인한다. 완료 뒤 자리를 떠나도 받을 수 있는 보상에만 쓴다. 새 결제를 시작할 때는 방문, 거리와 영업 조건을 다시 검사한다. [플레이 검증](../koop-playtest/SKILL.md#한국어)으로 재미와 저장값을 대조한다.

새 경계 사례를 찾으면 입력과 응답 순서, 청구 횟수, 남는 표나 조작을 해당 테스트에 고정한다. 이 절차에 바뀐 판단 기준과 재현 명령을 두 언어로 남기고 [안내서](../../../docs/GAME-SKILLS.md#한국어)를 점검한다.

## English

A player stands up while buying a Gyeongbokgung ticket. Check whether the card was accepted. Cancelling before payment leaves zero charges and zero saves. After the 3,000 won debit, the day ticket survives an interrupted hand movement. Compare both outcomes with `node tests/visit-ticket-interrupt.mjs`.

1. Record the player who saw the offer and the one who used it. Call `visitor(ctx)` in `public/lib/visitor.js` when creating the offer. Check the returned function on input and after each wait. A subway round trip can end a visit at the original coordinates. Use `node tests/nearby-actions.mjs` to compare a body change, a teleport and a subway round trip.
2. Hold the wallet response. Press twice, release the response and count charges and tickets. Repeat while walking away or closing the scene. The third argument of `K.pay` in `public/visit/kit.js` handles a decline. In `public/journey/visit/kit.js`, the third argument of `kit.pay` runs on acceptance. Use `node tests/journey-visit-hanbok.mjs` to switch outfits before the wallet responds.
3. Check who owns the controls during the activity. For Hwanseon Cave, `public/caves/room.js` checks the distance to the entrance before arrival and the room and seat once inside. Replace a seat or camera just before leaving. Run cleanup twice and verify the new controls and view survive.
4. For a completed reward that can arrive after departure, call `samePlayer(ctx)` at completion and check its result function after the wait. For a new payment, check the visit, distance and opening conditions. Follow [Playtest](../koop-playtest/SKILL.md#english) to compare fun with the saved value.

For a new boundary case, keep the input order, response order, charge count and surviving ticket or controls in the relevant test. Record the new decision and reproducer here in both languages and check the [guide](../../../docs/GAME-SKILLS.md#english).
