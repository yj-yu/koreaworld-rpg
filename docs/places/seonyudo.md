# 선유도공원 정수시설 / Seonyudo water gardens

## 기둥 사이에서 수조까지

[담쟁이 기둥 사진](https://img.khan.co.kr/lady/2020/07/23/l_2020072304000008000224243.jpg)을 따라 잎이 겹친 부분과 바깥으로 늘어진 잎의 밝기를 달리했습니다. 이미 불러온 거리 소품의 무늬를 기둥에 둘러 좌우를 볼 때도 잎의 무늬가 제자리에 남습니다. 겨울에는 콘크리트와 덩굴 줄기만 보입니다.

- **녹색기둥의 정원** 37.5432064, 126.9006634. 옛 정수지의 기둥 사이와 바깥 그늘을 걸을 수 있습니다. 지붕으로 막혀 있던 자동 생성 건물 한 동을 제외했습니다. 옆 건물과 정자는 남겨 뒀습니다.
- **수생식물원** 37.5437979, 126.9000580. 수조의 칸막이와 식재, 가장자리를 따라 좁은 길이 이어집니다.
- **시간의 정원** 37.5441088, 126.8991400. 아래쪽 통로와 높은 보행로, 오래된 콘크리트 벽을 다른 높이에서 볼 수 있습니다. 원형극장에는 목재 벤치와 잔디 관람단을 두었습니다.

[서울시 공원 안내](https://parks.seoul.go.kr/park/detailView.do?pIdx=119), [서울시 5월 사진](https://english.seoul.go.kr/may-seonyudo-park/), [현장 기록](https://mediahub.seoul.go.kr/archives/2001408), [한국관광공사 접근성 안내](https://access.visitkorea.or.kr/ms/detail.do?cotId=7758e38f-e6e8-413f-9ec0-9502fc80d06c)를 참고했습니다. 동선과 시설 윤곽은 Esri World Imagery와 [OpenStreetMap 현장](https://www.openstreetmap.org/#map=19/37.5438/126.9002)에서 대조했습니다. 기둥 24개를 네 줄로 세운 배치와 약 5.5m 간격, 수조의 단차와 식생, 벤치 간격과 색은 사진을 바탕으로 추정한 값입니다.

## Three walks through a former treatment plant

Walk between the planted columns at 37.5432064, 126.9006634. Follow the basin edges through the aquatic garden, then look up from the lower passage of the Garden of Time. The circular theatre has straight timber benches and stepped lawn seating. The references above establish the layout. Individual planting, column intervals, finishes and changes of level are estimates.

A single generated building had closed the open reservoir. Its tile and footprint identify it in both levels of detail. Nine small tree exclusions cover the actual conflicts, including three positions stored in the park woods mask. Keep that mask consistent with the exclusions when baking the woods again.

Run `node tests/sights-seonyudo.mjs` for garden clearance, the bridge approaches, the near and mid building selection and the excluded tree positions. Use `node tests/nature-details.mjs` for the shared park geometry.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.

The rounded ivy wraps a strip of the street material's existing texture around each column. Texture coordinates move with the geometry when the shared pool changes its origin. Only the leafy version stores them. Winter concrete and lettering retain their own materials and colours.

## 보행교와 정원 바닥

강변 1m 지형에서 제방 끝과 보행교 바닥 사이에 단차가 생겨 접속부를 2.5m 연장했습니다. 시간의 정원은 같은 기준 높이로 네 구간을 연결하고, 하부 길에서 머리 위 여유 높이를 검사합니다. 원형극장과 녹색기둥의 정원 바닥은 각 시설 중심의 지형 높이에 맞췄습니다. 경사로 아래쪽은 기존 진입로 높이로 부드럽게 연결했습니다. 이 수치는 보행을 위한 추정값입니다.

The arch and bridge alignment are unchanged. A short apron reaches the levee. The four sections of the elevated walk use the same level above the lower garden path. The offline fit uses the centre heights of the former tanks, preserves water and surface materials and reconciles the theatre across the 1 km tile boundary.

```sh
bank=$(mktemp -d)
for tx in -8 -7
do
  tile="height_${tx}_2.bin"
  git show "b0090f8480:public/chunks/$tile" > "$bank/$tile"
done
node scripts/fit-seonyudo-bank.mjs --check "$bank"
node tests/sights-seonyudo.mjs
node tests/han-bank-survey.mjs
```
