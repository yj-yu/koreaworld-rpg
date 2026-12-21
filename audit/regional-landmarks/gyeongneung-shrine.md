# 서오릉 경릉 정자각과 참도

[두 능침과 정자각, 홍살문](gyeongneung-axis.jpg)을 게임 지형 위에 함께 놓고 확인했다. [정자각](goyang-gyeongneung.jpg)과 [홍살문](goyang-gyeongneung-hongsalmun.jpg)도 다섯 방향에서 따로 촬영했다. 왼쪽은 낮이고 오른쪽은 밤이다. 주변 수목과 건물은 제외했다.

## 위치와 형태

- [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [정자각](https://www.openstreetmap.org/way/480318768) 외곽과 [능역 경계](https://www.openstreetmap.org/way/480317956)를 사용했다. 정전 중심에서 앞쪽으로 약 92 m 지점에서 경계가 좁아져 홍살문을 약 91 m에 두었다. [항공사진](https://commons.wikimedia.org/wiki/File:고양_서오릉_경릉_전경(항공).jpg)의 두 언덕과 정자각, 참도 방향을 대조했다.
- [정자각 정면](https://commons.wikimedia.org/wiki/File:고양_서오릉_경릉_정자각_미술_2005년(출처_국립문화재연구소).jpg)에서 박공 폭과 곡선, 밝은 용마루와 기둥 아래 흰색 띠, 창호를 참고했다. 뒷면의 경사가 기단을 뚫지 않도록 바닥 높이를 잡아 정면 기단이 사진보다 높다. 양쪽 계단은 지형에 맞춰 서쪽 7단, 동쪽 16단으로 구성했다.
- [홍살문](https://commons.wikimedia.org/wiki/File:고양_서오릉_경릉_홍살문_미술_2009년(출처_국립문화재연구소).jpg)의 양쪽 살대 다섯 개씩과 삼태극, 기둥 위쪽의 띠를 표현했다. 길 양옆의 줄은 낮아 넘어갈 수 있게 했다. 돌길의 두 높이를 구분하고 끝에서 동계까지 두 번 꺾어 연결했다.
- 홍살문 위치, 치수, 장식과 야간 조도는 추정이다. 사진은 참고용이며 배포 파일에 넣지 않았다.

## 검토

[위쪽 초안과 아래쪽 수정본](gyeongneung-shrine-review.jpg)을 대조했다. 처음에는 정면을 가리는 박공의 폭이 넓고 지붕이 높았다. 배위청 처마 폭과 용마루 높이를 줄였다. 높이 드러난 기단은 아래쪽 석재를 어둡게 하고 돌림띠를 더했다. 동계 앞 마지막 디딤돌을 넓혀 참도와 연결했다. Blender에서 앞뒤 형상을 검토하고 게임 보행 코드로 홍살문 바깥부터 정자각 중앙까지 이동했다.

| 모델 | 삼각형 | GLB 바이트 | 그리기 호출 |
| --- | ---: | ---: | ---: |
| 정자각 | 25,234 | 1,424,348 | 3 |
| 홍살문과 참도 | 7,454 | 384,860 | 1 |

## Reproduction

Run `node scripts/gen-gyeongneung.mjs`, `node tests/ikneung.mjs` and `node tests/jihwamun.mjs`. The tests cover the axis, separate path heights, stair approach, collision, open central bay, walking and running in both directions, night materials and GLB budgets.
