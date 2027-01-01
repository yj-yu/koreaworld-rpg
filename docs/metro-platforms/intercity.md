# 일반철도와 고속철도 / Intercity rail

서울역 동쪽 광장에 있는 유리 자동문, 수서역 앞 보라색 SRT 입구, 영등포역 앞 붉은 무궁화호 입구에서 시작할 수 있습니다.
바닥의 노란 운임경계선을 넘어 방면을 확인하고 정차한 열차의 열린 문으로 걸어 들어갑니다. 노선도는 정차 순서를 확인하는 용도입니다.
다음 역에서 내리려면 객실에서 열린 문 쪽으로 걷습니다. 계속 타고 있으면 종점에서 자동으로 내립니다.

- 게임의 63개 역에서 KTX 6개 노선, SRT 2개 노선, 무궁화호 경부선이 양방향으로 운행합니다.
- 실제 간선 철도역처럼 개찰구가 없습니다. 노란 운임경계선을 넘을 때 최저운임 2,600원을 먼저 내고, 내린 역의 경계선에서 탄 열차와 구간의 운임을 정산합니다(서울 부산 KTX 54,400원, 무궁화호 28,600원). 열차에 타면 다음 역과 종점까지의 운임을 알려 줍니다. 만 6세 미만은 무료, 6~12세는 50 %, 65세부터는 30 % 할인이며 고속열차의 경로 할인은 토, 일, 공휴일에 없습니다. 운임은 2026년 12월 값에 맞췄고 중간 역은 추정입니다([셈과 자료](../../public/lib/rail-fare.js)). 유료 구역 안에서는 갈아탈 수 있고 열차마다 운임을 냅니다. 도시철도 연결역에서는 내린 뒤 경계선을 나와 대합실에서 환승 표지와 점자블록을 따라갑니다. 통로에서는 요금이 들지 않습니다. 다른 교통수단의 개찰구를 통과할 때 해당 운임을 냅니다.
- 정차 10초, 기본 배차 24초, 최고 속도 KTX 1,225 km/h, SRT 1,225 km/h, 무궁화호 600 km/h는 게임 설정입니다. 짧은 구간에서는 최고 속도에 도달하기 전에 감속합니다. 실제 시간표, 역별 승강장 번호와 다릅니다.
- 역 건물 앞의 출입구 위치와 대합실, 열차 길이는 플레이에 맞춰 단순화했습니다. 광명, 수서, 동탄은 지하 승강장으로 설정했습니다. 지상 선로 자료의 공백을 연결하는 구간과 터널은 추정치입니다.

## Routes and play

Walk through the signed entrance, cross the yellow fare line, then board through an open door on the correct platform. The route map is for information. Walk back out during a stop or stay aboard until the terminus. As at real mainline stations there are no gates. Crossing the line takes the lowest fare, 2,600 won, and the line at your last station settles the rest for the trains you rode: 54,400 won from Seoul to Busan by KTX, 28,600 won by Mugunghwa. Fares follow December 2026, with estimates for stations in between ([rules and sources](../../public/lib/rail-fare.js)). Changing trains inside the paid area is possible and each train has its own fare. Children of 6 to 12 pay half, younger ones ride free, and people of 65 and over pay 30 % less, on high-speed trains only on working days. At a connecting station, cross the line back into the public concourse, then follow the signs to the other hall. Crossing the passage is free. The next fare starts at the next set of readers. Urban transfer discounts and K-Pass credits do not apply to this fare.

The nine patterns run both ways with 10 second stops, a base interval of 24 seconds and game speed limits of 1,225 km/h for KTX and SRT and 600 km/h for Mugunghwa. On short runs trains start braking before reaching their limit. Stations, coach lengths and schedules are simplified for play. Gwangmyeong, Suseo and Dongtan use underground platforms. Entrances are estimates adjusted for obstacles when the street loads.

## 역사와 연결 통로 / Station halls and connections

