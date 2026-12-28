# 서남해안 염전 배치 / Salt pans on the southwest coast

## 한국어

염전은 240m 크기의 농지 격자에 배치한다. 기존 방식은 해안 거리, 농지와 맨땅 비율,
이웃 블록의 묶음을 기준으로 후보를 골랐다. 같은 후보 안에서 OpenStreetMap 염전
경계와 더 많이 겹치도록 465개 중 46개 블록의 위치를 바꿨다. 게임에는 기존과 같은
좌표 쌍만 전달한다.

각 지역의 블록 수와 블록마다 36곳씩 확인한 개방 지면 표본의 지역별 합계를 유지한다.
두 지역의 탐색 범위가 겹치는 블록은 바꾸지 않는다. 40m 토지 피복 한 칸보다 작은
겹침은 선택 근거로 쓰지 않는다. 중복 경계는 합치고 다중 폴리곤의 내부 구멍은 뺀다.

아래 표는 선택한 격자와 지도상 염전의 **교집합 면적**이다. 전체는 46.1ha에서
131.1ha로 늘었고, 절반 이상이 염전인 블록은 5개에서 19개로 늘었다. 실제 가동 면적과
생산량은 알 수 없다. 토지 피복에서 물로 보이는 곳 등에는 배치하지 않아 신의와 하의의
미배치 면적은 기존과 같은 약 245ha다. 개별 소금밭과 창고 위치는 추정이다.

## English

Salt pans use the existing 240 m farm grid. The earlier bake ranked open coastal ground by
distance to the sea, land cover and clustering. Fitting the same candidates to mapped
OpenStreetMap ponds moves 46 of 465 blocks. The client receives only the usual coordinate pairs.

Each locality keeps its block count and total open-ground samples across 36 probes per block.
Blocks shared by two search areas stay fixed. Overlap smaller than one 40 m land-cover cell
has no weight in selection. The bake unions overlapping outlines and subtracts polygon holes.

The table measures **intersection of selected blocks with mapped ponds** in grid hectares.
Total overlap rises from 46.1 to 131.1 ha. Blocks at least half covered rise from 5 to 19.
The map cannot establish current operation or production. Land-cover exclusions, including
areas classified as water, still leave about 245 ha unplaced across Sinui and Haui.
Individual strips and store locations remain estimates.

## 지역 예시 / Selected localities

| 지역 / Locality | 블록 / Blocks | 기존 / Earlier (ha) | 경계 반영 / Fitted (ha) |
| --- | ---: | ---: | ---: |
| 신안 임자 / Imja | 19 | 11.00 | 51.41 |
| 신안 지도 / Jido | 28 | 0.00 | 10.03 |
| 신안 증도 / Jeungdo | 61 | 21.84 | 30.17 |
| 신안 압해 / Aphae | 27 | 0.01 | 10.30 |
| 부안 곰소 / Gomso | 9 | 3.26 | 12.70 |

## 자료와 재생성 / Sources and rebuild

- [읍면별 면적과 추정치 / Local area figures and estimates](../data/sea/salterns.json).
  신안군, 전라남도, 대한민국역사박물관. Shinan County, South Jeolla Province and the
  National Museum of Korean Contemporary History. 일부는 배분값 또는 추정치다.
  Some entries use proportional allocation or estimates.
- [ESA WorldCover 2021](https://esa-worldcover.org/) (CC BY 4.0), 40m 토지 피복 격자 / 40 m game grid.
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0,
  [Geofabrik 대한민국 / South Korea](https://download.geofabrik.de/asia/south-korea.html),
  `south-korea-261210.osm.pbf`. 비활성 또는 비염전 표기 2건 제외 후 단일 경계 363건,
  다중 폴리곤 1건. The extract retains 363 ways and one multipolygon after excluding two
  records marked inactive or non-salt. The [derived overlap table](../data/sea/osm-salt-overlap.json)
  stores coverage in ten-thousandths of a cell. 격자별 피복 비율은 만분율이다.

일반 빌드는 저장된 경계 표를 사용한다. 저장소 루트에서 아래 명령을 실행한다.
The regular bake uses the checked-in table. Run from the repository root.

```sh
node scripts/bake-salt-pans.mjs
node tests/nature-salt-pans.mjs
```

경계 표 검증에는 Python 3.10 이상과 지정한 원본이 필요하다. 표를 다시 쓰려면
마지막 명령에서 `--check`를 뺀다. To verify the source table, use Python 3.10 or later
and the pinned PBF. Omit `--check` on the last command to regenerate it.

```sh
python -m pip install osmium==4.4.0 shapely==2.1.2
python -B -m unittest discover -s scripts/salt-source
python -B scripts/salt-source/extract.py south-korea-261210.osm.pbf --check
```
