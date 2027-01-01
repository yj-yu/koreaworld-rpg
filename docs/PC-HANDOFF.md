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
| 가까운 시민과 플레이어의 실사풍 외형 (`public/people`) / Realistic look of nearby citizens and the player | `tools/pc/world/person.mjs`가 웹과 같은 팩과 옷차림으로 몸, 옷, 머리카락과 기록된 걸음을 변환. 예전 시민은 PC에서 쓰지 않는다. 만들 수 없는 옷은 저장된 옷이나 기본 옷으로 바꾼다 / Bodies, clothes, hair and recorded walks are converted from the browser's own packs and wardrobe. The earlier characters are gone from the PC version. A garment that cannot be built gives way to the saved or the plain clothes |
| 멀리 있는 시민 / Citizens further away | 실사풍 (`tools/pc/world/passer.mjs`, 종류마다 한 사람을 구움, 언리얼 화면은 미확인) / Realistic (one baked person per kind, not yet seen in Unreal) |
| 나무 / Trees | 실제 가지와 껍질, 철에 맞는 잎 (`tools/pc/world/tree-art.mjs`, 언리얼 화면은 미확인). 잎은 팩을 만든 날의 서울 날짜를 따름 / Real branches, bark and leaves of the season (not yet seen in Unreal). The leaves follow the Seoul date on which the pack is made |
| 거리 시설물의 낡은 표면 / Worn street furniture | 모델 153개에 녹, 빗물 자국, 먼지와 밑동 때 (`tools/pc/world/wear-art.mjs`, 언리얼 화면은 미확인) / Rust, rain streaks, dust and dirt on 153 models (not yet seen in Unreal) |
| 가까운 외벽의 깊이 / Facade depth | 웹과 같은 벽 종류, 색, 창 크기로 창을 벽 안쪽에 그림 (`tools/pc/world/facade-finish.mjs`, `KoopMaterials.h`, 언리얼 화면은 미확인) / Windows sit back in the wall with the browser's wall classes, colours and opening sizes (not yet seen in Unreal) |

### 다음 순서 / Next steps

1. 언리얼이 설치된 기기에서 `prepare.py evaluate`를 한 번 실행해 실제 화면과 속도를 남긴다. / Run `prepare.py evaluate` once on a machine with Unreal and keep its pictures and frame times.
2. 사람을 더 다듬는다. 멀리 있는 시민은 종류마다 얼굴과 옷 모양이 하나이고 색만 다르며, 눈을 깜빡이거나 웃지 않고, 긴 치마와 외투가 없다. 가까운 인물은 머리카락이 머리와 함께만 움직이고, 부드러운 머리끝, 치아, 모공과 옷감 무늬가 빠져 있다. 머리카락의 밝기는 눈으로 맞춘 추정값이다. / Refine the people. Citizens further away share one face and cut of clothes per kind and differ in colour; they do not blink or smile, and none wears a long skirt or coat. Up close, hair only follows the head, and soft hair tips, teeth, pores and weave are left out. The brightness of hair is an estimate by eye.
3. 외벽의 창 깊이는 셰이더가 그리므로 건물 윤곽은 평평하고, 깊은 창에 햇빛 그림자가 지지 않는다. 층마다 다른 사무실 물건과 뒤쪽 벽의 얼룩은 아직 없다. 나무와 시설물은 종류마다 모양과 자국이 하나다. 플라타너스와 벚나무 구분, 큰길의 조사된 가로수 줄, 코드로 만든 시설물(가로등 기둥, 신호등, 벤치)은 아직 넘어가지 않는다. / The wall shader draws the depth of the windows, so the outline of a building stays flat and the sun casts no shadow into the recess. Things standing in office windows and stains on blank walls are still missing. Trees and furniture have one shape and one wear pattern per kind. Plane and cherry trees, the surveyed rows along wide roads, and furniture made in code (lamp posts, signals, benches) do not reach Unreal yet.
4. 매일 밤 `Full regression`이 `tests/pc-full-pack.mjs`로 언리얼 팩 전체를 다시 만들어 끊긴 곳을 찾고, `tests/pc-source-replay.mjs`로 원본을 재생해 비교한다. / Every night `Full regression` rebuilds the whole Unreal pack with `tests/pc-full-pack.mjs` to find breaks, and replays the source with `tests/pc-source-replay.mjs`.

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
node tests/pc-people.mjs
npm run test:pc-outfit -- --all --sanitize
npm run test:pc-expression
npm run pc:sync -- --target unreal
npm run pc:art:check -- --all
npm run test:unreal
```
