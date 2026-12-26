# Old trees and village guardians

`old-trees.tsv` holds 118 natural monuments that are single old trees outside Seoul, Jeju and Ulleung, `dangsan.tsv` twelve stone guardians and shrine
pillars of the national folk heritage. Name, place, height, girth, age, stems, fork and rites were read on 2026-12-26 from the open data of the Korea
Heritage Service (`SearchKindOpenapiList.do` and `SearchKindOpenapiDt.do`, kinds 16 and 18, facts only). Every place was
checked against the building outlines and roads of the game map (`scripts/bake-village-heritage.mjs`): trees stand between the houses and beside the lanes
of the map. The ginkgo of Im Nansu in Sejong is left out because its published place is rounded, the hackberries of Bukbu-ri and Haje because the open data has none.

- `height`, `girth` in metres, girth at breast height. Empty: the description has no number, the game estimates one and the notice board leaves it out.
- `age` in years as estimated when the tree was protected.
- `crown` east to west and north to south in metres: Encyclopedia of Korean Culture (314, 321), Maeil Shinmun 2009-06-12 (294), Korea Tourism Organization
  (167), Kyongbuk Maeil 2024-04-17 (313), the heritage service (424). Empty: estimated from the species and the form.
- `form` is our word for the crown the description or its species suggests: round, tall, umbrella (many stems from the foot), parasol (one bole, flat top),
  droop, flat, fan, twin, lean, broken, spire.
- `rite` is a lunar date, month and day. Where the text only says new year it is 1.1.

한국어: 국가유산청 오픈API에서 읽은 노거수 천연기념물 118그루와 석장승, 당산 12곳입니다. 비어 있는 칸은 설명에 수치가 없는 것이며, 게임에서는 추정값을 쓰고 안내판에는 적지 않습니다.
