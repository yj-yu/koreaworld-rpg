# 서울 지하철 시각표 / Seoul metro timetable

`public/data/seoul-rail-times.bin`은 1~9호선 보통 열차의 역별 시각과 역별 시간대 승하차입니다. 읽는 쪽은 `public/journey/rail-timetable.js`, 검사는 `node tests/seoul-rail-timetable.mjs`입니다.

`public/data/seoul-rail-times.bin` holds the times of local trains at each station of lines 1 to 9, and boardings and alightings by hour. `public/journey/rail-timetable.js` reads it and `node tests/seoul-rail-timetable.mjs` checks it.

| 자료 / Data | 기준일 / Release | 쓰임 / Use |
|---|---|---|
| [OA-22522](https://data.seoul.go.kr/dataList/OA-22522/F/1/datasetView.do) 서울교통공사 열차 시각표 | 2025-09-30 | 열차 번호별 역 시각, 평일, 토요일, 휴일 / Times by train on weekdays, Saturdays and holidays |
| [OA-12921](https://data.seoul.go.kr/dataList/OA-12921/F/1/datasetView.do) 역별 시간대 승하차 | 2025-12 | 12월 하루 평균 / December daily mean |
| [OA-12034](https://data.seoul.go.kr/dataList/OA-12034/S/1/datasetView.do) 역간 표준 소요시간 | 2024-08-10 | `seoul-subway-legs.csv`: 어느 구간까지 서울 시각표로 볼지 / Which links the timetable covers |

세 자료 모두 이용허락범위 제한이 없습니다. All three are published without restrictions on use.

알아 둘 점 / Limits:

- 급행은 들어 있지 않습니다. 9호선과 1호선의 급행만 서는 시각은 나오지 않습니다. / Express trains are left out.
- 1호선은 도봉산에서 온수와 금천구청까지, 4호선은 남태령까지입니다. 그래서 열차의 종점을 알 수 없어 방면은 다음 역 이름으로 적습니다. / Lines 1 and 4 stop at the edge of the source, so a direction is named after the next station, not the terminus.
- 오전 6시 전 승하차는 5시 칸, 자정 뒤는 0시 칸에 모여 있습니다. / Counts before 6:00 sit in the 5:00 slot and those after midnight in the 0:00 slot.

다시 만들기 (원본 CSV는 저장소에 넣지 않습니다) / Rebuild (keep the source CSV files out of the repository):

```sh
node scripts/build-seoul-subway-network.mjs --check
node scripts/import-seoul-rail.mjs timetable.csv ridership.csv 2025-12
node scripts/pack-seoul-rail.mjs raw/seoul/seoul-subway-real.json
```

# 지방 여객 열차 시각표 / Regional passenger trains

`regional-trains.json`은 KTX, ITX, 무궁화호 1,080편의 역 시각, 다니는 요일, 도착 지연 분포이고 `korea-rail-tracks.json`은 그 열차가 달리는 전국 여객 선로입니다. `scripts/bake-regional-trains.mjs`가 둘을 합쳐 `public/data/regional-trains.json`과 `public/korea/tt_*.json`을 만들고 `public/props-ext/timetable/`이 읽습니다.

`regional-trains.json` holds the stop times, running days and arrival delays of 1,080 trains, and `korea-rail-tracks.json` the tracks they use. `scripts/bake-regional-trains.mjs` joins them into the tiles that `public/props-ext/timetable/` reads.

| 자료 / Data | 기준일 / Release | 조건 / Terms |
|---|---|---|
| [korean-train-stats](https://github.com/Bttlbmb/korean-train-stats) (열차 목록은 [KorailGTFS](https://github.com/MKuranowski/KorailGTFS), 원자료는 코레일 열차 시각표) | 2026-09-08 ~ 2026-11-13 | CC BY 4.0 |
| [iseohyun/transit](https://github.com/iseohyun/transit) `countries/kr/rail` (OpenStreetMap) | 2026-12-17 | ODbL-1.0 |

알아 둘 점 / Limits:

- 역 시각은 시각표 그대로이고, 역과 역 사이를 지나는 시각은 거리로 나눈 추정입니다. / Station times are as published. Times between stations are estimated by distance.
- 그날의 지연은 기록된 분포에서 뽑은 추정입니다. 공휴일은 일요일 시각표로 봅니다. / The delay of a given day is drawn from the recorded spread. Holidays use the Sunday timetable.
- 화물 열차와 광역전철은 들어 있지 않습니다. 중앙선 의성에서 영천까지와 목포역 앞은 선로 자료가 끊겨 예전 추정 간격을 씁니다. / Freight and commuter trains are not included. Two places without track data keep the older estimated service.

```sh
node scripts/import-regional-trains.mjs <korean-train-stats/data> <transit/countries/kr/rail>
node scripts/bake-regional-trains.mjs
node tests/regional-timetable-data.mjs
```

# 지방 도시철도 운행 시각 / Provincial urban rail times

`public/data/metro-times/<도시>.json`은 부산(1~4호선, 부산김해경전철, 동해선), 대구(1~3호선), 대전 1호선, 광주 1호선의 역별 첫차와 막차, 하루 운행 횟수, 역간 소요시간입니다. `public/journey/metro-times.js`가 그 도시의 역에 처음 설 때 한 도시 파일만 받아 개찰 시간, 열차를 탄 시간, 출입구를 드나드는 사람의 시간과 간격에 씁니다. 검사는 `node tests/kr-metro-times.mjs`입니다.

`public/data/metro-times/<city>.json` holds, for the lines of Busan, Daegu, Daejeon and Gwangju, the first and last train of each station each way, trains a day and the running time of each link. `public/journey/metro-times.js` fetches one city when the player first stands at one of its stations, and the gate hours, the minutes a ride takes and the people at the entrances follow it. `node tests/kr-metro-times.mjs` checks it.

| 자료 / Data | 기준일 / Release | 조건 / Terms |
|---|---|---|
| 국토교통부, 국가철도공단 도시철도 표준데이터(운행정보), [iseohyun/transit](https://github.com/iseohyun/transit) `countries/kr/subway/schedules.json` 가공본 (commit 7e18f77) | 2026-06-30 | 공공누리 제1유형 / KOGL Type 1 |

알아 둘 점 / Limits:

- 시간대별 배차 간격은 원자료에 없습니다. 간격은 첫차에서 막차까지를 운행 횟수로 나눈 하루 평균이라 출퇴근 시간에는 실제가 더 촘촘합니다. / The source has no headway by time of day. The headway is the mean over the service day, so the real peak is denser.
- 승강장 안 열차는 서울과 같이 짧게 줄인 간격으로 옵니다(놀이를 위한 허용). / Trains at the walkable platforms keep the shortened game interval, as in Seoul.
- 종점 도착 줄과 광주 차량기지행은 뺐습니다. 대구 3호선에서 이웃이 아닌 두 역을 잇는 구간 하나도 뺐습니다. / Arrival rows at a terminus, trains bound for the two Gwangju depots and one Daegu line 3 link between stations that are not neighbours are left out.
- 한 방향 시간이 없는 구간(주로 종점으로 들어가는 마지막 구간)은 반대 방향 시간을 씁니다. / Where a link has no time one way (mostly the last link into a terminus) the other way's time is used.
- 대전 1호선과 동해선은 토요일 표가 따로 없어 휴일 표를 씁니다. 자정 뒤 열차는 전날 표로 봅니다(04시에 바뀜). / Daejeon line 1 and the Donghae line have no Saturday table and use the holiday one. Trains after midnight belong to the day before.

```sh
node scripts/fetch-kr-metro-times.mjs
node scripts/bake-kr-metro-times.mjs --check
node tests/kr-metro-times.mjs
```

# 국내선 항공 시각표 / Domestic flights

`domestic-flights.json`은 국내선 574편의 편명, 출발 공항, 도착 공항, 출발과 도착 시각(KST 분), 다니는 날입니다. `scripts/bake-airport-schedules.mjs`가 `public/data/airports/domestic-flights.json`을 만들고 `public/airports/timetable.js`가 읽습니다. 설명은 [docs/airports.md](../../docs/airports.md)에 있습니다.

`domestic-flights.json` holds the number, origin, destination, times (minutes KST) and running days of 574 domestic flights. See [docs/airports.md](../../docs/airports.md).

| 자료 / Data | 기준일 / Release | 조건 / Terms |
|---|---|---|
| [국토교통부 TAGO 국내항공운항정보](https://www.data.go.kr/data/15098526/openapi.do), [iseohyun/transit](https://github.com/iseohyun/transit) `countries/kr/air/schedules.json` 수집본 (commit 7e18f77) | 2026-12-22 (2026-12-23, 2026-12-26 운항편) | 공공누리 제1유형 / KOGL Type 1 |

- 다니는 날 1은 표본 평일, 2는 표본 토요일, 3은 둘 다입니다. 한 주 전체로 넓힌 것은 추정입니다. / Days: 1 the sampled weekday, 2 the sampled Saturday, 3 both. The rest of the week is estimated.

`international-flights.json`은 인천과 김포에서 떠나는 국제선 669편의 편명 숫자, 목적지, 출발 시각(KST 분), 다니는 요일입니다. 같은 스크립트가 `public/data/airports/international-flights.json`을 만듭니다. / `international-flights.json` holds the flight digits, destination, departure (minutes KST) and running weekdays of 669 international departures from Incheon and Gimpo. The same scripts build the public file.

| 자료 / Data | 기준일 / Release | 조건 / Terms |
|---|---|---|
| 인천국제공항공사, 한국공항공사 정기 운항편, 위와 같은 `iseohyun/transit` 파일의 `iiac-schedule`, `kac-schedule` 행 (commit 7e18f77) | 2026-12-22 | 공공누리 제1유형 / KOGL Type 1 |

- 인천 제1, 제2터미널은 항공사로 나눈 추정이고, 항공사 이름은 남기지 않습니다. 도시 이름은 `scripts/airport-schedules/cities.mjs`에 있습니다. / The Incheon terminal is estimated from the airline, whose name is not kept. City names are in `scripts/airport-schedules/cities.mjs`.

```sh
node scripts/fetch-airport-schedules.mjs
node scripts/bake-airport-schedules.mjs
node tests/airports-timetable-data.mjs
```
