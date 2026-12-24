# 답이 셋인 카드 / Card with three answers

세로 휴대폰에서 답이 셋인 카드는 셋째 답과 건너뛰기가 카드 아래로 숨었다. 이제 두 칸씩 두 줄로 놓아 모두 보인다. 단추 높이는 44px 그대로이고 가로 화면과 PC는 바뀌지 않는다.

On an upright phone the third answer and the skip button were hidden below the edge of the card. They now sit in two rows of two, so all four show. Buttons stay 44px high. Landscape and desktop do not change.

| 390 x 664 | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 한국어 | ![before](choice-ko/mobile-before.png) | ![after](choice-ko/mobile-after.png) | ![diff](choice-ko/mobile-diff.png) |
| English | ![before](choice-en/mobile-before.png) | ![after](choice-en/mobile-after.png) | ![diff](choice-en/mobile-diff.png) |

Before: 7c6caf04b. 같은 이야기, 같은 날, 같은 답 순서다. 카드만 남기고 나머지 화면은 가렸다. / Same story, day and order of answers. Everything but the card is masked.

320 x 568 화면에서는 카드 자리가 50px도 안 되어 전후 모두 질문이 보이지 않는다. 이 변경으로 고쳐지지 않는다. / At 320 x 568 the card has less than 50px of room and shows no question, before and after. This change does not fix that.
