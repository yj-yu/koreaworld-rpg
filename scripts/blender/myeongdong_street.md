# 명동8길 노점 거리 / Street food on Myeongdong 8-gil

명동역에서 명동예술극장 쪽으로 걸으면 보도 양쪽으로 매대가 이어진다. 저녁에 주황빛으로 빛나는 조리대 중 가격표가 붙은 곳 앞에 서면 음식을 살 수 있다. 어묵 꼬치를 주문하고 받아 간 뒤 같은 매대를 다시 찾으면 주인이 지난 주문을 기억한다. 주문을 취소하거나 잔액이 부족하면 기록에 남지 않는다.

Walk from Myeongdong Station toward the theater. At dinner time, step up to the customer side of a counter with a price board. Pick up a skewer and come back to the same counter. The vendor remembers what you bought. A cancelled or unaffordable order leaves no record.

## 사진과 지도 / References and interpretation

- [야시장 조리대 / Night market](https://commons.wikimedia.org/wiki/File:Myeongdong_night_market_seoul_2.jpg), [명동 야경 / Shopfront lighting](https://commons.wikimedia.org/wiki/File:Myeong-dong_Night_view_201604.jpg), [거리 전광판 / Street displays](https://commons.wikimedia.org/wiki/File:Myeongdong_street.jpg). 차양 높이와 스테인리스 반사, 꼬치와 국물통, 따뜻한 조명과 차가운 상층부의 대비를 참고했다. 모든 무늬와 전광판 그림은 직접 그렸다. These views informed the canopy, reflections on stainless steel, skewers and trays, and warm light against cooler upper floors. The illustrations and screen graphics are original.
- [Overture Maps / OpenStreetMap contributors, ODbL](../../data/gwanghwamun/overture-myeongdong.json). 명동길과 명동8길, 건물 외곽선과 출입구를 기준으로 게임 보행로에 맞췄다. 매대 96대와 영업 지점 19곳, 전광판 7개, 가로등 75개와 나무 39그루는 게임 배치다. 위치, 간격, 치수와 조도는 추정했다. 매대의 앞뒤를 구별하고 골목과 극장 앞을 비웠다. The two mapped streets and adjacent buildings constrain the layout. The 96 carts, 19 trading positions, seven display posts, 75 lights and 39 trees are counts in the game. Positions, spacing, dimensions and light levels are estimates. Cart orientation keeps the service side separate and leaves room at alleys and the theater.
- [서울신문, 2016-06-20](https://www.seoul.co.kr/news/society/2016/06/20/20160620800093), [파이낸셜뉴스, 2023-07-10](https://www.fnnews.com/news/202307101002533036). 평일과 주말의 개점 시차와 하절기 마감을 참고했다. 11월부터 2월까지를 겨울로 보고 22시에 닫는 설정과 음식 가격은 게임 가정이다. 화면의 메뉴 가격과 매대 앞판은 같은 목록을 읽는다. These reports informed weekday and weekend start times and summer closing. The November to February season, 22:00 winter closing and prices are game assumptions. The cart and ordering menu use the same price list.

## 재생성 / Rebuild

보행로를 먼저 맞추고 나서 매대 위치, 충돌 범위, 영업 지점을 같은 파일에서 만든다. `myeongdong-layout.json`의 `openCounters`는 `stalls`의 인덱스다. 각 배열은 게임 좌표 x, z, 회전각(라디안) 순서다. 매대의 +Z가 손님 방향이다. 얼굴을 비추는 실시간 광원은 추가하지 않았다. 1024×1024 한 장에서 표면과 발광 영역을 따로 읽고 노면에 비치는 빛은 두 번째 메시로 그린다.

Fit the foot lanes first. Geometry, collision and trading positions share `myeongdong-layout.json`. Its `openCounters` index the `stalls` arrays of world x, z and yaw in radians. Local +Z faces customers. Two UV sets share one 1024×1024 texture for the surface and emission. A second mesh paints the light on the paving. The lights do not illuminate people dynamically.

Blender 4.3, Pillow, Noto Sans CJK Bold (`MYEONG_FONT`), Node 22, gltfpack. 전체 거리 생성기에는 Shapely가 필요하다. The wider street generator also requires Shapely.

```sh
node scripts/fit-myeongdong-walks.mjs --write
node scripts/fit-myeongdong-stalls.mjs --write
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/myeongdong_street.py
node scripts/watermark-assets.mjs --file public/models/heroes/myeongdong-street.glb
node scripts/fit-myeongdong-walks.mjs
node scripts/fit-myeongdong-stalls.mjs
node tests/myeongdong-street.mjs
node tests/r19-markets.mjs
```

`scripts/gwanghwamun/gen_streets.py myeongdong` 또한 같은 내보내기 함수를 사용한다. 영업 시간과 모션은 `tests/shop-hours.mjs`, `tests/crowd-idle.mjs`, `tests/citizen-avatar.mjs`에서 별도로 확인한다. The district generator uses the same exporter. Separate checks cover opening hours, vendor and guest activity, and the grip on the skewer.
