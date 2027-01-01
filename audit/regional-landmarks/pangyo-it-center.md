# 판교IT센터 (마음에이아이 본사) / Pangyo IT Center (maum.ai head office)

![전과 후, 밤 / Before, after and night](pangyo-it-center.jpg)

## 고친 것 / What changed

창업로40번길 바깥쪽 빈 경사지에 판교IT센터를 세웠다. 도로를 따라 오목하게 휜 유리 외벽, 흰 띠, 지상 2개 층 높이로 열린 북쪽 테라스, 남쪽 옥상의 열린 테두리, 북쪽 옥상정원과 태양광 패널을 만들었다. 지도에 산업단지로 칠해져 주차장이 깔리던 뒷산은 위성 영상 분류대로 나무와 풀로 돌렸다. 건물 터에 생기던 주차 칸과 차도 없앴다.

The lot outside the bend of Changeop-ro 40beon-gil was an empty paved slope. It now holds the building: a glass front that follows the road, white bands, a two-storey open terrace to the north, an open ring over the south roof, a roof garden and solar panels. The map marks the district as industrial land, so the game had paved the hill behind it and filled it with parked cars. Sentinel-2 images show woods there. Those 10 m points are now trees and lawn, and the yard layer keeps stalls out of the building.

## 근거와 추정 / Evidence and estimates

- 주소와 입주 / Address and tenant: 창업로40번길 30, 판교IT센터 4층 ([위키백과](https://ko.wikipedia.org/wiki/마음에이아이), [잡코리아](https://www.jobkorea.co.kr/recruit/co_read/c/mindslab1)).
- 규모 / Size: 지하 4층, 지상 6층, 연면적 38,323 m² ([서울경제TV](https://www.sentv.co.kr/news/view/593336), [팍스경제TV](https://www.paxetv.com/news/articleView.html?idxno=117417)). The two articles also carry the renderings (2021) that show the front from the air and from the road. They were viewed for the shape only. No image, logo or texture was copied. The finished building was not compared with a photograph.
- 위치 / Position: OSM과 Overture에는 이 건물 외곽선이 아직 없다. 지도 도로의 곡선(중심 10213, 17166, 반지름 약 58 m)과 2026년 Sentinel-2 영상의 밝은 지붕, 식생 경계로 자리를 맞췄다. OpenStreetMap contributors (ODbL). Contains modified Copernicus Sentinel data 2026. Expect an error of about 10 m.
- 추정 / Estimated: 외곽선, 층고(39.4 m), 창 간격, 뒷면, 옥상 설비, 야간 점등, 출입구. 앞 도로에서 보이는 아래 두 층은 지하 1, 2층으로 보았다. The outline, storey heights, bays, rear, plant, lights and entrance are estimates. The two storeys at street level are taken to be B1 and B2.
- 회사 로고나 입주사 간판은 넣지 않았다. 건물 이름만 직접 그린 글자로 달았다. No company logo or tenant sign. Only the building name, drawn stroke by stroke.
- 실내는 없다. Exterior only.

## 비용 / Cost

7,762 triangles near, 2,884 beyond 230 m or on low quality, 2 draw calls, 0.27 MB.

## 재생성 / Rebuild

`node scripts/gen-pangyo-it-center.mjs`, `python3 scripts/patch-pangyo-woods.py`, `node tests/pangyo-it-center.mjs`
