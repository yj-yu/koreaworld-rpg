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

# 국내선 항공 시각표 / Domestic flights

`domestic-flights.json`은 국내선 574편의 편명, 출발 공항, 도착 공항, 출발과 도착 시각(KST 분), 다니는 날입니다. `scripts/bake-airport-schedules.mjs`가 `public/data/airports/domestic-flights.json`을 만들고 `public/airports/timetable.js`가 읽습니다. 설명은 [docs/airports.md](../../docs/airports.md)에 있습니다.

`domestic-flights.json` holds the number, origin, destination, times (minutes KST) and running days of 574 domestic flights. See [docs/airports.md](../../docs/airports.md).

| 자료 / Data | 기준일 / Release | 조건 / Terms |
|---|---|---|
| [국토교통부 TAGO 국내항공운항정보](https://www.data.go.kr/data/15098526/openapi.do), [iseohyun/transit](https://github.com/iseohyun/transit) `countries/kr/air/schedules.json` 수집본 (commit 7e18f77) | 2026-12-22 (2026-12-23, 2026-12-26 운항편) | 공공누리 제1유형 / KOGL Type 1 |

- 다니는 날 1은 표본 평일, 2는 표본 토요일, 3은 둘 다입니다. 한 주 전체로 넓힌 것은 추정입니다. / Days: 1 the sampled weekday, 2 the sampled Saturday, 3 both. The rest of the week is estimated.
- 국제선(인천국제공항공사, 한국공항공사 자료)은 넣지 않았습니다. / International rows of the same upstream file are not used.

```sh
node scripts/fetch-airport-schedules.mjs
node scripts/bake-airport-schedules.mjs
node tests/airports-timetable-data.mjs
```
