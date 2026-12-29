# 지역 여행의 목적지와 이어하기 / Local trip pins and checkpoints

## 한국어

지역 여행을 열 때 브라우저가 지도와 여행 모듈을 각각 내려받는다. `node scripts/regional-pass/payload.mjs`로 첫 화면과 배송 이어하기의 압축 전송량을 따로 확인한다. 전송량 제한은 `node tests/regional-pass-payload.mjs`에서 검사한다.

- `public/journey/map-pins.js`에서 임시 목적지는 활동별로 원래 지도에 귀속된다. 다른 활동이 마커를 덮어도 휴대폰 목표의 객체 식별자를 유지한다. 가려진 활동을 먼저 마치면 복원 순서에서 빼고, 진행 중이면 현재 마커를 바꾸지 않고 가려진 목적지만 갱신한다. 복사된 지도에는 원래 지도의 이전 목적지를 복원하지 않는다.
- `regional-pass/progress.js`에서 저장을 불러오면 이전 활동을 정리하고 새 일정은 유지한다. 경유지를 따로 살펴볼 때는 같은 임시 마커를 사용하고, 일정 순서와 저장한 진행 상태를 유지한다.
- `regional-pass/catalog.js`는 경로 목록을 닫을 때 읽은 데이터를 해제할 수 있도록 요청을 캐시하지 않는다. 통신 오류가 나면 마지막 진행 상태로 다시 시도한다.
- `regional-pass/planner.js`의 검색은 한글 초성만 음절 범위로 확장한다. 정규식 특수 문자는 문자 그대로 비교한다.

## English

The browser fetches each journey module separately. Run `node scripts/regional-pass/payload.mjs` to inspect the compressed totals for opening the pass and resuming a delivery. Run `node tests/regional-pass-payload.mjs` to check the limits.

- In `public/journey/map-pins.js`, each activity borrows a temporary pin from one map. Preserve the identity of a covered phone goal. If a covered activity ends first, skip it when restoring the previous destination. While it continues, update its marker in place without taking over the map. A copied map can inherit a marker. Only the original map can restore its prior destination.
- In `regional-pass/progress.js`, disposing of a previous session during import keeps the newly loaded trip active. A detour reuses the temporary pin so ending it restores the destination. It leaves the itinerary and checkpoint unchanged.
- In `regional-pass/catalog.js`, avoid caching promises so closing the sheet releases parsed route packs. A network failure leaves the checkpoint available for another attempt.
- In `regional-pass/planner.js`, expand only Hangul initials into syllable ranges and escape the remaining regular expression syntax.
