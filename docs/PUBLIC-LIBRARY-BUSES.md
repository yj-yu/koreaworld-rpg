# 공공도서관 가는 버스 / Buses to public libraries

## 이용 방법

여행 메뉴의 **기차역과 터미널 연계 버스**에서 **공공도서관 가는 버스**를 선택합니다. 출발 지역 대신 도서관 소재지를 고르면 이웃 시군에서 출발하는 노선도 함께 볼 수 있습니다. 강원 평창군의 평창교육도서관을 찾으면 장평시외버스터미널에서 승차해 평창읍내에서 내리는 130번 노선을 확인할 수 있습니다. 돌아가는 노선은 별도 운행 자료가 있어야 표시됩니다. 운행 요일과 방향을 선택하고 승차 정류장, 하차 정류장 또는 목적지를 지도에 표시할 수 있습니다.

2025년 이후 기준 자료에서 공공도서관으로 분류된 258곳을 75개 시군구별로 제공합니다. 환승 지점과 도서관 조합은 818개이고 평일 양방향 자료가 있는 조합은 629개입니다. 정류장 순서, 횟수 또는 운행 시각에 추정 표시가 있는 노선은 제외했습니다. 실제 운행 시간, 휴관, 접근 가능 여부와 도보 경로는 보장하지 않습니다. 이동 전에는 현장 정보를 확인하세요.

## Directions and limits

In the journey menu, open **Local buses at stations and terminals**, then **Buses to public libraries**. Choose the library district. Incoming services from neighboring districts appear with local connections. For example, choose Pyeongchang in Gangwon to find bus 130 from Jangpyeong intercity terminal to Pyeongchang town for Pyeongchang Education Library. Choose a day and direction before selecting the boarding stop, alighting stop or destination on the map.

The 75 district files include 258 public libraries. There are 818 hub and library pairs with 2,331 directional choices. Of those pairs, 629 have both weekday directions. The game uses archived services and representative points. The walk limits of 280 m to an interchange and 250 m to a library are straight-line distances. They do not establish walking access, timetable guarantees, opening hours or admission.

## 자료와 검증 / Sources and validation

- [전국도서관표준데이터 / National library standard dataset](https://www.data.go.kr/data/15013109/standard.do), [이용허락범위 제한 없음 / terms](https://www.data.go.kr/data/15013109/fileData.do). The importer matches the existing portal archive by whitespace-normalized name and coordinates rounded to six decimals. It requires one matching record, the explicit 공공도서관 classification and a reference date from 2025 onward. It stores a pin index, province, district and date. Contact and address fields are discarded.
- The digest of the archived library pin sequence prevents silently changing a pin when the portal snapshot is reordered. SGIS district boundaries, archived public search pins and the original coordinates must agree. The library stop belongs to the same district as the library. Existing destinations and nearby tourism pins are excluded within 75 m or 500 m for matching names.
- [Bus sources](../data/bus/README.md) include TAGO, regional transit feeds and © OpenStreetMap contributors (ODbL). The connection matcher follows recorded stop order and service-day flags. It rejects estimates and rides through a terminus. The same land cover as the game excludes water or missing cells at the destination and both boarding points.
- The optional module and its district list load only on request. A district change cancels the previous fetch. The largest current district is 10,442 bytes before compression and 3,577 bytes gzip. Recheck the directory and these counts after source updates.

Only the first command uses the network. Review changes to the portal terms and classification counts before regenerating the district files. The offline test replays the route, stop sequence, direction, walking distances and service days.

```sh
python -B scripts/regional-services/import-public-libraries.py
python -B tests/public-library-classification.py
node scripts/journey/library-bake.mjs
node scripts/journey/library-bake.mjs --check
node tests/connection-libraries.mjs
node scripts/journey/library-smoke.mjs
```
