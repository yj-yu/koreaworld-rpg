# 체험마을 찾기 / Village experiences

## 한국어

지역 여행의 산지 장터에서 **체험마을 찾기**를 누르고 시도를 선택합니다. 시군구와 체험 분류를 함께 좁힐 수 있습니다. 복수 프로그램이 있는 마을은 해당하는 모든 분류에서 찾을 수 있습니다. 거리는 현재 위치에서 계산한 직선거리입니다. 실제 이동 경로나 운영 일정은 보장하지 않습니다.

**길 안내**는 원자료의 대표 지점을 게임 지도에 표시합니다. 출입구 위치나 현장 주소와 다를 수 있습니다. **도착 확인**은 버튼을 누른 시점에 지상에서 도보 상태로 대표 지점 170m 안에 있는지 확인합니다. 실제 체험 예약이나 참가 확인이 아니며 거래, 재화, 저장 기록을 변경하지 않습니다.

[전국농어촌체험휴양마을표준데이터](https://www.data.go.kr/data/15013113/standard.do)의 제공기관은 한국농어촌공사와 한국어촌어항공단입니다. [이용허락범위](https://www.data.go.kr/data/15013113/fileData.do)는 제한 없음입니다. 추출기는 이 조건을 내려받을 때마다 확인합니다. 데이터 기준일은 2026년 9월 8일부터 22일까지입니다. 이후 실제 프로그램이나 운영 여부가 바뀌었을 수 있습니다.

원자료 1,261개 중 기존 마을명과 좌표 정제 규칙을 통과한 1,259개에 프로그램 구분을 대조했습니다. 11개 분류에 해당하지 않는 3개와 시군구 경계에서 단일 구역을 판정할 수 없는 14개를 제외했습니다. 게임에 제공하는 1,242개 지점은 16개 시도, 158개 시군구에 걸쳐 있습니다. 이 중 81개 군에 758개가 있습니다. 대표자명, 전화번호, 주소, 사진, 프로그램 설명은 복제하지 않습니다.

시군구는 지도 좌표에서 추정했습니다. 통계청 SGIS의 행정동 경계를 vuski/admdongkor가 수정한 데이터를 사용해 마이크로도 단위로 좌표를 반올림하고 구역을 연결했습니다. [경계 자료의 출처와 변경 내역](REGIONAL-AREAS.md), [공공누리 제1유형](https://www.kogl.or.kr/info/licenseType1.do), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)을 참고하세요.

## English

From the rural markets tab in Regional Travel, open **Find a village experience** and choose a province or city. Filter by district and activity. A village with multiple categories appears in each corresponding filter. The list shows straight-line distances. Routes, operating dates and participation are unverified.

**Directions** marks the source coordinate on the game map. It may differ from the actual entrance. **Check arrival** reads the current character's position when tapped. The in-game check requires being on foot on the ground within 170 m of that point. It leaves cargo, finances and saves unchanged.

한국농어촌공사 and 한국어촌어항공단 provide the [national village experience dataset](https://www.data.go.kr/data/15013113/standard.do). The [source terms](https://www.data.go.kr/data/15013113/fileData.do) state unrestricted use. The importer checks those terms at download. Individual records date from 8 to 22 September 2026. Programs and availability can change.

Of 1,261 source records, 1,259 matched the project's existing cleaned village list. Three had no recognized category and fourteen lacked an unambiguous district match. The guide covers 1,242 points across 16 provinces or cities and 158 districts, including 758 in 81 rural counties. Only the category field is added to the reviewed coordinates. The extract omits personal details, contact information, addresses, photos and program descriptions.

The [district assignment](REGIONAL-AREAS.md) uses a modified version of Statistics Korea SGIS administrative boundaries, via [vuski/admdongkor](https://github.com/vuski/admdongkor). We round game coordinates to metres for the district join and retain the original portal coordinates to six decimals for navigation. The derived district labels retain attribution under [KOGL Type 1](https://www.kogl.or.kr/info/licenseType1.do) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## 재현 / Reproduction

추출은 네트워크가 필요합니다. 원본이 달라졌으면 마을명과 좌표를 먼저 검토합니다. 아래의 나머지 검사는 저장소 파일만 사용합니다.

Only the first command accesses the portal. Review any source changes before updating the village coordinates or removing the check flags.

```sh
python scripts/regional-services/village-programs.py --download --check
node scripts/regional-services/village-pages.mjs --check
node tests/village-programs.mjs
node tests/village-guide.mjs
```
