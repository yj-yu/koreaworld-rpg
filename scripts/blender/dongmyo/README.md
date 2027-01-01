# 동묘 벼룩시장과 서울풍물시장의 물건 / Goods of the two flea markets

`public/markets/dongmyo/`의 그림 두 장과 모양 묶음을 만드는 스크립트입니다. 자체 제작 모형과 그림이며 CC-BY-SA-4.0입니다. 사진은 쓰지 않았습니다.
These scripts make the two sheets and the shapes in `public/markets/dongmyo/`. Models and pictures are KO-OP's own, CC-BY-SA-4.0. No photograph went into them.

1. `heaps.py`: cloth falls piece by piece on a heap (own solver). 옷이 한 장씩 떨어져 쌓이는 옷더미.
2. `pieces.py`, `bake.py`: about 50 old things (Blender `bpy` 5.3), light and colour baked with Cycles. 헌 물건 50여 개를 만들고 구움.
3. `pictures.py`, `swatches.py`: cloth, book spines, handwritten price cards, stone. 천, 책등, 손글씨 가격판, 돌담.
4. `pack.py DRY OUT`: all of it on `goods.webp`, shapes in `goods.bin`. `DRY`: the sheets of the shared dry goods (clothes on hangers, hats, bags, shoes) made for Namdaemun Market. 남대문시장용으로 만든 옷걸이, 모자, 가방, 신발 그림을 함께 넣음.
5. `thin.mjs`: takes out triangles that nobody would miss. Run once after `pack.py`. 눈에 띄지 않는 삼각형을 뺌.
6. `hall.py OUT`: `hall.webp`, walls, floor and boards of the Folk Flea Market. 풍물시장 안의 벽, 바닥, 간판.
7. `signs.py OUT`: `signs.webp`, the boards and fronts of the real shops of 종로58길 and 난계로28길, copied by eye from road view (2026-07) and drawn anew. No photograph, emblem or telephone number. 실제 가게 간판과 앞면.

Work files go to `KIT`, fonts are read from `FONTS` (npm packages `@fontsource/*`, unpacked). Letters: Nanum Pen Script, Nanum Brush Script, Black Han Sans, East Sea Dokdo, Gaegu, Do Hyeon, Song Myung, Yeon Sung, Noto Sans KR, all SIL Open Font License 1.1.
