# 퀴즈 결과에서 지도에 표시하기 / Map markers for completed quiz rounds

정규 문제와 추가 문제를 푼 뒤 해당 회차의 장소만 확인한다. 오답을 다시 풀 때는 다시 푼 문제만 표시한다. 게임 지도상의 위치이며 실제 입장이나 도로 연결, 현재 운영 여부는 보장하지 않는다.

After a completed round, the optional list contains only verified locations from its answered cards. A missed-only retry gets its own list. These markers do not establish real-world access, current opening or road connectivity.

## 자료 / Sources

- [기본 문제와 제공 기관 / Base questions and providers](../../data/journey/local-quiz/README.md)
- [추가 문제 / Additional questions](../../data/journey/local-quiz/extra/README.md)
- 국가유산청 / Korea Heritage Service, data/heritage/khs-sites.csv. Match the audit record's type, region and registration number together.
- 공공데이터포털 / data.go.kr, data/places/portal-leisure.json, portal-regions.json and portal-attractions.json. Use the provider's recorded name where a quiz shortens a library name or parenthetical description. Check each snapshot's URL, dataset identifier and license.
- 행정구역 / Statistics Korea SGIS (KOGL Type 1), adapted by [vuski/admdongkor](https://github.com/vuski/admdongkor), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Check the municipality against the existing regional-areas.json.gz polygons.
- 토지피복 / [ESA WorldCover 2021](https://esa-worldcover.org/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Check the game's land-cover grid and four terrain vertices.

## 재생성 / Regeneration

저장소 루트에서 `node scripts/local-quiz/place-build.mjs`로 생성하고 `node scripts/local-quiz/place-build.mjs --check`로 검증한다. 출처, 위치, 행정구역이 다르거나 위치가 모호하면 표식을 만들지 않는다. 문제, 정답과 점수에는 영향이 없다.

Run `node scripts/local-quiz/place-build.mjs` to regenerate all nine pages, then `node scripts/local-quiz/place-build.mjs --check` to compare against disk. Inspect coverage with `node tests/local-quiz-places.mjs` across both decks and languages. Use `node tests/local-quiz-place-review.mjs` for the dialog lifecycle.

Join each quiz row to its audit record by source and reference. Find exactly one map row of that type and name in its municipality. Require the rounded coordinates of a single matching source record and a unique pin within the map category. Exclude uncertain, wet and unclassified sites. The builder never moves a point or changes quiz content.

A page stores version, province ID and rows of city, source, reference, Korean label, English label, x and z. The game reads one page only on request, limits it to 32 KiB decoded and retains up to five matches for this result view. The builder checks a 10 KiB gzip ceiling. Source joins, terrain and boundary checks run offline.
