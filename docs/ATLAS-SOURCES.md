# Regional atlas sources / 지역 지도 출처

## English

The regional map uses names and positions from nine Korean Public Data Portal
registers. The table gives the number of downloaded records on 2026-12-27,
before filtering. Each provider sets its own reference dates. A marker can
refer to a site centre or an administrative address. It does not establish an
entrance, opening hours, current operation or public access.

The portal lists [its use policy](https://www.data.go.kr/ugs/selectPortalPolicyView.do)
for all nine registers. The camping and fishing records explicitly list no
restriction on use. The other seven link to that policy without specifying
a KOGL type. We use factual data only. No descriptions, photographs, individual
representatives or contact details go into the map. Existing heritage names
and positions come from the [Korea Heritage Service register](ASSETS.md)
already processed in the game. The district check uses existing local
government reference points as a rough distance check. A second pass compares
the address with nearby building clusters. This keeps distant island facilities
when their township supports the reported position. Suspicious coordinates
are withheld, never converted to a guessed location.

## 한국어

지역 지도는 공공데이터포털의 전국 표준데이터 아홉 종에서 장소 이름과 위치를 가져옵니다.
아래 수치는 2026년 12월 27일에 내려받아 선별하기 전의 행 수입니다.
자료 기준일은 제공기관마다 다릅니다. 표시 위치는 부지 중심이나 행정 주소일 수 있습니다.
출입구 위치, 운영 시간, 현재 영업 여부나 일반인 출입 가능 여부는 확인하지 않았습니다.

아홉 자료 모두 [공공데이터 이용정책](https://www.data.go.kr/ugs/selectPortalPolicyView.do)을
안내합니다. 야영장과 낚시터는 이용허락범위 제한 없음으로 표시되고 나머지 일곱 자료는
공공누리 유형 번호 없이 이용정책을 연결합니다. 사실 정보만 사용하며 소개 글, 사진,
대표자 이름과 연락처는 지도에 넣지 않습니다. 국가유산의 명칭과 위치는 게임에서 가공한
[국가유산청 자료](ASSETS.md)를 재사용합니다. 주소와 좌표가 크게 어긋나는지 살피기 위해
기존 시군구 기준점과의 거리를 참고합니다. 이어서 주소와 주변 건물 분포를 대조합니다.
군청에서 먼 섬이라도 주소와 가까운 읍면의 건물 분포가 좌표를 뒷받침하면 후보에 남깁니다.
좌표가 의심스러우면 임의로 이동하지 않고 제외합니다.

## Sources / 자료

| File / 파일 | Register / 표준데이터 | Provider / 제공기관 | Rows / 행 |
| --- | --- | --- | ---: |
| museum | [Museums and galleries / 전국박물관미술관정보표준데이터](https://www.data.go.kr/data/15017323/standard.do) | Local governments / 지방자치단체 | 1,073 |
| library | [Libraries / 전국도서관표준데이터](https://www.data.go.kr/data/15013109/standard.do) | Local governments and offices of education / 지방자치단체, 교육청 | 3,627 |
| tourism | [Tourist sites / 전국관광지정보표준데이터](https://www.data.go.kr/data/15021141/standard.do) | Local governments / 지방자치단체 | 887 |
| info | [Tourist information centres / 전국관광안내소표준데이터](https://www.data.go.kr/data/15013112/standard.do) | Local governments / 지방자치단체 | 593 |
| park | [Urban parks / 전국도시공원정보표준데이터](https://www.data.go.kr/data/15012890/standard.do) | Local governments / 지방자치단체 | 18,558 |
| village | [Rural experience villages / 전국농어촌체험휴양마을표준데이터](https://www.data.go.kr/data/15013113/standard.do) | Korea Rural Community Corporation and Korea Fisheries Infrastructure Public Agency / 한국농어촌공사, 한국어촌어항공단 | 1,261 |
| forest | [Recreation forests / 전국휴양림표준데이터](https://www.data.go.kr/data/15013111/standard.do) | Local governments / 자치단체 | 186 |
| fishing | [Fishing sites / 전국낚시터정보표준데이터](https://www.data.go.kr/data/15021144/standard.do) | Ministry of the Interior and Safety / 행정안전부 | 672 |
| camp | [Campsites / 전국야영(캠핑)장표준데이터](https://www.data.go.kr/data/15021139/standard.do) | Ministry of the Interior and Safety / 행정안전부 | 2,209 |

## Refresh / 갱신

Run from the repository root with Python 3.9+ and Node. Use a new directory
outside the checkout. The downloader reads the portal grid export and prints a
SHA-256 digest of each filtered input file. New downloads reflect provider
updates. Review the resulting diff before committing.

저장소 최상위 폴더에서 Python 3.9 이상과 Node로 실행합니다. 저장소 밖에 새 폴더를 지정하세요.
다운로더는 포털의 그리드 내보내기를 읽고 필요한 열만 남긴 파일별로 SHA-256 값을 출력합니다.
다시 받으면 제공기관의 수정 사항이 반영되므로 커밋 전에 변경점을 확인하세요.

~~~sh
python scripts/atlas-poi/fetch.py ../atlas-inputs
node scripts/atlas-poi/bake.mjs ../atlas-inputs
node scripts/atlas-poi-quality/audit.mjs ../atlas-inputs --check
node scripts/atlas-audit.mjs --shards public/data/atlas-poi --max-bytes 12288
~~~

The bake normalizes names, projects coordinates to game metres, removes nearby
duplicates and samples across 2 km cells to limit each 32 km sheet to 128
markers. Only the name, category and two game coordinates reach the client.

지도 생성 단계에서 이름과 좌표 단위를 정리하고 근처의 중복 지점을 제거합니다.
한곳에 몰리지 않도록 2 km 구역별로 뽑아 32 km 지도 한 장에 최대 128곳을 담습니다.
클라이언트에는 이름, 분류, 게임 좌표 두 값만 전달합니다.

## Traditional market overlay / 전통시장 추가 자료

The [national traditional market register](https://www.data.go.kr/data/15012894/standard.do)
in `data/places/portal-regions.json` contains 1,190 locations dated 2026-11-09.
The snapshot records unrestricted reuse. The offline step uses the names
and coordinates and checks [SGIS districts](REGIONAL-AREAS.md) outside Seoul.
Each market uses an available slot in an existing sheet. This preserves
the 128-label limit and keeps nearby existing destinations.

Run `node scripts/atlas-poi/markets.mjs` after rebuilding regional names.
It removes duplicate local labels within 75 metres of matching base labels
and fills vacant positions from the market snapshot. Use `--check` to verify
the result without writing files. A full portal bake restores original
candidates if a base label has been withdrawn.

[전국전통시장표준데이터](https://www.data.go.kr/data/15012894/standard.do)의
2026년 11월 9일 자료 1,190곳에서 명칭과 좌표를 사용합니다. 이용허락범위는 제한 없음입니다.
[SGIS 행정구역](REGIONAL-AREAS.md)으로 서울 외 지역을 판별하고 기존 지도에 남는 칸만 씁니다.
기본 지명을 갱신하면 `node scripts/atlas-poi/markets.mjs`로 75m 이내 동명 표지를 정리하고
시장 자료를 다시 반영합니다. 시장의 실제 영업일이나 출입구를 나타내지 않습니다.
