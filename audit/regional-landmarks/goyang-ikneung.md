# 고양 서오릉 익릉 정자각

[낮과 밤 다섯 시점](goyang-ikneung.jpg)에서 전면, 동쪽 상공, 배면, 서계와 내부를 확인했다. 현장 지형 위에서 게임 로더로 정자각만 표시했다. 능침과 홍살문은 이 모델에 들어 있지 않다.

## 배치와 근거

- [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [정자각 외곽](https://www.openstreetmap.org/way/480318770)에서 정전의 지붕 폭을 약 17.8 m로 추정했다. [익릉 능침](https://www.openstreetmap.org/way/461481317)과 반대인 남서쪽을 향하도록 정전 중심을 기준으로 회전했다. 기존 전국 건물 자료의 높이 3.5 m짜리 대체 건물 중심이 정전에서 약 5 m 떨어져 있어 제외 반경에 포함했다.
- [정면 사진](https://commons.wikimedia.org/wiki/File:고양_서오릉_익릉_정자각.jpg)에서 박공판, 세로 기와와 월대의 밝은 돌 테두리를 살폈다. [측면 사진](https://commons.wikimedia.org/wiki/File:고양_서오릉_익릉_정자각_측면_미술_2009년(출처_국립문화재연구소).jpg)을 참고해 기둥을 두 줄로 배치하고 양옆으로 접근하도록 했다. 사진은 모델에 넣지 않았다.
- 게임 지형은 정전에서 월대 앞으로 약 2 m 낮아진다. 앞 석축이 사진보다 높고 뒷모서리 일부는 지형에 묻힌다. 서쪽 7단과 동쪽 13단은 지형에 맞춰 만든 모델의 단수다. 계단 중앙에서 가장 낮은 돌의 윗면은 지면보다 서쪽 약 9 cm, 동쪽 약 6 cm 낮아 일부가 묻힌다. 실제 계단 수, 높이, 세부 문양과 조명은 실측하지 않았다. 야간 색은 처마와 돌, 창살을 구분하기 위한 추정이다.

## 검토와 수정

[위쪽 초안과 아래쪽 최종본](ikneung-review.jpg)에서 처음에는 배위청 지붕이 정전의 양쪽 처마를 가렸다. 폭을 11.4 m에서 8.84 m로 줄이고 두 지붕이 맞물리는 선을 다시 계산했다. 기와 끝과 용마루 장식, 보 아래 공포, 낮은 난간을 더하고 기단 돌마다 색과 깊이를 달리했다. 서쪽 위 계단 아래에서 지면 바로 위로 쏜 광선이 통과해 두 계단의 석재를 기단 바닥까지 연장했다. 동서 양쪽에서 상단 두 단씩 다시 검사했다. Blender에서 같은 축척으로 앞뒤를 확인했다.

최종 모델은 삼각형 25,804개, 1,449,956 B, 그리기 호출 3회와 텍스처 4장이다.

## Reproduction

Run `node scripts/gen-ikneung.mjs` and `node tests/jihwamun.mjs`. The test checks the mesh and platform at three points on each of twenty treads. It checks the open central bay and closed wings, then traverses the terrace in both directions at walking and running speed on the packaged terrain. It checks the centre at 60 Hz and both sides at 30 Hz.
