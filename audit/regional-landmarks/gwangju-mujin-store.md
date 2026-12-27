# 광주신세계 / Gwangju Shinsegae

[낮과 밤 열두 시점 / Twelve paired views](gwangju-mujin-store.jpg)

![위 네 줄은 초안, 아래 네 줄은 수정본 / The first four rows are the study, the last four the revision](gwangju-mujin-store-review.jpg)

## 무진대로에서 본 모서리 / On the corner

[공식 전경](https://www.shinsegae.com/store/main.do?storeCd=SC00006)과 [무진대로에서 본 출입구](https://commons.wikimedia.org/wiki/File:Gwangju_Shinsegae_27th.jpg)의 열린 방향이 다르다. 두 사진에서 공통으로 보이는 검은 아치와 전시 액자를 북쪽 정면에 두고, 동북쪽에는 지붕 위로 올라오는 유리 계단실을, 서북쪽에는 은색 둥근 모서리를 뒀다. [바닥 평면](https://www.openstreetmap.org/way/105563570)은 OpenStreetMap contributors (ODbL)의 13개 점을 이용했다. 지도에는 8개 층이 기록돼 있지만 [공식 안내](https://www.shinsegae.com/store/floor.do?storeCd=SC00006)에 [9층 시설](https://www.shinsegae.com/cms12/SC00006/guide/floor/__icsFiles/afieldfile/2026/10/14/7OyNKZLsUZCn.png)이 있어 지붕 안쪽에 한 층을 더 뒀다.

The grey outer frame surrounds a projecting stone skin, a recessed top band and three original prints. The northern one shows a sun and layers of mountains. The two side panels share a flower pattern. The photographs informed the design. They are not textures. No logo or shop lettering is included.

## 검토와 한계 / Review

- 초안에서는 출입구의 검은 아치 안쪽으로 위층 돌벽이 그대로 보였다. 앞면에 어두운 유리와 방사형 금속살을 넣고 양쪽 문설주에 조명을 달았다. 세 방향에 반복되던 아치 중 서쪽은 흰색 수평 차양과 경사 지지대로 바꿨다.
- The first night view flattened the window bays. Added second frames, returns, door hardware and a thin warm line along the canopies. The rear apron now has a bank of louvres above the shutters. Compared the two meshes in Blender and checked both ends of the street with the local terrain in the game loader.
- The model follows the existing store before redevelopment of the adjacent terminal. The 47.82 m peak is an estimate from the storeys and proportions. The height and plan of the upper floor, rooftop services, loading doors and night illumination are approximate. The department store interior and the underground shops are outside the model.

## 검사 / Checks

Run `node scripts/gen-gwangju-mujin-store.mjs` and `node tests/gwangju-mujin-store.mjs`. One draw, 15,085 triangles and 854,732 bytes. The test checks the two generic buildings that the store replaces, the clear approach to the north entrance, three doors, both roof levels, the offset of the picture frame and the underside of the canopy.
