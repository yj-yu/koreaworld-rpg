# 대중교통 화면 비교 / Transit screen review

Before `3fa2b42b3bcc1b8050e1c04f65b7f7e1a090841c` (main)

After `40e622722323b9501ae79703ec4bfc3f24a4d599` (feature branch)

## 한국어

실제 게임의 배포용 빌드를 두 개의 로컬 주소에서 실행하고 [촬영 절차](../../transit.mjs)와 `npm run ui:visual`을 사용했다. PC는 키보드와 마우스, 모바일은 터치로 조작한다. 위치 카드의 상세 정보는 PC에서 해당 버튼에 초점을 두고 Enter를 누르고 모바일에서 버튼을 터치해 펼친다. 한국어, 저사양 모드, 서울 시간대, 화면 배율 1, 외부 글꼴 없는 새 브라우저에서 촬영했다. 비교 도구는 선택한 화면을 같은 배경에 놓고 RGB 중 한 값이라도 12를 초과해 변한 픽셀을 주황색으로 표시한다.

휴대폰 장면은 시작 전에 날짜를 정하고 게임의 이동 기능을 거쳐 위치 표시까지 갱신한다. 정류소와 역은 같은 좌표에서 비교한다. 서울 밖에서 휴대폰 상단은 게임에 등록된 가장 가까운 대표 지역명을 쓴다. 울산역에서는 두 버전 모두 ‘삼산, 남구, 울산’으로 표시되므로 이 줄로 정류소의 행정구역을 판단할 수 없다.

2026년 11월 23일 월요일 오전 8시를 기준으로 서울역, 서울역버스환승센터 02006, 부산 서면역과 울산역을 비교했다. 지도와 휴대폰에서는 게임 시각을 고정하고 주변을 지나는 버스를 제외해 시간표 기반 안내를 확인했다. 기존 버전에는 길찾기 창이 없어 같은 출발지의 노선도를 비교 대상으로 삼았다. 390 × 844 화면에서 사당역이 있는 경로 지도와 안내문이 처음부터 보이고, 시각 입력란은 너비가 116px 이상이며 길안내 버튼의 글자 크기는 14px 이상이어야 한다. 세로 화면에서 경로를 스크롤해도 두 길안내 버튼과 경로 설명을 사용할 수 있는지 확인한다. 휴대폰과 정류장의 02006 번호, 103번 안내와 배차 예상 문구를 확인한다. 정류장 대기와 닫기 버튼이 처음부터 완전히 보이고 닫기를 누르면 창이 닫히는지도 확인한다. 서면의 도착 안내와 배경색 사이 명암비가 4.5 이상인지 검사한다. 승차 중인 차량의 동작이나 실제 도착 시각은 이 비교로 판단할 수 없다.

1280 × 720 PC에서는 두 길안내 버튼이 하단에, 844 × 390 가로 화면에서는 제목 오른쪽에 보인다. 두 화면에서 모든 경로 구간을 펼친 뒤 마지막 정거장까지 스크롤해도 두 버튼을 누를 수 있어야 한다. 390 × 844 세로 화면에서는 버튼을 하단에 고정한다.

도시간 철도는 별도 노선도를 유지한다. 서울역 정문에 들어가 U로 노선도를 열고 KTX 경부선에서 부산을 검색한다. 역을 나와 U를 누르면 수도권 역 661개가 다시 나와야 한다. 지상에서 1호선을 고르고 서울을 검색한 뒤 지도만 닫았다 열면 노선과 검색어를 유지한다. 도시간 역에는 시내 길찾기 버튼을 표시하지 않는다. 태화강역에서 1번 정류소까지는 두 지점 모두 울산으로 표시하고 도보 길안내만 제공한다.

역 입구 보정은 화면만으로 확인하기 어렵다. `node tests/commute-transit.mjs`로 창동과 신도림의 대표 출입구와 소사의 다른 출입구에서 서울역까지 양방향으로 검사한다. 시민이 입구에서 출발하거나 그곳을 목적지로 지정하면 입구와 승하차 지점 사이의 도보 시간은 0분이어야 한다.

시민 카드는 새로 시작한 뒤 광희동에서 가산디지털단지로 출근하는 같은 시민의 아침 일정이 10% 지난 시점에 깃들어 펼쳤다. 새 화면은 역까지의 거리 대신 직장까지의 방향과 거리, 이용할 노선, 예상 시간과 환승 횟수를 보여 준다. 두 버전의 출발 조건은 같지만 화면을 여는 동안 흐른 시각, 보행 위치, 생각 문구가 조금씩 달라질 수 있다.

