# 화천에서 줄이 풀릴 때 / When the trout takes line

[이전 / Before](before.png) | [변경 / After](after.png) | [차이 / Diff](diff.png)

Before `88e7cec980191a166219037aa79e052f62bc0404`

After `96468d397fd870cbd4b82446c2699b22068ccff5`

`npm run ui:visual` (Chromium, PC 1280 × 720, touch 390 × 844)

첫 두 줄은 PC(1280 × 720)로 한국어와 영어 순서입니다. 왼쪽은 줄이 풀린 순간, 오른쪽은 다시 당긴 순간입니다. 마지막 줄에는 같은 순서로 터치 화면(390 × 844) 네 장을 놓았습니다.

1월 10일 낮 12시, 액티비티에서 화천 얼음낚시로 이동합니다. 얼음을 세 번 걷고 입질에 맞춰 챈 뒤 두 번 당깁니다. 1.7초 넘게 기다렸다 한 번 더 당깁니다. 미끼가 1.08m에서 1.44m로 내려갈 때 손잡이는 이제 내려갑니다. 한 자리에 앉아 있는 동안 처음 줄이 풀릴 때만 당기는 박자를 안내합니다.

두 화면 모두 실제 체험, 아바타와 입력 코드를 사용했습니다. 비교를 위해 물과 빙판 경계, 카메라, 잔액, 산천어 길이(20cm)를 고정하고 안내를 화면에 유지했습니다. 이 장면은 화천 전체 지형이나 저장 성능을 측정하지 않습니다. `node tests/visit-east2.mjs`에서 세 체형의 손과 낚싯대, 줄 끝의 연결과 재당김을 확인합니다.

The top two rows show desktop (1280 × 720), Korean then English. Left is the slip, right is the next pull. The bottom row repeats those four frames on touch (390 × 844).

At noon on January 10, travel to Hwacheon ice fishing from Activities. Skim three times, hook the trout at the bite, pull twice, wait over 1.7 seconds and pull again. When the lure drops from 1.08 to 1.44 m the hand now follows the line down. The first slip shows the rhythm once per seat.

`npm run ui:visual` used the activity, avatar and input code with a fixed shore, camera, balance, 20 cm fish and a held message for comparison. Both runs spent ₩25,000 and earned 45 XP. These frames do not measure the full terrain or persistence. `node tests/visit-east2.mjs` checks three grips, line contact and recovery.
