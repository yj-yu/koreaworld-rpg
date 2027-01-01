# 서오릉 명릉의 정자각과 참도

[전경과 동계 연결부](myeongneung-axis.jpg)에서 홍살문을 지나 정자각에 이르는 길과 뒤쪽 쌍릉을 볼 수 있다. [정자각](goyang-myeongneung.jpg)과 [홍살문](goyang-myeongneung-hongsalmun.jpg)은 게임 로더에서 지형을 반영해 다섯 시점으로 촬영했다. 왼쪽은 낮, 오른쪽은 밤이며 주변 수목과 다른 건물은 제외했다.

## 사진과 지도

[OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [정자각 외곽](https://www.openstreetmap.org/way/480318771)에서 가로로 긴 정전의 중심과 방향을 구했다. [정자각 정면](https://commons.wikimedia.org/wiki/File:고양_서오릉_명릉_정자각_미술_2009년(출처_국립문화재연구소).jpg)을 참고해 양쪽 끝 기둥 안에 창호를 넣고 앞으로 돌출된 배위청의 박공 하단을 곡선으로 깎았다. [항공사진](https://commons.wikimedia.org/wiki/File:고양_서오릉_명릉_전경(항공).jpg)의 중심축과 참도 꺾임을 참고했다. 홍살문의 좌표는 확인되지 않아 정전에서 약 59 m로 추정했다. 사진은 배포 파일에 넣지 않았다.

기단의 너비와 높이, 계단 수는 지형에 맞춘 추정이다. 향로와 어로는 높이를 달리하고 동계 앞에 두 장의 디딤돌을 놓았다. 삼태극과 살대는 익릉의 형태를 참고했다. 창호 문양과 야간 조도는 재해석했다.

## 검토

[초안과 최종본](myeongneung-shrine-review.jpg)을 위아래로 비교했다. 처음에는 박공의 세로선이 너무 굵고 창호가 밤에 어두워 창살을 구분하기 어려웠다. 판재 경계를 가늘게 하고 창호 바탕을 밝게 바꿨다. 기단 뒤에도 석재 줄눈을 넣고 박공 위에 수키와 끝을 덧댔다. Blender에서 앞뒤 시점을 확인했다.

| 모델 | 삼각형 | GLB 바이트 | 그리기 호출 |
| --- | ---: | ---: | ---: |
| 정자각 | 24,274 | 1,365,876 | 3 |
| 홍살문과 참도 | 3,688 | 192,964 | 1 |

## Reproduction

Run `node scripts/gen-myeongneung.mjs`, `node tests/ikneung.mjs` and `node tests/jihwamun.mjs`. The movement test enters from outside the red gate, follows the stone path around two bends and climbs the eastern steps to the centre of the shrine. The separate stair test walks and runs in both directions. The materials and lighting use the game's common landmark path.
