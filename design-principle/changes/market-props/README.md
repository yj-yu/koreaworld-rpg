# 시장 소품 25종 / 25 market props

`main` c0b4916e의 모델과 새 모델을 같은 카메라, 빛, 배경에서 그렸습니다. After와 Diff는 디테일 버전입니다. 붉은 곳이 바뀐 자리입니다.

The models on `main` c0b4916e and the new ones, drawn with the same camera, light and background. After and Diff show the detailed version. Red marks what changed.

| Before | After | Diff |
| --- | --- | --- |
| ![Before](before.jpg) | ![After](after.jpg) | ![Diff](diff.jpg) |

## 게임 화면 / In the game

왼쪽이 이전, 오른쪽이 이후입니다. 광장시장 노점, 광장시장 입간판, 망원시장 저울 순서입니다. 뒤쪽 간판, 자동차, 사람은 불러온 정도가 달라 두 장이 다릅니다.

Before on the left, after on the right: a Gwangjang Market stall, a standing menu there, and a scale at Mangwon Market. Signs, cars and people behind them differ because they had loaded to different points.

![In game](in-game.jpg)

## 세 버전 / Three versions

이전, 디테일, 일반, 멀리 순서이고 숫자는 삼각형 수입니다.

Old, detailed, standard and far, with triangle counts.

![Three versions 1](three-versions-1.jpg)
![Three versions 2](three-versions-2.jpg)

모델은 `node scripts/gen-market-prop-glbs.mjs`로 다시 만들고 `node tests/market-prop-levels.mjs`로 검사합니다. 모양은 흔한 물건을 바탕으로 한 추정이며 실측이 아닙니다.

Rebuild with `node scripts/gen-market-prop-glbs.mjs` and check with `node tests/market-prop-levels.mjs`. Shapes are estimates of common goods, not surveys.
