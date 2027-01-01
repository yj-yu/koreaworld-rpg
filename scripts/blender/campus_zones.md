# 서울 캠퍼스 모델 / Seoul campus models

각 구역의 `source`에 기록된 OpenStreetMap 기반 건물 윤곽, 길, 층수와 높이 값을 입력으로 쓴다. 원본 층수와 높이도 추정이 포함된다. 사진은 외관 설계의 참고 자료이며 모델에 넣지 않는다. `detail.estimated`는 아래 건물의 입면, 지붕과 탑의 높이, 현판, 창 배치와 야간 점등, 정문의 위치와 방향에 적용된다. 실내와 재실 인원은 모델링하지 않는다. 서울대 관악은 기존 별도 모델을 사용한다.

Each zone keeps its source revision and OpenStreetMap attribution in `source`. The bake uses the existing footprints, routes, floor counts and heights, including estimates. The photographs inform the design. No images are bundled. `detail.estimated` covers facade proportions, roof and tower heights, signage, window layout, lighting and gate placement. Lighting is illustrative and interiors and occupancy are outside this model. SNU Gwanak uses its separate assets.

## 자료 / References

- 서울시립대 / University of Seoul. [정문 개방과 2010년 시대탑 / open entrance history](https://ko.wikipedia.org/wiki/서울시립대학교), [시대탑 / tower](https://commons.wikimedia.org/wiki/File:서울시립대학교탑.jpg), [경농관 / Gyeongnong Hall](https://commons.wikimedia.org/wiki/File:서울시립대학교_경농관.jpg), [100주년 기념관 / Centennial Hall](https://commons.wikimedia.org/wiki/File:100주년기념관.jpg). 교통섬의 탑 위치와 양쪽 가로수의 배치는 진입로 윤곽에서 추정했다. The tower location and the flanking tree rows are inferred from the approach lanes.
- 서울과학기술대 / SeoulTech. [정문 현판 / vertical plaque](https://commons.wikimedia.org/wiki/File:Gate_Signboard.jpg), [다산관 / Dasan Hall](https://commons.wikimedia.org/wiki/File:Dasan_Hall.jpg), [창학관 / Changhak Hall](https://commons.wikimedia.org/wiki/File:Changhak_Hall.jpg). 정면 사진에서 다산관의 탑과 창학관의 중앙 열주를 구분했다. The front views show the slotted tower at Dasan and the colonnade at Changhak.
- 한국체대 / Korea National Sport University. [항공 사진 / aerial view](https://commons.wikimedia.org/wiki/File:Knsu.jpg), [교내 야경 / campus at night](https://commons.wikimedia.org/wiki/File:한체대_야경_02.jpg). 본관의 트랙 쪽 입면, 출입구 양쪽의 붉은 벽을 참고했다. 정문 상부와 현판은 추정했다. The track-facing facade and red flanks of the entrance follow the aerial view. The lintel and nameplate are inferred.

## 재생성 / Rebuild

Blender 4.3, [Noto Sans CJK Bold](https://github.com/notofonts/noto-cjk) (SIL Open Font License 1.1, Debian `fonts-noto-cjk`). 구역 원본을 다시 가져왔다면 저장소 루트에서 실행한다. After reimporting zone data, run from the repository root.

```sh
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/campus_zones.py
node tests/campus-zones.mjs
```
