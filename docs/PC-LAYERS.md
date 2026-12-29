# 게임 원본과 PC 확장 / Game source and PC layers

[한국어](#한국어) | [English](#english) | [실행 예 / Commands](#commands) | [검증 인계 / Verification handoff](PC-HANDOFF.md)

## 한국어

목표는 하나의 한국 시뮬레이션을 여러 화면에서 이어 하는 것이다. 웹은 지금처럼 설치 없이 탐사한다. 고사양 PC에는 같은 게임의 상태를 읽는 언리얼 시점과 별도로 확장할 수 있는 모델, 조명, 애니메이션, 추론을 제공한다. 게임의 범위에는 일상, 가족과 이웃, 생계, 정치와 경제, 교통, 건물 안팎, 여행, 신의 권능과 비행이 모두 들어간다. 번동은 하천과 이동을 반복해서 확인하는 기준 지점이다.

### 작업할 때 먼저 고를 경로

| 바꿀 내용 | 고칠 원본 | 이번 변경으로 확인할 일 |
|---|---|---|
| 결제, 임금, 보상, 직업, 일과, 활동과 저장 | 기존 `src`, `public`, 데이터 정의 | 정해진 입력으로 재생한다. 결제 전후, 재접속, 시민 교체, 충돌한 저장을 두 경로에서 비교한다. |
| 키보드, 마우스, 패드, 휴대전화와 메뉴 | 공유 명령과 각 화면의 입력 처리 | 같은 동작을 한 번만 실행한다. 포커스를 잃거나 실내에서 빠져나올 때 누른 키를 해제한다. |
| 건물, 의상, 차량과 배경 | 웹의 논리 ID와 기본 모델 | 원점, 미터 단위, 경계, 관절과 접점을 먼저 맞춘다. 선택 상세 모델이 잘못되거나 빠져도 기본 모델로 돌아간다. |
| 가까운 시민과 차량의 세밀한 반응 | 원본 관리자와 `tools/pc/world/detail.mjs` | PC만 보행자 예측과 표본을 늘린다. 길, 신호, 실제 제동, 고용과 급여 판정은 원본에서 처리한다. |
| 피부, 머리카락, 조명, 고해상도 재질 | `tools/pc/world`와 `apps/unreal` | 웹에는 기본 외형만 필요하다. 가까운 거리의 PC 모델은 인물의 키, 손발 위치, 의상 색과 소유자를 유지한다. |

**첫 실행은 같은 체크아웃에서 한다.** `pc:dev -- --web`은 로컬에 원본을 띄운다. `pc:dev`는 같은 원본의 게임 세션에 두 번째 언리얼 시점을 붙인다. 이때 기존 브라우저에서 지역과 인물을 선택하고 실내 활동과 메뉴를 사용한다. `--direct`는 브라우저 없이 걷기, 운전, 비행, 교통과 발견을 실험한다. 모든 화면이 언리얼로 옮겨진 상태는 아니다. [전국판과 저장 안내](PC-WORLD.md#development), [UE 준비](../apps/unreal/README.md#korea), [에셋 규칙](CLIENTS.md#한국어)을 따른다.

### 웹을 한 번 고치면

1. `npm run pc:coverage`로 `src`와 `public` 아래 JS, MJS 원본의 파일별 지문을 만든다. `out/pc-coverage/modules.json`에서 직접 가져오는 도구, 이동과 인물 등 PC 진입점에서 닿는 모듈, 동적으로 정하는 경로를 찾는다. 공통 필수 모듈이 빠지면 명령이 실패한다.
2. `npm run pc:source:check`는 현재 작업 파일에서 실제 플레이를 실행하고 `out/pc-coverage/played.json`을 쓴다. 응답을 받은 모듈과 정적 의존 경로는 다른 지표다. 해당 기능을 끝까지 수행했는지는 영역별 재생 시험으로 판단한다. 새 동적 기능은 실제로 여는 동작을 검사에 추가한다.
3. 소스 플레이에는 보관용 ZIP이 필요 없다. 릴리스 후보에서는 `pc:sync`를 실행해 바뀐 원본을 반영하고 `--check`로 확인한다. 다른 기기에서는 같은 커밋과 잠금 파일을 사용한다. 서비스의 저장 기록이나 로그인은 가져오지 않는다. 서버에서 실시간으로 상태를 합치는 기능은 별도 과제다.
4. 같은 시점의 웹 기준 빌드와 비교해 시작 JS, 지연 모듈, GPU 메모리, 비행 중 타일 업로드, 낮은 사양의 입력 결과를 확인한다. 웹에 PC 팩이나 개발 경로가 보이면 릴리스를 보류하고 의존 관계를 바로잡는다. 기존 CI와 화면 승인 절차를 별도로 지킨다.

### 인물과 저장 항목

`npm run pc:coverage -- --check-storage`는 원본 JS, 시작 화면의 스크립트와 저장 이름을 지정하는 공통 데이터 파일을 읽는다. `out/pc-coverage/modules.json`의 `storage.rows`는 항목별 출처와 소유자를 표시한다. `review`인 이름이 있으면 검사 명령은 실패한다. 새 이름을 저장 대상으로 자동 등록하지 않는다.

- 시민별 기록은 몸 전환 시 따르는 항목이다. 지갑과 휴대전화처럼 섞인 기록은 필드별로 나눈다. 플레이어 기록은 코디, 업적, 정책, 탐험 등 허용된 값만 옮긴다. 인증 정보와 연결 설정, 연구용 기록은 개인 기기에 둔다.
- `computed`에는 이름을 확정하지 못한 호출 위치의 파일과 개수가 있다. 지역 상수와 객체, 인물별 저장 목록을 순회하는 코드는 변수의 유효 범위에 맞춰 해석한다. 동적으로 구성되거나 재할당된 이름을 쓰는 파일이 바뀌면 미확인 개수가 같아도 `pc:impact`의 `computedStorage`에 나타난다. 보조 함수 호출부도 함께 확인한다. 정적 목록만으로 호환을 판단할 수 없다.
- `--trace` 검사에서 `present`는 그 단계가 끝날 때 임시 저장소에 이름이 있던 경우다. `maxUnknown`은 한 번에 보인 미분류 이름 수의 최댓값이다. 임시 페이지 밖으로는 미리 정한 번호와 개수만 전달한다. 실제 값은 읽지 않는다.
- `pc:impact`는 검사 전후의 새 항목, 삭제, 분류 변경, 출처 소실을 찾는다. 기존 파일과 현재 파일을 번갈아 열고 원래 게임의 표시와 보상, 한 번 더 열었을 때의 결과를 확인한다.

### 변경한 기능을 다시 찾기

수정 전에 `npm run pc:source:check -- --trace`를 실행한다. 실제 게임이 시작되고 외형, 걷기, 운전, 비행, 시민, 실내, 야간, 부산, 제주, 서울과 지하철을 검사한다. 이어서 배차 취소와 완료, 편의점 결제 취소와 두 번 누르기, 휴대전화 지갑 두 번 열기, 장소 목록, 지도, 서울역 검색과 지도 복귀를 확인한다. 마지막에는 서로 다른 시민 두 명에게 연이어 깃들었다가 되돌아온다. 메뉴에서 시간이 멈춘 동안에도 원래 게임에서 착용을 완료한 세대만 사용한다. 앞서 만든 얼굴은 숨기고, 새 모델을 기다리는 동안 공유 모델을 쓴다. 인물별 지갑과 월별 명세도 대조한다. 택시 승하차 좌표를 직접 지정해 보상을 검사한다. 실제 운전 시간과 경로는 별도 검사다. 결제 관련 변경에는 `npm run pc:slot:check -- --motion`도 권한다. `out/pc-coverage/trace.json`에 변경 전 모듈 정보와 실행 단계를 남긴다. 수정 후 새 기록을 만들기 전에 `npm run pc:impact`를 실행한다. 이전 기록을 따로 보관했다면 `-- --from 경로`로 지정한다. JSON 출력은 `-- --json`이다.

`requestedBy`는 그 플레이에서 브라우저가 알려 준 요청자 중 원본에 해당하는 첫 스크립트를 담는다. 실행할 때 파일 이름을 조합하는 교통과 언어 모듈도 불러온 쪽까지 따라갈 수 있다. 경로를 계산한 모듈, 단계별로 실행한 함수, 로드한 파일을 서로 구분한다. 캐시, 워커, 다른 실행 조건에 따라 기록이 비어 있을 수 있다. 이동 관련 변경에는 주행과 차량, 시민 재생도 추천한다.

- `observed`는 해당 파일을 요청해 받은 경우다. `called`는 메인 페이지에서 실제 실행한 개발용 JS 함수의 고유 위치 수다. 파일 전체가 평가된 것만으로는 세지 않는다. `phases`는 함수 실행을 관측한 단계다. 단계가 겹치는 동안 다른 작업도 실행될 수 있다.
- 실행 기록에는 주소 매개변수, 소스 본문, 함수 이름과 인수, 개인 저장값을 넣지 않는다. 계측은 별도 검사에서만 한다. 계측 시간은 성능 측정에 쓰지 않는다. 워커와 엔진 내부의 함수는 집계 대상 밖이다.
- 이전과 현재 참조 양쪽을 거슬러 변경, 추가, 삭제된 JS와 MJS의 영향을 찾는다. 기록이 없거나 실행 중 경로를 정하는 모듈은 해당 동작을 별도로 재생한다. 데이터, 모델, HTML과 스타일 변경은 자체 검사와 `pc:sync -- --check`로 확인한다.

### 코드가 그대로여도 달라지는 입력

`pc:coverage`와 `pc:source:check`는 `index.html`, `world.json`, `public`, `src`, `data`를 확인한다. JS와 MJS 원본 목록에 포함된 파일은 에셋에서 제외한다. `assets.rows`는 상대 경로와 바이트 수, 내용 지문을 보관한다. `offline`은 오프라인 규칙 묶음에 들어가는 입력을 뜻한다. 변환한 모든 모델이 여기에 해당하지는 않는다.

1. 편집 전 `npm run pc:source:check -- --trace`를 실행한다. 비교 결과가 필요하면 `out/pc-coverage/trace.json`을 로컬의 다른 경로에 보관한다.
2. 편집 후 기준을 갱신하기 전에 `npm run pc:impact`를 실행한다. 이전 기록은 `-- --from 경로`로 지정한다. 터미널은 변경된 입력 40개까지 보여 준다. `--json`의 `assetChanges`는 전체 목록이며 구형 기록과 비교할 때는 `null`이다.
3. `observed`는 로컬에서 응답을 받은 기록이다. 에셋의 `phases`와 `requestedBy`는 응답 시점과 관측 가능한 호출자를 가리킨다. 캐시, 워커, 여러 단계에 걸친 다운로드 때문에 빈칸이 생길 수 있다. 표시 품질은 두 클라이언트에서 확인한다. 예를 들어 시민 일과표는 같은 시각의 활동을 비교하고 상위 모델은 교체 전후의 기준점과 충돌을 확인한다.

이 검사는 개발용 명령을 실행할 때만 파일을 읽는다. 에디터 코드, 선택형 PC 아트, 빌드 스크립트와 패키지 상태는 `pc:sync -- --check`와 해당 검사에서도 확인한다.

### 바뀐 장소 검사

건물 모델, 위치, 지면 기준, 크기, 조명이 바뀌면 `pc:impact`의 장소 목록을 확인한다. `assets.sites`는 웹의 장소 정보와 PC 배치 값을 함께 기록한 지문이다. 모형이나 공용 이미지를 고치면 이를 쓰는 모든 장소를 방문한다. 이전 기록에 지문이 없으면 파일 변경만 찾을 수 있다. 이때 위치를 고친 곳은 `--id`로 지정한다. 서울 지형 타일을 수정하면 그곳의 높이를 참조하는 건물을 다시 확인한다. 전국 지형은 `--id`로 고른다.

1. 원본을 수정하기 전에 만든 기록을 유지한 채 `npm run pc:sync -- --target unreal`을 실행한다.
2. `npm run pc:art:check -- --all`은 전체 배치와 기본 모델의 변환 기록, 메시 및 텍스처 파일을 검사한다.
3. `npm run pc:art:check -- --visit`으로 변경된 장소를 실제 게임에서 방문한다. 다른 기준을 쓴다면 같은 명령에 `--from 경로`를 추가한다. 삭제한 장소는 배치 파일에서 사라졌는지 확인한다.
4. 특정 장소를 다시 볼 때는 `npm run pc:art:check -- --id busan-nurimaru --id goyang-ikneung --id gangnam-crossing --visit`처럼 ID를 나열한다. 강남역은 건물 본체가 화면에 준비된 뒤 외벽을 그리는 경우도 확인할 수 있다. 방문은 임시 브라우저에서만 진행한다.

입구 높이는 `src/landmarks/ground-reference.js`에서 계산한다. 모델 중심에서 세계 좌표 X와 Z로 이동한 지점의 지면을 읽고, 모델 안 입구의 높이를 뺀 다음 원래 높이 보정을 적용한다. 지면이 준비되지 않으면 원본 고도를 유지한다. 경사에 맞춘 성벽과 떠 있는 물체의 기존 규칙도 유지한다. 낮, 노을, 밤에 카메라로 전송된 메시와 발광 강도를 확인한다. 이 검사는 가림, 그림자, 고해상도 교체 모델의 품질이나 언리얼 프레임 시간을 판정하지 않는다.

영주역, 무섬마을, 소수서원과 선비촌, 부석사의 모델 7개를 옮길 때는 원본의 기준 높이와 `public/data/world-static.json`을 함께 확인한다. 낮은 해상도나 오프라인에서 지면 차이가 크면 공통 스트리머의 `YEONGJU_DEM` 범위를 조정한다. `node scripts/bake-dem-patches.mjs --yeongju`로 경상권 팩의 `data/yeongju-*.bin` 네 파일을 만든다. 게임은 접근한 지역의 파일만 읽는다. PC에서도 이 파일을 그대로 사용한다. 처음에는 온라인 고도 자료가 필요하다. `--cache DIR`로 저장소 밖에 원본을 보관하고 같은 명령에 `--check`를 붙여 결과를 비교한다. `node tests/regional-yeongju-ground.mjs`로 웹과 PC의 기준 높이, 타일 경계와 다운로드 복구를 확인한다.

### 지역 표본을 재사용하는 조건

전국 검사에서 쓰는 17개 카메라는 각 위치의 3×3 지형 타일을 읽는다. `pc:sync`는 전체 장소와 모델을 확인한 뒤, 표본마다 실제로 읽은 파일과 누락된 이웃 파일, 배치와 지형 결과를 대조한다. 모델의 원본과 배치 정보를 갱신해도 멀리 있는 표본을 매번 다시 만들 필요는 없다.

- 지역 건물의 모델 중심과 배치 제외 영역을 따로 확인한다. 두 위치가 주변 한 타일을 더한 범위 밖에 있고 배치 제외 영역이 단순한 원일 때만 먼 장소의 편집을 무시한다. 나무를 비울 원도 반경을 포함해 판정한다. 이동은 이전 위치와 새 위치의 표본 모두에 영향을 줄 수 있다.
- 서울의 기준점, 다각형 경계와 전역 설정은 모든 표본의 입력이다. 일부 자료만 기록됐거나 좌표 원점이 다르면 파일 전체를 대조한다. 변환기, 게임 로더, 입력 파일의 기록이나 결과가 달라지면 다시 계산한다.
- 이 범위는 오프라인 검사에만 쓰인다. 실시간 이동과 원본 기하 생성은 전체 자료를 읽는다. 다른 지역을 참조하는 새 계산을 추가하면 `region-reach.mjs`와 `tests/pc-reuse.mjs`도 검토한다. 전체 재계산은 팩을 준비한 뒤 `KOOP_REBUILD=1 node tools/pc/world/visits.mjs`로 실행한다.

### 소스에서 지역 간 이동 확인

평소의 원본 검사는 짧게 유지한다. 지역, 교통, 시간에 따라 나중에 열리는 장소를 바꾸면 다음 수동 검사도 실행한다.

* `npm run pc:source:check -- --profile ultra --trace --tour`는 임시 브라우저에서 경계 안내를 취소한 후 다시 열어 승인한다. 원래 지도의 평양역과 경기장, 함흥, 청진, 혜산, 백두산, 원산, 개성, 신의주 등을 거쳐 서울로 돌아온다. 원본의 위치와 PC의 타일 좌표, 지갑과 월별 명세, 인물과 착장을 비교한다. 경기장에서는 개장과 폐장을 시험한다.
* `--tour` 대신 `--atlas`를 쓰면 위 경로에 북부 지역 재질 모듈별 대표 장소를 더한다. 방문지는 원본 지도와 재질 선택기에서 매번 구한다. 새 파일과 삭제한 파일 모두 `pc:impact`로 확인한다. 새 지역 활동을 추가하면 장소와 동작별 검증도 넣는다.
* `shared`는 기본 시뮬레이션, `mini`는 원본 동작, `full`과 `ultra`는 근접 의상도 검사한다. 시험용 수신기는 동일한 세션에서 기본 프레임을 먼저 받고 추가 데이터를 요청한다. 단독 이동을 위한 순간이동 경로다. 에디터 실행, 실제 장거리 주행, 모든 건물 내부나 원격 저장 합치기는 별도로 검증한다.

### 시민과 차량

**Electron 설치판 1.4**도 `tools/pc/world/detail.mjs`, `mind-scene.mjs`, `street-memory.mjs`를 그대로 묶는다. 차량과 시민의 수, 길 찾기 예산은 웹과 같은 값을 쓴다. 웹에 별도 도시나 PC 전용 파일을 배포하지 않는다. 첫 로드 직후 생성된 차량도 같은 객체를 참조하게 한다.

- 시작 화면에서 게임의 `first-files.js`가 시민과 차량 파일을 받은 뒤, 여유 메모리가 있고 공용 작업 대기열이 비었을 때만 `ensureTraffic()`을 앞당긴다. 게임에서 같은 작업을 공유한다. 데이터 절약 모드나 숨겨진 창에서는 건너뛴다. 입력을 기다리게 하거나 별도의 길 찾기 그래프를 만들지 않는다.

- 운전자는 현재 차로와 원본이 결정한 회전 곡선만 따른다. 12 m 격자에 보행자의 예상 이동 범위를 넣고 같은 사람은 차마다 한 번만 검사한다. 실제 신호와 제동, 버스 정원과 출동은 원본이 결정한다. PC에서는 목표 속도를 낮출 수만 있다. 탑승, 수영, 다른 층, 순간 이동과 몸 전환은 보행 기록으로 잇지 않는다.
- 웹과 Electron에서 사람과 차가 선 바닥은 공용 `ChunkCollider`로 확인한다. 20 m 구역별로 도로 목록을 최대 512곳까지 재사용한다. 삼각형이 32개 이상인 구역을 다시 조회하면 가로와 세로 각 2.5 m 폭에 걸치는 삼각형을 먼저 추린다. 높이, 보도, 차선은 원래 순서대로 그때마다 판정한다. 도로 교체 시 이전 목록을 모두 비운다. 고가 경계와 버퍼 반환은 `node tests/road-grid-lists.mjs`로 확인한다.
- 시작 시 논리 CPU 4개, RAM 7.5 GiB 이상, 가용 RAM 1 GiB 초과가 기준이다. 예측은 기본 2초, CPU 8개와 RAM 24 GiB부터 3초, 16개와 48 GiB부터 4초다. 기준 아래에서는 추가 예측을 끈다. 녹화나 화질 설정으로 제동 기준을 바꾸지 않는다.
- `apps/desktop/street.js`는 전용 워커 하나에 한 번에 표본 한 개만 보낸다. 저부하 모드 4명, 평시 12명부터 시작해 여유가 지속될 때만 사양에 따라 32명, 72명까지 살핀다. 대화 상대와 사건 반응을 우선한다. 원본의 계획과 좌표, 이름, 지갑과 대화는 전달하지 않는다. 녹화와 긴 프레임이 겹쳐도 현재 거리의 파일 요청이 먼저다.
- `street-reacts.js`의 실제 반응만 쓴다. 직접 만난 사람에게 “무슨 일이 있었어요?”, “누가 신고했어요?”, “누가 도와줬어요?”, “누구 만났어요?”라고 묻는다. 다른 사람의 행동은 같은 사건, 같은 시점, 전방 120도, 6 m 이내, 높이 차 1.65 m 이하일 때만 남긴다. 공통 충돌 관리자가 있으면 두 사람 사이의 건물 윤곽도 검사한다. 한 표본당 최대 96회이며 예산이 바닥나면 다른 사람에 대한 추가 증언은 생략한다. 전화한 사람만 신고 의도를 말한다. 첫 15분은 바로 떠오르는 생각에 반영하고 두 시간 뒤에는 직접 물어도 이 기록에서 답하지 않는다. 모두 게임 시간이다.
- 한 사람의 최근 두 사건만 구분한다. “그때 뭐 하셨어요?”는 확인된 본인 행동, “그 전에는 무슨 일이 있었어요?”는 바로 전 사건을 묻는다. 신고와 도움은 해당 사건에만 연결한다. 같은 번호의 사건이 다시 보이면 기존 증언만 보완하며 최초 관찰 시각은 그대로 둔다.
- 저장 필드를 추가하지 않는다. 설치판 워커는 모델 없이 규칙만 사용한다. 원본의 약속, 관계, 보호 규칙과 서버의 생각이 우선한다. `node tests/desktop-street.mjs`와 `npm run test:pc-detail`로 몸 전환, 응답 지연, 회전과 진입을 재생한다.

**1.6 시민의 하루와 로컬 대화**

- 1.6.3에서 `sense`는 시작 시각을 확인한 경우에만 게임 시계로 남은 분을 구한다. 15분 이내라면 F8 네 번째 칸에 ‘남은 시간’을 제안할 수 있다. 주문, 사건, 동행, 직전 행동과 컨디션이 우선이다. 시작 시각과 남은 분은 모델에 보내지 않는다. 다음 일정에 관한 자유 답변을 돌려주기 전에 활동과 시작 시각을 다시 확인한다.
- 바로 묻기에 답하는 동안 설치 버튼은 자리를 유지한 채 비활성화한다. 답변이 끝나고 창 배치가 돌아왔을 때 마지막 줄까지 보여야 한다. `node tests/desktop-ai.mjs`와 `design-principle/desktop-residents.mjs`에서 한국어와 영어로 여러 질문을 연달아 확인한다.
- 함께 걷거나 서서 대화할 때 `conversations.mjs`에서 계산한 눈썹 높이를 얼굴 행과 별도로 읽는다. 고개가 다 돌지 않는 각도만 눈동자에 조금 남긴다. `uLife`와 `uMood2`의 원래 시선, 입 모양과 깜박임을 유지하고, 얼굴 행을 한 번 복사하면 값을 복원한다. 네이티브 전송 형식은 그대로 둔다.
- 1.6.2의 F8 바로 묻기는 설치판의 `pc.js`에서만 시작한다. 창을 갱신할 때는 관찰 중인 시민에게 알맞은 질문 종류와 일정 시각 유무만 고른다. 일과표, 사건 내용, 인물 ID를 창으로 보내지 않는다. 버튼을 누르면 `dialogue.js`에서 현재 몸과 대화 상대를 확인하고 거리와 같은 답변을 구한다. `directOnly`를 모델로 넘기지 않는다. 주인공, 상대, 동의 상태가 바뀌면 입력 중인 문장과 늦게 도착한 답을 버린다.
- Electron에서는 대화 상대의 키와 바닥 높이를 반영한 시선, 고개와 표정만 기존 자세에 더한다. 네이티브 손짓 표와 손에 든 물건은 기존 `gesture-cues.mjs`, `social-motion.mjs`에서 처리한다. 함께 걷기, 횡단, 물건을 건네는 중에 원래 동작이 유지되는지 확인한다. `node tests/desktop-street.mjs`, `npm run test:pc-detail`, `npm run test:pc-nearby`를 사용한다.

- 지금 같이 걷는 사람을 물으면 `detail.mjs`의 `company`로 대화 시점에만 확인한다. `npc-sim.js`가 만든 양방향 `_cp` 또는 `npc.js`의 `cmp` 연결과 실제 관계가 필요하다. 둘 다 같은 층의 2.6 m 안에 있어야 한다. 과거 만남이나 같은 길에 있다는 이유만으로 동행을 만들지 않는다.
- 같은 활동을 하는 가족, 직장 동료와 학교 친구가 함께 걸을 때 `npc-sim.js`에서 양쪽 일정과 원래 걸음 속도를 보존한다. 두 사람과 나란히 설 자리가 시야 밖이고 길이 비었을 때만 짝을 맺는다. 장보기 동선, 별도 길 안내와 식사, 승차, 돌봄은 그대로 둔다. `pace.js`에서 같은 길을 갈 때만 앞뒤 간격을 줄이고 횡단보도에서는 기다리지 않는다. 일정이 갈리거나 한쪽이 사라지면 동행을 풀고, 4 m 밖이나 다른 높이에서 5초가 지났을 때도 연결을 끊는다. 거리와 시간은 추정치다. `node tests/walking-partners.mjs`로 F8 답변과 동행 해제를 확인한다.
- 공용 거리의 우산, 컵, 장바구니, 유모차와 반려견은 `npc-places.js`에서 손잡이 위치를 먼저 구하고, `street.js`가 해당 프레임의 가까운 인물과 먼 인물을 그린 뒤에 빠진 것만 보충한다. 인물이 아직 보이지 않으면 소품도 숨긴다. `node tests/people-street.mjs`, `node tests/crowd-grip.mjs`, `node tests/parasol-heat.mjs`로 첫 자세, 거리 전환과 양산을 확인한다.
- 두세 명이 대화를 주고받을 때 Electron은 `conversations.mjs`로 기존 화자, 청자, 발언 시간을 읽는다. 문장 내용은 읽지 않는다. 머리와 목, 표정만 기존 관절 전송 전에 더한다. 손 동작과 입은 게임에 맡긴다. 네이티브 변환용 손 동작 표는 `gesture-cues.mjs`에 둔다. 거리 디테일이 꺼지거나 인물이 바뀌면 동작을 이어받지 않는다.
- “다음 일정은 몇 시예요?”에는 오늘 일과표의 두 구간이 맞닿을 때만 시작 시각을 분 단위로 표시한다. 15분 뒤의 활동을 관찰한 것만으로 시작 시간을 정하지 않는다. 시각은 정해진 답변을 만드는 데만 쓰고 모델에 보내지 않는다.
- x64에서 1.7B는 `--no-repack`으로 시작해 가중치 복사와 첫 대화의 준비 시간을 줄인다. 4B는 엔진을 시작할 때 남은 시스템 메모리가 8 GiB 미만이면 같은 방식을 쓴다. 그 이상에서는 연속 대화가 빠른 엔진 기본값을 쓴다. ARM은 엔진 기본값을 유지한다. 대화 도중에는 설정을 바꾸지 않는다. 같은 질문과 답변 길이로 첫 답변, 후속 답변, 엔진 최대 메모리를 나눠 측정한다.
- 길에서 “지금 뭐 하세요?”, “방금 뭐 하고 계셨어요?”, “다음 일정은 뭐예요?”, “오늘 컨디션 어때요?”라고 물어본다. 일반 대화에는 모델 설치가 필요 없다. 약속, 주문, 보호 규칙이 먼저다. 아는 내용이 없으면 기존 대화가 이어진다.
- `sense`는 게임의 시계, `planAt`, `sleepPeriod`, `dailyNeeds`와 실제 동작을 읽는다. 주변 시민은 다음 90분 안에 시작하는 활동까지만 본다. 대화 상대는 오늘 바로 이어지는 다음 활동이 더 늦게 시작해도 답한다. 활동, 장소, 구분이 모두 같은 연속 구간만 하나로 보고 시간표의 빈칸과 자정을 건너뛰지 않는다. 출퇴근과 등교는 실제 다음 행의 목적에 따른다. 식사하러 가는 길, 가게 앞 정지, 간식을 먹는 동작을 따로 구분한다. 본 적 없는 식사, 결제, 새벽의 다음 날 일과를 만들지 않는다.
- 직전 행동은 연속으로 관찰한 사람마다 하나만, 게임 시간 한 시간 미만 보관한다. 주변 사람의 욕구 단서는 같은 일과와 같은 게임 분 안에서 재사용한다. 대화 상대는 매번 새로 읽는다. 일과표와 주소는 게임 안에 남는다.
- F8은 같은 `residentReply`로 사실 질문을 먼저 처리한다. 자유 대화에는 설치 파일의 `buildCitizenPrompt`와 확인된 문장, 해당 대화의 최근 두 차례만 쓴다. 모델은 창에서 질문을 보낼 때만 실행한다. 시민, 몸, 문서, 모델이 바뀌면 대화 이력을 비운다. `node tests/desktop-ai.mjs`와 `npm run test:pc-minds`로 확인한다.
- “취미가 뭐예요?” 다음에 “어떤 점이 좋아요?”를 묻는다. 취미, 현재 활동, 다음 계획, 컨디션에 대한 앞선 답변이 지금도 확인될 때만 바로 다음 자유 대화 한 번에 그 문답을 붙인다. 배식이나 주제가 바뀌면 지운다. 답변을 확인한 뒤에는 새 프레임을 기다리지 않고 입력을 열되 취소되면 먼저 상대를 다시 확인한다.
- 1.6.4에서 취미의 매력과 그때의 기분을 이어 물으면 각각 직전 문답 한 쌍을 쓴다. 이때 식사, 근무, 사건과 약속은 모델에 넣지 않는다. 취미 선택은 원본 카드에 맡기고 PC의 `impressions`에는 확인된 종류별 감상만 양쪽 언어로 적는다. 두 번째 답에는 거리 동작에 쓰는 성향을 짧은 말로 반영한다. 원래 수치는 보내지 않는다.
- 1.6.5의 F8에서 “같이 걸으니까 어때요?”에 답할 때는 먼저 두 사람이 동행 중인지 확인한다. `company`가 확인한 두 사람을 게임 안에서만 약한 참조로 비교한다. 신원과 관계, 앞선 대화는 모델에 보내지 않는다. 피로, 허기, 대화나 휴식 욕구를 먼저 보고 날씨와 성향을 차례로 참고해 짧은 감상을 고른다. 로컬 모델에는 이 감상만 바꿔 말하도록 보낸다. 답에서 단서가 사라지거나 질문을 되풀이하면 원래 문장을 쓴다. 추론이 끝나면 동행, 같은 층과 거리, 감상의 근거를 다시 확인한다. 감상을 다음 질문이나 게임 기록에 넣지 않는다. 한국어 취미 후속 질문 두 가지에는 나이와 지역을 생략한다. `node tests/desktop-ai.mjs`에서 질문 중 동행 교체와 날씨 변화, 한국어와 영어 답변을 확인한다.
- 1.6.6의 현재 바람은 공용 `dailyNeeds`가 계산한 한 가지 상태를 쓴다. 대화 내용, 위치, 시간표, 신원을 빼고 짧게 표현한 뒤 응답 시점에 다시 확인한다. 이 답으로 예약, 결제, 신고, 일정 변경을 일으키지 않는다. 활성 목격자끼리의 `talk`도 공용 `conversations.mjs`에서 읽는다. 같은 사건에서 서로를 가리키고 가까운 같은 층에 있을 때만 고개와 표정을 더한다. 말풍선만으로 신고자를 정하면 안 된다.
- 1.6.8에서 일정을 이어 물으면 `lookingAhead`가 현재 욕구와 일치하는 다음 활동 한 가지로 짧은 감정을 정한다. 일정표, 수치, 사용자 입력과 이전 대화는 추론에 보내지 않는다. 답하기 전에 시민, 시작 시각, 일과와 욕구를 다시 읽는다. 현장 목격을 우선한다. 시각과 남은 시간은 계속 게임이 계산한다.
- 1.6.9에서는 대화 상대의 연속된 같은 활동과 목적지, 표시가 자정까지 이어지면 오늘 일정이 끝났다고 답할 수 있다. 중간에 빈 시간이나 변경이 있으면 합치지 않는다. F8에서 바람이나 기대에 관해 대답하면 그때의 욕구, 다음 활동과 시작 시각을 해당 대화에만 붙인다. 짧게 이유나 시각을 다시 물으면 모델을 부르지 않고 지금도 같은 이유인지, 같은 일정인지 따로 확인한다. 귀가 시각을 휴식 시각으로 말하지 않는다.
- 설치판에서 Full 이상이고 여유가 있을 때 가까운 길거리 대화의 입과 눈썹에 `scenes.speechAge`를 쓴다. 말풍선을 숨겨도 같은 대사 순서를 따른다. 기존 표정, 손짓, 직접 대화와 구조가 우선이다. 얼굴을 그리는 기존 행만 갱신한 뒤 원상 복구한다. 웹과 설치판에서 먼 나무가 수종별로 24,576그루를 넘으면 행렬 저장 공간을 4,096그루씩 늘린다. 한꺼번에 교체하는 숲은 퇴장한 나무를 복사하지 않는다.
- `npc/pace.js`의 `_rush`, 현재 일정 구간과 실제 달리기가 일치해야 서두르는 동작으로 본다. PC 상세 표현은 고개와 표정만 잠깐 바꾼다. 길 찾기나 보행 속도는 바꾸지 않는다. 정지, 횡단, 동행, 운동과 비상 행동을 검사한다.
- F8에서 묻는 순간 목격한 일이 관찰 기록보다 앞설 수 있다. `sense`의 현장 번호와 마지막 관찰 번호는 게임 안에서만 비교한다. 같은 사건일 때만 앞서 확인한 도움이나 신고를 유지하고, 다음 사건에서는 이전 답을 “그 전” 질문으로만 돌린다. 신고한 기관은 현장에서 이 시민을 신고자로 지정한 기록이 있어야 답한다. `tests/desktop-ai.mjs`가 같은 종류의 사고 두 건을 연달아 확인한다.
- 연속 관찰에는 `public/npc/daily-life.js`의 `createNeedsReader()`를 한 번 생성해 쓴다. 세 번째 인수에는 관찰용 복사본을 만든 경우에도 원래 시민 객체를 넘긴다. 마지막 15분 구간에 들어가기 직전까지 계산한 값만 약한 참조로 보관한다. 매번 정확한 시각까지 마저 계산하고 지금의 관계와 만남을 반영한다. 일정 변경, 자정과 되감기는 `tests/npc-daily-life.mjs`처럼 단건 계산과 대조한다. 구형 팩도 `dailyNeeds`를 계속 쓸 수 있다.
- 눈과 물의 자국은 `apps/desktop/footsteps.js`에서 플레이어와 시민의 원래 발 접점을 쓴다. `scripts/people/shoes.py`와 공용 의상의 신발 이름에 맞춰 밑창 네 모양을 추정한다. 기존 인스턴스에 눌린 모양을 남기며, 인물이 옷을 갈아입어도 이전 자국은 그대로다. 카메라 6 m 안에서 중간과 상위 단계는 프레임당 각각 한 번과 두 번 새로 디딘 발 주변의 높이 네 곳을 읽는다. 턱처럼 앞뒤와 좌우의 중앙 높이가 맞지 않으면 자국을 건너뛴다. 낮은 단계와 먼 사람, 이전 지면을 제공하는 팩에서는 발이 기억한 경사를 쓴다. `node tests/desktop-street.mjs`로 확인한다.
- 한 질문에 추론은 한 번이다. 한국어의 반복된 질문과 단순 감정의 과거형 어미만 다듬는다. 같은 문장을 되풀이하거나 답을 쓰기 어려우면 미리 쓴 감상을 사용한다. 답변 도중 취미가 바뀌면 폐기한다. 이 문구를 관찰 기록, 행동이나 저장 파일에 쓰지 않는다.
- F8에서 “저 기억하세요?”, “우리 친구예요?”, “인사 약속 기억나요?”, “같이 식사한 적 있어요?”를 확인한다. 현재 몸의 `social.journal`, `friendIds`, `promiseState`, `sharedOrder`를 읽는다. 같은 세계에서 다른 자리에 앉은 친구와 실제로 받은 주문만 회상한다. 약속을 바꾸거나 관계 점수를 올리지 않는다. 명단, 약속 장소, 주문 내용은 게임에 남긴다. 관찰 중 몸이나 기록이 바뀌면 이전 작업의 답도 버린다.

**1.5 교통사고와 출동**

- 충돌은 원래의 `street-events.js`, 신고자는 `life/callers.js`, 통화 완료는 `life/witness.js`에서 읽는다. `traffic-ext/road-patrol.js`는 실제 신고자가 있는 112 통화나 교통 부상자의 기존 119 통화를 한 번만 받아 `incidents.js`의 순찰차와 경찰관을 쓴다. 신고자가 없는 119 구조, 화재, 견인과 뺑소니는 각각 원래 담당에 맡긴다. 환자와 이송의 주인은 계속 `ambulance.js`다.
- 도착 전에 차가 사라지거나 경로가 막히면 같은 신고에서 5초 뒤 다시 배차한다. 최초 요청을 포함해 네 번까지 시도한다. 첫 배차부터 도착까지 게임 내 경과 시간 150초를 공유한다. 현장 이탈, 인계, 하차 뒤에는 다시 보내지 않는다. `regional-crowd.js`는 쓰러졌거나 일어나는 중인 시민을 승객으로 뽑지 않는다. 승차 중 쓰러지면 승객 역할만 해제하고 해당 위치에서 구조를 기다린다. `traffic-ext/ahead.js`는 출동 중인 차량과 복귀 중인 차량을 카메라 거리만으로 재배치하지 않는다. 출동 종료와 교통의 외곽 한계는 원래 규칙을 따른다.
- 보행자가 사고를 보거나 신고할 때 다리 위아래를 구분한다. 교통사고와 쓰러진 사람은 높이 차가 2.5m 미만인 시민부터 골라 가까운 여덟 명의 시야를 확인한다. 이는 도로 높이로 구분하는 추정치여서 급경사에서도 후보가 줄 수 있다. `node tests/witness.mjs`와 `node tests/ambient-events.mjs`에서 다른 층의 목격자와 먼 보행자를 확인한다.
- 게임에 이미 `dispatch.roadside`가 있으면 설치판은 관찰만 한다. 이전 게임 팩에서는 첫 사고 때 같은 소스를 기존 출동 관리자에 연결한다. 신고나 환자, 차량, 관할 지구대 목록을 복제하지 않는다. 중복 신고와 도로의 높이 차를 확인하고 동시에 두 순찰조까지만 추가로 배정한다. 신고자가 안전한 곳에 남아 있고 배정된 순찰차가 같은 높이의 도로에서 45m 안으로 오면 대기 시간을 한 번만 늘린다. 새로운 위험이나 대화, 횡단이 우선한다. 실제 도착한 경찰관이 `tow-kit.js`의 고깔을 놓고 회수한다. 현장을 벗어나거나 게임을 닫으면 임시 인물과 장비를 정리한다.
- `__game.traffic.dispatch.roadside.sites`에서 진행 중인 현장을 본다. 같은 사건에 반응한 시민이 시야 안에서 정차를 확인한 때만 PC의 짧은 기억에 남긴다. `apps/desktop/scene-lights.js`는 차량 메시의 등 위치와 점멸 신호, 날씨를 읽는다. F8의 거리 확장이 활성화된 WebGL에서 최대 네 대를 한 번에 그린다. 고깔은 해당 순찰차의 전용 재질만 조절하고 효과를 끌 때 원래 색을 복원한다. 추가 그림자는 만들지 않는다. 부하, 녹화와 동작 줄이기에 따라 꺼지며 `__game.desktopView.emergency`에 현재 차량 수와 등 수가 보인다.
- `public/app-ext/street-draw.js`는 WebGL에서 화면에 함께 들어온 도로 안내판, 옥상 광고, 정류장, 건물 글자를 같은 재질끼리 한 번에 그린다. 순찰차 두 대의 고깔도 각 차의 색과 움직임을 보존해 합친다. 그릴 때만 버퍼를 바꿔 쓰고 원본 메시와 이름을 복원한다. 재질, 가시성, 좌표계나 크기가 맞지 않거나 WebGPU로 그릴 때는 기존 메시를 쓴다. `node tests/street-draw.mjs`와 `npm run test:pc-stops -- --sanitize --art --visit`로 글자와 고깔, 재방문을 확인한다.
- 폭행으로 쓰러진 사람은 원인을 적지 않은 경우에도 같은 높이에서 발생한 `fist-fight` 기록으로 구분한다. 폭행 신고는 기존 담당에게 맡기고 별도로 발생한 충돌과 119 처리는 유지한다. 구급대가 새 환자를 맡거나 도착, 처치, 들것 이동에 들어가면 순찰조의 작업 시간 제한을 다시 센다. 같은 단계의 재시도는 시간을 늘리지 않는다.
- 이름 없는 보행자는 `ambient-callers.js`에서 같은 사람과 같은 신고임이 확인되고 혼자 보도에 멈춰 있는 어른만 기다린다. 통화를 마친 상태에서만 휴대폰을 내리고 경찰을 바라본다. 자리를 다른 사람이 쓰거나 넘어지면 대답하지 않는다. 이 기능이 없는 예전 게임 파일에서는 원래대로 통화 후 떠난다. 고깔을 놓기 직전에도 차와 벽을 다시 확인한다. 안전하게 닿는 자리가 없으면 억지로 놓지 않는다.
- 경찰이 먼저 도착하면 구급차는 길가로 붙을 때 뒷문 뒤 약 3.5m를 비울 수 있는 자리를 우선한다. 구급차가 먼저 오면 순찰차와 고깔은 같은 높이의 뒷문 작업 공간을 피한다. 간격은 들것과 대원을 위한 추정치다. 실제로 들것을 꺼낼지는 뒷문을 연 구급대가 다시 판단한다. 자리가 끝내 나지 않으면 원래 현장 처치 절차를 따른다. 이전 게임 팩의 구급차는 해당 버전의 주차 방식을 유지한다.
- 보행로를 다시 불러오거나 시민의 일과가 바뀌어도 260m 안에서 치료 중인 시민은 기존 자리를 우선 사용한다. 구급대가 맡은 인물과 들것의 연결을 유지하고, 집이나 일터에 들어가는 동작은 미룬다. 이송한 시민은 구급차 문을 닫을 때 목적지가 정해져 있으면 그 응급실의 `dispatch.rescue.er.ward`에 등록한다. 시민의 병원 도착까지는 이 절차로 단순화했다. `node tests/npc-seoul-crossing.mjs --weather`로 명단 갱신과 도로 재로딩을, `node tests/road-patrol.mjs`로 두 환자가 한 번씩 이송 순서대로 등록되는지 확인한다.
- PC 경광등의 LED 배열과 반사 강도는 시각적인 추정이다. 카메라에서 소자가 한 픽셀보다 작아지기 전에 부드러운 띠로 합친다. 고깔의 흰 띠는 기존 메시의 위치와 법선을 읽어 비춘다. 고깔이 넘어지거나 빛이 바뀔 때만 색 버퍼를 갱신하고 효과를 끄면 원래 색을 복원한다. 고깔이나 그림자용 메시를 더 만들지 않는다.
- `node tests/road-patrol.mjs`로 신고 교대, 보행자 교체, 다리 위아래, 가로막힌 고깔 위치와 두 차례의 장거리 이송까지 확인한다. `node tests/emergency-kerb.mjs`로 뒷문이 막힌 두 자리와 한 자리를 비교한다. 골목 진입 때에는 보행자와 맞은편 차, 굽거나 좁아지는 길도 검사한다. `node tests/desktop-response.mjs`로 이전 게임 팩, 목격자 시야, 차량과 그래픽 자원 해제를 확인한다.

`shared`는 기준 실행이다. `mini`, `full`, `ultra`는 시민 활동 한도, 일반 차량 수, 길 찾기 시간과 예측 거리를 단계별로 늘린다. 한도는 실제 인원과 다르다. 길과 일과가 허용해야 사람이 나타난다. 결과에 영향을 주는 변경을 검증할 때는 기본값과 확대된 표본을 구분해 기록한다. 버스와 긴급 차량, 배송 같은 서비스 공급량은 그대로다. 고속 이동이나 복층 도로에서 보행자의 좌표가 갑자기 달라지면 이전 속도를 버린다.

언리얼용 `mind-channel.mjs`는 대화 상대와 목격자부터, 나머지는 가까운 순서로 12명, 32명, 72명까지 표본에 담는다. 기존 `research/seoulsim/society`의 기억, 중요도, 성찰, 요약과 추론 대기열을 별도 스레드에서 실행한다. 여유가 없으면 다음 표본을 기다린다. 게임 틱은 답을 기다리지 않는다. 지나가는 길, 일과, 실제 만남과 날씨가 관찰 대상이다. 개인 대화, 계정, 좌표와 지갑은 모델 입력에서 제외한다. 조종 중인 몸도 관찰 대상에서 뺀다.

가까운 시민은 웹의 `planAt`, `storyRole`, `sleepPeriod`, `dailyNeeds`에서 현재 상태를 읽는다. 집에서 자는 사람은 건너뛴다. 같은 날 15분 뒤에 일정이 바뀌면 먼저 그 변화를 보고, 그렇지 않으면 가장 부족한 욕구가 0.32 미만일 때만 짧은 생각을 남긴다. 대기와 최근 만남이 우선한다. 작업 스레드는 일정표와 신상 정보 대신 정해진 신호만 받는다. 얼굴을 지원하는 모델은 최대 3.6초 동안 시선과 자세, 입가가 조금 움직인다. 인사와 대화, 강한 표정은 유지한다. 이 표현은 시뮬레이션과 저장에 쓰지 않는다.

- 기존 시민 상황판이 결과를 읽는다. 직접 만난 시민에게 “무슨 생각 해요?”라고 물으면 보호 규칙과 기존 약속, 인사와 이야기 응답을 우선 적용한 뒤 관찰한 상황을 쓸 수 있다. 전화, 초대, 거래와 중요한 결정은 기존 규칙을 따른다.
- 기본은 로컬 규칙이다. 직접 실행한 로컬 모델이 있다면 `--model MODEL_NAME`을 명시한다. 이 경우에만 `http://127.0.0.1:8000/v1/chat/completions`로 익명화한 짧은 모형 상황을 보낸다. 리다이렉트를 따르지 않는다. 연결 실패나 응답 형식 오류는 규칙으로 대체한다. 외부 서비스 설정이나 토큰은 필요 없다.
- 기억 표본은 이 세션에서만 유지한다. 장기적인 게임 관계와 약속은 기존 저장을 사용한다. PC에서 늘린 시민과 교통량은 시각과 주변 반응에 차이를 만든다. 같은 시드만으로 모든 프레임이 일치한다고 가정하지 않는다.

### 인물과 고해상도 모델

PC에도 시민은 한 종류다. 플레이어, 가까운 시민, 거리의 군중과 스케이트장 사람은 모두 웹의 실사풍 인물(`public/people`)에서 변환한다. 저장된 옷장은 `lookFrom`이 읽고, 상세 레이어는 얼굴 폭, 눈, 코, 입, 메이크업 등 32개 값을 같은 얼굴 특징에 더한다(`portrait.mjs`의 `applySculpt`). 한 단계의 크기는 눈으로 맞춘 추정값이다. 웹의 14개 외형 항목과 32개 세부 값은 범위와 단위가 다르다. 기본 코디를 변경할 때 PC의 세부 값을 웹 기본값으로 역산해 덮어쓰지 않는다. 만들 수 없는 옷이 있으면 같은 사람이 저장된 옷, 그다음 기본 옷을 입는다.

- `pc:appearance`는 각 저장 칸에서 현재 조종하는 사람의 얼굴 값만 읽고 쓴다. 인물 교체, 외부 변경, 미래 형식이 감지되면 쓰기 전에 멈춘다. 다른 인물의 값은 유지한다. 설정 파일은 얼굴 값만 담는다. 닉네임, 외형 원본, 게임 저장은 넣지 않는다.
- `pc:fit`은 같은 원본에서 GLB를 내보낸다. `--look`은 코디 번호다. 게임 중 `KWO1`은 몸의 자세와 머리 부착물을 나눠 보낸다. 머리 형상을 48회 반복 전송하지 않는다.
- `npm run test:pc-expression`은 미리보기와 게임의 정점과 표면 법선이 일치하는지, 32개 조절값이 저마다 얼굴을 바꾸는지 확인한다. 에디터에서의 조명과 재질은 별도로 확인한다.
- `pc:fit -- --animate`는 시선, 눈꺼풀, 볼, 입과 눈썹이 움직이는 GLB를 내보낸다. `KWE1`은 같은 변형의 변화량을 추가로 전달한다. 과거의 얼굴 파일은 명시된 조절값만 읽고 새 조절값은 중립을 유지한다.
- 선택 파일 `Palette.kwp`가 함께 간다. `KWP1`은 같은 옷의 정점 순서대로 sRGB 세 채널과 재질 번호를 한 번 보낸다. 피부, 입술, 눈, 물기, 머리카락, 눈썹, 금속과 옷감을 구분한다. 기본 자세에 고정한 미세 무늬는 멀어지면 사라진다. 저장 파일과 프레임마다 보내는 항목은 늘지 않는다.
- 파일 누락, 세션 또는 코디 세대 불일치, 한 삼각형에 섞인 재질 번호, 구형 재질이면 원래 `KWO1` 색을 사용한다. `npm run test:pc-outfit -- --all --sanitize`로 옷장과 잘못된 파일을 검사한다. 실제 기기에서는 편집기 재빌드와 베이크 후 표정, 옷의 움직임, 먼 거리에서의 깜박임을 확인한다.
- `KWF4`는 카메라, 물체와 인물, 조명, 코디 세대와 걸음 진행도를 담는다. `KWI2`는 입력이고 `KWR1`은 지형과 실내 형상이다. 이 파일들은 개발용 임시 데이터다. 잘못된 크기, 범위와 세션을 거부한다. 출시 빌드에서 개발용 연결을 열지 않는다.

### 화면 확장을 추가할 때

`test:pc-closure`는 양쪽 시선과 눈 크기, 각도를 바꾸고 5개 시점에서 변형된 눈꺼풀과 안구의 앞뒤를 0.25 mm 간격으로 비교한다. 감는 동안 보이는 면적이 줄고 완전히 감으면 가려지는지 확인한다. 실제 엔진에서 그림자와 반사도 확인한다.

1. 먼저 웹에서 쓰는 입력과 판정 함수를 찾는다. 같은 JS를 가져오고, 재질이나 관절에 필요한 최소한의 값만 로컬 링크에 보낸다. 그래픽 변환 실패는 저장, 결제와 근무 시각을 바꾸지 않는다.
   - 웹과 Electron은 가까운 타일의 도로 색인과 건물 충돌 범위를 `public/lib/tile-ready.js`에서 함께 만든다. `roadCells`가 `null`이면 타일 밖을 따로 조회할 곳이 없어 계산을 마친 상태다. 필드가 빠진 타일만 같은 함수를 여러 프레임에 걸쳐 실행한다. 타일을 교체할 때는 기존 판정을 새 타일이 완성될 때까지 유지한다. 변경 후 `node tests/flight-streaming.mjs`와 `node tests/han-bank-clearance.mjs`로 작업 스레드와 화면에서 계산한 값, 한강변의 위아래 차로를 확인한다.
2. 구형 연결로 먼저 시작한다. 현재 세션의 `KXA1` 응답이 명시한 기능만 `KXL1`에 붙인다. 첫 항목은 항상 원본 `KWF4`다. 모르는 블록은 건너뛰고 길이가 잘못되거나 중복된 블록은 거절한다. 추가 정보가 없으면 원래 프레임만 보낸다. 웹 배포와 계정 저장에는 이 파일이 없다.
3. 시민은 원래 9종 모델의 관절과 자세를 사용한다. `GAI1`은 발의 진행도와 자세 전환만 추가한다. 가까운 인원은 `r.KOOP.CrowdRigCount`로 조절한다. 전용 모델이 있으면 우선하며 관절 자료가 손상됐더라도 창 조명과 기본 자세는 유지한다.
   - `public/npc/npc-geo.js`가 원본 모델에 붙이는 눈과 입, 안경, 마스크를 PC에서도 생성한다. `Faces.kgf`는 세션마다 한 번 만들고 `FAC1`은 같은 순서의 `GAI1`에 자세, 표정, 시선과 의상 색만 붙인다. 실제 거주자의 이름과 저장 ID는 넣지 않는다. 세션이나 순서가 다르면 적용하지 않는다. 호환되지 않는 모델은 기존 보행을 유지한다.
   - `test:pc-faces`는 군중의 얼굴 표, 안경과 마스크, 잘못된 파일을 C++ 판독기로 검사한다. 이 검사는 언리얼 실행 성능을 보장하지 않는다.
   - 근접 모델은 `full` 1명, `ultra` 3명이 기본이다. 원본 시민의 외모와 실제 계절 소품을 옷장에 전달하고 한 번에 한 명만 조립한다. 주인공이 바뀌거나 옷을 갈아입으면 그 작업을 우선한다. 웹, `shared`, `mini`, 구형 클라이언트는 이 작업을 하지 않는다.
   - `NAR1`은 `GAI1`과 `FAC1`을 수신할 수 있는 클라이언트가 추가로 요청할 때만 보낸다. 시민 이름과 계정은 전송하지 않는다. 임시 인물 번호와 배열 위치, 슬롯, 옷 세대를 모두 점검하고 읽기가 끝날 때까지 기존 보행자를 표시한다. 앉기와 손에 든 소품 등 지원하지 않는 조합은 기존 모델로 남겨 둔다. 이동, 옷 변경, 준비 중 지역 전환은 `npm run test:pc-nearby -- --game --sanitize`로 검사한다.
   - PC의 `full`과 `ultra`에서는 게임이 정한 대화 상대와 발언 순서, 동행과 거리 장면에 맞춰 시선과 몸짓을 더한다. 세 번째 사람이 말을 보태면 두 사람이 그쪽을 바라본다. 걸어가는 동행은 손짓이 작고, 한 손에 가방을 든 사람은 빈손으로 인사한다. 하이파이브는 두 사람의 방향과 거리가 맞을 때만 손을 맞춘다. 차량 회피와 원래 자세가 우선한다. 눈썹과 입의 박자는 추정치다. 대사와 음성은 읽지 않고 행동과 저장 상태도 바꾸지 않는다.
   - 거리에서 길을 가리키거나 고개를 숙일 때도 마지막으로 말을 시작한 사람이 입을 움직인다. 듣는 사람은 잠시 뒤에 반응한다. 말풍선을 숨긴 기본 설정에서도 대화 시각만 따라가며 말풍선 글과 표시 시간은 건드리지 않는다. 입 모양은 게임 속 발화 시각에 맞춘 추정치다.
   - `GST1`은 `GAI1`, `FAC1`과 새 기능을 요청한 로컬 클라이언트에만 보낸다. 보행 중 실외에서 `full`은 12 m 안의 6명, `ultra`는 24 m 안의 12명까지 처리한다. 표정만 24바이트, 팔 포함 216바이트, 근접 모델의 손가락까지 포함하면 1인당 최대 1320바이트다. `Motion.kgm`은 군중 얼굴의 일곱 가지 변형을 담고 `Hands.kwh`는 해당 옷 세대의 팔, 손과 얼굴에 필요한 자료만 더한다. 선택 자료가 없으면 기본 자세와 표정을 유지한다. 브라우저 배포판에는 포함하지 않는다.
   - 시장에서 상인과 손님이 말을 주고받는다. 빈손인 상인은 가끔 두 손을 쓰고 손님은 설명을 듣다가 턱을 짚는다. 점심 모임에서는 발언자 쪽으로 시선을 옮기고, 공원과 예배 뒤 모임에서는 작은 손짓을 쓴다. 하교할 때는 아이가 마중 나온 사람을 향해 한 번 손을 흔들기도 한다. 자리를 비우거나 다른 일에 끼어든 사람의 차례는 건너뛴다. 같은 자리에 있는 사람과 발언 순서는 게임에서 받아 쓰며 별도로 대사를 만들거나 거래를 처리하지 않는다.
   - 대화할 때 두 사람의 키와 발밑 높이로 시선을 맞춘다. 다른 사람이 말을 시작하면 고개가 서서히 따라간다. 손을 흔들다 하이파이브를 할 때에는 같은 보폭에서 두 자세를 구해 어깨부터 손끝까지 보간한다.
   - 친구를 만난 두 사람이 서로 양손을 내밀면 두 쌍의 손바닥을 맞추고 함께 살짝 들어 올렸다가 놓는다. 손이 비어 있지 않거나 상대가 멀어지면 무리하게 팔을 뻗지 않는다. 길을 묻는 사람은 대답하는 사람이 가리키는 쪽으로 잠깐 고개를 돌린다. 배웅할 때에는 먼저 떠나는 사람이 걷기 시작해도 서로를 보며 손을 흔들 수 있다.
   - 포옹할 공간이 있으면 한 걸음 다가갔다가 마주 본 채 뒷걸음으로 물러난다. 길이 막히면 고개 숙여 인사한다. PC에서는 키에 따라 서로 팔을 감는 높이를 달리하고 고개를 살짝 돌린다. 두 기기 모두 거리 장면에서 목적지까지 걷는 시간과 도착한 뒤 동작에 쓰는 시간을 따로 센다.
   - 보호자와 아이 또는 일행이 손을 잡고 걸을 때, 게임이 정한 두 사람의 손을 같은 지점으로 모은다. 대화 중에는 바깥 손이 비어 있을 때만 그 손으로 말에 맞춰 몸짓한다. 한 명이 근접 범위를 벗어나거나 방향이 너무 벌어지면 함께 손을 놓는다.
   - 가게 앞에서 아이가 손을 놓고 진열창을 가리키면 보호자가 그쪽을 본다. 보호자가 손짓해 부르면 아이가 잠시 돌아본다. 아이가 창에 손을 댈 때는 원래 동작의 목표 지점을 쓴다.
   - 떨어진 휴대폰을 돌려줄 때 가방이나 지팡이를 든 손은 그대로 둔다. 각자 빈손으로 하나의 휴대폰을 주고받는다. 한 사람이라도 두 손이 모두 차 있으면 전달 동작을 생략한다.
   - 식사 후 헤어지는 세 사람은 말하는 동료를 따라 시선을 옮기고 먼저 떠난 동료에게 한 번 더 인사한다. 동료를 부축할 때는 안쪽 팔로 등을 받친다. 길이 좁아지거나 방향이 달라지면 손을 놓는다. 근접 모델은 옷을 맞출 때 보행과 대기 자세마다 등 양쪽의 옷 표면을 추정한다. 이 값은 옷 한 벌당 256바이트이며 로컬에서만 사용한다. 겉옷 소매 밖으로 셔츠가 나오면 안쪽에 맞춘다.
   - 길 찾기, 통화, 셀카와 사진 부탁 장면에서 원본 휴대폰을 손에 맞춘다. 두 사람이 마주 보고 팔이 닿으면 한 기기를 빌려주고 돌려받는다. 촬영자는 빈손으로 엄지를 들고, 두 친구는 촬영 뒤 화면을 내려다본다. 떨어뜨린 휴대폰을 주인에게 돌려줄 때도 두 손의 위치를 맞춘다. 원본 소품에는 실제 사진이나 메시지가 없다.
   - `Handset.khp`는 세션마다 한 번 준비하는 34,696바이트짜리 모형이다. 이 모형과 몸짓을 모두 지원하는 로컬 클라이언트에만 기기가 보이는 동안 `GST2`를 보낸다. 기기 하나당 위치와 회전에 28바이트, 근접 모델까지 있으면 56바이트가 추가된다. 기기와 전신 동작이 없을 때는 `GST1`을 그대로 쓴다. `test:pc-detail`로 장면 순서를, `test:pc-nearby`로 양손과 기기의 거리, 잘못된 데이터 거부, 구버전 호환을 검사한다.
   - `StanceData`를 요청한 PC에서는 목례와 깊은 인사, 무릎에 손을 얹고 쉬기, 떨어진 휴대폰 줍기에만 `GST3`을 쓴다. 몸통과 다리 12관절에 288바이트가 추가된다. 근접 모델은 발가락을 포함한 14관절과 머리 기준 좌표에 384바이트가 더 든다. 휴대폰은 원래 위치에 놓여 있다가 손이 닿은 뒤에만 따라 올라온다.
   - 사건을 목격한 사람은 통화 중인 사람과 다른 층에 있는 사람을 건너뛰고, 반 미터 이상 떨어진 가까운 상대와 대화한다. PC의 `full`과 `ultra`에서는 말하는 차례에 맞춰 입과 빈손을 움직인다. 상대는 고개를 끄덕이고, 시야 안에 있는 현장을 잠깐 살핀 뒤 다시 상대를 본다. 통화나 구조가 시작되면 대화 동작을 멈춘다. 대사와 사건 정보는 전송하지 않는다.
   - PC에서는 행인이 걸음을 멈추지 않고 전단지를 받거나, 손을 저어 사양하거나, 고개를 젓는다. 받는 시늉을 할 때는 전단지 쪽 손이 비어 있으면 종이 끝에 손을 뻗었다가 거둔다. 높이 차가 큰 계단에서나 전단지가 어깨 뒤로 지나가면 팔을 내린다. 종이는 나눠 주는 사람의 손에 남으며 가방에 새 물건을 만들지 않는다. 지각한 시민은 뛰기 전에 손목을 내려다본다. `FlyerData`가 있으면 게임의 전단지 원본을 `Flyer.khp`에서 세션마다 한 번 읽는다(39,256바이트). 종이가 보이는 프레임에만 `GST4`를 보낸다. 동작 플래그 9는 휴대폰과 같은 28 또는 56바이트 위치와 회전 정보를 쓰며 모형은 다르다. 다른 행인은 같은 프레임에서 휴대폰과 전신 자세를 계속 쓸 수 있다.
   - 근접 의상은 한 번 입을 때 `KWH2`에 필요한 관절 가중치를 정점마다 한 번씩 담는다. 평소에는 팔에 연결된 정점만 갱신한다. `KWH1` 의상은 기존 팔 동작을 유지하며, 전신 동작을 표시할 수 없을 때는 같은 시민의 기본 모델로 이어 간다.
   - 옷을 준비할 때 양손과 허리 사이의 여유를 체형과 옷 너비로 추정한다. 바지와 짧은 상의가 교차하면 허리만 안으로 넣고, 손목에는 소매로 가린 원래 표면 일부를 남긴다. 근접 모델의 `Neck.knk`에는 머리뼈의 영향을 받는 몸 쪽 정점 번호와 가중치를 옷마다 한 번 저장한다. 고개를 돌리고 끄덕일 때 보간한 머리 중심을 함께 쓰며, 파일이 없거나 옷 세대가 다르면 원래 자세를 쓴다. 프레임 자료는 늘지 않는다.
   - `npm run test:pc-detail`로 말 끼어들기, 이웃 인사, 다툼, 길 안내와 도움 장면을 재생한다. `test:pc-nearby`는 C++에서 인사 전후의 손 위치, 근접 의상과 잘못된 동작 데이터를 검사한다. `test:pc-faces`는 군중 모델의 목과 양쪽 손목이 이어지는지 검사한다. 단순화한 옷깃과 소매 안에는 원본 피부를 남긴다. 옷 안으로 들어가는 깊이와 손목의 굽힘 비율은 추정치다. 실제 엔진에서 옷자락, 손에 든 소품과 발의 접지는 별도로 확인한다.
4. 창 위치는 원래 청크의 가로 칸과 층을 보존한다. `WIN1`은 게임이 창 재질에 보낸 네 값(주거 기본값과 편차, 업무 및 상업 점등률)을 그대로 읽는다. 렌더러 없이 재생할 때는 원래 지역 판정과 시도별 공실률, 공휴일과 현지 일출, 일몰을 점등 함수에 넣는다. 추정치이며 실제 점유 기록은 없다. 새로 변환한 창 재질이 없으면 기존 재질로 돌아간다.
5. `ATM1`은 원본 날씨의 강수 밀도와 밝기, 바람, 남은 물기, 내리는 눈과 서리, 번개, 먼지와 황사 여부만 보낸다. 비와 눈의 위치는 GPU에서 계산한다. 카메라가 이동해도 가까운 입자와 먼 입자는 전국 좌표에 남는다. 실제 기상 관측이나 물리 계산을 추가하지 않는다. `r.KOOP.Precipitation`은 0으로 끌 수 있다. mini 6,144개, full 16,384개, ultra 49,152개가 입자 후보이며 실제 양은 원본이 정한다. 날씨만으로는 비가 오는 실외와 지붕 아래를 구별할 수 없다. 실내 전환이 없는 처마와 터널은 별도 가림 검사가 필요하다.
6. 중거리 숲은 원본 청크에 남은 나무만 사용한다. 밤섬의 낮은 둔치와 북부 도로 보정은 거리별로 같은 규칙을 적용한다. 지형을 단순화하면 뿌리가 뜰 수 있어, 수평 위치와 회전, 크기를 유지하고 실제 표시할 삼각형에서 높이를 다시 구한다. 물에 잠긴 뿌리는 제외한다. `KTF1`은 나무 한 그루당 기존 20바이트로 배치를 전달한다. 지구 타일의 `layout.treeCounts`는 물에 잠긴 나무를 뺀 뒤 소나무, 느티나무, 은행나무 순서로 개수를 기록한다. 가까이에서 보던 수종별 교체 모델을 그대로 쓴다. 개수 정보가 없거나 잘못된 예전 타일은 모두 소나무로 표시한다. 나무 파일이 없거나 잘못되어도 지형과 건물은 계속 보인다. 중거리 수종은 원본 표현을 따르며 실제 수목 조사는 아니다.
   - 웹과 Electron에서 철길이 나무보다 늦게 도착하면 `public/metro/rail-reserve.js`의 같은 판정을 화면에 나온 나무와 GPU에 전송 중인 나무에 모두 적용한다. 줄기, 잎과 원거리 모델은 정리된 배치 배열을 공유한다. 배열이 바뀌면 이전 순번과 거리 판정을 버린다. 카메라를 고정한 채 선로를 추가하고 시점을 돌려 나무와 그림자가 함께 바뀌는지 확인한다. `node tests/tree-stand-replay.mjs`와 `node tests/tree-stands-ahead.mjs`에서 교체 순서와 경계 좌표를 검사한다.
7. 개발 연결이 `MOV1`을 요청하면 노선, 운행 시각과 정차는 계속 원본이 정한다. 전차, 무궤도전차, 열차, 자전거, 건널목과 정류장의 허용된 모델에서만 현재 차량과 부품 위치를 읽는다. 웹의 통합 열차 모델에서는 `aPart`와 `iKind`로 실제 보이는 객차를 고른다. 정적인 가선은 지지대와 함께 200 m 단위로 묶고 문, 타이어와 집전기는 따로 움직인다. 자전거는 110 m 안의 가까운 다섯 대를 바퀴, 크랭크, 페달로 나눠 웹 셰이더와 같은 각도로 돌리고, 탄 사람은 `ACT1`로 보낸다. 자전거나 사람만 따로 나타나지 않게 두 쪽이 같은 다섯 쌍을 고른다. `npm run test:pc-cyclists`로 확인한다. 자전거 탄 사람은 브라우저에 관절만 있으므로 `rider.mjs`가 같은 외모로 몸을 한 번 만들고, 몸이 준비된 자전거만 보인다. 얼굴 표정과 머리카락 흔들림은 아직 없다.
   - 기본 모델에는 차량과 부품의 위치, 크기, 색, 법선과 UV가 있다. `MPT1`으로 부품별 도색 ID와 원본이 계산한 실내 조명의 선형 RGB 값을 보낸다. 차량이 바뀌면 이전 요청을 버리고 같은 부품의 새 형상이 준비되는 동안 직전 형상을 같은 자세로 옮긴다. 차량 모양이 바뀔 때만 세션 전용 모델을 다시 쓴다. 실내에 들어가거나 연결이 끝나면 장면에서 제거한다.
   - `pc:atlas`는 격리된 Chromium에서 원본 제작 함수로 노선판과 실내 조명을 그린다. 빌드 때만 캔버스의 세로축을 뒤집어 메시의 UV와 맞춘다. 원본과 동일한 색이 필요하면 Chromium을 설치하거나 `CHROME_PATH`를 설정한 뒤 다시 빌드한다. 도색 파일이나 해당 기능이 없는 경우에는 정점 색으로 표시한다. `npm run test:pc-transport -- --paint --sanitize`로 원본 화소, 비상 동작, 움직임과 전송을 확인한다.
   - `npm run pc:art -- --list`에서 `transport/`로 시작하는 ID를 찾는다. 예를 들어 `npm run pc:art -- transport/rail-express-cab`으로 원래 차체를 얻는다. 기존 차량처럼 GLB 또는 에디터 에셋을 등록한다. 원본 지문, 축과 크기를 검증한다. 새 차체가 등록되지 않았거나 현재 웹 원본과 맞지 않으면 같은 위치에 현재 원본을 계속 쓴다. PC 측 교체는 운행, 요금, 탑승 여부나 충돌 판정을 바꾸지 않는다.
   - 교체 차량의 발광 부품에는 원본 노선의 조명과 작가가 만든 선형 발광색을 곱한다. 상시 전원 부품은 계속 켜 둔다. 도색 정보가 없으면 기존 낮과 밤 설정을 쓴다. 지역 열차 기본형은 원래 창문 마스크와 밝기를 쓴다. 같은 교체 모델에 동시에 다른 조명이 필요하면 두 번째 노선은 자신의 실시간 원본으로 그린다.
8. 개발 연결이 `ACT1`을 요청하면 웹에서 이미 보이는 야외 인물만 표시한다. 낚시, 여행객, 신호수, 기념사진, 판매대와 승객은 원본 인물 모델과 표정, 관절을 쓴다. 빙상장과 롤러스케이트장은 같은 인원, 속도와 동작을 유지하면서 둥근 부위의 정점만 늘린다. 그림자와 사용자가 찍은 사진은 가져오지 않는다.
   - 새 인물은 원본 생성 함수, 활동 조건과 허용할 메시를 먼저 확인한다. 인물이 여러 부품이면 함께 싣거나 모두 생략한다. 원본이 실행하지 않는 활동을 새로 만들어 채우지 않는다. 원본 데이터가 있는 개발 연결에서만 작동한다.
   - `KAM1`은 세션에서 한 번 전송하는 모델이다. `ACT1`에는 구역 원점을 뺀 변환, 관절과 표정 값, 개별 색만 담는다. 실내, 거리 밖, 비활성화, 지연과 구역 이동을 테스트한다. C++ 변환은 백그라운드에서 수행하며 원점이나 부품 구성이 바뀌면 이전 결과를 버린다. 게임 판정과 저장에 영향을 주지 않는다.
   - 두 스케이트장의 성인 방문객은 웹의 `pose`가 만든 자세, 체격, 의상 색과 장비 위치를 쓴다. `skateFittings`로 부위를 한 번씩 확인한다. PC의 별도 작업자가 인물별 얼굴, 머리, 재킷, 장갑과 신발을 만들고 원본 팔 끝에 장갑을 맞춘다. 머리와 얼굴은 실사풍 인물로 만들고 원래 피부색, 머리색과 모자를 따른다. 모든 부위와 원본이 맞고 현재 장면의 제한에 들어올 때만 교체한다.
   - `mini`는 원본을 유지한다. `full`은 최대 한 명, `ultra`는 최대 두 명을 근거리에서 교체한다. 거리가 조금 바뀔 때 의상이 바뀌지 않도록 입장 거리와 해제 거리를 다르게 둔다. 동작, 속도, 충돌, 접지와 저장에는 영향을 주지 않는다. 경기장의 가상 인물은 시민 명부와 별개다.
   - 웹은 바닥의 선과 그림자를 분리해 그리려고 선수 전체를 조금 올린다. PC의 `full`, `ultra`는 장면의 실제 바닥과 원본 표시 높이를 `skateDeck`에서 읽고 2cm 단위 지형에 맞춘다. 가까운 모델이 준비되기 전부터 모든 선수에 같은 보정을 적용한다. 기준을 읽지 못하거나 5cm를 넘으면 높이를 바꾸지 않는다.
   - 기존 `KXL1`의 8개 선택 블록을 모두 사용한다. 새 기능은 읽기 지원을 먼저 협의한다. 기존 사용자가 알지 못하는 아홉 번째 블록을 보내지 않는다.
9. 북부 건물 외벽과 간판은 `north-world.js`의 구역 선택과 `pyongyang.js`의 그리기 함수를 공유한다. 개발용 변환기는 팩별 작화 모듈과 그 모듈이 가져오는 로컬 파일만 격리된 브라우저에 보낸다. 파일이 바뀌면 같은 작화 함수를 다시 실행한다. 전과 같은 그림은 캔버스 내용과 저장된 텍스처의 해시를 모두 확인하고 재사용한다. 원본이 다른 한글 역명판을 같은 재질로 합치지 않는다.
   - PC 도구에서 `CHROME_PATH`를 지정하거나 Playwright의 Chromium을 설치한다. 브라우저가 없으면 기본 정점 색을 유지한다. 모바일 웹에서는 추가 이미지를 받지 않는다. `npm run test:pc-district-paint -- --all --sanitize`는 지도 전체의 작화, 색상과 상하 방향, 구형 수신기를 확인한다. `npm run test:pc-districts -- --all`은 건물과 최종 함흥 타일의 식별자를 검사한다.
   - 구역 원본 키를 해시한 24비트를 두 개의 12비트 값으로 나눠 UV1에 보관한다. 충돌이 있으면 빌드를 중단한다. UV0는 원본 그대로다. 반사면은 UV1의 부호로 구분한다. 이동 도중 재질이 없으면 기본 건물을 남긴다. 실시간 `WIN1`은 수신기가 기능 비트 256을 켰을 때만 창 밝기 네 값 뒤에 석재, 금속, 녹청, 유리의 발광량을 추가한다. 하늘 고정은 조명에만 적용하고 열차나 영업 시각을 바꾸지 않는다.
10. 랜드마크의 발광 재질은 웹과 PC가 `src/landmarks/glow.js`로 판정한다. 모델은 선형 색과 원래 밝기를, 배치 지점은 낮, 노을, 밤의 배율과 개별 밝기를 갖는다. 같은 모델과 시각표를 쓰는 지점끼리 인스턴스를 묶는다. 타일이 사라지면 그 타일의 조명 참조도 없앤다.
    - PC 개발 연결은 기존 창과 구역 조명에 더해 기능 비트 512까지 확인한 경우에만 `WIN1`에 4바이트를 더한다. 환경에 적용한 낮과 아침은 0, 노을은 1, 밤은 2다. 기존 수신기에는 16 또는 32바이트만 보낸다. 실시간 하늘이 없는 재생은 저장된 시각과 위치로 게임의 일출과 일몰을 계산한다.
    - 새 GLB는 기존 모델 표에 연결한다. 조명이 필요하면 원본에 발광색을 지정하거나 발광 부품에 `glow`를 표시한다. 자체 재질을 쓰는 Unreal 전용 패키지는 그 재질을 유지한다. 조명 변경 때문에 도로나 출입구, 저장 위치를 바꾸지 않는다.
11. 원본과의 수치 비교, 이전 버전 연결, 누락과 손상 검사를 추가한다. 메시와 재질을 구울 때 필요한 원본을 캐시 의존성에 포함한다. 개발판은 굽기가 끝난 후 모델과 장면을 다시 대조한다. 빌드 중 파일을 수정해 검사가 중단됐다면 저장을 마치고 같은 명령을 다시 실행한다. 출시판은 실제 기기에서 다시 측정한다.

### 다음 검증판의 합격 조건

| 단계 | 직접 확인할 플레이 | 다음 단계로 가는 조건 |
|---|---|---|
| 원본과 변환 | 서로 다른 지역에서 같은 몸으로 왕복 | 저장 충돌 보존, 중복 보상 0건, 모델 미설치와 일부 교체에서도 플레이 |
| 실제 UE 기기 | 맥 미니와 우분투에서 시내, 실내, 야간, 비행, 가까운 얼굴 | 대상별 빌드와 패키지 실행, 드로우콜과 프레임 시간, 메모리와 스트리밍 지연 기록 |
| PC 고급 표현 | 얼굴 리그와 표정, 시선, 머리와 의상, 차량 탑승과 날씨 | 권리 확인된 원본과 상세 팩, 관절과 실루엣 검사, 게임 상태 변경 없이 교체 |
| 독립 UI와 생활 | 식사, 주문, 대화, 일과, 정책, 시민 전환을 패드와 키보드로 수행 | 웹과 같은 명령과 결과, 실제 한영 화면 검토, 메뉴마다 취소와 재시작 확인 |
| Steam 후보 | 새 설치, 업데이트, 오프라인, 충돌 복구 | 플랫폼 계정과 AppID, 배포 권리, 서명, 저장 마이그레이션, 성능 예산과 실제 플레이 검수 |

## English

The goal is one simulation of Korea. The browser remains a lightweight exploration client. An Unreal view, higher fidelity assets, local population detail and optional inference can evolve independently. Travel, work, relationships, government, the economy, interiors, traffic, divine powers and flight all belong to the same game. Beon is a repeatable river and movement fixture.

### Workflow

1. Start with the original rule or data. Implement an action once. Reuse an existing input and outcome across clients. Keep save identity, purchases, payments, appointments and ownership with the original authority. Test the same event twice, restart, switch bodies, and check any outstanding receipts.
2. For development, `pc:dev -- --web` serves the actual working tree. `pc:dev` connects an Unreal viewport to that same game. Use the original menus for selection, shops and indoor activities. `--direct` exercises walking, vehicles, flight, discovery and city simulation without a browser. Native UI coverage is partial. See [local play and slots](PC-WORLD.md#development), [UE setup](../apps/unreal/README.md#korea) and [client contracts](CLIENTS.md#english).
3. `pc:coverage` scans JS and MJS files under `src` and `public`. In `out/pc-coverage/modules.json` inspect per-file digests, direct imports, reachable paths and computed imports. A missing mandatory import fails the command. `pc:source:check` creates `played.json` from actual module responses. Neither count represents end-to-end gameplay coverage. Exercise new dynamic paths explicitly.
4. The development loop reads live sources. For a release run `pc:sync` and then `pc:sync -- --check`. Keep the commit and lockfile aligned across machines. Review boot, delayed transfers, upload spikes, GPU memory and input against a same-commit web baseline. Keep native-only content and inference outside production web imports. CI and visual approval still apply.
5. Keep the primary asset ID, origin, scale, collision boundaries and attachments stable. Add higher tiers independently. Test missing, partial and full packs. Client options are local. Slot exchange transfers game data between local clients. This path has no shared online authority and does not import accounts.

### Retesting a change

Run `npm run pc:coverage -- --check-storage` after persistence changes. The report at `out/pc-coverage/modules.json` contains `storage.rows` with owners and references in JS, inline scripts and selected shared game data. The command fails for unclassified names. New keys never become portable automatically. Citizen records follow their body. Mixed phone and wallet fields have separate owners. Player records such as outfit slots, policy decisions and discoveries carry only supported values. Credentials, private research logs and device configuration stay on the device.

Review `computed` call counts separately. The scan follows lexical bindings, object literals and loops over the body schema. Check helper calls and reassigned variables explicitly. `pc:impact` includes touched files with unresolved names in `computedStorage` even when their counts stay equal. In a disposable trace, `present` records key presence at each sampling point. Only reviewed numeric indices and a count leave the page. `maxUnknown` is the maximum number of unclassified keys at a single sample. This sampling does not read their values. Compare reports with `pc:impact` to see new and removed names, owner changes and lost references. Open the handoff twice using the original game and check rewards and displays each time.

Before editing, run `npm run pc:source:check -- --trace`. It starts the actual local game and checks the outfit, walking, driving, flight, residents, rooms, night, Busan, Jeju, Seoul and the metro. It then cancels and completes taxi work, cancels and double-confirms a purchase, opens the wallet twice and searches for Seoul Station from the map. The final step visits two residents, returns to the first and then restores the original player. Check each wallet and monthly statement. A paused wardrobe menu must also switch to the shared model during an outfit change and accept only the latest completed look. Pickup and dropoff use supplied coordinates to test game rewards. Actual route choice and drive time need separate checks. For changes affecting the wallet, also run `npm run pc:slot:check -- --motion`. The baseline lives in `out/pc-coverage/trace.json`. Run `npm run pc:impact` after editing and before replacing the baseline. Use `-- --from PATH` for a saved report or `-- --json` for machine-readable output.

`requestedBy` records the first known game script in a loader stack when Chromium supplies it. This lets the comparison follow computed names such as traffic extensions and locale packs. A loader, a function seen during a phase and a file response are distinct observations. Workers, cached requests and unplayed branches can leave gaps. Mobility changes also suggest motion, vehicle and street playbacks.

- `observed` identifies received scripts. `called` counts distinct executed function spans in the main page's transformed development scripts. Top-level script evaluation alone is excluded. `phases` lists intervals with activity. Background tasks can overlap an interval.
- Reports omit URL parameters, source text, function names and arguments and personal saves. Profiling is opt-in and unsuitable for timing. Worker and engine functions are outside this count.
- Walk both previous and current imports backwards from changed, added and deleted JS or MJS files. Replay any unsampled or computed paths directly. Check data, models, HTML and styles separately, including `pc:sync -- --check`.

### Changes outside scripts

`pc:coverage` and `pc:source:check` inspect `index.html`, `world.json`, `public`, `src` and `data`. JS and MJS modules already in the source inventory are excluded from the asset count. Each entry in `assets.rows` carries a relative path, byte size and content digest. `offline` means an input to the offline rules bundle. Cooked meshes have a separate build inventory.

1. Run `npm run pc:source:check -- --trace` before editing. Keep a local copy of `out/pc-coverage/trace.json` if a later comparison needs this baseline.
2. Run `npm run pc:impact` before replacing the reference. Use `-- --from path` for another baseline. The terminal shows up to 40 changed inputs. In `--json` the full list is under `assetChanges`. Comparing to a legacy report yields `null` for this field.
3. `observed` records a successful local response. For assets, `phases` and `requestedBy` describe observed delivery times and callers. Cache hits, workers and overlapping phases can leave gaps. Check the result in both clients. For a schedule change, compare activity at the same clock time. For a higher model tier, verify registration and collision boundaries.

The scan runs only in development commands. Also check editor code, optional desktop art, build scripts and package state with `pc:sync -- --check` and the applicable tests.

### Check changed places

Use the list in `pc:impact` when changing a model, position, ground reference, dimensions or lighting. Each digest in `assets.sites` covers source metadata and the placement exported for that site. A model or shared texture edit reaches every site that uses it. Earlier traces cover only file changes. Specify moved sites by ID in that case. A Seoul terrain tile edit also revisits sites that sample it. Select regional terrain changes by ID.

1. Keep the pre-edit trace and run `npm run pc:sync -- --target unreal`.
2. Run `npm run pc:art:check -- --all` to check every placement, the base model receipts and the referenced mesh and texture bytes.
3. Run `npm run pc:art:check -- --visit` to enter changed locations in the game. Append `--from path` when using another baseline. Removed sites must be absent from the placement file.
4. To repeat specific visits, use `npm run pc:art:check -- --id busan-nurimaru --id goyang-ikneung --id gangnam-crossing --visit`. Gangnam Station also exercises facades that wait for the underlying buildings to reach the GPU. The browser session is temporary.

The shared function in `src/landmarks/ground-reference.js` samples the entrance at its world X and Z offset and subtracts its height in the model before applying the site's vertical adjustment. Unavailable ground retains the source datum. Keep existing rules for slope-fitted walls and floating objects. Visits check camera submissions and emission at noon, sunset and night. Review occlusion, shadows, higher art tiers and Unreal frame time separately.

When moving the seven models at Yeongju Station, Museom, Sosu and Seonbichon, and Buseoksa, check the authored heights against `public/data/world-static.json`. If the ground differs at low resolution or offline, adjust `YEONGJU_DEM` in the shared streamer. Run `node scripts/bake-dem-patches.mjs --yeongju` to build the four `data/yeongju-*.bin` files in the Gyeongsang pack. Both clients read the same files as each area comes into view. The first run needs online elevation tiles. Use `--cache DIR` to keep the source outside the repository and add `--check` to repeat the comparison. Run `node tests/regional-yeongju-ground.mjs` to check web and PC heights, the tile boundary and recovery from an incomplete download.

### Reusing inspection scenes

Each of the 17 inspection cameras reads a 3×3 tile area. After indexing all models and placements, `pc:sync` checks the files actually read by each sample, absent neighbours and both the geometry and layout outputs. A new model or placement can update the atlas without rebuilding distant inspection scenes.

- Check the model centre and the placement exclusion separately. Ignore changes to a regional landmark only when both are outside an additional tile of margin and its exclusion is a simple circle. Include the radius of each tree clearing. A move can affect samples near both the old and new locations.
- Seoul reference locations, polygon boundaries and global settings remain dependencies of all samples. Use whole files for partial records or different origins. Changes to the converter, game loader, dependency records or output invalidate reuse.
- Scope only the offline check. Live travel and geometry generation still use the complete source. Review `region-reach.mjs` and `tests/pc-reuse.mjs` when a calculation starts reading across regions. After staging the pack, force all samples with `KOOP_REBUILD=1 node tools/pc/world/visits.mjs`.

### Cross-region replay

Keep ordinary source checks short. Run the following manually for delayed locations, transport or scheduled activities.

* `npm run pc:source:check -- --profile ultra --trace --tour` declines and then accepts the in-game crossing in a disposable browser. It visits Pyongyang Station and the skating venues, Hamhung, Chongjin, Hyesan, Mount Paektu, Wonsan, Kaesong and Sinuiju, then returns to Seoul. Check the source position against the PC tile, the wallet and statement, resident and wardrobe, and venue opening and closing.
* Replace `--tour` with `--atlas` to include a representative destination for each additional northern paint module. The current atlas and the original material selector determine the route. Use `pc:impact` for additions and removals. Add specific action assertions for new regional activities.
* `shared` checks the original simulation, `mini` adds source poses, and `full` and `ultra` include the close outfits. The test receiver starts with a legacy frame before requesting layers in that session. The tour uses solo game travel. Check the editor, continuous driving, building interiors and remote saves separately.

### Residents, faces and transport

**Installed Electron game from 1.4**. Ship the same `tools/pc/world/detail.mjs`, `mind-scene.mjs` and `street-memory.mjs`. Keep the shared population, fleet and navigation budget. The desktop layer stays outside the browser distribution. Preserve the object captured by traffic on a fast local restart.

- On the title screen, wait for the game's `first-files.js` to finish the body and vehicle stages. Only request the shared `ensureTraffic()` task with spare memory, an empty work queue and idle time. Skip hidden windows and data savers. Keep input independent of this request, and leave graph construction and placement to the game.

- Read the game's own lane and committed turn. Index each predicted walking track in 12 m cells and check it once per vehicle. Only reduce a speed target. Leave signals, brakes, service capacity and dispatch to the shared game. Break tracks on boarding, swimming, deck changes, teleports and body changes.
- On the web and in Electron, use the shared `ChunkCollider` for the ground beneath people and vehicles. Reuse road owner lists for up to 512 cells of 20 m. On repeat visits to a cell with at least 32 triangles, intersect the two 2.5 m strips at the query point. Check height, pavement and lanes in original triangle order on each visit. Clear all lists when replacing a road. Run `node tests/road-grid-lists.mjs` for viaduct boundaries and buffer return.
- Require four logical CPUs, at least 7.5 GiB of RAM and over 1 GiB free at startup for additional prediction. Look ahead 2 seconds, 3 at 8 CPUs and 24 GiB, or 4 at 16 CPUs and 48 GiB. Recording and quality changes do not change this horizon.
- `apps/desktop/street.js` sends one sample at a time to one worker. Reserve four places on constrained devices. Start at 12 otherwise and expand to 32 or 72 only with sustained headroom. Prioritize the conversation partner and actual reactions. Keep plans, coordinates, names, wallet and chat in the game. Give current street requests priority over pack downloads.
- Use reactions from `street-reacts.js`. In person, ask “What happened?”, “Who called?”, “Who helped?” or “Who did you meet?” For another person's actions require the same incident and sample, a 120 degree forward arc, distance within 6 m and height difference within 1.65 m. Use the shared collider when available to test intervening building footprints. Cap each sample at 96 probes and omit an additional account when the budget runs out. Only callers know their own intent. Use the reaction as a thought for 15 game minutes. Direct recall expires after two game hours.
- Distinguish the last two incidents per witness. “What did you do then?” asks about a confirmed action. “What happened before that?” refers to the preceding incident. Calls and help belong to one incident. A renewed serial can enrich the original account without changing its time or order.
- Add no save fields. The installed worker runs rules offline. Preserve promises, relationships, dialogue safeguards and server thoughts. Exercise body changes, late replies, junctions and walking into traffic with `node tests/desktop-street.mjs` and `npm run test:pc-detail`.

**A resident's day and local dialogue in 1.6**

- In 1.6.3 `sense` calculates minutes left from the game clock only for a verified start time. The fourth F8 button may offer Time left within 15 minutes. Orders, incidents, companions, recent actions and needs have priority. Keep the start time and countdown out of the model. Recheck activity and time before accepting an opinion about a plan.
- Keep Install disabled in place during a quick question and reveal the completed answer after restoring the controls. Exercise consecutive questions in both languages in `node tests/desktop-ai.mjs` and `design-principle/desktop-residents.mjs`.
- In walking pairs and standing conversations, read the brow computed in `conversations.mjs` separately from the face array. Let the pupils cover a small part of any turn beyond the neck limit. Preserve existing gaze, mouth and blink channels in `uLife` and `uMood2`. Restore them after a single face write. Keep the native wire format unchanged.
- In 1.6.2 only the installed `pc.js` panel can send a quick question. A poll selects a topic and checks whether the observed plan has a start time. Keep schedules, incident details and actor IDs out of the panel. On a click, `dialogue.js` rechecks the active body and the partner before using the same answer as the street. Never start inference for `directOnly`. Discard drafts and late answers on a change of body, partner or permission to talk.
- Electron adds only gaze, nods and expression to the original pose. Use the two eye heights and the ground under each person. Native hand cues and prop ownership stay in `gesture-cues.mjs` and `social-motion.mjs`. Verify walking pairs, road crossings and handoffs with `node tests/desktop-street.mjs`, `npm run test:pc-detail` and `npm run test:pc-nearby`.

- Ask `company` in `detail.mjs` about current companions only at the moment of dialogue. Require a reciprocal `_cp` from `npc-sim.js` or a `cmp` link from `npc.js` with a confirmed relationship. Both people must be on the same level within 2.6 m. A previous meeting or shared route cannot establish a pair.
- For family, coworkers or schoolmates walking together, `npc-sim.js` keeps both schedules and walking speeds. Require a shared activity, two unseen walkers and a clear spot beside them out of view. Leave market routes, navigation, meals, boarding and escorts alone. In `pace.js`, close the gap only on a shared route and never wait in a crossing. Release the pair when plans diverge or someone leaves. Also release after five seconds more than 4 m apart or on separate levels. Both thresholds are estimates. Run `node tests/walking-partners.mjs` for separation and F8 replies.
- In the shared street, compute grips in `npc-places.js` first. After `street.js` poses the near and far bodies, fill in only the umbrellas, cups, bags, pushchairs and dogs missing from that frame. Hide props while the body is hidden. Check first poses, distance changes and parasols with `node tests/people-street.mjs`, `node tests/crowd-grip.mjs` and `node tests/parasol-heat.mjs`.
- Electron reuses `conversations.mjs` to follow the current speaker and listeners in pairs and trios. It reads timing without the line of dialogue. Blend only the head, neck and expression before the existing joint upload. Keep hands and mouth under game control. The native gesture table stays in `gesture-cues.mjs`. Discard pose history when detail stops or a person changes.
- Answer “When is your next activity?” to the nearest game minute only when two consecutive intervals meet today. A sample 15 minutes ahead cannot establish the start time. Use that time only in the direct answer. Keep it out of the prompt.
- On x64, launch 1.7B with `--no-repack` to save a copy of the weights and reduce startup time. For 4B use it below 8 GiB of free system memory at server launch. Otherwise keep the engine default for faster follow-ups. Keep ARM defaults. Never restart the server on memory changes during a turn. Measure first answers, follow-ups and peak engine memory separately using the same questions and answer length.
- Ask “What are you doing?”, “What were you doing earlier?”, “What is next for you?” or “How are you feeling?” in the street without installing a model. Promises, orders and safety rules have priority. When there is no observation, the original dialogue continues.
- Use the street clock and the game's own `planAt`, `sleepPeriod` and `dailyNeeds`. Keep passersby within 90 game minutes. Only the current partner can use the next contiguous activity later today. Combine touching rows only when the activity, place and tag agree. Never bridge a gap or midnight. Follow the destination for travel to work, school or home, including night shifts. Distinguish walking to eat, stopping outside a shop and visibly having a snack. Never infer a purchase, completed meal or tomorrow's schedule.
- Keep one previous observed activity for less than a game hour per continuously observed resident. Reuse ambient needs within the same schedule interval and game minute. Always resample the conversation partner. The calendar and addresses stay in the game.
- F8 handles exact questions with the same `residentReply` first. For open questions use the installed `buildCitizenPrompt`, confirmed lines and up to two recent exchanges from that conversation. Run the optional model only on an explicit request from the local panel. Clear context on changes of resident, player body, document and model. Test with `node tests/desktop-ai.mjs` and `npm run test:pc-minds`.
- Ask “What is your hobby?” then “What do you like about it?”. Carry a reply about a hobby, current activity, next plan or condition into the very next open question only if it still matches a live observation. Drop it when service or topic changes. Unlock the input after a validated answer without waiting for another game frame. On interruption, recheck the partner first.
- In 1.6.4 a question about what makes a hobby enjoyable and a follow-up about that feeling each use just the preceding exchange. Omit meals, shifts, incidents and appointments. Keep the hobby selector on the original card and write bilingual impressions for verified categories only in the desktop `impressions` table. The second prompt uses the broad trait expressed by the street animation. Keep raw scores in the game.
- From 1.6.5, verify the pair before answering “What’s it like walking together?” in F8. `company` compares both people through weak references in the game. Keep identities, relationships and other chat history out of the prompt. Pick a short impression using the current need, then weather or temperament. Ask the local model to rephrase only that thought. Use the original if the answer loses the cue or repeats a question. Check the pair, floor, distance and basis for the line after inference. Keep it out of later prompts and game records. Both focused Korean hobby questions also omit age and location. Run `node tests/desktop-ai.mjs` for partner changes, weather changes and both languages.
- In 1.6.6 use one current need from the shared `dailyNeeds` for a wish. Leave out conversation history, location, timetables and identities. Check again when the reply arrives. Keep bookings, payments, reports and schedules under game control. Read witness `talk` through the shared `conversations.mjs`. Add gaze and expression only to nearby reciprocal partners on the same level discussing the same incident. A speech bubble alone never identifies a caller.
- In 1.6.8, `lookingAhead` selects a feeling only for a next activity that matches the current need. Send no timetable, scores, user input or previous dialogue to that inference. Read the partner, activity, start and need again before delivery. A new incident takes priority. Keep times and countdowns in the game.
- In 1.6.9 the current partner can confirm the last activity of the day if adjacent rows with the same activity, destination and flag run through midnight. Stop at gaps or changes. In F8, keep the need, next activity and start with the reply about a wish or anticipation. For short questions about why or when, check the reason and appointment separately in the game without another inference. Heading home has a start time of its own. It cannot establish when a rest begins.
- With headroom at Full or higher, Electron reads `scenes.speechAge` for the mouths and brows of nearby actors, even when the street hides its bubbles. Respect existing expressions, gestures, direct chat and rescue. Restore the original face after updating its existing row. In both web and installed play, above 24,576 distant trees per species, grow matrix storage in steps of 4,096 trees. Skip copies of retired trees when the entire stand changes.
- A hurried stride needs `_rush` from `npc/pace.js`, a matching schedule row and an actual run. PC detail briefly adjusts the head and expression. Leave pathfinding and walking speed alone. Check stops, crossings, companions, exercise and emergencies.
- A question in F8 can arrive before the observer returns. Compare the current `sense` incident number and the last observation inside the game. Only carry confirmed help and calls within the same incident. When a new one begins, retain the previous account for “What happened before that?”. Attribute a specific emergency number only when the dispatcher identifies this person as the caller. See the consecutive collisions in `tests/desktop-ai.mjs`.
- For continuous observation create one `createNeedsReader()` from `public/npc/daily-life.js`. Pass the original resident as the third argument even when observing a temporary copy. Weakly key progress up to the last quarter hour, then evaluate the final interval at the exact time and apply current relationships and meetings. Compare edits, midnight and rewinds with single calls as in `tests/npc-daily-life.mjs`. Older packs can still use `dailyNeeds`.
- In `apps/desktop/footsteps.js`, use the original foot contacts of the player and the crowd. Estimate four sole shapes from the shared wardrobe and `scripts/people/shoes.py`. Store shape at contact in the existing instance so old tracks survive a wardrobe change. Within 6 m of the camera, the middle and top tiers sample four heights on each of at most one and two landings per frame respectively. Skip a kerb where the two midpoint heights disagree. On the lowest tier, at distance or on a different deck, keep the original slope. Check with `node tests/desktop-street.mjs`.
- Run inference once per question. In Korean, remove a repeated question opening and put simple feelings in the present tense. Use a written impression for an echo or an unusable reply. Discard the answer if the interest changed during inference. Keep these lines out of observations, actions and saves.
- In F8 ask “Do you remember me?”, “Are we friends?”, “Do you remember our greeting?” and “Have we eaten together?”. Read the current body's `social.journal`, `friendIds`, `promiseState` and `sharedOrder`. A shared meal requires a friend, the same world and a served order with distinct seats. Leave agreements and affinity alone. Keep contacts, meeting places and order details in the game. Discard outstanding work on a body or journal change.

**Road response in 1.5**

- Use collisions from `street-events.js`, callers from `life/callers.js` and completed calls from `life/witness.js`. `traffic-ext/road-patrol.js` consumes a confirmed 112 report or the existing 119 report of a road injury once, using the patrol and officers from `incidents.js`. Leave unattended rescues, fires, towing and hit-and-runs to their existing services. `ambulance.js` owns patients and transport.
- A blocked route or lost car before arrival can retry the same report after five seconds. Share four attempts in total and 150 simulation seconds from the first accepted dispatch. Stop on departure, handoff or disembarkation. In `regional-crowd.js`, exclude fallen and recovering people from passenger selection. If someone collapses during boarding, release their passenger role and keep them in place for treatment. `traffic-ext/ahead.js` keeps outbound and returning vehicles beyond the camera recycling radius. Dispatch release and the traffic manager’s outer limit still apply.
- A bridge can put two streets at the same coordinates. For a collision or a fallen person, first select people less than 2.5 m away in height, then check visibility for the nearest eight candidates. This height estimate can exclude a witness on a steep hill. Run `node tests/witness.mjs` and `node tests/ambient-events.mjs` to check witnesses on other levels and distant pedestrians.
- When the game exposes `dispatch.roadside`, the desktop client only observes. On earlier packs, attach the same source to the existing dispatcher at the first collision. Keep one registry for calls, patients, cars and stations. Check for overlapping roads and duplicate calls. Limit additional patrols to two. Allow a caller in a safe spot to wait once more when their own patrol comes within 45 m on the same road level. Give priority to new danger, conversations and crossing the road. Officers place and collect cones from `tow-kit.js` on foot. Leaving the area or closing the game releases temporary actors and equipment.
- Inspect active scenes at `__game.traffic.dispatch.roadside.sites`. A witness must react to the same incident and see the stopped unit to remember its arrival locally. `apps/desktop/scene-lights.js` reads lens positions, signals and weather. With WebGL adaptive detail active in F8, draw up to four vehicles in one extra pass without new shadows. Tint only the cone material belonging to that patrol. Restore its paint on release. High load, recording and reduced motion disable the effect. Inspect counts at `__game.desktopView.emergency`.
- In WebGL, `public/app-ext/street-draw.js` draws compatible road, rooftop, bus stop and tower lettering together when all are in view. A second group handles two patrol cone kits, preserving the colour and motion of each. Swap buffers only during rendering and retain the original meshes and names. Use the regular meshes for incompatible material, visibility, transform or size, and for WebGPU. Check lettering, cones and return visits with `node tests/street-draw.mjs` and `npm run test:pc-stops -- --sanitize --art --visit`.
- A same-level `fist-fight` event identifies an assault even when the fall has no cause tag. Leave the assault report to its own service. A separate collision and the 119 response still count. Restart the patrol timeout when medics take a new patient, arrive, start treatment or use the stretcher. Repeating a stage cannot extend it.
- For unnamed walkers, `ambient-callers.js` checks the person and report together. Only a lone adult stopped on the pavement may lower the phone after a completed call, wait and turn to the officer. A walker who falls or whose slot is reused cannot reply. Older packs without this feature let walkers go on after their calls. Recheck for cars and walls before placing a cone. Leave out any cone that cannot be reached safely.
- When police arrive first, a van pulling over prefers room for a bed and handler behind its rear doors (about 3.5 m, estimated). When the van stops first, keep police and cones clear of its loading area on the same road level. The ambulance crew rechecks actual space with the doors open and can still treat on site. Earlier packs retain their own ambulance parking rules.
- Keep nearby patients in their existing slots within 260 m across schedule changes and temporary loss of the pavement graph. Defer entering home or work while a person is on the stretcher. For a transported citizen with a known hospital, the game simplifies arrival by adding them to `dispatch.rescue.er.ward` when the ambulance doors close. Use `node tests/npc-seoul-crossing.mjs --weather` for roster and road reloads and `node tests/road-patrol.mjs` for two admissions in transport order without duplicates.
- The desktop LED pattern and reflection strength are visual estimates. Blend the cells into a strip before they become subpixel. Illuminate the white tape using the original cone positions and normals. Refresh the colour buffer when the light or cone moves and restore it on release. Reuse the same geometry and shadow pass.
- Use `node tests/road-patrol.mjs` for caller and walker replacement, split levels, obstructed cone positions and two long transports. Use `node tests/emergency-kerb.mjs` for a choice of two slots and a single tight spot. At an alley entrance check pedestrians, oncoming traffic, bends and narrowing lanes too. Use `node tests/desktop-response.mjs` for older packs, witness visibility, vehicles and graphics cleanup.

- `shared` runs the original settings. `mini`, `full` and `ultra` extend the active population, ordinary traffic, path planning and driver look-ahead. Service vehicle capacity stays with the original managers. A larger population can change nearby reactions. Do not assume identical frames. Record the budget used in comparisons.
- The native bridge worker selects up to 12, 32 or 72 nearby people. It uses memory, reflection, summarisation and pooled work from `research/seoulsim/society`. Samples include activities, conditions and observed meetings. The player's current body is excluded. The original city board can display these thoughts. During a face-to-face exchange “What is on your mind?” can recall a witnessed event after other dialogue rules have run. Existing promises and long-term relationships use normal game storage. The worker’s memories expire at shutdown.
- A local observer reads `planAt`, `storyRole`, `sleepPeriod` and `dailyNeeds` from the original game. Skip people asleep at home. Look ahead 15 minutes within the same day. When the activity stays the same consider only the lowest need below 0.32. Waiting and recent meetings take priority. Only a cue crosses to the worker. Keep the plan and biography in the game. Supported faces can react for up to 3.6 seconds without changing a greeting, conversation, strong expression, simulation or save.
- No model is required. Only use `--model MODEL_NAME` with a local OpenAI-compatible server you started at `http://127.0.0.1:8000/v1/chat/completions`. Model input excludes names, IDs, coordinates, wallet and conversations. Redirects are disabled. Invalid or missing responses fall back to rules. The model never writes a transaction, relationship or save.
- The PC version has one kind of people. The player, nearby citizens, the crowd in the street and the skaters are all converted from the realistic people of the browser (`public/people`). `lookFrom` reads the saved wardrobe, and `applySculpt` in `portrait.mjs` adds 32 more controls to the same face features. The size of a step is an estimate by eye. A garment that cannot be built gives way to the saved clothes and then to the plain ones, on the same person. `pc:appearance` changes only the active body's PC face. Foreign revisions and unsupported files stop the write. Portable presets contain only sculpt values. `pc:fit` produces a GLB for inspection from a numbered outfit.
- `npm run test:pc-expression` checks that the preview and the game hold the same positions and normals and that each of the 32 controls changes the face. Test materials and lighting separately in the engine.
- `pc:fit -- --animate` exports a GLB with eye movement, blinks, cheeks, lips and brow motion. `KWE1` transmits the sparse changes for that same rig. Old presets leave new controls neutral.
- An outfit comes with `Palette.kwp`. The optional `KWP1` file carries three sRGB channels and a surface ID per vertex in outfit order. Skin, lips, eyes, wet margins, hair, brows, metal and fabric have distinct responses. Fine patterns follow the rest pose and fade with distance. There is no extra save or per-frame payload.
- Fall back to the original `KWO1` colour for absent data, mismatched sessions or outfit revisions, mixed surface IDs on a triangle or older materials. Run `npm run test:pc-outfit -- --all --sanitize` for wardrobe and corrupt file tests. Rebuild and bake in the editor before inspecting facial motion, moving garments and distant shimmer on the device.
- `KWF4` carries rendering state, the outfit generation and stride. `KWO1` keeps rigid head attachments separate from 48 sampled body poses. `KWI2` carries input. `KWR1` carries terrain and rooms. Check sizes, ranges and session IDs. No development file link runs in Shipping.

### Adding a rendering feature

`test:pc-closure` projects the deformed eyelids and eyes from five views at 0.25 mm intervals while varying gaze, aperture and tilt. Check that the opening shrinks through a blink and that closed lids cover the eyes on both full and ultra. Also inspect shadows and reflections in the target engine.

1. Find and import the original JS rule first. Send only what the material or animation needs. Appearance failures must leave saves, charges and civic time untouched.
   - Web and Electron share the near tile road index and building bounds in `public/lib/tile-ready.js`. A `null` value for `roadCells` means the worker finished and no extra cells need checking. Run the same generator across frames only if the field is missing. Keep the old collision data until a replacement tile is ready. Run `node tests/flight-streaming.mjs` and `node tests/han-bank-clearance.mjs` to compare worker and page results and check both road levels along the Han.
2. Start in legacy mode. Attach only features acknowledged by the current session's `KXA1` response. `KXL1` keeps an exact `KWF4` as its first payload. Skip unknown blocks. Reject duplicate blocks and malformed lengths. With no payload, send only the original frame. The link is private to local development and never enters web delivery or account storage.
3. Nearby citizens use the original nine models, joints and pose library. `GAI1` adds stride phase and blends. Adjust the local budget with `r.KOOP.CrowdRigCount`. Custom art takes precedence. If the skeleton table fails, base models and windows still work.
   - Use `public/npc/npc-geo.js` for the original procedural eyes, mouth, glasses and mask. Build `Faces.kgf` once per session. `FAC1` pairs with `GAI1` in actor order and carries only transient posture, expression, gaze and wardrobe data. Keep names and persistent IDs out. Reject stale sessions or reordered records. Unsupported models retain their original walk.
   - `test:pc-faces` runs the face table of the crowd, glasses, masks and broken files through the C++ reader. Measure performance separately in Unreal.
   - Close portraits default to one resident on `full` and three on `ultra`. Fit one citizen at a time from the original profile and seasonal accessories. Give the player's wardrobe priority. Browsers, `shared`, `mini` and older clients do no extra fitting.
   - `NAR1` requires explicit support as well as `GAI1` and `FAC1`. Validate the session-local actor number, index, slot and outfit revision. Keep the regular walker visible while loading. Seated poses and hand props stay on the existing path. Run `npm run test:pc-nearby -- --game --sanitize` for wardrobe changes, crossed paths and travel during a fit.
   - On `full` and `ultra`, use the game's partners, turns, walking companions and street scenes for gaze and gestures. Both listeners turn towards a third speaker. Companions use smaller gestures on the move. A walker carrying a bag can greet a friend with the free hand. Align a high five only when both people are in reach and facing each other. Yield to traffic and existing poses. Brow and jaw timing is an estimate. The layer reads no dialogue text or audio and changes no decisions or saves.
   - During a street scene, time the jaw to the latest line even while pointing or bowing. The listener can acknowledge it after a short delay. This uses elapsed time even when bubbles are hidden by default or two lines overlap. A hidden line leaves the bubble text and timer alone.
   - Send `GST1` only to a local client requesting this feature with `GAI1` and `FAC1`. Outdoors on foot, process up to six people within 12 m on `full` or twelve within 24 m on `ultra`. Each record takes 24 bytes for the face alone, 216 with arms or up to 1320 with fitted fingers. `Motion.kgm` holds seven facial curves for the crowd. `Hands.kwh` adds sparse arm, hand and face data for one outfit revision. Keep the base pose and face if optional data is missing. These files stay outside the deployed browser client.
   - Market sellers and customers take turns. A seller can use both hands when free. A customer may pause to think. Lunch companions turn to the speaker. People use smaller gestures at the park or after a service. At school pickup, a child may wave once to the person waiting. Skip anyone who steps away or gets interrupted. The game supplies the group and the timing. These motions add no dialogue or transactions.
   - Estimate eye contact from both standing heights and ground levels. Limit the head turn rate when another person starts speaking. When a wave leads into a high five, solve both poses at the same stride phase and blend the rotations from shoulders to fingertips.
   - When two friends both offer their hands, align both pairs of palms, lift them slightly together and release. Avoid reaching when a hand is busy or the partner moves out of range. A listener asking for directions briefly looks where the speaker points. A departing friend can exchange waves with the person seeing them off.
   - If there is room to embrace, step closer and then back away while still facing each other. Bow if the way is blocked. On PC, stagger the two pairs of arms by height and turn the heads slightly. Both clients keep the time spent walking to a mark separate from the time for the gesture that follows.
   - When a child and guardian or two companions walk hand in hand, use the game's shared grip for both hands. The speaker gestures with the outside hand only if it is free. Release both if a walker leaves the nearby set or turns too far away.
   - When a child lets go to point at a shop window, the guardian follows the gesture. The child glances back when called and reaches towards the original spot on the glass.
   - Keep bags and canes in their assigned hands while returning a dropped phone. Each person uses a free hand for the same device. Skip the exchange if either has both hands full.
   - Three colleagues saying goodbye after a meal follow the current speaker and acknowledge the first person to leave. Walking companions steady a colleague with the nearer arm and let go on narrow paths or turns. At fitting time, estimate the clothing surface over both shoulder blades for each walk and idle pose. This uses 256 bytes per local outfit. Tuck a protruding shirt cuff inside the outer sleeve.
   - Attach the original handset during calls, directions, selfies and group photos. Transfer a single phone when both participants face one another within reach. The photographer signals with the free hand. The friends look down at the screen together afterwards. Use the same contact point when returning a lost phone. The prop contains no actual pictures or messages.
   - Prepare `Handset.khp` once per session (34,696 bytes). Send `GST2` only while a phone is visible and the local client supports both the prop and gestures. Position and orientation add 28 bytes per phone, or 56 bytes with a closeup. Keep `GST1` outside phone and full-body motions. Check scene continuity with `test:pc-detail` and palm distances, invalid data and compatibility with `test:pc-nearby`.
   - For PC clients requesting `StanceData`, use `GST3` for light and deep bows, hands resting on knees and picking up a phone. Twelve torso and leg joints add 288 bytes. A closeup adds another 384 bytes for fourteen joints including the toes and for the head basis. The phone stays at its original mark until the fingers reach it.
   - After a street incident, the game pairs witnesses on the same level at least half a metre apart, skipping anyone on a call. On `full` and `ultra`, the speaker moves their jaw and a free hand. The listener nods, glances at the scene when in view and looks back before replying. Stop both cues if either person takes a call or starts helping. No line or incident record goes to the native client.
   - On the PC, a passer can answer the original flyer offer while continuing to walk. The game decides whether to accept, wave it away or shake the head. To accept, the passer reaches toward the edge of the moving sheet with the nearer hand if it is free. The arm lowers across a high step or as the paper passes the shoulder. The promoter keeps hold of the sheet. No inventory item is created. A late walker looks down at the wrist before running. With `FlyerData`, read the original paper mesh once per session from `Flyer.khp` (39,256 bytes). Only a frame showing a leaflet needs `GST4`. A record with motion flag 9 carries the same 28 or 56 bytes of prop transforms as a phone, with a separate mesh. Other records can still carry phones or full poses.
   - A fitted wardrobe writes each affected vertex once to `KWH2`. Ordinary upper-body gestures still visit only the arm vertices. A `KWH1` outfit keeps its original arm motions. If it cannot show a full-body motion, draw the same citizen on the crowd rig for that motion.
   - During fitting, estimate resting hand clearance from the body and garment width. Inset only an intersecting waistband under a short top and keep some of the original wrist surface under the cuff. For closeups, `Neck.knk` stores the body vertices influenced by the head and their weights once per outfit. Turns and nods use the same interpolated pivot as the head. A missing file or a revision mismatch leaves the original pose intact. There are no extra bytes per frame.
   - Replay interruptions, neighbour greetings, disputes, directions and bystanders offering help with `npm run test:pc-detail`. The C++ checks in `test:pc-nearby` cover palm positions during a greeting and release, fitted outfits and invalid motion data. Use `test:pc-faces` to check continuous skin at the neck and both wrists. Keep the original skin beneath simplified collars and cuffs. Inset and wrist blending are estimates. Check hems, hand props and foot contact separately in the engine.
4. Preserve the original chunk's bay and floor. `WIN1` reads the four values sent to the live facade material, covering residential base and variation, office and retail lighting. A replay without a renderer uses the original region lookup and lighting function with regional vacancies, holidays, sunrise and sunset. These are estimates. No individual occupancy data is recorded. An older bake keeps its existing materials.
5. `ATM1` carries source precipitation density and opacity, wind, wet film, falling snow, frost, flash, dust and yellow dust. The GPU moves two particle volumes in national coordinates. These are presentation samples. The game owns the forecast, ground conditions and physics. `r.KOOP.Precipitation` controls the number of candidates (mini 6,144, full 16,384, ultra 49,152, zero disables particles). The rain and snow of `public/app-ext/precip.js` set the active density. The ground takes the browser's drying film and settled snow, not the falling amount. Indoor scenes disable particles. Outdoor overhangs and tunnels without an interior transition still need shelter occlusion.
6. District trees come from the same chunk worker. Both street and district views apply the original northern clearance and Bamseom bank corrections. Preserve position in plan, yaw and scale, then seat each root on the triangle used for display and omit submerged roots. The optional `KTF1` tile still uses 20 bytes per tree. The district layout records the surviving counts in `layout.treeCounts`, in pine, zelkova and ginkgo order. Each group shares its street model and any replacement. Missing or invalid counts preserve the all-pine appearance of older tiles. Missing or corrupt forest data leaves terrain and buildings visible. The district species represent the game’s estimate.
   - On the web and in Electron, a railway can arrive after its trees. Apply the shared clearance in `public/metro/rail-reserve.js` to visible trees and to tiles still uploading. Share the filtered positions between trunks, crowns and the distant model. Invalidate row indices and distance decisions when positions change. Add a track with a fixed camera, then turn and check that trees and shadows change together. Run `node tests/tree-stand-replay.mjs` and `node tests/tree-stands-ahead.mjs` for upload order and boundary coordinates.
7. In Development, readers opting into `MOV1` can display original service meshes. Read transforms only from known trolleybus, tram, train, cycle, level crossing and shelter roots. Select the rendered railcar via `aPart` and `iKind`. Batch the static contact wires in 200 m cells. Keep collectors, doors and wheels independent. The five nearest bicycles within 110 m are split into frame, wheels, crank and pedals at the browser shader's angles, and `ACT1` carries their riders. Both sides pick the same five pairs, so neither appears without the other. `npm run test:pc-cyclists` checks this. The browser holds only the joints of a cyclist, so `rider.mjs` builds the same person once from their look, and a bicycle appears once its rider is ready. Riders have no facial expression or moving hair yet.
   - Session-local meshes carry position, scale, vertex tint, normals and UVs. `MPT1` pairs each slot with a paint ID and linear emission from the current service. A pending panel can follow its current pose with the last available shape until the new one loads. Retire it on slot removal, rejected geometry or a service change. Publish immutable geometry only on changes. Remove it on entering a room or leaving the session.
   - `pc:atlas` calls the original painters in an isolated Chromium context, flips the canvas Y axis once and cooks the route and night maps with the mesh UVs. Install Chromium or set `CHROME_PATH` and rebuild for painted service maps. Unpainted or unsupported services keep vertex colour. `npm run test:pc-transport -- --paint --sanitize` checks every source pixel, moving parts, fallback and malformed frames.
   - Inspect `npm run pc:art -- --list` for `transport/` IDs and export the reference with `npm run pc:art -- transport/rail-express-cab`. Use the existing GLB or native art workflow. Verify the source checksum, pivot and bounds. Keep the live original if the local package is absent or does not match the current geometry. Service, fares, boarding and collision all remain under game control.
   - Emissive parts in a fitted car use the original service light times the artist's linear emission colour. A powered part stays on. With no paint block, use the scene's day and night fallback. Regional rail keeps the game's own window mask and intensity. If the same fitted mesh would need two different light states at once, render the second service with its own live original.
8. Development readers can opt into `ACT1` for visible, authored outdoor activities. Anglers, travellers, the signal officer, the park group, vendors and passengers use original meshes, facial motion and joints. Higher tiers refine rounded skater parts, preserving the roster, pace and motion. No captured photos or web contact shadows enter the feed.
   - Check the source factory, visibility and intended meshes before admitting a new activity. Admit a multipart group as a unit. Only the original running game decides whether an activity occurs. This is a live Development feature.
   - `KAM1` carries a reusable model per session. `ACT1` carries cell-relative transforms, bone matrices, morph weights and instance tints. Exercise interiors, distance, inactivity, late responses and origin changes. The background C++ builder discards outdated layouts and origins. It has no authority over gameplay or saves.
   - Adult visitors on the two skating courses keep their actual pose, proportions, palette and equipment pivots. Read each part once with `skateFittings`. A PC worker generates a fitted face, hair, jacket, gloves and boots. Gloves attach to the live forearm endpoints. Expressions reuse the portrait controls. Swap the whole outfit only when it still matches and fits the current batch.
   - `mini` keeps the source models. At close range `full` dresses up to one skater and `ultra` up to two. Different entry and exit distances prevent rapid switches. Movement, speed, collision, contacts and saves stay with the original game. These invented visitors are separate from the resident roster.
   - The web course lifts the group above painted lines and shadow decals. On `full` and `ultra`, read the surface and draw heights from `skateDeck` and align the group to the 2 cm district grid before any close outfit loads. Keep the source height if the reference is missing or would require lowering the skaters by more than 5 cm.
   - All eight optional slots of the current `KXL1` envelope are now assigned. Negotiate support before extending it. An older reader cannot accept a ninth block.
9. Use the district selector in `north-world.js` and painters in `pyongyang.js` for northern facades and lettering. The isolated cook serves the selected painters and their local imports. Changes to a re-exported helper invalidate the cook. It runs the source painters again and reuses a conversion only when both the canvas digest and the on-disk texture match. Keep different station signs distinct.
   - Set `CHROME_PATH` or install Chromium through Playwright for the offline tool. If unavailable, the preview keeps the vertex tint. No extra maps ship to the mobile web client. Run `npm run test:pc-district-paint -- --all --sanitize` for pixel data, orientation, source materials and older readers. Run `npm run test:pc-districts -- --all` to verify the buildings and the final Hamhung packet.
   - Pack a 24-bit site digest in two 12-bit components of UV1. Reject collisions at bake time. Keep UV0 intact and use the UV1 sign to distinguish reflective trim. Leave the base building visible when its material is missing. Only readers advertising bit 256 receive the four district light levels for masonry, metal, patina and glass after the original four facade rates in `WIN1`. A pinned sky changes light levels while businesses and trains keep their schedules.
10. Share the GLB material rule in `src/landmarks/glow.js`. Store linear tint and original strength with each material. Day, sunset and night multipliers and any override belong to the placement. Instance matching models with equal schedules. Release the lighting references with their tile.
    - The live PC view adds four bytes to `WIN1` only after the peer acknowledges facade rates, district lights and bit 512. Use 0 for the displayed morning or noon, 1 for sunset and 2 for night. Old peers continue receiving 16 or 32 bytes. Without a live environment, a dated replay can use the game's local sunrise and sunset.
    - Register a new GLB in the existing model table. Author an emissive colour or identify a light with `glow` in its name. An Unreal package with authored materials retains those materials. Light edits leave roads, doors and save locations unchanged.
11. Compare against the source numerically. Test old peers, missing inputs and malformed data. Include mesh and material dependencies in bake invalidation. Development rechecks models and scene inputs after the bake. If a concurrent edit interrupts verification, finish saving and run the same command again. Repeat measurements on real hardware for a release.

### Release evidence

Verify local continuity, duplicate prevention and fallback assets first. Next, build, cook, run and measure the actual engine on Mac and Ubuntu for day, night, interiors, traffic and close-ups. Capture frame times, memory and streaming pressure. Validate face animation, garment fit, seating and weather against cleared art. Implement remaining menu actions once and review both languages and input modes. Steam distribution also needs cleared rights, signing, platform access, an AppID, a clean installation and update, offline testing and safe save migrations.

## Commands

```sh
npm ci
npx playwright install chromium
npm run pc:coverage
npm run pc:source:check
npm run pc:source:check -- --profile ultra
npm run pc:dev -- --web --slot busan
npm run ue:doctor
npm run pc:dev -- --slot busan --profile mini
npm run pc:dev -- --direct --slot busan --profile full
npm run test:pc-minds
npm run test:pc-city -- --all --profile ultra
npm run test:pc-wardrobe
npm run test:pc-expression
npm run test:pc-closure
npm run test:pc-closure -- --ultra
npm run test:pc-outfit -- --all
npm run test:pc-layers -- --city --sanitize
npm run test:pc-nearby -- --sanitize
npm run test:pc-transport -- --sanitize
npm run test:pc-activities -- --sanitize
npm run test:pc-athletes -- --all --sanitize
npm run test:pc-faces -- --sanitize
npm run test:pc-windows
npm run test:pc-weather -- --sanitize
npm run test:pc-trees -- --country --sanitize
npm run pc:fit -- --animate --look 1 --level ultra --output gallery.glb
npm run pc:appearance -- --slot busan --output face.json
npm run pc:appearance -- --slot busan --input face.json
npm run pc:sync -- --target web --target unreal
npm run pc:sync -- --check --target web --target unreal
```
