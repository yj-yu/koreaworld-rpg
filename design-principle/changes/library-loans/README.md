# Library card with borrowed books / 책을 빌린 뒤의 도서관 카드

- Before: `main` f3e43ed1ea. After: `d70f95fd50`. The same steps on both: borrow two books, wait ten seconds, open the card again.
- PC 960x540 in English, phone 390x844 with touch in Korean. The images are cropped to the card. The street behind it moves, so the diff shows it too.
- With books on loan the card gains one line (library, number, due date) and up to two rows (return, extend). Without a loan it is unchanged.

- 전: `main` f3e43ed1ea, 후: `d70f95fd50`. 두 화면 모두 책 두 권을 빌리고 10초 뒤 카드를 다시 열었습니다.
- PC 960x540 영어, 휴대폰 390x844 터치 한국어. 카드 부분만 잘랐습니다. 뒤의 거리는 움직여서 차이 그림에도 나옵니다.
- 빌린 책이 있으면 한 줄(도서관, 권수, 반납일)과 단추 최대 두 개(돌려주기, 미루기)가 늘고, 없으면 예전과 같습니다.
