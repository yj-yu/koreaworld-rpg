# Seongbukcheon | 성북천

The restored reach from Hansung University station to the Cheonggyecheon, 3.6 km. It is the second channel of `src/cheonggyecheon.js` and shares the walls, water, reeds and railings of the Cheonggyecheon.

한성대입구역에서 청계천까지 복원된 3.6km 구간입니다. 청계천과 같은 코드로 벽과 물, 갈대, 난간을 그립니다.

## What it follows | 근거

- Line, paths, footbridges: OpenStreetMap through Overture Maps (ODbL). The mapped length is 3.65 km, the published one 3.66 to 3.7 km.
- Street heights where main streets cross, from Sinseol-dong to Bomun: NGII HD road map (정밀도로지도, KOGL Type 1).
- Width 19 to 27 m: [Seoul Shinmun, 2009](https://go.seoul.co.kr/news/newsView.php?id=20090415027028). Names and order of the bridges: [Korean Wikipedia](https://ko.wikipedia.org/wiki/성북천).
- Path 3 m wide and painted: [Dongdaemun-gu, 2016](https://v.daum.net/v/iHpuKeH7CB). Green-grey path, narrow water in reeds, white railings, seats at Seongbuk-gu Office: photographs in [2020](https://mediahub.seoul.go.kr/archives/1502842), [2025](https://mediahub.seoul.go.kr/archives/2015670) and [November 2026](https://mediahub.seoul.go.kr/archives/2020158). They were only looked at.

## Estimates and limits | 추정과 한계

- Width at each point, bank shape, depth, stairs, stepping stones and the size of the seats are estimates.
- Above about 1 km from the upper end the terrain of the game stands 5 to 8 m over the survey, and the stream with it. 상류 약 1km는 게임 지형이 실측보다 5~8m 높고 물길도 함께 높습니다.
- The bed of the Cheonggyecheon goes down by up to 3.7 m round the mouth so that Seongbukcheon can run in under Cheonho-daero. Its walls are 7 to 11 m high there, because the streets above still stand too high. 합류부 부근 청계천 벽은 거리 지형이 높아 실제보다 높게 보입니다.
- Trees along the street (`stream-trees.js`): species from the Seoul street tree survey 2026 by 50 m cell, cherry in the upper 1.7 km and ginkgo below. Side and spacing (9 m) are estimates. They are drawn with the light tree of the hillsides, so that the stream and its trees stay under 20,000 triangles; from close by they are plainer than the trees of main streets and cast no shadow. 가로수 수종은 서울시 가로수 자료를 따르고 자리와 간격은 추정입니다.
- The round plaza, its paved slope and the roofed rest place at Seongbuk-gu Office follow the [2025 photographs](https://mediahub.seoul.go.kr/archives/2015670); every size is an estimate. The inlaid pictures on the slope and the flower boxes are left out.
- Cafe street near Bomun station (`cafe-fronts.js` STREAM, `stream-cafes.js`): which brick houses hold a cafe and where tables stand is an estimate from photographs of [2025](https://kr.trip.com/moments/detail/seongbuk-gu-2016472-128987882/) and [2026](https://www.esquirekorea.co.kr/article/1897000). 어느 집이 카페인지와 탁자 자리는 추정입니다.
- Bomun Central I-Park (보문 센트럴 아이파크): outlines from OpenStreetMap, 27 floors and homes from the third floor up as published. The mapped estate ground is the whole block, so every old house on it is gone. The strip between it and exits 5 and 6 of Bomun station is a park used as a passage, from a resident's account; its trees and benches are placed by estimate (`bomun-park.js`). The 84 m height and the split into towers and two-storey shops are estimates.
- The broad water of the lower reach follows a [photograph](https://www.opinionnews.co.kr/news/articleView.html?idxno=142996). Below 2.48 km the west bank has the red path that bicycles and walkers share, the east bank the green one for walkers.
- The last bridge (`stream-mouth.js`) follows photographs a walker took in December 2026, not kept here: two orange steel arches, square stones set left and right by turns in a trench of cobbles, concrete on both sides, round stones down to the Cheonggyecheon, boulders along the paths. The three piers of the old elevated road just below it follow the same photographs. Sizes are estimates read from the pictures. 마지막 다리와 징검다리, 옛 고가 교각은 2026년 12월에 걸으며 찍은 사진을 따랐고 치수는 추정입니다.
- Not built: the music fountain, the media facade and the tile murals.

## Rebuilding | 다시 만들기

```sh
node scripts/grade-seongbukcheon.mjs --write
node scripts/build-cheonggyecheon.mjs
node scripts/build-seongbukcheon.mjs
node scripts/lower-cheonggye-footbridges.mjs
node scripts/trim-cheonggyecheon-paths.mjs
node scripts/build-seongbukcheon.mjs
node scripts/build-cheonggyecheon.mjs
node tests/seongbukcheon.mjs
```
