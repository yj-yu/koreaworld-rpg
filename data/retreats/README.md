# Recreational forests, camp sites, hot springs and stands of trees

Lists behind `public/retreats/`. `node scripts/bake-retreats.mjs` checks every row against the map of the game, finds free ground for its pieces and writes
`public/data/country/retreats.json`. All rows were read in October to December 2026.

| File | Rows | Source |
|---|---|---|
| `forests.csv` | 154 recreational forests (45 national, 109 of provinces, cities and counties) | `S`: National standard data of recreational forests, data.go.kr 15013111 (no restriction on use), position, capacity, facilities, admission and date of the row. `K` and a number: Korea Tourism Organization, tourism information service (KOGL Type 1), content of that number. Year of opening: National Recreation Forest Office, huyang.forest.go.kr, general state |
| `camps.csv` | 31 camp sites of counties, cities, the national parks and their agencies | Korea Tourism Organization, tourism information service (KOGL Type 1); five rows from the standard data above |
| `springs.csv` | 10 hot spring towns | Ministry of the Interior and Safety, State of the hot springs of Korea 2025 (hotspring.or.kr) and 2026 edition: temperature, depth, chemistry, pH, year of designation. Foot baths: Yuseong-gu (yuseong.go.kr), Busan and Sokcho through the Korea Tourism Organization, Chungju City through inews24.com of 22 December 2026 |
| `groves.csv` | 5 stands | Positions: Korea Tourism Organization and `public/project/peninsula.json`. Wondae-ri: 690,000 birches planted 1974 to 1995 on 138 ha, now 20 to 30 m high (sidae.com 2020-01-07). Woljeongsa: about 1,700 firs along 1 km |

Columns of `forests.csv`: facilities `c` cabins, `l` lodge, `d` camping decks, `a` car camping, `v` caravans, `w` paddling pool; `fee` in won for an adult, empty where the
source gives no price. `trees` is only filled where a source names the species: pine at Daegwallyeong, Geommasan, Chilbosan, Cheongoksan and Tonggosan, sea pine at Huirisan,
Korean pine at Cheongtaesan, Saneum and Deogyusan (seoul.co.kr 2007-06-16), cypress at Namhae, Hadong, Oseosan and Bangjangsan, birch at Bokjusan (korea.kr 148935335),
cedar at Jeolmul (sidae.com 2017-06-14), dawn redwood at Jangtaesan (6,300 trees, wikitree.co.kr 1140824).

What is not known stays empty. The opening hours of the foot baths of Onyang, Deokgu and Bugok were not found, so these towns have no foot bath of ours. Suanbo: only the
winter hours are documented, and they are used all year. Haeundae, Icheon, Jirisan, Dogo and Hwasun were left out because no position could be confirmed.

Refused by the map at the last bake: rows without any road of the game within 400 m. The script prints them. Every single spot of a gate, cabin, deck or pitch is an
estimate: the nearest free ground, not a survey.
