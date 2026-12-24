# 대중교통 화면 비교 / Transit screen review

Before `412f2d432f05c353250a9d75899600000a7d009f` (main)

After `e47486fbac67642e5759b521a6089482af7737c2` (feature branch)

## 한국어

위 두 커밋의 배포 빌드를 서로 다른 로컬 주소에서 열고 [화면 비교 절차](../../transit.mjs)를 실행했다. Windows에서 `UI_BROWSER_CHANNEL=chrome`을 지정해 Chrome으로 촬영했다. 한국어, 저사양, 서울 시간대, 배율 1, 외부 글꼴 없는 새 프로필을 썼다. PC는 키보드와 마우스, 휴대폰은 터치로 조작했다. 같은 배경에 놓은 화면에서 RGB 중 한 값이라도 차이가 12를 초과하면 주황색으로 표시했다.

- **길찾기**　2026년 11월 23일 월요일 08:00 서울역에서 강남까지 최소 환승은 사당에서 1회, 도착 예정은 08:34다. 기존 화면은 같은 출발지의 노선도다. 경로를 펼치고 스크롤해도 두 안내 버튼을 쓸 수 있다. PC와 세로 화면은 하단, 가로 화면은 제목 오른쪽에 둔다. 세로에서는 처음부터 사당과 설명이 보이고, 시각 입력란 너비는 116px 이상, 안내 버튼 글자는 14px 이상이다.
- **역과 정류장**　먼저 주변 버스를 제외한 상태에서 휴대폰과 서울역버스환승센터 02006의 103번 배차 안내를 대조하고 대기와 닫기 버튼의 위치와 닫기 동작을 확인했다. 정류장 비교 사진은 두 빌드에서 같은 시각에 번호가 없는 시험용 버스를 5m 거리에 두고 창을 다시 연 모습이다. 수정본은 번호 없이 ‘번’만 남던 자리에 ‘시내버스 (노선 추정)’와 예상 시간을 표시한다. 서면의 도착 안내 명암비는 4.5 이상이다. 울산역의 휴대폰 상단에는 양쪽 모두 게임의 대표 지역인 ‘삼산, 남구, 울산’이 뜬다. 이 줄로 정류소 행정구역을 판별할 수 없다. 차량 주행과 실제 도착 시각은 촬영 범위 밖이다.
- **인접 정류장**　[이동 검사](../../transit-crossing.mjs)에서 동아문구부터 갈현노인복지센터까지 게임 좌표로 약 7.1m를 이동했다. 두 끝점을 포함해 21개 지점에서 대상을 갱신했다. 세 화면 모두 기존 빌드는 끝까지 동아문구를 가리켰다. 수정본은 갈현노인복지센터로 한 번 바뀌었다. 도착한 뒤 버튼을 눌러 표시와 같은 정류장 창이 열리는지 확인했다. 검사에서 지정한 직선 구간으로 실제 보행로를 확인할 수는 없다.
- **시민 출근길**　같은 시민의 아침 출근 일정이 10% 지난 시점에 깃들어 위치 카드를 Enter 또는 터치로 펼쳤다. 가까운 역 표시는 유지된다. 출근길에는 가산디지털단지까지의 거리와 방향, 첫 노선, 예상 소요 시간, 환승 횟수가 나온다. 게임 시계가 흐르고 이동 경로가 달라져 촬영 위치와 시각, 생각 문구가 다를 수 있다.
- **별도 확인**　서울역 안에서 U를 누르면 도시간 노선도에서 KTX 부산을 찾을 수 있다. 밖에서는 수도권 661개 역으로 돌아오며 지도만 다시 열면 노선과 검색어가 유지된다. 태화강역에서 1번 정류소까지는 울산 내 도보 길안내만 나온다. `node tests/commute-transit.mjs`는 서울역과 창동, 신도림, 소사 출입구를 양방향으로 검사한다.

- **영어 표기**　별도 검사에서 서울 버스 노선 번호 712개를 영어로 표시해 보았다. 한글이 들어간 289개를 포함해 숫자가 바뀌거나 영어 표기가 겹친 경우는 없었다. 정류장의 번호 없는 차량과 0번, 마을버스 안내는 두 언어로 검사했다. 서울에서 새로 나타나는 시내버스는 주변 정류소와 운행 노선을 대조하기 전에는 번호를 비운다.

## English

We captured both local production builds in Chrome on Windows. Set `UI_BROWSER_CHANNEL=chrome` to repeat [the comparison](../../transit.mjs) in that browser. Use fresh profiles, Korean, low graphics, Asia/Seoul, scale 1 and no external fonts. Use keyboard and mouse on desktop and touch on phones. The tool isolates the panels on a common background and marks pixels in orange if any RGB channel differs by more than 12.

