# 산사의 하루 / The day of the mountain temples

`temples.json` is the list by hand, `scripts/bake-temples.mjs` puts it on the map of the game and writes `public/data/country/temples.json`.
`public/temples/` plays it. The buildings belong to the landmark models, `public/heritage-kr` and the map; nothing here draws a hall.

| Field | Meaning |
|---|---|
| `day` | hours that the temple or a report from it gives. What is missing follows `usual` |
| `order` | order of drum, wooden fish, cloud plate and bell at dawn and in the evening, where a source names this temple |
| `at` | keys of `sources` |
| `hero` | landmark model that every position is measured from: metres east and south |
| `hall`, `front`, `yard`, `quarters`, `gate` | way into the main hall, compass heading of its front, middle of the yard, where monks live, where visitors come in |
| `pavilion`, `bell` | the pavilion of the four instruments, and that of the bell where it has its own |
| `kimchi` | heads of cabbage, people and days as reported |

## Checked and estimated

- Published: the hours in `day`, the orders in `order`, 28 strokes at dawn and 33 in the evening, three rounds of the drum, the kimchi of Songgwangsa
  (1,500 heads, about 70 monks, December 2023) and Woljeongsa (3,000 heads, over 100 people, November 2019), no wind bells at Songgwangsa. Such things change
  from year to year.
- Sources disagree on two points. The National Gugak Center has 33 strokes at dawn and 28 in the evening, an old book 36 in the evening; the count of the
  Dongguk University portal and the Bulgyo Shinmun is taken. A visitor counted 28 in the evening at Woljeongsa.
- ESTIMATED: `usual` where a temple publishes nothing, and all positions. They were read from the outlines of the map (Overture Maps, OpenStreetMap, ODbL), which
  carry no names. `pavilion` is given only where a written description fits one outline, except at Magoksa (`est`), where the open cross plan speaks for it.
  At the other temples nobody is shown at the instruments and the sound comes from the edge of the yard.
- Naejangsa, Naksansa and Baegyangsa are left out: the map lacks the halls of the first, and the yards of the others could not be told from the outlines.
