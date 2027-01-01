# Local sports tour

여행 코스에서 운동장 세 곳 돌기를 선택합니다. 시도를 고른 뒤 시군구, 종목, 무료로 등록된 종목을 조합합니다. 지도의 대표 위치 120 m 이내에서 도보로 확인합니다. 이전 장소와 거리가 240 m 이하거나 같은 시군구의 같은 이름을 가진 곳이면 방문 횟수가 늘지 않습니다. 현재 인물의 한 게임에서만 세 곳을 기록합니다. 실제 운동장 내부 접근, 도보 경로, 운영 여부, 무료 이용, 예약은 보장하지 않습니다.

Open the sports tour from the Routes tab of Local trips. Pick a province and narrow the results by district and sport. Each check-in uses the character's position at button press, with a radius of 120 m. A stop must be more than 240 m from each previous one. Two pitches with the same name and district count as one venue. This is a game challenge with straight-line distances. It does not book a court, verify that a trail is passable, spawn a new model, change transport, or grant money. Leaving the session or changing character clears the tour.

## Sources and reuse

- [전국도시공원정보표준데이터](https://www.data.go.kr/data/15012890/standard.do), local authorities via the Korea Public Data Portal. The park register's 운동시설 field describes sports available at the park. [Reuse terms](https://www.data.go.kr/data/15012890/fileData.do) are checked on download. The source has no per-sport fee flag. Parks do not appear in free-only results.
- [전국공공시설개방정보표준데이터](https://www.data.go.kr/data/15013117/standard.do), local authorities via the Korea Public Data Portal. [Reuse terms](https://www.data.go.kr/data/15013117/fileData.do) are checked on download. Only named sports from 개방시설유형구분 are eligible. A sport is marked as listed free only when every matched record for that sport has 유료사용여부 N, and both 사용료 and 초과사용료 are explicitly zero or empty strings. A conflicting, missing or paid entry vetoes the free label for that sport. Another sport at the same venue can have a fee even when one sport is listed free.
- Both downloads require 이용허락범위 제한 없음. The matching step uses existing portal-leisure.json and portal-venues.json pins. Names, coordinates and the snapshot row order must match. No personal names, contact numbers, application URLs, addresses or schedules are added to the sports files. The date floor is 2025-01-01. The matched park dates run from 2025-02-10 to 2026-11-26 and venue dates from 2025-04-10 to 2026-11-26. Check the venue before an actual visit.
- District membership uses the offline [SGIS boundaries via vuski/admdongkor](https://github.com/vuski/admdongkor) in the [regional search pipeline](REGIONAL-SEARCH.md). Terrain is sampled from the existing game tiles derived from [ESA WorldCover 2021](https://esa-worldcover.org/en), CC BY 4.0. All four neighbouring ground vertices must have data and none can be water. Public registers list a representative point, which may differ from an entrance.

## Coverage and cost

The 16 pages cover 3,551 sites in 181 districts including 382 sites in 58 counties. 2,805 are parks and 746 are public opening register sites. At 296 venues at least one sport is listed free. The bake drops all rows sharing the same coordinates at 164 ambiguous points, six points without a unique district and 18 points with water or missing ground samples. Gyeonggi is the largest page at 1,172 rows, 20,428 bytes gzipped.

The tour code is imported from the trails screen on tap. Province data is fetched only after a selection. The UI displays at most six results at once. Returning to the province selector or leaving the screen aborts pending work and drops its rows. Between visits only a current target and up to three check-ins remain in session memory. There is no animation, automatic tracking, heartbeat or network call to the portal.

## Rebuild

Run these commands from the repository root. The first reads public data. All others use files in the checkout. Remove the two `--check` flags when deliberately refreshing the respective snapshots.

```sh
python -B scripts/regional-services/sports.py --download --check
python -B tests/sports-portal.py
node scripts/regional-services/sports-pages.mjs --check
node tests/sports-loop.mjs
node tests/sports-handset.mjs
```

Review changed fee and facility labels if a source changes. Refresh the reviewed coordinate snapshots first when their checksums or dates no longer match. The handset test replays an interrupted region request, a retry, a stale tap, map navigation and a session reset in Korean and English.
