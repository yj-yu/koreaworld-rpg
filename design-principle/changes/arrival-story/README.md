# 깃든 순간과 시계 / Arrival story and clock

[디자인 원칙](../../ui-ux/README.md) / [Design principles](../../ui-ux/README.en.md)

기존의 보라색 창을 메뉴와 같은 어두운 배경으로 바꿨다. 상황과 소원을 먼저 읽고 동등한 선택지를 한 목록에서 고른다. 마음 상태를 열면 모형 추정, 삶의 만족도와 해당하는 이유를 볼 수 있다. 그냥 지켜보기, 계속 묻기, 숫자 키와 제한 시간은 유지한다. 넓은 가로 폰에서는 문장과 선택지를 나란히 놓는다.

The arrival card uses the menu palette. Read the situation and wish, then choose from a single list. State of mind reveals the model estimate, life satisfaction and any reasons. Watching, opting out, number keys and the time limit still work. Wide landscape phones show the scene beside its choices.

PC의 시계와 뉴스는 같은 영역 안에서 배치한다. 너비 431 ~ 660px에서는 한 줄로 나란히, 그 밖에서는 위아래로 보인다. 거리와 따라가기 버튼 사이에도 여백을 둔다.

On desktop the clock and news share one container. They sit side by side at 431 to 660px and stack elsewhere. The Follow button leaves space after the route distance.

| 화면 / View | 변경 전 / Before | 변경 후 / After |
| --- | --- | --- |
| 깃든 순간 / Detail | ![기존 창](pc-detail-before.png) | ![변경한 창](pc-detail-after.png) |
| PC 1280 × 720 | ![PC before](pc-before.png) | ![PC after](pc-after.png) |
| PC 641 × 729 | ![시간과 뉴스가 겹침](narrow-before.png) | ![시간과 뉴스가 분리됨](narrow-after.png) |
| 모바일 / Touch 390 × 844 | <img src="mobile-before.png" width="230" alt="세로 변경 전"> | <img src="mobile-after.png" width="230" alt="세로 변경 후"> |
| 모바일 / Touch 844 × 390 | ![가로 변경 전](landscape-before.png) | ![가로 변경 후](landscape-after.png) |

한국어 게임에서 정상국과 광고 문자 장면을 고정해 캡처했다. 비교용으로 브라우저에서 장면 데이터를 지정했고 게임의 장면 선택 규칙은 유지했다. 시간, 행인, 뉴스 수와 남은 시간은 조금씩 다르다. 높이가 부족하면 카드 안에서 스크롤할 수 있다.

Captures use the Korean game with the same citizen and advertising text scene, fixed through browser fixtures. The game still picks scenes normally. Time, pedestrians, news count and timer progress vary. The card scrolls when vertical space is limited.

[마음 상태 펼치기 / Expanded state of mind](narrow-expanded.png)

권능 알림은 장면이 끝난 뒤 표시한다. 이미 보이는 알림은 장면과 자리를 나눈다.

New power notifications wait until the story closes. An existing notification keeps its own space.