- **Directions**　From Seoul Station at 08:00 on Monday, 23 November 2026, the route to Gangnam with the fewest transfers changes once at Sadang and arrives at 08:34. Compare the old map at the same origin. Expand every leg and scroll. Both navigation buttons remain available at the bottom on desktop and portrait, and beside the title in landscape. In portrait, Sadang and the notes are visible on opening, the time field is at least 116px wide and the navigation text is at least 14px.
- **Boards**　First, with no passing buses, compare route 103 and the schedule notice on the phone and at Seoul Station platform 02006. Check that both actions fit and use Close. For the stop images, reopen the board at the same time with one unnumbered test bus 5 m away. The revised row shows the estimated bus and arrival time without the stray Korean suffix ‘번’. Check at least 4.5 to 1 contrast for arrivals at Seomyeon. Both versions show the game's regional label ‘삼산, 남구, 울산’ at Ulsan Station. The label cannot establish the administrative address. The stills cannot verify vehicle movement or real arrival times.
- **Nearby stops**　[The crossing check](../../transit-crossing.mjs) samples 21 positions over about 7.1 m from 동아문구 to 갈현노인복지센터. All three views previously kept the first name. The new prompt switches once. Click or tap the final prompt to check that the panel matches. The scripted segment does not validate a real walking route.
- **Commute**　Open the same citizen's place card with Enter or a tap one tenth into the morning commute. It keeps the nearby station and shows the direction and distance to Gasan Digital Complex, first line, duration and transfers. The clock runs and the itinerary changes, so location, time and thought text can vary.
- **Separate checks**　Press U in Seoul Station to search for Busan on the KTX map. Outside, check all 661 capital stations and reopen the map to verify line and query retention. The trip from Taehwagang Station to stop 1 offers walking directions within Ulsan. Run `node tests/commute-transit.mjs` for trips in both directions between Seoul Station and entrances in Changdong, Sindorim and Sosa.
- **English labels**　A separate check covered all 712 Seoul bus route labels, including 289 containing Korean letters. The English versions preserve the digits and remain distinct. We checked unnumbered buses, route 0 and a neighbourhood route in both languages. A newly spawned Seoul city bus only gets a number after matching a service near its location.

| 화면 / View | PC 1280 × 720 | 모바일 / Portrait 390 × 844 | 가로 / Landscape 844 × 390 |
| --- | --- | --- | --- |
| 서울역에서 강남까지 / Route via Sadang | [before](directions/pc-before.png) / [after](directions/pc-after.png) / [diff](directions/pc-diff.png) | [before](directions/mobile-before.png) / [after](directions/mobile-after.png) / [diff](directions/mobile-diff.png) | [before](directions/landscape-before.png) / [after](directions/landscape-after.png) / [diff](directions/landscape-diff.png) |
| 부산 서면역 / Seomyeon departures | [before](busan/pc-before.png) / [after](busan/pc-after.png) / [diff](busan/pc-diff.png) | [before](busan/mobile-before.png) / [after](busan/mobile-after.png) / [diff](busan/mobile-diff.png) | [before](busan/landscape-before.png) / [after](busan/landscape-after.png) / [diff](busan/landscape-diff.png) |
| 울산역 버스 / Ulsan buses | [before](ulsan/pc-before.png) / [after](ulsan/pc-after.png) / [diff](ulsan/pc-diff.png) | [before](ulsan/mobile-before.png) / [after](ulsan/mobile-after.png) / [diff](ulsan/mobile-diff.png) | [before](ulsan/landscape-before.png) / [after](ulsan/landscape-after.png) / [diff](ulsan/landscape-diff.png) |
| 서울역 버스 환승센터 / Bus arrivals | [before](bus/pc-before.png) / [after](bus/pc-after.png) / [diff](bus/pc-diff.png) | [before](bus/mobile-before.png) / [after](bus/mobile-after.png) / [diff](bus/mobile-diff.png) | [before](bus/landscape-before.png) / [after](bus/landscape-after.png) / [diff](bus/landscape-diff.png) |
| 정류장 상호작용 / Stop interaction | [before](stop/pc-before.png) / [after](stop/pc-after.png) / [diff](stop/pc-diff.png) | [before](stop/mobile-before.png) / [after](stop/mobile-after.png) / [diff](stop/mobile-diff.png) | [before](stop/landscape-before.png) / [after](stop/landscape-after.png) / [diff](stop/landscape-diff.png) |
| 인접 정류장 / Nearby stops | [before](crossing/pc-before.png) / [after](crossing/pc-after.png) / [diff](crossing/pc-diff.png) | [before](crossing/mobile-before.png) / [after](crossing/mobile-after.png) / [diff](crossing/mobile-diff.png) | [before](crossing/landscape-before.png) / [after](crossing/landscape-after.png) / [diff](crossing/landscape-diff.png) |
| 시민 출근길 / Commute card | [before](commute/pc-before.png) / [after](commute/pc-after.png) / [diff](commute/pc-diff.png) | [before](commute/mobile-before.png) / [after](commute/mobile-after.png) / [diff](commute/mobile-diff.png) | [before](commute/landscape-before.png) / [after](commute/landscape-after.png) / [diff](commute/landscape-diff.png) |
| 지하철 노선도 / Network map | [before](metro/pc-before.png) / [after](metro/pc-after.png) / [diff](metro/pc-diff.png) | [before](metro/mobile-before.png) / [after](metro/mobile-after.png) / [diff](metro/mobile-diff.png) | [before](metro/landscape-before.png) / [after](metro/landscape-after.png) / [diff](metro/landscape-diff.png) |
| 서울역 열차 / Seoul Station | [before](rail/pc-before.png) / [after](rail/pc-after.png) / [diff](rail/pc-diff.png) | [before](rail/mobile-before.png) / [after](rail/mobile-after.png) / [diff](rail/mobile-diff.png) | [before](rail/landscape-before.png) / [after](rail/landscape-after.png) / [diff](rail/landscape-diff.png) |

