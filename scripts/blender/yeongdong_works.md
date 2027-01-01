# 영동대로 중앙 공사 구간 / Yeongdong-daero works

[2026년 7월 현장](https://www.skyscrapercity.com/posts/198416827/)과
[11월에 올라온 사진](https://blog.naver.com/nakani1106/224452082950)에서
보이는 차단벽, 덮개와 가설 사무실을 참고했다. 영동대로 양쪽 차로를 따라
축을 잡고 게임의 10m 지형 격자에 맞췄다. 삼성역과 봉은사역 사이에서
통행하는 곳을 피해 11개 구간으로 나눴다. 중앙의 74m는 두 횡단보도와
양쪽 통행 공간으로 남겼다. 위치, 분할, 크기와 야간 조명은 추정했다.
사진은 배포하지 않으며 장비와 표면을 직접 만들었다.

The [Overture Maps extract](../../data/gwanghwamun/overture-coex.json)
(2026-11-18.0, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
ODbL, land use record `e1658af1`) identifies the transfer centre construction area.
July and November 2026 posts linked above informed the cabins, barriers and temporary
covers. The alignment follows the two carriageways and the game's 10 m terrain grid.
The 11 bays, their dimensions, placement and lighting are estimates. A 74 m opening
leaves room for the staggered crossing and its approaches. The artwork is original.
See also the [GBC site across the road](station_gbc.md).

## 재생성 / Rebuild

Blender 4.3, Pillow, 설치된 프로젝트 패키지 / project dependencies.

```sh
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/yeongdong_works.py -- public/models/heroes/yeongdong-works.glb /tmp/yeongdong-floor.json
node scripts/watermark-assets.mjs --file public/models/heroes/yeongdong-works.glb
node scripts/fit-coex-court.mjs /tmp/yeongdong-floor.json --works --write
node tests/yeongdong-works.mjs
```
