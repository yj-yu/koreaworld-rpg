# 곡 사이 지역 상식 스위치 / City trivia switch

Chrome 터치 화면 480 × 320에서 목록 끝까지 내린 뒤 지역 상식 설정 행 전체를 가장 가까운 위치로 스크롤했습니다. 변경 후에는 한국어와 영어 모두 제목과 설명 오른쪽에 스위치가 놓입니다. 영어 화면에서 음량 조절기를 모두 보려면 조금 더 내려야 합니다.

Chrome emulated a 480 × 320 touch screen. After scrolling to the end of the playlist, the full switch row was brought into view with the nearest alignment. The switch now sits to the right of the title and description in both languages. In English a further short scroll reveals the complete volume control.

| 언어 / Language | 이전 / Before | 이후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 한국어 | ![한국어 이전](ko-before.png) | ![한국어 이후](ko-after.png) | ![한국어 차이](ko-diff.png) |
| English | ![English before](en-before.png) | ![English after](en-after.png) | ![English diff](en-diff.png) |

동일한 게임 내 휴대폰 화면에서 `public/phone/phone.css`만 교체했습니다. 두 화면 모두 마지막 항목, 게임 시각 17시, 음량 50%입니다. 테스트용 오디오 객체를 사용하고 음원 요청을 차단했습니다.

Only `public/phone/phone.css` changes between captures. Both use the same phone DOM from the branch, last item selected, 17:00 game time and 50% volume. Audio events were simulated and media requests blocked.

Before `3a56e4322e2bd88f2c0accfca2f993e42fd8a9b3`

After `f9653818605f293275268fbdd6abd961782ce115`
