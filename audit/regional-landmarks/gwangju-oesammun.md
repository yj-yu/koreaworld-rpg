# 남한산성 행궁 외삼문과 행각

[낮과 밤](gwangju-oesammun.jpg)에 정면, 상공, 안쪽, 오른쪽 통로와 북쪽 행각을 확인했다. 게임 로더에서 주변 건물과 나무를 빼고 현장 좌표의 지형 높이를 적용했다.

## 근거와 추정

- [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [가운데 문](https://www.openstreetmap.org/way/893880483), [남행각](https://www.openstreetmap.org/way/893880482), [북행각](https://www.openstreetmap.org/way/893880484) 외곽에서 좌표와 방향을 구했다. 세 지붕의 전체 폭은 약 49 m로 추정했다. 게임에서는 남쪽 인접 건물과 겹치지 않도록 남행각 끝을 0.96 m 줄여 전체 폭을 약 48 m로 맞췄다. 북행각 끝 지면이 중앙보다 3 m 이상 높아져 지붕과 기단 높이를 나누었다.
- [정면 사진](https://commons.wikimedia.org/wiki/File:Korea_Namhansanseong_Fortress_03_(14143317345).jpg)을 참고해 중앙 문은 닫고 양옆은 열었다. [행각 측면 사진](https://commons.wikimedia.org/wiki/File:Korea_Namhansanseong_Fortress_04_(13956678708).jpg)에서 서까래 끝 꽃무늬, 창살과 회벽의 돌무늬를 참고했다. 사진을 배포 파일에 넣지 않았다.
- 문 높이, 창 수, 조명과 계단 치수는 추정이다. 앞 계단은 세 줄로 나눠 10단을 쌓았고, 뒤 4단은 게임 지형에 맞췄다. 오른쪽 뒤 계단 일부는 높은 지면에 묻힌다. 양쪽 행각은 외관만 구현했다.

## 시안 검토

[위쪽 초안과 아래쪽 최종본](oesammun-review.jpg)에서 석축과 회벽, 통로 안쪽을 비교했다. 처음에는 평평한 석축과 균일한 돌무늬가 반복됐다. 돌마다 너비와 돌출 깊이를 달리하고 계단 위에 덮개돌과 나무 살대를 추가했다. 밤에 나무와 돌이 구분되도록 기둥과 행각 아래를 다르게 밝혔다. Blender에서 앞뒤 지붕 높이와 계단 연결도 확인했다.

긴 행각의 기와를 구성하는 면을 줄이고 지하 석재를 덜어냈다. 최종 GLB는 삼각형 24,150개, 1,391,912 B, 그리기 호출 3회와 텍스처 4장이다.

## Reproduction

Run `node scripts/gen-oesammun.mjs` and `node tests/jihwamun.mjs`. The test checks both side passages against separate terrain profiles at walking and running speed in both directions. It also measures all front and rear treads and checks the closed centre.
