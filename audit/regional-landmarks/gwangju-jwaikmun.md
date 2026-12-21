# 남한산성 동문 좌익문

[주간과 야간](gwangju-jwaikmun.jpg)을 정면, 사선 상공, 성 안쪽, 통로, 현판 순으로 비교했다. 게임의 랜드마크 로더와 현장 좌표의 지형 높이를 사용했다. 주변 도로와 숲은 생략했다.

## 근거와 추정

- [동문 설명](https://ko.wikipedia.org/wiki/남한산성#동문)을 따라 폭 3.10 m, 높이 4 m의 개구부에 아홉 홍예석을 쌓았다. 정면 세 칸, 측면 두 칸이다. 접힌 문짝 표면은 31 cm × 16 cm 간격으로 철판을 나누고 못과 띠쇠를 올렸다.
- [정면](https://commons.wikimedia.org/wiki/File:Namhansanseong_east.jpg)과 [측면](https://commons.wikimedia.org/wiki/File:Namhansanseong_eastgate.jpg) 사진에서 오른쪽으로 높아지는 성벽, 바위, 밧줄과 깃발을 참고했다. 현판은 오른쪽부터 左翼門으로 읽힌다. 모델과 무늬는 코드로 만들었다. 깃발 문양은 단순화했다.
- [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [문루 외곽선](https://www.openstreetmap.org/way/872191484)에서 위치와 회전각을 구했다. 성벽 24 m 구간과 통로 깊이 6.96 m, 지붕과 석축 높이, 수목, 조명은 추정이다. 계단은 지형에 맞춰 바깥 12단과 안쪽 7단을 뒀다. 높이는 각각 17 cm와 17.9 cm, 너비는 3.10 m, 디딤면 깊이는 42 cm다. 계단 치수는 게임용 추정이다.

## 시안 검토

[위쪽 초안과 아래쪽 최종본](jwaikmun-review.jpg)을 같은 카메라에서 비교했다. 초안은 우측 비탈이 비어 있고 여장 단차 아래로 석재가 수직으로 끊겼다. 돌을 길게 엇갈려 쌓고 바위와 이끼, 난간을 더했다. 물결치는 깃발 여섯 폭이 처마를 가리지 않게 양쪽에 배치했다. 밤에는 석축보다 바위를 어둡게 두고 계단 모서리를 강조했다. Blender에서도 두 버전의 앞뒤를 확인했다.

지하 석재를 줄여 삼각형 26,838개에서 23,252개로 줄었다. 최종 파일은 1,264,816 B이며 그리기 호출 3회, 텍스처 4장이다.

## Reproduction

Run `node scripts/gen-jihwamun.mjs` with Noto Serif CJK KR installed, then `node tests/jihwamun.mjs`. Seven inside steps and twelve outside steps follow the slope. The test measures the arch, its nine wedge faces and eight joints, compares each tread with the walking surface and traverses all four gates on foot at both speeds in both directions.
