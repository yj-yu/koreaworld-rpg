# 마을 우편 배달의 문화 명소 / Cultural stops on village mail routes

## 한국어

지방 여행 수첩의 마을 우편 배달에서 코스 주변 시설을 열고 문화 명소 찾기를 누릅니다.
코스 전체는 종류별로 가장 가까운 명소를 한 곳씩 표시합니다. 정류장을 고르면 종류별 최대 두 곳을 볼 수 있습니다.
명소 위치를 표시해도 배달 진행도는 바뀌지 않습니다. 여행 수첩에서 원래 목적지를 다시 표시할 수 있습니다.

기존 726개 코스 중 498개에서 1,227개 정류장과 1,175개 명소를 연결합니다.
대상은 75개 군을 포함한 148개 시군입니다. 박물관과 미술관 212곳, 전통시장 420곳, 국가유산 543곳입니다.
같은 시군에 있는 직선거리 2 km 이내 후보만 사용합니다. 게임 지형에서 물을 가로지르는 후보는 제외합니다.
실제 보행 경로, 개방 여부, 운영 시간은 확인하지 않습니다.

[박물관과 미술관](../journey/MUSEUMS.md)의 631곳에는 위 212곳이 모두 포함됩니다.
두 기능에서 확인할 수 있는 고유 위치는 총 1,594곳입니다.

## English

Open Facilities along route in Village mail, then choose Find museums, markets and heritage.
The overview shows one closest result per category. Selecting a stop gives up to two per category.
Marking a place leaves the delivery checkpoint intact. Return to Journeys to show the original destination.

Of 726 existing routes, 498 have matches. The 1,227 matched stops link to 1,175 distinct places in 148 municipalities,
including 75 counties. These include 212 museums and galleries, 420 traditional markets and 543 heritage sites.
Distances use a 2 km straight-line radius within the same district. A land check on the game terrain
excludes water crossings. These are map references only. Access paths, opening status and hours are unverified.

The [museum directory](../journey/MUSEUMS.md) includes all 212 relay museums and galleries
and another 419 locations. The two views together cover 1,594 distinct positions.

## 자료와 처리 / Sources and processing

- [전국박물관미술관정보표준데이터 / Museums and galleries](https://www.data.go.kr/data/15017323/standard.do),
  `data/places/portal-leisure.json`, 2019-09-17 to 2026-11-25.
- [전국전통시장표준데이터 / Traditional markets](https://www.data.go.kr/data/15012894/standard.do),
  `data/places/portal-regions.json`, 2026-11-09.
- [국가유산청 / Korea Heritage Service](../../data/heritage/README.md), 2026-12-26,
  `public/data/heritage-local/`.
- [통계청 SGIS / Statistics Korea](https://sgis.kostat.go.kr), KOGL Type 1, boundaries adapted by
  [vuski/admdongkor](https://github.com/vuski/admdongkor), 2026-10-01,
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [지역 구분 / District assignment](../regional-relay/README.md).
- [ESA WorldCover 2021](https://esa-worldcover.org/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

두 공공데이터포털 자료는 지역 지도 검색의 이름과 좌표가 일치해야 합니다. 국가유산은 소재지 시군과 도를 대조합니다.
무덤, 제한 시설, 휴폐업 표시, 중복 지점은 제외합니다. 문화 명소 버튼을 누를 때만 해당 도의 자료를 읽습니다.
도별 파일은 압축 해제 후 16 KiB, gzip 6 KiB 이내입니다.

Both portal sources require the same name and rounded map position in regional search.
Heritage points must agree with their published province and district. Filters discard tombs,
restricted sites, closure labels and near duplicates. Only tapping the culture button requests a province file.
Each file is limited to 16 KiB decoded and 6 KiB gzip.

## 재생성 및 확인 / Rebuild and check

```sh
node scripts/journey/museum-bake.mjs
node scripts/regional-access/culture-build.mjs
node scripts/regional-access/culture-build.mjs --check
node tests/relay-culture.mjs
node tests/relay-culture-ui.mjs
```
