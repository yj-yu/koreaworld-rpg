# PC 검증 인계 / Desktop verification handoff

[한국어](#한국어) | [English](#english) | [이어진 것과 남은 것 / Connected](#connected) | [재현 / Replay](#replay)

## 한국어

2026-12-21 기준. 전체 게임이 대상이다. 번동은 하천 회귀 검사장이고 전국 17개 시도는 대표 장면이다. 브라우저의 기존 기능은 그대로 열어 둔다. PC 전용 화면과 모델을 배포 웹에 가져오지 않는다.

| 업무 | 원본과 연결 지점 | 확인할 것 |
|---|---|---|
| 웹에서 고친 기능 이어받기 | [공유 규칙](PC-LAYERS.md), [같은 작업 폴더에서 개발](PC-WORLD.md#development) | 변경 전 실행 기록을 남기고 수정 후 영향 경로를 찾는다. 같은 행동을 두 화면에서 재생한다. |
| 시민, 교통, 결제와 저장 | [생활과 저장](CLIENTS.md#life), [조작과 이어하기](PC-WORLD.md#motion) | 사람을 바꾸거나 다시 접속해도 같은 몸에 한 번만 반영한다. 과거 한 계정에 섞인 월별 기록은 당시의 개인별 내역을 복원할 수 없다. 원본을 보관한다. |
| 건물, 차량, 의상과 얼굴 | [원본과 상세 모델](PC-LAYERS.md), [언리얼 입력](../apps/unreal/README.md#art) | 기본 모델에 같은 ID로 상세 팩을 보탠다. 상세 팩 없이 먼저 실행한 뒤 접지, 관절, 충돌, 애니메이션을 비교한다. |
| 기기와 출시 | [언리얼 기기 검사](../apps/unreal/README.md), [전국 실행](../tools/pc/world/README.md) | 개발 PC의 로컬 게임이 판정한다. 직접 조작 경로는 이동을 지원한다. 메뉴와 나머지 생활 기능은 원본 창에서 계속 쓴다. |

### 확인한 표본

- 웹 실행 추적 R7에서 모듈 806개 중 653개의 로딩을 관찰했고 531개에서 실제 실행을 기록했다. 이후 커밋에는 다시 측정한다. 이 숫자로 언리얼에서 구현한 기능 비율을 계산할 수 없다.
- 서울과 부산의 도로 실험은 원본 차량과 시민 관리자를 사용한다. 서울 광장 70초 표본에서 4,200회 시뮬레이션을 진행했고 보행 신호에 맞는 출발 두 건과 감속 판단 28회를 관찰했다. 감속 횟수는 차량별 판정 수다. 가까운 차량을 향한 시선과 대화 우선순위는 재현용 시험에서 확인했다. 실시간 성능 수치는 별도로 측정한다.
- 고양 홍릉 추가 시 배경 1,089개 중 한 개를 새로 변환했다. 공통 도로 표현이 바뀌면 17개 장면을 모두 다시 계산한다. [지역 변환 검사](https://github.com/yj-yu/koreaworld-rpg/pull/489)와 [정류장 및 조명 검사](https://github.com/yj-yu/koreaworld-rpg/pull/494)의 병합 여부는 링크에서 확인한다.
- 의상 검사는 원본 96개 자세에서 소매와 목둘레, 후드 끈의 접합을 확인한다. 얼굴 편집 화면은 별도 검토 대상이다. 편집기, 사용자 저장과 생성 파일을 웹 빌드에 넣지 않는다.

### 다음 기기 검사

맥 미니와 우분투에서 각각 엔진 버전과 장치를 기록하고 C++ 프로젝트를 컴파일한다. 기본 모델로 도심, 실내, 야간, 비행과 인물 근접 시점을 재생한다. 같은 저장으로 상세 팩을 켜고 프레임 시간, 최장 멈춤, CPU와 GPU 메모리, 장면 전환을 비교한다. 마지막으로 개발 패키지를 별도 경로에 설치해 재실행한다. 이번 검사 범위는 공유 로직과 변환 자료, 표준 C++ 판독기와 셰이더다. 실제 UE 렌더링, 장치 성능, Steam 패키지와 배포는 미검증이다.

## English

As of 2026-12-21, the scope is the whole game. Beon is the river regression site. The atlas uses representative sites in all 17 provinces and metropolitan areas. Keep the shipped web client independent of desktop tools, packs and interfaces.

- Start from the [source and layer guide](PC-LAYERS.md#english) and [single checkout workflow](PC-WORLD.md#development). Record a baseline before editing. Follow the changed inputs, then replay the same action in both clients. The R7 trace observed 653 of 806 modules loading and recorded execution in 531. Recheck after updates. These counts cannot establish native feature parity.
- [Life and saves](CLIENTS.md#life) and [local controls](PC-WORLD.md#motion) keep one owner for each action. Retain a backup of older monthly records. Mixed historical totals cannot be split reliably by citizen. Direct movement runs locally. Use the original window for menus and other life actions.
- Use the [same model IDs](../apps/unreal/README.md#art). Check the base pack first, then registration, joints, collisions and motion with the optional tier. Adding Hongneung rebuilt one of 1,089 scenery variants. Changes to shared road rendering rebuilt all 17 scenes. Check [regional conversion](https://github.com/yj-yu/koreaworld-rpg/pull/489) and [street fixtures](https://github.com/yj-yu/koreaworld-rpg/pull/494) for current integration status.
- Seoul and Busan samples used the original managers. A 70 second Seoul Plaza run covered 4,200 steps, two steady walk departures and 28 per-vehicle speed reductions. Dedicated fixtures exercise glances and gesture priority. The wardrobe test checks shirt and hood attachments over 96 source poses. Review the editing interface separately.
- Follow [device evaluation](../apps/unreal/README.md#evaluate-a-device) on macOS and Ubuntu. Compile with the installed engine. Compare day, night, indoor, flight and face views at matching saves and camera positions. Record frame times, stalls, memory and streaming, then install and run a Development build separately. The data, portable C++ readers and shader checks here do not certify UE rendering, performance, packaging or a Steam release.

## Connected

2026-12-24, `507d368b0` 기준. Linux에서 확인했고 언리얼 에디터는 실행하지 않았습니다. / Checked on Linux at `507d368b0`. The Unreal editor was not run.

| 내용 / What | 웹을 고치면 / After a web change |
|---|---|
| 지형, 도로, 일반 건물 / Terrain, roads, ordinary buildings | `pc:sync`가 같은 원본에서 다시 변환 / Converted again from the same source by `pc:sync` |
| 랜드마크와 큰 건물 1,959곳 / 1,959 landmarks and large buildings | 같은 모델과 위치로 변환. 새 공용 그림은 `tools/pc/hero-images.mjs`에 등록 / Same models and places. Register a new shared picture in `tools/pc/hero-images.mjs` |
| 차와 시민의 움직임, 날씨, 임금, 저장 / Traffic, citizen movement, weather, pay, saves | 개발 연결이 게임 코드를 그대로 실행 / The development link runs the game's own code |
| 실사풍 시민과 아바타 (`public/people`) / Realistic citizens and avatar | 아직 안 이어짐. PC는 이전 시민 모델을 씀 / Not connected. The PC version still uses the earlier citizen models |
| 가까운 외벽의 깊이, 거리 시설물의 낡은 표면, 새 가로수 / Facade depth, worn street furniture, new street trees | PC 도구에 이 모듈을 읽는 코드가 없음. 화면 확인 필요 / No PC tool reads these modules. Check on screen |

### 다음 순서 / Next steps

1. 언리얼이 설치된 기기에서 `prepare.py evaluate`를 한 번 실행해 실제 화면과 속도를 남긴다. / Run `prepare.py evaluate` once on a machine with Unreal and keep its pictures and frame times.
2. 실사풍 시민을 잇는다. `public/people-packs`를 읽는 변환기를 `tools/pc`에 두고, 몸과 옷의 원본은 하나로 유지한다. 움직임은 지금의 개발 연결로 보낸다. / Connect the realistic people. Read `public/people-packs` in a converter under `tools/pc`, keep one source for bodies and clothes, and send movement through the present link.
3. 외벽 깊이, 낡은 표면과 가로수는 웹 셰이더를 옮기지 않고 원본 값과 그림을 넘겨 언리얼 재질로 그린다. / For facades, wear and trees, pass the source values and pictures and draw them with Unreal materials. Do not port the web shaders.
4. 하루 한 번 최신 `main`에서 `pc:sync -- --target unreal`과 `pc:source:check`를 돌려 끊긴 곳을 바로 찾는다. / Run `pc:sync -- --target unreal` and `pc:source:check` on the latest `main` once a day to find breaks early.

## Replay

```sh
npm run pc:coverage -- --check-storage
npm run pc:source:check -- --profile ultra --trace --atlas
# 원본 수정 뒤 기준 기록을 갱신하기 전에 실행 / After edits and before replacing the trace
npm run pc:impact
npm run test:pc-detail
npm run test:pc-city -- --place seoul --profile ultra --crossings
npm run test:pc-city -- --place busan --profile ultra
npm run test:pc-minds
node tests/pc-tailoring.mjs
npm run test:pc-outfit -- --all --sanitize
npm run test:pc-expression
npm run pc:sync -- --target unreal
npm run pc:art:check -- --all
npm run test:unreal
```
