# KO-OP Unreal Engine 5

[한국어](#한국어) | [English](#english) | [Art](#art)

## 한국어

번동과 우이천을 불러오는 독립 C++ 개발 프로젝트다. UE5를 고사양 클라이언트의 첫 대상으로 두고, 같은 입력으로 하드웨어별 화질과 실행 비용을 측정한다. 설치된 엔진에서 C++ 빌드, 재질 컴파일, 화면, 패키지를 각각 확인해야 한다. Steam에 올릴 수 있는 완성 게임은 아직 준비되지 않았다.

### 처음 열기

1. 설치할 UE 5.x 버전의 [macOS](https://dev.epicgames.com/documentation/en-us/unreal-engine/macos-development-requirements-for-unreal-engine), [Linux](https://dev.epicgames.com/documentation/en-us/unreal-engine/linux-development-requirements-for-unreal-engine), [Windows](https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-and-software-specifications-for-unreal-engine) 도구 요구 사항을 먼저 확인한다. 대상은 UE 5.6 이상이다. Mac은 Xcode 전체와 해당 버전의 Metal 도구, Linux는 Epic의 해당 툴체인, Windows는 C++ 개발 환경이 필요하다.
2. 저장소에서는 루트에서 아래 명령을 실행한다. 독립 압축본은 입력 자료가 이미 들어 있다. 압축을 풀고 `KOOPWorld.uproject`가 있는 폴더에서 바로 다음 단계로 간다.

```sh
npm ci
npm run pc:unreal
cd apps/unreal
```

3. Python 3.10 이상을 사용한다. `doctor`는 로컬에서 하드웨어, 남은 공간과 설치 여부를 읽는다. 외부로 보내지 않는다. 자동 검색에서 원하는 엔진을 찾지 못하면 모든 명령에 `--engine "/path/to/UE_5.x"`를 붙이거나 `UE_ROOT`를 지정한다. 경로는 `Engine` 폴더의 상위다.

```sh
python3 BuildTools/prepare.py doctor
python3 BuildTools/prepare.py verify
python3 BuildTools/prepare.py all --profile mini
python3 BuildTools/prepare.py play --profile mini
```

4. `verify`는 입력 파일과 시간 순서, 좌표, 해시를 검사한다. `c++`가 있으면 실제 메시 판독기와 거리별 선택 규칙을 별도로 컴파일한다. `all`은 에디터 모듈 빌드, `KoopBake` 임포트, 에디터 게임 모드 시작과 화면 전환 검사를 순서대로 수행한다. 단계별 명령은 `build`, `bake`, `smoke`다. 첫 실행에서는 셰이더 컴파일과 캐시 생성에 시간이 걸린다. 첫 화면이 자동으로 닫히고 `Saved/Koop-smoke.log`에 `KOOP_VIEW_OK`가 남으면 `play`로 연다.

### 맥 미니와 워크스테이션

- Apple Silicon 맥 미니는 `mini`로 시작한다. 동시 빌드 작업 2개, 1440×900 창, 내부 해상도 비율 75%, 중심 1 km 구역을 먼저 연다. 주변 구역은 C로 켤 수 있다. 이 설정도 빌드와 임포트 과정에서는 전체 소스를 처리한다. 메모리 압박은 활성 상태 보기에서 확인한다.
- 워크스테이션은 `full`로 주변 8개 타일과 원경, 2560×1440, 내부 해상도 비율 100%를 시험한다. 두 프로필은 기기 검증 시작점이다. `--base`는 기본 모델 비교용이다. PC판의 최종 해상도와 세부 표현은 웹 예산과 독립적이다.
- Node 22.23.3을 PATH에 두면 실행 도구가 날짜와 임금 실험을 활성화한다. 로컬 계산기는 같은 JS 규칙을 쓴다. Node 없이도 평일과 공휴일 표본을 재생한다. 기본 저장은 한국 시각 30분 간격이며 연속 세계의 전체 저장과는 범위가 다르다.
- 원격 셸에서 `doctor`, `verify`, `build`를 수행할 수 있다. 화면 검증에는 실제 그래픽 세션이 필요하다. 헤드리스 검사만으로 렌더링 성공을 판단하지 않는다.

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
- `benchmark`는 준비 후 시점별 틱 간격, 평균 FPS, 하위 1% 구간, 95와 99백분위 프레임 시간을 `Saved/KOOP-Frames.csv`와 `Saved/KOOP-Benchmark.json`에 남긴다. GPU 비용과 VRAM은 Unreal Insights와 GPU 프로파일러로 따로 확인한다.
- `package`는 현재 운영체제용 Development 빌드를 `Saved/Evaluation`에 만든다. 외부 계산기와 Steam SDK는 동봉하지 않는다. Windows용은 Windows 도구 체인에서 따로 검증한다.
- `python3 BuildTools/tests.py`는 가상 자료로 검사 도구의 오류 처리를 확인한다. `python3 BuildTools/shaders.py`는 재질식 검사를 한다. `DXC`를 [공식 컴파일러](https://github.com/microsoft/DirectXShaderCompiler/releases) 경로로 지정하면 DXIL과 SPIR-V로도 컴파일한다. 언리얼의 재질 조합과 Mac Metal 검사는 에디터에서 진행한다.

## English

This standalone C++ project stages Beon and Ui Stream. UE5 is the first high-end target. Validate compilation, materials, the rendered scene and packaging in a locally licensed engine. Steam publication remains a future step.

1. Install UE 5.6 or later in the 5.x series. Follow Epic's [macOS](https://dev.epicgames.com/documentation/en-us/unreal-engine/macos-development-requirements-for-unreal-engine), [Linux](https://dev.epicgames.com/documentation/en-us/unreal-engine/linux-development-requirements-for-unreal-engine) or [Windows](https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-and-software-specifications-for-unreal-engine) instructions for the matching Xcode and Metal tools, Linux toolchain or C++ workload.
2. In a repository checkout, run `npm ci`, `npm run pc:unreal` and `cd apps/unreal`. The standalone archive includes `Inputs/`. Unzip it and start in the directory containing `KOOPWorld.uproject`.
3. Use Python 3.10 or later, or `py -3` on Windows. Set `UE_ROOT` or pass `--engine` with the directory containing `Engine/` if detection picks the wrong version. The doctor prints local hardware and installation details without transmitting them.
4. Use the commands below. `verify` checks the input pack and compiles the mesh reader and level selection tests when `c++` is available. `all` combines `build`, `bake` and `smoke`. Wait for shader compilation on first use. The game preview closes after the smoke test. Check `Saved/Koop-smoke.log` for `KOOP_VIEW_OK` before starting `play`.

```sh
python3 BuildTools/prepare.py doctor
python3 BuildTools/prepare.py verify
python3 BuildTools/prepare.py all --profile full
python3 BuildTools/prepare.py play --profile full --english
python3 BuildTools/prepare.py benchmark --profile full
python3 BuildTools/prepare.py package
```

The Mac default `mini` limits parallel build actions to two, opens a 1440×900 window at 75% screen percentage and starts with the central kilometre. Baking still processes all source meshes. Check memory pressure in Activity Monitor. The workstation default `full` opens 2560×1440 at 100% with eight surrounding tiles and distant relief. Both profiles are starting points. Use `--base` for a baseline. A remote shell can run doctor, verification and builds. Rendering needs a working graphics session.

### Evaluate a device

```sh
python3 BuildTools/prepare.py evaluate --profile mini
```

Run from the extracted project with a licensed editor installed. The command checks inputs, builds, bakes and tests both languages on the host. It captures the city, shore, lamp, entrance, night and resident experiment. It collects twelve PNGs, frame data, the scene digest, hardware and engine information in a fresh `Saved/KOOP-Results-*.zip`. It excludes logs and saves. Nothing is uploaded.

### Controls

Use the top bar to explore, select a resident, visit the shore or inspect a model. Drag to look or orbit, use the wheel to zoom, WASD to move, Q/E for height, and R to reset. Keys 1 through 4 select city, light, entrance and shore. M switches detail and C toggles the surroundings. Ctrl+C and Ctrl+V exchange location coordinates via a web link.

Drag the timeline or use P and the arrow keys. H changes the day sample, V toggles the wage scenario and Tab opens the resident panel or selects the next person. With Node 22.23.3 on PATH, B and N change the date, minus and plus adjust the wage, and Enter computes a day. At the shore, press Space or K twice to charge and release, J to replay. Scores remain local to this session. Without Node, two sample days and the shore practice remain available. The PC pack stores the web results at integer milliseconds. With C++ and Node, verify compares both ends of every scoring interval against the original rules. L switches languages and F1 toggles the panels.

### Rendering, measurements and packaging

- Run `python3 BuildTools/prepare.py review --profile mini` for six game frames in a new `Saved/KOOP-Review/<id>/` directory with `Review.json`. Add `--english` to repeat. The tool checks PNG integrity, dimensions and duplicates. Check fonts, reflections, bridge undersides and model transitions visually.
- The benchmark warms up for ten seconds and samples four poses for ten seconds each by day and by night. Save `Saved/KOOP-Frames.csv` and `Saved/KOOP-Benchmark.json` before comparing profiles. Check average FPS, the slowest one percent and the 95th and 99th percentiles by pose. Tick intervals require separate GPU and memory profiling in Unreal Insights.
- Package creates a local Development build for the host OS in `Saved/Evaluation`. Use a Windows toolchain for Win64. The packaged test excludes the external simulation process and Steam SDK.
- Run `python3 BuildTools/tests.py` to exercise failure handling with synthetic inputs. `python3 BuildTools/shaders.py` examines the material expressions. Set `DXC` to the [official compiler](https://github.com/microsoft/DirectXShaderCompiler/releases) to also compile DXIL and SPIR-V. The editor must still check full material permutations and Metal.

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
      "baseSha256": "dcedb618bffed54cbbd2a239ed0b11861dfdb912cbd80261e9ca8041e9270aa3",
      "license": "REPLACE_WITH_REVIEWED_TERMS",
      "credit": "REPLACE_WITH_CREATOR"
    }
  }
}
```

- 원점과 외곽은 원본과 축 변환 후 2 mm 이내로 맞춘다. 언리얼에서 X는 북쪽, Y는 동쪽, Z는 위이며 단위는 cm다. 일반 변환기는 정적 삼각형, 정점색, 불투명 기본 재질, UV 두 세트와 도로 표시를 다룬다. 직접 만든 에셋에는 고유한 텍스처와 재질을 쓸 수 있다. 패키지 누락, 외곽 불일치 시 같은 단계의 변환본, 이어서 낮은 단계를 선택한다. 인터랙션과 충돌은 그래픽으로 재정의하지 않는다.
- Match the original pivot and bounds within 2 mm after transforming to X north, Y east, Z up in cm. Automatic conversion handles static triangles, vertex colour, opaque factors, two UV sets and road tags. Authored meshes can use their own textures and materials. Missing packages and bounds mismatches fall back to converted art in the same tier, then lower tiers. Keep interaction and collision independent.
- `Content/KOOP/Generated`와 `Content/KOOP/Runtime`은 생성물 전용이다. 직접 편집하지 않는다. 재질 생성법을 바꾸면 재질과 메시 캐시 버전을 함께 올린다.
- Reserve `Content/KOOP/Generated` and `Content/KOOP/Runtime` for generated output. Bump material and mesh cache versions together when changing a material generator.

## 배포 전 검토 / Before distribution

[KO-OP](https://github.com/yj-yu/koreaworld-rpg)의 코드와 데이터, CC BY-SA 모델, 지도 출처, [Unreal 계약](https://www.unrealengine.com/eula/unreal)과 [Steamworks 조건](https://partner.steamgames.com/doc/store/application)을 검토한다. 별도 허락이나 호환되는 대체물이 필요한 항목은 공개 패키지에서 제외한다. 편집기와 비공개 SDK는 포함하지 않는다.

Review the KO-OP code and data, CC BY-SA art, map attribution, Unreal agreement and Steamworks terms. Keep items requiring separate clearance or compatible replacements out of public packages. This project supplies no engine or private SDK.
