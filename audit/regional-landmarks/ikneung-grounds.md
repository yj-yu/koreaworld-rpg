# 고양 서오릉 익릉 능침과 홍살문

[정자각과 함께 본 배치](ikneung-axis.jpg)에서 홍살문과 향로, 어로, 정자각, 능침의 방향을 확인했다. 실제 게임 로더와 지형을 사용하고 나무와 주변 건물은 제외했다. [능침](goyang-ikneung-neungchim.jpg)과 [홍살문](goyang-ikneung-hongsalmun.jpg)은 각각 다섯 시점에서 왼쪽 낮, 오른쪽 밤 순서다.

## 근거와 한계

- [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [능역 외곽](https://www.openstreetmap.org/way/461481317)과 [정자각](https://www.openstreetmap.org/way/480318770)을 기준으로 봉분 중심을 정자각 북동쪽 약 64 m에 놓았다. [항공사진](https://commons.wikimedia.org/wiki/File:고양_서오릉_익릉_전경(항공).jpg)에서 뒤가 꺾인 곡장과 난간, 석수의 상대 위치를 참고했다.
- [능침 정면](https://commons.wikimedia.org/wiki/File:고양_서오릉_익릉_능침정면2_미술_2009년(출처_국립문화재연구소).jpg)을 참고해 혼유석, 장명등, 망주석 한 쌍, 문석인과 무석인, 석마를 배치했다. 석물의 표정과 의복은 단순화했다. 지형 높이를 2 m 간격으로 읽어 난간과 벽을 경사에 맞췄다.
- [홍살문](https://commons.wikimedia.org/wiki/File:고양_서오릉_익릉_홍살문_미술_2009년(출처_국립문화재연구소).jpg)의 기둥과 살대, 삼태극 및 두 줄의 참도를 참고했다. 홍살문의 정확한 좌표를 확인하지 못해 정자각 중심에서 남서쪽 약 59 m로 추정했다. 참도 보행면은 지형에서 향로 12.8 cm, 어로 6.5 cm, 동쪽 계단으로 꺾이는 길 8.4 cm 높이를 따른다. 돌 사이의 좁은 틈은 보행면을 이어 놓았다.
- 사진은 배포 파일에 넣지 않았다. 치수와 조명은 추정이며 야간에는 달빛 아래에서 형태가 구분되도록 색을 조정했다.

## 시안 검토

[위쪽 초안과 아래쪽 최종본](ikneung-grounds-review.jpg)을 비교했다. 처음에는 야간에 잔디가 회색으로 보이고 삼태극 색이 갈색으로 뭉쳤다. 잔디와 세 안료의 야간 색을 분리했다. 문석인과 무석인의 소매와 얼굴, 관모, 검, 석마의 갈기와 발굽을 보강했다. Blender로 앞뒤 형태를 확인했다.

| 모델 | 삼각형 | GLB 바이트 | 그리기 호출 |
| --- | ---: | ---: | ---: |
| 능침과 석물 | 20,196 | 852,968 | 1 |
| 홍살문과 참도 | 3,684 | 192,728 | 1 |

## Reproduction

Run `node scripts/gen-ikneung-grounds.mjs`, `node tests/ikneung.mjs` and `node tests/jihwamun.mjs`. The checks cover placement relative to the shrine, the gate opening and pillars, both stone paths, the mound, lantern and figures, and the shrine stairs.
