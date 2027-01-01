## 철도역 이름과 아산 출발 안내 / Railway names and Asan departure boards

Before 6164d790e88b71b5d2f5f42600c755e1391bd0d7
After 1a1c1641b559859be855e8d95c17671f2b33105d

저장소 ui:visual로 PC 1366x900과 터치 360x740, 390x844를 비교했습니다. 같은 승강장 좌표와 방향으로 한영 역명판을 확인했습니다. 아산은 2026년 12월 28일 월요일 06시로 고정했습니다. 정상 안내를 유지하고 경계에서 다른 역의 전광판을 제거한 뒤 돌아왔을 때 원래 안내를 다시 확인합니다.
The repository ui:visual comparison uses matching platform coordinates and directions on desktop at 1366x900 and touch at 360x740 and 390x844. Asan shows bilingual signs at 06:00 KST on Monday, 28 December 2026. The unrelated board disappears at the boundary. The original board stays unchanged on return.
표지판과 승강장 모듈만 비교했습니다. 전체 3D 장면, 게임 프레임 시간과 실기기는 제외합니다. 경기 판교는 부발역 이웃 안내로 확인했습니다.
The captures isolate sign textures and platform modules. Full 3D gameplay, frame timing and physical devices are outside the comparison. Bubal shows the connection to Pangyo in Gyeonggi.

## 게임 경로와 독립 측정 / Production entry and isolated harness

비교 기준 6164d790e88b와 변경 후 1a1c1641b559에서 public/props-ext/railways.js의 선로 진입은 trains.js를 불러옵니다. trains.js는 service.js, departure-board.js와 platform-people/index.js를 함께 가져옵니다. 두 service.js 모두 stops.js를 가져옵니다. 게임의 trains.js 정적 의존성은 자기 자신을 포함하여 양쪽 모두 29개이며 경로 집합도 같습니다.

이전 측정은 실제 service.js 자리에 객체를 넣었습니다. 이때 departure-board.js 그림만 독립적으로 불러오는 경로에서는 변경 전과 달리 board-sites.js가 stops.js를 읽어 13회에서 14회로 늘었습니다. 해당 결과는 독립적인 모듈의 비용으로 남깁니다. 표지만 따로 가져오는 소비자라면 추가 요청이 생깁니다.

이번 도구는 양쪽에서 실제 trains.js를 가져오고 실제 createService와 station 판정을 사용합니다. 시간은 정오, 승객 운행 없는 시험용 저장소를 사용하며 이름판을 측정할 때 출발 자료는 비어 있습니다. 열차 시뮬레이션, 활성 운행 타일, 실제 3D 렌더러를 구동하지 않습니다. 아산 출발 안내 비교는 별도의 06시 시나리오입니다. 29개 모듈을 하나씩만 읽는지와 전체 요청 경로가 같은지 검사하며 기존 GC 및 지연 측정 조건을 유지합니다. 사전검사는 실제 브라우저 측정값을 대신하지 않습니다.

In 6164d790e88b and 1a1c1641b559, the regional track path in railways.js imports trains.js, which imports service.js, departure-board.js and platform-people/index.js together. The service imports stops.js in both revisions. The static train graph has the same 29 module paths including its entry in both revisions. The earlier sign-only harness stubbed the service. In that isolated consumer, the board-sites.js dependency on stops.js adds one request, taking the total from 13 to 14. This remains a real cost for board-only consumers.

The revised comparison imports the production train entry and resolves stations through createService with a controlled empty timetable at noon. It renders sign textures without active passenger runs, active tile loading, full simulation or 3D rasterization. Asan uses its own separate 06:00 scenario. Every phone run must request each of the 29 static modules once, and the full request lists must match. The GC and timing checks are unchanged. The static preflight measures no browser performance.

Chrome 159.0.8154.6, CPU x4. 전후 각 3회, 반복 지연은 4회씩 24묶음에서 계산한 회당 시간입니다. 보유량은 해제 후 GC 측정치에서 최초 힙을 뺀 값입니다.
Three runs per side. Repeated timings are per cycle across 24 batches of four cycles. Retained bytes are the post-disposal GC heap minus the initial heap. Values read Before → After.

| Width | Lang | First ms | Repeat median ms | Repeat p95 ms | Retained B | Closed nodes |
|---|---|---|---|---|---|---|
| 360 | ko | 98.4 → 100.3 | 2.35 → 1.813 | 4.075 → 3.25 | 420656 → 413096 | 16 → 16 |
| 360 | en | 97.2 → 97.7 | 2.225 → 1.8 | 4.1 → 2.85 | 422836 → 412864 | 16 → 16 |
| 390 | ko | 94.6 → 98.2 | 2.225 → 1.9 | 4.65 → 2.85 | 420656 → 411416 | 16 → 16 |
| 390 | en | 105.4 → 96.6 | 2.375 → 1.825 | 4.6 → 3.1 | 420592 → 411140 | 16 → 16 |

- [김천구미와 김천 / Gimcheon (Gumi) and Gimcheon, KO](./gimcheon-ko/README.md)
- [김천구미와 김천 / Gimcheon (Gumi) and Gimcheon, EN](./gimcheon-en/README.md)
- [판교(충남) 역명판과 입구 / Pangyo (Chungnam) sign and entrance, KO](./pangyo-ko/README.md)
- [판교(충남) 역명판과 입구 / Pangyo (Chungnam) sign and entrance, EN](./pangyo-en/README.md)
- [부발과 웅천 방향 표기 / Directions from Bubal and Ungcheon, KO](./neighbors-ko/README.md)
- [부발과 웅천 방향 표기 / Directions from Bubal and Ungcheon, EN](./neighbors-en/README.md)
- [아산 출발 안내 / Asan departure board](./asan-platform/README.md)
- [천안아산 경계 / Cheonan-Asan boundary](./asan-boundary/README.md)
- [아산 재방문 / Return to Asan](./asan-return/README.md)
