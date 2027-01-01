# 순회 그림자극단 / Touring shadow theatre

문화 달력에 새로 생긴 진입 버튼과 그 안에서 열리는 극단 화면을 확인합니다. 기존 달력에는 극단이 없어 진입 전 달력과 비교했습니다.
대전 유성구를 위치 자료로 전달하면 달력에는 강원 강릉시가 표시됩니다. 같은 브라우저에서 극단의 저장 기록을 지운 뒤 각 언어의 동선을 진행했습니다.
첫 행은 원본 크기입니다. 다른 행은 왼쪽에서 오른쪽, 위에서 아래 순으로 봅니다. 주황색은 변경된 픽셀입니다.

The new entry opens a separate theatre dialog. For views that had no previous counterpart, the reference is the same calendar before entry.
The location fixture supplies Daejeon Yuseong. The calendar displays Gangneung. It clears the theatre keys at the start of each language. No city camera is visible.
The first comparison is full size. Read each subsequent sheet left to right, top to bottom. Orange marks pixel changes.

Before `7912d5ae67b313e0eb33e71abc6b506b3af0d9c4` / After `848853cdf0486da85ea2c94c94743c66b388792e`

최신 기준 `f6973ca6937696b0726a44d95b2f5bc7466577bd`에서 달력을 다시 촬영했습니다. 한영 PC와 모바일 네 조건 모두 동일합니다.

Recapturing the entry on this base produced identical calendar images for both languages and devices.

Chromium, Asia/Seoul, DPR 1, 1280 × 720 desktop, 390 × 844 touch. Korean and English.

`npm run ui:visual -- --before <base> --after <branch> --scenario design-principle/shadow-troupe.mjs --out <dir>`

[플레이 방법 / Play guide](../../shadow-troupe-guide.md)

**00** 문화 달력 / Calendar / calendar

**01** 연습과 공연 / Rehearsal and plays / first, leap, stage, fork, screen, wharf, loom

**02** 순회와 연출 / Tour and directing / map, ledger, duet, cues, commission, guest

**03** 조명과 장식 / Lighting and mobiles / prism, trace, maker, custom, festival, encore, balance, knots, hang

**04** 편지와 작품 / Letters and craft / letter, promise, beads, rays, fold, cut, lantern

**05** 천과 행렬 / Textiles and parade / needle, curtain, shuttle, textiles, banners, march

**06** 전시장 / Gallery / gallery, docent, designer, retrace

**07** 단원과 초청 상영 / Company and festival / cast, audition, baton, memory, residence, postcard, journey, programme

## ko / pc

| | Before | After | Diff |
|---|---|---|---|
| 00 | ![before](ko-pc/00-before.png) | ![after](ko-pc/00-after.png) | ![diff](ko-pc/00-diff.png) |
| 01 | ![before](ko-pc/01-before.jpg) | ![after](ko-pc/01-after.jpg) | ![diff](ko-pc/01-diff.jpg) |
| 02 | ![before](ko-pc/02-before.jpg) | ![after](ko-pc/02-after.jpg) | ![diff](ko-pc/02-diff.jpg) |
| 03 | ![before](ko-pc/03-before.jpg) | ![after](ko-pc/03-after.jpg) | ![diff](ko-pc/03-diff.jpg) |
| 04 | ![before](ko-pc/04-before.jpg) | ![after](ko-pc/04-after.jpg) | ![diff](ko-pc/04-diff.jpg) |
| 05 | ![before](ko-pc/05-before.jpg) | ![after](ko-pc/05-after.jpg) | ![diff](ko-pc/05-diff.jpg) |
| 06 | ![before](ko-pc/06-before.jpg) | ![after](ko-pc/06-after.jpg) | ![diff](ko-pc/06-diff.jpg) |
| 07 | ![before](ko-pc/07-before.jpg) | ![after](ko-pc/07-after.jpg) | ![diff](ko-pc/07-diff.jpg) |

## ko / mobile

