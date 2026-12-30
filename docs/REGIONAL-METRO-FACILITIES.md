# 도시철도역 편의시설 / Regional metro facilities

도시 도장 화면의 역 수집가에서 도시철도역 편의시설을 엽니다.
부산, 대구, 광주, 대전의 7개 노선과 수집할 수 있는 196개 역을 검색합니다.
개찰구 안팎의 교통약자용 화장실과 점자설비, 미수집 조건을 함께 선택할 수 있습니다.
환승역은 한 노선에 선택한 조건이 모두 있어야 검색 결과에 표시됩니다.
상세 화면에서는 다른 노선의 정보도 함께 볼 수 있습니다.

예를 들어 부산 1호선을 선택하고 부산역을 검색하면 역에 등록된 화장실 정보와
점자표시, 점자블록 대상이 표시됩니다. 지도에는 캐릭터가 역을 수집할 수 있는
게임 속 가까운 출입구를 표시합니다. 시설물의 위치나 접근 가능한 이동 경로는
제공하지 않습니다. 지도에 표시해도 역을 수집하거나 보상을 받지 않습니다.

## Registers

Both Ministry of Land, Infrastructure and Transport datasets are dated 2026-09-17.
The portal and the download records indicated unrestricted reuse (이용허락범위 제한 없음).

- [Station restrooms](https://www.data.go.kr/data/15165846/fileData.do), 4,816 rows.
  Preserve the reported category (general or for passengers with reduced mobility)
  separately inside and outside the gates. Omit sex, counts, ambiguous floor numbers,
  individual exits and free-form location descriptions.
- [Braille and tactile equipment](https://www.data.go.kr/data/15166080/fileData.do),
  4,080 rows. Distinguish signs and tactile paving, then group by reported facility.
  Only Busan Line 1, Daejeon Line 1 and Gwangju Line 1 have records in this file.
  Missing reports are not a statement that equipment is absent.

## Join and limits

The importer checks both license indicators, the exact CSV column names and the
operator and line. It strips trailing parenthetical station subtitles. On each
line, compare the station name after NFC normalization, removing punctuation,
spaces and a terminal station suffix. Refuse duplicate keys or unmatched game
stations. A record present multiple times sets the same bit only once.

Of 206 source keys in scope, 201 correspond to stations and lines in the game,
including 82 with tactile records. Five source stops in Daegu have no collector
match. Do not create entrances or journey rewards from the facility register.
Station geometry and progress continue to come from the existing collector.

The generated lookup uses four restroom bits and two five-bit equipment fields.
It is imported on demand, with no global tick or inventory entry. The browser
uses the nearest existing game entrance by straight-line distance, independent
of where the equipment is registered. Labels describe historical records only.

## Reproduce

The first command refreshes the national snapshot. Use the second to compare
with the portal without changing files. All later checks use repository data.

```sh
python -B scripts/metro-services/importer.py
python -B scripts/metro-services/importer.py --check
python -B tests/metro-services-source.py
node scripts/metro-services/bake.mjs
node scripts/metro-services/bake.mjs --check
node tests/metro-services.mjs
node tests/metro-services-ui.mjs
node tests/metro-collector.mjs
```
