# Samseong-dong GBC construction site

Across Yeongdong-daero from COEX, the July and November 2026 views show
an excavation on the former KEPCO grounds. The November post guides the
blue-covered access ramp, two pale foundations, rust-red steel, stepped
green corner struts and temporary cabins. The dates are publication dates.
Equipment, lighting, wall artwork and dimensions are visual estimates.
All geometry and both day and night UV layouts are original. No photographs,
advertisements or logos are embedded.

The game keeps a closed work site and an open public perimeter. Its 10 m
terrain grid limits the excavation to a simplified floor at game elevation
2 m. The fence follows the existing sidewalks. The fit keeps two small
edge structures whose status is unclear. It collapses 16 older footprints
wholly within the construction parcel, including the former 77 m block,
preserving indices. It also removes nine model instances and one skyline
box. The road works in the median are separate.

# 삼성동 GBC 공사 현장

영동대로를 사이에 두고 코엑스와 마주 보는 옛 한국전력 부지다.
2026년 7월과 11월에 게시된 사진에서 굴착 현장을 확인했다.
11월 게시물에 보이는 파란 덮개의 진입로, 두 곳의 밝은 기초,
적갈색 철골, 남동쪽의 계단식 녹색 버팀대와 가설 사무실을 참고했다.
날짜는 게시일이다. 장비 배치, 조명, 가림막 그림과 치수는 추정했다.
입체 모형과 주야간 표면은 직접 만들었다. 사진과 광고, 로고는 넣지 않았다.

공사장 안은 출입을 막고 가림막 밖 보행로는 열어 두었다. 게임 지형의
10m 격자에 맞춰 굴착면을 게임 고도 2m로 단순화했다. 존치 여부가
불확실한 가장자리 건물 두 채는 보존했다. 부지 안쪽의 옛 건물 16개는
77m 건물을 포함해 순번을 유지한 채 숨겼다. 이에 딸린 건물 모형 9개와
원거리 건물 1개도 제외했다. 영동대로 중앙의 공사 구간은 별도 작업이다.

## References / 참고 자료

- [Construction parcel / 공사 부지](https://www.openstreetmap.org/way/503541776/history/9),
  version 9, 2026-01-08. [OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright).
- [July view / 7월 현장](https://www.skyscrapercity.com/posts/198416827/),
  2026-07-31. [GBC monitoring / GBC 현장 모니터링](https://gbc-monitoring.co.kr/m_fieldInfo).
- [November post / 11월 게시물](https://blog.naver.com/nakani1106/224452082950),
  2026-11-21. [Overhead view / 위에서 본 현장](https://www.skyscrapercity.com/posts/200753815/),
  2026-11-27.
- [Trade Tower and street angle / 트레이드타워와 교차로 방향](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg).

## Rebuild / 재생성

Use Blender 4.3, NumPy, Pillow and the project dependencies at the project root.
The procedural builder shares the mesh exporter in `station_coex.py`.
`station_gbc_survey.json` retains the parcel, previous building rings, instance
records, skyline entry and original terrain values for both copies of the seam.

프로젝트 루트에서 Blender 4.3, NumPy, Pillow와 저장소 패키지를 사용한다.
메시 생성 코드는 `station_coex.py`와 공유한다. `station_gbc_survey.json`에
부지 경계, 이전 건물 외곽과 모형 기록, 원거리 건물, 타일 경계 양쪽의
원래 지형값을 보관한다.

```sh
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/station_gbc.py
node scripts/watermark-assets.mjs --file public/models/heroes/samseong-gbc.glb
node scripts/fit-gbc-yard.mjs --write
node scripts/fit-gbc-yard.mjs --check
node tests/station-gbc.mjs
```

To undo the map changes, run `node scripts/fit-gbc-yard.mjs --restore --write`.
지도 변경을 되돌리려면 `node scripts/fit-gbc-yard.mjs --restore --write`를 실행한다.