서울역은 동쪽 광장의 다섯 출입구 중 어디로 들어가든 계단을 오르면 같은 맞이방에 도착합니다. 다른 역에서도 유리 자동문으로 들어가 점자블록을 따라 걸으세요. [역별 외관과 맞이방 자료](rail-stations.md)에 자료의 종류와 추정 범위를 정리했습니다. 출발 안내판은 게임 시각에 맞춰 도착이 가까운 열차를 최대 6개까지 표시합니다. 번호는 노선과 운행 방향에 따라 부여한 게임 내 승강장 번호입니다. 매표소와 매장은 배경이며 승차권은 운임경계선에서 자동으로 결제합니다. 대기석 앞에서 F를 누르거나 화면의 `앉기`를 누르면 앉고, 움직이면 일어섭니다.

All five doors on the east plaza of Seoul Station lead up to the same public hall. At the other 62 stations, follow the yellow tactile strip through the glass doors. See [entrance and hall references](rail-stations.md) for the evidence behind each design. Its board lists up to six upcoming departures using the game clock. Platform numbers are assigned by line and direction in the game. Counters and shops are scenery. Payment is automatic at the fare line. Press F or `Sit` in front of a bench to sit down, and move to stand up.

- 수도권 15곳은 서울, 용산, 영등포, 수원, 청량리, 양평, 광명, 수서, 동탄, 평택지제, 오산, 평택, 성환, 천안, 천안아산(아산)입니다. The 15 capital network links include the walk between Cheonan Asan and Asan.
- 지역 도시철도 7곳은 대전, 동대구, 대구, 부산, 구포, 사상, 광주송정입니다. The seven regional links serve Daejeon, Dongdaegu, Daegu, Busan, Gupo, Sasang and Gwangju Songjeong.
- [정문과 환승역 설정](../../public/metro/rail-hubs.js)은 기존 역 모델, 역 건물 외곽선과 승강장 중심 좌표를 구분합니다. 정문에서 기존 실내 렌더러로 이어지고 대합실과 승강장은 실제 월드 좌표의 보행 경로로 연결됩니다. 건물이 없는 곳은 출입동을 사용합니다. 아래 자료로 확인한 특징을 반영했고, 그 밖의 층차와 거리, 통로 위치는 추정했습니다. The street door switches to the existing interior renderer. A walkable world-space path connects the hall to the railway. A headhouse stands in for a missing facade. Floor heights, distances and passages are approximations. The interiors are not surveyed floor plans.

### 참고한 사진과 안내도 / Photo and layout references