## English

On desktop (1280 × 720) the directions buttons stay at the bottom. On landscape phones (844 × 390) they sit to the right of the title. Expand every leg and scroll to the final stop. Both buttons must stay usable. In portrait (390 × 844) keep them at the bottom.

Intercity rail has its own map. Enter Seoul Station via the front doors, press U, select the KTX Gyeongbu service and search for Busan. Leave the station and press U again. Expect all 661 capital stations. On the surface select Line 1 and search for 서울. Close and reopen the map. Both filters should stay in place. The intercity map has no urban directions buttons. A walk from Taehwagang Station to stop 1 shows both endpoints in Ulsan and only offers navigation.

Run two local production builds with [the scenario](../../transit.mjs) and `npm run ui:visual`. The desktop uses keyboard and mouse. The two phone views use touch. Expand the location button with Enter on desktop and a tap on phones. Captures use Korean, low-spec mode, Asia/Seoul, scale 1, a fresh browser profile and no external fonts. The tool isolates the panel on a common background and marks changes above 12 in any RGB channel in orange.

Set the date before boot and travel in the game so the phone's location line updates. Sample the same station and stop coordinates in each build. Outside Seoul the header shows the nearest regional label in the game. For Ulsan Station both builds show ‘삼산, 남구, 울산’. This label does not establish the stop's administrative address.

On Monday, 23 November 2026 at 08:00, compare Seoul Station, bus platform 02006, Seomyeon and Ulsan Station. The map and phone scenes hold game time and exclude passing buses to isolate scheduled estimates. The old map is the closest available step to the new directions panel. At 390 × 844, check that the full map with Sadang and its notes are visible on opening, the time input is at least 116px wide and the navigation buttons use at least 14px text. Check access to both navigation actions and notes while scrolling on a portrait phone. Compare route 103 at stop 02006 on both boards and verify the schedule-only notice. Check both stop actions fit at first render and activate Close. Check arrival time contrast against both ends of the Seomyeon card gradient, with a minimum ratio of 4.5 to 1. These stills cannot verify vehicle motion or real arrivals.

Check relocated entrances with `node tests/commute-transit.mjs`. For both directions to Seoul Station, start or finish at the primary entrance in Changdong and Sindorim and a secondary entrance in Sosa. The corresponding access walk should take zero minutes. The screenshots alone cannot verify the coordinates.

Reload the world and open the same citizen's place card one tenth into the morning commute from Gwanghui-dong to Gasan Digital Complex. The destination, first line, expected duration and transfer count replace a goal at the nearby platform. The clock keeps running during this scene. Small differences in time, pavement position and thought text are possible.

| 화면 / View | PC 1280 × 720 | 모바일 / Portrait 390 × 844 | 가로 / Landscape 844 × 390 |
| --- | --- | --- | --- |
| 서울역에서 강남까지 / Route via Sadang | [before](directions/pc-before.png) / [after](directions/pc-after.png) / [diff](directions/pc-diff.png) | [before](directions/mobile-before.png) / [after](directions/mobile-after.png) / [diff](directions/mobile-diff.png) | [before](directions/landscape-before.png) / [after](directions/landscape-after.png) / [diff](directions/landscape-diff.png) |
| 부산 서면역 / Seomyeon departures | [before](busan/pc-before.png) / [after](busan/pc-after.png) / [diff](busan/pc-diff.png) | [before](busan/mobile-before.png) / [after](busan/mobile-after.png) / [diff](busan/mobile-diff.png) | [before](busan/landscape-before.png) / [after](busan/landscape-after.png) / [diff](busan/landscape-diff.png) |
| 울산역 버스 / Ulsan buses | [before](ulsan/pc-before.png) / [after](ulsan/pc-after.png) / [diff](ulsan/pc-diff.png) | [before](ulsan/mobile-before.png) / [after](ulsan/mobile-after.png) / [diff](ulsan/mobile-diff.png) | [before](ulsan/landscape-before.png) / [after](ulsan/landscape-after.png) / [diff](ulsan/landscape-diff.png) |
| 서울역 버스 환승센터 / Bus arrivals | [before](bus/pc-before.png) / [after](bus/pc-after.png) / [diff](bus/pc-diff.png) | [before](bus/mobile-before.png) / [after](bus/mobile-after.png) / [diff](bus/mobile-diff.png) | [before](bus/landscape-before.png) / [after](bus/landscape-after.png) / [diff](bus/landscape-diff.png) |
| 정류장 상호작용 / Stop interaction | [before](stop/pc-before.png) / [after](stop/pc-after.png) / [diff](stop/pc-diff.png) | [before](stop/mobile-before.png) / [after](stop/mobile-after.png) / [diff](stop/mobile-diff.png) | [before](stop/landscape-before.png) / [after](stop/landscape-after.png) / [diff](stop/landscape-diff.png) |
| 시민 출근길 / Commute card | [before](commute/pc-before.png) / [after](commute/pc-after.png) / [diff](commute/pc-diff.png) | [before](commute/mobile-before.png) / [after](commute/mobile-after.png) / [diff](commute/mobile-diff.png) | [before](commute/landscape-before.png) / [after](commute/landscape-after.png) / [diff](commute/landscape-diff.png) |
| 지하철 노선도 / Network map | [before](metro/pc-before.png) / [after](metro/pc-after.png) / [diff](metro/pc-diff.png) | [before](metro/mobile-before.png) / [after](metro/mobile-after.png) / [diff](metro/mobile-diff.png) | [before](metro/landscape-before.png) / [after](metro/landscape-after.png) / [diff](metro/landscape-diff.png) |
| 서울역 열차 / Seoul Station | [before](rail/pc-before.png) / [after](rail/pc-after.png) / [diff](rail/pc-diff.png) | [before](rail/mobile-before.png) / [after](rail/mobile-after.png) / [diff](rail/mobile-diff.png) | [before](rail/landscape-before.png) / [after](rail/landscape-after.png) / [diff](rail/landscape-diff.png) |

