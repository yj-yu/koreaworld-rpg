# KO-OP 한국 전역 로컬 검증판 / Korea local playtest

## 한국어

PC에서 배포용 웹 게임 한 벌을 로컬로 실행합니다. 전국을 여행하고 시민과 대화하거나 운전, 비행, 집과 상점, 일과 소비를 같은 규칙으로 시험할 수 있습니다. 웹의 기능과 지역별 데이터 범위가 그대로 적용됩니다. 인물과 경제는 모형 추정이며 위치, 건물 외형과 영업 정보에는 추정이 포함됩니다. 언리얼 빌드와 스팀 출시는 별도 단계입니다.

### 시작

1. ZIP을 한 폴더에 전부 풉니다. 안에 든 `World.zip`은 그대로 둡니다.
2. Python 3.9 이상, WebGL 2 지원 브라우저를 준비합니다. macOS에서는 터미널에서 이 폴더로 이동해 `python3 play.py --open`을 실행하세요. Linux도 같습니다. Windows에서는 `Play.bat` 또는 `py -3 play.py --open`을 사용합니다. 별도 Python 패키지는 필요 없습니다.
3. 브라우저에서 혼자 하기를 선택하세요. 시작 주소는 기본적으로 `http://127.0.0.1:47361/`입니다. 한국어는 주소 끝에 `?lang=ko`를 붙여 선택할 수 있습니다. 탭을 닫은 뒤 터미널에서 Ctrl+C로 종료합니다.
4. 파일을 확인하려면 `python3 play.py --verify`를 실행합니다. Windows에서는 `python3` 자리에 `py -3`을 씁니다. 이 검사는 동봉된 목록과의 일치 여부를 확인합니다.

로컬 진행 기록은 해당 브라우저 프로필과 주소에 저장됩니다. 진척을 유지하려면 포트 번호까지 같은 주소로 다시 엽니다. 개인 기록을 배포 사이트에서 자동으로 가져오거나 올리지 않습니다. 이동 전에 게임의 저장 코드를 별도로 보관하세요. 코드가 지원하는 기록만 옮겨집니다. 인물별 데이터는 아래 개발 문서의 별도 호환 검사 대상입니다.

기본값은 로컬 모드입니다. 실시간 서비스, 외부 지형, 멀티플레이는 오프라인 동작을 보장하지 않습니다. `--online`은 외부 서비스 요청을 허용하는 선택 사항이며 로컬 주소에서의 접속은 서비스 정책에 따라 달라집니다. 다른 프로그램이 포트를 사용 중이면 `--port 47362`처럼 다른 번호로 개인 기록이 별도인 세션을 열 수 있습니다.

## English

Play the entire web release locally on a PC. Travel across the country, meet citizens, drive, fly, enter homes and stores, work and spend money with the same rules. Features and regional coverage follow the web release. People and the economy are model estimates. Some locations, facades and business details are approximate. The Unreal build and Steam distribution are separate milestones.

### Start

1. Extract the entire ZIP into a folder. Leave the inner `World.zip` intact.
2. Use Python 3.9 or newer and a WebGL 2 browser. From this folder run `python3 play.py --open` in a terminal on macOS or Linux. On Windows run `Play.bat` or `py -3 play.py --open`. No third-party Python packages are needed.
3. Choose solo play. The default address is `http://127.0.0.1:47361/`. Append `?lang=en` to start in English. Close the tab and press Ctrl+C in the terminal to stop the local service.
4. To check the files against the supplied index run `python3 play.py --verify`. Replace `python3` with `py -3` on Windows.

Progress belongs to the browser profile and local origin. Return on the same port to resume. The launcher does not automatically copy personal records from or to the public site. Keep a backup of the in-game save code before moving. Only records supported by that code travel with it. The developer guide covers separate checks for character data.

Local mode is the default. Live services, external terrain and multiplayer may be unavailable offline. The optional `--online` switch permits external requests. Individual services may reject local origins. If the default port is busy use e.g. `--port 47362` for a separate local session with separate storage.

## 출처와 개발 / Source and development

- `Contents.json`의 `source`가 게임 원본을 가리킵니다. 실행 도구는 같은 저장소의 `tools/pc/world`에 있습니다. / The `source` entry in `Contents.json` identifies the game revision. The launcher is under `tools/pc/world` in that repository.
- [클라이언트 설계 / Client design](https://github.com/yj-yu/koreaworld-rpg/blob/main/docs/CLIENTS.md)
- [언리얼 프로젝트 / Unreal project](https://github.com/yj-yu/koreaworld-rpg/blob/main/apps/unreal/README.md)
- 코드와 데이터 조건은 각각 `LICENSE`, `LICENSE-DATA.md`, `NOTICE`, `docs/ASSETS.md`, `docs/OPEN-SOURCE-CREDITS.md`를 확인하세요. / See those files for applicable source, asset and third-party terms.
