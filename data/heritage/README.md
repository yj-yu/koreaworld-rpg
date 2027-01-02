# Heritage registers / 국가유산과 보호수 목록

[한국어](#한국어) | [English](#english)

## 한국어

- `khs-sites.csv`: 국가유산청 국가유산 목록 Open API(`www.khs.go.kr/cha/SearchKindOpenapiList.do`)의 서울 밖 항목 가운데 좌표가 있는 것. 2026년 12월 26일에 받았습니다. 종목, 이름, 시도, 시군구, 좌표, 지정번호만 담고 설명글과 사진은 담지 않습니다.
- `khs-sites-seoul.csv`: 같은 Open API의 서울 항목(`ccbaCtcd=11`) 가운데 지정이 해제되지 않았고 좌표가 있는 것. 2027년 1월 2일에 받았습니다. 형식은 같고, `bake.mjs`만 읽습니다. 서울은 박물관 소장품이 많아 대부분 실내 유물로 빠지고, 궁궐, 왕릉, 한양도성처럼 이미 모형이 있는 곳도 빠집니다.
- `protected-trees.csv`: 산림청 2025년 말 보호수 지정현황에 공공데이터포털 전국보호수표준데이터의 좌표를 붙인 것. 두 자료를 합친 공개 페이지(github.com/cirmax82-beep/boho-finder)에서 수종, 나이, 높이, 둘레, 본수, 마을, 좌표만 옮겼습니다.
- `node scripts/heritage-kr/bake.mjs`가 `public/data/heritage-kr/`의 16 km 조각을 만듭니다. 실내 유물과 무형유산, 이미 전용 모형이 있는 곳은 빠집니다.
- 이름, 종목, 좌표, 수종, 나이, 높이, 둘레는 자료의 값입니다. 모양, 크기(나무 제외), 방향과 정확한 자리는 추정입니다. 비어 있거나 잘못 적힌 나무 크기는 `typical` 값으로 채웁니다.

## English

- `khs-sites.csv`: entries outside Seoul with a position from the open API of the Korea Heritage Service, read on 26 December 2026. Class, name, province, county, position and number only, no descriptions or pictures.
- `khs-sites-seoul.csv`: the Seoul entries of the same API (`ccbaCtcd=11`) that are still designated and have a position, read on 2 January 2027. Same columns, read by `bake.mjs` only. Most are museum pieces and are left out as indoor works, as are palaces, royal tombs and the city wall, which have models already.
- `protected-trees.csv`: protected trees at the end of 2025 (Korea Forest Service) with positions of the national standard data set (data.go.kr), copied from a public page that joins the two (github.com/cirmax82-beep/boho-finder): species, age, height, girth, count, village and position only.
- `node scripts/heritage-kr/bake.mjs` writes the 16 km tiles in `public/data/heritage-kr/`. Works kept indoors, living traditions and places with a model of their own are left out.
- Names, classes, positions, species, ages, heights and girths are the values of the registers. Shapes, sizes (except of trees), facing and the exact spot are estimates. Empty or impossible tree sizes take the `typical` values.

## 보호수 좌표 검증 / Protected tree coordinates

하동군, 양구군, 영덕군, 영암군, 홍천군의 보호수 39그루는 기존 좌표가 해당 군을 벗어났거나 경계 조회에 실패했습니다.
[산림청 2025년 말 자료를 정리한 공개 목록](https://github.com/cirmax82-beep/boho-finder/blob/d8a664a2bc963178bbb66443703524f3ffc1c873/index.html)과
[전국보호수표준데이터](https://www.data.go.kr/data/15013194/standard.do)의 지정번호, 지번, 수종, 본수, 수고, 가슴높이둘레를 대조했습니다.
표준데이터 좌표만 그대로 적용했습니다. 마을 이름, 수령과 나무 크기는 산림청 자료 기준입니다.
표준데이터 기준일은 2018년부터 2020년까지로 실제 출입 가능 여부나 현재 상태를 보증하지 않습니다.

The offline ledger in `tree-coordinate-repairs.csv` retains the original and replacement coordinates,
designation and portal reference date. Each match is unique in both sources by province, county and
designation. We checked the parcel and species of each single tree in memory and compared height
and circumference (metres or centimetres). Neither the game nor the ledger stores parcel numbers,
owner information or contact details. A register location does not imply public access.
The directory screens all candidates in the reviewed counties against the [SGIS township boundaries](../../docs/REGIONAL-AREAS.md)
before applying spacing and village limits. This also checks previously hidden candidates.

Run `python -B -X utf8 scripts/heritage-kr/tree_coordinates.py` with Python 3.10 or newer to
recheck both sources online. The portal is mutable. Review any discrepancy before refreshing.
Use `--apply` after a fresh import to reapply the verified entries. The normal build stays offline.

After an import, run the following commands in order and review tile diffs separately for
unrelated changes to hand-model exclusions.

```sh
node scripts/heritage-kr/bake.mjs
node scripts/journey/tree-directory.mjs
node scripts/journey/district-walk-bake.mjs
node scripts/regional-services/build.mjs
node scripts/atlas-poi/markets.mjs
node tests/tree-coordinate-repairs.mjs
node tests/tree-directory.mjs
node tests/district-walk-data.mjs
```