```sh
npm run ui:visual -- --scenario design-principle/transit.mjs --before http://127.0.0.1:5207/ --after http://127.0.0.1:5199/ --out design-principle/changes/transit
```

## 역 안내와 시민 이름 / Station prompt and citizen name

시청역 장면은 기존 과제 배치가 유지되는지 확인하는 대조 화면이다.

The City Hall scene checks that the station prompt and task still have their original positions.

[추가 절차](../../transit-hud.mjs)도 위와 같은 두 빌드를 사용한다. PC에서는 성능 검사와 같이 탐색 모드를 시작하기 전에 시청역 안내와 '서울역으로 이동' 과제를 동시에 띄운다. 과제가 상단 메뉴와 역 안내를 가리지 않는지 검사한다. 새로 시작한 뒤 시민 이름을 Nam Gyeongmi, 레벨을 1, 시각을 08:59, 뉴스 개수를 1로 고정하고 같은 표정을 사용한다. PC는 한국어, 휴대폰은 영어로 시작한다. 390 × 664 촬영본에서는 이름과 레벨이 한 줄에 표시된다. 이름이 길어 레벨이 다음 줄로 넘어갈 때는 레벨 표시가 둘로 나뉘지 않는지 확인한다. 이름과 레벨 글자 크기가 각각 14px, 12px 이상인지, 터치 화면에서 시민 버튼 높이가 44px 이상이고 시계와 뉴스 사이에 6px 이상 여백이 있는지 검사한다.

[The additional scenario](../../transit-hud.mjs) uses the two builds above. It shows the City Hall Station prompt and a task to reach Seoul Station together before exploration starts, as in the desktop performance check. The task must stay below both the menu and the station prompt. For the profile, start in Korean on desktop and English on touch screens. Set the name to Nam Gyeongmi, level to 1, clock to 08:59 and news count to 1. Keep the mood icon the same. The 390 × 664 capture shows the name and level on one line. With longer names, check that the level stays together when it wraps. Check that their type measures at least 14px and 12px respectively. The touch target must be at least 44px tall and the clock and news buttons at least 6px apart.

| 화면 / View | 전 / Before | 후 / After | 차이 / Diff |
|---|---|---|---|
| 시청역 / City Hall 960x540 | [before](station-hud/pc-before.png) | [after](station-hud/pc-after.png) | [diff](station-hud/pc-diff.png) |
| 시민 / Citizen 960x540 | [before](citizen-hud/pc-before.png) | [after](citizen-hud/pc-after.png) | [diff](citizen-hud/pc-diff.png) |
| 시민 / Citizen 390x664 | [before](citizen-hud/mobile-before.png) | [after](citizen-hud/mobile-after.png) | [diff](citizen-hud/mobile-diff.png) |
| 시민 / Citizen 844x340 | [before](citizen-hud/landscape-before.png) | [after](citizen-hud/landscape-after.png) | [diff](citizen-hud/landscape-diff.png) |

```sh
npm run ui:visual -- --scenario design-principle/transit-hud.mjs --before http://127.0.0.1:5207/ --after http://127.0.0.1:5199/ --out design-principle/changes/transit
```
