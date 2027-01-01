# 크리틱 25차 비교 / Critic round 25 comparison

`npm run ui:visual -- --scenario design-principle/critic-r25.mjs`, Before = `origin/main` ebb0ad17f, After = 이 브랜치(this branch) 5ec964f74. 두 빌드 모두 로컬 `vite preview`, SwiftShader, 영어 화면(`?lang=en&lowspec=1`), 같은 검토 시민(`prepareCitizen`), 움직임 줄이기. 데스크톱 1280x720(pc), 마우스, 배율 1.

| 화면 / View | 바뀐 점 / Change |
|---|---|
| `walk` (pc) | 위 막대에 차 단추(R)가 퀘스트와 검색 사이에 생겼다. 아래 키 안내 끝에 'R My car'. 추천 단축키 줄은 그 자리 상황(걷기, 가까운 목적지)에 따라 'R Call my car' 또는 대중교통. / A car button (R) sits between Quests and Search in the top bar; the key hints end with 'R My car'; the suggestion chip shows 'R Call my car' or transit depending on the situation. |
| `drive` (pc) | 운전하는 동안 같은 단추가 내리기 그림으로 바뀐다. / While driving the same button shows the Get out icon. |

- 배경은 검토용 무늬로 지웠고, 시각은 실행마다 조금 다를 수 있다. / The world is masked; the clock can differ slightly between runs.
- 겹침: `npm run ui:overlap -- --vp desk` 0건. 데스크톱 화면은 이제 위 막대의 차 단추가 가려지지 않았는지 보고 한 번 눌러 운전이 되는 시간을 잰다 (2 ms, 차 모듈이 이미 받아진 뒤). / Overlaps: 0 on desk; the check now verifies the car button is on top and that one click starts driving (2 ms once the vehicle module is loaded).
- 비교하지 못한 것: 폰 화면은 바뀌지 않아 찍지 않았다 (폰 얼굴 칸 머리글자, 버스 앱 번호 없는 버스, 피드 대문자는 node 시험과 탐침으로 쟀다). / Not compared: phone views are unchanged (phone initials, unnumbered bus and feed capitals were checked with node tests and probes).
