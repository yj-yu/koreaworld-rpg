# 시군 생활 단추 / County life control

기준은 main 5261f3df0090c5d078eea81bb0fbfceaecfd5f79이며 수정본 커밋은 PR 본문에 표시한다. 두 버전 모두 같은 시민 생활 모듈 진입 조건에서 기록을 시작하기 전의 단추 두 개만 비교했다. 실제 모듈과 번역기를 사용하고 걷기만 대역으로 제공했다. 전체 거리 풍경이나 다른 HUD와의 충돌은 이 비교에 포함되지 않는다.

The PR identifies the proposed commit. Both sides use the real NPC controls and translator with the same minimal walker, before starting a journal. The visual comparison isolates the two buttons, excluding the 3D scene and other HUD elements. Chromium, CSS pixels, DPR 1, Asia/Seoul, reduced motion, fresh storage. See journal-ko and journal-en for Korean and English.

| 입력 / Input | 크기 / Viewport | 차이 / Changed KO · EN |
| --- | --- | --- |
| PC | 1280 × 720 | 0.62% · 0.65% |
| 세로 터치 / Portrait touch | 390 × 844 | 2.18% · 2.42% |
| 가로 터치 / Landscape touch | 844 × 390 | 1.42% · 1.89% |

기존 단추는 변형된 말풍선 안에서 줄이 바뀌며 가로 화면 위로 잘렸다. 수정본에서는 일정 따라가기 위에 14px 글자와 44px 높이의 터치 영역으로 표시되고 지도·사진·모달·실내에서는 숨는다.

The transformed bubble previously wrapped the label and clipped it in landscape (top −86px KO, −35px EN). The journal now sits above Follow schedule on one line (top 120px in both languages, 44px touch target, 14px type), hidden in map, photo, modal and indoor modes.
