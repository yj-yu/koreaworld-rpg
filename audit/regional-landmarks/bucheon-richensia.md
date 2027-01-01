# 부천 중동 리첸시아 / Bucheon Richensia

[낮과 밤 여덟 시점 / Eight paired views](bucheon-richensia.jpg)

![위는 초안, 아래는 손본 뒤 / Initial study above, revision below](bucheon-richensia-review.jpg)

## 사진과 대조 / Photo review

[해안건축과 박영채 작가가 제공한 사진](https://www.skyscrapercenter.com/building/bucheon-kumho-richensia-tower-1/1018)에서 강한 빛은 양쪽의 휘어진 선과 꼭대기 유리창에 모인다. 1차 렌더에서는 멀리서 이 선이 끊겼고, 시선이 낮아지면 다리 밑이 비었다. 밝은 선의 폭을 늘리고 바깥에 옅은 반사광을 뒀다. 현관과 다리 아랫면을 닫고 검은 기둥과 천장에 흰 점조명을 넣었다. 테라스 정원 둘레에는 곡면 유리와 난간을 설치했다.

The Haeahn Architecture and Park Youngchae views published by the Council on Vertical Urbanism show a five-pointed plan, staggered cylindrical garden bays, a glazed roofline, a bridge and a dark entrance canopy. The first web render lost the curved lighting strips at a distance. A bright core and a wider dim edge now read together. The final pass closes the underside of the bridge and entrance, adds the roof terrace parapets and leaves a walkable route through the building. We checked both models from opposite sides in Blender and repeated the day and night comparison with the game loader. The review plane is flat. In play the client samples terrain at the site.

## 근거와 추정 / Dimensions and limits

- [Tower 1](https://www.skyscrapercenter.com/building/bucheon-kumho-richensia-tower-1/1018) and [Tower 2](https://www.skyscrapercenter.com/building/bucheon-kumho-richensia-tower-2/1019) each have 66 above-ground floors, an architectural height of 240.7 m and an occupied height of 224.8 m. The helipad height of 239.7 m is listed for Tower 1. The model applies that datum to both roof decks. The second landing surface and markings are estimates.
- [A동](https://www.openstreetmap.org/way/489796171)과 [B동](https://www.openstreetmap.org/way/489796170)의 외곽선은 OpenStreetMap contributors (ODbL) 자료다. 원래 지도에서 하나로 연결된 저층부와 별도 B동을 교체한다. 두 동의 중심을 잇는 축을 기준으로 앞마당 방향을 정하고 북동쪽 도로에서 건물 배제 영역을 안으로 꺾었다. 테라스 폭, 가게와 기둥 위치, 층 사이 간격과 조명 세기는 사진에 맞춘 추정치다.
- Facade spacing, bridge depth, shopfronts, terrace radii and brightness are estimates. The whole shaft, roof decks, bridge, piers, side buildings and terrace slabs have collision. Glazing details, garden cylinders, rails, lights and shrubs are visual only. No photographs, lettering or tenant marks are embedded.

## 검사 / Checks

`node scripts/gen-bucheon-richensia.mjs` and `node tests/bucheon-richensia.mjs`. One draw, 15,580 triangles and 845,044 bytes. The test checks the two replaced footprints, roads, the passage at walking height, the overhead slabs, ray hits on both roofs and projecting garden bays, night lighting, an interrupted arrival and two return visits.
