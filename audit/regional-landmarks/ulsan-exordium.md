# 울산 이안 태화강 엑소디움 / Iaan Taehwagang Exordium, Ulsan

[낮과 밤 여덟 시점 / Eight paired views](ulsan-exordium.jpg)

![위는 초안, 아래는 수정본 / First pass above, revision below](ulsan-exordium-review.jpg)

## 태화강에서 본 외벽 / River elevation

[울산교에서 본 사진](https://commons.wikimedia.org/wiki/File:울산교_전경.jpg)과 [반대쪽에서 본 두 동](https://ko.wikipedia.org/wiki/파일:울산_이안태화강_엑소디움_빌딩.jpg)을 대조했다. 초안에서는 꼭대기의 짙은 환기창과 처마 아래의 칸이 제대로 드러나지 않았다. 중간층도 바깥에 검은 띠를 두른 것처럼 보였다. 중간층 벽을 1.36m 뒤로 물리고 기둥 옆면과 위아래 바닥을 만들었다. 옥탑은 타원형 유리 벽과 방사형 받침 40개, 경사진 처마와 금속판 이음매로 나눴다. 보행자 시점에서 유리 벽처럼 보인 현관은 문틀과 손잡이, 차양을 지탱하는 대각선 부재를 보강했다.

In the views from Ulsan Bridge the dark lower bays stop at a recessed level. Above it both towers have a pale shaft, a narrower top and a projecting metal cap. We compared the first and revised models from opposite sides in Blender, then checked the drum, transfer level and entrances again in the game loader. The paired views use a flat review plane. The game samples the terrain at the site.

## 규모와 추정 범위 / Scale and assumptions

- [101동](https://skyscraperpage.com/cities/?buildingID=70496)과 [102동](https://skyscraperpage.com/cities/?buildingID=70497)은 각각 지상 54층, 높이 201m다. [서쪽](https://www.openstreetmap.org/way/1409776661)과 [동쪽](https://www.openstreetmap.org/way/1409776660) 건물의 모서리는 OpenStreetMap contributors (ODbL) 자료다. 바로 서쪽의 별도 고층 건물은 유지한다.
- See also [Tower 1](https://www.skyscrapercenter.com/building/taehwa-river-iaan-exordium-1/1641) and [Tower 2](https://www.skyscrapercenter.com/building/taehwa-river-iaan-exordium-2/1642). The division into five podium floors, fourteen darker floors, one recessed floor, twenty-nine lighter floors and five upper floors is an estimate from photographs. The offsets of the residential bays, roof slopes, doors and small fittings are estimates too.
- 야간 점등 자료가 부족해 상가와 현관에는 따뜻한 빛을 두고, 주거부는 세대별로 밝기와 색을 달리했다. 옥탑 하부의 조도와 항공장애등 위치는 추정이다. 야경 사진이나 상표를 모델에 넣지 않았다.
- Lighting and beacon positions are estimates. Collision follows the podium, the shafts, the stepped upper floors and the roof drums. The cap edges, fittings and narrow recesses are visual details.

## 검사 / Checks

`node scripts/gen-ulsan-exordium.mjs` and `node tests/ulsan-exordium.mjs`. One draw, 17,658 triangles and 998,236 bytes. Checks cover both original buildings, roads, two entrances, the setback between them, both roofs, the recessed level, day and night, unloading during approach and two return visits.
