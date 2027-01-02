---
name: koop-playtest
description: Reproduce KO-OP gameplay bugs through player input and verify the effect, persistence, and recovery. Use for interactions, activity rewards, controls, and missing prompts. 액티비티 보상, 상호작용, 입력, 안내 누락을 검증합니다.
---

# KO-OP gameplay checks / 플레이 검증

[한국어](#한국어) | [English](#english)

## 한국어

1. 먼저 플레이어가 겪는 증상을 한 문장으로 쓴다. 장소, 시작 상태, 입력, 기대하는 변화를 기록한다. 예를 들어 강에서 연습 물고기를 한 마리 잡으면 재미가 한 번 올라야 한다.
2. 액티비티 등록과 진입은 `node tests/activity-entrances.mjs`로 확인한다. 모바일에서 활동을 선택한 뒤 상호작용 버튼이나 아이콘이 안 뜨면 Chromium을 준비하고 `node tests/activity-phone.mjs`로 재현한다. 후자는 강을 가정한 시험 장면이다. 배포 지도에서 낚시터가 보인다는 증거로 쓰지 않는다.
   - 세로 화면에서 첫 가이드 건너뛰기가 안 눌리거나 첫 터치로 버스 대기가 시작되면 `node tests/activity-phone.mjs`로 버스 대기 줄을 함께 띄운다. `public/ui/messages.js`에서 접힌 줄의 높이와 단추 아래 9px까지 비운다. `#uc-skip`을 터치해 가이드를 닫고 `#bus-bar`의 대기 단추도 누른다.
3. 입력 직전과 직후 값을 비교한다. 낚시 뒤 재미가 저장되지 않으면 `node tests/activity-phone.mjs`로 화면과 저장값을 함께 확인한다. `__game.life.state.n.fun`과 저장된 `seoulworld-rpg.life.v1`의 `n.fun`이 함께 80에서 95가 된다. 안내를 다시 열어도 보상이 중복되지 않아야 한다. 취소, 범위 이탈, 최대치 도달도 바뀐 경로에 맞춰 확인한다.
   - 식사라면 `node scripts/ci-tests.mjs only visit-gwangjang-order.mjs visit-tongin-refund.mjs`로 마지막 한 입을 집었을 때와 입에 닿았을 때를 구분한다. 통인시장에서 중간에 일어나면 집던 반찬이 도시락에 남아야 한다. `node tests/visit-pause.mjs`로 이탈과 연속 입력도 확인한다.
   - `node tests/visit-insadong-interrupt.mjs`로 간식을 들고 이동한 뒤 이전 동작이 새 방문에 보상을 주는지 본다. `node tests/visit-hanbok.mjs`에서는 결제, 옷 갈아입기, 반납 중 실제로 옷을 입은 순간에만 재미가 오른다.
   - 놀이공원에서는 안내가 뜬 뒤와 출발한 뒤에 각각 시민을 바꾼다. `node tests/ride-resume.mjs`와 `node tests/neungdong-rides.mjs`로 옛 버튼이 새 지갑에서 돈을 빼지 않고, 탑승한 사람의 좌석과 시점, 재미가 다음 시민에게 넘어가지 않는지 본다. 같은 이용권으로 정상 탑승도 확인한다.
4. 실제 장면에서는 `npm run dev`로 서버를 띄우고 새 브라우저 문맥을 쓴다. 좌표로 접근해도 마지막 행동은 플레이어 입력으로 한다. 로딩이 사라지고 프레임이 진행됐는지 확인한다. 소품도 배치된 뒤에 관찰한다. 화면 문제라면 입력 전후 같은 카메라로 캡처하고 조작 버튼이 대상을 가리는지 본다.
5. 메뉴를 닫고 다시 움직인다. PC에서는 키를 뗀 뒤의 프레임, 터치에서는 버튼에서 손을 뗀 뒤의 프레임까지 본다. 같은 저장을 다시 불러와야 하는 기능은 새로 연 세션에서도 값을 확인한다. 기존 사용자의 저장을 바꾸지 않는다.

액티비티를 끝냈는데 재미가 오르지 않으면 `node scripts/ci-tests.mjs only visit-namsangol.mjs visit-ikseon-pay.mjs`로 판이 끝나는 순간을 확인한다. 제기차기는 3번으로 개인 기록 경험치를 받아도 재미는 그대로다. 10번과 12번을 연달아 성공하면 판마다 한 번씩 오른다. 인형 뽑기는 빈 집게, 첫 성공, 재성공 순으로 확인한다. 마지막 모금이 입에 닿기 직전에 일어나면 나가는 중에 보상이 생기지 않아야 한다.

장소가 겹치면 안내가 사라져요. `public/places/places.js`에서 여러 장소의 `near`가 같은 목록에 행동을 보탠다. `node tests/places.mjs`로 한 장소가 안내를 넣고 오류를 낼 때 거리와 옆 장소의 행동, 양쪽 발판이 남는지 본다. 오류가 사라진 다음 검사에서 이동 없이 두 안내가 모두 돌아와야 한다.

“게임 재미 안 올라요”처럼 재미가 안 오른다는 제보가 오면 먼저 장소 코드를 찾는다. `public/places/places.js`에서는 `node tests/places.mjs`로 `K.reward`에 넘긴 `fx`가 `public/data/life.json`의 `acts`에 있는지 확인한다. 지갑이나 자리를 바꾼 뒤에도 보상이 나오면 [방문자와 결제](../koop-visit-state/SKILL.md#한국어)를 따른다.

홍대 미끄럼틀에서 재미가 안 올라요. `node tests/places.mjs`로 착지 전에 일어설 때 0, 끝까지 탈 때 재미 15를 확인한다. `public/places/hongdae-play.js`와 버스킹의 `K.reward`를 볼 때는 효과 이름과 실제 수치를 함께 본다. `boost`는 커피 효과라서 재미가 오르지 않는다. 캡슐은 열기 전 퇴장, 재입장 후 두 번 누르기 순서로 동전 한 개와 보상 한 번을 확인한다.

홍대 인형뽑기는 `public/places/hongdae-play-games.js`에서 인형이 구멍 바닥에 닿을 때 당첨된다. `node tests/places.mjs`로 당첨 직후와 재도전 답변 직전에 시민을 바꾼다. 처음 뽑은 시민의 재미만 오르고, 다음 시민은 이전 인형이나 요금을 넘겨받지 않아야 한다.

도서관 추리와 박람회 신문 편집은 `node scripts/ci-tests.mjs only library-mystery.mjs fair-press.mjs`로 결말과 발행 때만 재미가 오르는지 본다. 이미 본 결말을 다시 열거나 중간에 닫으면 보상이 없다.

`public/visit/kit.js`를 쓰는 놀이에서는 성공 처리가 한 번만 실행되는 지점에서 `K.fun()`을 호출한다. 일일 경험치 제한은 그 뒤에 확인한다. `K.reward()`는 기록 경신과 추가 보너스에도 쓰므로 각 지급을 따로 센다.

군산에서 철길 걷기 보상이 늦으면 `public/visit/west/gyeongam/index.js`에서 첫 10m 안내와 기록 저장을 구분한다. `node tests/visit-west-gyeongam.mjs`로 10m 도달, 30m 통과, 레일에서 내려오기를 차례로 확인한다. 재미는 첫 안내에서 한 번, 기록은 내려올 때 갱신한다.

탑사 물 뜨기는 물을 채울 때와 다음 날 얼음을 확인할 때가 서로 다른 동작이다. `public/visit/west/tapsa/index.js`에서 손이 닿지 않은 경우, 물을 채운 직후, 같은 안내를 다시 누른 경우, 밤이 지나기 전의 순서로 `node tests/visit-west-tapsa.mjs`를 실행해 재미가 물을 채울 때만 한 번 오르는지 확인한다.

수집은 새 기록과 다시 보기를 나눈다. `node tests/visit-tickets.mjs`에서 궁궐 매표, 검표, 도장 찍기, 수첩 보기를 순서대로 한다. 새 도장이 찍힐 때만 재미가 한 번 오른다. 마지막 도장으로 한 쪽을 다 채워도 같다. 도장을 찍기 전에 캐릭터를 바꾸면 아무것도 남지 않고, 찍은 뒤에 바꾸면 다음 사람에게 수첩이 뜨지 않아야 한다.

거리에서 동작 안내가 사라지면 다음 순서로 확인한다.

1. `public/interact/city-interact.js`의 `__game.interact.current`와 `button.ci-prompt`의 원문을 대조한다. 야외의 `body.nearby-mode`에서는 `src/ui/exploration.css`가 원래 버튼을 숨긴다.
2. `public/ui/nearby.js`가 고른 화면의 `#use-action`과 다른 행동 목록을 확인한다. 실제 게임 프레임을 진행시킨다. `__loopHook`에서 물리만 갱신하면 이 버튼이 갱신되지 않는다. 선택이 바뀌는 사례는 `node tests/nearby-actions.mjs`로 확인한다.
3. 보이는 버튼 가운데의 `document.elementFromPoint`가 버튼이나 그 안의 요소인지 확인한다. 야외에서 F키와 휴대폰 손 모양 버튼을 시험한다. 실내로 들어가면 그곳의 안내와 나가기 버튼을 다시 찾는다.

여행 활동은 `public/journey/visit/kit.js`의 `kit.fun()`을 한 행동의 성공 지점에서 한 번 호출한다. `kit.done()`은 경험치, 돈과 기록을 처리하며 한 행동에 여러 번 쓰일 수 있다.

- 파도 넘기, 해돋이, 돌탑, 계단, 불국사 복돼지와 탑돌이는 `node tests/journey-visit.mjs`로 확인한다. 파도는 첫 성공부터 한 번, 돌탑은 한 판을 마칠 때 한 번이다. 도중에 시민을 바꾸거나 다른 자리에 앉혀 본다.
- 한복 대여와 기념사진은 `node scripts/ci-tests.mjs only journey-visit-hanbok.mjs journey-visit-photo.mjs`로 확인한다. 옷을 갈아입고 한 장 찍으면 두 번이다. 한복 보너스는 그 사진에 포함한다.
- 여행 도장은 `node tests/visit-tour-pins.mjs`로 확인한다. 새 도장을 찍을 때 한 번, 같은 곳에서 길을 다시 묻거나 마지막 도장으로 완주 보너스를 받을 때는 추가 지급이 없다. 팔달문 도장대 앞에서 F와 터치로 다시 길을 묻는다. 도장대를 바라보면 대화보다 안내가 먼저 뜨고, 돌아서면 주변 인물과 대화할 수 있어야 한다.

연속 입력과 촬영은 중간 상태까지 본다.

- 수원 화성 국궁은 `public/journey/visit/archery.js`에서 한 판에 열 발이다. `node tests/journey-visit.mjs`로 빠르게 두 번 결제해도 2,000원만 빠지는지 본다. 첫 화살이 닿아야 재미가 오르고 남은 화살에는 오르지 않는다. 지갑이 열리기 전 자리를 떠나거나 화살이 날아가는 동안 시민을 바꾸면 이전 조작이 새 시민에게 이어지면 안 된다.
- `node tests/visit-jegi-input.mjs`에서 제기를 집다 취소한 뒤 다시 시작한다. 한 번 찬 직후 가까운 행동을 강제로 다시 찾지 말고 F, 화면 버튼, E를 번갈아 누른다. 유효한 판에서는 다음 입력이 이어져야 하고, 실패하거나 이동한 뒤에는 이전 버튼이 새 판을 건드리지 않아야 한다.
- `node tests/visit-pause.mjs`로 셔터와 다음 화면 사이에 포즈를 취소하거나 촬영 지점을 벗어난다. 사진, 도장, 재미가 모두 없어야 한다. 마지막 북촌 사진이 완성되면 곧장 떠나도 완주 경험치를 받고, 같은 사진을 다시 찍으면 재미만 한 번 오른다.

UI를 바꿨으면 [디자인 원칙](../../../design-principle/ui-ux/README.en.md)과 `AGENTS.md`의 검수를 따른다. 입력, 화면, 실제 상태, 저장값 중 처음 틀린 단계를 고친다. 화면만 갱신하고 보상 함수가 두 번 불리는 문제를 남기지 않는다.

제기차기, 물수제비, 연날리기, 윷놀이에서 재미가 그대로면 `node scripts/ci-tests.mjs only jegi-kicking.mjs stone-skipping.mjs kite-flying.mjs yut-nori.mjs`로 확인한다. 한 번 이상 찬 판이 끝날 때, 돌이 튈 때, 연을 목표 시간만큼 띄울 때, 승패가 갈릴 때 각각 한 번 오른다. 기록을 못 깬 재도전도 센다. 상대 차례나 다음 프레임 전에 몸을 바꾸면 이전 판의 결과가 따라오지 않아야 한다.

환선굴 입구에서 안내가 안 뜨면 `node tests/activity-phone.mjs`로 버튼을 누르기 전 4,500원 입장 안내와 잔액 100,000원을 확인한다. `public/ui/things-to-do.js`의 실제 이동을 거쳐 발판과 지형이 모두 로드된 뒤 거리와 발 높이를 확인한다. 지형 높이만 대입하면 매표소 발판 아래에 서서 입장 범위 밖으로 밀릴 수 있다.

난간을 잡는 손은 `node tests/handrails.mjs`로 그려진 손잡이와 손이 닿는 선의 차이를 잰다. 육교 계단을 걸어 오르내리고, 상판 난간을 보고 1초 서 본다. 뛰거나 오른손에 짐이 있으면 손을 놓아야 한다.

환선굴은 `public/caves/room.js`에서 터치 조작을 처리한다. `node tests/activity-phone.mjs`에서 입장권 한 장으로 두 번 들어가고 두 번째 방문에 조이스틱과 점프 버튼으로 난간에 올랐다가 내려온다. 발 높이는 탐방로에서 0cm, 난간에서 105cm, 내려온 뒤 0cm다. 관람 보상은 `public/caves/site.js`에서 관람 구간의 90%를 넘어 정상 퇴장할 때 따로 확인한다.

## English

1. Write one player-visible symptom. Pin the place, initial state, input and expected effect. A practice catch on the river should reward the player once.
2. Check activity registration and entry with `node tests/activity-entrances.mjs`. If an interaction button or icon is missing after choosing a mobile activity, use `node tests/activity-phone.mjs` with Chromium installed. Its river is a fixture. Check placement separately in the streamed world.
   - In portrait, if the first tap skips the guide or starts the bus wait unexpectedly, run `node tests/activity-phone.mjs` with the folded bus wait visible. In `public/ui/messages.js`, allow for the line height and the 9px touch area below its button. Tap `#uc-skip` to close only the guide, then tap the wait button in `#bus-bar`.
3. Read the live and saved values on both sides of the input. If the HUD shows more fun after fishing but the gain disappears on reload, compare both values in `node tests/activity-phone.mjs`. After one catch, `__game.life.state.n.fun` and `n.fun` in `seoulworld-rpg.life.v1` both go from 80 to 95. Reopening the prompt must not pay again. Check cancellation, leaving range and the cap where relevant.
   - Run `node scripts/ci-tests.mjs only visit-gwangjang-order.mjs visit-tongin-refund.mjs` to distinguish lifting the last bite from eating it. Getting up before eating should leave the portion in the Tongin lunch box. Use `node tests/visit-pause.mjs` to check interruptions and duplicate input.
   - Run `node tests/visit-insadong-interrupt.mjs` to check that a snack from an earlier visit cannot reward the next one. In `node tests/visit-hanbok.mjs`, fun rises when the outfit appears. Check payment and return separately.
   - At a theme park, switch citizens after the prompt and again after departure. In `node tests/ride-resume.mjs` and `node tests/neungdong-rides.mjs`, an old offer cannot debit the next wallet. A rider who leaves must not pass their seat, camera or fun to the next citizen. Check an ordinary trip with the same day pass too.
4. Start `npm run dev` in a fresh browser context. Coordinates can shorten the approach. Use player input for the last action. Wait for the loading overlay to clear, a new world frame and the relevant prop placement. For visual bugs, compare the same camera before and after the action, including any HUD obstruction.
5. Close the menu and move again. Observe a frame after key or touch release. For persistent effects, open another session with the same test save. Keep personal saves untouched.

Run `node scripts/ci-tests.mjs only visit-namsangol.mjs visit-ikseon-pay.mjs` to check the end of a round. A three-kick personal best earns XP alone. Ten kicks and then twelve each earn one fun boost. Try an empty claw, a win and a repeat win. Get up just before the last sip reaches the mouth and check that the exit animation cannot award it.

If one broken place hides nearby prompts, run `node tests/places.mjs`. In `public/places/places.js`, several `near` handlers append to a shared list. Fail one after it appends. Keep the street action, the prompts from the other site and both solid surfaces. Fix the error in place and check that both prompts appear on the next scan.

When fun stays flat, identify the place code first. For `public/places/places.js`, run `node tests/places.mjs` and check the `fx` passed to `K.reward` against `acts` in `public/data/life.json`. Follow [Visits and payments](../koop-visit-state/SKILL.md#english) if a reward follows a change of wallet or seat.

If fun stays flat on the Hongdae slide, run `node tests/places.mjs`. Getting up early earns nothing. Landing earns 15 fun. For `K.reward` in `public/places/hongdae-play.js` and for busking, check the amount as well as the effect name. The coffee effect `boost` adds no fun. Leave before opening a capsule, return and tap twice. Expect one coin spent and one reward.

The Hongdae claw machine in `public/places/hongdae-play-games.js` counts a win when a doll hits the chute floor. In `node tests/places.mjs`, switch players after a win and before a retry answer. Only the winner gains fun. The next visitor should inherit neither the doll nor the charge.

Run `node scripts/ci-tests.mjs only library-mystery.mjs fair-press.mjs` for the library mystery and fair newspaper. Only solving the mystery or publishing an issue earns fun. Browsing old endings or closing early pays nothing.

For games using `public/visit/kit.js`, call `K.fun()` once at the transition to success, before any daily XP limit. Track `K.reward()` separately because it also pays for personal records and extra bonuses.

For late rewards on the Gunsan railway, separate the first ten metres from recording a score in `public/visit/west/gyeongam/index.js`. Run `node tests/visit-west-gyeongam.mjs` through the 10 m and 30 m marks, then step off. Fun comes once at the first mark. The record updates when the walk ends.

At Tapsa, pouring water and checking the ice the next day are separate actions. For `public/visit/west/tapsa/index.js`, run `node tests/visit-west-tapsa.mjs` to miss the hand contact, finish the pour, replay the stale offer and peek before morning. Only the completed pour should give fun in this sequence.

Separate collecting an item from viewing it. Use `node tests/visit-tickets.mjs` to buy a palace ticket, show it, stamp the book and reopen it. Only a new imprint grants fun, once even if it completes a page. Switch characters before contact to cancel. Switch after contact to check the delayed page stays with the original visitor.

For a missing street prompt, trace the following steps.

1. Compare `__game.interact.current` from `public/interact/city-interact.js` with the source text of `button.ci-prompt`. Outdoors, `src/ui/exploration.css` hides that source button under `body.nearby-mode`.
2. Check the visible `#use-action` chosen by `public/ui/nearby.js` and the other actions menu. Advance the normal game loop. A physics-only `__loopHook` skips the button update. Check changes of target with `node tests/nearby-actions.mjs`.
3. Check that `document.elementFromPoint` at the visible button's center hits the button or a descendant. Try F and the phone's hand button outdoors. Locate the new prompt and exit button on entering an interior.

For a regional activity, call `kit.fun()` from `public/journey/visit/kit.js` once at the point of success. Multiple `kit.done()` calls can record XP, money and milestones from one action.

- For a hand on a rail, `node tests/handrails.mjs` measures the drawn bar against the line the hand follows. Walk up and down a footbridge stair, then face the deck rail for a second. A run or a full right hand lets go.
- Use `node tests/journey-visit.mjs` for jumping waves, sunrise, stone towers, stairs, the Bulguksa pig and pagoda walks. Count the first jump of each streak and each finished tower once. Switch citizen or take another seat mid-play.
- Check a hanbok rental and a souvenir photo with `node scripts/ci-tests.mjs only journey-visit-hanbok.mjs journey-visit-photo.mjs`. Changing clothes and finishing one print are two actions, including the outfit bonus.
- Run `node tests/visit-tour-pins.mjs` for route stamps. A new stamp counts once. Asking for directions again and the last stop's completion bonus give no additional fun. At Paldalmun, ask again with F and touch. Facing the pad within reach should give directions priority over a conversation. Turn away to talk to a passer-by.

Check the time between inputs and between the shutter and the captured frame.

- A round of Suwon archery in `public/journey/visit/archery.js` has ten arrows. Use `node tests/journey-visit.mjs` to check that two quick starts charge 2,000 won once. Only the first arrow to land raises fun. Walk away while the wallet opens or switch players during flight. Check the new player keeps their own controls and rewards.
- Use `node tests/visit-jegi-input.mjs` to cancel a pickup and start again. After a kick, alternate F, the on-screen button and E without forcing a nearby scan. Keep accepting beats in the same round. A missed kick or trip must retire the old button before another round.
- Use `node tests/visit-pause.mjs` to cancel a pose or leave the viewpoint before the next frame. Expect no photo, stamp or fun. Finishing the last Bukchon view grants completion XP even on immediate departure. Repeating the shot earns fun once without the XP.

Follow [the design rules](../../../design-principle/ui-ux/README.en.md) and `AGENTS.md` for UI work. Isolate the first divergence among input, display, simulation and storage. Check that one interaction produces one effect.

For missing fun in regional games such as jegi kicking, stone skipping, kite flying and yut nori, run `node scripts/ci-tests.mjs only jegi-kicking.mjs stone-skipping.mjs kite-flying.mjs yut-nori.mjs`. Count one gain when a round ends with a kick, a stone skips, a kite reaches its hold time or either side wins at yut. Repeat below the record. Switch players before the AI turn or the next frame and check that the old result stays behind.

If the entrance prompt is missing at Hwanseon Cave, check the 4,500 won offer and the untouched 100,000 won balance in `node tests/activity-phone.mjs`. Take the real trip from `public/ui/things-to-do.js`. Check distance and foot height once both the platform and terrain have loaded. Setting feet to terrain height alone can put the walker under the ticket deck and push them out of reach.

Trace cave touch controls in `public/caves/room.js`. `node tests/activity-phone.mjs` visits Hwanseongul twice on one ticket. On the second visit the stick and jump button take the feet from the trail to 105 cm and back to 0 cm. Check the tour reward separately in `public/caves/site.js` after passing 90% of the open trail and leaving normally.

[Routing, sources and updates / 선택, 출처와 갱신](../../../docs/GAME-SKILLS.md)
