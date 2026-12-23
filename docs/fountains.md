# 움직이는 분수 / Moving fountains

`public/app-ext/fountains.js`가 분수의 물을 움직인다. 물줄기 하나는 삼각형 몇 개짜리 띠이고 높이, 흔들림, 물방울은 셰이더가 만든다. 장소마다 한 번만 그린다. 새 그림이나 모형 파일은 받지 않는다.

`public/app-ext/fountains.js` moves the water. A stream is a strip of a few triangles, and the shader gives it height, sway and drops. Each place costs one draw. No new picture or model is downloaded.

| 곳 / Place | 물의 출처 / Where the jets come from |
|---|---|
| 광화문광장, 청계광장 / Gwanghwamun, Cheonggye Plaza | 모형의 굳은 물줄기를 읽어 바꾼다 / Read from the frozen jets of the model, see [cheonggye-falls.md](cheonggye-falls.md) |
| 예술의전당 / Seoul Arts Center | 세 수반의 노즐 배치 / Nozzle rings of the three basins |
| 서울광장 / Seoul Plaza | 121개 노즐, 0.7 ~ 2.5 m ([서울시](https://plaza.seoul.go.kr/archives/367)) / 121 nozzles, 0.7 to 2.5 m |
| 덕수궁 석조전 / Seokjojeon | 위 수반의 물보라와 청동상 네 곳 / Spray of the upper bowl and four bronze figures |
| 도청 / Provincial offices | 같은 모형의 물기둥 셋 / Three plumes of the shared model |
| 공원 분수 / Park fountains | `plaza-fountain-round`, `plaza-fountain-rect` 141곳 / 141 placed props |
| 광주 5.18 민주광장 / Gwangju 5.18 square | `public/props/civic-squares.js` |
| 대학 분수 / Campus fountains | OSM 분수 구역 / OSM fountain areas |

서울광장 분수는 [2026년 안내](https://plaza.seoul.go.kr/archives/18079)대로 4월 28일부터 9월 30일까지, 10시부터 17시 40분까지 매시 40분 동안만 나온다. 겨울에는 그 자리에 스케이트장이 선다. 나머지 분수는 겨울에도 흐른다.

The Seoul Plaza fountain follows the [2026 notice](https://plaza.seoul.go.kr/archives/18079): 28 April to 30 September, the first 40 minutes of each hour from 10:00 to 17:40. A skating rink takes its place in winter. The others also run in winter.

추정: 서울광장 분수의 위치(광장 남쪽), 공원과 대학 분수의 노즐 수와 높이, 물줄기의 순서, 조명색, 겨울 운영.

Estimates: the spot of the Seoul Plaza fountain on the south side, nozzle counts and heights in parks and on campuses, the order of the show, lamp colours, running in winter.

```sh
node tests/fountains.mjs
node tests/webgpu-parity.mjs fountains
```
