# Farm regions / 농업 지역

`regions.json` says what grows where in South Korea. `scripts/bake-farm-regions.mjs` turns it into `public/data/nature/farmland.json`, which `public/nature/farmland.js` reads.

- `greenhouseHa`: hectares of vegetables under plastic by province, Statistics Korea 2018 as printed in nongmin.com/311698 (South and North Gyeongsang, South Chungcheong, Gyeonggi) and state.gwd.go.kr (Gangwon, 2018). The other provinces share what is left of the national 51,997 ha: estimated.
- `croplandHa`: farmland by province, rounded: estimated. It only turns the hectares above into a share for counties without an entry of their own.
- `straw`: share of rice fields where the straw lies in wrapped bales in winter: estimated.
- `ginsengHa`: hectares by province, ginseng statistics 2016 of the Ministry of Agriculture (mafra.go.kr).
- `counties`: the share of farm blocks with each kind of farm in counties known for it. Which county is known for what follows its registered specialities and news of the farm press. **The shares are estimates**, set so that a drive through Seongju, Cheongsong or Geumsan looks like one, and are no statistics.
- Letters: `g` tunnel greenhouses, `v` greenhouses with several spans, `o` orchard, `n` ginseng under shade, `m` rows under film (garlic, onion, cabbage, spring onion), `b` cattle shed, `glow` greenhouses lit at night (perilla leaves, strawberries).

어느 시군에 무엇이 많은지는 알려진 주산지를 따랐고, 비율은 모두 추정입니다. 시도별 비닐하우스와 인삼 면적은 공개 통계입니다.

## County boundaries / 농지의 시군 판정

The profile for a mainland farm block uses the administrative polygon at the block centre (240 m grid). Each row of `public/data/nature/farm-districts.bin` lists exclusive end columns and one-based indices into `farmland.json`. A zero or an uncovered row leaves the existing nearest-centre estimate in place. Province and county are matched together so the two Goseong counties remain distinct. A change to the county registry or its order requires rebuilding the index. Jeju uses its own fields.

The source is the [1 October 2026 regional snapshot](../../docs/REGIONAL-AREAS.md). The grid is derived from administrative-dong boundaries released by [Statistics Korea SGIS](https://sgis.kostat.go.kr) under KOGL Type 1, modified by [vuski/admdongkor](https://github.com/vuski/admdongkor), distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The game samples these polygons once per block. An edge can cross a field, and the crop mix remains an estimate.

통계청 SGIS 행정경계(공공누리 제1유형)를 가공한 vuski/admdongkor의 2026년 10월 1일 자료(CC BY 4.0)를 사용합니다. 본토 농지의 240 m 격자 중심이 어느 시군에 속하는지 미리 계산합니다. 고성군처럼 이름이 같은 곳은 시도로 구분합니다. 경계 위이거나 소속을 알 수 없는 격자는 기존의 가까운 시군 중심을 이용합니다. 한 격자 안에서 경계가 갈릴 수 있으며 실제 작물은 추정합니다. 제주도는 기존 전용 자료를 따릅니다.

Run in order after a registry or boundary update. Add `--check` to each bake to compare with committed files. / 시군 목록 또는 경계를 갱신한 뒤 순서대로 실행합니다. 두 생성 명령에 각각 `--check`를 붙이면 기존 파일과 비교합니다.

~~~sh
node scripts/bake-farm-regions.mjs
node scripts/bake-farm-districts.mjs
node tests/farm-districts.mjs
~~~
