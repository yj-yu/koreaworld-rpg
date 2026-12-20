# 뉴스와 프로필 간격 / News and profile spacing

## 모바일 / Mobile

| Before, main `5d4c28323` | After, `ffe79d3fc` | Diff |
| --- | --- | --- |
| ![Before](mobile-before.png) | ![After](mobile-after.png) | ![Diff](mobile-diff.png) |

영어, 터치 390 × 664, 시민 Jung Sangguk, 게임 시각 11시 08분, 미확인 뉴스 1건. 같은 조건에서 시계, 뉴스, 프로필만 분리했다. 뉴스 터치 영역과 이름이 약 5px 겹쳤다. 레벨을 다음 줄로 보내 18px 간격을 확보했다.

English, touch 390 × 664, Jung Sangguk, 11:08 in game, one unread news item. Both captures isolate the clock, news and profile. Wrapping the level replaces a 5px overlap with an 18px gap.

## 좁은 PC 창 / Narrow desktop

| Before, main `5d4c28323` | After, `f45980a9b` | Diff |
| --- | --- | --- |
| ![Before](pc-before.png) | ![After](pc-after.png) | ![Diff](pc-diff.png) |

영어, PC 431 × 729, 위와 같은 시민, 시간, 뉴스. Linux CI에서 가로로 바뀐 뉴스 버튼이 프로필과 겹쳤다. 로컬 Chrome에서 캡처한 화면은 원래 약 10px 여유가 있었다. 프로필이 쓸 수 있는 너비를 제한한 뒤 37px로 늘었다.

English, desktop 431 × 729, same citizen, time and news. The horizontal news row overlapped the profile on the Linux runner. Local Chrome had about 10px clearance before the change and 37px after constraining the profile width.
