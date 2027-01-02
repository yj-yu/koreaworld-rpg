# Keep the game open / 게임 화면 유지

[English](#english) | [한국어](#한국어)

## English

Before `6fd987eb54fed52fb965cea47017f28160384801` from main. After `fd9325a48eadd432e2f7702a2ef0160efe531e59` from the fix branch. Each folder pairs one state with its Korean (ko) or English (en) UI. In each, compare the before, after and diff images for PC (1280 x 720), portrait touch (390 x 844) and landscape touch (844 x 390). The comparisons use the same local game state and display size on both builds.

- version shows a new build during play. The disappearing update toast is intentional. The current page keeps running.
- context shows a lost WebGL canvas after eight visible clock ticks. The status clears on recovery without a button that restarts the game.
- fallback shows a WebGPU failure. Only the dedicated WebGL button will reopen the game.

These are focused UI captures from npm run ui:visual. They use built page scripts, styles and translations with a plain canvas, controlled version responses and an accelerated timer. They do not reproduce a physical device losing memory, the browser toolbar or the operating system closing a process.

## 한국어

메인의 `6fd987eb54fed52fb965cea47017f28160384801`와 작업 브랜치의 `fd9325a48eadd432e2f7702a2ef0160efe531e59`를 비교했습니다. 각 폴더에는 상태별 한국어(ko) 또는 영어(en) 화면이 있습니다. 같은 상황에서 변경 전(before), 변경 후(after), 차이(diff)를 PC 1280 x 720, 휴대폰 세로 390 x 844, 가로 844 x 390으로 촬영했습니다.

- version은 플레이 중 새 빌드가 나온 상황입니다. 누르면 화면을 다시 여는 알림이 사라지고 그대로 플레이합니다.
- context는 WebGL 연결이 끊겨 화면이 보이는 동안 타이머가 여덟 번 지난 상황입니다. 복구를 기다린다는 안내만 보이고 연결이 돌아오면 사라집니다.
- fallback은 WebGPU가 멈춘 상황입니다. WebGL로 전환하는 전용 버튼을 직접 눌러야 게임을 다시 엽니다.

npm run ui:visual에서 게임 빌드의 페이지 스크립트, 스타일, 번역을 사용했습니다. 차이를 분리하기 위해 배경을 단색으로 두고 배포 응답과 타이머를 제어했습니다. 실제 기기의 메모리 부족, 브라우저 도구 막대, 운영체제가 탭을 종료하는 장면은 이 비교에 포함되지 않습니다.
