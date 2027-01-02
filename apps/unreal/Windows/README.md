# KO-OP PC / Unreal Engine 5

## 한국어

이 ZIP은 윈도우용 개발판 실행 도구다. 엔진과 게임 데이터는 별도로 준비한다.

1. 이미 이 버전의 저장소가 있다면 그 안의 `apps\unreal\Windows\start-cinematic.cmd`를 두 번 누른다. 기존 PC 모델과 작업 폴더를 그대로 쓴다.
2. 처음이라면 ZIP을 풀고 `KO-OP-PC.cmd`를 두 번 누른다. 필요한 도구를 확인하고 설치 전에 묻는다. Epic Games Launcher에서 Unreal Engine 5.6 이상을 설치한 뒤 다시 실행한다. Visual Studio 2022 C++, Git, Python 3.10 이상, Node.js 22.18 이상도 필요하다.
3. 처음 동의하면 아래에 적힌 버전의 원본 약 4 GB를 `%USERPROFILE%\KO-OP\koreaworld-rpg`에 받는다. 엔진 외에 빌드 여유 공간 40 GB 이상을 권한다. 첫 실행은 재질 준비, C++ 컴파일과 셰이더 생성으로 오래 걸릴 수 있다. 기존 저장소를 자동으로 업데이트하거나 초기화하지 않는다.
4. 게임 시작 후 현재 거리가 준비되면 언리얼 화면이 열린다. F8이나 Alt+Tab으로 두 창을 오간다. 상점과 생활 메뉴는 원본 창에 있다. WASD로 이동하고 마우스로 둘러본다. F로 차에 타고 내린다. G로 비행 슈트를 전환한다. 비행 중에는 Space로 올라가고 Ctrl로 내려온다. 기본 실행은 진행을 저장하지 않는다.

압축을 푼 폴더의 명령 프롬프트에서 아래 명령을 쓸 수 있다.

| 하려는 일 | 명령 |
|---|---|
| 설치 확인만 | `KO-OP-PC.cmd -Check` |
| 새 ZIP의 버전으로 갱신 후 실행 | `KO-OP-PC.cmd -Update` |
| 기존 저장소 선택 | `KO-OP-PC.cmd -Folder "D:\games\koreaworld-rpg"` |
| 송도에서 자유 이동만 | `KO-OP-PC.cmd -Direct` |
| 송도의 비 오는 저녁 | `KO-OP-PC.cmd -Weather rain -At 2026-09-12T19:30:00+09:00` |
| 같은 시점에 웹 기본 모델 비교 | 위 명령 끝에 `-Base` 추가 |
| 부산에서 시작 | `KO-OP-PC.cmd -Place busan` |

게임과 에디터를 닫고 새 ZIP 전체를 별도 폴더에 푼다. `-Check`는 다운로드 없이 설치 상태를 확인하고 현재 커밋과 ZIP 커밋이 다르면 둘을 표시한다. 기본 실행은 현재 버전을 유지한다. 설치 경로를 바꿨다면 확인과 갱신 때 같은 `-Folder`를 지정한다.

`-Update`는 이 실행기로 설치한 원본에서만 동의 후 진행한다. Git에 이미 있는 파일을 재사용한다. 이전 배포본 `081a6d4`의 원래 브랜치는 보존한다. 다른 브랜치, 수정한 추적 파일, 다른 원격 저장소 또는 128단계 안에서 현재 커밋을 찾을 수 없는 버전에서는 갱신을 중단한다. 직접 작업하는 저장소에서는 기존 Git 절차를 따른다. 도구 설치가 완료되면 의존성 목록과 Node.js 실행 환경이 그대로인 동안 재설치를 건너뛴다.

플레이할 때는 ZIP의 `KO-OP-1080p.cmd`를 연다. 저장소 안에서는 `apps\unreal\Windows\start-cinematic.cmd -Realtime`을 쓴다. 전용 형상을 켜고 초당 60장을 목표로 내부 해상도를 조절한다. 두 실행기는 설치 폴더와 저장을 공유한다. 이전 버전이라면 아래 갱신 절차를 따른다.

`KO-OP-PC.cmd`의 실사 설정은 3840×2160, 내부 해상도 100%, 프레임 제한 해제를 요청한다. 실제 적용값은 GPU와 디스플레이에 따라 달라진다. 위치, 날씨 또는 시각을 지정하면 이동만 시험하는 직접 조작 모드로 열린다.

## English

This ZIP launches the Windows development build. It requires a separately installed engine and the game source.

1. If you already have this version, double-click `apps\unreal\Windows\start-cinematic.cmd` in that checkout to reuse your local source and PC art.
2. For a first installation extract the ZIP and double-click `KO-OP-PC.cmd`. The launcher checks requirements and asks before installing tools. Install Unreal Engine 5.6 or later through Epic Games Launcher and run again. You also need Visual Studio 2022 C++, Git, Python 3.10+ and Node.js 22.18+.
3. On approval the first run fetches about 4 GB of source at the revision below to `%USERPROFILE%\KO-OP\koreaworld-rpg`. Allow at least 40 GB of free build space in addition to the engine. Initial texture preparation, compilation and shaders can take time. Existing checkouts keep their branch and edits.
4. Choose Start in the game. Unreal opens once the street is ready. Use F8 or Alt+Tab to return to the same session for shops and menus. Move with WASD, look with the mouse, press F for a car and G for the suit. Space ascends and Ctrl descends. The default session leaves saves untouched.

From Command Prompt in the extracted folder, use `KO-OP-PC.cmd -Check` for a dry run, `-Folder "D:\games\koreaworld-rpg"` for a local checkout or `-Place busan` for Busan. For a rainy evening use `-Weather rain -At 2026-09-12T19:30:00+09:00`. Repeat with `-Base` to compare the original models.

Close the game and editor, then extract the entire new ZIP to a separate directory. Use the same `-Folder` if you chose one earlier. `KO-OP-PC.cmd -Check` compares the installed and pinned commits offline. By default the installed version stays in use. To advance it, run `KO-OP-PC.cmd -Update` and confirm.

Only the starter's own install can advance. Git reuses local files and retains the original branch on migration from the first ZIP at `081a6d4`. A different branch or remote, tracked edits or failure to prove a forward update within 128 commits stops the update. Manage a contributor checkout through Git. Installed tools are reused while the lockfile and Node.js ABI and architecture match.

For play, open `KO-OP-1080p.cmd` from the ZIP or run `apps\unreal\Windows\start-cinematic.cmd -Realtime` in the checkout. This enables detailed models and adjustable internal resolution targeting 60 fps. Both launchers share the installation and saves. If the installed version predates this preset, follow the update steps below.

`KO-OP-PC.cmd` requests 3840×2160 at 100% internal resolution and uncapped frame rate. Actual settings depend on the GPU and display. Use `-Direct` to explore Songdo. Selecting a place, weather or time also starts this travel test.
