# 일반 주행 부스트 게이지 / Boost gauge on the road

Shift(휴대폰은 부스트 버튼)는 일반 주행에서도 레이스와 같은 부스트를 쓰지만 남은 양은 레이스에서만 보였다. 이제 속도계 묶음 맨 아래에 항상 보인다. 쓰는 동안 노란색, 10% 아래에서는 빨간색이다. 이름은 버튼과 단축키 안내에 맞춰 니트로에서 부스트로 바꿨다. 소모량과 속도는 그대로다.

Shift, or the boost button on touch, spends the same charge on the road as in a race, but only races showed it. The gauge now stays under the speedometer: amber in use, red below 10%. Nitro is renamed Boost to match the button and key hint. Drain, refill and speed are unchanged.

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| 사용 중 / in use pc | ![before](boosting/pc-before.png) | ![after](boosting/pc-after.png) | ![diff](boosting/pc-diff.png) |
| 사용 중 / in use mobile | ![before](boosting/mobile-before.png) | ![after](boosting/mobile-after.png) | ![diff](boosting/mobile-diff.png) |
| 사용 중 / in use landscape | ![before](boosting/landscape-before.png) | ![after](boosting/landscape-after.png) | ![diff](boosting/landscape-diff.png) |
| 바닥남 / empty pc | ![before](empty/pc-before.png) | ![after](empty/pc-after.png) | ![diff](empty/pc-diff.png) |
| 바닥남 / empty mobile | ![before](empty/mobile-before.png) | ![after](empty/mobile-after.png) | ![diff](empty/mobile-diff.png) |
| 바닥남 / empty landscape | ![before](empty/landscape-before.png) | ![after](empty/landscape-after.png) | ![diff](empty/landscape-diff.png) |

`main` c6a4bb2d과 비교했다. 같은 속도와 남은 양, 한국어, 배율 1로 찍고 3D 화면과 다른 HUD는 가렸다. 촬영: `design-principle/road-boost.mjs`.

Compared with `main` c6a4bb2d at the same speed and charge, in Korean at scale 1. The 3D view and unrelated HUD are hidden.
