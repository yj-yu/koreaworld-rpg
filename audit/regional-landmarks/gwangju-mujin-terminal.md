# 광주종합버스터미널 유스퀘어 / Gwangju Bus Terminal, U-Square

[광장과 승강장, 낮과 밤 16개 시점 / Sixteen paired views around the court and platforms](gwangju-mujin-terminal.jpg)

![위 네 줄은 초안, 아래 네 줄은 수정본 / The study above the revision](gwangju-mujin-terminal-review.jpg)

## 두 개의 곡선 / Two arcs

[공식 층별 안내](https://www.usquare.co.kr/kor/store/floor_info.do?mode=floorList)에서 승차장이 바깥쪽 곡선을 두르고 광장은 무진대로 쪽으로 열린다. [정면](https://commons.wikimedia.org/wiki/File:U-square_Gwangju_20190521_111130.jpg)과 [옆에서 본 차양](https://commons.wikimedia.org/wiki/File:U-square_Gwangju_20190521_110846.jpg)을 따라 계단 앞에 초록색 철골 두 줄을 접어 배치했다. 외벽은 [45점 평면](https://www.openstreetmap.org/way/419999410), 위층은 [뒤로 물러선 호](https://www.openstreetmap.org/way/1025401415), 무대는 [북쪽 지붕](https://www.openstreetmap.org/way/1025401427)을 기준으로 했다. 기존 터미널의 외관을 다뤘다. 철거된 문화관이나 새 개발안은 넣지 않았다.

The eaves, upper shops, outer roof, end rooms, terrace paths, apron and stage use way 419999410, ways 1025401415 to 1025401424, 1025401427 and 1193728621 from OpenStreetMap contributors (ODbL). The signs, luminaires, seats and texture maps were made for this model. The 2019 photographs and the floor guide were used for visual reference only. The Korean lettering gives the public terminal name. The arrows point to doors without assigning unverified gate numbers.

## 보행과 조명 / Access and lighting

- 중앙 계단의 발판과 보행 높이가 같은 단차를 쓴다. 양쪽을 따라 328곳을 검사해 발밑 면과 높이 차이가 3cm 미만인지, 지상 통로에서 위층으로 갑자기 올라가지 않는지 확인한다. 광장 포장은 무대 쪽으로 조금씩 낮아진다.
- The first nameplate disappeared behind the eave at eye level. Moving the screen forward made the last line of each letter visible. Added stair cheeks, a lower pair of handrail lights, two planters, light on the seats and small pools of light below the canopy. The roof has separate low lights along the four curved strips and vents behind the raised screen.
- 승차장 67곳의 위치를 보존했다. 기존 차양과 만나는 바깥쪽 기둥을 출입문 사이로 옮기고 지붕보 길이를 줄였다. 지면 높이가 달라져도 승강장 차양과 기둥이 터미널 외장에 닿지 않도록 위아래로 45cm씩 높이를 바꾼 범위에서 삼각형 교차를 검사한다.
- The first supports and beams crossed the coach shelters. The shorter beams and supports at the mullions clear the rotated canopies and posts, checked against both the terrain and a vertical range of 45 cm either side of the hall datum. All 67 departure positions stayed fixed.
- The existing terminal system still places the platform, canopy tiles, bay markings and coaches. The gallery stands 3.7 m behind the eave. An open path leads from the stage between the seats to the stair. Only the old generic terminal building is replaced. The store to the east has [its own placement](gwangju-mujin-store.md).

19.82m 높이, 층고, 39단 계단, 105석 배치, 무대, 지붕 설비와 조명 색은 추정값이다. 실내, 공연과 버스 시간표는 이 모델에 포함하지 않았다. / Heights, the 39 treads, the arrangement of 105 seats, stage fittings, plant and lighting are estimates. The work covers the exterior and outdoor walking surfaces.

Run `node scripts/gen-gwangju-mujin-terminal.mjs` and `node tests/gwangju-mujin-terminal.mjs`. The local loader checks the concourse before loading the mesh, leaving during a load and two return visits with the store in place. One draw, 16,962 triangles and 952,008 bytes.
