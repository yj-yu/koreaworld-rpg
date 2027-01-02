# 벡스코 제2전시장의 입구 / BEXCO Exhibition Center 2

[이전 / Before](before.png) | [변경 / After](after.png) | [차이 / Diff](diff.png)

Before `88e7cec980191a166219037aa79e052f62bc0404`

After `96468d397fd870cbd4b82446c2699b22068ccff5`

`npm run ui:visual` (Chromium, PC 1280 × 720, touch 390 × 844)

각 묶음에서 처음 두 줄은 PC에서 한국어, 영어 순서로 촬영했다. 셋째 줄은 터치 화면으로 같은 순서다.

In each group, desktop comes first in Korean and then English. The next row repeats both pairs on touch.

휴대폰 체험 앱에서 벡스코 제2전시장을 고르고 대여 자전거를 탄 상태로 광장에 도착한다. F나 손 모양 단추를 한 번 눌러 정문으로 이동한다. 이전에는 자전거에 탄 채로 입구에서 ‘현장 준비 중’이 떴다. 이제 한 번 주차하고 같은 위치에서 ‘벡스코 제2전시장 들어가기’가 뜬다.

왼쪽은 광장, 오른쪽은 같은 정문이다. 양쪽 모두 게임의 건물, 입구 판정과 주변 행동을 사용했다. 조명, 바닥, 시점과 자전거 상태를 고정하고 지도 이동과 주차 횟수를 측정하는 대역을 썼다. 전시관 안에 들어가는 단계는 `tests/lib/forum-hall.mjs`에서 확인한다.

Choose BEXCO Exhibition Center 2 in Activities while on a rented bike. Press F or tap the hand once. Both visits reach the entrance. Previously the rider stayed on the bike and saw “Preparing activity”. Now the player parks once and can enter the selected hall.

Left is the plaza, right the same doorway. Chromium uses the game model, entrance checks and nearby actions with fixed lighting, ground, camera and initial bike state. A test jump counts moves and a parking stub counts dismounts. Hall tests cover the next press.
