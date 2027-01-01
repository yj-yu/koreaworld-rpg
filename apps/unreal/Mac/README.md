# KO-OP Unreal for Mac mini

## 한국어

이 ZIP은 소스에서 빌드하는 개발용 실행기다. UE 5.6 이상 5.x 에디터, 해당 버전이 지원하는 Xcode와 Metal 도구, Git, Python 3.10 이상, Node.js 22.18 이상과 npm이 필요하다. Xcode를 한 번 열어 초기 설정을 마친다. ZIP에는 엔진과 게임 데이터가 없다.

1. ZIP 전체를 풀고 터미널에서 `Start.command`가 있는 폴더로 이동한다. `bash Start.command --check`는 다운로드 없이 도구와 에디터를 점검한다. 엔진 위치가 다르면 `UE_ROOT="/Volumes/Games/UE_5.6" bash Start.command --check`처럼 Engine의 상위 폴더를 지정한다. 실행 때도 같은 설정을 쓴다.
2. `Start.command`를 열거나 `bash Start.command`를 실행한다. 처음에는 이 문서 끝의 커밋을 GitHub에서 받아 `~/Developer/koreaworld-rpg-ue`에 준비한다. 외장 드라이브를 쓰면 항상 같은 절대 경로를 지정한다. 예를 들어 `KOOP_DIRECTORY="/Volumes/Games/KO-OP" bash Start.command`로 실행한다.
3. npm 의존성, 필요시 Chromium, UE 코드와 셰이더를 준비하는 동안 터미널을 열어 둔다. 원본 게임 창에서 시작을 누른다. F8 또는 fn+F8로 언리얼 창을 오간다. 시작 설정은 `mini`이고 기본 로컬 저장 이름도 `mini`다.

| 원하는 작업 | 터미널 명령 |
|---|---|
| 임시로 플레이 | `bash Start.command --temporary` |
| 저장 이름 선택 | `bash Start.command --slot 서울` |
| 1080p 플레이 | `bash Start.command --realtime` |
| 고사양 화면 시험 | `bash Start.command --cinematic` |
| 새 ZIP의 커밋으로 갱신하고 실행 | `bash Start.command --update` |

1080p 플레이는 `Play-1080p.command`로도 연다. 같은 설치 폴더와 `mini` 저장을 쓴다. 전용 형상을 켜고 초당 60장을 목표로 내부 해상도를 조절한다. 기기가 나나이트를 지원하지 않으면 원본 형상을 유지한다.

일반 실행은 설치된 버전을 유지한다. 갱신할 때는 게임과 에디터를 닫고 **새 ZIP**을 풀어 그 안에서 실행한다. Git으로 변경분을 받고 기존 커밋이 새 버전의 이력에서 확인될 때만 앞으로 이동한다. 충돌, 수정된 파일, 별도 작업 브랜치 또는 이력 확인 실패 시 중단한다. 이전 맥 미니 ZIP을 그대로 설치한 폴더는 갱신할 때 옛 브랜치를 보존한다.

직접 복제한 저장소라면 그 안의 `apps/unreal/Mac/start-mini.command`를 쓴다. 해당 작업 폴더의 버전 관리는 평소 쓰던 Git 절차를 따른다.

## English

This development starter builds the game from source. Install a UE 5.x editor from 5.6 onward, the corresponding Xcode with Metal tools, Git, Python 3.10+ and Node.js 22.18+ with npm. Complete Xcode setup once. The ZIP contains no engine or game data.

1. Extract the whole ZIP. In its folder run `bash Start.command --check` to check the toolchain and editor offline. For an external engine use `UE_ROOT="/Volumes/Games/UE_5.6"` before both commands.
2. Open `Start.command` or run `bash Start.command`. The first launch downloads the revision linked below into `~/Developer/koreaworld-rpg-ue`. To install elsewhere, set the same absolute path on each launch, for example `KOOP_DIRECTORY="/Volumes/Games/KO-OP" bash Start.command`.
3. Keep Terminal open for npm setup, Chromium if needed, compilation and shader preparation. Start in the original game window. Use F8 or fn+F8 to switch views. The default profile and save slot are both named `mini`. Use `--temporary`, `--slot NAME` or `--cinematic` to try another configuration.

Use `Play-1080p.command` or `bash Start.command --realtime` for the same installation and `mini` save with detailed models and adjustable render resolution targeting 60 fps. Hardware without Nanite keeps the original geometry.

Ordinary launches keep the installed version. Close the game and editor before running `bash Start.command --update` from a **newer ZIP**. Git reuses the previous objects and checks for a forward update in a 128-commit depth window. Edits, unrelated branches and unverified history stop the update. Migrating the earlier pinned ZIP keeps its original branch. In a development checkout, use the repository's own `apps/unreal/Mac/start-mini.command` and update through your usual Git workflow.
