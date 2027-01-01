# 크리틱 27차 비교 / Critic round 27 comparison

`npm run ui:visual -- --scenario design-principle/critic-r27.mjs`, Before = `origin/main` 7aacecec0, After = 이 브랜치(this branch, 시작 흐름 커밋 48e58fbf0 빌드). 두 빌드 모두 로컬 `vite preview`, SwiftShader, 영어 화면(`?lang=en&lowspec=1`, 폰은 `&touch=1`), 같은 검토 자료(`prepareCitizen`), 같은 난수 순서, 움직임 줄이기. 데스크톱 1280x720(desk), 세로 폰 390x664(sport, 터치), 배율 1.

| 화면 / View | 바뀐 점 / Change |
|---|---|
| `card` (desk, sport) | 시작 화면에서 고른 사람을 카드가 다시 묻던 두 단추('Live as this person', 'Start as myself')를 '하루 시작' 버튼 하나와 그 아래 작은 글자 버튼 '내 모습으로 하기'로 바꿨다. 바깥 누르기, Esc, 움직이기(WASD, 화살표)도 그 사람으로 시작한다. 소개 줄에 보이던 자료 한 줄('Bakjaehun (43) Seoul Yangcheon-gu / Unemployed (박재훈 ...)')은 이름, 나이, 거주지와 겹쳐 빼었다. / The card no longer asks again about the person already picked on the start screen: one 'Start the day' button with a small 'Play as myself instead' text button below. Tapping outside, Esc or moving (WASD, arrows) also starts as that person. The raw data row shown as the intro line is gone (it repeated name, age and home). |

- 두 빌드는 시작 후보 순서가 달라 카드의 사람이 다르다 (Before Park Jaehun, After Park Suncheol / Kwon Myeongjin). 카드가 일찍 떠서 After 사진은 아직 실루엣이며, 옷이 다 입혀지면 그려진다. / The two builds draw different start candidates, so the person differs. The card opens earlier, so the After photo is still the silhouette; it is drawn once the outfit is ready.
- 'Mok Bldg 5', 'Seongsan Bldg 2'처럼 행정동 번호를 건물 동으로 읽던 것은 같은 브랜치 뒤 커밋에서 'Mok 5-dong', 'Seongsan 2-dong'으로 고쳤다 (이 그림 뒤). / Numbered dongs read as apartment buildings ('Mok Bldg 5') are fixed in a later commit on this branch ('Mok 5-dong'), after these images.
- 카드는 큰 지도, 메뉴, 폰이 열리면 닫히고, 열려 있으면 뜨지 않는다 (탐침). / The card closes when the big map, menu or phone opens and does not open over them (probe).
- 배경은 검토용 무늬로 지웠다. / The world is masked.
