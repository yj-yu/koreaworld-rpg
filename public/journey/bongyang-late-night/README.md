# KW08 봉양역 심야 환승 여정

`engine.js`는 봉양역에서 플랫폼 이동 지연으로 막차를 놓친 뒤, 자정 이후 다음 운행일 첫차와 제천 환승편을 선택하는 실제 입력 상태를 제공한다. `journal.js`는 localStorage 재진입·되감기·손상 복구를 담당하고 `index.js`는 카드 UI 진입점이다. 지역 앱은 `public/app-ext/regional/access/bongyang-late-night.js`를 lazy import한다.

진입 경로: 지역 앱 → `openBongyangLateNight({ addCard })` → 열차 선택 → 플랫폼 이동 → 탑승/놓침 → 대체 일정 → 저장 후 재진입.

검증: `node tests/bongyang-late-night.mjs`.
