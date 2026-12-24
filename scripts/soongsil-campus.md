# Soongsil University campus / 숭실대학교 캠퍼스

Run in this order from the repository root.

```sh
node scripts/fit-soongsil-campus.mjs --write   # street lots, wall colours, old doorways
node scripts/gen-soongsil-campus.mjs           # facades: public/models/heroes/campus-soongsil.glb
node scripts/compress-heroes.mjs public/models/heroes/campus-soongsil.glb
node scripts/watermark-assets.mjs --register public/models/heroes/campus-soongsil.glb
node scripts/bake-real-shops.mjs && node scripts/gen-worker-tables.mjs
node scripts/build-playgrounds.mjs --dir public/chunks && node scripts/build-twin-validation.mjs
node tests/soongsil-campus.mjs
```

| File | Holds |
| --- | --- |
| `soongsil-campus.json` | lots taken off the old map, and the outlines and roof levels that replace them |
| `lib/soongsil-buildings.mjs` | facade style of each building, entrances, bridges |
| `lib/soongsil-glyphs.json` | outlines of the letters used on the name signs (Noto Sans KR Bold, SIL Open Font License 1.1) |

## What was wrong / 고친 점

- The old Kyungsang Hall was still standing. It was knocked down in 2018. 2018년에 헐린 옛 경상관이 남아 있었습니다.
- The Student Union, Shinyang Hall, Changui Hall and most of the residence hall were missing. 학생회관, 신양관, 창의관과 레지던스홀 대부분이 없었습니다.
- Hyungnam Engineering Building was one 75 m block. It has a 15-storey west wing and a 9-storey east wing. 형남공학관이 한 덩어리였습니다.

## Sources / 출처

Outlines: OpenStreetMap contributors, ODbL, through Overture Maps 2026-12-16.0 and OpenFreeMap. The wings of Hyungnam, the pyramid, the library's rooftop floor and the canopy with a round opening are building parts on that map.

| Building | Used here | Source |
| --- | --- | --- |
| 형남공학관 | 15 and 9 storeys, one basement | [Namuwiki, campus](https://namu.wiki/w/숭실대학교/캠퍼스) |
| 형남공학관 west front | six round piers and the university name, seen from the gate | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:SoongsilMainEnt070708.jpg) |
| 학생회관 | terraces over the field, plaza about 12 m above it | [VMSPACE](https://vmspace.com/report/report_view.html?base_seq=NTQ5), [Seoul Mediahub](https://mediahub.seoul.go.kr/archives/181321) |
| 숭덕경상관 | 6 storeys, 2019 | [Namuwiki, campus](https://namu.wiki/w/숭실대학교/캠퍼스) |
| 신양관 | glass pyramid on the third floor | [Namuwiki, campus](https://namu.wiki/w/숭실대학교/캠퍼스) |
| 진리관 | glass front, links to 벤처중소기업센터 and 조만식기념관 | [Namuwiki, campus](https://namu.wiki/w/숭실대학교/캠퍼스) |
| 문화관 5F, 벤처중소기업센터 7F, 레지던스홀 12F, 미래관 5F, 정보과학관 6F, 전산관 5F, 한국기독교박물관 3F, 중앙도서관 6F | storeys | [Namuwiki, campus](https://namu.wiki/w/숭실대학교/캠퍼스) |

## Estimates / 추정

Bay widths, wall materials, colours, door positions and the form of the bridges and balconies are estimates. So are the roof levels of 한경직기념관, 신양관, 학생회관, 창의관, the east wing of 형남공학관 and the lower parts of 레지던스홀. The landmark entry carries `approxDims` and `approxFacade`, the lots carry `hEst`, and the wall colours list their `estimated` fields. No photograph, tile or logo is stored.
외벽 재료와 색, 창 간격, 출입구 위치, 다리와 발코니 모양, 일부 옥상 높이는 추정입니다.
