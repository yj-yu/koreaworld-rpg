# 청주 217번 송암 출발 / Cheongju route 217 from Songam

청주 217번은 송암에서 출발해 일신여자고등학교에서 돌아 송암에 도착한다.
기존 승차 안내에는 송암만 보였다. 이제 승차 전에 회차지 이름을 확인할 수 있고,
정류장 목록에서는 송암에서 일신여자고등학교를 거쳐 다시 송암으로 돌아오는 경로가 보인다.
다음 정류장은 송암1리이며 06:00 출발은 여전히 추정 시각이다.

Route 217 starts and ends at Songam. The departure board now identifies the
turnaround at Ilsin Girls' High School. The stop list shows the outbound and
return legs together. Songam 1-ri remains the next stop, and the 06:00
departure is still marked as an estimate.

## 승차 안내 / Departure board

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 터치 / Touch (3.60%) | ![송암 출발 변경 전](board/mobile-before.png) | ![송암 출발 변경 후](board/mobile-after.png) | ![Touch board changes](board/mobile-diff.png) |
| PC (1.03%) | ![PC board before](board/pc-before.png) | ![PC board after](board/pc-after.png) | ![PC board changes](board/pc-diff.png) |

## 정류장 목록 / Stop list

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 터치 / Touch (0.23%) | ![정류장 목록 변경 전](sequence/mobile-before.png) | ![정류장 목록 변경 후](sequence/mobile-after.png) | ![Touch list changes](sequence/mobile-diff.png) |
| PC (0.07%) | ![PC list before](sequence/pc-before.png) | ![PC list after](sequence/pc-after.png) | ![PC list changes](sequence/pc-diff.png) |

## 비교 조건 / Capture conditions

지역 버스 화면이 없는 `main` 기준점 `7dcfcd0d93` 대신 수정 전 `07a282be0b`와 수정 후 `7a4dfdc9a9`를 비교했다.
[휴대폰 단독 테스트](../../../tests/regional-phone.py)와 [화면 비교 도구](../../visual-review.mjs)를 사용했다.
청주에서 정류장 번호 `cheongju-CJB270000267`을 검색한 뒤 217번을 선택했다.
두 화면 모두 한국어, 2026년 12월 28일 월요일 05:00, 터치 360 x 740, PC 1280 x 720 조건이다.
주황색은 달라진 픽셀이다. 승차 안내에서 회차지 이름이 두 번째 줄에 표시되어 아래 안내문도 한 줄 내려갔다.
실제 게임 월드와 도로 주행은 이 비교에서 제외했다.

The comparison uses pre-fix revision `07a282be0b` and updated revision
`7a4dfdc9a9` because `main` at `7dcfcd0d93` lacked this screen. The
standalone phone harness served the same Cheongju pack on both sides.
Only `public/phone/transit/screens.js` differed in the capture.
In Chromium with Korean UI and the clock fixed at 05:00 KST on Monday,
December 28, 2026, select Cheongju, search for `cheongju-CJB270000267`
and open route 217. The visual review tool isolated the phone at
360 x 740 touch and 1280 x 720 desktop, with scale 1 and reduced motion.
Orange marks changed pixels. The longer board label wraps, shifting the
note below it down one line. This comparison excludes world rendering and driving.
