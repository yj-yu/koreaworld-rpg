# 한반도 명소를 입체로 둘러보기 / Landmarks in 3D

[Before 553366debb8c79902213a7866a319c4e87f935a9](https://github.com/yj-yu/koreaworld-rpg/commit/553366debb8c79902213a7866a319c4e87f935a9) / [After 0cacd8bf34a685d86acb1942219e38fdb665f406](https://github.com/yj-yu/koreaworld-rpg/commit/0cacd8bf34a685d86acb1942219e38fdb665f406)

도로 장면에 함께 들어 있던 윤곽 235개를 이용해 건물 166곳을 완성합니다. 아라타워와 파고다타워는 같은 구역에서 선택한 건물만 분리해 돌릴 수 있습니다. 일부 층 높이와 외벽은 추정입니다. 파고다타워 검색 결과는 이름이 정확히 같은 건물을 우선합니다. 이전 버전에서 이 건물을 선택하려면 다음 결과로 한 번 이동합니다.

The viewer uses 235 outlines from the game to complete 166 models. Ara Tower and Pagoda Tower are isolated from their street models. Some storeys and finishes are estimates. An exact name precedes a matching street block. For the Pagoda model pair, the earlier page needs one extra step to select the tower.

## 화면과 조건 / Screens and conditions

Chrome, DPR 1. PC 1440 x 900, touch 390 x 844, touch 844 x 390. The map uses Korean. The gallery uses Korean for the gates, Gangnam towers and map, English for the office tower and northern scenes. The guide uses Korean.

PC는 마우스와 키보드로, 세로와 가로 휴대폰은 터치 입력을 모의해 비교했습니다. 도감의 광화문과 독립문, 강남의 두 타워, 지도와 가이드는 한글, 서초 사옥과 북한 장면은 영문입니다. 비교 전 버전에 해당 기능이 없으면 진입 직전 화면을 같은 위치에서 보여 줍니다. 같은 장면을 검색하고 이름, 모형과 조명이 준비된 뒤 촬영했습니다. 기기와 그래픽 드라이버에 따라 그림자와 글자 가장자리는 달라질 수 있습니다.

The first image for a new action shows its starting state on the earlier version. Both sides use the same viewport, language and search where supported. The comparison waits for the selected model and fonts. Mobile touch is emulated. Shadows and text edges can vary by device.

도감, 북한의 세 장면, 지도에서 같은 3D 보기를 엽니다. 화면에서 모델 이름을 누르면 다음 건물을 찾을 수 있습니다. 핀은 모델의 정확한 이름으로 지도를 열고, 전체 보기는 긴 벽이나 승강장 끝까지 맞춥니다. 일부 높이와 마감은 추정입니다.

The atlas, the three northern scenes and the map open one viewer. Choose another model by its title. Use the pin to find it on the map. Fit shows the full extent of the wall or platform. Some heights and finishes are estimates.

## 모형과 도감 / Models and atlas

- [광화문 검색 / Search](gate-result/), 한글로 광화문 검색 / Search for Gwanghwamun in Korean.
- [광화문 / Gwanghwamun](gate/), 도감에서 열기 / Open the gate from the atlas.
- [광화문 야경 / Gate at night](gate-night/), 같은 위치에서 밤 선택 / Choose night without moving.
- [모델 검색 / Finder](finder/), 같은 화면에서 강남 검색 / Search for Gangnam from the viewer.
- [강남의 건축 / Gangnam](tower-result/), 영어로 부티크모나코 검색 / Look up Boutique Monaco in English.
- [부티크모나코 / Boutique Monaco](tower/), 왼쪽 방향키로 한 번 회전 / Orbit left one step.
- [독립문 / Independence Gate](independence/), 도감에서 검색해 열기 / Search and open the procedural model.
- [정확한 이름 / Exact name](pagoda-result/), 파고다타워 검색 직후 / Type the full name of Pagoda Tower.
- [파고다타워 / Pagoda Tower](pagoda/), 야간, 측면 / Turn the model at night.
- [아라타워 / Ara Tower](ara/), 낮, 측면 / Turn the model in daylight.
- [북한 명소 / Northern landmarks](north/), 영문으로 세 곳의 진입점 보기 / English scene links.
- [류경호텔 / Ryugyong](ryugyong/), 첫 장면에서 열고 야경 선택 / Open the first scene and switch to night.
- [개성 남대문 / Namdaemun](namdae/), 두 번째 장면에서 열기 / Open from the second scene.
- [해주 부용당 / Puyong](puyong/), 세 번째 장면에서 열기 / Open from the third scene.
- [평양역 / Pyongyang Station](station/), 평양역으로 검색 / Enter the Korean station name in the finder.
- [원산 부두 / Wonsan pier](wonsan/), 영문으로 부두 검색 / Search for Wonsan pier in English.
- [지도에서 3D / Map to 3D](map-model/), 지도에서 류경호텔을 찾아 열기 / Open Ryugyong Hotel from its map selection.
- [3D에서 지도 / 3D to map](locate/), 핀을 누르고 같은 명소 확인 / Use the pin to return to the same place.
- [가이드 도감 / Tour atlas](tour/), 가이드에서 전국 도감 열기 / Open the gallery in the guide.

## 지도와 그래프 / Map and figures

- [한반도 전경 / Peninsula](map/overview/), 지도를 처음 열었을 때 / Initial view.
- [평양 류경호텔 / Pyongyang](map/match/), 한글로 류경호텔 검색 / Search for Ryugyong Hotel in Korean.
- [서울로 전환 / Switch to Seoul](map/switch/), 평양을 찾은 뒤 서울 탭 선택 / Select Seoul after finding a site in Pyongyang.
- [부산의 문화 시설 / Culture in Busan](map/culture/), 부산과 문화 유형 선택 / Busan with the culture filter.
- [여러 지점 찾기 / Several matches](map/lookup/), 역을 검색하고 두 번째 결과 선택 / Search for stations and advance one result.
- [확대 / Detail](map/zoom/), 같은 검색 결과에서 한 번 확대 / Zoom once. Before retains the same result without zoom controls.
- [건물 높이 / Model heights](map/skyline/), 남쪽에서 북쪽으로 본 높이 분포 / South to north by latitude.
- [높이 선택 / Skyline selection](map/tower/), 잠실의 555 m 모형 선택 / Select the 555 m model in Jamsil.
- [그래프에서 지도 열기 / From chart to map](map/sky-map/), 선택한 명소로 이동 / Locate the selection. Before retains the earlier search.
- [가까운 명소까지 거리 / Nearest landmark](map/reach/), 첫 거리 기준은 5km / Default 5 km threshold.
- [1km 안의 비율 / Within 1 km](map/reach-1km/), 같은 그래프에서 1km 위치 선택 / Select 1 km on the same figure.
- [지도 다시 불러오기 / Retry map request](map/reload/), 류경호텔 직접 링크에서 지도 자료 요청이 503으로 실패한 경우 / A 503 response for the map on the Ryugyong Hotel link.

## 재현 / Reproduce

각 버전의 public 폴더를 같은 하위 경로에서 서비스하고 작업 브랜치에서 실행합니다. 아래 주소는 각 서버에 맞춥니다.

Serve each public directory under the same path and run on the proposed branch with your local URLs.

```sh
npm run ui:visual -- --before http://127.0.0.1:5331/koreaworld-rpg/project/ --after http://127.0.0.1:5345/koreaworld-rpg/project/ --scenario design-principle/changes/project-model-view/review.mjs --out design-principle/changes/project-model-view
npm run ui:visual -- --before http://127.0.0.1:5331/koreaworld-rpg/project/ --after http://127.0.0.1:5345/koreaworld-rpg/project/ --scenario design-principle/changes/peninsula-exploration/review.mjs --out design-principle/changes/project-model-view/map
node design-principle/changes/project-model-view/interaction.mjs http://127.0.0.1:5345/koreaworld-rpg/project/ chromium firefox webkit
```
