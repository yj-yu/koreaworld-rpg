# 고양이로 하루 / A day as a cat

- Before main `e150688c932988fd9d9f2f93af34c17b385bc8d1`
- After game code `0c9e616c42340acb736fe9e9f47cd46ee0d05e3a`
- Chromium, ko-KR, Asia/Seoul, DPR 1, reduced motion. PC 1280×720, touch 390×844, 320×670 and 844×390.

고양이 도감의 첫 방문 상태에서 출발했습니다. 도감 카드에 진입 버튼을 추가하고, 누르면 별도 대화상자에서 골목을 고릅니다. 기존 카드 비교는 catalogue에 있습니다. 새 화면은 진입 전 카드를 공통 기준으로 삼았습니다. 두 버전에서 카드 생성 함수와 도감 정보, 실제 CSS를 추출해 같은 단독 카드 환경에서 npm run ui:visual로 비교했습니다. 전체 도시와 다른 카드, 네이티브 기기, 운영 서버는 이 비교에 포함되지 않습니다.

The catalogue pair compares the existing empty collection card and its new action. New dialogs use the prior entry card as their common before state. The isolated fixture uses the card creation and guide handlers from each revision, a fresh cat book, the quest stylesheet and the actual feature modules. It supplies the host shell and a local save adapter. The comparison excludes surrounding cards, city streaming, native devices and production servers. The subsequent commit only adds review material.

| View | 화면 |
|---|---|
| catalogue, directory | 도감 진입과 골목 선택 / collection and street list |
| school, lesson | 연습 과정과 문제 / practice |
| day, night | 산책과 동행 / daytime and escort |
| rescue, tracking, mail | 구조와 추적, 우편 / rescue, clues and delivery |
| relay, playback | 연속 임무와 경로 재생 / campaigns and replay |
| builder, evidence, water, forecast | 설계와 분석 / editor and diagnostics |
| cup | 골목 운동회 / local cup |

각 폴더의 before, after, diff 파일은 같은 해상도에서 비교한 결과입니다. Each directory contains matched before, after and diff PNGs for all four viewports.
