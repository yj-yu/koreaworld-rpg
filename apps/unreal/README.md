# KO-OP Unreal Engine 5

[한국어](#한국어) | [English](#english) | [한국 전역 / Korea](#korea) | [Art](#art)

[랜드마크 연동과 현장 검사 / Landmark workflow and scene checks](LANDMARKS.md)

## 한국어

한국 전역을 위한 독립 C++ 개발 프로젝트다. [전국 팩](#korea)에는 17개 시도의 검증 구역과 차량, 군중, 랜드마크가 들어 있다. 번동 한 구역만 필요할 때는 기본 팩으로 검증한다. UE5를 고사양 클라이언트의 첫 대상으로 두고, 같은 입력으로 하드웨어별 화질과 실행 비용을 측정한다. 설치된 엔진에서 C++ 빌드, 재질 컴파일, 화면, 패키지를 각각 확인해야 한다. Steam에 올릴 수 있는 완성 게임은 아직 준비되지 않았다.

### 처음 열기

**Mac mini에서 이어가기**　UE 5.6 이상의 5.x 버전과 호환되는 Xcode와 Metal, Python 3.10 이상, Node.js 22.18 이상을 설치한 뒤 이 저장소의 [Mac/start-mini.command](Mac/start-mini.command)를 실행합니다. 터미널에서 `bash apps/unreal/Mac/start-mini.command --check`로 먼저 확인할 수 있습니다. 엔진이 다른 경로에 있으면 `UE_ROOT`를 `Engine` 폴더의 상위 경로로 지정합니다.

첫 실행은 프로젝트 의존성을 준비하고 기본 Chrome이 없으면 Chromium을 받습니다. 원본 게임 창에서 시작을 누르면 현재 지역을 먼저 준비한 뒤 언리얼 창을 엽니다. 이 개발판에서 F8은 두 창 전환입니다. 기존 플레이어 슬롯 `mini`를 이어 씁니다. 새 슬롯은 `--slot 이름`, 저장하지 않는 시험은 `--temporary`를 사용합니다. Electron 앱이나 온라인 저장 파일은 자동으로 가져오지 않습니다. 이 경로는 맥용 언리얼 개발 실행이며 Windows 설치 파일을 만들지 않습니다.

1. 설치할 UE 5.x 버전의 [macOS](https://dev.epicgames.com/documentation/en-us/unreal-engine/macos-development-requirements-for-unreal-engine), [Linux](https://dev.epicgames.com/documentation/en-us/unreal-engine/linux-development-requirements-for-unreal-engine), [Windows](https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-and-software-specifications-for-unreal-engine) 도구 요구 사항을 먼저 확인한다. 대상은 UE 5.6 이상이다. Mac은 Xcode 전체와 해당 버전의 Metal 도구, Linux는 Epic의 해당 툴체인, Windows는 C++ 개발 환경이 필요하다.
2. 저장소에서는 루트에서 아래 명령을 실행한다. 독립 압축본은 입력 자료가 이미 들어 있다. 압축을 풀고 `KOOPWorld.uproject`가 있는 폴더에서 바로 다음 단계로 간다.

```sh
npm ci
npm run pc:unreal
cd apps/unreal
```

3. Python 3.10 이상을 사용한다. `doctor`는 로컬에서 하드웨어, 남은 공간과 설치 여부를 읽는다. 외부로 보내지 않는다. Mac에서는 Xcode 버전이 엔진이 받는 범위 안인지, Metal 컴파일러가 실제로 실행되는지도 확인한다. 자동 검색에서 원하는 엔진을 찾지 못하면 모든 명령에 `--engine "/path/to/UE_5.x"`를 붙이거나 `UE_ROOT`를 지정한다. 경로는 `Engine` 폴더의 상위다.

```sh
python3 BuildTools/prepare.py doctor
python3 BuildTools/prepare.py verify
python3 BuildTools/prepare.py all --profile mini
python3 BuildTools/prepare.py play --profile mini
```

4. `verify`는 입력 파일과 시간 순서, 좌표, 해시를 검사한다. `c++`나 윈도우의 Visual Studio가 있으면 실제 메시 판독기와 거리별 선택 규칙을 별도로 컴파일한다. `all`은 에디터 모듈 빌드, `KoopBake` 임포트, 에디터 게임 모드 시작과 화면 전환 검사를 순서대로 수행한다. 단계별 명령은 `build`, `bake`, `smoke`다. 첫 실행에서는 셰이더 컴파일과 캐시 생성에 시간이 걸린다. 첫 화면이 자동으로 닫히고 `Saved/Koop-smoke.log`에 `KOOP_VIEW_OK`가 남으면 `play`로 연다.

### 윈도우에서 한 번에 시작하기

**현재 저장소에서 PC로 플레이하려면** [`Windows/start-cinematic.cmd`](Windows/start-cinematic.cmd)를 두 번 누른다. 원본 게임 창에서 시작을 누른다. 현재 위치의 도시 자료가 준비되면 언리얼 화면이 열리며, F8로 같은 게임의 두 화면을 오간다. 생활, 상점, 지도와 문자 입력은 원본 창에서 처리한다. 창 전환이 되지 않는 환경에서는 Alt+Tab을 쓴다. 첫 실행에 의존성 설치, 원본 재질을 그리는 백그라운드 도구, UE 빌드와 셰이더 준비가 필요하다. 현재 폴더를 그대로 쓰고 브랜치를 바꾸지 않는다. 잠금 파일 변경 후에는 저장소 루트에서 `npm ci`로 의존성을 맞춘다.

언리얼 창에서 WASD와 마우스로 움직인다. F로 승하차하고 G로 비행 슈트를 전환한다. 비행 중에는 Space로 올라가고 Ctrl로 내려간다. 기본 실행은 임시 플레이이며 종료하면 진행을 저장하지 않는다. 아래 명령은 `apps/unreal/Windows`에서 실행한다.

| 하려는 일 | 실행 명령 |
|---|---|
| 설치 상태만 확인 | `start-cinematic.cmd -Check` |
| 원본 게임과 함께 실행 | `start-cinematic.cmd` |
| 송도에서 자유 이동 | `start-cinematic.cmd -Direct` |
| 송도에서 비 오는 저녁 비교 | `start-cinematic.cmd -Weather rain -At 2026-09-12T19:30:00+09:00` |
| 부산에서 원본 모델로 비교 | `start-cinematic.cmd -Place busan -Base` |
| 이미 시작한 로컬 인물 이어하기 | `start-cinematic.cmd -Slot busan` |

기본 명령은 `npm run pc:dev -- --paired --graphics cinematic`이다. `-Direct`, `-Place`, `-Weather`, `-At` 중 하나를 주면 자유 이동 검사로 전환한다. 이때 `-Place`에 전국 랜드마크 ID를 쓸 수 있다.

[`Windows/start-unreal.cmd`](Windows/start-unreal.cmd)를 [`start-unreal.ps1`](Windows/start-unreal.ps1)과 같은 폴더에 두고 두 번 누른다. 빠진 도구를 보여 주고, 동의하면 설치한 뒤 새 폴더에 게임을 받아 빌드하고 연다. 언리얼 엔진은 Epic Games Launcher에서 직접 설치한다. `-Check`를 붙이면 확인만 한다. 이 일반 실행기는 직접 만든 설치본의 `main` 브랜치만 갱신한다. 실제 윈도우에서 끝까지 실행한 기록은 아직 없다.

저장소가 없는 윈도우 PC에는 [첫 실행 도구](Windows/README.md)를 쓸 수 있다. 브랜치를 푸시한 뒤 저장소 루트에서 `python3 apps/unreal/BuildTools/starter.py ../KO-OP-PC-Windows.zip`으로 만든다. ZIP에는 실행 도구와 안내, 라이선스만 담는다. 최초 다운로드는 ZIP을 만든 커밋으로 고정한다. 기본 실행은 기존 원본을 유지한다. ZIP으로 설치한 경우에만 새 ZIP의 `KO-OP-PC.cmd -Update`로 갱신할 수 있다. 직접 복제한 저장소는 Git으로 관리한다.

### 맥 미니와 워크스테이션

저장소가 없으면 [맥 미니 첫 실행 안내](Mac/README.md)를 따른다. 배포할 커밋을 먼저 푸시하고 저장소 루트에서 `python3 apps/unreal/BuildTools/starter.py --mac ../KO-OP-Mac.zip`으로 실행기를 묶는다. 새 ZIP의 `bash Start.command --update`는 이 도구로 설치한 소스만 갱신한다. 개발 저장소의 실행기는 Git 브랜치를 바꾸지 않는다.

- Apple Silicon 맥 미니는 `mini`로 시작한다. 동시 빌드 작업 2개, 1440×900 창, 내부 해상도 100%와 일반 시간 누적 안티에일리어싱(TAA), 중심 1 km 구역을 먼저 연다. 주변 구역은 C로 켤 수 있다. 이 설정도 빌드와 임포트 과정에서는 전체 소스를 처리한다. 메모리 압박은 활성 상태 보기에서 확인한다.
- 워크스테이션은 `full`로 주변 8개 타일과 원경, 2560×1440, 내부 해상도 비율 100%를 시험한다. 두 프로필은 기기 검증 시작점이다. `--base`는 기본 모델 비교용이다. PC판의 최종 해상도와 세부 표현은 웹 예산과 독립적이다.
- Node 22.23.3을 PATH에 두면 실행 도구가 날짜와 임금 실험을 활성화한다. 로컬 계산기는 같은 JS 규칙을 쓴다. Node 없이도 평일과 공휴일 표본을 재생한다. 기본 저장은 한국 시각 30분 간격이며 연속 세계의 전체 저장과는 범위가 다르다.
- 원격 셸에서 `doctor`, `verify`, `build`를 수행할 수 있다. 화면 검증에는 실제 그래픽 세션이 필요하다. 헤드리스 검사만으로 렌더링 성공을 판단하지 않는다.

### 실사 표현 비교

실행기 ZIP에서는 윈도우의 `KO-OP-1080p.cmd`나 맥의 `Play-1080p.command`로 연다. 기본 실행기와 같은 설치본과 저장을 사용한다.

플레이할 때는 저장소 루트에서 `npm run pc:dev -- --paired --graphics realtime`을 쓴다. 실행 중인 편집기나 Development 실행 파일에는 `pc:link`와 `pc:drive`에서 같은 옵션을 준다. 독립 프로젝트는 `python3 BuildTools/prepare.py play --profile realtime`을 쓴다.

- 1920×1080 창과 초당 60장 상한을 요청한다. 시네마틱 전용 형상과 재질을 쓰고 연산량, 원경, 군중과 강수량은 선택한 시뮬레이션 단계를 따른다. 나나이트 미지원 환경에서는 원본 메시를 쓴다.
- 시간적 초해상도(TSR)로 출력 크기를 유지한다. 내부 해상도는 가로와 세로 83%에서 시작한다. GPU 지연이 이어지면 67%까지 낮추고 여유가 3초 이상 이어질 때 한 단계씩 100%까지 올린다. GPU 시간이 없으면 현재 값을 유지한다. 초당 60장 달성 여부는 기기와 장소별로 확인한다.
- 로그의 `KOOP_REALTIME`에서 요청 비율과 GPU 시간을 확인한다. 콘솔에서 `r.ScreenPercentage`를 직접 바꾸면 제어를 넘긴다. [엔진 동적 해상도](https://dev.epicgames.com/documentation/en-us/unreal-engine/dynamic-resolution-in-unreal-engine?application_version=5.6)의 플랫폼 제한을 유지한다.

저장소 루트에서 실행한다. 첫 줄은 브라우저의 게임 세션에 실사 설정의 언리얼 화면을 연결한다. 두 번째 줄은 같은 시각과 날씨에 노면을 비교하는 임시 주행이다. 화질 차이를 볼 때는 `--profile`을 고정하고 `--graphics cinematic`만 뺀다.

```sh
npm run pc:dev -- --graphics cinematic
npm run pc:dev -- --direct --graphics cinematic --place busan --weather rain --at 2026-09-12T19:30:00+09:00
```

`pc:link`와 `pc:drive`의 에디터 및 Development 실행 파일도 이 옵션을 받는다. `--graphics cinematic`은 원경, 광원, 군중 리그와 강수 입자에 최고 단계를 요청한다. 웹 전용 실행에는 적용하지 않는다.

**PC 연산은 자동으로 조절한다.** 로컬 플레이의 `--profile auto`는 사용 가능한 CPU 스레드와 시스템 메모리 한도로 단계를 고른다. 원본의 시민, 신호와 도로 관리자를 사용한다. 아래 수치는 처리 한도이며 실제 등장 수는 시간과 장소에 따라 달라진다.

| 단계 | 자동 선택 조건 | 시민 / 일반 차량 한도 배율 | 경로 탐색 / 위험 예측 | 근거리 지형 작업자 상한 |
|---|---|---|---|---|
| `ultra` | 16스레드와 48 GiB 이상 | 4 / 3 | 5 ms / 4초 | 4 |
| `full` | 8스레드와 24 GiB 이상 | 2 / 2 | 3 ms / 3초 | 2 |
| `mini` | 그 외 | 1.25 / 1.25 | 2 ms / 2초 | 1 |
| `shared` | 직접 지정하는 비교용 | 1 / 1 | 원본 | 1 |

`npm run pc:dev -- --profile ultra --graphics cinematic`으로 연산과 렌더링을 함께 높인다. `shared`에서는 선택 레이어를 끈다. 주행과 비행 중에는 현재 타일을 먼저 요청하고 실제 이동 방향으로 이웃 순서를 정한다. 작업자 수는 시작 시 여유 메모리와 CPU에 맞춰 제한한다. 순간 이동하면 아직 시작하지 않은 옛 목적지의 작업을 버린다. 원격 서비스의 계정이나 저장이 자동 동기화되지는 않는다.

독립 프로젝트는 `KOOPWorld.uproject`가 있는 폴더에서 다음과 같이 실행한다. 첫 줄은 빌드, 굽기와 화면 전환 검사다. 두 번째 줄은 게임을 연다. 세 번째 줄은 양 언어의 화면과 프레임 시간을 기록한다.

```sh
python3 BuildTools/prepare.py all --profile cinematic
python3 BuildTools/prepare.py play --profile cinematic
python3 BuildTools/prepare.py evaluate --profile cinematic
```

두 경로는 [한 설정 파일](BuildTools/cinematic.json)에서 3840×2160 창과 내부 해상도 100%, 시네마틱 품질을 요청한다. 수직 동기화와 엔진의 FPS 상한, 동적 해상도를 끈다. 화면과 드라이버에 따라 실제 크기와 속도가 달라지므로 캡처 크기와 프레임 기록을 확인한다. 달빛과 가까운 가로등에 그림자를 드리우고 안개에 빛을 산란시킨다. 도로의 미세 요철과 빗방울 반사는 시각적 추정이다. 눈이 쌓이면 줄어들고 타이어 접지력과 이동에는 영향을 주지 않는다.

번동 비교 장면에서 상세형과 최고 단계의 진입 거리는 각각 220 m와 80 m다. 선택 파일이 없으면 기본 모델을 쓴다. [보행등과 공동현관 제작 순서](../../docs/CLIENTS.md#models)에 따라 웹의 `-hi.glb`를 읽어 마감한 뒤 다시 굽는다. 생성한 모델은 배포 웹에 넣지 않는다.

**PC 전용 건물은 같은 장소에서 우선 표시한다.** [공유 원본과 교체 절차](../../docs/PC-LAYERS.md#pc-랜드마크)에 따라 `ultra → detail → base` 순으로 사용 가능한 모델 하나를 고른다. `npm run pc:dev -- --direct --place songdo-campustown-rise-a --graphics cinematic`으로 웹 ID를 지정한다. `--base`를 추가하면 기본형으로 비교할 수 있다. 등록된 상세형이 있는 건물은 그대로 두고, 지원하는 창문 배열에 한해 기존 메시와 재질 위에 창틀 한 벌을 더한다.

**입체 구름** 실사와 1080p 연결 모드는 공용 게임의 구름량, 강수와 현지 바람을 읽는다. [언리얼의 구름 렌더러](https://dev.epicgames.com/documentation/en-us/unreal-engine/volumetric-cloud-component-in-unreal-engine?application_version=5.6)가 하나의 구름층을 하늘, 반사와 태양 그림자에 쓴다. 고도 1.55에서 3.95 km와 구름 모양은 연출용 추정값이다. 날씨 서비스에 따로 요청하지 않는다.

- [구름 무늬](Source/KOOPWorldEditor/KoopCloudField.h)는 변환 시 한 번 만든다. 압축 전 1 MiB이며 도시와 별도로 재사용한다. 처음 변환할 때 `KOOP_CLOUDS`를 찾는다. 기존 패키지에 재질이 없으면 원래 하늘을 유지한다.
- 1080p는 최대 추적 거리를 20 km로 줄이고 가장 작은 무늬를 생략한다. 실사는 36 km까지 추적하며 가까운 구름 가장자리를 더 세밀하게 그린다. 둘 다 실내, 별도 장면과 맑은 하늘에서 구름을 숨긴다. [흐름](Source/KOOPWorld/KoopCloudFlow.h)은 바람을 누적하고 지도 원점이 바뀔 때 반대 방향으로 보정한다.
- 흐린 낮에 한강을 건너며 먼 구름과 수면 반사, 지상 그림자를 함께 본다. 일시정지와 실내 출입도 확인한다. `r.KOOP.Clouds 0`과 `1`을 비교할 때 기존 안개와 강수는 유지된다. 기기별로 `stat GPU`에서 구름, 하늘 캡처와 그림자 비용을 확인한다.
- 비가 그친 뒤 해 반대쪽을 본다. [원본 날씨](../../public/app-ext/weather.js)가 그리는 두 무지개의 위치와 너비, 밝기, 지평선이 기준이다. 시네마틱과 실시간 1080p에서 `r.KOOP.Rainbow 0`과 `1`로 비교한다. 바깥 띠는 색 순서가 반대다. 선형 색 공간에서 띠가 겹치는 정도는 시각적 추정이다. 건물 뒤가 가려지는지, 해가 높아지며 사라지는지 본다. [PC 연결](../../tools/pc/world/rainbow.mjs)은 두 띠가 표시될 때만 60바이트를 더 보낸다. 이전 연결이나 다른 도안이면 생략한다.
- 맑은 밤에는 [거리에서 보는 달](../../src/moon-disc.js)과 [천문대](../../public/skywatch/draw-moon.js)가 같은 달을 보여 준다. 시네마틱과 실시간 1080p에서 `r.KOOP.Moon 0`과 `1`로 비교한다. 초승달의 밝은 쪽, 지구조, 산 능선과 건물 뒤 가림, 시각을 건너뛴 직후, 실내 전환을 본다. 거리의 위치와 위상, 구름, 크기를 유지하고 달 표면의 방향과 지형만 천문대에서 가져온다. 표면은 관측용 그림이며 분화구 명암과 지구조의 밝기는 추정이다. [PC 연결](../../tools/pc/world/moon.mjs)은 보이는 달마다 44바이트를 더 보내고, 표면이 달라질 때만 별도 스레드에서 221,200바이트 한 장을 교체한다. 그림을 기다릴 때는 원본 위상으로 그린다.
- [원작 별자리](../../public/lib/star-sky.js)의 별과 행성은 `r.KOOP.Stars 0`과 `1`로 비교한다. 같은 밤 서울 도심과 강원 산간에서 오리온자리 주변이나 북극성을 보고, 달이 밝은 날과 흐린 날, 실내를 오갈 때 보이는 수와 가림을 확인한다. [연결](../../tools/pc/world/stars.mjs)은 원본 화면에 오른 별 목록을 한 번만 넘긴다. 위치와 온도색은 현재 게임의 값이며, 별빛 퍼짐은 흔들림을 줄이기 위한 시각적 추정이다. 카메라를 돌리거나 구름만 변하면 별 배치를 다시 만들지 않는다.
- 한강 둔치에서 맞은편 건물을 정하고 `r.KOOP.Visibility 0`과 `1`을 비교한다. 시네마틱과 실시간 1080p에서는 [원작 날씨](../../public/app-ext/weather.js)가 바꾼 안개색과 가시거리를 기존 높이 안개에 반영한다. 맑은 날엔 가까운 난간이 선명한지, 폭우가 오면 먼 건물이 먼저 흐려지는지, 고도를 높이면 시야가 트이는지 확인한다. 실내와 별도 장면에서는 끄고 거리로 돌아오면 다시 읽는다. 언리얼의 빛 산란은 근사치다.

**해와 달의 그림자** 실시간 연동에서 브라우저가 보낸 방위와 고도를 그대로 기준으로 쓴다. [에픽의 가상 그림자 맵 지침](https://dev.epicgames.com/documentation/en-us/unreal-engine/virtual-shadow-maps-in-unreal-engine?application_version=5.6)에 따라 광원 회전은 직전 적용 방향에서 0.0015~0.0135도 이상 움직였을 때 반영한다. 지평선 부근에서 더 촘촘히 갱신하며 창의 햇빛도 같은 방향을 쓴다. 밝기, 구름, 번개는 매 패킷 반영한다. 실내 전용 조명은 입장할 때 한 번만 방향을 바꾸고 퇴장 즉시 하늘과 맞춘다. `node tests/pc-unreal.mjs`은 서울, 포항, 제주, 부산의 천문 계산을 1분씩 재생해 광원 회전 요청 수와 방향 오차를 확인한다. 실제 그림자 캐시 재사용률은 UE에서 Virtual Shadow Map의 Cached Page 시각화로 확인한다.

**야간 조명** 실사 모드에서 같은 가로등과 정류장 등은 지도 타일이 바뀌어도 같은 조명 컴포넌트를 쓴다. 카메라를 돌리는 동안에는 플레이어 기준 45 m 안의 등부터 그림자를 켜고, 이미 선택한 등은 51 m에서 해제한다. 혼잡한 곳에서는 더 가까운 등이 우선한다. 언리얼 콘솔에서 `r.KOOP.StreetShadowLimit 12`로 개수 상한을 조절한다(0~64). 0이면 가로등의 빛은 남고 그림자만 꺼진다. 빛 자체의 범위는 `r.KOOP.StreetLightDistance 120`으로 별도 조절한다(단위 m).

차량 등은 공용 게임의 차량 ID, 모델에 맞춘 렌즈, 날씨와 제동 신호를 따른다. 실사 모드는 운전 중인 차와 가까운 일반 차량 3대까지 전조등 그림자를 켠다. 일반 차량의 진입 거리는 25 m, 해제 거리는 29 m다. `r.KOOP.TrafficShadowLimit 3`(0~16대)과 `r.KOOP.DriverShadows 1`(0 또는 1)로 따로 조절한다. 기본 그래픽은 운전자 전조등에만 그림자를 허용한다. 저사양 기기에서는 두 값과 `r.KOOP.StreetShadowLimit`을 모두 0으로 두면 가로등과 차량 조명을 유지하면서 해당 그림자를 끌 수 있다.

비가 오는 부산 야간 예시에서 차에 올라 카메라를 한 바퀴 돌린다. 같은 교차로에서 저속으로 앞뒤로 움직이며 방향지시등, 브레이크등, 두 전조등이 함께 움직이는지 확인한다. `stat unit`과 `stat gpu`를 켜고 해상도와 경로를 유지한 채 그림자 상한만 바꿔 비교한다.

시네마틱은 지형을 표시하는 동안 다음 묶음 하나를 미리 읽는다. 아직 표시하지 않은 타일도 중복 요청에서 제외한다. 타일 경계를 넘으면 준비 중인 지형과 건물 중 새 범위에 남는 것만 이어서 처리한다. 필요한 단계가 모두 준비되면 위치가 바뀔 때까지 폴더 검색을 멈춘다. 메모리가 빠듯하면 `r.KOOP.TileLookahead 0`으로 다음 읽기부터 순차 처리한다. 일반 설정은 순차 처리한다.

실사 모드의 `KOOP_TILE` 로그에서 `prefetched=1`은 다른 묶음 준비 중 읽기를 요청했다는 뜻이고, `rebases`는 준비를 이어간 원점 이동 횟수다. 파일을 읽고 해석한 시간은 `readMs`, 표시 준비에 걸린 전체 시간은 `stageMs`, 한 틱에서 가장 오래 걸린 준비 시간은 `peakMs`다. `ticks`와 `groups`는 준비에 쓴 틱 수와 모델 그룹 수다. 프레임당 약 2 ms를 목표로 나눠 처리한다. 큰 부품 하나를 처리하거나 컴포넌트를 등록하는 동안에는 목표를 넘을 수 있다. 이 값과 실제 GPU 프레임 시간을 구분한다.

### 주행 중 성능 확인

같은 모델의 위치, 회전, 크기와 인스턴스 순서가 직전과 같으면 해당 부품의 변환을 다시 전송하지 않는다. 제자리 조향과 바퀴 회전은 필요한 부품만 갱신한다. 제동등, 방향지시등, 열차 조명은 별도로 갱신하며 비행 관절과 분사구는 매 입력마다 계산한다. 차량이 화면에서 빠졌다 복귀할 때와 지형 원점이 바뀌었을 때도 확인한다.

같은 교차로에서 정차, 핸들 조작, 출발을 반복한다. 기본값 `r.KOOP.ReuseActorPoses 1`과 비교용 `0`으로 각각 기록한다. `ActorBatchWrites`는 변환을 보낸 부품 묶음 수, `ActorBatchReuses`는 그대로 쓴 수다. 이 수치는 드로 콜 수나 GPU 시간을 나타내지 않는다.

공용 게임이 같은 프레임을 유지하면 언리얼은 앞 28바이트만 요청한다. 새 세션이나 새 순번은 열린 파일 하나에서 나머지를 읽고, 기본 프레임과 추가 레이어를 모두 검증한 뒤 적용한다. 등록된 모든 형상의 원본, 입력과 저장은 공용 게임이 관리한다.

1. 위 부산 야간 예시를 실행하고 지형이 들어오면 언리얼 콘솔에서 `csvprofile frames=600`을 실행한다. 콘솔을 닫고 주행한다. GPU 시간도 필요하면 지원하는 기기에서 측정 전에 `r.GPUCsvStatsEnabled 1`을 입력하고 측정 후 0으로 돌린다.
2. 저장소 루트에서 `python3 apps/unreal/BuildTools/live_stats.py`를 실행한다. 프로젝트의 `Saved/Profiling/CSV`에서 최근 파일을 읽는다. 다른 파일은 마지막 인자로 경로를 준다. 윈도우에서는 `py -3`도 쓸 수 있다.
3. 같은 경로에서 설정을 하나씩 바꾸고 `foreground.p95ms`, `p99ms`와 `slowest1PercentFPS`를 비교한다. 연속으로 포커스가 있던 게임 틱만 집계한다. 일반 모드의 GPU 시간은 원본 CSV에서 확인한다.

`--graphics realtime`을 사용하면 `realtime.framesByPrimaryPercent`에서 내부 해상도 요청 비율별 프레임 수를 본다. `changes`는 같은 구간 안에서 비율을 바꾼 횟수다. 창 전환, 수동 설정과 전송 지연 구간은 제외한다. `gpuSamples`가 있으면 `gpuP50ms`, `gpuP95ms`, `gpuOverBudget`으로 GPU 사용 시간과 60 Hz 예산을 넘긴 표본 수를 확인한다. GPU 측정은 몇 프레임 늦을 수 있다. 실제 플레이 속도는 `foreground`에서 확인한다.

`sourceOlderThan500ms`는 공용 게임의 새 프레임을 0.5초 넘게 받지 못한 틱 수다. `SkippedFrames`는 이미 처리한 순번을 만난 횟수다. `FrameBytesRead`는 판독기가 받은 바이트 합계다. `ReadAhead`는 다음 묶음 요청 수다. `StreetShadows`는 등 개수, `TrafficShadows`는 운전자를 제외한 차량 대수의 최댓값이다. CPU 구간은 CSV의 `KOOP` 항목에서 본다. `LiveTick`에 하위 작업이 포함되므로 시간을 더하지 않는다. 원본에는 기기 정보가 담길 수 있어 요약 수치만 공유한다.

### 한 번에 기기 확인하기

압축을 푼 폴더에서 아래 한 줄을 실행한다. 일반 사용자 권한으로 작동한다. 엔진, Xcode와 Metal은 직접 설치되어 있어야 한다. 기기 진단은 설치 경로를 보고서에 적지 않는다. 처음에 `doctor`와 `verify`만 확인해도 된다.

```sh
python3 BuildTools/prepare.py evaluate --profile mini
```

`evaluate`는 입력 확인과 빌드, 임포트, 시점 전환을 마친 뒤 게임을 한국어와 영어로 한 번씩 실행해 도시, 강변, 보행등, 공동현관, 밤과 시민 실험을 촬영한다. 마지막으로 10초간 준비한 뒤 네 시점에서 낮과 밤을 각각 10초씩 재고 `Saved/KOOP-Results-*.zip`에 묶는다. 결과는 게임 화면 12개, 프레임 간격, 장면 해시, 기기와 엔진 정보다. 로그나 저장 파일을 넣지 않는다. 외부 전송은 없다. 빌드 시간과 메모리가 부담되면 아래 단계별 명령으로 진행한다.

### 조작

상단에서 도시 탐사, 시민과 경제, 강변, 모델 비교를 선택한다. 마우스 드래그는 회전, 휠은 확대, WASD는 이동, Q와 E는 높이, R은 시점 복원이다. 1은 도시, 2는 보행등, 3은 공동현관, 4는 강변이다. M은 기본 모델과 설치한 상세 모델 비교, C는 주변 구역 전환이다. Ctrl+C와 Ctrl+V로 웹 위치 링크의 좌표만 주고받는다.

아래 시간 막대를 드래그하거나 P와 좌우 방향키로 30분씩 이동한다. H는 평일과 공휴일, V는 임금 가정, Tab은 시민 패널 열기와 다음 시민이다. B와 N으로 날짜, -와 +로 임금을 조절하고 Enter로 새 하루를 계산한다. L은 언어, F1은 패널 숨김과 복원이다. 강변에서 Space 또는 K로 힘을 모으고 다시 눌러 던진다. J로 마지막 던지기를 다시 본다. 기록은 현재 실행 중에만 남는다. 웹의 판정 결과를 1밀리초 단위로 묶어 PC 전용 파일에 저장하므로 이 연습은 Node 없이도 실행한다. 검증 시 Node와 C++가 있으면 모든 점수 구간의 양 끝에서 웹과 대조한다.

### 화면, 성능과 패키지

```sh
python3 BuildTools/prepare.py review --profile mini
python3 BuildTools/prepare.py review --profile mini --english
python3 BuildTools/prepare.py benchmark --profile full
python3 BuildTools/prepare.py package
```

- `review`는 매번 새 폴더 `Saved/KOOP-Review/<id>/`에 장면 6개와 `Review.json`을 쓴다. 해상도, PNG 구조와 동일 장면 반복 여부를 검사한다. 한글 글꼴, 반사, 교량 하부와 모델 경계는 원본 화면을 보며 확인한다.
- `benchmark`는 준비하는 10초 동안 여덟 장면을 한 번씩 미리 그려 처음 그릴 때의 멈춤을 측정에서 빼고, 그 뒤 시점별 틱 간격, 평균 FPS, 하위 1% 구간, 95와 99백분위 프레임 시간을 `Saved/KOOP-Frames.csv`와 `Saved/KOOP-Benchmark.json`에 남긴다. GPU 비용과 VRAM은 Unreal Insights와 GPU 프로파일러로 따로 확인한다.
- `package`는 현재 운영체제용 Development 빌드를 `Saved/Evaluation`에 만든다. 외부 계산기와 Steam SDK는 동봉하지 않는다. Windows용은 Windows 도구 체인에서 따로 검증한다.
- `python3 BuildTools/tests.py`는 가상 자료로 검사 도구의 오류 처리를 확인한다. `python3 BuildTools/shaders.py`는 재질식 검사를 한다. 컴파일러가 없어도 두 가지는 막는다. 숫자만 고르는 중첩 조건식(`a ? (b ? 1. : 2.) : 3.`)은 64비트 실수로 남아 Mac의 Metal 변환이 중단되므로 `1.f`처럼 적는다. 미분값의 성분을 바로 읽는 식(`ddx(Eye).z`)은 Lumen이 Nanite 메시를 담는 컴퓨트 패스에서 컴파일되지 않으므로 변수에 담은 뒤 읽는다. `DXC`를 [공식 컴파일러](https://github.com/microsoft/DirectXShaderCompiler/releases) 경로로 지정하면 DXIL과 SPIR-V로도 컴파일한다. 언리얼의 재질 조합과 Mac Metal 검사는 에디터에서 진행한다.

## English

**Continue on Mac mini.** Open [Mac/start-mini.command](Mac/start-mini.command) in the checkout after installing UE 5.6 or newer 5.x, compatible Xcode and Metal tools, Python 3.10+ and Node.js 22.18+ with npm. To check without installing packages or compiling, run `bash apps/unreal/Mac/start-mini.command --check`. If needed, set `UE_ROOT` to the directory containing `Engine`.

The launcher prepares project dependencies, uses Chrome or downloads Chromium, and starts the same paired session on the mini profile with the current region first. Start in the original game window. F8 switches views in this development build. It resumes the `mini` local slot. Use `--slot NAME` for another slot or `--temporary` to avoid saving. It does not import Electron or online progress. A Mac editor session does not produce a Windows installer.

**Play directly on a Windows PC.** Double-click [`Windows/start-cinematic.cmd`](Windows/start-cinematic.cmd) inside this checkout. Start in the original game window. Unreal opens once the current street is ready. F8 switches between the two views of the same session. Use the original window for maps, shops, menus and text. Alt+Tab also works. The first build prepares dependencies, offline texture painting, engine code and shaders. After a lockfile change run `npm ci` from the root.

Move in the Unreal window with WASD and the mouse. Press F to drive or step out, G to switch the suit, Space to ascend and Ctrl to descend. The default trip leaves saves untouched. Use `-Check` to inspect setup, `-Place busan -Base` to visit Busan with base art, or `-Slot busan` to continue an existing local resident. A slot supplies its own location. Use `-Direct` for a temporary trip near the Songdo tower. Specifying a location, time or weather also selects this travel mode.

The default command from the repository root is `npm run pc:dev -- --paired --graphics cinematic`. In direct mode the place can be any browser landmark ID.

This C++ project targets the full game. The [national pack](#korea) includes 17 inspection areas, vehicles, crowds and landmarks. Use the compact Beon scene for regression testing. UE5 is the first high-end target. Validate compilation, materials, the rendered scene and packaging in a locally licensed engine. Steam publication remains a future step.

On Windows double-click [`Windows/start-unreal.cmd`](Windows/start-unreal.cmd), kept beside [`start-unreal.ps1`](Windows/start-unreal.ps1). It lists the missing tools, installs them if you agree, downloads the game into a new folder, builds it and opens it. Install Unreal Engine yourself from the Epic Games Launcher. `-Check` only looks. This separate launcher only advances its own managed installs on `main`. It has not yet been run to the end on a real Windows PC. The steps below do the same by hand.

1. Install UE 5.6 or later in the 5.x series. Follow Epic's [macOS](https://dev.epicgames.com/documentation/en-us/unreal-engine/macos-development-requirements-for-unreal-engine), [Linux](https://dev.epicgames.com/documentation/en-us/unreal-engine/linux-development-requirements-for-unreal-engine) or [Windows](https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-and-software-specifications-for-unreal-engine) instructions for the matching Xcode and Metal tools, Linux toolchain or C++ workload.
2. In a repository checkout, run `npm ci`, `npm run pc:unreal` and `cd apps/unreal`. The standalone archive includes `Inputs/`. Unzip it and start in the directory containing `KOOPWorld.uproject`.
3. Use Python 3.10 or later, or `py -3` on Windows. Set `UE_ROOT` or pass `--engine` with the directory containing `Engine/` if detection picks the wrong version. The doctor prints local hardware and installation details without transmitting them. On a Mac it also checks that Xcode is within the range the engine accepts and that the Metal compiler runs.
4. Use the commands below. `verify` checks the input pack and compiles the mesh reader and level selection tests when `c++`, or Visual Studio on Windows, is available. `all` combines `build`, `bake` and `smoke`. Wait for shader compilation on first use. The game preview closes after the smoke test. Check `Saved/Koop-smoke.log` for `KOOP_VIEW_OK` before starting `play`.

```sh
python3 BuildTools/prepare.py doctor
python3 BuildTools/prepare.py verify
python3 BuildTools/prepare.py all --profile full
python3 BuildTools/prepare.py play --profile full --english
python3 BuildTools/prepare.py benchmark --profile full
python3 BuildTools/prepare.py package
```

The Mac default `mini` limits parallel build actions to two, opens a 1440×900 window at full resolution with plain temporal anti-aliasing and starts with the central kilometre. Baking still processes all source meshes. Check memory pressure in Activity Monitor. The workstation default `full` opens 2560×1440 at 100% with eight surrounding tiles and distant relief. Both profiles are starting points. Use `--base` for a baseline. A remote shell can run doctor, verification and builds. Rendering needs a working graphics session.

### Evaluate a device

For a Mac without a checkout, see [Mac mini first launch](Mac/README.md#english). After pushing the revision, run `python3 apps/unreal/BuildTools/starter.py --mac ../KO-OP-Mac.zip` at the repository root. Only a downloaded starter accepts `--update` for an installation it manages. The in-tree launcher never switches branches.

For a Windows PC without a checkout use the [first-run launcher](Windows/README.md#english). After pushing the branch, run `python3 apps/unreal/BuildTools/starter.py ../KO-OP-PC-Windows.zip` from the repository root. The ZIP contains only the launchers, instructions and license information. A new install fetches the exact commit used to build the ZIP. Normal launch keeps the installed revision. Use `KO-OP-PC.cmd -Update` from a new ZIP to advance a starter installation. Contributor checkouts stay under their own version control. For a rain comparison use `start-cinematic.cmd -Weather rain -At 2026-09-12T19:30:00+09:00`, then repeat with `-Base`.

```sh
python3 BuildTools/prepare.py evaluate --profile mini
```

Run from the extracted project with a licensed editor installed. The command checks inputs, builds, bakes and tests both languages on the host. It captures the city, shore, lamp, entrance, night and resident experiment. It collects twelve PNGs, frame data, the scene digest, hardware and engine information in a fresh `Saved/KOOP-Results-*.zip`. It excludes logs and saves. Nothing is uploaded.

### Controls

Use the top bar to explore, select a resident, visit the shore or inspect a model. Drag to look or orbit, use the wheel to zoom, WASD to move, Q/E for height, and R to reset. Keys 1 through 4 select city, light, entrance and shore. M switches detail and C toggles the surroundings. Ctrl+C and Ctrl+V exchange location coordinates via a web link.

Drag the timeline or use P and the arrow keys. H changes the day sample, V toggles the wage scenario and Tab opens the resident panel or selects the next person. With Node 22.23.3 on PATH, B and N change the date, minus and plus adjust the wage, and Enter computes a day. At the shore, press Space or K twice to charge and release, J to replay. Scores remain local to this session. Without Node, two sample days and the shore practice remain available. The PC pack stores the web results at integer milliseconds. With C++ and Node, verify compares both ends of every scoring interval against the original rules. L switches languages and F1 toggles the panels.

### Rendering, measurements and packaging

- Run `python3 BuildTools/prepare.py review --profile mini` for six game frames in a new `Saved/KOOP-Review/<id>/` directory with `Review.json`. Add `--english` to repeat. The tool checks PNG integrity, dimensions and duplicates. Check fonts, reflections, bridge undersides and model transitions visually.
- The benchmark warms up for ten seconds, drawing each of the eight views once so that their first use stays out of the samples, then samples four poses for ten seconds each by day and by night. Save `Saved/KOOP-Frames.csv` and `Saved/KOOP-Benchmark.json` before comparing profiles. Check average FPS, the slowest one percent and the 95th and 99th percentiles by pose. Tick intervals require separate GPU and memory profiling in Unreal Insights.
- Package creates a local Development build for the host OS in `Saved/Evaluation`. Use a Windows toolchain for Win64. The packaged test excludes the external simulation process and Steam SDK.
- Run `python3 BuildTools/tests.py` to exercise failure handling with synthetic inputs. `python3 BuildTools/shaders.py` examines the material expressions. Without a compiler it still rejects two patterns. A nested conditional that chooses only between bare numbers, `a ? (b ? 1. : 2.) : 3.`, can stay a 64-bit float and stops Apple's Metal converter, so write `1.f`. A component read straight off a derivative, `ddx(Eye).z`, does not compile in the compute pass where Lumen captures Nanite meshes, so store the derivative in a variable first. Set `DXC` to the [official compiler](https://github.com/microsoft/DirectXShaderCompiler/releases) to also compile DXIL and SPIR-V. The editor must still check full material permutations and Metal.

### Cinematic comparison

**PC computation scales independently.** Local play defaults to `--profile auto`. At 16 available threads and 48 GiB it selects `ultra`, at 8 threads and 24 GiB it selects `full`, otherwise `mini`. In ascending order these allow 1.25/2/4 times the active population and 1.25/2/3 times ordinary traffic, with 2/3/5 ms for navigation and 2/3/4 seconds of prediction. These are capacities. Schedules and roads decide who appears. The near terrain queue uses up to 1/2/4 workers, capped again by available CPU and memory at launch. It requests the centre first, then favours actual travel during driving and flight. A jump discards pending requests for the previous destination.

Use `npm run pc:dev -- --profile ultra --graphics cinematic` for both budgets. `shared` is an explicit reference with optional layers disabled. The local source link does not transfer accounts or hosted saves.

In a starter ZIP, use `KO-OP-1080p.cmd` on Windows or `Play-1080p.command` on Mac. These use the same installation and saves as the default launchers.

For live play run `npm run pc:dev -- --paired --graphics realtime` from the repository root. The same graphics option works with `pc:link` and `pc:drive`. For a standalone project run `python3 BuildTools/prepare.py play --profile realtime`.

- This requests a 1920×1080 window and a 60 fps cap. Use cinematic model and material features while keeping simulation density, vista, crowd and precipitation budgets on the chosen simulation profile. On hardware without Nanite the original meshes remain available.
- Temporal Super Resolution (TSR) keeps output size fixed. Each internal dimension starts at 83%. Sustained GPU pressure can reduce it to 67%. After at least three seconds of headroom, climb one step at a time up to 100%. Missing GPU timing holds the current setting. Measure the rate on the target machine and route.
- Check `KOOP_REALTIME` for the requested percentage and GPU time. Setting `r.ScreenPercentage` in the console takes control. Respect the platform restrictions on [engine dynamic resolution](https://dev.epicgames.com/documentation/en-us/unreal-engine/dynamic-resolution-in-unreal-engine?application_version=5.6).

From the repository root, run `npm run pc:dev -- --graphics cinematic`. For a repeatable wet street, use `npm run pc:dev -- --direct --graphics cinematic --place busan --weather rain --at 2026-09-12T19:30:00+09:00`. Repeat without `--graphics cinematic`. The same option works with the editor and Development clients of `pc:link` and `pc:drive`. Keep the simulation `--profile` fixed. The shared reference retains its original layer exclusions. Other sessions use the highest existing scenery, light, crowd rig and precipitation budgets. Web-only play has no graphics switch.

For a standalone project, run `python3 BuildTools/prepare.py all --profile cinematic` in the project directory. Use `play` to open it or `evaluate` for bilingual captures and frame times. Both launch paths read [one preset](BuildTools/cinematic.json). It requests a 3840×2160 window at 100% internal resolution and cinematic scalability with VSync, dynamic resolution and the engine FPS cap off. Check the actual frame dimensions and timing on the target display and driver.

Inspect moon and nearby streetlight shadows, volumetric fog and the movement of wet road reflections. Surface grain, pooling and rain rings are visual estimates. Snow attenuates them. Traction and movement still come from the original game. In the Beon comparison scene, detail and ultra enter at 220 m and 80 m respectively when installed. Follow the [optional model steps](../../docs/CLIENTS.md#models) to finish the web light and entrance from their `-hi.glb` sources, then bake again. A missing pack falls back to the base. Keep the results out of the web build.

**Keep authored PC buildings on the original site.** Follow the [landmark workflow](../../docs/PC-LAYERS.md#pc-landmarks). Live loading selects one complete tier in order `ultra → detail → base`. Try `npm run pc:dev -- --direct --place songdo-campustown-rise-a --graphics cinematic` using the browser ID, then add `--base` for comparison. Compatible window grids can add one frame mesh over the original parts and materials if no authored detail exists.

**Volumetric clouds.** Paired cinematic and 1080p views follow the shared game's cloud cover, precipitation and local wind. [Unreal's cloud renderer](https://dev.epicgames.com/documentation/en-us/unreal-engine/volumetric-cloud-component-in-unreal-engine?application_version=5.6) uses one bank for the sky, reflections and directional shadows. The altitude range of 1.55 to 3.95 km and shapes are artistic estimates. No extra weather requests.

- Bake the [periodic field](Source/KOOPWorldEditor/KoopCloudField.h) once. It takes 1 MiB before compression and has its own cache key. Look for `KOOP_CLOUDS` on the first bake. Older packages without the material retain the original sky.
- 1080p caps the trace distance at 20 km and skips the finest erosion. Cinematic raises this to 36 km and adds detail near the viewer. Both hide the volume indoors, in cutaways and in clear weather. [Advection](Source/KOOPWorld/KoopCloudFlow.h) integrates the wind and compensates for each change of map origin.
- Cross the Han on a cloudy afternoon. Compare the distant bank, its reflection and moving shadows. Test pause and a round trip indoors. Toggle `r.KOOP.Clouds 0` and `1` with the existing haze and precipitation intact. Check clouds, sky capture and shadow costs with `stat GPU` on the target device.
- Face away from a low sun after a shower. The [game](../../public/app-ext/weather.js) owns both bows, their placement, widths, strengths, fade and height cutoff. Compare `r.KOOP.Rainbow 0` and `1` in cinematic or realtime 1080p. Check the reversed outer colours, occlusion behind buildings and disappearance as the sun rises. Band overlap in linear colour is a visual estimate. The [adapter](../../tools/pc/world/rainbow.mjs) adds 60 bytes per visible frame (`KXB1` bit 9, `RBW1`). Older sessions and unfamiliar charts skip it. Run `node tests/pc-weather.mjs` to replay the transition.
- Under clear night skies compare `r.KOOP.Moon 0` and `1` in cinematic or realtime 1080p. Check crescents, shadows on the terminator, cloud fade, a date jump, occlusion by a roof and entering a room. Keep [street](../../src/moon-disc.js) position, light, size and cover. Reuse the [telescope painter](../../public/skywatch/draw-moon.js) with its libration and surface features. Crater shading and earthshine are visual estimates. [The adapter](../../tools/pc/world/moon.mjs) adds 44 bytes when the disc is up (`KXB1` bit 10, `LUN1`). Only a change of surface replaces a single 221,200 byte `Moon.kml` file on a worker. Use the street phase during an async read or after a jump. Older clients keep their own light. Run `node tests/pc-weather.mjs` to replay the change.
- Compare `r.KOOP.Stars 0` and `1` in Seoul and the Gangwon mountains at the same hour. Check Orion in winter, Polaris to the north, a bright moon, cloud fade, camera roll, roofs and entering a room. [The adapter](../../tools/pc/world/stars.mjs) reads the [game's own](../../public/lib/star-sky.js) live buffer. One `Stars.bsc` per catalogue (16 bytes plus 28 per fixed star). A night frame adds 212 bytes (`KXB1` bit 11, `AST1`) for the rotation, local viewing conditions, clock and five planets. Keep a single mesh section. Camera and cloud changes use shader parameters. Point spread is a visual estimate normalised for the original disc energy. `node tests/pc-weather.mjs` checks 30 skies against the game.
- On a river bank compare `r.KOOP.Visibility 0` and `1` in cinematic or realtime 1080p. Watch a railing, the opposite bank, a storm, a climb and a round trip indoors. The [adapter](../../tools/pc/world/frame.mjs) reads the live fog after weather and altitude changes. `KXB1` bit 12 adds five floats (20 bytes) to `ATM1` or `ATM2`, forming `ATM3` or `ATM4`. They carry signed near and far in metres and linear RGB. The [height fog fit](Source/KOOPWorld/Public/KoopVisibility.h) approximates the clear midpoint or the distance to 1/e transmission in rain. The same component scatters light from the scene. Indoor scenes and cutaways disable it. Older packets restore the previous fog.

**Sun and moon shadows.** Live sessions follow the browser's sky. Following [Epic's guidance on virtual shadow maps](https://dev.epicgames.com/documentation/en-us/unreal-engine/virtual-shadow-maps-in-unreal-engine?application_version=5.6), turn each light when it has moved 0.0015 to 0.0135 degrees from its last applied direction, using smaller steps near the horizon. Sunlit windows use that same direction. Brightness, clouds and lightning still follow each packet. A cutaway gets one turn on entry and restores sky tracking on exit. `node tests/pc-unreal.mjs` replays one minute each in Seoul, Pohang, Jeju and Busan to check rotation requests and angular error. To inspect actual shadow cache reuse in UE, select the Cached Page visualization for Virtual Shadow Maps.

**Night lighting.** In a live cinematic session each street and shelter light keeps its component across tile shifts. Shadows enter within 45 m of the player and retire at 51 m. Nearby lights take priority in crowded areas. Orbiting the camera leaves the ranking alone. Adjust the count with `r.KOOP.StreetShadowLimit 12` in the UE console (0 to 64). Zero keeps the illumination. The light radius is independent, set by `r.KOOP.StreetLightDistance 120` in metres.

Vehicle lighting follows the game's actor IDs, fitted lenses, weather and brake signals. Cinematic shadows cover the driver and up to three nearby vehicles. Traffic enters at 25 m and exits at 29 m. Set `r.KOOP.TrafficShadowLimit 3` (0 to 16 cars) independently of `r.KOOP.DriverShadows 1` (0 or 1). Standard graphics allow only the driver's headlights to cast these shadows. For lower-end hardware, set both values and `r.KOOP.StreetShadowLimit` to 0 to keep all the beams without their local shadows.

In the rainy Busan example, take a car and orbit the camera. Drive slowly back and forth across the same junction. Check both headlights, indicators and brake lights against their vehicle. Use `stat unit` and `stat gpu` with the same resolution and route while changing only the shadow limits.

Cinematic mode reads at most one additional batch during an upload. Pending tiles count towards coverage. Crossing a tile boundary preserves eligible work and discards distant results. Scans pause once every required tier is present. For a lower memory peak, use `r.KOOP.TileLookahead 0` to serialize subsequent reads. Standard graphics already use sequential reads.

For cinematic street uploads, `KOOP_TILE` marks reads requested during another upload with `prefetched=1`. The `rebases` counter records origin shifts that preserved the ongoing upload. The same log reports file reading and parsing in `readMs`, elapsed preparation in `stageMs`, the largest game-thread slice in `peakMs`, and counts in `ticks` and `groups`. The 2 ms scheduling target is soft. A large section or final registration can exceed it. Measure actual GPU frame times separately.

### Live drive profiling

For parts of one model, compare positions, rotations, scales and instance order with the previous upload. At a standstill, steering and wheel spin only update the affected parts. Braking, signals and transit lighting stay independent. Suit joints and jets update on every new packet. Include a disappearing and returning car and an origin crossing in the comparison.

Stop, steer and pull away at the same junction with `r.KOOP.ReuseActorPoses 1` (default), then `0`. Compare `ActorBatchWrites` and `ActorBatchReuses`, the counts of mesh part batches with submitted and retained transforms. Measure draws and GPU time separately.

For an unchanged frame UE requests a 28-byte prefix. On a new session or sequence it reads the rest from that same open file and validates the full base frame and optional layers before applying it.

1. Start the rainy Busan example. Once the surroundings appear, run `csvprofile frames=600` in the Unreal console, close the console and drive. To include GPU timings on supported devices, set `r.GPUCsvStatsEnabled 1` before capture and reset it to 0 afterwards.
2. From the repository root run `python3 apps/unreal/BuildTools/live_stats.py` to read the latest file in the project's `Saved/Profiling/CSV`. Optionally pass a specific CSV path. Windows also supports `py -3`.
3. Repeat the route changing one setting at a time. Compare `foreground.p95ms`, `p99ms` and `slowest1PercentFPS`. These cover consecutive focused play ticks. For normal modes inspect the original CSV separately for GPU time.

With `--graphics realtime`, `realtime.framesByPrimaryPercent` counts frames at each requested internal percentage. `changes` counts adjustments within continuous active intervals. Focus gaps, manual overrides and stale feeds split intervals. When `gpuSamples` is positive, `gpuP50ms`, `gpuP95ms` and `gpuOverBudget` report GPU work and samples over the 60 Hz budget. Queries can lag by several frames. Use `foreground` for delivered frame pacing.

`sourceOlderThan500ms` counts ticks with no fresh game packet for over half a second. `SkippedFrames` counts previously processed sequences. `FrameBytesRead` totals bytes delivered to the reader and `ReadAhead` counts lookahead requests. Peak `StreetShadows` counts fixtures and `TrafficShadows` counts vehicles excluding the driver. Inspect CPU scopes under `KOOP`. The `LiveTick` time already includes nested scopes. Share only the numeric summary since the raw CSV can include machine metadata.

## Korea

[같은 원본에서 플레이와 에셋 연결하기 / Working with shared sources and layered assets](../../docs/PC-LAYERS.md)

### 전국 개발 입력

`KoopBake`는 각 메시를 저장한 뒤 [에디터의 LOD 캐시](https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/UStaticMesh?application_version=5.6)를 해제합니다. 부품을 처리하는 사이에 [메모리 사용량](Source/KOOPWorldEditor/KoopBakeMemory.h)을 확인하고, 사용량이 늘거나 큰 메시를 처리하면 컴파일이 끝난 뒤 참조가 남지 않은 객체를 정리합니다. 이 처리는 게임 프레임에 들어가지 않습니다.

실기 비교에는 같은 팩으로 첫 `bake`와 재실행의 `KOOP_BAKE_MEMORY`를 각각 기록하세요. `meshes`는 새로 저장한 메시 수, `passes`는 정리 횟수입니다. `inputMiB`는 위치, 법선, 색과 UV 두 벌의 누적 입력량입니다. `targetMiB`는 정리할 시점의 기준량이고 `peakMiB`는 운영체제가 제공한 프로세스 메모리 최고치입니다. 개별 정리 전후의 프로세스 사용량은 `KOOP_BAKE_FLUSH`에서 비교합니다. 메모리 할당기가 확보한 공간을 계속 보유할 수 있습니다.

준비가 끝나면 `Saved/KOOP-Bake.json`에서 현재 장면의 해시, 처리 부품 수와 메모리 수치를 확인할 수 있습니다. `requested`는 추가 형상을 시도한 부품 수이고, `originals`는 그중 원본을 유지한 수입니다. 이전에 만든 형상도 불러올 수 있으면 준비된 것으로 셉니다. `eaves`, `paper`, `moving`은 처마, 등, 가동부를 각각 원본으로 처리한 횟수입니다. 이 항목들은 같은 부품에서 함께 발생할 수 있습니다. 하나라도 발생하면 `Saved/Koop-bake.log`에서 해당 장소를 확인하세요. 준비된 형상도 거리와 기기 설정에 따라 표시가 달라집니다.

다음 변환을 시작하면 직전 결과는 `KOOP-Bake.previous.json`으로 이동합니다. `evaluate`의 `Benchmark.json`에는 같은 실행에서 얻은 카운터만 넣습니다. 별도로 실행한 `benchmark`는 이전 변환 결과를 가져오지 않습니다.

저장소에서 `npm run pc:atlas`로 지도와 모델, 17개 검증 장소를 준비한다. ZIP의 `Inputs/Unreal/World.json`에서 `profile`이 `atlas`인 경우 이미 준비돼 있다. 차량과 군중을 포함한 작은 실험에는 `npm run pc:unreal:world`를 쓴다. 이 단계의 랜드마크는 기본으로 서울시청, 부산 서면, 제주 관덕정이 속한 타일이다. 동서, 남북 타일 번호를 `-- --tile=0,0 --tile=-1,0`처럼 지정할 수 있다. 기본 명령 `pc:unreal`은 작은 고정 회귀 장면을 다시 만든다. 각 명령은 같은 출력 위치의 프로필을 바꾸므로 다시 구워야 한다.

전국 팩의 장소마다 중심 1 km 정사각형과 주변 8구역을 함께 넣는다. 각 시간대는 같은 날짜에 원본 해와 달 계산을 쓴다. 개발용 자유 시점으로 확인한다. 실시간 방문에는 원본 게임의 이동 규칙이 적용된다. 모델이 놓인 면과 실측 건물, 상호, 영업 상태는 다를 수 있다. 초기 지형과 건물은 추정이 섞인 오프라인 자료다. 전체 국토를 미리 굽거나 모든 주소를 검수한 상태는 아니다.

검수 장면은 3×3 km 근경의 10 m 격자 경계를 보존한다. 중심 타일에서 다섯 칸까지 100 m 격자와 단순화한 건물을 넣고 스무 칸까지 지형을 잇는다. 외곽은 완만한 곳의 점을 줄이고 해안과 급경사에서는 더 세밀하게 표시한다. 실시간 외곽 지형의 반경은 mini 12 km, full 16 km, ultra 20 km다. 원경은 표시 전용이다. 표고와 해안선에 오차가 있고 건물 높이는 추정값을 포함한다. 실시간 이동 중 상세 지형이 도착하면 능선의 높이가 달라질 수 있다. 보행과 차량, 비행의 충돌은 원작 지형과 도로를 따른다.

원경에는 [AWS 공개 자료](https://registry.opendata.aws/terrain-tiles/)의 Mapzen Terrain Tiles를 쓴다. SRTM, GMTED2010은 미국 지질조사국, ETOPO1은 미국 해양대기청 제공이다. [출처 안내](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)를 따른다. 원작의 40 m 지표 분류와 해역 판정은 ESA WorldCover 2021([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))을 가공한 자료다. 저장소에서 `node tools/pc/world/prepare-horizon.mjs --country --download`로 굽기 전에 Terrarium 줌 10 타일을 준비할 수 있다. 게임 중에는 내려받지 않는다. 로컬 타일이 없거나 손상되면 전국 2 km 개요로 돌아간다. 30 m 원본 표고 조각이 있는 곳은 해당 자료를 우선한다. ZIP에는 검수용으로 구운 장면이 들어가며 별도 원본 표고 타일은 포함되지 않는다.

`KOOPWorld.uproject` 폴더에서 `UE_ROOT`를 설치된 엔진 루트로 지정한다. macOS 기본 프로필은 `mini`다. 전체 기능은 GPU와 드라이버 지원을 확인한 뒤 `--profile full`로 검사한다. `doctor`와 `verify` 성공만으로 에디터 구동을 확인할 수 없다.

### National developer inputs

`KoopBake` releases each mesh's [editor LOD cache](https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/UStaticMesh?application_version=5.6) after a successful save. Between parts, the [memory check](Source/KOOPWorldEditor/KoopBakeMemory.h) detects process growth or large mesh submissions. It waits for compilation before collecting unreferenced objects. This runs only in the editor bake process.

For a device comparison, capture `KOOP_BAKE_MEMORY` on the first `bake` and again on the same pack. `meshes` counts newly saved meshes and `passes` counts collections. `inputMiB` sums positions, normals, colours and two UV sets submitted during the run. `targetMiB` is the checkpoint threshold. `peakMiB` is the peak process memory reported by the OS. Compare `KOOP_BAKE_FLUSH` readings before and after each pass. Allocators may keep pages for reuse.

After a bake, inspect `Saved/KOOP-Bake.json` for the scene digest, part count and memory readings. `requested` counts parts selected for relief and `originals` counts those that kept the original surface. A usable cached relief counts as ready. `eaves`, `paper` and `moving` count separate fallbacks for eaves, lanterns and moving parts. One part can trigger several of these. Check `Saved/Koop-bake.log` for the affected locations. Distance and device settings still determine what the player sees.

The next bake moves the previous receipt to `KOOP-Bake.previous.json`. During `evaluate`, `Benchmark.json` includes counters from that run only. A standalone `benchmark` leaves out earlier bake results.

In a checkout run `npm run pc:atlas` to stage the models and 17 examples. An archive with `profile` set to `atlas` in `Inputs/Unreal/World.json` already contains them. For a smaller vehicle and crowd experiment, use `npm run pc:unreal:world`. Its landmark set defaults to the tiles containing Seoul City Hall's test point, Seomyeon in Busan and Gwandeokjeong in Jeju. Pass east and south tile indices as `-- --tile=0,0 --tile=-1,0`. Use `pc:unreal` for the compact regression scene. Each command selects a profile in the same output directory. Bake again after switching.

Each inspection scene covers a 1 km square and eight neighbouring tiles. All three periods use the same date and original solar and lunar calculations. This camera is for free inspection. Live visits obey the original movement rules. Locations, facades, business names, opening hours and offline terrain can be approximate. The archive is a sample of the national map. It does not certify every address.

The inspection scene keeps the 10 m edge samples of the central 3 × 3 km area. A 100 m grid and simplified buildings extend the view up to five tiles from the centre. Terrain continues out to twenty tiles. The outer mesh keeps extra points at the shore and on steep slopes. The live outer radius is 12 km on mini, 16 km on full and 20 km on ultra. Distant geometry is for display only. Elevations and coastlines can be approximate and some building heights are estimates. Ridges can change height as detailed terrain arrives during live travel. Walking, driving and flight use the original terrain and roads for collision.

The distant terrain uses Mapzen Terrain Tiles from [AWS Open Data](https://registry.opendata.aws/terrain-tiles/). SRTM and GMTED2010 are courtesy of the U.S. Geological Survey. ETOPO1 comes from the National Oceanic and Atmospheric Administration. See the [attribution guidance](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). The game derives its 40 m land cover and marine classification from ESA WorldCover 2021 ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). To prepare Terrarium zoom 10 tiles before baking, run `node tools/pc/world/prepare-horizon.mjs --country --download` from the checkout. The game makes no elevation downloads during play. Missing or corrupt local tiles fall back to the national 2 km overview. Original 30 m elevation patches take precedence where available. The ZIP includes baked inspection scenes and leaves the separate elevation tile cache in the checkout.

[지표 분류 출처 / Land cover source](https://esa-worldcover.org/en/data-access)
Zanaga et al. (2022), [ESA WorldCover 10 m 2021 v200](https://doi.org/10.5281/zenodo.7254221). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.

From the project directory containing `KOOPWorld.uproject`, set `UE_ROOT` to the installation root. macOS defaults to `mini`. Use `--profile full` after checking the GPU and driver features. The editor still needs an actual launch after `doctor` and `verify`.

```sh
python3 BuildTools/prepare.py doctor
python3 BuildTools/prepare.py verify
python3 BuildTools/prepare.py build
python3 BuildTools/prepare.py bake
python3 BuildTools/prepare.py visit --place busan --period evening
python3 BuildTools/prepare.py visit --place jeju --period night --base
```

| 선택 / Selection | 값 / Values |
|---|---|
| `--period` | `day`, `evening`, `night` |
| `--place` | `seoul`, `busan`, `daegu`, `incheon`, `gwangju`, `daejeon`, `ulsan`, `sejong`, `gyeonggi`, `gangwon`, `chungbuk`, `chungnam`, `jeonbuk`, `jeonnam`, `gyeongbuk`, `gyeongnam`, `jeju` |

### Local play link / 로컬 플레이 연결

준비된 프로젝트와 저장소 전체가 필요하다. 저장소 루트에서 실행한다. `--editor`에 설치된 실행 파일을 지정한다. Linux 예시를 macOS에서는 `Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor`로, Windows에서는 `Engine/Binaries/Win64/UnrealEditor.exe`로 바꾼다. `--radius`는 이웃을 미리 읽는 거리다. 소형 기기에서 0부터 시험하고 넓힐 수 있다. 한 방향으로 이동할 수 있는 거리를 제한하지 않는다.

This experiment needs a baked project and a full checkout. Run from the repository root. Supply the editor executable using `--editor`. On macOS use `Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor` and on Windows use `Engine/Binaries/Win64/UnrealEditor.exe`. On a small machine start with `--radius 0`. Increase it to prefetch neighbours without changing the area you can travel through.

```sh
npm run pc:dev
# 이미 준비된 편집기 / Already prepared editor
npm run pc:link -- --radius 1 --editor "$UE_ROOT/Engine/Binaries/Linux/UnrealEditor"
```

- 임시 로컬 창에서 혼자 하기를 시작한다. 이 창이 게임을 진행한다. UE 개발 실행은 카메라, 보행과 차량, 시민 자세, 날씨, 건물, 가구와 광원을 받는다. 마우스와 이동 키, F, G, E, Shift, Space, Ctrl만 이 창에 전달한다. 폼, 메뉴, 구매와 저장은 원본 창을 사용한다. 포커스를 잃거나 입력 갱신이 끊기면 키를 놓는다. 기본은 임시 세션이다. 로컬 웹과 같은 인물로 이어가려면 두 명령에 [같은 저장 칸](../../docs/PC-WORLD.md#slots)을 지정한다.
- Start solo play in the temporary local window. It owns the game session. The UE development build reads the camera, pedestrians, vehicles, poses, sky, buildings, furniture and lights. Only mouse look, movement keys, F, G, E, Shift, Space and Ctrl are sent to that game. Use the primary window for forms, menus, purchases and saves. Losing focus or the input heartbeat releases movement. Temporary sessions are the default. To continue a local citizen, specify [the same slot](../../docs/PC-WORLD.md#slots) in both launchers.
- 실내는 입장 시 정적인 형상과 색을 읽고 등 위치와 밝기를 갱신한다. 벡스코 등 전시장에서는 원본 로비와 전시실 그룹의 표시 상태를 따라 층과 출입구가 바뀔 때 보이는 형상만 갱신한다. 1 MiB가 넘는 메시는 로컬 연결 구간에서 무손실 압축을 사용한다. 화면 속 화면, 글자, 가족과 점원의 애니메이션, 동적 실내 재배치는 포함하지 않는다. 차 문은 닫혀 있다. 차량 부품이 구분된 모델은 바퀴와 조향을 갱신한다. 시민으로 걸을 때는 원본의 직업, 나이와 키 계산으로 모델을 정한다. 인물이 없는 자유 이동에는 기본 모델을 쓴다. 군중의 기본 동작은 원본 관절 자세 표본이다. 고급 리그와 추가 동작, 네이티브 메뉴 전체는 개발 대상이다.
- Interiors sample static geometry and colour on entry and update lights. Convention venues such as BEXCO follow the source foyer and hall visibility at doorways and on lift journeys. Meshes over 1 MiB use lossless compression on the local connection. Screens, text, animated family and shop staff and live rearrangement of furniture are excluded. Vehicle doors stay closed. Models with separate parts support wheel spin and steering. Walking residents use the original game’s job, age and height rules. Free movement without a resident uses a default model. Crowd models use the game's sampled bone poses. Advanced rigs, extra animation and the full native menus remain work for later stages.
- 연결 화면은 기본적으로 게임 상태 전송 주기에 맞춰 초당 60장까지 그린다. Mac은 `mini`로 시작하고 다른 기기는 엔진 화질 설정을 유지한다. `--graphics mini`와 `--graphics full`은 [일반 설정](BuildTools/graphics.json)을 사용한다. `--graphics realtime`은 상한을 유지하고 전용 형상을 켠다. `--graphics cinematic`을 고르면 [실사 설정](BuildTools/cinematic.json)으로 전환하고 화면의 프레임 상한을 해제한다. 두 파일을 `prepare.py`와 함께 쓰며 화질을 바꿔도 시뮬레이션 설정과 상태 전송 주기는 유지한다.
- The linked view defaults to 60 fps to match the game state feed. Mac starts with `mini`. Other machines keep the engine quality defaults. Use `--graphics mini` or `--graphics full` for the [standard profiles](BuildTools/graphics.json). `--graphics realtime` keeps the cap and enables the detailed models. Selecting `--graphics cinematic` loads the [cinematic profile](BuildTools/cinematic.json) and lifts the rendering cap. Both files are shared with `prepare.py`. Picture settings leave the simulation and state feed unchanged.
- 개발용 연결은 Shipping 빌드에서 비활성화한다. KWF4에는 카메라, 인물의 모델과 키 배율, 걸음 진행도, 옷의 세대, 바퀴와 차체 자세, 제동과 실내 조명을 담는다. KWO1은 머리와 의상 자세를 전달한다. KWR1은 지형과 실내 형상, KWI2는 세션, 입력 순서, 키와 시점 변화만 담는다. 수신 경로를 파일에서 읽지 않는다. `+X` 북쪽, `+Y` 동쪽, `+Z` 위쪽, 단위 cm다.
- The development link is disabled in Shipping. KWF4 carries camera, resident model and scale, stride, outfit generation, wheel and vehicle transforms, braking and room lighting. KWO1 carries a fitted head and outfit poses. KWR1 holds regional or indoor geometry. KWI2 contains session and sequence numbers, key mask and camera motion. Packets cannot supply a path. Coordinates are cm with +X north, +Y east and +Z up.

### Vehicle and crowd art / 차량과 군중 모델

```sh
npm run pc:art -- --list
npm run pc:art -- fleet/sedan_c
npm run pc:art -- fleet/sedan_c --detail
npm run test:pc-vehicles
npm run pc:art -- crowd/sky_suit --detail
npm run pc:art -- traffic/blueBus
npm run pc:art -- crowd/kr-office-f_16
```

- `pc:atlas` 또는 `pc:unreal:world` 후에 실행한다. `out/pc-art/<id>/<hash>/Reference.glb`가 Blender 편집 기준이다. 원점을 바꾸지 않는다. glTF 표준 미터 단위에 동쪽, 위쪽, 남쪽 순서다. 원본은 보관하고 다른 이름으로 편집한다.
- After staging `pc:atlas` or `pc:unreal:world`, use `out/pc-art/<id>/<hash>/Reference.glb` as the Blender reference. Preserve the pivot, in metres with east, up, south axes. Keep the reference and edit a separate copy.
- `--detail`은 운전 및 교통 차량의 기본 팩에서 상세 모델을 생성해 `detail-<hash>` 하위 폴더에 둔다. 원본 메시에 없는 세부 형상과 재질은 추정이다. 운전 차량은 바퀴 회전과 조향, 제동 상태를 실제 게임에서 읽는다. 스쿠터와 교통 차량은 원래의 바퀴 형상을 유지한다. 굴착기의 궤도는 정지 상태다. 차량마다 원본 바퀴를 분리할 수 있어야 하며 제동 캘리퍼는 조향만 따라간다.
- `--detail` generates an editable vehicle from the fleet or traffic pack under `detail-<hash>`. Added geometry and finishes are approximations. Player vehicles sample rolling, steering and braking from the active game. The scooter and road traffic keep their tyre geometry. The excavator's tracks are stationary. Calipers follow steering without rolling.
- 교체용 GLB에서 `motion: "factory"`를 유지하면 원본의 축을 적용한다. 이동 부품 이름과 `Head`, `Tail`은 그대로 둔다. 각 노드의 `extras.koopWheel.pivotMeters`는 glTF 모델 좌표 기준의 참고값이다. 이름을 바꾼 경우 내보내기가 중단된다. 고정형 또는 자체 언리얼 정적 모델에는 `motion`을 쓰지 않는다.
- For replacement GLBs keep `motion: "factory"` in the registration and preserve moving node names, `Head` and `Tail`. Node `extras.koopWheel.pivotMeters` is an editing aid in glTF model coordinates. The exporter uses the original vehicle pivots and rejects missing moving nodes. Omit `motion` for a rigid model or a native static asset.
- `Template.json`의 등록 항목에 실제 저작자와 이용 조건을 채운다. GLB는 `out/pc/actors/ultra/<id>.glb`에, 등록은 `tools/pc/variants.json`에 넣는다. `detail`도 같은 방식이다. 언리얼 자체 정적 모델은 `tools/pc/unreal-variants.json`에 등록하고 아래의 `package` 필드를 추가한다. 팩을 재생성하고 에디터에서 굽는다. 바닥, 문, 바퀴 축과 좌석은 따로 대조한다.
- Fill the actual credit and licence in the entry from `Template.json`. Place a GLB at `out/pc/actors/ultra/<id>.glb` and register it in `tools/pc/variants.json`. Repeat with `detail` as needed. For authored Unreal static meshes add the `package` field described below to the entry in `tools/pc/unreal-variants.json`. Rebuild and bake. Separately check ground contact, doors, axle and seat alignment.
- 액터의 `baseSha256`은 해당 기본형 KWM의 해시다. 일반 소품은 웹 GLB의 해시다. 여섯 경계값은 각 2 mm 안에 있어야 한다. 이 검사는 원점과 외곽 확인용이며 뼈대나 문 위치까지 보증하지 않는다. 기본형은 항상 유지한다.
- For actors `baseSha256` is the individual fallback KWM hash. For ordinary props it is the web GLB hash. Each of the six bounds must be within 2 mm. This checks registration and outer bounds. Rig and door alignment still need inspection. Always retain a base variant.

### PC movement / PC 이동

- [독립 조작과 게임 이어하기](../../docs/PC-WORLD.md#motion)를 따른다. `pc:drive`는 웹을 띄우지 않고 같은 보행, 주행, 비행 함수를 호출한다. 언리얼에서는 에디터와 Development 패키지 중 하나를 지정한다. 개발 연결은 KWF4를 사용한다. 이전 장면과 프레임을 섞지 말고 원본 코드와 변환 데이터를 함께 갱신한다.
- See [direct controls and continuation](../../docs/PC-WORLD.md#motion). `pc:drive` runs shared walk, vehicle and suit functions without a web window. Supply either the editor or a Development game for Unreal. Rebuild both the project and staged data together. The development link uses KWF4 frames.
- 리눅스에서 UE 설치 전에 이동을 확인할 때는 [공유 모델로 조작하기](../../docs/PC-WORLD.md#godot)를 참고한다. Godot 창의 색, 조명, 성능은 UE5 측정값과 구분한다.
- For local movement before installing UE on Linux, see [the shared-model preview](../../docs/PC-WORLD.md#godot). Report its lighting, colours and frame timings under Godot.
- 비행 자세는 웹의 `public/app-ext/flight-feel.js` 하나가 정한다. 몸의 위치와 회전, 두 팔과 두 다리의 각도를 `PSE1`로 보내고 언리얼은 그대로 그린다. 자세를 바꾸면 `npm run test:pc-flight`로 C++ 결과를, `npm run test:pc-motion`으로 웹과의 차이를 확인한다. 비행 카메라의 지연, 기울기, 속도에 따른 거리와 시야각도 같은 파일을 쓰며 `pc:drive`에서도 웹과 같다. 빠른 비행의 도시 번짐(`public/app-ext/rush-blur.js`)은 아직 없다. 슈트 1인칭의 눈 위치도 같은 파일에서 오지만 AI 보조 화면(`public/app-ext/suit-view.js`)은 원래 화면에만 있고 언리얼에는 아직 없다. 엔진의 모션 블러를 켜기 전에 실제 화면에서 슈트가 함께 번지지 않는지, 연결 프레임과 화면 주사율이 다를 때 고른지 확인한다.
- One file, `public/app-ext/flight-feel.js`, decides the flying pose. `PSE1` carries the body's place and turn and the angles of both arms and legs, and Unreal draws them as they are. After changing the pose check the C++ result with `npm run test:pc-flight` and the difference from the browser with `npm run test:pc-motion`. The flight camera's lag, lean, distance and lens at speed come from the same file, so `pc:drive` shows what the browser shows. The blur of the city in fast flight (`public/app-ext/rush-blur.js`) is still missing. The eye of the suit's first person view comes from the same file. Its AI assist display (`public/app-ext/suit-view.js`) exists only in the original window, not in Unreal yet. Before turning on the engine's motion blur, check on a real screen that the suit stays sharp and that the blur is even when link frames and the display run at different rates.
- 슈트의 기본 모델과 상세 모델은 어깨와 손목, 엉덩이, 추진기 등 움직이는 노드 이름과 회전 중심을 공유한다. 상세형은 마디, 노즐과 장갑을 보강한다. 장갑과 분사 길이를 바꾼 뒤에는 속도별 좌우 자세와 외곽을 다시 검사한다.
- Base and detailed suits share animated node names and pivots for shoulders, wrists, hips and thrusters. The detailed model adds joints, nozzles and armour. Recheck bounds and both sides at each tested speed when changing armour or exhaust travel.

## Art

- **우이천** 저장소의 `tools/pc/current.mjs`가 주변 타일을 포함한 수면 삼각형에서 물에 잠긴 꼭짓점을 연결한다. 양 끝 주변의 중간 높이로 하류를 고르고 같은 물길을 따라 앞뒤 90 m씩 살펴 방향을 추정한다. 길이 180 m 미만이거나 양 끝 높이 차가 0.5 m 미만이면 바람만 표현한다. UV0의 수심과 UV1의 동쪽 및 남쪽 성분은 연출용 추정값이다. 실제 유속, 수위 예보, 충돌, 통행이나 던지기 판정에 쓰지 않는다.
- 돌이 닿으면 최근 여섯 번의 접촉 위치와 각 접촉 뒤 지난 시간을 수면 재질에 전달한다. 파문이 하류로 밀려나면서 0.8초 내에 사라진다. 다시 보거나 다른 시점으로 바꾸면 남은 파문을 지운다. `verify`는 타일 경계의 일치와 마른 곳의 유속을 검사한다. 강변에서 직접 던져 수면 반사와 물방울이 같은 지점에서 시작하는지 확인한다.
- **Ui Stream** The checkout's `tools/pc/current.mjs` follows connected wet triangles across the tile ring. The median elevation near each end determines downstream, with a tangent fitted over 90 m on either side along the reach. Short reaches under 180 m and elevation differences below 0.5 m receive wind only. UV0 depth and UV1 east and south drift are visual estimates. They have no bearing on flood prediction, navigation, collisions or the throw result.
- The surface material follows up to six recent contacts. Expanding ripples drift downstream and fade within 0.8 seconds of flight time. Resetting a throw clears the old contacts from the material. `verify` checks dry points and matching boundary vectors. Check the reflections and splash positions in a local river throw as well.

- 공동현관의 선택형 PBR 재질은 저장소의 `node tools/pc/entry-materials.mjs`로 준비한다. 기본색, 표면 법선, 주변광 차폐와 거칠기 및 금속성 맵을 넣고 에디터에서 메시와 함께 굽는다. 하천과 지형의 UV0.x에는 물과 지표면 사이의 높이 차를 담는다. 이 추정값으로 수변 흙의 젖은 정도와 얕은 물의 빛을 조절한다. 실제 수심 측량이나 충돌 판정으로 사용하지 않는다.
- The optional entrance finish uses `node tools/pc/entry-materials.mjs` from the checkout. Bake base colour, normal and packed occlusion, roughness and metallic textures with the geometry. Terrain and river UV0.x carry an estimated signed separation between water and ground. It drives the wet bank and shallow tint. Use it only for rendering. It cannot supply measured depth or collisions.

고사양 전용 정적 메시를 `Content/KOOP/Art`에 두고 저장소의 `tools/pc/unreal-variants.json`에 등록한다. 원본 해시는 `out/pc/catalog.json`의 기본 모델에서 확인한다. 아래 예시의 패키지, 출처와 권리는 실제 검토한 값으로 바꾼다. 다시 `npm run pc:unreal`과 `all`을 실행한다.

Place authored native static meshes in `Content/KOOP/Art` and register them in the repository's `tools/pc/unreal-variants.json`. Use the original GLB digest in `out/pc/catalog.json`. Replace the package, license and credit below with reviewed values. Restage using `npm run pc:unreal` and run `all` again.

```json
{
  "models/villa-stair-entry": {
    "ultra": {
      "package": "/Game/KOOP/Art/Residential/SM_VillaEntry",
      "baseSha256": "41e5700b2baf8875d99dd3403a4c850f304785bd17873cd7025e8ee52e1e9648",
      "license": "REPLACE_WITH_REVIEWED_TERMS",
      "credit": "REPLACE_WITH_CREATOR"
    }
  }
}
```

- 원점과 외곽은 원본과 축 변환 후 2 mm 이내로 맞춘다. 언리얼에서 X는 북쪽, Y는 동쪽, Z는 위이며 단위는 cm다. 일반 변환기는 정적 삼각형, 정점색, 불투명 기본 재질, UV 두 세트와 도로 표시를 다룬다. 직접 만든 에셋에는 고유한 텍스처와 재질을 쓸 수 있다. 패키지 누락, 외곽 불일치 시 같은 단계의 변환본, 이어서 낮은 단계를 선택한다. 인터랙션과 충돌은 그래픽으로 재정의하지 않는다.
- Match the original pivot and bounds within 2 mm after transforming to X north, Y east, Z up in cm. Automatic conversion handles static triangles, vertex colour, opaque factors, two UV sets and road tags. Authored meshes can use their own textures and materials. Missing packages and bounds mismatches fall back to converted art in the same tier, then lower tiers. Keep interaction and collision independent.
- `Content/KOOP/Generated`와 `Content/KOOP/Runtime`은 생성물 전용이다. 직접 편집하지 않는다. 정적 모델의 재질 생성법을 바꾸면 재질과 메시 캐시 버전을 함께 올린다.
- Reserve `Content/KOOP/Generated` and `Content/KOOP/Runtime` for generated output. Bump material and mesh cache versions together when changing a static model's material generator.

### 실시간 지형과 외벽 / Live terrain and facades

저장소에서 준비한 프로젝트의 `KoopMaterials.h`를 바꾸면 편집기를 다시 빌드하고 `KoopBake`를 실행한다. 빌드 시 줄바꿈을 통일한 소스의 해시로 여섯 가지 실시간 재질의 이름을 결정한다. 편집기와 실행 파일이 같은 목록을 사용한다. 새 재질이 없으면 기존 외벽과 V4 재질을 찾는다. 이전 팩으로는 최신 표면을 검토할 수 없다. [원경과 경계 검사](../../docs/PC-WORLD.md#scenery) 후 가까운 상점, 옥상, 먼 창문을 낮과 저녁에 확인한다.

After changing `KoopMaterials.h`, rebuild the editor and run `KoopBake` on the prepared project. The build hashes the source with normalised line endings to name six live materials. The editor and runtime share one list. Missing revisions fall back to prior facades and V4 materials. Use a fresh bake for visual review. After [checking the terrain seams](../../docs/PC-WORLD.md#scenery), inspect nearby shops, rooftops and distant windows in daylight and at dusk.

## 배포 전 검토 / Before distribution

[KO-OP](https://github.com/yj-yu/koreaworld-rpg)의 코드와 데이터, CC BY-SA 모델, 지도 출처, [Unreal 계약](https://www.unrealengine.com/eula/unreal)과 [Steamworks 조건](https://partner.steamgames.com/doc/store/application)을 검토한다. 별도 허락이나 호환되는 대체물이 필요한 항목은 공개 패키지에서 제외한다. 편집기와 비공개 SDK는 포함하지 않는다.

Review the KO-OP code and data, CC BY-SA art, map attribution, Unreal agreement and Steamworks terms. Keep items requiring separate clearance or compatible replacements out of public packages. This project supplies no engine or private SDK.
