# KO-OP / 번동 PC 검증판 / Beon PC preview

[한국어](#한국어) | [English](#english)

## 한국어

서울 강북구 번동에서 우이천을 따라가며 한 구역의 하루를 비교한다. 기존 웹판의 지형과 배치, 시민과 전국 경제 모형, 물수제비 규칙으로 만든 Godot 4.7.2 개발판이다. 인터넷이나 본게임 계정이 필요 없다.

### 시작하기

새 폴더에 압축 전체를 풀고 실행한다. `data/`와 `simulation/`은 앱 옆에 둔다. 첫 폴더 구조를 그대로 유지한다.

| 운영체제 | 실행 파일 | 확인할 사항 |
|---|---|---|
| macOS, Apple Silicon | `KO-OP-Beon.app` | 개발용 임시 서명, Apple 공증 전이다. 보안 경고로 막히면 아래 소스 실행 방법을 쓴다. |
| Windows, x64 | `KO-OP-Beon.exe` | 코드 서명 전이다. 같은 이름의 .pck 파일이 필요하다. |
| Linux, x64 | `./KO-OP-Beon.x86_64` | 함께 있는 .pck와 OpenGL 3.3 이상을 지원하는 환경이 필요하다. |

Mac에서 직접 실행 파일을 만들지 않고 확인하려면 신뢰하는 공식 [Godot 편집기](https://godotengine.org/download/archive/)에서 `source/project.godot`를 열고 프로젝트를 실행한다. 인접한 데이터 폴더를 그대로 읽는다. 편집기 실행 시 날짜 계산과 물수제비를 쓰려면 Node 22.23.3을 설치한 뒤 압축을 푼 최상위 폴더에서 다음 명령을 실행한다. 보안 설정을 변경할 필요가 없다.

```sh
KOOP_NODE="$(command -v node)" /Applications/Godot.app/Contents/MacOS/Godot --path source
```

### 해볼 일

1. **도시 탐사**에서 좌클릭 드래그로 회전하고 휠로 확대한다. WASD로 중심을 이동하고 Q와 E로 높이를 조절한다. Shift는 가속, R은 시점 복원, F1은 화면 표시, Esc는 탐사로 돌아가기다.
2. **시민과 경제**에서 다른 시민을 골라 시간 막대와 다음 일정을 본다. 평일과 공휴일을 바꾸고 30분 단위로 이동한다. 아래 실험에서 날짜와 가정 임금을 바꿔 계산한다. 대안 시급은 전국 경제 모형의 1주차부터 적용한다. 시작 주(0주차)와 다른 정책의 변경 이력은 그대로 유지한다. 개별 시민의 일정과 임금은 바꾸지 않는다. 표시한 수와 일정은 모형 표본과 추정이다.
3. **물수제비**에서 스페이스나 단추를 한 번 눌러 힘을 모은다. 막대가 다 찰 때 다시 누른다. 카메라가 돌을 따라가며 수면과 만나는 지점을 보여 준다. 다시 보기로 점수를 추가할 수 없다. 기록은 실행 중에만 남고 본게임 경험치와 세이브에는 반영하지 않는다.
4. **모델 비교**에서 보행등과 공동현관을 바꾸고 기본형과 설치된 최상위 모델을 비교한다. 도시에서는 거리마다 다른 단계를 사용한다. 종료한 뒤 `data/ultra/`를 임시로 폴더 밖에 옮기고 다시 열면 중간 모델이 나온다. `data/detail/`도 옮기면 기본형으로 돌아간다. 복원 후 다시 실행한다. 지형, 소품 배치와 시뮬레이션은 유지된다.
5. **웹 위치 복사**는 바라보는 중심의 좌표 링크를 만든다. **위치 붙여넣기**는 번동 중심 구역 안의 좌표만 읽는다. 클립보드는 직접 요청할 때만 접근한다. 링크를 자동으로 열지 않으며 시간, 계정, 지갑이나 세이브는 전송하지 않는다.

별도 JS 실행 파일 없이도 미리 계산한 두 날짜와 탐사, 모델 비교를 사용한다. 외곽 도시와 강변 식생, 창문, 조명은 시각화용이다. 보행과 운전, 상점 결제, 실내, 고유 교량, 전체 저장과 온라인 연결은 개발 계획에 있다.

## English

Explore a day in Beon-dong, Gangbuk-gu, Seoul. This offline Godot 4.7.2 preview uses the web terrain, placements, citizen and national economy models, and stone-skipping rules. No network connection or game account is required.

### Start

Unzip the whole archive into a new directory. Keep the app beside `data/`, `simulation/` and the accompanying .pck on Windows or Linux. Launch `KO-OP-Beon.app` on Apple Silicon, `KO-OP-Beon.exe` on Windows x64 or `./KO-OP-Beon.x86_64` on Linux x64 with OpenGL 3.3 or later. These are local development builds. macOS uses an ad hoc signature without Apple notarization. Windows code signing is pending.

If macOS blocks the development binary, use a trusted [Godot editor](https://godotengine.org/download/archive/) to import and play `source/project.godot`. The adjacent data folder is read directly. To enable local experiments and throws in the editor, use the command above with Node 22.23.3 from the top level of the extracted directory. Keep OS protections enabled.

### Try it

1. Drag to orbit and scroll to zoom. WASD moves the centre, Q/E adjusts height and Shift increases speed. R resets, F1 toggles the interface and Esc returns to exploration.
2. Choose a resident and step through half-hour intervals. Compare the weekday and holiday. Set a different date and wage and simulate the day. The alternative wage applies from week 1 of the national model. Week 0 and the history of every other policy stay the same. A resident's schedule and pay are independent. Activity counts are samples.
3. Choose Skip stones. Press Space or the button once to wind up, then press at peak power to release. Replay a throw without scoring twice. Practice results last only for the session and do not affect web saves or rewards.
4. Compare a path light and a shared entrance. In town the camera distance controls each placement. To exercise fallback, close the app and move `data/ultra` out of the folder, then `data/detail`. Reopen after each step. Put them back to restore detail.
5. Copy the view centre as a web link or paste coordinates in the central kilometre. Only the two buttons access the clipboard. Links are never opened automatically. Time, identity, wallet and saves are separate.

Without the JS runtime, two precomputed days, exploration and model inspection remain available. Distant buildings, bank vegetation, windows and lighting are illustrative. Walking, driving, commerce, interiors, dedicated bridges, complete saves and network play are future milestones.

## 출처와 권리 / Source and rights

[KO-OP (yj-yu/koreaworld-rpg)](https://github.com/yj-yu/koreaworld-rpg) | [개발 계획 / Plan](docs/CLIENTS.md)

코드는 AGPL-3.0-or-later, 자체 제작 모델은 CC BY-SA 4.0이다. 지도에는 © OpenStreetMap contributors 등의 자료를 사용한다. 원출처별 이용 조건을 검토한 뒤 배포한다. 개발판에는 원본 클라이언트와 규칙이 `source/`와 `simulation/`에 있으며 관련 조건은 `licenses/`에 있다.

Code is AGPL-3.0-or-later. Original KO-OP models are CC BY-SA 4.0. Maps include © OpenStreetMap contributors. Review individual terms before redistribution. The preview includes client source in `source/`, shared code in `simulation/` and notices in `licenses/`.
