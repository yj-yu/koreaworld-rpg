# 자전거 보관소 찾기 / Bike parking

휴대폰의 지역 여행에서 여행 코스를 고른 뒤 자전거 보관소 찾기를 엽니다.
거창군을 검색한 다음 공기 주입기와 버스를 함께 선택해 보세요.
현재 위치에서 가까운 보관소부터 다섯 곳씩 표시합니다.
등록 대수는 실제 남은 자리가 아닙니다. 보관소에는 대여나 반납 기능이 없습니다.
등록 위치까지의 직선거리만 제공하며 실제 출입과 도로 연결은 확인하지 않습니다.

## Sources and selection

The dated [National Bicycle Storage Register](https://www.data.go.kr/data/15017318/standard.do)
is already included in the [regional cycling snapshot](REGIONAL-CYCLING.md).
Use only its storage group (2017 to 2020), excluding rentals and contact details.
Of 7,678 records outside Seoul, 7,485 remain in 159 districts, including
651 in counties. An integer game coordinate must fall in the same unambiguous
SGIS district as the source point. Drop water and missing land cover using
the game's ESA WorldCover grid. At a repeated metre coordinate keep the most
recent registration, breaking ties by recorded capacity.

A district's position in the list uses the arithmetic mean of its retained
rack locations. This can be far from its closest rack. Within a district,
the straight-line distances are computed from the player to each record.
Reported facilities include 2,718 canopies, 837 air pumps and 2 repair stands.
Unknown values never satisfy a positive filter.

The regional exploration index supplies station and stop names. Store the
nearest reference of each kind no farther than 400 game metres away in the
same district. Skip unassigned districts and closed stations. There are
6,911 racks with a bus stop and 149 with a train station. Some have both.
These names help identify locations without suggesting a route or service.

## Reproduce

From the repository root, after refreshing the cycling snapshot, regional
place pages, district boundaries or terrain, run the following commands.

```sh
node scripts/regional-amenities/bake-racks.mjs
node scripts/regional-amenities/bake-racks.mjs --check
node tests/cycle-storage.mjs
node tests/data-contracts.mjs
```

The compiler publishes a district index and 35 packs. One pack covers an
entire district and sometimes several others. The current maximum is 18,910
bytes before compression and 5,126 bytes gzipped. Decoded responses are
limited to 30,000 bytes. Client filters use only the chosen district.
Leaving a view cancels pending reads and releases the selected rows. No
storage records enter the bike rental eligibility check.
