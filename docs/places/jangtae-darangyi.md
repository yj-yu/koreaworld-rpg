# 장태산과 남해 가천마을 / Jangtaesan and Gacheon

## 대전 장태산자연휴양림

36.21796987, 127.33937595에서 서쪽으로 들어서면 목재 진입턱과 숲체험 스카이웨이 표지가 보입니다. 보도 끝에서 네 바퀴 돌아 팔각형 스카이타워 정상으로 올라갑니다. 타워 중심은 36.217786, 127.337302입니다. 아래로 지나는 관리 도로를 비워 두었습니다. 근처 출렁다리는 이번 모델에 포함되지 않습니다.

[대전시 개장 자료](https://www.daejeon.go.kr/drh/board/boardNormalView.do?boardId=normal_0189&menuSeq=1632&ntatcSeq=116172&pageIndex=2525)의 보도 길이 196m와 폭 1.8m, 타워 높이 27m와 정상 면적 175㎡, 경사로 길이 160m를 따랐습니다. [상공 사진](https://sports.donga.com/region/article/all/20241119/130454601/1), [옆에서 본 타워](https://triple.guide/attractions/51b3acc0-8f70-4d28-be46-b9fee520d952), [하부 받침](https://www.telltrip.com/domestic-travel/daejeon-jangtaesan-forest-metasequoia-skywalk-lake-trail/), [타워 항공 영상](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/205487/447592), [동쪽 보도](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/205487/447594)를 대조했습니다. 정확한 기둥 간격과 흰 차양의 곡률, 난간 단면은 추정했습니다.

## 남해 가천마을 다랑이 논

34.72689297, 127.89497305에서 마을길을 따라 동쪽으로 내려가거나 34.72785737, 127.89518271에서 좁은 농로로 진입합니다. 두 길은 34.72704078, 127.89592163에서 만나 34.72650901, 127.89659028 바닷가 쪽 조망 지점으로 이어집니다. 기존 마을과 암수바위 동쪽 농경지 약 11,425㎡를 그렸습니다. 이 수치는 게임에서 만든 부분의 평면 면적입니다.

[국가유산 자료](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1353800150000&ctptUid=13930300701978001621), [한국민족문화대백과](https://encykorea.aks.ac.kr/Article/E0069813), [항공 사진](https://vdin.kr/html/sub1_tour.html), [남쪽 해안과 논두렁](https://www.fnnews.com/news/202404221904403425), [마을 전경](https://m.go.seoul.co.kr/news/localnews/2021/12/16/20211216500134?cp=go)을 참고했습니다. 동쪽의 긴 굴곡과 서쪽의 부채꼴 모양, 갈림길의 큰 윤곽을 맞췄습니다. 개별 돌의 크기와 논두렁 높이, 작물 색, 길 폭은 추정입니다. 네 지형 구역의 경계가 어긋나면 기존 논과 보행면을 함께 내리고 지면이 이어진 뒤 다시 얹습니다.

논의 양쪽 끝은 풀밭과 두 줄의 돌담을 완만한 경사로 잇습니다. 바퀴 자국과 가장자리의 작은 풀은 농로의 높이를 따릅니다. 돌 사이 이음새와 풀은 한 번 그리는 논의 일부로, 별도 오브젝트나 충돌벽이 생기지 않습니다.

## Walking the two slopes

At Jangtaesan in Daejeon, enter from the east at 36.21796987, 127.33937595. The 1.8 m wide walkway winds between the trees to the 27 m octagonal tower. Follow the ramp to its shaded roof. The city gives a 196 m approach and a 160 m ramp. The spacing of the supports, rail profiles and canopies is estimated from photographs. The ground road remains open. This walk excludes the separate suspension bridge.

In Namhae start at 34.72689297, 127.89497305. Join the narrow track near the centre of the fields and look south towards the sea. This patch covers about 11,425 square metres east of Gacheon village. Individual stones, terrace heights, crops and path widths are estimates. The paths and terraces use 216 readings across four terrain tiles. During a partial update their ground may move by more than nine metres. Remove the old surfaces and wait until adjoining edges agree before building again.

Each site uses one vertex-coloured mesh in the existing scenery worker. Enter within 520 m at Jangtaesan or 635 m in Namhae. Travel another 125 m beyond that radius or take the metro to detach. No photographs or imagery tiles ship with the models.

At each open end two courses of stone taper out to the slope. The shoulder, wheel tracks and small tufts by the path share the terrace draw and leave the same walking surface. No separate textures, objects or collision barriers are needed.

## 확인 / Checks

```sh
node tests/coast-jangtae.mjs
node tests/coast-darang.mjs
node tests/coast-live.mjs
```
