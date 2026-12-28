# 오륙도 등대섬과 슬도등대 / Oryukdo and Seuldo

## 부산 남구 등대섬

오륙도 스카이워크에서 바다 쪽으로 이어지는 섬 가운데 맨 남쪽 섬입니다. 선착장에서 옹벽과 난간을 따라 여덟 구간의 계단을 지그재그로 오르면 등대 앞에 닿습니다. 실제 섬의 방문 허용 여부와 관계없이 게임 안에서 걸어 볼 수 있게 만든 경로입니다.

- [한국항로표지기술원](https://katon.or.kr/resources/document/2018_lighthouses_16.pdf#page=6)의 탑 높이 27.5m, 등고 53m와 [기존 등대 모델 제작 기록](../../audit/regional-landmarks/busan-oryukdo-lighthouse.md)을 기준으로 했습니다. 모델에서 렌즈 중심까지 24.29m를 재고 기초 윗면을 해발 28.71m에 맞췄습니다.
- [선박에서 본 오륙도](https://commons.wikimedia.org/wiki/File:Oryukdo,_Busan,_South_Korea_03.jpg), [등대와 절벽](https://www.ibiblio.org/lighthouse/photos/Korea2/Oryukdo_KRBUSC.jpg), [OpenStreetMap의 섬 외곽](https://www.openstreetmap.org/way/475833895)을 대조했습니다. © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright), ODbL. 선착장의 높이와 폭, 돌출된 바위, 절벽 단면, 계단과 난간의 치수는 추정입니다.
- 일반 건물 두 동과 등대 자리가 겹쳤습니다. 건물 내부 두 점으로 이 윤곽만 빼고, 지형 타일 189,274의 두 섬과 그 사이 물길을 수면과 암반 아래로 다듬었습니다. 이웃 섬의 지형은 유지합니다.

### 굴섬과 등대섬 사이 물길

[부산시 제공 항공사진](https://ncms.nculture.org/fisheries/story/7898)에서 보이는 서쪽의 두 갈래 암반과 가운데 녹지, 밝은 정상부를 옮겼습니다. [굴섬](https://www.openstreetmap.org/way/475833894)과 [등대섬](https://www.openstreetmap.org/way/475833895) 사이 물길은 가장 좁은 곳이 약 12m입니다. 해안선 자료는 © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright), ODbL입니다.

굴섬의 높이는 [한국민족문화대백과사전](https://encykorea.aks.ac.kr/Article/E0038203)의 68m를 따랐습니다. 정상의 평면 위치와 암벽 경사, 식생 범위는 추정했습니다. 입구 위치가 불분명한 굴은 만들지 않았습니다.

먼 곳에서 굴섬을 찍고 바로 이동하면 바위가 도착할 때 발 높이를 한 번 맞춥니다. 이동하거나 점프한 뒤에는 다시 맞추지 않습니다. 두 섬의 바위는 암석으로 분류해 물길에 모래톱이 생기지 않게 했습니다.

## 울산 동구 슬도

35.478158253, 129.431013447의 등대에 서쪽이나 북동쪽 계단으로 오릅니다. 아래쪽 관람층을 한 바퀴 돌 수 있습니다. 위쪽 등롱과 실내는 닫혀 있습니다. 섬 북쪽 연결교는 이번 작업에 포함하지 않았습니다.

[한국관광공사](https://access.visitkorea.or.kr/ms/detail.do?cotId=0fb3c628-566e-4128-a52e-84b0bafd9f6c), [동쪽 전경](https://tong.visitkorea.or.kr/cms/resource/04/3522904_image2_1.jpg), [항공 사진](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/206816/450641), [OpenStreetMap 외곽](https://www.openstreetmap.org/way/476948389), [Lighthouse Directory](https://ibiblio.org/lighthouse/krulsa.htm)를 참고했습니다. 팔각 등탑은 높이 16m, 관람층은 지면에서 3.6m로 표현했습니다. 계단 수, 단차, 지름과 관람층은 사진을 보고 추정했습니다. 고래와 물결은 기하 도형으로 단순화했습니다.

## Rendering and access

Oryukdo reuses the existing opaque lighthouse GLB. The local scenery worker joins its indexed parts to the cliff geometry and keeps a byte of roughness per vertex for the painted steel, masonry and glazing. No GLB bytes are fetched by this module outside the approach. The island uses one draw from 880 m, released beyond 1,005 m. At Seuldo the octagonal tower and two facing flights use one draw from 430 m, released beyond 555 m. Metro entry cancels pending visits and removes the plates and walls.

At Oryukdo the game puts a direct arrival onto the landing even if the water appeared first. A subsequent swim under the landing stays under it. The walking test checks the visible tread at the middle and end of each flight, both sets of guards and removal of the worker buffers.

If a direct jump on foot outside central Seoul has no terrain yet, it waits for the single destination height grid before positioning the visitor. Map travel already prepares the area. On Gulseom the arrival uses the street worker's pending island build before the first walking frame. A newer trip discards the old result. If the light station takes over 1.8 seconds or fails to load, the local survey draws Gulseom with its own floor, using the same triangles and vertical origin. The complete mesh and floor take over together. If the survey itself is still missing, a visitor still standing at the exact destination gets the rock height once when the detailed surface arrives. Both islands use the exposed stone cover so the sea map keeps the channel free of sand.

Gulseom shares the station draw. Its 10 m terrain samples remain below the rock. In range, feet and camera use the same triangle heights as the renderer. The worker partitions the rock face indices into 5 m squares. Leaving the site drops this index and removes its height and cover queries. The station and its landings keep their own clearance so a swimmer can pass below them.

```sh
node tests/coast-oryukdo.mjs
node tests/coast-gulseom.mjs
node tests/coast-seuldo.mjs
node tests/coast-live.mjs
node tests/stream-ground-recovery.mjs
```
