# 고양 서오릉 홍릉 정성왕후 능침

정자각에서 바라본 오른쪽에 봉분이 하나 있고 왼쪽은 영조를 위해 남겨 둔 빈자리다. 난간석과 혼유석, 장명등을 봉분 축에 맞췄다. 곡장 양 끝과 망주석 사이로 문석인, 무석인과 석마가 이어진다. 빈자리에는 보행을 막는 충돌 영역을 두지 않았다. 이번 범위는 능침이다.

## 근거와 한계

- [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [홍릉 경계](https://www.openstreetmap.org/way/461481327)와 [정자각](https://www.openstreetmap.org/way/480318767)을 대조했다. 곡장 여섯 점을 게임 좌표로 옮기고 앞쪽을 열었다.
- [항공사진](https://commons.wikimedia.org/wiki/File:고양_서오릉_홍릉_능침(항공).jpg)과 [국립문화재연구소 정면 사진](https://commons.wikimedia.org/wiki/File:고양_서오릉_홍릉_능침정면_미술_2014년(출처_국립문화재연구소).jpg)으로 좌우와 석물의 줄을 확인했다. [석인](https://commons.wikimedia.org/wiki/File:고양_서오릉_홍릉_문석인과_무석인.jpg)과 [장명등](https://commons.wikimedia.org/wiki/File:서오릉_홍릉_근경.jpg)은 형태 참고용이다. 사진은 모델에 넣지 않았다.
- 중심에서 오른쪽 4.42 m, 봉분 반지름 3.67 m, 높이 2.27 m는 사진 비례로 추정했다. 실제 단차보다 게임 지형의 경사가 크다. 석인의 표정과 장명등의 부조는 단순화했다. 현장 야간 조도 자료가 없어 석재와 잔디의 명도만 조정했다.

## 같은 카메라에서 비교

![위는 초안, 아래는 수정본](hongneung-review.jpg)

초안의 장명등은 사각 창과 마름모가 두드러졌고 먼 거리에서는 석인이 어느 단에 서 있는지 분간하기 어려웠다. 창 위 아치와 받침, 꼭대기 장식을 더하고 두 줄의 경계석을 지형에 맞췄다. 야간에는 봉분과 잔디밭의 경계가 보이도록 했다.

![게임 로더와 지형 표본으로 본 낮과 밤](goyang-hongneung-neungchim.jpg)

## Hongneung at Seooreung

One fenced mound occupies the right side as seen from the approach. The vacant left side stays walkable. The first row above shows the draft. The revision adds curved lantern openings, relief and two courses of stone across the slope. The paired views use the browser landmark loader with sampled terrain in isolation. Scale, sculpture and night brightness are estimates. The terrain is steeper than in the photographs.

Run `node scripts/gen-hongneung-grounds.mjs` and `node tests/ikneung.mjs`. The model uses one draw call and 23,260 triangles.
