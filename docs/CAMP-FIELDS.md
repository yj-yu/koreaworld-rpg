# Four seasons camping passport

Open the hiking list on the in-game phone and choose 사계절 캠핑 도장. Pick a
province, season, site type and optional amenity. The first list uses straight
line distance from the character. A marker is a game destination only. A
historical mention does not establish current operation, access or safety.

A visit counts on foot within 120 m. Each of the four seasons needs a
different district and a location more than 240 m from every previous stamp.
The season is a survey filter the player chooses, independent of real time.
Only four stamps and one destination survive closing the phone in a game
session. No progress is written to storage. There are no timers or map layers.

## Inputs

* [한국문화정보원 전국 문화 여가 활동 시설 캠핑, 2022-11-30](https://www.data.go.kr/data/15111395/fileData.do)
  supplies coordinates, trade names, season flags, site types and amenities.
* [한국관광공사 전국 야영장 등록 현황](https://www.data.go.kr/data/15037499/fileData.do)
  supplies a second identification check. It does not update the 2022 flags.
* Both portal downloads were marked COEX07 (unrestricted reuse). The reader
  checks this before download. It reads the survey member in memory and
  discards contacts, operator details and addresses. No player requests reach
  either portal.

Rebuild from the repository root with Python 3 and Node.

    python scripts/camping/registry.py | node scripts/camping/build.mjs --check
    python -B tests/camp-registry.py
    node tests/camp-fields.mjs
    node tests/camp-handset.mjs

The portal can replace a distribution. Review changed matches and terms
before omitting the check flag to refresh. For this snapshot the two files had
2,477 and 4,672 records. Only names unique on both sides after case and
whitespace folding qualify. Province aliases account for administrative changes
including Gunwi. District and full address or road name plus complete building
number must match. The existing 2019 search pins are independent.

Of 1,086 non-Seoul candidates, three disagreed with the district polygons and
four lacked dry terrain at every surrounding sample. All 1,079 remaining
coordinates are distinct after rounding to game metres. They cover 138
districts including 658 locations in counties.

## Page format

The catalogue loads one of fourteen province files on demand. The largest is
14,272 bytes (5,667 gzip). Each version 1 row stores a name, district index,
latitude and longitude in millionths of a degree, then three bit masks. From
low to high the masks denote spring through winter, tent/car/glamping/caravan,
and electricity/hot water/trail/playground/Wi-Fi. Missing amenity bits indicate
no positive flag in the survey. The list draws four results at a time.
Changing a filter reuses the selected page. Returning to province selection
releases it and cancels pending requests.
