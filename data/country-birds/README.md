# Migratory birds outside Seoul / 서울 밖 철새 도래지

`sites.json` lists 8 wintering and stopover sites with the number of birds that somebody counted there, the month and the source. `node scripts/bake-country-birds.mjs` finds a place on the water, the flat or the fields for every flock and writes `public/data/country/birds.json`, which `public/countryside/birds` reads.

**Far fewer birds are drawn than were counted**: 1.7 times the square root of the count, so 400,000 Baikal teal are 1,075 birds and 208 red-crowned cranes 25. Weak devices draw half of that.

| Bird | Site and count | Source |
|---|---|---|
| Baikal teal 가창오리 | Yeongam lake 400,000 (December 2015) | winter waterbird census |
| Bean and white-fronted goose 큰기러기, 쇠기러기 | Han estuary 17,596, Bunam lake 14,379, Yeongam lake 3,209 (January 2016) | winter waterbird census |
| Red-crowned and white-naped crane 두루미, 재두루미 | Yeoncheon 208 and 139 (January 2016) | winter waterbird census |
| Whooper swan 큰고니 | Gangjin Bay about 2,500 (no date) | travel report |
| Black-faced spoonbill 저어새 | Namdong reservoir 1,074 (2025) | city of Incheon |
| Shorebirds 도요물떼새 | Yubu-do 158,000 (mean of a year 2015-2023), Aphae-do and Jido 10,000 | NIBR, Sinan county |

What to know about the numbers:

- The census (겨울철 조류 동시센서스) numbers are those of the 2015-2016 report of the National Institute of Biological Resources, the newest one found with a table for every site. They were read from the text of the PDF, where the tables are torn apart, so a line may belong to the neighbouring stretch, most of all on the Han river (한강하구 and 한강하류). A month is the better of December and January.
- Birds move between lakes: Yeongam had 400,000 teal in December 2015 and three in January 2016.
- Geumgang, Dongnim, Suncheon Bay, Ganwol, Geumho, Sapgyo, Junam, Nakdong and Cheorwon are not here: `public/nature/winter-birds-plan.js` has them.
- The 158,000 and 10,000 waders are all species together. They are shown as dunlin (민물도요) and great knot (붉은어깨도요), 7 to 3: estimated.

ESTIMATED: where exactly a flock keeps, the size of the flocks and the dates of the seasons that `public/countryside/birds/calendar.js` does not name a source for.

화면의 새는 실제 수보다 훨씬 적습니다(실제 수의 제곱근의 1.7배). 무리의 정확한 자리와 무리 크기는 추정이고, 센서스 수치는 2015-2016년 보고서의 값입니다.
