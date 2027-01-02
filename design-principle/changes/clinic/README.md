# 내 진료비만 내기 / Paying for one patient

- Before `881c3f5875c9c79404c0d8019e8c5788b7f247bd`
- After `0fea9cc3461d5f3f8704223af78c2ba6de77d1fe`
- Chromium 1280 x 720 keyboard, 390 x 844 touch, Korean and English. See `payment-ko`, `payment-en`, `payment-later-ko` and `payment-later-en` for the before, after and diff images.

## 한국어

시민 A에게 미납액 10만 원이 있다. 시민 B로 바꾼 뒤 체력 40인 상태에서 2등급 응급실에 걸어 들어가 진료를 받고 다시 수납 창구로 간다. 이전에는 창구에 20만 원이 보였다. 지금은 B의 진료비 10만 원이 보인다. PC에서 E, 터치 화면에서 버튼을 눌러 결제하고 걸어 나온다. A로 돌아가도 미납 10만 원이 남는다. 기존 공동 저장값에서는 원래 환자를 알 수 없어 처음 활성화한 시민에게 한 번만 귀속한다.

같은 순서에서 B의 지갑을 5만 원으로 설정하고, 남은 빚을 저장하는 쓰기를 거부했다. 이전에는 먼저 5만 원이 빠져나가고 출구에 다시 결제할 방법이 없었다. 지금은 잔액을 유지하고, 출구에서 E로 재시도하거나 Q 또는 ‘나중에 내기’로 나갈 수 있다. 이때 수배되지 않는다. 저장이 돌아오면 해당 시민에게 한 번만 기록한다. 저장이 계속 실패하면 탭을 닫을 때 새 미납 내역이 사라질 수 있다.

## English

A owes 100,000 won. Switch to B, walk into a grade 2 emergency department at 40 HP, accept treatment and walk back to the desk. In both languages the same receipt changes from 200,000 won to B's own 100,000 won. Press E or tap the button, walk to the door and leave. Returning to A restores the original balance. A legacy shared balance has no patient ID, so it goes to the active citizen once.

Repeat with 50,000 won in B's wallet and reject writes of the remaining debt. The old desk took 50,000 won and the door offered only an exit. Now the wallet stays intact. Retry with E or leave with Q or Pay later. There is no wanted penalty for a failed transaction. The fee is posted once for the same patient after storage recovers. Closing the tab while writes are still blocked can lose the unposted amount.

## 검증 범위 / Scope

실제 응급실과 직원, 걸음, 시민 전환과 결제 조작을 사용했다. 진료 시간은 빨리 진행하고 지갑으로 들어온 요청과 저장액을 기록했다. 진료비는 게임의 추정값이다.

`npm run ui:visual` used the real room, crew, route, controls and body storage with controlled health, simulated time and an instrumented wallet. The camera is fixed for comparison. Staff idle motion can affect the diff. These are game estimates. No physical device or live server was used.

`node tests/er-room.mjs` covers a rejected debit, storage failure, interruption, an unpaid exit, double input and partial payment. `node tests/pc-life.mjs` covers portable saves. `node tests/visit-tongin-refund.mjs` also checks a failed write using the actual wallet.
