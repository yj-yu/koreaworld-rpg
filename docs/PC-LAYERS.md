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

### PC 랜드마크

**한 장소에 배치 하나, 모델은 여러 단계로 관리한다.** 위치를 고칠 때는 웹 원본부터 바꾼다. PC만의 모델, 연산과 렌더링을 추가해도 게임이 읽는 장소와 저장 항목은 같다.

1. `public/data/landmarks-meta.json`에서 장소 ID를 찾는다. `public/data/world-static.json`의 위치와 지면 높이, 원본 GLB 또는 `public/landmarks/`의 조립 함수를 확인한다. 위치, 입구, 충돌, 회전과 크기는 여기서 한 번 정한다. 해수면 기준과 고정 높이는 공용 `src/landmarks/ground-reference.js`를 따른다.
2. [장소 연결 코드](../tools/pc/world/landmark-rows.mjs)가 장소 ID를 에셋 ID에 연결한다. GLB는 경로에서 확장자만 뺀다. 조립형은 `models/procedural/<장소 ID>`로 원래 빌더와 재질을 재사용한다. 여러 장소가 모델을 공유할 수 있다. PC용 위치 목록이나 같은 자리에 두 번째 건물을 만들지 않는다.
3. **기존 PC 전용 모델을 보존한다.** 예를 들어 `models/heroes/songdo-campustown-rise-a`의 상세 파일은 `out/pc/detail/models/heroes/songdo-campustown-rise-a.glb`다. [교체 모델 등록 절차](CLIENTS.md#models)에 따라 `tools/pc/variants.json`에 기본 파일의 `baseSha256`, `license`, `credit`을 넣는다. 언리얼 정적 메시는 [UE 등록 예시](../apps/unreal/README.md#art)에 따라 `tools/pc/unreal-variants.json`에 연결한다. 축, 원점, 단위, 입구와 외곽을 유지한다. 외곽 오차 한도는 좌표별 2 mm다. 원본이 바뀌면 정합성을 검토한 뒤 해시를 갱신한다.
4. PC는 **`ultra → detail → base`** 순으로 완전한 모델 한 벌을 고른다. 같은 단계의 등록된 언리얼 메시를 GLB보다 먼저 시도한다. 직접 만든 `detail`이 없고 원본 창문 배열을 읽을 수 있으면 [창틀 생성기](../tools/pc/world/landmark-art.mjs)가 원본 부품과 낮밤 텍스처를 참조하고 금속 창틀과 창턱 메시 하나만 더한다. 두께와 돌출은 시각적 추정이며 충돌에 쓰지 않는다. 판독할 수 없는 외벽은 원형을 유지한다.
   - 잠실 롯데월드타워는 [원본 유리면](../tools/pc/world/tower-art.mjs)에서 삼각형 두 개씩 짝을 찾아 로비 창틀, 경사진 차양 이음새와 문철물을 한 메시로 더한다. 양쪽 지면 높이와 손잡이 접점을 원본에서 읽는다. 접점이 없으면 받침과 고정쇠를 건너뛴다. 금속 단면과 나사 홈은 시각적 추정이다. `npm run test:pc-world`로 양쪽 출입구, 삼각형 순서 변경, 손상된 그림 대응을 확인한다.
   - 같은 원본 `Jamsil_Curtain`의 두 1024 그림과 법선, 재질 지도가 모두 첫 번째 UV를 그대로 쓸 때만 `lobby` 표시를 넣는다. 언리얼 시네마틱에서는 원본 비교를 끄고 문과 유리벽 앞을 좌우로 걸어본다. 창틀과 문턱은 고정되고 그 안쪽만 시점에 반응해야 한다. 바닥 반사와 벽의 깊이는 추정치다. 원본 조명 시간과 반사 재질을 유지한다.
5. 실행 중 파일이 없거나 일부 부품을 불러오지 못하면 다음 단계로 내려간다. 제작 검사에서 해시, 권리나 외곽이 맞지 않으면 해당 파일을 고치거나 선택 폴더 밖으로 옮기고 다시 준비한다. 기본 모델을 삭제하거나 생성된 `World.json`을 편집하지 않는다.

저장소 루트에서 같은 장소를 비교한다. `--place`에는 17개 지역 별칭과 웹 장소 ID를 쓸 수 있다. 아래 명령은 임시 이동 세션을 열어 원본 도로 근처에서 시작한다. `--base`는 선택 레이어도 끄므로 모델과 동선 확인에 쓴다. 날씨와 시각을 고정하고 가까이에서 창틀, 출입구와 지면을 확인한 뒤 밤에 창문 불빛도 비교한다.

```sh
npm run pc:dev -- --direct --place songdo-campustown-rise-a --at 2026-09-12T18:00:00+09:00 --graphics cinematic
npm run pc:dev -- --direct --place songdo-campustown-rise-a --at 2026-09-12T18:00:00+09:00 --graphics cinematic --base
```

평소 플레이는 `npm run pc:dev -- --graphics cinematic`으로 원본 게임과 언리얼을 함께 연다. `--profile auto`가 PC 연산 기본값이다. `--profile ultra`로 직접 높이거나 `--profile shared`로 원래 처리량과 비교한다. `--graphics cinematic`은 그래픽만 높인다. [실행 설정](../apps/unreal/README.md#실사-표현-비교)에서 연산 단계와 화면 품질을 구분한다.

PC 변경은 `npm run test:pc-world`로 연결과 기본형을 확인한다. 특정 장소의 이동 검사는 `npm run test:pc-player -- songdo-campustown-rise-a`처럼 한 곳만 지정한다. 전국 입력을 갱신할 때는 `npm run pc:sync -- --target unreal`을 쓰고, 갱신 여부만 보려면 끝에 `--check`를 붙인다. `Landmark placements`의 두 수는 전국 입력에서 같아야 한다. 등록 수와 모델 수, 17개 표본 수는 서로 다른 값이다. 실제 엔진의 화질과 프레임 시간은 별도로 확인한다.

### 바뀐 장소 검사

건물 모델, 위치, 지면 기준, 크기, 조명이 바뀌면 `pc:impact`의 장소 목록을 확인한다. `assets.sites`는 웹의 장소 정보와 PC 배치 값을 함께 기록한 지문이다. 모형이나 공용 이미지를 고치면 이를 쓰는 모든 장소를 방문한다. 이전 기록에 지문이 없으면 파일 변경만 찾을 수 있다. 이때 위치를 고친 곳은 `--id`로 지정한다. 서울 지형 타일을 수정하면 그곳의 높이를 참조하는 건물을 다시 확인한다. 전국 지형은 `--id`로 고른다.

1. 원본을 수정하기 전에 만든 기록을 유지한 채 `npm run pc:sync -- --target unreal`을 실행한다.
2. `npm run pc:art:check -- --all`은 전체 배치와 기본 모델의 변환 기록, 메시 및 텍스처 파일을 검사한다.
3. `npm run pc:art:check -- --visit`으로 변경된 장소를 실제 게임에서 방문한다. 다른 기준을 쓴다면 같은 명령에 `--from 경로`를 추가한다. 삭제한 장소는 배치 파일에서 사라졌는지 확인한다.
4. 특정 장소를 다시 볼 때는 `npm run pc:art:check -- --id busan-nurimaru --id goyang-ikneung --id gangnam-crossing --visit`처럼 ID를 나열한다. 강남역은 건물 본체가 화면에 준비된 뒤 외벽을 그리는 경우도 확인할 수 있다. 방문은 임시 브라우저에서만 진행한다.

입구 높이는 `src/landmarks/ground-reference.js`에서 계산한다. 모델 중심에서 세계 좌표 X와 Z로 이동한 지점의 지면을 읽고, 모델 안 입구의 높이를 뺀 다음 원래 높이 보정을 적용한다. 지면이 준비되지 않으면 원본 고도를 유지한다. 경사에 맞춘 성벽과 떠 있는 물체의 기존 규칙도 유지한다. 낮, 노을, 밤에 카메라로 전송된 메시와 발광 강도를 확인한다. 이 검사는 가림, 그림자, 고해상도 교체 모델의 품질이나 언리얼 프레임 시간을 판정하지 않는다.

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

독립 실행의 `ChunkCollider`에는 현재 세션의 지형 조회 함수를 넘깁니다. 한강과 낙산공원에서는 `sampleTerrainTile`로 렌더링과 같은 1m 삼각형을 먼저 읽습니다. 그 밖에서는 기존 지형을 씁니다. `node tests/pc-bridge-contact.mjs`로 교량과 산책로, 시민의 발밑을 확인합니다. 인도에서 흙길로 옮겨 가는 시민, 도로 분류와 머리 위 여유 공간에 같은 상세 지형을 씁니다. `npm run test:pc-city -- --place gyeongnam`은 통영에서 뛰는 시민의 높이를 PC로 보내는 프레임에서 검사합니다. 세종은 기본 검사에서 대통령기록관의 보행을 확인하고, 시민의 생각도 확인하는 프로필에서는 어진동 정부청사 앞을 방문합니다. 해수면 기준으로 제작한 교량과 해안 지형에는 땅의 높이를 다시 더하지 않습니다.

`shared`는 기준 실행이다. `mini`, `full`, `ultra`는 시민 활동 한도, 일반 차량 수, 길 찾기 시간과 예측 거리를 단계별로 늘린다. 한도는 실제 인원과 다르다. 길과 일과가 허용해야 사람이 나타난다. 결과에 영향을 주는 변경을 검증할 때는 기본값과 확대된 표본을 구분해 기록한다. 버스와 긴급 차량, 배송 같은 서비스 공급량은 그대로다. 고속 이동이나 복층 도로에서 보행자의 좌표가 갑자기 달라지면 이전 속도를 버린다.

`mind-channel.mjs`는 근처 시민을 가까운 순서로 12명, 32명, 72명까지 표본에 담는다. 기존 `research/seoulsim/society`의 기억, 중요도, 성찰, 요약과 추론 대기열을 별도 스레드에서 실행한다. 여유가 없으면 다음 표본을 기다린다. 게임 틱은 답을 기다리지 않는다. 지나가는 길, 일과, 실제 만남과 날씨가 관찰 대상이다. 개인 대화, 계정, 좌표와 지갑은 모델 입력에서 제외한다. 조종 중인 몸도 관찰 대상에서 뺀다.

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
2. 구형 연결로 먼저 시작한다. 현재 세션의 `KXA1` 응답이 명시한 기능만 `KXL1`에 붙인다. 첫 항목은 항상 원본 `KWF4`다. 모르는 블록은 건너뛰고 길이가 잘못되거나 중복된 블록은 거절한다. 추가 정보가 없으면 원래 프레임만 보낸다. 웹 배포와 계정 저장에는 이 파일이 없다.
   - 양쪽 실행기는 같은 커밋으로 준비한다. 가방과 휴대폰 화면은 공용 비트 21, 22를 쓴다. 언리얼의 보도, 실내 경기장, 관중 시점, 마당은 27번부터 30번을 쓴다. 이전 개발판에서 관중 시점을 23번으로 알리던 응답은 가방과 화면으로 해석하지 않는다. 비트를 더할 때는 `test:pc-weather`로 송수신 조합을 확인한다.
   - 북부 길가의 고정 구조물은 [원본 등록부](../public/app-ext/north-world.js)의 `streetDisplays`에서 읽는다. [대상 모듈](../tools/pc/world/display-sites.mjs)을 추가하기 전에 움직임, 계절 교체, 다른 장소와 함께 그릴 때의 차이를 확인한다. 지면 표본을 쓰면 지형 의존성도 등록한다. 좌표, 이름표 그림, 가게 배치나 충돌 판정을 PC 코드에 옮겨 적지 않는다. `watch`, `frame`이나 다른 실시간 제어가 있는 장소는 고정형으로 내보낼 수 없다.
   - Chromium이 있는 변환 환경에서는 [원본 생성기](../tools/pc/world/display-models.mjs)를 장소별로 실행한다. `exhibits/<이름>/<순번>`의 `display` 값은 동쪽과 남쪽 타일 번호, 그 타일의 북쪽, 동쪽, 위쪽 거리(cm)다. 거리 단계에서 한 번만 인스턴스를 붙인다. 기존 전용 모델과 기본형 선택, 원점 이동, 퇴장 시 정리를 그대로 쓴다. `npm run test:pc-district-paint -- --all`로 전수 확인한다. 에디터에서는 개성 표지와 중앙분리대, 해주 호텔 계단, 비파 선착장, 내륙과 해안 포스터를 기본형과 전용 모델로 각각 확인한다.
   - 서울 간판은 [거리 등록부](../public/props-ext/street-areas-list.js)의 `BOARDS`와 [원본 배치, 글자 생성기](../src/signs.js)를 따른다. [변환기](../tools/pc/world/board-plan.mjs)가 해당 거리와 닿는 500 m 칸의 일반 간판과 거리별 채색을 같이 읽는다. 새 거리는 웹에 먼저 등록한다. 전국 모든 점포가 대상인 것은 아니다. 점포 원장, 영업, 상호는 웹에 둔다.
   - Chromium이 있으면 `exhibits/seoul-<동쪽>-<남쪽>/0` 한 칸을 메시 하나로 만든다. 예를 들어 `p7-n3`은 (7, -3)이고, 칸 중앙을 1 km 타일 (3, -2)에 붙인다. 지형 높이와 출입구를 다시 계산하지 않는다. UV0은 글자, UV1은 발광 코드와 노후도, 에디터에서 만든 UV2는 칠의 미터 좌표와 점등 위상이다. 4096 정사각형 한두 장을 세로로 모은 8비트 마스크를 공유한다. 글꼴이 가득 차면 웹과 글자 간격이 달라질 수 있다.
   - 언리얼 빌드는 [웹 셰이더](../data/shaders/streamer-shaders/lettering.1.glsl)를 함께 읽는다. 독립 프로젝트에는 같은 소스를 넣는다. `Unreal/StreetInputs.json`은 변환 캐시다. 입력이나 셰이더가 바뀌면 다시 준비한다. 시네마틱에서 가까이 갈 때 칠의 마모, 가장자리, 비와 눈을 살리고 멀어지면 기본 글자만 남긴다. 원본의 얇은 면끼리 그림자를 주고받지 않는다. `npm run test:pc-district-paint -- --all`로 원본을 검사하고 에디터에서는 보문과 언주에서 낮과 밤, 비, 타일 이탈과 재방문을 비교한다.
   - 해주 태봉각은 [원본](../public/app-ext/north-taebong.js)의 기왓등과 마루 폭을 읽어 [기와](../tools/pc/world/pavilion.mjs)를 덧댄다. 겹침, 둥근 단면과 마모는 추정이다. 끝 테두리를 열어 연꽃 그림은 그대로 보인다. 전용 모델이 있으면 우선 사용하고, 기와를 읽지 못하면 원본 전체가 남는다. 처마 밑과 지붕 위에서 같은 시점으로 두 단계를 비교한다.
   - 방풍림은 시네마틱에서 현재 관람 기능과 24번 비트를 함께 요청할 때만 `WBR1`으로 받는다. 이전 관람판의 24번 요청은 계속 마당을 뜻한다. `public/app-ext/north-windbreaks.js`에서 위치와 경사, 가지와 밑동의 계절 그림을 가져온다. 충돌, 길 비우기, 계절 선택과 제거는 원본이 결정한다. 노변 60그루, 들판 66그루까지이며 행마다 60바이트다. 그림이 없거나 내부 보기, 비행, 별도 장면으로 넘어가면 비운다.
   - 방풍림을 확인할 때는 흰칠한 가로수와 들판 나무가 다른지, 언덕의 뿌리가 땅에서 뜨지 않는지 살핀다. 같은 구역에서 계절만 바꾸면 줄기 위치는 같아야 한다. 겨울에는 잎이 지고 가지가 남는다. 새 그림은 공용 그리기 함수로 만들고 `node tools/pc/world/test-stops.mjs --art`로 확인한다.
   - 상점은 언리얼의 26번 비트 `SHP1`을 쓴다. `public/props/shop-fronts.js`가 영업시간, 계단 높이, 다른 물체와의 간격, 문 회전까지 반영한 뒤의 행렬과 색을 읽는다. 이름, 주인 정보, 임대 규칙은 보내지 않는다. 0번 묶음에서 깊이가 음수인 문만 분리한다. 원래 3번에 있는 오토바이는 제외한다.
   - 실외 80m 안에서 최대 128개를 고른다. 경계에서 기존 소품을 우선하고 시점을 돌려도 선택을 유지한다. 각 소품은 60바이트이며 위치, 방향, 크기, 색과 영업 조명을 담는다. 상태가 같으면 직전 블록을 재사용한다. 프레임 유실 뒤에도 다음 파일 하나로 복원할 수 있어야 한다.
   - `fixtures/shop-*`는 다른 소품과 같은 우선순위로 등록한다. 전용 패키지나 GLB의 재질은 그대로 쓴다. 생성한 모델만 `shopFinish`로 지정하고, 셔터와 문이 움직여도 금속 결, 빗방울, 눈이 고정되도록 모델 좌표를 사용한다. `test:pc-stops`에서 개폐, 야간 조명, 범위 제한, 대체 모델, 손상된 행을 검사한다.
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
   - 보호자와 아이 또는 일행이 손을 잡고 걸을 때, 게임이 정한 두 사람의 손을 같은 지점으로 모은다. 대화 중에는 바깥 손이 비어 있을 때만 그 손으로 말에 맞춰 몸짓한다. 한 명이 근접 범위를 벗어나거나 방향이 너무 벌어지면 함께 손을 놓는다. 인원 제한에 걸리면 직전 장면에서 동작을 보낸 사람을 거리 20 cm 차이까지 우선한다(추정). 반경 밖으로 나가면 바로 제외한다. 인원 제한으로 손잡기가 빠지면 다시 두 사람을 표시할 때 천천히 손을 모은다.
   - 손을 잡고 걷는 아이가 보호자를 올려다보면 보호자가 조금 늦게 눈높이를 맞춘다. 서로 돌아볼 때만 키와 지면 차이에 맞춰 고개를 기울인다. 횡단보도나 경고에 주의를 돌릴 때는 멈춘다. 보폭이 벌어지면 아이의 팔이 닿는 범위에서 맞잡은 손을 조금 들어 올린다.
   - 가게 앞에서 아이가 손을 놓고 진열창을 가리키면 보호자가 그쪽을 본다. 보호자가 손짓해 부르면 아이가 잠시 돌아본다. 아이가 창에 손을 댈 때는 원래 동작의 목표 지점을 쓴다.
   - 아이나 어르신이 길을 잃었을 때 도와주는 사람은 보도에 설 자리가 있어야 다가간다. 아이를 기다리던 보호자가 돌아오면 서로 멈춰 마주 본 뒤 보호자가 아이 눈높이에 맞춰 몸을 낮춘다. 양손을 쓸 수 없으면 고개를 끄덕인다. PC는 같은 장면의 발화 시점만 읽어 입을 움직인다. 대사와 사건 기록은 보내지 않는다.
   - 떨어진 휴대폰을 돌려줄 때 가방이나 지팡이를 든 손은 그대로 둔다. 각자 빈손으로 하나의 휴대폰을 주고받는다. 한 사람이라도 두 손이 모두 차 있으면 전달 동작을 생략한다.
   - 식사 후 헤어지는 세 사람은 말하는 동료를 따라 시선을 옮기고 먼저 떠난 동료에게 한 번 더 인사한다. 동료를 부축할 때는 안쪽 팔로 등을 받친다. 길이 좁아지거나 방향이 달라지면 손을 놓는다. 근접 모델은 옷을 맞출 때 보행과 대기 자세마다 등 양쪽의 옷 표면을 추정한다. 이 값은 옷 한 벌당 256바이트이며 로컬에서만 사용한다. 겉옷 소매 밖으로 셔츠가 나오면 안쪽에 맞춘다.
   - 거리에서 대화를 마친 두 사람이 간식을 나눌 때 원본의 14초가 끝나는 시각은 같다. 먼저 먹는 사람과 뒤따라 먹는 사람의 손만 시차를 둔다. `sharedMeal.foodTime`은 음식이 입으로 가는 동작의 시간이다. 마스크를 썼으면 간식을 내리고, 물건을 든 손은 그대로 둔다. PC는 기존 몸짓 한도에 여유가 있을 때만 `snack`을 보낸다. 같은 자리의 두 사람이 모두 보일 때 한입 먹고 상대를 잠시 바라본다. 새 대화나 구매는 만들지 않는다.
   - 길 찾기, 통화, 셀카와 사진 부탁 장면에서 원본 휴대폰을 손에 맞춘다. 두 사람이 마주 보고 팔이 닿으면 한 기기를 빌려주고 돌려받는다. 촬영자는 빈손으로 엄지를 들고, 두 친구는 촬영 뒤 화면을 내려다본다. 떨어뜨린 휴대폰을 주인에게 돌려줄 때도 두 손의 위치를 맞춘다. 원본 소품에는 실제 사진이나 메시지가 없다.
   - `Handset.khp`는 세션마다 한 번 준비하는 34,696바이트짜리 모형이다. 이 모형과 몸짓을 모두 지원하는 로컬 클라이언트에만 기기가 보이는 동안 `GST2`를 보낸다. 기기 하나당 위치와 회전에 28바이트, 근접 모델까지 있으면 56바이트가 추가된다. 기기와 전신 동작이 없을 때는 `GST1`을 그대로 쓴다. `test:pc-detail`로 장면 순서를, `test:pc-nearby`로 양손과 기기의 거리, 잘못된 데이터 거부, 구버전 호환을 검사한다.
   - `StanceData`를 요청한 PC에서는 목례와 깊은 인사, 무릎에 손을 얹고 쉬기, 아이 앞에서 몸 낮추기, 떨어진 휴대폰 줍기, 쓰러짐과 구조 동작에 `GST3`을 쓴다. 몸통과 다리 12관절에 288바이트가 추가된다. 근접 모델은 발가락을 포함한 14관절과 머리 기준 좌표에 384바이트가 더 든다. 휴대폰은 원래 위치에 놓여 있다가 손이 닿은 뒤에만 따라 올라온다.
   - `full`과 `ultra`는 거리에서 실제 사건을 목격한 사람의 행동을 따른다. 손이 비면 신고할 수 있다. 돕는 사람은 같은 환자가 보이는 동안에만 몸을 낮추고, 대원이 오면 일어나 물러선다. 환자는 일반 군중 모델을 사용한다. 기존 `GST3`과 한 화면에 6명 또는 12명인 동작 한도를 유지한다. 대사, 사건 내용, 시민의 신원은 전송하지 않는다.
   - 서 있는 행인이 앞으로 지나가도 이미 누워 있는 사람에게 먼저 자리를 배정한다. 몸이 뒤로 기울면서 눈을 감고, 누웠을 때는 의상까지 변형한 가장 낮은 점을 바닥이나 들것에 맞춘다. 옮기다 멈추면 그때의 팔 위치에서부터 다시 내린다. 게임의 위치와 충돌 높이는 유지한다. `test:pc-nearby`에서 두께가 다른 세 가지 복장과 전신 자세를 지원하지 않는 클라이언트도 확인한다.
   - 보행자가 밀려 넘어지면 앞으로는 두 손과 무릎으로, 뒤로는 엉덩이와 손바닥으로 몸을 받친다. 플레이어가 손을 내밀면 해당 NPC가 가까운 쪽 팔을 뻗는다. 손이 닿은 뒤 일어서고, 도중에 취소해도 손을 내려 바닥을 다시 짚는다. `GST3`에는 팔과 하체 자세만 싣는다. 손을 맞대는 좌표는 로컬 계산에만 쓴다.
   - 이미 준비된 근접 복장은 같은 시민이 넘어져도 해당 프레임에 전신 자세가 있으면 유지할 수 있다. 누운 동안 새 옷을 만들지 않는다. 인물이나 옷이 바뀌거나 전신 자세가 사라지면 일반 군중을 먼저 표시한다. 가까운 옷도 자세를 적용한 뒤 가장 낮은 정점을 읽어 머리와 몸의 높이를 함께 맞춘다. 충돌 높이와 저장 정보는 그대로다.
   - 사건을 목격한 사람은 통화 중인 사람과 다른 층에 있는 사람을 건너뛰고, 반 미터 이상 떨어진 가까운 상대와 대화한다. PC의 `full`과 `ultra`에서는 말하는 차례에 맞춰 입과 빈손을 움직인다. 상대는 고개를 끄덕이고, 시야 안에 있는 현장을 잠깐 살핀 뒤 다시 상대를 본다. 통화나 구조가 시작되면 대화 동작을 멈춘다. 대사와 사건 정보는 전송하지 않는다.
   - 세 번째 사람이 같은 층에서 대화 자리에 도착하면 앞선 문답이 끝난 뒤 아는 사람과 인사를 주고받는다. 도중에 떠나면 인사와 답을 모두 취소한다. PC의 `full`과 `ultra`에서는 가족과 친구에게 작게 손을 흔들고 동료와 이웃에게 목례한다. 짐을 든 손은 그대로 둔다.
   - 동행은 걸음 속도를 맞추고 갈림길에서 둘 다 갈 수 있는 길을 고른다. 건널목 신호는 각자 확인한다. 휴대폰을 내리거나 통화를 마친 뒤 번갈아 말을 건다. 다른 화제가 남아 있으면 같은 질문을 반복하지 않는다. 헤어지면 남은 답변을 거두고 다시 다른 사람을 만날 수 있다. PC의 `full`과 `ultra`에서는 두 보행자가 서로 길을 비켜 줄 때만 잠시 눈길을 주고받는다. 상대가 더 많이 비켜 주면 살짝 고개를 숙이기도 한다.
   - PC에서는 행인이 걸음을 멈추지 않고 전단지를 받거나, 손을 저어 사양하거나, 고개를 젓는다. 받는 시늉을 할 때는 전단지 쪽 손이 비어 있으면 종이 끝에 손을 뻗었다가 거둔다. 높이 차가 큰 계단에서나 전단지가 어깨 뒤로 지나가면 팔을 내린다. 종이는 나눠 주는 사람의 손에 남으며 가방에 새 물건을 만들지 않는다. 지각한 시민은 뛰기 전에 손목을 내려다본다. `FlyerData`가 있으면 게임의 전단지 원본을 `Flyer.khp`에서 세션마다 한 번 읽는다(39,256바이트). 종이가 보이는 프레임에만 `GST4`를 보낸다. 동작 플래그 9는 휴대폰과 같은 28 또는 56바이트 위치와 회전 정보를 쓰며 모형은 다르다. 다른 행인은 같은 프레임에서 휴대폰과 전신 자세를 계속 쓸 수 있다.
   - 명동 노점에서는 같은 가판대의 손님과 상인이 서로를 볼 때 주문하고 답한다. 게임에서 손님이 실제로 꼬치를 받은 뒤 멈춰 서 있는 동안에만 빈손으로 쥔다. 마스크를 쓴 사람은 꼬치를 들어 올리지 않는다. 플레이어와 대화하거나 우산을 쓸 때는 양보한다. 가판대 번호, 이름과 대사는 PC로 보내지 않는다.
   - `SkewerData`(262144)를 지원하면 세션마다 한 번 `Skewer.khp`에서 기존 꼬치 모형을 읽는다. 총 10,320바이트로 `KSK1` 다음에 세션 번호, 정점 수, 인덱스 수를 리틀 엔디언 32비트로 둔다. 그 뒤에는 휴대폰과 같은 형식으로 정점 278개와 인덱스 1,260개가 온다. 꼬치가 보이는 프레임만 `GST5`를 쓴다. 동작 플래그 17은 팔과 소품 변환 28바이트(근접 모델까지 있으면 56바이트)를 뜻한다. 이전 클라이언트나 모형을 읽지 못한 경우에는 먹는 동작과 꼬치를 함께 생략한다.
   - `UmbrellaData`(524288)를 지원하는 PC는 세션마다 `Umbrella.khp`(64,420바이트)를 한 번 읽는다. `KUM1` 뒤에는 휴대폰과 같은 형식으로 세션 번호, 정점 수, 인덱스 수, 정점 1,704개와 인덱스 8,346개가 온다. 게임에 실제로 있는 손잡이를 따라 혼자 쓰거나 둘이 함께 쓰고 접는 동작을 표시한다. 동행자가 처음 우산 아래에 들어오면 두 사람이 걸음을 이어가며 한 번씩 눈인사를 나눈다. 대화하거나 횡단할 때는 생략한다. 대화와 인사를 먼저 배정하고 남은 몸짓 수 안에서만 우산을 보낸다. 우산을 다루는 동안 `GST6`을 쓴다. 동작 플래그 65는 우산을 펼치기 전과 접은 뒤의 팔 동작만 보낸다. 동작 플래그 33은 팔과 소품 변환 28바이트(근접 모델까지 있으면 56바이트) 뒤에 가로 배율(32비트 실수), 선형 RGB 각 1바이트, 예약 1바이트(0)가 온다. 지원하지 않거나 모형을 읽지 못하면 원래 보행을 유지한다.
   - `CupData`(1048576)는 같은 세션의 `Cup.khp`(`KCP1`, 16,168바이트)와 `Iced.khp`(`KIC1`, 39,704바이트)를 모두 읽었을 때 켠다. 두 모형은 휴대폰과 같은 형식이다. 차가운 음료의 투명한 겉벽은 한 번에 그릴 수 있도록 위쪽 테두리만 불투명하게 근사한다. 컵이 있는 프레임에서는 `GST7`에 다른 사람의 몸짓도 함께 넣는다. 동작 번호 129는 뚜껑이 있는 컵, 257은 빨대가 있는 컵이다. 팔 동작 뒤에 위치와 회전 28바이트를 덧붙이고 근접 의상이 있으면 해당 의상용 28바이트를 한 번 더 붙인다. 원래 손에 음료가 있는 사람만 왼손에 컵을 들고 오른손으로 인사하거나 대답할 수 있다. 4.2초가 필요한 한 모금은 걸음을 멈추고 대화가 쉴 때만 시작한다. 컵을 지원하지 않는 이전 버전에는 원래 인사와 표정만 보낸다.
   - 통화할지 화면을 볼지는 보행 상태를 따른다. 한 손에서 두 자세를 바꿀 때 기존 0.4초 전환을 쓰고, 통화 중에는 머리가 회전하고 숙여질 때 수화기도 따라간다. 왼손에 컵이 있으면 마시기를 기다리고 오른손에만 휴대폰을 든다. 두 소품을 모두 지원하면 `GST7`에서 131(뚜껑) 또는 259(빨대)를 쓴다. 일반 체형의 컵과 휴대폰 순으로 28바이트씩 넣고 근접 의상이 있으면 같은 순서를 반복한다. 한 종류만 지원하는 PC에는 그 소품과 가능한 동작만 보낸다. 양손을 써도 한 사람의 기록은 하나다.
   - PC 근거리 보행자는 원래 오른손에 든 서류 가방, 갈색 손가방, 천 가방, 자주색 손가방을 순서대로 1부터 4로 표시한다. 지팡이와 등짐은 제외한다. 기존 왼손 우산, 전화기나 음료를 유지하고, 빈자리에 새로 추가하는 사람은 full 8m 안 2명, ultra 14m 안 4명이 상한이다. 전체 6명과 12명 제한은 그대로다. 걸을 때 손잡이에서 살짝 흔들리는 정도는 추정치다.
   - `BagData`(2097152)는 현재 세션의 `Case.khp`(`KBC1`), `Handbag.khp`(`KBH1`), `Tote.khp`(`KBT1`), `Plum.khp`(`KBP1`)를 모두 읽은 뒤에만 알린다. 합계 89,772바이트다. `GST8`은 기존 동작 값 1, 3, 33, 129, 257에 가방 번호의 512배를 더한다. 각 체형마다 기존 소품 뒤에 가방 자세 28바이트를 붙인다. 우산의 색과 폭은 모든 자세 뒤에 둔다. 우산을 접거나 왼손으로 길을 가리킬 때도 가방은 오른손에 유지한다. 빈손으로 손짓할 때는 동작 값 1을 쓰며 전화기 자세를 추가하지 않는다. 다른 손까지 빌려야 할 때는 가방을 추가하지 않는다. 이전 클라이언트에는 가방을 보내지 않는다.
   - `ScreenData`(4194304)는 이 세션의 전화기와 근거리 동작이 준비된 뒤에 쓴다. 행인이 실제로 멈춰 화면을 읽거나 그 동작을 마칠 때만 `GST9`을 쓴다. 현재 자세나 아직 섞이는 이전 자세 중 하나는 20~23행이어야 하고, 다른 자세에는 정지와 걷기만 허용한다. 전화기 동작 값 3에 4096을 더한다. 반대 손에 가방이 있으면 위의 가방 번호도 같은 방식으로 더한다. 원래 전화기와 가방 자세를 재사용한다. 통화에서 화면 보기로 넘어가는 도중 걷기 시작하면 같은 손이 계속 내려간다. 자세 전환이 끝난 뒤에는 기존 동작 값을 사용한다.
   - 근접 의상은 한 번 입을 때 `KWH2`에 필요한 관절 가중치를 정점마다 한 번씩 담는다. 평소에는 팔에 연결된 정점만 갱신한다. `KWH1` 의상은 기존 팔 동작을 유지하며, 전신 동작을 표시할 수 없을 때는 같은 시민의 기본 모델로 이어 간다.
   - 옷을 준비할 때 양손과 허리 사이의 여유를 체형과 옷 너비로 추정한다. 바지와 짧은 상의가 교차하면 허리만 안으로 넣고, 손목에는 소매로 가린 원래 표면 일부를 남긴다. 근접 모델의 `Neck.knk`에는 머리뼈의 영향을 받는 몸 쪽 정점 번호와 가중치를 옷마다 한 번 저장한다. 고개를 돌리고 끄덕일 때 보간한 머리 중심을 함께 쓰며, 파일이 없거나 옷 세대가 다르면 원래 자세를 쓴다. 프레임 자료는 늘지 않는다.
   - `npm run test:pc-detail`로 말 끼어들기, 이웃 인사, 다툼, 길 안내와 도움 장면을 재생한다. `test:pc-nearby`는 C++에서 인사 전후의 손 위치, 근접 의상과 잘못된 동작 데이터를 검사한다. `test:pc-faces`는 군중 모델의 목과 양쪽 손목이 이어지는지 검사한다. 단순화한 옷깃과 소매 안에는 원본 피부를 남긴다. 옷 안으로 들어가는 깊이와 손목의 굽힘 비율은 추정치다. 실제 엔진에서 옷자락, 손에 든 소품과 발의 접지는 별도로 확인한다.
4. 창 위치는 원래 청크의 가로 칸과 층을 보존한다. `WIN1`은 게임이 창 재질에 보낸 네 값(주거 기본값과 편차, 업무 및 상업 점등률)을 그대로 읽는다. 렌더러 없이 재생할 때는 원래 지역 판정과 시도별 공실률, 공휴일과 현지 일출, 일몰을 점등 함수에 넣는다. 추정치이며 실제 점유 기록은 없다. 새로 변환한 창 재질이 없으면 기존 재질로 돌아간다.
5. `ATM1`은 원본 날씨의 강수 밀도와 밝기, 바람, 남은 물기, 내리는 눈과 서리, 번개, 먼지와 황사 여부만 보낸다. 비와 눈의 위치는 GPU에서 계산한다. 카메라가 이동해도 가까운 입자와 먼 입자는 전국 좌표에 남는다. 실제 기상 관측이나 물리 계산을 추가하지 않는다. `r.KOOP.Precipitation`은 0으로 끌 수 있다. mini 6,144개, full 16,384개, ultra 49,152개가 입자 후보이며 실제 양은 원본이 정한다. 날씨만으로는 비가 오는 실외와 지붕 아래를 구별할 수 없다. 실내 전환이 없는 처마와 터널은 별도 가림 검사가 필요하다.
6. 중거리 숲은 원본 청크에 남은 나무만 사용한다. 밤섬의 낮은 둔치와 북부 도로 보정은 거리별로 같은 규칙을 적용한다. 지형을 단순화하면 뿌리가 뜰 수 있어, 수평 위치와 회전, 크기를 유지하고 실제 표시할 삼각형에서 높이를 다시 구한다. 물에 잠긴 뿌리는 제외한다. `KTF1`은 나무 한 그루당 기존 20바이트로 배치를 전달한다. 지구 타일의 `layout.treeCounts`는 물에 잠긴 나무를 뺀 뒤 소나무, 느티나무, 은행나무 순서로 개수를 기록한다. 가까이에서 보던 수종별 교체 모델을 그대로 쓴다. 개수 정보가 없거나 잘못된 예전 타일은 모두 소나무로 표시한다. 나무 파일이 없거나 잘못되어도 지형과 건물은 계속 보인다. 중거리 수종은 원본 표현을 따르며 실제 수목 조사는 아니다.
7. 개발 연결이 `MOV1`을 요청하면 노선, 운행 시각과 정차는 계속 원본이 정한다. 전차, 무궤도전차, 열차, 자전거, 건널목과 정류장의 허용된 모델에서만 현재 차량과 부품 위치를 읽는다. 웹의 통합 열차 모델에서는 `aPart`와 `iKind`로 실제 보이는 객차를 고른다. 정적인 가선은 지지대와 함께 200 m 단위로 묶고 문, 타이어와 집전기는 따로 움직인다. 자전거는 110 m 안의 가까운 다섯 대를 바퀴, 크랭크, 페달로 나눠 웹 셰이더와 같은 각도로 돌리고, 탄 사람은 `ACT1`로 보낸다. 자전거나 사람만 따로 나타나지 않게 두 쪽이 같은 다섯 쌍을 고른다. `npm run test:pc-cyclists`로 확인한다. 자전거 탄 사람은 브라우저에 관절만 있으므로 `rider.mjs`가 같은 외모로 몸을 한 번 만들고, 몸이 준비된 자전거만 보인다. 얼굴 표정과 머리카락 흔들림은 아직 없다.
   - 기본 모델에는 차량과 부품의 위치, 크기, 색, 법선과 UV가 있다. `MPT1`으로 부품별 도색 ID와 원본이 계산한 실내 조명의 선형 RGB 값을 보낸다. 차량이 바뀌면 이전 요청을 버리고 같은 부품의 새 형상이 준비되는 동안 직전 형상을 같은 자세로 옮긴다. 차량 모양이 바뀔 때만 세션 전용 모델을 다시 쓴다. 실내에 들어가거나 연결이 끝나면 장면에서 제거한다.
   - `pc:atlas`는 격리된 Chromium에서 원본 제작 함수로 노선판과 실내 조명을 그린다. 빌드 때만 캔버스의 세로축을 뒤집어 메시의 UV와 맞춘다. 원본과 동일한 색이 필요하면 Chromium을 설치하거나 `CHROME_PATH`를 설정한 뒤 다시 빌드한다. 도색 파일이나 해당 기능이 없는 경우에는 정점 색으로 표시한다. `npm run test:pc-transport -- --paint --sanitize`로 원본 화소, 비상 동작, 움직임과 전송을 확인한다.
   - `npm run pc:art -- --list`에서 `transport/`로 시작하는 ID를 찾는다. 예를 들어 `npm run pc:art -- transport/rail-express-cab`으로 원래 차체를 얻는다. 기존 차량처럼 GLB 또는 에디터 에셋을 등록한다. 원본 지문, 축과 크기를 검증한다. 새 차체가 등록되지 않았거나 현재 웹 원본과 맞지 않으면 같은 위치에 현재 원본을 계속 쓴다. PC 측 교체는 운행, 요금, 탑승 여부나 충돌 판정을 바꾸지 않는다.
   - 교체 차량의 발광 부품에는 원본 노선의 조명과 작가가 만든 선형 발광색을 곱한다. 상시 전원 부품은 계속 켜 둔다. 도색 정보가 없으면 기존 낮과 밤 설정을 쓴다. 지역 열차 기본형은 원래 창문 마스크와 밝기를 쓴다. 같은 교체 모델에 동시에 다른 조명이 필요하면 두 번째 노선은 자신의 실시간 원본으로 그린다.
8. 개발 연결이 `ACT1`을 요청하면 웹에서 보이는 야외 인물과 길가 소품을 표시한다. 낚시, 여행객, 신호수, 기념사진, 판매대와 승객은 원본 인물 모델과 표정, 관절을 쓴다. 빙상장과 롤러스케이트장은 같은 인원, 속도와 동작을 유지하면서 둥근 부위의 정점만 늘린다. 그림자와 사용자가 찍은 사진은 가져오지 않는다.
   - `full`과 `ultra`에서는 [길가 풀과 자갈](../public/app-ext/north-cart-verge.js), [경계석과 코스모스](../public/app-ext/north-field-edges.js)를 인물 처리 후에 읽는다. 원본이 고른 위치, 경사, 높이와 계절색을 묶음 단위로 유지한다. 출입과 충돌은 계속 게임이 처리한다. 길가 소품만 그대로 남아 있으면 직전 배치를 재사용한다. 구역 이동, 계절 변화와 실내 출입 후에는 다시 확인한다.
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
    - 언리얼 시네마틱이 25번 비트까지 요청하면 원본 `lm-roof-lights`의 현재 밝기를 36바이트 뒤에 실수 하나로 덧붙인다. 조명이 꺼지면 0을 보낸다. 원본이 준비되기 전에는 36바이트를 유지한다. 위치는 `landmarks-meta.json`의 `skyline.trim.lines`에서 가져온다. 선분에 이미 건물 각도가 반영되어 있으므로 원본과 같이 지면 보정이 끝난 위치만 더한다.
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

### PC landmarks

**Keep one placement per site and multiple art tiers.** Change the browser source first. PC rendering, simulation budgets and detailed models retain the original site and save identity.

1. Find the site ID in `public/data/landmarks-meta.json`. Follow its position and ground height in `public/data/world-static.json` and its GLB or builder in `public/landmarks/`. Set the entrance, collision, rotation and scale once. Both clients follow `src/landmarks/ground-reference.js` for fixed and sea-level heights.
2. [Site resolution](../tools/pc/world/landmark-rows.mjs) maps each site to an asset ID. Drop the GLB extension or use `models/procedural/<site ID>` for the original builder and finishes. Several sites may share a model. Never add a duplicate building or a second set of placements for PC.
3. **Keep authored PC buildings.** For example, put a refinement of `models/heroes/songdo-campustown-rise-a` at `out/pc/detail/models/heroes/songdo-campustown-rise-a.glb`. Register `baseSha256`, `license` and `credit` in `tools/pc/variants.json` following the [model workflow](CLIENTS.md#models). Register native static meshes in `tools/pc/unreal-variants.json` using the [UE example](../apps/unreal/README.md#art). Preserve axes, pivot, metre scale, entrances and bounds within 2 mm per coordinate. Review alignment before updating a changed source digest.
4. Resolve one complete model in order **`ultra → detail → base`**. At the same tier try registered UE art first, then a replacement GLB. With no authored detail, the [frame generator](../tools/pc/world/landmark-art.mjs) reads compatible window grids. It references the original parts and day and night textures and adds one mesh for metal mullions and sills. Depth and finish are visual estimates. Collision is unchanged. Unsupported facades keep their original geometry.
   - At Lotte World Tower, [pair the original glass triangles](../tools/pc/world/tower-art.mjs) to place the lobby seals, canted canopy joints and door hardware in one mesh. Use the elevations and handle contacts from each entrance. Skip bezels and patches when contacts are missing. Metal profiles and screw recesses are visual estimates. Run `npm run test:pc-world` for both sides, reordered triangles and a mismatched painting.
   - Mark `lobby` only for the original `Jamsil_Curtain` with two 1024 sheets and normal and packed finish maps on untransformed UV0. In Unreal Cinematic, disable the base comparison and walk across both entrances and a lobby bay. Keep the seals and threshold fixed while the interior follows the view. Wall and floor reflection depths are estimates. Preserve the lighting clock and reflective finish.
5. A missing runtime mesh or incomplete tier falls through to the next choice. If import rejects stale, uncredited or misaligned art, repair it or move it outside the optional pack and prepare again. Keep the base and never edit generated `World.json`.

Run the [paired commands above](#pc-랜드마크) from the repository root. In a temporary `--direct` session, `--place` accepts regional aliases and browser site IDs. Check the same street, entrance, ground contact, window grid and night lighting with and without `--base`. This switch also disables optional presentation layers. For regular play, use `npm run pc:dev -- --graphics cinematic` with the original game. PC computation defaults to `--profile auto`. Choose `ultra` for a higher simulation budget or `shared` for reference. The [graphics preset](../apps/unreal/README.md#cinematic-comparison) leaves these decisions independent.

Use `npm run test:pc-world` for focused checks and `npm run test:pc-player -- songdo-campustown-rise-a` for a single-site movement replay. Update national inputs with `npm run pc:sync -- --target unreal` or append `--check` for a read-only check. Both numbers in `Landmark placements` should match for a national build. Distinguish site count, distinct models and the 17 inspection scenes. Measure visual quality and frame times in the actual engine.

### Check changed places

Use the list in `pc:impact` when changing a model, position, ground reference, dimensions or lighting. Each digest in `assets.sites` covers source metadata and the placement exported for that site. A model or shared texture edit reaches every site that uses it. Earlier traces cover only file changes. Specify moved sites by ID in that case. A Seoul terrain tile edit also revisits sites that sample it. Select regional terrain changes by ID.

1. Keep the pre-edit trace and run `npm run pc:sync -- --target unreal`.
2. Run `npm run pc:art:check -- --all` to check every placement, the base model receipts and the referenced mesh and texture bytes.
3. Run `npm run pc:art:check -- --visit` to enter changed locations in the game. Append `--from path` when using another baseline. Removed sites must be absent from the placement file.
4. To repeat specific visits, use `npm run pc:art:check -- --id busan-nurimaru --id goyang-ikneung --id gangnam-crossing --visit`. Gangnam Station also exercises facades that wait for the underlying buildings to reach the GPU. The browser session is temporary.

The shared function in `src/landmarks/ground-reference.js` samples the entrance at its world X and Z offset and subtracts its height in the model before applying the site's vertical adjustment. Unavailable ground retains the source datum. Keep existing rules for slope-fitted walls and floating objects. Visits check camera submissions and emission at noon, sunset and night. Review occlusion, shadows, higher art tiers and Unreal frame time separately.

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

Pass the session's own terrain sampler to `ChunkCollider`. Use `sampleTerrainTile` to read the rendered metre triangles along the Han and at Naksan Park, falling back to the ordinary grid elsewhere. Run `node tests/pc-bridge-contact.mjs` for the bridge deck and foot paths under the player and other walkers. A walker leaving a pavement, road classification and overhead clearance all use the same loaded heights. `npm run test:pc-city -- --place gyeongnam` checks the height of a runner in Tongyeong in the frame sent to the native client. In Sejong the shared city sweep visits the Presidential Archives. Profiles that also check nearby thoughts visit the street by the government complex in Eojin-dong. Bridges and shorelines authored relative to sea level keep their source height, including when the tile below them contains dry land.

- `shared` runs the original settings. `mini`, `full` and `ultra` extend the active population, ordinary traffic, path planning and driver look-ahead. Service vehicle capacity stays with the original managers. A larger population can change nearby reactions. Do not assume identical frames. Record the budget used in comparisons.
- A worker selects up to 12, 32 or 72 nearby people. It uses memory, reflection, summarisation and pooled work from `research/seoulsim/society`. Samples include activities, conditions and observed meetings. The player's current body is excluded. The original city board can display these thoughts. During a face-to-face exchange “What is on your mind?” can recall a witnessed event after other dialogue rules have run. Existing promises and long-term relationships use normal game storage. The worker’s memories expire at shutdown.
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
2. Start in legacy mode. Attach only features acknowledged by the current session's `KXA1` response. `KXL1` keeps an exact `KWF4` as its first payload. Skip unknown blocks. Reject duplicate blocks and malformed lengths. With no payload, send only the original frame. The link is private to local development and never enters web delivery or account storage.
   - Launch both halves from the same commit. Bags and phone screens use shared bits 21 and 22. Unreal pavement, hall, spectator view and yards use bits 27 through 30. An older preview with spectator bit 23 must never opt into bags or screen reading by mistake. Run `test:pc-weather` when adding a bit to compare sender and reader combinations.
   - Stationary northern street models follow the original [streetDisplays registrations](../public/app-ext/north-world.js). Review motion, season changes and differences between single and grouped sites before adding a [factory](../tools/pc/world/display-sites.mjs). Register terrain reads when the painter samples the grade. Keep the locations, sign artwork, shop placement and collision rules in the game. A scene that exposes `watch`, `frame` or another live control cannot be baked as stationary.
   - With Chromium installed, the [converter](../tools/pc/world/display-models.mjs) runs the source factory for each site. The `display` fields on `exhibits/<name>/<ordinal>` are the east and south tile indices followed by local north, east and up in cm. Attach once at street level using existing native tier selection, base fallback, origin shifts and retirement. Run `npm run test:pc-district-paint -- --all` for every entry. In the editor inspect the Kaesong gantry and median, Haeju hotel stairs, Bipa pier and both inland and coastal posters with base art and any installed replacement.
   - Seoul shop signs follow `BOARDS` in the [street list](../public/props-ext/street-areas-list.js) and the original [sign layout and lettering](../src/signs.js). The [cook](../tools/pc/world/board-plan.mjs) reads ordinary signs and the local paint together for each 500 m cell touching a listed street. Register new areas on the web first. Coverage is limited to these streets. The web game owns the shop list, hours and names.
   - With Chromium installed, cook a single mesh for each `exhibits/seoul-<east>-<south>/0`. For example, the centre of cell `p7-n3` (7, -3) attaches to kilometre tile (3, -2). Preserve heights and doorways. UV0 indexes the glyphs. UV1 stores the light code and age. The editor derives UV2 for paint in metres and the lamp phase. Cells share one or two 4096 square pages stacked in one 8-bit coverage mask. Spacing may differ when the browser falls back to another font on a full page.
   - Unreal builds read the [web shader](../data/shaders/streamer-shaders/lettering.1.glsl). Standalone projects include the same sources. `Unreal/StreetInputs.json` is a cook cache. Refresh on input or shader changes. Cinematic adds surface wear, rims, rain and snow near the camera. Distant views keep the basic lettering. Avoid shadows between the thin layers. Run `npm run test:pc-district-paint -- --all`. Check Bomun and Eonju in the editor by day, at night, in rain and after leaving and returning to the tile.
   - In Haeju, the [tile layer](../tools/pc/world/pavilion.mjs) follows the courses and ridge widths of the [original Taebong Pavilion](../public/app-ext/north-taebong.js). Overlaps, roll profiles and wear are estimates. Open end rings show the original lotus painting. A replacement takes priority. If the extra tiles fail, keep the complete original. Compare the two tiers from matching viewpoints below the eaves and above the roof.
   - Windbreaks use `WBR1` only with the current viewer and bit 24 in cinematic play. Older viewer requests still use their original yard mapping. Read the two stand batches after `public/app-ext/north-windbreaks.js` places and colours them. The original scene owns collision, clearance, season and removal. Each 60-byte row carries an instance, tint, two local height slopes and an atlas slot. Limit the roadside to 60 and the field to 66. Drop the batches on flight, cutaway, interiors, separate scenes or missing paint.
   - Compare the whitewashed roadside trunks with bare wood by a field. Inspect root contact on slopes. Changes of season must keep positions and leave only branches in winter. Generate the four tiles with the original painter and check them with `node tools/pc/world/test-stops.mjs --art`.
   - Unreal requests shop fixtures with bit 26, `SHP1`. Read the matrices and colours after `public/props/shop-fronts.js` resolves hours, landing heights, obstructions and door swings. Keep tenant names and shop rules in the game. Split the reflected doors from batch zero by the depth sign. Omit the separate motorcycle in batch three.
   - Outdoors, keep at most 128 fixtures within 80 m. Favour retained instances at the edge and keep them stable on camera turns. Each 60-byte row carries the transform, tint and light spill. Reuse unchanged bytes but send the complete block in each applicable frame so a dropped frame needs no replay.
   - Register `fixtures/shop-*` like other street fixtures. Artist packages and GLBs retain their materials. Only generated meshes opt into `shopFinish` with local coordinates for brushed metal, droplets and snow that follow moving panels. Run `test:pc-stops` for hinges, night lighting, limits, overrides and damaged rows.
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
   - When a child and guardian or two companions walk hand in hand, use the game's shared grip for both hands. The speaker gestures with the outside hand only if it is free. Release both if a walker leaves the nearby set or turns too far away. If more gestures qualify, favour the previous selection by up to 20 cm (estimate), always within that radius. If the limit interrupts the grip, ease the two hands back together when both return.
   - When a child and guardian walking hand in hand turn to each other, the child looks up first. The guardian responds a moment later. The tilt follows their heights and the slope, yielding to road crossings and alerts. As the child falls a step behind, lift the shared grip within reach of both walkers.
   - When a child lets go to point at a shop window, the guardian follows the gesture. The child glances back when called and reaches towards the original spot on the glass.
   - When a child or older person loses their way, the helper approaches an open spot on the pavement. The returning guardian and child stop and face each other. The guardian crouches to the child's eye level, or nods if either hand is busy. PC clients use the scene's speaking times for jaw motion. Dialogue and incident records stay in the game.
   - Keep bags and canes in their assigned hands while returning a dropped phone. Each person uses a free hand for the same device. Skip the exchange if either has both hands full.
   - Three colleagues saying goodbye after a meal follow the current speaker and acknowledge the first person to leave. Walking companions steady a colleague with the nearer arm and let go on narrow paths or turns. At fitting time, estimate the clothing surface over both shoulder blades for each walk and idle pose. This uses 256 bytes per local outfit. Tuck a protruding shirt cuff inside the outer sleeve.
   - Two people sharing a snack after a street conversation still finish the same 14-second event together. Only the timing of their hands differs. Use `sharedMeal.foodTime` for the motion that brings the food to the mouth. A mask keeps the snack down, and an occupied hand keeps its prop. The PC client sends `snack` only in spare gesture slots. When both diners are still at their places and visible, they glance at each other between bites. This adds no conversation or sale.
   - Attach the original handset during calls, directions, selfies and group photos. Transfer a single phone when both participants face one another within reach. The photographer signals with the free hand. The friends look down at the screen together afterwards. Use the same contact point when returning a lost phone. The prop contains no actual pictures or messages.
   - Prepare `Handset.khp` once per session (34,696 bytes). Send `GST2` only while a phone is visible and the local client supports both the prop and gestures. Position and orientation add 28 bytes per phone, or 56 bytes with a closeup. Keep `GST1` outside phone and full-body motions. Check scene continuity with `test:pc-detail` and palm distances, invalid data and compatibility with `test:pc-nearby`.
   - For PC clients requesting `StanceData`, use `GST3` for light and deep bows, hands resting on knees, crouching to reassure a child, picking up a phone, falling and giving first aid. Twelve torso and leg joints add 288 bytes. A closeup adds another 384 bytes for fourteen joints including the toes and for the head basis. The phone stays at its original mark until the fingers reach it.
   - On `full` and `ultra`, follow the game's actual street reactions. A witness with a free hand can call for help. The responder crouches only beside the same visible patient, stands up when relieved and listens to the reply. When carrying bags, lean in without lowering a bag or taking over a busy hand. Keep the head and hands moving through the wait, up to 90 seconds plus the release. The patient uses the regular crowd rig. Keep the original `GST3` budget, including the six or twelve local gesture slots. Never send the line, incident or identity.
   - Give a reclining person a slot before a standing walker when sorting the existing crowd rigs. As the person falls, the hips rotate onto the back. The native renderer closes the eyes with this rotation and aligns the low edge of the posed clothing with the ground or stretcher. If a lift is interrupted, lower the arms from their current position. Leave the simulation position and collision height unchanged. `test:pc-nearby` exercises all three coat thicknesses and the existing clients without stance support.
   - After a shove, fall onto hands and knees or sit back on the palms. The person reaches towards the player's offered hand, rises after contact and returns the hand to the ground if interrupted early. The local solver passes only the resulting arms and stance to `GST3`. The grip coordinates stay local.
   - An existing close-up can keep its clothes through a fall while the same citizen has a full stance in that frame. No new fitting starts on the ground. Fall back to the regular crowd if the owner, outfit or pose changes. Measure the lowest vertex of the posed garment and raise or lower the head and body together. The correction leaves collision and saved state untouched.
   - After a street incident, the game pairs witnesses on the same level at least half a metre apart, skipping anyone on a call. On `full` and `ultra`, the speaker moves their jaw and a free hand. The listener nods, glances at the scene when in view and looks back before replying. Stop both cues if either person takes a call or starts helping. No line or incident record goes to the native client.
   - A third walker must reach the group on the same level. After the current exchange, the newcomer greets the person they know and gets a reply. Leaving early cancels both lines. On `full` and `ultra`, a friend or relative gives a small wave. Colleagues and neighbours trade slight bows, keeping occupied hands in place.
   - Walking companions match pace and follow each other at a fork when the exit is open to both. Each checks the crossing signal independently. After putting a phone away or finishing a call, they take turns starting a conversation and cover the available topics before repeating one. Parting cancels any pending reply and frees both walkers to meet others. On `full` and `ultra`, two approaching pedestrians who steer around each other can exchange a glance. Giving more room can earn a slight nod.
   - On the PC, a passer can answer the original flyer offer while continuing to walk. The game decides whether to accept, wave it away or shake the head. To accept, the passer reaches toward the edge of the moving sheet with the nearer hand if it is free. The arm lowers across a high step or as the paper passes the shoulder. The promoter keeps hold of the sheet. No inventory item is created. A late walker looks down at the wrist before running. With `FlyerData`, read the original paper mesh once per session from `Flyer.khp` (39,256 bytes). Only a frame showing a leaflet needs `GST4`. A record with motion flag 9 carries the same 28 or 56 bytes of prop transforms as a phone, with a separate mesh. Other records can still carry phones or full poses.
   - At a Myeongdong stall a customer and a vendor facing one another at the same counter take turns ordering and replying. A stationary customer only holds a skewer in a free hand after the game serves it. A mask keeps it low. Talking to the player or using an umbrella takes priority. The PC receives no stall identifiers, names or lines of dialogue.
   - With `SkewerData` (262144), read the existing skewer mesh once per session from `Skewer.khp` (10,320 bytes). After `KSK1` come the session, vertex count and index count as little-endian 32-bit integers, then 278 vertices and 1,260 indices in the handset format. Only frames showing a skewer need `GST5`. Motion flag 17 carries arms and a 28-byte prop transform (56 bytes with a fitted outfit). Older clients and sessions without this mesh skip both the prop and the bite.
   - With `UmbrellaData` (524288), read `Umbrella.khp` (64,420 bytes) once per session. After `KUM1` come the session, vertex count, index count, 1,704 vertices and 8,346 indices in the handset format. Follow the game's actual grip to carry, share or fold one umbrella. On the first shared cover of a walk, the companion nods and the holder answers. Skip this exchange during conversation or a crossing. Use only gesture slots left after conversations and greetings. Use `GST6` while handling the umbrella. Motion flag 65 carries only the arms just before opening and after closing. Motion flag 33 carries arms and a 28-byte prop transform (56 bytes with a fitted outfit), then a 32-bit float for horizontal scale, three bytes for linear RGB and a reserved zero byte. Keep the original gait without this capability or mesh.
   - Advertise `CupData` (1048576) only after reading both `Cup.khp` (`KCP1`, 16,168 bytes) and `Iced.khp` (`KIC1`, 39,704 bytes) for this session. Both use the handset format. Approximate the clear outer wall of a cold drink with an opaque rim for a single draw. Use `GST7` for all gestures in a frame containing a drink. Motion flag 129 selects the lidded cup and 257 selects the straw. Append a 28-byte prop transform after the arms, then a second transform for a fitted outfit if present. Only a person who carries a drink in the game can hold it in the left hand and greet or answer with the right. Start the 4.2 second sip while standing still with a break in the conversation. Older clients receive only the original gesture and expression.
   - Follow the walker's call or screen choice. Keep one wrist through the original 0.4 second transition. The earpiece follows head turns and nods. When the left hand holds a cup, wait to take a sip and use the right hand for the phone. With both features available, use `GST7` flags 131 (lid) or 259 (straw). Append the crowd cup and phone transforms in that order, 28 bytes each. Repeat the pair for a fitted outfit when present. Clients supporting just one prop receive that prop and compatible motion. Both hands still use a single gesture slot.
   - Use the original right-hand briefcase, brown handbag, tote or plum handbag, numbered 1 through 4. Exclude canes and backpacks. Keep an open umbrella, a phone or a drink in the left hand. Admit at most two extra walkers within 8 m on full or four within 14 m on ultra, still inside the overall limit of six or twelve. Swing about the handle is estimated.
   - Advertise `BagData` (2097152) after reading `Case.khp` (`KBC1`), `Handbag.khp` (`KBH1`), `Tote.khp` (`KBT1`) and `Plum.khp` (`KBP1`) for this session, 89,772 bytes altogether. `GST8` adds 512 times the bag number to action 1, 3, 33, 129 or 257. Append a 28 byte bag pose after any other prop for each rig. Umbrella style follows all poses. Keep the bag in the right hand when folding an umbrella or pointing the way with the left hand. A free-hand gesture uses action 1 without a phone pose. Skip it if the other action also needs the right hand. Previous readers only get the original action.
   - Use `ScreenData` (4194304) with handsets and nearby gestures in this session. Use `GST9` while reading at a stop or blending out of that pose. The current row or a previous row with positive weight must be in 20 through 23. Only idle and walking may blend with these rows. Add 4096 to phone action 3 and include the bag number as above if the other hand holds a bag. Reuse the same prop poses. If a call turns into a glance and the walker leaves early, lower the same wrist. Return to the existing action values once the gait blend ends.
   - A fitted wardrobe writes each affected vertex once to `KWH2`. Ordinary upper-body gestures still visit only the arm vertices. A `KWH1` outfit keeps its original arm motions. If it cannot show a full-body motion, draw the same citizen on the crowd rig for that motion.
   - During fitting, estimate resting hand clearance from the body and garment width. Inset only an intersecting waistband under a short top and keep some of the original wrist surface under the cuff. For closeups, `Neck.knk` stores the body vertices influenced by the head and their weights once per outfit. Turns and nods use the same interpolated pivot as the head. A missing file or a revision mismatch leaves the original pose intact. There are no extra bytes per frame.
   - Replay interruptions, neighbour greetings, disputes, directions and bystanders offering help with `npm run test:pc-detail`. The C++ checks in `test:pc-nearby` cover palm positions during a greeting and release, fitted outfits and invalid motion data. Use `test:pc-faces` to check continuous skin at the neck and both wrists. Keep the original skin beneath simplified collars and cuffs. Inset and wrist blending are estimates. Check hems, hand props and foot contact separately in the engine.
4. Preserve the original chunk's bay and floor. `WIN1` reads the four values sent to the live facade material, covering residential base and variation, office and retail lighting. A replay without a renderer uses the original region lookup and lighting function with regional vacancies, holidays, sunrise and sunset. These are estimates. No individual occupancy data is recorded. An older bake keeps its existing materials.
5. `ATM1` carries source precipitation density and opacity, wind, wet film, falling snow, frost, flash, dust and yellow dust. The GPU moves two particle volumes in national coordinates. These are presentation samples. The game owns the forecast, ground conditions and physics. `r.KOOP.Precipitation` controls the number of candidates (mini 6,144, full 16,384, ultra 49,152, zero disables particles). The rain and snow of `public/app-ext/precip.js` set the active density. The ground takes the browser's drying film and settled snow, not the falling amount. Indoor scenes disable particles. Outdoor overhangs and tunnels without an interior transition still need shelter occlusion.
6. District trees come from the same chunk worker. Both street and district views apply the original northern clearance and Bamseom bank corrections. Preserve position in plan, yaw and scale, then seat each root on the triangle used for display and omit submerged roots. The optional `KTF1` tile still uses 20 bytes per tree. The district layout records the surviving counts in `layout.treeCounts`, in pine, zelkova and ginkgo order. Each group shares its street model and any replacement. Missing or invalid counts preserve the all-pine appearance of older tiles. Missing or corrupt forest data leaves terrain and buildings visible. The district species represent the game’s estimate.
7. In Development, readers opting into `MOV1` can display original service meshes. Read transforms only from known trolleybus, tram, train, cycle, level crossing and shelter roots. Select the rendered railcar via `aPart` and `iKind`. Batch the static contact wires in 200 m cells. Keep collectors, doors and wheels independent. The five nearest bicycles within 110 m are split into frame, wheels, crank and pedals at the browser shader's angles, and `ACT1` carries their riders. Both sides pick the same five pairs, so neither appears without the other. `npm run test:pc-cyclists` checks this. The browser holds only the joints of a cyclist, so `rider.mjs` builds the same person once from their look, and a bicycle appears once its rider is ready. Riders have no facial expression or moving hair yet.
   - Session-local meshes carry position, scale, vertex tint, normals and UVs. `MPT1` pairs each slot with a paint ID and linear emission from the current service. A pending panel can follow its current pose with the last available shape until the new one loads. Retire it on slot removal, rejected geometry or a service change. Publish immutable geometry only on changes. Remove it on entering a room or leaving the session.
   - `pc:atlas` calls the original painters in an isolated Chromium context, flips the canvas Y axis once and cooks the route and night maps with the mesh UVs. Install Chromium or set `CHROME_PATH` and rebuild for painted service maps. Unpainted or unsupported services keep vertex colour. `npm run test:pc-transport -- --paint --sanitize` checks every source pixel, moving parts, fallback and malformed frames.
   - Inspect `npm run pc:art -- --list` for `transport/` IDs and export the reference with `npm run pc:art -- transport/rail-express-cab`. Use the existing GLB or native art workflow. Verify the source checksum, pivot and bounds. Keep the live original if the local package is absent or does not match the current geometry. Service, fares, boarding and collision all remain under game control.
   - Emissive parts in a fitted car use the original service light times the artist's linear emission colour. A powered part stays on. With no paint block, use the scene's day and night fallback. Regional rail keeps the game's own window mask and intensity. If the same fitted mesh would need two different light states at once, render the second service with its own live original.
8. Development readers can opt into `ACT1` for visible, authored outdoor activities. Anglers, travellers, the signal officer, the park group, vendors and passengers use original meshes, facial motion and joints. Higher tiers refine rounded skater parts, preserving the roster, pace and motion. No captured photos or web contact shadows enter the feed.
   - In `full` and `ultra`, read [grass and gravel](../public/app-ext/north-cart-verge.js) and [field markers and cosmos](../public/app-ext/north-field-edges.js) after the people. Keep the original positions, slope, height and seasonal tint of each entire batch. The game owns access and collision. Reuse the last placement when only unchanged roadside groups remain. Check cell crossings, seasons and interiors with `npm run test:pc-activities`.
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
    - Cinematic readers requesting bit 25 as well can receive one float at offset 36. Read the live `lm-roof-lights` gain, including zero when hidden. Keep the 36-byte form until the source exists. Use `skyline.trim.lines` from `landmarks-meta.json`. The source segments already follow each facade's rotation. Add only the terrain-adjusted translation shared by the two distances.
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
