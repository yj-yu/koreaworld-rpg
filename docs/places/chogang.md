# 영동 월류봉 아래 초강천 / Chogangcheon at Wollyubong

월류봉광장(36.234154, 127.891575)에서 월류정 쪽을 바라보세요. 두 굽이가 남쪽 지형 경계(월드 Z 148000)를 가로지릅니다. 강 한가운데 선 한 줄을 일정한 폭으로 넓히면 바위 위 정자 아래까지 물이 차고, 외부 지도를 받지 못하면 폭이 좁은 물길이 사라집니다.

[한국관광공사 현장 사진](https://access.visitkorea.or.kr/ms/detail.do?cotId=5969a621-d714-4c6a-9b6d-54f3db724be0), [항공사진 속 모래톱과 제방](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/51364/112099), [상류 쪽 굽이](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/51365/112100), [초강천 수계](https://www.openstreetmap.org/way/175380476)를 대조했습니다. 물가 윤곽은 여울 사이를 10m 지형 격자에 맞춰 추정했습니다. 포장도로, 광장과 안쪽 모래톱은 보행 지형으로 남깁니다. 물 높이는 부근의 낮은 강둑과 기존 게임의 수로 깊이를 참고해 서쪽으로 낮아지게 했습니다. 홍수위나 항해용 수심 자료가 아닙니다.

On the walk from the plaza, the eastern arc and the western bend both cross the edge of a terrain tile. Each tile uses the same estimated bed profile. Approximate banks stop at the shallows on either side. The usual building, road and lake checks still apply. The outline does not cover the entire river. If both the local height file and the external data are unavailable, the game keeps the existing overview terrain.

## 지형 자료 다시 만들기 / Rebuild the relief

The 30 m samples come from the same [Mapzen terrain tiles](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/14012/6420.png) as the game. The outer 300 m blend into the underlying terrain. Only fast or incomplete terrain in the six overlapping tiles requests this file. The regular hills file stays unchanged. Photo references are not distributed. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

공개 고도 타일을 사용하는 기존 도구에서 이 지역만 따로 생성합니다. 맨 끝 300m는 바깥 지형 높이로 부드럽게 이어집니다. 첫 두 명령은 원본 고도 타일을 받거나 이미 받은 파일을 이용합니다.

```sh
node scripts/bake-dem-patches.mjs --chogang
node scripts/bake-dem-patches.mjs --chogang --check
node tests/chogang.mjs
node tests/korea-dem-patches.mjs
```
