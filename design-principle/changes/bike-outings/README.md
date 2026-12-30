# 지방 자전거 나들이 / Regional bike trips

강진에서 휴대폰의 공공자전거 앱을 열고 **자전거 나들이와 버스 정류장**에서 거창군청을 검색합니다. 방문지와 반납 대여소, 버스 정류장을 누르면 게임 지도에 표시합니다. 가까운 대여소가 없어도 계획을 세울 수 있습니다. 대여와 반납은 30 m 이내에서만 가능합니다.

서울 밖 64개 시군구의 등록 대여소 913곳에서 나들이 1,825개를 찾을 수 있습니다. 이 중 557곳은 반경 400 m 안에서 버스 승차 선택지 2,129개와 연결됩니다. 국토교통부 버스 자료와 전국자전거대여소표준데이터, 게임 명소를 대조했습니다. 2020년부터 2026년까지 등록된 자료와 게임 지도상 직선거리를 사용합니다. 도로 연결이나 현재 운영 여부는 보장하지 않습니다.

The comparison uses the phone test fixture in Gangjin with Korean labels, an idle player and the same clock. The old app remains at the bike screen for the new station list and Geochang County Office details. PC uses mouse input at 1366 x 768 with a 375 x 700 phone. Touch views use 360 x 680 and 320 x 620. Red marks changed pixels including the modal backdrop.

Before 208a1f46f0a266a28ae381d854717a0141b8dce8, After cbf86d2a094e22947396f47bfc69761453c79049.

## Mobile cost

Cost: +0 draws, +0 ms recurring frame work, +1.233 MB post-GC JS heap after 26 directory cycles compared to the unopened directory.

Desktop Chrome touch emulation, 360 x 680. With only Bike share open, the heap measured 4,122,708 B before and 4,123,224 B after. No trip pages were requested. Selecting a station loads one of 29 pages, at most 15,277 bytes or 3,820 gzip. In 26 open, search, select and close cycles there were 26 page requests. Synchronous search dispatch took 0 or 1 ms on the fixture clock. This excludes painting and network latency. Physical phone performance was not measured.

| Closed cycle | JS heap bytes | DOM nodes | Event listeners |
|---|---:|---:|---:|
| 1 | 4825340 | 1205 | 50 |
| 13 | 5311648 | 1205 | 50 |
| 26 | 5355564 | 1205 | 50 |

## Comparison

| Screen | Before | After | Diff |
|---|---|---|---|
|app pc|![app pc before](app/pc-before.png)|![app pc after](app/pc-after.png)|![app pc diff](app/pc-diff.png)|
|app mobile|![app mobile before](app/mobile-before.png)|![app mobile after](app/mobile-after.png)|![app mobile diff](app/mobile-diff.png)|
|app narrow|![app narrow before](app/narrow-before.png)|![app narrow after](app/narrow-after.png)|![app narrow diff](app/narrow-diff.png)|
|list pc|![list pc before](list/pc-before.png)|![list pc after](list/pc-after.png)|![list pc diff](list/pc-diff.png)|
|list mobile|![list mobile before](list/mobile-before.png)|![list mobile after](list/mobile-after.png)|![list mobile diff](list/mobile-diff.png)|
|list narrow|![list narrow before](list/narrow-before.png)|![list narrow after](list/narrow-after.png)|![list narrow diff](list/narrow-diff.png)|
|visit pc|![visit pc before](visit/pc-before.png)|![visit pc after](visit/pc-after.png)|![visit pc diff](visit/pc-diff.png)|
|visit mobile|![visit mobile before](visit/mobile-before.png)|![visit mobile after](visit/mobile-after.png)|![visit mobile diff](visit/mobile-diff.png)|
|visit narrow|![visit narrow before](visit/narrow-before.png)|![visit narrow after](visit/narrow-after.png)|![visit narrow diff](visit/narrow-diff.png)|
