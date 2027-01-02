# 프로야구 선수 / Pro baseball player

- Before `439de23bd358a15c9b2a6b0cbf865dc1dde18849` on origin/main
- After `d2c6bbbad946a46b3aa12e467305e25745438176` on feat/kbo-player-career
- Chrome, ko-KR, Asia/Seoul, 1280 x 720 keyboard and mouse, 390 x 844 touch, DPR 1, low graphics.

두 커밋의 원본을 로컬에서 열고 [비교 시나리오](scenario.mjs)를 `npm run ui:visual`로 실행했다. 같은 크기의 화면에서 배경과 관련 없는 조작부를 가렸다. 폴더마다 PC와 세로 폰의 이전, 이후, 차이 그림이 있다. 별도 모델이나 외부 방은 사용하지 않았다.

Each directory contains Before, After and Diff for desktop and portrait touch. Run the [scenario](scenario.mjs) with `npm run ui:visual -- --before <main-url> --after <branch-url> --out <folder> --scenario design-principle/changes/kbo-career/scenario.mjs` against two local Vite servers. The tool masks the scene and unrelated controls. No live room is used.

| 화면 / View | 비교한 상태 / Conditions |
| --- | --- |
| [phone](phone) | 휴대폰 알바 첫 화면 / First page of the phone's jobs app |
| [jobs](jobs) | 처음 지원하는 직업 / First locked job on the jobs tab |
| [tryout](tryout) | 입단 테스트 첫 문제 / First tryout question |
| [contract](contract) | LG 투수 계약 / LG pitcher contract |
| [duty](duty) | 홈구장 안내와 퇴근 / Directions to the home park and end shift |
| [lineup](lineup) | 잠실 두산 대 LG 1회초 / Top of the first at Jamsil, Doosan at LG |
| [pay](pay) | LG 투수의 첫 탈삼진 정산 / First strikeout by the LG pitcher |
| [stats](stats) | 첫 정산 뒤 계약과 기록 / Career totals after payment |
| [gate](gate) | 고척 입구, 직업 카드와 버스 안내 / Contract and bus prompt at the Gocheok entrance |

기존 버전에는 프로야구 직업이 없어 직업, 시험, 계약, 기록은 첫 잠긴 직업인 어부로 비교했다. 근무 카드가 없는 경우 배경만 보인다. 명단과 정산은 같은 경기 모듈에 같은 공을 입력했다. 관람 버튼을 누르기 전 일감 창과 휴대폰에서는 버튼을 숨긴다. 고척에서는 근무 카드 크기에 맞게 아래 안내가 내려가고 홈구장 이동 버튼을 누를 수 있는지 확인한다. 시간이나 도착 안내 문구는 실행 시점에 따라 다를 수 있다.

Main has no baseball job. Its first locked job, fishing, is the reference for the new job, tryout, contract and stats. An empty duty view means there was no shift card. Both lineup and pay use the same match engine and pitch. The entrance check tests the travel button's hit area while the bus prompt is present. Arrival text and clocks can vary across runs.
