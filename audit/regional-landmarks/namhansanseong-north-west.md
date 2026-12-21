# 남한산성 전승문과 우익문

[북문 전승문](gwangju-jeonseungmun.jpg)과 [서문 우익문](gwangju-uigmun.jpg)의 낮과 밤을 같은 시점에서 비교했다. 정면, 측면 상공, 성 안쪽, 출입구, 처마 순이다. 게임 로더에 지형 높이를 맞춘 바닥을 더해 모델만 비교했으며 주변 지도와 숲은 생략했다.

## 근거와 추정

- [남한산성 성문 설명](https://ko.wikipedia.org/wiki/남한산성#서문)에서 서문 폭 1.46 m, 높이 2.1 m, 홍예석 5개, 정면 3칸과 측면 1칸을 확인했다. 북문은 홍예석 10개이며 현판이 없다. 북문 개구부는 사진과 건물 윤곽으로 폭 3.06 m와 높이 3.64 m를 추정했다.
- [북문 사진](https://commons.wikimedia.org/wiki/File:남한산성_북문_(2).jpg)과 [서문 사진](https://commons.wikimedia.org/wiki/File:남한산성_서문_(2).jpg)에서 처마 아래 꽃무늬, 기둥 간격, 서문의 흰 글씨와 현판 테두리를 참고했다. 사진은 게임에 넣지 않았다. 모델과 무늬는 코드로 생성한다.
- 게임의 [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright) [전승문 외곽](https://www.openstreetmap.org/way/872191494), [우익문 외곽](https://www.openstreetmap.org/way/872191500)과 사진 위치를 대조해 중심과 각도를 추정했다. 두 문루의 높이, 통로 길이, 주변 나무와 조명은 추정이다. 북문 성벽 26 m, 서문 성벽 22 m를 모델링했다. 성 밖 계단 18단과 13단은 게임 지형을 잇기 위한 구조다.

## 시안 검토

[수정 전과 후](namhansanseong-review.jpg)에서 왼쪽은 수정 전, 오른쪽은 최종본이다. 북문은 나무가 높은 시점에서 통로를 가려 키와 수관 폭을 줄였다. 서문 현판의 금색 글씨를 사진에 맞춰 흰색으로 바꾸고 서까래 끝의 사각 장식을 둥근 꽃무늬로 그렸다. 밤에는 다섯 돌의 윤곽이 뭉개져 이음부를 넓히고 돌 사이의 명도 차를 키웠다.

| 문 | 삼각형 | 파일 크기 | 그리기 호출 |
| --- | ---: | ---: | ---: |
| 북문 | 23,872 | 1,350,516 B | 3 |
| 서문 | 22,522 | 1,287,732 B | 3 |

## 성문 통행

전승문 안쪽 바닥과 경사지 사이에서 발을 디딜 수 있는 높이보다 큰 턱이 생겼다. 안쪽 다섯 단은 높이 17.9 cm, 바깥 열여덟 단은 16.7 cm로 지형에 맞췄다. 디딤판 깊이는 42 cm다. 게임 안의 보행을 위한 추정치이며 문화재 실측값으로 사용하지 않는다.

게임의 [Terrarium 지형](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/13980/6349.png)과 오프라인 높이 지도를 같은 10 m 격자로 바꾸고 두 삼각형의 높이를 적용했다. 중앙과 양옆 다섯 경로를 양방향으로 걷고 달리며 초당 10, 20, 30, 60회씩 갱신했다. 북문에서 상세 지형 56/80, 오프라인 40/80이던 통과가 각각 80/80으로 늘었다.

### 지형별 통과 횟수

[남문과 동문 지형](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/13980/6350.png)도 같은 방식으로 확인했다. 서문은 게임이 배포하는 서울 지형 타일 `height_17_9.bin`에 속한다. 오프라인 표본은 서울과 전국 개요 지도를 게임과 같은 850 m 경계에서 섞어 생성한다.

| 문 | 상세 지형 | 오프라인 개요 |
|---|---|---|
| [남문](gwangju-jihwamun.md) | 80 → 80 | 40 → 80 |
| 북문 | 56 → 80 | 40 → 80 |
| 서문 | 80 → 80 | 같은 서울 타일 사용 |
| [동문](gwangju-jwaikmun.md) | 49 → 80 | 40 → 80 |

## Reproduction

Run `node scripts/gen-jihwamun.mjs --only north` to rebuild just Jeonseungmun. Install Noto Serif CJK KR to rebuild the full set with `node scripts/gen-jihwamun.mjs`. Run `node tests/jihwamun.mjs` to check the packed arches, tread contact and two-way travel. Tests read the local Seoul tile and both overview files. For the other three gates, sample the linked Terrarium tiles at 10 m spacing using the manifest origin. Quantize pixels to decimetres, interpolate at pixel centres and round the terrain vertices to decimetres. These fixtures let the checks run offline. The five inner steps, outer stair rise, opening dimensions and lighting are estimates. The comparison counts simulated crossings, not field measurements.