```sh
npm run ui:visual -- --scenario design-principle/transit.mjs --before http://127.0.0.1:5207/ --after http://127.0.0.1:5199/ --out design-principle/changes/transit
npm run ui:visual -- --scenario design-principle/transit-crossing.mjs --before http://127.0.0.1:5207/ --after http://127.0.0.1:5199/ --out design-principle/changes/transit
```

## 역 안내와 시민 이름 / Station prompt and citizen name

[추가 절차](../../transit-hud.mjs)도 위와 같은 두 빌드를 사용한다. PC에서는 성능 검사와 같이 탐색 모드를 시작하기 전에 시청역 안내와 '서울역으로 이동' 과제를 동시에 띄운다. 과제가 상단 메뉴와 역 안내를 가리지 않는지 검사한다. 같은 시민인 남경미를 선택하고 양쪽 모두 시민의 초기 욕구 수치가 반영되고 같은 초상화가 2초간 유지될 때까지 기다린다. 촬영 중 초상화가 바뀌거나 사라지면 검사를 중단한다. 이름은 Nam Gyeongmi, 레벨은 1, 시각은 08:59, 뉴스는 한 건으로 고정하고 같은 표정 아이콘을 쓴다. 욕구 수치는 게임 기본값인 80으로 맞춘다. 같은 조건으로 두 번 촬영하고 첫 번째 원본을 실었다. 다시 찍은 기준본은 시민 초상화 안에서 PC 14픽셀, 가로 화면 23픽셀이 비교 기준을 넘었다. 그 밖의 시민 표시에서는 기준을 넘는 차이가 없었다. PC는 한국어, 휴대폰은 영어로 시작한다. 390 × 664 촬영본에서는 이름과 레벨이 한 줄에 표시된다. 이름이 길어 레벨이 다음 줄로 넘어갈 때는 레벨 표시가 둘로 나뉘지 않는지 확인한다. 이름과 레벨 글자 크기가 각각 14px, 12px 이상인지, 터치 화면에서 시민 버튼 높이가 44px 이상이고 시계와 뉴스 사이에 6px 이상 여백이 있는지 검사한다.

[The additional scenario](../../transit-hud.mjs) uses the two builds above. It shows the City Hall Station prompt and a task to reach Seoul Station together before exploration starts, as in the desktop performance check. The task must stay below both the menu and the station prompt. For the profile, start in Korean on desktop and English on touch screens. Select Nam Gyeongmi in both builds and wait for her initial needs and portrait to load. Wait until the same portrait stays visible for two seconds. The check fails if the portrait changes or disappears during capture. Keep the same name, mood icon, level 1, 08:59 and one news item on both screens. Start each need at the default of 80. The first of two runs is shown. On the repeat run, only the baseline portrait differed above the threshold, by 14 pixels on desktop and 23 in landscape. All other parts of the citizen display matched within the threshold. The 390 × 664 capture shows the name and level on one line. With longer names, check that the level stays together when it wraps. Check that their type measures at least 14px and 12px respectively. The touch target must be at least 44px tall and the clock and news buttons at least 6px apart.

| 화면 / View | 전 / Before | 후 / After | 차이 / Diff |
|---|---|---|---|
| 시청역 / City Hall 960x540 | [before](station-hud/pc-before.png) | [after](station-hud/pc-after.png) | [diff](station-hud/pc-diff.png) |
| 시민 / Citizen 960x540 | [before](citizen-hud/pc-before.png) | [after](citizen-hud/pc-after.png) | [diff](citizen-hud/pc-diff.png) |
| 시민 / Citizen 390x664 | [before](citizen-hud/mobile-before.png) | [after](citizen-hud/mobile-after.png) | [diff](citizen-hud/mobile-diff.png) |
| 시민 / Citizen 844x340 | [before](citizen-hud/landscape-before.png) | [after](citizen-hud/landscape-after.png) | [diff](citizen-hud/landscape-diff.png) |

```sh
npm run ui:visual -- --scenario design-principle/transit-hud.mjs --before http://127.0.0.1:5207/ --after http://127.0.0.1:5199/ --out design-principle/changes/transit
```
