# 남한산성 남문 지화문

[완성본 낮과 밤](gwangju-jihwamun.jpg)에서 정면, 동남쪽, 성 안쪽, 통로, 현판 순으로 볼 수 있다. 게임의 랜드마크 로더와 지형 표본을 사용하고 주변 숲은 생략했다.

[첫 모델과 수정본](jihwamun-review.jpg)의 윗줄은 첫 시안이다. 성돌의 줄눈이 너무 평행했고 밤에는 단청과 기둥이 모두 황갈색으로 보였다. 아랫줄에서는 성돌의 줄 높이와 면 깊이를 바꾸고 단청과 기둥의 야간 색을 나눴다. 여장 벽돌의 감춰진 면을 덜어 삼각형 28,176개를 23,456개로 줄였다. 파일은 1,618,912바이트에서 1,364,436바이트로 작아졌다. 두 버전 모두 그리기 호출은 3회다.

## 근거와 추정 범위

- [남한산성 남문 설명](https://ko.wikipedia.org/wiki/남한산성#남문)의 홍예 폭 3.35 m, 높이 4.75 m, 길이 8.60 m, 홍예석 17개, 정면과 측면 각 3칸을 적용했다. 폭은 석재 사이 거리다. 문짝이 열린 곳의 유효 폭은 이보다 좁다.
- [남문 사진](https://commons.wikimedia.org/wiki/File:Namhansanseong_South.jpg)은 돌 색과 지붕의 곡선, 현판, 기둥 간격을 비교하는 데 썼다. 사진이나 위성 영상은 배포 파일에 사용하지 않았다.
- 위치와 방향은 게임에 수록된 [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 건물 윤곽을 기준으로 추정했다. 성문 양쪽을 포함한 32 m 구간만 모델링했다. 성벽 높이, 문루 치수, 단청과 야간 조명은 추정이다.
- 게임 지형의 성 안쪽 도로와 남쪽 입구 사이에는 6 m가 넘는 높이 차가 있다. 내부 통로에서 북쪽으로 내려가는 32단은 이 차이를 잇는다. 오프라인 지형에서는 남쪽에도 턱이 남아 18 cm 높이의 여섯 단을 보탰다. 상세 지형에서는 이 구간을 비탈이 덮는다. 현장 계단을 실측한 결과가 아니다.

## 재생성

Run `node scripts/gen-jihwamun.mjs` with Noto Serif CJK KR installed. Run `node tests/jihwamun.mjs` to measure the opening and treads on the packed mesh and to walk and run in both directions over sampled terrain. The local gate axis is rotated by about 13.4 degrees from south. Six additional treads meet the coarse ground on the outside. The DEM adaptation, wall extent and light levels are estimates.