- [국가철도공단 고속철도역사](https://www.kr.or.kr/sub/info.do?m=05090101) 광명, 대전, 오송 등 역사 유리면과 지붕 형태. Glazing, arches and roof profiles.
- [서울역 광장 정면](https://commons.wikimedia.org/wiki/File:Seoul_Station_Main_Entrance.jpg), [출입구와 캐노피](https://cauexchange.wordpress.com/2018/11/20/ktx-train/) 유리 입면과 기존 모델의 기둥 간격을 기준으로 구성했습니다. 계단 높이와 내부 치수는 게임용 추정치입니다. The east facade follows the existing model bays. Stair and hall dimensions are estimates.
- [서울역 맞이방](https://commons.wikimedia.org/wiki/File:Seoul-station-concourse.jpg), [용산역](https://www.filmkorea.or.kr/location/location_view.jsp?id=10130) 철골, 매표 창구, 상가와 대기석. Exposed steel, ticket windows, shops and seating.
- [부산역 지하연결통로](https://beplatform.or.kr/beplatform/index.php?pCode=facpassage) 광장 아래 보행 연결과 양쪽 유도 색상. Underpass layout and wall bands.
- [수서역](https://encykorea.aks.ac.kr/Article/E0081092), [동탄역](https://www.srail.or.kr/cms/archive.do?pageId=TK0403010200) 지하 대합실과 환승층을 압축했습니다. Underground approaches with shortened flights.
- [서울역 환승 통로](https://info.korail.com/info/selectBbsNttView.do?bbsNo=199&integrDeptCode=&key=911&nttNo=6647&pageIndex=217&searchCnd=SJ&searchCtgry=&searchKrwd=) 게임에서는 두 대합실 사이를 연결합니다. The game connects the public halls and omits the direct platform 4 shortcut.

## 자료와 재생성 / Sources and rebuild

- KTX와 SRT 정차 순서는 기존 [여행 경로 자료](../../public/journey/rail-data.js)를 사용합니다. The six KTX and two SRT patterns come from the existing journey planner.
- 무궁화호는 [경부선 1153 열차](https://k-raildex.com/trains/korail/1153/) 정차역 29개를 사용합니다. The reverse service mirrors the same stops. The [station records](https://k-raildex.com/stations/stn-gwangmyeong/?tt=hsr) informed the station pins.
- 선로는 [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via Overture, ODbL. Run `python3 scripts/bake-intercity-tracks.py` from the repository root with Python 3.10+ and Node. Local rail samples from `public/rail` and `public/korea/rw_*.json` are linked by distance and a gap penalty. Track IDs are not available for the entire journey. The Gwangmyeong approach uses estimated control points. The Suseo to Dongtan to PyeongtaekJije link uses an estimated tunnel. Other large gaps use covered sections. The game smooths the joins into each platform.
- `node tests/metro-walk.mjs` checks all directions. `node tests/metro-stations.mjs` walks the station fixtures, including the Seoul transfer. PR runs sample five intercity stations. `node tests/transit-transfer.mjs` checks the fare.

### 서울역 선로 구분 / Seoul Station yard

서울역 승강장 아래와 남쪽의 개별 선로는 장거리 열차의 65m 경로 격자에 넣지 않습니다. 열차 노선과 역 일대의 입체 모델에는 같은 구간을 다른 해상도로 그립니다. `python3 scripts/bake-intercity-tracks.py --check-seoul-yard`로 서울역 타일과 광명, 청량리, 영등포행의 기준점 세 곳을 확인합니다. 열차가 지나는 건물과 출입구도 옮겼다면 `node tests/jecheon-entrance.mjs`처럼 실제 모델과 승강장을 대조합니다.

The platform tracks drawn through Seoul Station are too close together for the 65 m route grid. The baker compares their full horizontal geometry with the yard plan and leaves them out of the routing grid. Run `python3 scripts/bake-intercity-tracks.py --check-seoul-yard` to check the Seoul tile and three approach points without writing files. The national audit uses building footprints. Tests such as `node tests/jecheon-entrance.mjs` also check the station mesh against the train and passenger areas.

## 선로와 주변 시설물 / Track clearance

건물이나 노선 데이터를 바꾼 뒤 저장소 루트에서 아래 두 명령을 실행합니다.
Run both commands from the repository root after updating building tiles or rail surveys.

```sh
node scripts/bake-rail-clearance.mjs
node scripts/audit-rail-clearance.mjs
```

복선의 중심에서 양쪽 5.3m까지 건물 외곽선과 비교합니다. 선로를 옆으로 옮기기 어려운 곳에는 복개 구간을 둡니다. 승강장에 붙은 수평 구간과 최대 경사 8% 때문에 충분히 낮출 수 없는 구간은 검사 결과의 `shallow`에 별도로 표시합니다. 이 값은 양방향 운행별 선분 수입니다. 실제 터널 위치나 깊이를 측량한 자료는 아닙니다.

The offline search moves both tracks together, then covers unresolved spans. The audit counts distinct building footprint candidates along exposed track within 5.3 m of the median, allowing for bridge height. It checks both directions, grade, bends and the elevation cells needed before regional tiles load. Grade-limited covered approaches appear separately as `shallow` spans, counted per service and direction. Cover and depth are game estimates.

열차가 다니는 역 사이의 공간을 등록할 때 나무와 도로 시설물의 높이도 확인합니다. 지하 구간 위나 고가 아래에 여유가 있는 나무는 남깁니다. 상세 지형이 나중에 올라오면 차창 밖 풍경을 그릴 때만 시점 높이를 보정합니다.

The ride indexes nearby segments as stations become active. Tree crowns, poles and other roadside fixtures use a height-aware test, preserving trees above tunnels or below high decks. Local terrain can raise the exterior camera independently of the shared train clock.