| | Before | After | Diff |
|---|---|---|---|
| 00 | ![before](ko-mobile/00-before.png) | ![after](ko-mobile/00-after.png) | ![diff](ko-mobile/00-diff.png) |
| 01 | ![before](ko-mobile/01-before.jpg) | ![after](ko-mobile/01-after.jpg) | ![diff](ko-mobile/01-diff.jpg) |
| 02 | ![before](ko-mobile/02-before.jpg) | ![after](ko-mobile/02-after.jpg) | ![diff](ko-mobile/02-diff.jpg) |
| 03 | ![before](ko-mobile/03-before.jpg) | ![after](ko-mobile/03-after.jpg) | ![diff](ko-mobile/03-diff.jpg) |
| 04 | ![before](ko-mobile/04-before.jpg) | ![after](ko-mobile/04-after.jpg) | ![diff](ko-mobile/04-diff.jpg) |
| 05 | ![before](ko-mobile/05-before.jpg) | ![after](ko-mobile/05-after.jpg) | ![diff](ko-mobile/05-diff.jpg) |
| 06 | ![before](ko-mobile/06-before.jpg) | ![after](ko-mobile/06-after.jpg) | ![diff](ko-mobile/06-diff.jpg) |
| 07 | ![before](ko-mobile/07-before.jpg) | ![after](ko-mobile/07-after.jpg) | ![diff](ko-mobile/07-diff.jpg) |

## en / pc

| | Before | After | Diff |
|---|---|---|---|
| 00 | ![before](en-pc/00-before.png) | ![after](en-pc/00-after.png) | ![diff](en-pc/00-diff.png) |
| 01 | ![before](en-pc/01-before.jpg) | ![after](en-pc/01-after.jpg) | ![diff](en-pc/01-diff.jpg) |
| 02 | ![before](en-pc/02-before.jpg) | ![after](en-pc/02-after.jpg) | ![diff](en-pc/02-diff.jpg) |
| 03 | ![before](en-pc/03-before.jpg) | ![after](en-pc/03-after.jpg) | ![diff](en-pc/03-diff.jpg) |
| 04 | ![before](en-pc/04-before.jpg) | ![after](en-pc/04-after.jpg) | ![diff](en-pc/04-diff.jpg) |
| 05 | ![before](en-pc/05-before.jpg) | ![after](en-pc/05-after.jpg) | ![diff](en-pc/05-diff.jpg) |
| 06 | ![before](en-pc/06-before.jpg) | ![after](en-pc/06-after.jpg) | ![diff](en-pc/06-diff.jpg) |
| 07 | ![before](en-pc/07-before.jpg) | ![after](en-pc/07-after.jpg) | ![diff](en-pc/07-diff.jpg) |

## en / mobile

| | Before | After | Diff |
|---|---|---|---|
| 00 | ![before](en-mobile/00-before.png) | ![after](en-mobile/00-after.png) | ![diff](en-mobile/00-diff.png) |
| 01 | ![before](en-mobile/01-before.jpg) | ![after](en-mobile/01-after.jpg) | ![diff](en-mobile/01-diff.jpg) |
| 02 | ![before](en-mobile/02-before.jpg) | ![after](en-mobile/02-after.jpg) | ![diff](en-mobile/02-diff.jpg) |
| 03 | ![before](en-mobile/03-before.jpg) | ![after](en-mobile/03-after.jpg) | ![diff](en-mobile/03-diff.jpg) |
| 04 | ![before](en-mobile/04-before.jpg) | ![after](en-mobile/04-after.jpg) | ![diff](en-mobile/04-diff.jpg) |
| 05 | ![before](en-mobile/05-before.jpg) | ![after](en-mobile/05-after.jpg) | ![diff](en-mobile/05-diff.jpg) |
| 06 | ![before](en-mobile/06-before.jpg) | ![after](en-mobile/06-after.jpg) | ![diff](en-mobile/06-diff.jpg) |
| 07 | ![before](en-mobile/07-before.jpg) | ![after](en-mobile/07-after.jpg) | ![diff](en-mobile/07-diff.jpg) |
