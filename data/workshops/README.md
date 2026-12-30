# Traditional making places

List behind `public/workshops-kr/`. `node scripts/bake-workshops-kr.mjs` checks every row against the map of the game, finds free ground for its pieces and writes
`public/data/country/crafts.json`. All rows were read in December 2026.

`places.csv` has 24 museums, craft villages and training centres that are open to the public. Private kilns, breweries and homes are left out.

| Column | Meaning |
|---|---|
| `lat`, `lon` | `map` in `source`: the position the game's own place list has (OpenStreetMap and Overture Maps, ODbL and CDLA-Permissive-2.0, public museum data). `K` and a number: Korea Tourism Organization, tourism information service (KOGL Type 1), content of that number, read on ktriptips.com. Every position has a building of the game within 80 m |
| `crafts` | what is shown there, see `SETS` in `scripts/lib/workshops-kr/layout.mjs` |
| `hours`, `winter` | opening hours, and those from November to February; empty where no source was read (then 9 to 18, estimated) |
| `closed` | `mon`, `sun`, `holiday` (public holidays), `feast` (Seollal and Chuseok), `newyear`, `none`; empty: unknown (then Mondays, estimated) |
| `ware` | what the kiln fires, `gochujang` where pepper paste is made |

Wood kilns stand only where a source names one: the Gyeonggi Ceramic Museum, the Goryeo Celadon Museum, the Yanggu Porcelain Museum, the Gimhae Buncheong Museum and Oegosan
onggi village. Left out, because no working kiln of their own was found in a source: the museums of Mungyeong, Buan, Goheung, Bunwon and Ungcheon and the Sagimakgol
market of Icheon. The old onggi kilns of Yeoju and Gimje are monuments and belong to `public/heritage-kr`. Left out for want of a confirmed position: the brass museum of
Anseong, the lacquer halls of Tongyeong, Wonju and Namwon, and the paper halls of Uiryeong and Andong. The pepper paste village of Damyang was not found.

The main hall of the Korea Bamboo Museum is being rebuilt from August 2026 into 2027; its garden and training centre stay open, and the work is shown outdoors.

Sources of the steps, seasons and numbers are named at the head of `public/workshops-kr/calendar.js`, `fire/firing.js` and of every module that draws a thing.
At rows whose `source` is only `map` (Jeonju Hanji Museum, the natural dyeing museum of Daegu, Chimok, the paste museum of Sejong) the craft follows from the name of the hall;
that it is worked there in the open every day is an estimate.

Estimated: every single spot of a piece, all sizes without a source, how often a kiln is fired, which day a step falls on, how many people work, all poses and sounds.
