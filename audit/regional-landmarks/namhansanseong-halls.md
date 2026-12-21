# 남한산성 행궁의 내행전과 외행전

[내행전](gwangju-naehaengjeon.jpg)과 [외행전](gwangju-oehaengjeon.jpg)을 낮과 밤에 정면, 사선 상공, 뒤쪽, 실내, 처마 아래에서 비교했다. 게임의 로더와 지형 높이를 사용했다. 주변 전각과 숲은 생략했다.

## 근거

- [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [내행전](https://www.openstreetmap.org/way/873374982)과 [외행전](https://www.openstreetmap.org/way/872196111) 윤곽에서 지붕의 폭과 깊이를 각각 약 19.96 m × 14.20 m, 20.26 m × 14.76 m로 추정했다. 중심과 각도도 이 윤곽에 맞췄다.
- [내행전 정면](https://commons.wikimedia.org/wiki/File:Korea_Namhansanseong_Fortress_10_(13956679728).jpg)의 다섯 칸과 흰 창호, [외행전 정면](https://commons.wikimedia.org/wiki/File:Korea_Namhansanseong_Fortress_06_(13956678988).jpg)의 일곱 칸과 녹색 창살, 주련 여섯 폭을 참고했다. 사진을 게임에 넣지 않았다. 주련은 사진을 보고 다시 조판해 한자와 서체가 다를 수 있다.
- 전각 높이, 실내, 기단과 야간 조명은 추정했다. 내행전 병풍은 해와 달, 다섯 봉우리, 물결과 소나무를 단순화해 그렸다. 계단은 실제 단수를 복원하지 않고 게임의 지형을 연결했다. 내행전은 7단, 왼쪽 앞이 특히 낮은 외행전은 15단이다.

## 시안 검토

[위 두 줄은 초안, 아래 두 줄은 최종본](haengjeon-review.jpg)이다. 각 쌍에서 내행전이 먼저 나온다. 초안은 열린 세 칸 너머에 판벽만 보였고 밤에는 목재와 단청이 모두 갈색으로 보였다. 창호를 안쪽에도 달고 문고리와 기둥 사이 들보를 더했다. 야간에는 청록과 적색을 분리하고 기와의 밝기를 낮췄다. Blender에서 앞뒤를 대조하며 처마 끝의 잡상과 솟은 기왓골, 경사면에 드러난 기단 옆면을 확인했다.

| 전각 | 삼각형 | 파일 크기 | 그리기 호출 |
| --- | ---: | ---: | ---: |
| 내행전 | 19,002 | 1,149,372 B | 3 |
| 외행전 | 22,374 | 1,321,876 B | 3 |

## 외행전 앞 계단과 뒤편

바깥 계단 왼쪽의 턱을 줄이기 위해 게임 지형에 맞춰 단 높이를 19 cm에서 20 cm로 조정했다. 디딤돌 받침은 땅속으로 20 cm 연장했다. 이 치수는 추정이다. 중앙문과 협문, 계단 가장자리를 10, 20, 30, 60 Hz에서 양방향 걷기와 달리기로 확인했다. 같은 지형과 경로에서 통과한 표본이 176회 중 160회에서 176회로 늘었다.

지도 파일 `m_1_0.bin`의 (35,19) 구역에서 대체할 건물 중심은 외행전에서 약 2.2 m, 등 뒤 별동 중심은 약 11.1 m 떨어져 있다. 외행전에만 10 m 반경을 써서 지도의 별동을 유지한다. 별동의 실제 용도는 확인하지 않았다.

## Reproduction

Run `node scripts/gen-haengjeon.mjs` with Noto Serif CJK KR installed. Run `node tests/jihwamun.mjs` for the two halls, Hannamru and the four fortress gates. Rays test open central bays, closed wings and step heights. Walking and running use the centreline terrain samples in both directions.
