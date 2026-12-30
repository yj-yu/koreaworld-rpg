# 통영항여객선터미널 / Tongyeong Coastal Ferry Terminal

`ferry-tongyeong-coastal` keeps the original parcel at 34.8398066 N, 128.4202207 E.
Use the registered map label and translations unchanged. The visible lettering uses
the separate building inscription in the photographs. No carrier marks, adverts,
fictional timetables or destination names are reproduced.

## 관찰과 출처 / Evidence

* [한국관광공사 열린관광](https://access.visitkorea.or.kr/ms/detail.do?cotId=f6caefa6-6055-452b-9c5b-54848bbfe7a1).
  [육측](https://access.visitkorea.or.kr/bfvk_img/call?cmd=VIEW&id=5a18374d-420a-4b1c-85b7-306300e4fe61)과
  [항측](https://access.visitkorea.or.kr/bfvk_img/call?cmd=VIEW&id=626ce445-4118-43ae-b911-2bbca6945469) 사진에서
  푸른 한글 ‘통영항여객선터미널’, 크림색 띠, 접힌 이층 창과 창가의 낮은 관목을 확인했다.
  The [aerial view](https://access.visitkorea.or.kr/bfvk_img/call?cmd=VIEW&id=574ece6a-b715-4bc4-a43a-a0add59d4a9b)
  shows a white diamond-seam roof, brown returns, two green end roofs and two narrow lattice towers.
  The [corner block](https://access.visitkorea.or.kr/bfvk_img/call?cmd=VIEW&id=9702505e-5d19-48ed-b7d3-88f18a03b5ab) has narrow fanlights and a capped white vent.
  The [hall](https://access.visitkorea.or.kr/bfvk_img/call?cmd=VIEW&id=88dfccec-b7cb-4677-b486-5095c0eb2720)
  and [counters](https://access.visitkorea.or.kr/bfvk_img/call?cmd=VIEW&id=634e7bdb-917e-4dea-b81d-78ec7422cfef)
  show round columns, grey linked seats, yellow floor guides, ticket windows and a luminous ceiling grid.
* [한국민족문화대백과사전](https://encykorea.aks.ac.kr/Article/E0081068).
  통영해안로 234. 2022년 리모델링, 지상 3층, 1층 대합실 1,630㎡.
  The previous [brick façade](https://commons.wikimedia.org/wiki/File:Tongyeong_Coastal_Ferry_Terminal.jpg)
  is a historical cross-check only. The current cladding follows the tourism photographs.
* Images and maps were viewed only. Every face, texture and light is procedural.
  The existing custom hero, including its rooftop service rooms and rotated footprints,
  is the starting point. No third-party artwork or photographs ship with it.

## 추정과 플레이 / Estimates

* 본체 62 m, 마름모 부속동 반경 14.2 m, 용마루 14.2 m와 원래 .267 rad 회전은 유지했다.
  두 철탑을 포함한 최상단 23.4 m는 사진 비례로 잡은 추정값이다.
  Wall depths, glazing, opening widths, fixtures, railings, seat counts,
  the arrangement of ticket desks and warm nighttime illumination are estimates.
  The hall and both approaches are walkable. Upper service floors remain closed.
* The local coordinate system is baked into the model. The world yaw remains zero.
  Follow either guide at u = ±21 from the town (v = −28) to the quay (v = 27).
  Cross the hall at v = 0 to return through the other door.
  The four slopes, landing height and short guard rails are play geometry fitted to
  the game's 10 m terrain. They are not surveyed access gradients.
* The existing vehicle ferry landing at (126870, 302770) is about 458 m away.
  The vessel's berth centre (126894.4, 302787.5) is about 447 m away.
  The model provides a walking connection to the dry apron on the port side, with
  no new booking option, departure point or route. No operating carrier is implied.
* 10 m 게임 지형 두 상태에서 출입구를 맞췄다. 23개 보정점은 기준 격자점의 표고를
  따라가며 바다, 토지 피복, 공용 도로를 수정하지 않는다.
  The nearest road edge is over 74 m from any adjusted grid point in the supplied
  sample. The nearest sampled water point is over 36 m away. Keep the surrounding
  vehicle access and the original tree clearings.

## 재생성 / Reproduction

Use Blender 4.3.2 on PATH with the project dependencies and generated shaders (npm run shaders).

```sh
node scripts/gen-tongyeong-details.mjs ferry-tongyeong-coastal
node tests/tongyeong-terminal.mjs
```

The generator writes the signed GLB, the existing hero's maximum height, the collision
and walking polygons, and one relative pad in the terrain atlas. To preview only,
set `HERO_OUT` to a directory outside public. The test exercises both directions,
the cross aisle and approaches, delayed collision loading and two changes of terrain.
