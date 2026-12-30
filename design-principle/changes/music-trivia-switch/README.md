# City trivia switch on short landscape phones / 낮은 가로 화면의 지역 상식 스위치

At 480x320, scrolling to the end of the playlist hid the switch under the header while its explanation stayed on screen. The switch now stands beside its text, and the notes use 11 px type in the two-column layout. Portrait screens are unchanged.

480x320에서 재생 목록 끝까지 내리면 설명만 남고 스위치는 머리줄 밑으로 숨었습니다. 스위치를 설명 옆에 두고, 두 칸 배치의 안내 글을 11 px로 줄였습니다. 세로 화면은 그대로입니다.

`mobile-before.png`, `mobile-after.png`, `mobile-diff.png`: 480x320, touch, Korean and English, phone page in the `tests/music-focus.mjs` fixture. Before is `main` at d75b1053a with its own `phone.css`. Not compared: the full game page and a real phone. / 전체 게임 화면과 실제 휴대폰은 비교하지 못했습니다.
