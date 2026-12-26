# Farm animals outside Seoul / 서울 밖 목장과 가축

`ranches.json` lists ranches with the kinds and real numbers of their animals, the source of each line and the bus stop or place they are found by. `node scripts/bake-country-ranches.mjs` looks for the open ground nearest to the stop and writes `public/data/country/ranches.json`, which `public/countryside/animals` reads.

**Fewer animals are drawn than live there**: all of a dozen, then 9 + 2.2 times the square root of the number, so 270 sheep are 45 and 130 Jeju horses 34. Weak devices draw half of that.

| Ranch | Animals | Source |
|---|---|---|
| 해피초원목장, Chuncheon | 37 Hanwoo, 50 sheep, 20 goats | Gangwon State, list of grazing farms, 14 May 2026 |
| 대관령양떼목장, Pyeongchang | 270 sheep on 20.7 ha | the same |
| 한우연구소, Pyeongchang | some 200 Hanwoo cows on 180 ha, out from the end of May to the end of October | Kukinews, 29 May 2025 |
| 제주마방목지, Jeju | some 130 Jeju horses, April to the middle of November | travel guide 여기유, place 11764 |
| 제주목장 (stud farm), Gyorae-ri | racehorses; their number, and that the stop 제주목장 is the one of the stud farm, are ESTIMATED | Sports Kyunghyang, 10 April 2026 |
| 서산한우목장 | some 3,000 Hanwoo | travel guide 여기유, place 14184 |
| the others | ESTIMATED (`est: 1`) | only the name of the bus stop says that there is a farm |

What to know:

- Places are those of the bus stops in `public/bus` (open data of the regions). Which meadow by the stop belongs to the farm is ESTIMATED, and so is the pen where a herd spends the night and the winter.
- The flock of 대관령양떼목장 keeps 350 m away from the landmark of the same name, which has some sheep of its own.
- Other farms of the Gangwon list (Taebaek, Mitan, Banglim, Jeongseon) have no stop of their name and are left out: their coordinates were not found.
- Cattle at sheds, goats near villages, hens, dogs and cats have no list. Their rules and sources are in the head comments of `sheds.js`, `goats.js` and `yards.js`.

화면의 가축은 실제 수보다 적습니다. 목장 자리는 같은 이름의 버스 정류장으로 찾았고, 어느 풀밭이 그 목장인지와 겨울 우리는 추정입니다. `est: 1`인 목장은 이름만 확인되었고 가축의 종류와 수는 추정입니다.
