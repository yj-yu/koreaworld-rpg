# 고양 서오릉 명릉

[숙종과 인현왕후의 쌍릉](goyang-myeongneung-twins.jpg)과 [인원왕후의 단릉](goyang-myeongneung-inwon.jpg)을 게임 로더에서 지형 높이에 맞춰 촬영했다. 각 행의 왼쪽이 낮, 오른쪽이 밤이다. 주변 건물과 나무는 제외했다.

## 배치 근거

- [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)가 기록한 [숙종](https://www.openstreetmap.org/way/695902874), [인현왕후](https://www.openstreetmap.org/way/695902875), [인원왕후](https://www.openstreetmap.org/way/695902876) 봉분의 중심을 기준으로 삼았다. 지도에 목릉으로 표기된 부분이 있어 피장자와 [항공사진](https://commons.wikimedia.org/wiki/File:고양_서오릉_명릉_전경(항공).jpg)을 대조했다. 쌍릉의 두 중심 간격은 게임 좌표로 약 8.08 m이다.
- [쌍릉 곡장](https://www.openstreetmap.org/way/480317516)과 [단릉 곡장](https://www.openstreetmap.org/way/480317515)의 열린 방향에 맞춰 능침을 각각 회전했다. 지형을 2 m 간격으로 읽어 난간과 곡장, 석물의 높이를 보정했다.
- [쌍릉 정면](https://commons.wikimedia.org/wiki/File:고양_서오릉_명릉(숙종과_인현왕후)_능침.jpg)에서 이어진 난간과 두 혼유석, 중앙의 장명등을 확인했다. [단릉 정면](https://commons.wikimedia.org/wiki/File:고양_서오릉_명릉(인원왕후)_능침.jpg)에서 혼유석의 받침과 장명등의 지붕, 석마와 문무석인의 관계를 참고했다. 사진은 모델에 포함하지 않았다.

## 검토와 한계

[초안과 수정본 비교](myeongneung-review.jpg)에서 위쪽이 초안이다. 팔각 지붕과 큰 개구부가 실물과 달라 아래쪽 수정본에는 사각 불창과 모서리가 들린 지붕, 면마다 새긴 문양을 넣었다. 혼유석의 두께와 둥근 받침을 조정하고 밤에 난간과 봉분 윤곽이 구분되도록 밝기를 높였다. Blender에서 앞뒤 형상도 비교했다.

봉분 높이와 석물 크기, 조각 문양, 야간 밝기는 추정이다. 지형 경사를 그대로 사용해 실제 능침의 단차와 다르다. 정자각과 참도는 이번 묶음에 포함하지 않았다.

| 모델 | 삼각형 | GLB 바이트 | 그리기 호출 |
| --- | ---: | ---: | ---: |
| 쌍릉 | 23,584 | 1,006,496 | 1 |
| 단릉 | 20,268 | 840,968 | 1 |

## Reproduction

Run `node scripts/gen-myeongneung-grounds.mjs` and `node tests/ikneung.mjs`. The tests check both sites, all three crowns, the tables, lamps and guardian pairs, tree clearance, collision, material maps and rendering budgets. Regenerating Ikneung with `node scripts/gen-ikneung-grounds.mjs` leaves its assets unchanged.
