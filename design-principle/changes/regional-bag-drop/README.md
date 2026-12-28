# 여수공항 수속 동선 / Yeosu check-in hall

청사 입구의 셀프 수속기와 양쪽 끝의 위탁 수하물 기기를 한영 표지로 구분합니다. 위탁 기기의 화면에는 가방 그림이 보이고, 선반 아래에는 표가 나오는 홈이 있습니다. 계단 위 표지와 대합실은 같은 01번 탑승구를 안내합니다.

The entrance kiosks and the two bag-drop stations have separate bilingual signs. A suitcase on the screen marks the bag-drop machine. Its ticket slot is visible beneath the shelf. The stairs and departure lounge point to the same Gate 01.

- Before `c86b06c20209d51a7eb4f0e05f62e8b4c9aa839c`
- After `cf6bcba723422c343903d9d46c70169da7c99af3`
- Chrome, ko-KR, DPR 1, vertical field of view 66°, camera 1.70 m above the terminal reference plane. Same RSU scene, lighting and camera positions on both builds.
- ui:visual via design-principle/visual-review.mjs. The comparison isolates the 3D scene. Mobile uses touch emulation. No phone hardware or full-game HUD.
- 여수공항의 3D 청사만 따로 불러와 같은 위치에서 비교했습니다. 모바일은 실제 휴대폰이 아닌 터치 화면 에뮬레이션입니다. 배치는 게임용으로 단순화했습니다.

| 시점 / View | Local X, Z (m) | PC 960×540 | Touch 390×844 |
| --- | --- | ---: | ---: |
| 셀프 수속 / check-in | 1.59, 19.59 | 0.62% | 1.39% |
| 수하물 위탁 / bag-drop | 7.14, 13.40 | 6.13% | 20.65% |
| 보안검색대 너머 탑승구 / gate | 0, 19.54 | 1.42% | 0.74% |

표는 변경된 픽셀 비율입니다. 각 폴더에서 변경 전후와 차이 이미지를 볼 수 있습니다. Percentages show changed pixels. Each folder includes the before, after and difference images.
