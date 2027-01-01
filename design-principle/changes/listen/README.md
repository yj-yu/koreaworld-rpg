# 하던 이야기를 마저 듣기 / Picking up a conversation

- Before `c7583e16c336623b242f1e988f7d6b734a7358a8`
- After `31fe3705951c2cbbdd73877d4dff08d4120b3483`
- PC 1280 x 720, touch 390 x 844, Chromium, Korean and English. Each folder contains the matching before, after and visual difference PNGs. The names end in `ko` or `en`.

## 한국어

친구와 대화하다가 한 번 엇갈린 뒤 창을 닫고 다시 만난다. `answers`에서 위로하는 방법을 고르고, `clarification`에서는 그 친구가 실제로 원했던 것을 다시 말해 준다. `listen`은 다른 날 이어지는 이야기다. 이준엽이 일하는 13시 15분에 누르면 먼저 일하러 가고(`work-interrupt`), 18시 30분 카페에서 쉬는 동안 이어서 대답할 수 있다.

`support`, `return`, `answer`, `consequence`에서는 내가 위로받은 뒤에 친구의 말을 마저 듣는다. 친구가 이미 두 번 진지하게 이야기했는데 계속 농담하면 잠시 거리를 둔다. `conversation`과 `reconciled`는 두 사람이 다툰 날과 서로 사과한 뒤의 답변이다. `walk`와 `pending`은 약속한 산책과 그 후기를 보여 준다. 후기를 전하기 전에는 같은 산책을 다른 친구에게 다시 권해 달라는 항목이 뜨지 않는다.

모바일에서 네 개의 답변을 두 줄에 배치했다. 친구를 위로할 때 가로 넘침이 한글 59 px, 영어 216 px에서 모두 0이 됐다. 내가 위로받을 때는 72 px와 213 px에서 0이 됐다. 산책 메뉴는 처음에 첫 항목의 위치와 제목을 확인한 후 양쪽 화면을 똑같이 최대 158 px 옆으로 밀어 보조 선택지도 비교했다. 해운대 숙박과 지역 놀이가 반영된 메인에서 두 언어로 다시 촬영했다.

## English

Use a friend's request for encouragement, miss their cue once and close the drawer. Ask again later. An interruption at work leaves the earlier request intact. Asking for support yourself, accepting a greeting or answering a friendship offer does not use up the other person's answer. A second poorly timed joke ends this exchange. The two lunch scenes show how an unanswered apology differs from a reconciliation. The last two scenes cover the walk and the report back to the original friend. A second request for the same route stays out of the way until the first conversation is finished.

The four choices now fit in two rows on touch screens. Measured horizontal overflow fell from 59 px in Korean and 216 px in English to zero for the first question and from 72 and 213 px to zero when asking for support. Each of these touch buttons measures 174 x 44 px. For both walk comparisons the first action was checked at scroll position zero before moving both strips by up to 158 px to compare adjacent actions.

## 비교 조건 / Conditions

`npm run ui:visual`로 양쪽에 같은 대화창과 시민 자료, 현지 시각을 적용했다. 점심 대화는 `node tests/npc-meal-integration.mjs`의 같은 두 시민 기록을 사용했다. 이동과 시간 진행은 재현용으로 고정했다. 인물 초상과 도시 배경은 포함하지 않았다. 실기기 주행과 플레이어 만족도는 측정하지 않았다.

Both sides render the game drawer and choices with matched records, clocks and inputs. The lunch records come from the same two simulated people in `tests/npc-meal-integration.mjs`. Navigation and time are controlled in the fixture. The portrait layer and street scene are omitted on both sides. No physical handset or player preference study was involved.

Run `node tests/citizen-drawer.mjs`, `node tests/citizen-outing.mjs`, `node tests/social-life.mjs` and `node tests/npc-meal-integration.mjs` for the interaction checks.
