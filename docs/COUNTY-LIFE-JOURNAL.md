# 시군 생활 재방문 기록 / County life revisit journal

기존 동네 생활 도장을 받은 뒤에는 시민으로 살아보기의 시군 생활 버튼으로 재방문 기록을 시작할 수 있다. 이 기록은 지역에 처음 간 날의 관찰과 달리 여러 게임 날짜에 걸쳐 돌아와 이웃들의 생활을 보는 후속 활동이다. 시군에 배정된 실제 인구 구역의 지방 이름과 기존 대화 ID를 사용한다. 인구 자료가 없는 중심지 이름이나 추정 위치만으로 시군 기록을 만들지 않는다.

1. 도장을 받은 시군에서 두 이웃의 대화를 끝까지 듣는다.
2. 다른 날 다른 두 이웃의 대화를 듣는다.
3. 다른 날 함께 먹는 두 이웃의 마지막 동작까지 지켜본다.
4. 다른 날 다른 두 이웃의 식사를 지켜본다.
5. 다른 날 함께 걷는 두 이웃이 실제로 5m를 가는 것을 지켜본다.
6. 다른 날 다른 두 이웃의 산책을 지켜본다.
7. 다른 날 그 시군에 돌아와 대화를 듣고 재방문 생활 도장을 받는다.

같은 단계에서 말한 순서를 바꾸는 것, 같은 날 여러 번 관찰하는 것, 다른 시군으로 이동하는 것은 단계를 건너뛰게 하지 않는다. 여러 시군의 기록을 따로 이어갈 수 있다. 기록 중지 버튼으로 멈추거나 다시 시작해도 완료된 부분은 유지된다. 몸을 바꾸거나 창을 다시 열면 기록을 다시 시작해야 한다. 식사를 중간에 취소하거나 대화가 들리는 범위를 벗어나면 완료 기록이 생기지 않는다. 도장 수는 수집품이고 지갑, 경험치, 실물 보상이나 실제 여행 인증은 아니다.

기존 `koreaworld.county-life.v1`의 1판 기록은 관찰을 입증할 수 없으므로 원래 내용을 보존하되 새 도장으로 변환하지 않는다. 2판에는 시군별 단계와 마지막 관찰 날짜를 보관한다. 각 장의 첫 번째 관찰 쌍은 장을 마치면 제거된다. 완료한 시군의 이름 이외의 개인정보나 이동 궤적은 보관하지 않는다. 다른 탭에서 먼저 저장했거나 저장이 실패하면 멈추고 원래 기록을 유지한다. 기존 로컬 월드 단위 저장 분류를 사용하며 아직 클라이언트 슬롯 전송 대상이 아니다.

강원, 충북, 충남, 전북, 전남, 경북, 경남, 제주에는 기존 지역 대사에 생활 소재 24종을 추가했다. 모두 창작 상황이며 실제 상점, 실존 인물, 지역별 직업 비율이나 행사 일정의 주장이 아니다. 기존 인구 구역, 시민, 일과, 공동 식사와 걷기 코드를 사용한다. 외부 지도나 이미지, 사운드, 데이터 라이선스가 추가되지 않는다.

## English

After earning a neighborhood stamp, start the county life button while living as a citizen to keep a revisit journal. Complete seven observations on strictly increasing game days: two conversations with different pairs, two completed shared meals with different pairs, two completed five-meter walks with different pairs, and one return conversation. The observed district is the existing population-window district, not a centre-name fallback. Progress in each district remains independent.

Pause the journal or switch bodies without losing completed observations. Reloading requires starting the journal again. Only events already verified by the street-story path count. A cancelled meal, aborted conversation, older callback, duplicate pair in a chapter or same-day event cannot advance it. The stamp is a local collectible, not currency, XP or proof of a real visit.

Version 1 of the existing storage key is retained as a legacy receipt without awarding unverified stamps. Version 2 keeps bounded district rows and only remembers the first pair until the second observation in that chapter. A competing browser tab, unsupported storage format or write failure stops recording instead of replacing data. The existing shared local-world storage classification is unchanged; slot transport is not implemented.

Twenty-four additional fictional daily-life conversations in eight provinces use the existing regional citizen, shared meal and movement systems, with Korean and English strings. They describe no actual business, event, census assignment or geographic access right. No external data or new assets are used.

## Reproduction

- In a non-Seoul district with a population window, complete the original neighborhood stamp and start county life on the existing button. Witness a conversation, return on a different game day and witness a second pair. Continue each chapter as above.
- Move away before the last bite, then return. The interrupted meal must not count. Pause and switch citizens, restart the journal, and check that a second district has independent progress.
- Run `node tests/county-life.mjs`, `node tests/district-stories.mjs`, `node tests/neighborhood-quests.mjs` and `node tests/households.mjs`. The fixtures exercise the observation callbacks, not the full streamed 3D map.

- Run `CHROMIUM_PATH=/path/to/chromium node tests/county-life-ui.mjs` (or use the installed Playwright Chromium) for the actual NPC life control, Korean and English, portrait and landscape. The fixed county button is now outside the transformed thought bubble and remains hidden during modal, map, photo and indoor modes.
