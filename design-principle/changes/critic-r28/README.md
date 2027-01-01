# 크리틱 28차 비교 / Critic round 28 comparison

`npm run ui:visual -- --scenario design-principle/critic-r28.mjs`, Before = 이 브랜치 15009edf41 빌드, After = 같은 브랜치에 28차 고침을 더한 빌드. 두 빌드 모두 로컬 `vite preview`, SwiftShader, 영어 화면(`?lang=en&lowspec=1`, 폰은 `&touch=1`), 같은 검토 자료(`prepareCitizen`), 같은 난수 순서, 움직임 줄이기. 데스크톱 1280x720(desk), 세로 폰 390x664(sport, 터치), 가로 폰 844x340(sland, 터치), 배율 1. 시작한 뒤 성남 수진1동(서울 밖)으로 옮겨 찍었다.

Both builds are local `vite preview` builds with SwiftShader, the English screen, the same review data, the same random sequence and reduced motion. Desktop 1280x720, phone portrait 390x664 and phone landscape 844x340 (touch), scale 1. After the start the player is moved to Sujin 1-dong in Seongnam (outside Seoul).

| 화면 / View | 바뀐 점 / Change |
|---|---|
| `map-head` | 지금 장소 글이 제목 옆에서 가운데 아이콘 줄 위로 겹쳐 그려졌고(데스크톱 My life, Friends, Quests, Search 4개, 가로 폰 3개), 큰 지도에는 같은 글이 두 번 있었다. 이제 제목 아래 작은 한 줄 하나이고 아이콘 줄 왼쪽 끝 앞에서 말줄임, 전체 글은 마우스 올림(title). 서울 밖 장소 글의 괄호 한국어 '(수진1동 수정구 성남시 경기)'도 없어졌다 (서울과 같은 꼴). / The place label used to be drawn over the centre icon row (4 icons on desktop, 3 on the landscape phone) and the big map showed it twice. It is now one small line under the title that ends with an ellipsis before the icon row, with the full text as its tooltip. The reversed Korean bracket outside Seoul is gone, as in Seoul. |
| `quests-head` | 같은 정리. 데스크톱에서 'Progress' 뒤 장소 글이 My life, Friends 아이콘을 덮던 것이 없어졌다. 'Progress' 펼치기는 Esc 앞 오른쪽 끝으로 옮겨 가로 폰(844x340)에서도 아이콘 줄을 덮지 않는다. / Same layout. On desktop the label after 'Progress' no longer covers the My life and Friends icons. The 'Progress' toggle moved to the right end before Esc, so it does not cover the icon row on the landscape phone (844x340) either. |
| `phone-weather` | 폰 홈 날씨 줄 뒤 '(평년 추정)'이 한국어로 남던 것이 '(seasonal estimate)'로. 장소 글과 따로 옮긴다. / The phone home weather line ends in '(seasonal estimate)' instead of untranslated Korean. The place and the note are translated separately. |

- 받아들일 시험(비평 `__wh`, 장소 글과 같은 머리의 button, kbd, strong, details가 2 px 넘게 겹치는 쌍): Before 데스크톱 큰 지도 5, Quests 2, 가로 폰 큰 지도 4, Quests 1, 세로 폰 0. After 모두 0, 한 창에 장소 글 하나. / Acceptance probe (label boxes overlapping head controls by more than 2 px): before 5, 2, 4 and 1 pairs, after 0 everywhere, with one place label per window.
- 배경은 검토용 무늬로 지웠다. 시계와 날씨 값(구름, -4도)은 찍은 때의 값이다. / The world is masked. Clock and weather values are those of the capture.
