# 청주 현대백화점 충청점 / Hyundai Department Store Chungcheong

[거리와 두 정원, 낮과 밤 28개 시점 / Twenty-eight day and night pairs](cheongju-bokdae-store.jpg)

![위 여섯 줄은 초안, 아래 여섯 줄은 수정본 / Six studies followed by the same views after revision](cheongju-bokdae-store-review.jpg)

## 석재와 빛 / Facades and lighting

[점포 안내](https://www.ehyundai.com/newPortal/DP/DP000000_V.do?branchCd=B00147000)와 [야경](https://www.ehyundai.com/attachfiles/branch/66beb96f072146a7877e39bcce48789f.png)에서 층마다 위치를 달리한 가느다란 조명, 상단 돌출부 밑의 유리 띠와 옥상 선을 확인했다. [층별 안내](https://www.ehyundai.com/newPortal/DP/FG/FG000000_V.do?branchCd=B00147000)에 맞춰 6층 식당가에는 유리 뒤 조명과 가구 실루엣을 그렸다. 두 전시 면에 같은 그림을 건 초안을 바꿔 잎과 줄기, 물결 위 새를 각각 새로 그렸다. 광고 사진과 상표는 쓰지 않았다.

The [developer's account of Daenong](https://www.shinyoung21.com/bp/details.aspx?per_seq=343) includes an [aerial view from the north](https://www.shinyoung21.com/Upload/business/20230320_174659393.jpg) and a [street view from the southeast](https://www.shinyoung21.com/Upload/business/20221007_085810309.jpg). The first pass ran the same stone to the roof and lit the entire base. The second pass sets the pale panels inside a red-brown return, moves the tall frames to the ends of the dining windows and leaves only small display cases and doorways at the kerb. Padding the night texture keeps warm light out of the joints. The footprint follows OpenStreetMap contributors (ODbL), [way 469009862](https://www.openstreetmap.org/way/469009862).

## 두 정원 / Two outdoor courts

- [서비스 시설](https://www.ehyundai.com/newPortal/DP/IF/IF000002_V.do?branchCd=B00147000) 사진에서 [3층 쁘띠가든](https://www.ehyundai.com/attachfiles/branch/dfaa64eb8b2f41bc87009b91537ae546.jpg)은 흰 나무줄기가 줄지어 선 잔디와 석판길, [7층 하늘정원](https://www.ehyundai.com/attachfiles/branch/d78f18b4220e4c58b3c47fd36fd24d28.jpg)은 굽은 디딤돌과 아치형 격자, 덩굴, 파라솔이 있는 공간으로 구분된다. 항공사진과 [World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9)로 남쪽의 낮은 마당, 채광창 여섯 곳, 북쪽 정원과 설비동의 방향을 확인했다.
- Stacked crowns made the climbing plants look like topiary. Folded leaves now follow the trellis and spread over each arch. Two groups of five parasols face the lawns across a timber path. The night study showed square patches beneath the lamps. Separate wood and paving values eliminate the hard boundary. Small warm reflections pick out the seats, tables and edges of the parasols.
- 지면은 북쪽 출입구에서 약 56.52 m, 남쪽에서 약 61.58 m다. 두 마당은 기준점 59.00 m에서 각각 15.72 m와 34.46 m 위에 있다. [지웰시티몰의 연결층 설명](https://ko.wikipedia.org/wiki/지웰시티몰)과 거리 사진에 맞춰 남쪽 유플렉스 연결부를 2층으로 내렸다. 연결부의 아랫면은 해발 68.44 m, 윗면은 73.68 m로 잡았다. 도로 위 연결통로는 건너편 몰 모델에서 한 번만 만든다.

The overall height (46.28 m), level heights, exact frame and door dimensions, foliage, rooftop equipment and light levels are estimates. The courts are exterior walking surfaces. Interior circulation, shops, lifts, basement parking and the separate surface car park to the west are outside this model.

## 검증 / Checks

Run `node scripts/gen-cheongju-bokdae-store.mjs` and `node tests/cheongju-bokdae-store.mjs`. The loader checks one replaced building, both courtyard surfaces at 108 points across two visits, all six skylight peaks, the street canopies and 2F landing, dining window depth, day and night, unloading and re-entry.

| Model | Draws | Near triangles | GLB bytes |
|---|---:|---:|---:|
| 청주 현대백화점 | 1 | 18,758 | 1,070,332 |
