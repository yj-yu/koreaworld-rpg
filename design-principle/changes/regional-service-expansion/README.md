# 지방 환승 시설 검색 / Regional transfer facilities

한국어, 2026-12-27 10:00 KST, 제주연안여객터미널.
PC 1280 x 720과 터치 390 x 844에서 같은 휴대폰 자료와 위치를 사용했다.
선착장을 선택해 성산포항을 검색하면 성산항 정류장으로 연결된다.
기준 브랜치에 없는 화면은 기존 버스 첫 화면과 비교했다.
#2221에서 추가된 화면은 해당 PR 코드와도 비교했다.

The official ui:visual run uses the isolated phone harness from tests/regional-phone.py.
Both devices use Korean at Jeju Coastal Ferry Terminal at the same game time.
Select the port filter, then search for 성산포항. The alias finds the bus stop 성산항.
For screens absent from main the baseline is the old Bus home.
An additional run uses the matching screens from #2221.

- main 735b9bf0e637102170012164a98f9c3f787e4725
- #2221 b594003a2c2508a1a8acace4cb26adb2e536ba08
- After cfe3a5e58fcae1318d5bfbcf3baa7065155a9e47

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| main-views regions pc | [before](main-views/regions/pc-before.png) | [after](main-views/regions/pc-after.png) | [diff](main-views/regions/pc-diff.png) |
| main-views regions mobile | [before](main-views/regions/mobile-before.png) | [after](main-views/regions/mobile-after.png) | [diff](main-views/regions/mobile-diff.png) |
| main-views origin pc | [before](main-views/origin/pc-before.png) | [after](main-views/origin/pc-after.png) | [diff](main-views/origin/pc-diff.png) |
| main-views origin mobile | [before](main-views/origin/mobile-before.png) | [after](main-views/origin/mobile-after.png) | [diff](main-views/origin/mobile-diff.png) |
| main-views port pc | [before](main-views/port/pc-before.png) | [after](main-views/port/pc-after.png) | [diff](main-views/port/pc-diff.png) |
| main-views port mobile | [before](main-views/port/mobile-before.png) | [after](main-views/port/mobile-after.png) | [diff](main-views/port/mobile-diff.png) |
| main-views search pc | [before](main-views/search/pc-before.png) | [after](main-views/search/pc-after.png) | [diff](main-views/search/pc-diff.png) |
| main-views search mobile | [before](main-views/search/mobile-before.png) | [after](main-views/search/mobile-after.png) | [diff](main-views/search/mobile-diff.png) |
| bus-views regions pc | [before](bus-views/regions/pc-before.png) | [after](bus-views/regions/pc-after.png) | [diff](bus-views/regions/pc-diff.png) |
| bus-views regions mobile | [before](bus-views/regions/mobile-before.png) | [after](bus-views/regions/mobile-after.png) | [diff](bus-views/regions/mobile-diff.png) |
| bus-views origin pc | [before](bus-views/origin/pc-before.png) | [after](bus-views/origin/pc-after.png) | [diff](bus-views/origin/pc-diff.png) |
| bus-views origin mobile | [before](bus-views/origin/mobile-before.png) | [after](bus-views/origin/mobile-after.png) | [diff](bus-views/origin/mobile-diff.png) |
| bus-views port pc | [before](bus-views/port/pc-before.png) | [after](bus-views/port/pc-after.png) | [diff](bus-views/port/pc-diff.png) |
| bus-views port mobile | [before](bus-views/port/mobile-before.png) | [after](bus-views/port/mobile-after.png) | [diff](bus-views/port/mobile-diff.png) |
| bus-views search pc | [before](bus-views/search/pc-before.png) | [after](bus-views/search/pc-after.png) | [diff](bus-views/search/pc-diff.png) |
| bus-views search mobile | [before](bus-views/search/mobile-before.png) | [after](bus-views/search/mobile-after.png) | [diff](bus-views/search/mobile-diff.png) |
