# 언리얼 랜드마크 작업 / Unreal landmark workflow

[한국어](#한국어) | [English](#english) | [검사 명령 / Commands](#commands)

## 한국어

**한 장소에 한 ID를 씁니다.** 예를 들어 봉은사 마당은 인접한 두 건물과 별개의 기존 장소입니다. `bongeunsa-yard`를 `bongeunsa`나 `palace-bongeunsa`의 새 좌표로 쓰지 않습니다. 배치와 방문 범위는 원본 목록, 지면은 해당 장면의 지형과 주변 건물의 충돌 외곽에서 가져옵니다. 외부 마당의 높이에는 이미 지면이 반영돼 있습니다.

### 조명과 현판을 바꿀 때

같은 메시를 다르게 칠하는 작업은 [장소별 재질](../../tools/pc/world/landmark-finishes.mjs)에 모델 ID와 의존 파일을 등록합니다. [공통 변환기](../../tools/pc/unreal.mjs)는 이미 저장된 메시에도 이 단계를 매번 적용합니다. 이전에 쓴 효과를 지우고 원래 발광색에서 시작하세요. 웹 원본이 바뀌면 새 색과 시간표로 계산합니다. 장소별 함수나 등록한 파일이 바뀌거나 대상에서 빠지면 [메시 캐시](../../tools/pc/mesh-cache.mjs)가 그 장소의 기본 모델과 이에 의존하는 부재만 다시 읽습니다. 다른 팀이 만든 독립 교체 모델은 유지합니다.

여러 모델이 공유하는 GLB 해석과 [기본 발광색](../../tools/pc/world/landmark-emission.mjs)을 바꾸면 전국 메시를 다시 검사합니다. 새 입력은 `pc:sync`에도 포함하고 `node tests/pc-reuse.mjs`로 추가, 변경, 제거를 검사합니다. 현판의 글꼴 변경은 파일로 감지할 수 없으므로 강제 변환합니다.

### 원본을 고칠 때

1. 유리창이나 기와의 원본, 경기장 좌석 배치, 출입과 활동은 기존 브라우저 제작기에서 고칩니다. [공통 규칙](../../docs/CLIENTS.md)과 [PC 검증 인계](../../docs/PC-HANDOFF.md)를 따릅니다. 카메라 거리나 그래픽 설정이 저장, 충돌, 승패, 활동 결과에 영향을 주면 안 됩니다.
2. 고사양 전용 형상은 같은 ID와 피벗, 크기, 방향, 출입구를 사용합니다. [PC 랜드마크 등록 규칙](../../docs/PC-LAYERS.md#pc-랜드마크)에 따라 작가의 모델과 등급을 먼저 확인합니다. `yard-finish.mjs`는 기존 `detail`을 대체하지 않습니다. 원본의 지붕 곡선, 문짝, 종이 등처럼 이미 있는 표면을 따라 추가합니다. 웹 빌드에는 PC용 파일을 넣지 않습니다.
3. [변환 입력](../../tools/pc/asset-index.mjs)에 원본이 사용하는 파일과 이웃 지형을 포함합니다. [마당](../../tools/pc/world/landmark-yards.mjs)과 [부품 분리](../../tools/pc/world/yard-parts.mjs)를 참고합니다. 소스, 사용 허가, 크레딧과 추정 표시는 유지합니다. 변환 결과나 개인 저장 파일은 올리지 않습니다.
4. 브라우저 변경을 받으면 기존 추적 자료에 `pc:impact`를 먼저 실행합니다. `pc:sync`로 변경분을 반영하고 `--check`로 확인합니다. 변환 입력이 같은 상태에서 에디터 코드만 바뀌어도 에디터 빌드와 해당 에셋 베이크가 필요합니다. 준비와 실행은 [실행 안내](README.md)를 따릅니다.

5. 시네마틱 전용 형상은 `--graphics realtime`에서도 같은 ID로 표시합니다. 두 모드에서 같은 시각과 경로를 사용하고 `--base`로 원본과 비교합니다. 성능 비교에는 [같은 시뮬레이션 단계](README.md)를 사용합니다.

### 한강과 다리

[한강 제작기](../../public/app-ext/han-river.js)가 만든 수면과 교량을 그대로 사용합니다. 다리 위치, 상판 높이, 철로 선형, 통행 판정은 공통 게임에서 고칩니다. [변환기](../../tools/pc/world/han-scene.mjs)는 실제 접근로와 다리를 따라 이동하면서 근거리 난간을 수집합니다. 한 번에 보이는 두 다리만 내보내지 않도록 확인합니다. 원본의 의존 파일이 늘면 [전시물 입력](../../tools/pc/world/display-sites.mjs)의 한강 목록도 갱신합니다.

1 km 경계에서 삼각형을 잘라 양쪽 타일의 위치와 색, 법선, 표면 좌표를 맞춥니다. `exhibits/han-…/0`은 먼 수면, `/1`은 중거리부터 볼 상판과 철골, `/2`는 가까운 부속입니다. 각 타일은 동일한 배치 큐를 한 번만 거칩니다. `node apps/unreal/BuildTools/bridges.mjs`로 경계와 앞면 방향, 도로와 철교 위 표본 높이를 확인합니다. 마포대교에서 한강을 건너며 수면과 난간이 이어지는지 보고, 반대편에서 돌아와 겹침을 살핍니다. 로컬 미리보기로 배치를 확인한 뒤 UE에서 재질과 그림자를 따로 봅니다.

**재질 작업**에는 [콘크리트 원본](../../data/shaders/streamer-shaders/hanWater.concrete.1.glsl)과 [마포대교 단면](../../public/app-ext/mapo-bridge.js)을 씁니다. 노면 폭과 차로 수가 정점 색에 들어가므로 색 보정이나 UV 정규화를 하지 않습니다. 에디터 빌드에서 공통 원본을 읽고, 조명은 게임이 고른 낮, 노을, 밤 값을 따릅니다. 시네마틱에서는 거푸집 자국, 볼트, 젖은 노면과 눈이 반사와 표면 굴곡에 영향을 줍니다. 굴곡 깊이와 물 고임은 시각적 추정치입니다. 바퀴나 보행자의 높이는 바뀌지 않습니다. 아래 마포대교 명령에 `--base`를 붙여 같은 시각의 기본 재질과 비교합니다.

**수면은** [공통 셰이더](../../data/shaders/streamer-shaders/hanWater.f.glsl)에서 물결, 풍파, 빗방울, 얕은 강가와 멀리서 반짝임을 줄이는 식을 가져옵니다. 폭 방향 UV와 동쪽, 남쪽 기준의 미터 좌표를 유지합니다. 시네마틱에서는 `HAN1`으로 관측된 바람과 비, 흐림, 그늘을 한 번만 받습니다. 시간대별 물색은 원본에서 읽습니다. 언리얼은 Single Layer Water로 하늘과 실제 장면을 반사하고 빛의 흡수와 산란을 계산합니다. 물속 깊이와 모래 색은 미술적 추정입니다. 물결이 수위나 충돌을 바꾸지 않습니다.

공통 식을 고칠 때는 [에디터 변환 규칙](Source/KOOPWorldEditor/KOOPWorldEditor.Build.cs)과 `bridges.mjs`가 게임과 같은 소스를 읽는지 봅니다. `python3 apps/unreal/BuildTools/shaders.py`와 `npm run test:pc-weather -- --sanitize`로 셰이더와 날씨 연동을 확인합니다. 마포대교 아래에서는 맑을 때와 비가 올 때의 교각 반사를 비교하고, 수면을 비스듬히 보며 타일 경계를 넘습니다. 화면 밖의 반사는 엔진 설정과 장치에 따라 달라집니다.

**반포 분수와 경관 조명**은 [게임의 다리](../../public/app-ext/han-river.js)에서 가져옵니다. 조명 띠는 중점이 있는 타일 한 곳에 둡니다. 양쪽 분수의 분사 방향, 수위, 색과 점등량을 유지합니다. [운영 시간](../../src/hanriver.js)과 강수 여부를 공용 게임이 확인합니다. 언리얼 시네마틱에서는 원본 물줄기 한 구간을 세 구간으로 나눠 같은 궤적을 더 부드럽게 그립니다. 꺼진 구간은 숨깁니다. 바탕 지형의 충돌, 그림자, 보행 판정에 넣지 않습니다.

아래 반포대교 명령에서 맑은 밤 21시 35분에 두 방향을 살펴봅니다. 같은 자리에서 21시 51분이나 비가 올 때 다리 조명만 남는지 확인합니다. 한낮 12시 5분에는 분수만 보입니다. 타일을 벗어났다가 돌아와도 조명이나 분수가 겹치지 않아야 합니다. [변환 검사](BuildTools/bridges.mjs)는 조명과 분수의 원본 정점, 셰이더와 타일 배정을 비교합니다. C++ 컴파일러가 있으면 `--native`를 붙여 데이터를 읽어 생성한 면의 인덱스도 봅니다.

### 경기 동작

연결 모드(`--paired`)에서 [잠실 축구](../../public/sites/jamsil-football/pitch.js)나 [야구 경기](../../public/grounds/kbo/scene.js)를 시작합니다. 선수, 심판과 공의 위치는 원본 경기에서 정합니다. 야구는 야외 구장 여덟 곳의 `kbo-diamond`와 고척 실내의 같은 모델을 사용합니다. 점수, 카메라, 입력과 경기 진행은 공용 게임에서 관리합니다.

[연결 코드](../../tools/pc/world/match-source.mjs)는 공과 장비의 정점과 색을 `KWM1`으로 한 번 전달합니다. 같은 세션에서 `KXB1`을 확인하면 `MCH1`으로 경기장 기준점과 조명, 관절별 행렬을 보냅니다. 언리얼 재질은 현재 자세와 직전 자세를 함께 읽습니다. 장비가 다시 보일 때는 이전 자세를 버려 잔상을 줄입니다.

야구 유니폼의 가슴 글자는 [구단 장비 원본](../../public/grounds/kbo/equipment.js)의 작은 캔버스를 그대로 씁니다. 두 팀을 합쳐 256 x 192픽셀입니다. 구단 표식을 지원하면 `KSG1`으로 한 번 보내고 이후에는 `MCH1`에 4바이트 번호만 붙입니다. 구형 뷰어나 이미지가 준비되기 전에는 글자 면만 숨깁니다.

잠실에서 관전과 직접 조작을 번갈아 전환하고 고척 실내를 나갔다가 돌아옵니다. 공, 배트, 글러브, 모자와 두 팀의 글자를 확인합니다. 아래 `--match` 검사는 실제 경기 장비의 정점을 Three.js와 C++에서 각각 계산합니다. 선수와 심판의 몸은 공용 시민 모델을 쓰므로 장비 검사와 별도로 확인합니다.

#### 경기장의 공용 시민 모델

[관절 연결](../../tools/pc/world/roster-source.mjs)은 [원본 시민 시스템](../../public/people/stage.js)이 그리는 선수, 심판, 야구장의 개별 관중만 고릅니다. 같은 옷을 입어도 몸체마다 다른 번호를 씁니다. 카메라로 조작하는 선수나 화면 밖의 사람은 원본이 숨기는 순간 함께 숨깁니다. 관중석 배경 무리는 이 연결의 대상에서 빠집니다.

`KXB1`에서 경기와 선수 표시를 모두 지원하면 로컬 작업자가 기존 시민 팩에서 옷을 입히고 `KAM1`으로 보관합니다. 이후 `JNT1`에는 경기장 번호와 한 명당 1,300바이트를 보냅니다. 원본의 실시간 관절과 녹화된 동작을 모두 읽습니다. 언리얼은 최대 48명의 관절 27개씩을 한 표에 모아 현재 자세와 직전 자세를 GPU에 올립니다. 카메라가 돌아왔을 때 직전 위치로 끌려가지 않는지 확인합니다.

`npm run test:pc-scenes -- --roster --match --sanitize`로 Chromium과 C++에서 실제 옷과 장비를 확인합니다. 편집기에서는 다시 구운 뒤 두 유니폼, 공, 모자와 심판의 방향을 확인합니다. 구형 뷰어에서도 원본 창으로 모든 조작을 계속할 수 있습니다.

#### 경기장 근접 촬영

시네마틱 연결은 `KXB1`의 값 128도 요청합니다. 원본이 66개 관절을 실제로 움직이는 사람 중 18m 안의 최대 네 명을 고릅니다. 경계에서 선수끼리 계속 교대하지 않게 기존 선수에 2m 여유를 둡니다. 녹화된 걷기와 먼 선수는 일반 모델을 유지합니다.

[근접 복장](../../tools/pc/world/roster-fine.mjs)은 시민의 기존 얼굴, 머리카락과 옷을 입히고 스케이트 선수의 중복 정점 정리를 재사용합니다. `KFA1`에는 기존 `KAM1` 메시와 표면 거칠기가 들어갑니다. 얼굴 표정은 옷을 입힐 때의 상태로 고정됩니다. 로컬 작업자는 한 번에 한 명을 처리하며 정밀 복장 여덟 벌을 최근 사용 순으로 보관합니다.

`HRO1`은 한 명당 3,172바이트를 보냅니다. 한 표에서 위치와 법선에 최대 네 관절을 반영합니다. 경기와 선수 번호가 일치해야 하며 일반 모델은 정밀 복장을 적용한 프레임에만 숨깁니다. 경기장 진출입, 1인칭 조작, 카메라 회전, 18m 전후 이동에서 중복, 빈자리, 잔상이 없는지 확인합니다.

#### 잠실 축구장 관중

시네마틱으로 연결해 동쪽에서 맞은편을 봅니다. [원본 관중석](../../public/sites/jamsil-football/stands.js)에서 응원을 시작했을 때만 관중이 나타납니다. 입장 인원, 유니폼 색, 표시와 퇴장 시점은 원본을 따릅니다. 골을 넣어도 원본에 없는 들썩임을 더하지 않습니다. 관중은 연출용이며 경기 결과와 통행에 관여하지 않습니다.

[원본이 뽑은 좌석](../../tools/pc/world/stand-fans.mjs)마다 위치, 방향, 32종 이미지 중 한 칸과 키를 20바이트로 기록합니다. 9,500명일 때 190,000바이트입니다. 멀리서는 [브라우저 관중 이미지](../../public/sites/jamsil-football/supporters.webp)를 한 장 공유하고 가까이서는 [시민 아홉 종류의 착석 자세 20개](Source/KOOPWorldEditor/KoopSupportMould.h)를 재사용합니다. 이미지와 근거리 모델이 의상 색과 자리를 공유하지만 개인의 얼굴과 응원 자세는 달라질 수 있습니다. 옷 색이 손과 얼굴로 번지지 않는지, 좌판 43cm에 맞는지 확인합니다. 시민이 빠진 경우에는 객석을 유지합니다.

골 전후, 먼 관중에서 가까운 관중으로 전환할 때, 도중 입장한 직후와 떠난 뒤를 살펴봅니다. 숫자는 경기를 다시 계산하지 않고 원본을 읽습니다. `KXB1`에서 관중 지원을 협상하면 매 프레임 `MCH1`에 16바이트를 추가합니다. 에디터의 `KOOP_SUPPORTERS`가 조합별 삼각형 수를 기록합니다. 중간 단계는 원본의 12%를 목표로 하며 실제 결과는 메시 빌드 후에 확인합니다.

#### 야구장 잔디와 내야

시네마틱에서 [야구장](../../public/grounds/kbo/scene.js)의 흙과 잔디 경계를 가까이 본 뒤 관중석과 상공에서도 확인합니다. 같은 시각으로 맑은 날과 비가 올 때의 잠실을 비교합니다. 젖은 흙은 어두워지고 조명이 비칩니다. 흰 선의 위치, 홈 플레이트와 잔디 무늬는 원본을 따릅니다. 지붕이 있는 고척에서는 강수량과 적설량을 바꿔도 바닥이 그대로여야 합니다.

기존 경기장 전용 부품에서만 첫 번째 UV의 원본 지도를 유지하고 빈 두 번째 채널에 로컬 좌표를 센티미터로 기록합니다. [에디터](Source/KOOPWorldEditor/KoopFieldFinish.h)가 구장 전체에서 함께 쓸 잔디와 흙 표면을 한 번 만듭니다. 512와 256 크기의 정사각형 두 장은 밉을 포함해 비압축 기준 약 1.67 MiB입니다. 잎과 흙 입자가 한 픽셀보다 작아지면 점차 사라집니다. 이동할 때 빛이 튀거나 월드 원점이 바뀔 때 무늬가 밀리는지 살핍니다.

#### 창턱과 여수의 가로 창살

송도 캠퍼스타운, 울산 태화강과 여수 웅천에서 창을 비스듬히 봅니다. 주간과 야간 그림에서 층 경계가 맞는 자리에만 경사진 창턱과 아래쪽 물끊기 홈을 냅니다. 원본 기둥과 발코니가 가리는 곳, 세로 창틀을 보강한 면에는 겹쳐 놓지 않습니다. 원경과 위치 판정에는 원본을 씁니다.

여수의 창은 한 층에 가로줄이 두 개입니다. [공용 모델을 읽을 때](../../tools/pc/world/landmark-panes.mjs) 확인한 창살 간격을 그대로 전달합니다. 가까이서도 야간 조명이 가로줄 반대쪽으로 번지지 않고 지붕 아래의 금속 띠는 그대로인지 봅니다. 다음 판에서 층 간격이나 발광 지도가 바뀌면 다시 검사하고 맞지 않는 칸은 건너뜁니다.

#### 광화문, 숭례문, 흥인지문 현판

같은 방문에서 시네마틱과 `--base`를 비교합니다. 광화문은 오른쪽부터 읽는 금색 글씨, 숭례문은 위에서 아래로 읽는 밝은 글씨, 흥인지문은 밝은 바탕에 두 열로 쓴 먹색 글씨입니다. 낮에는 비스듬히 지나가며 모서리에 비치는 빛을 봅니다. 밤에는 원래 조명 그림과 글씨가 어긋나지 않는지 확인합니다. 숭례문의 기울기와 그림에 저장된 90도 회전을 그대로 둡니다.

[성문 원본](../../scripts/blender/gen_gwanghwamun_gate.py)과 [한양도성 원본](../../scripts/blender/gen_hanyang_gates.py)의 그림이나 배치가 바뀌면 `node tests/pc-unreal.mjs`로 세 파일을 확인합니다. [언리얼 에디터](Source/KOOPWorldEditor/KoopGateRelief.h)는 현판 네 모서리와 테두리를 확인한 뒤 원래 붓획과 색에서 입체 면을 만듭니다. 획 높이 10.8에서 14.6mm는 표현을 위한 추정입니다. 두 번째 UV에는 획과 테두리 구분을, 꼭짓점에는 안료 색을 담습니다. 추가 그림 파일은 필요 없습니다. 처음 빌드할 때 `KOOP_TABLET`을 찾습니다. 원본 형식이 바뀌면 기본 모델을 유지합니다. 작가가 만든 교체 모델을 계속 우선합니다.

나나이트가 꺼져 있으면 [거리용 현판](Source/KOOPWorldEditor/KoopTabletLods.h)으로 시작합니다. 촘촘한 붓획과 금테는 같은 꼭짓점을 유지하고 평평한 곳은 길게 잇습니다. 원본 그림 한 장의 가로세로 방향을 보존합니다. 광화문 122,181면, 숭례문 47,200면, 흥인지문 43,702면으로 세 곳의 정밀판 입력 916,896면을 거리용 213,083면으로 줄였습니다. 현판별 긴 쪽 해상도와 4K 화면에서 그림으로 바뀌는 시점으로 마지막 전환을 정합니다. 멀리서는 원본 두 삼각형과 야간 지도를 씁니다.

검사는 각 현판의 정밀판 꼭짓점마다 거리용 모델에서 같은 그림 좌표를 찾아 붓획, 높이, 법선을 대조합니다. 현재 세 모델에서 평균 높이 차이는 각각 0.03mm 미만이고 가장 큰 차이는 0.59mm 미만입니다. 두 모델의 차이이며 문화재 실측 오차와는 무관합니다. `r.Nanite 0`에서 현판 쪽으로 전진했다가 물러서며 글자가 하얗게 지워지거나 금빛이 깜빡이지 않는지 봅니다.

#### 홍예를 이루는 돌

[홍예 가공](Source/KOOPWorldEditor/KoopGateStone.h)은 두 원본이 공유하는 `portal`에서 앞면과 안팎으로 꺾이는 두 면의 변을 맞춥니다. 광화문은 세 통로 앞뒤에 110개, 숭례문과 흥인지문은 각각 42개입니다. 돌의 폭 차이로 곡률을 추정하고 모서리와 이음매를 둥글게 다듬습니다. 중앙부를 약 8.6mm 돋운 값은 시각적 추정입니다. 종석의 돌출과 통로 폭은 원본을 따릅니다. 새 충돌체는 없습니다.

[석축](Source/KOOPWorldEditor/KoopGateCourses.h)은 원본 낮 그림에서 줄눈을 찾습니다. 광화문은 15단에 세로 줄눈 119개, 숭례문과 흥인지문은 각각 8단에 47개와 48개입니다. 그림 한 장에서 읽은 수입니다. 실제 배치에서는 삼각형의 공유 대각선으로 268개 면을 복원하고 돌마다 모서리를 둥글게 다듬습니다. 돌 표면의 높이 차이는 약 5에서 12mm로 추정해 표현합니다. 아치와 맞닿는 지점은 원래 높이를 유지합니다.

홍예와 석축을 포함한 세 모델은 정밀판 입력 1,686,670면, 거리용 138,810면, 원본 6,470면입니다. 각 단계에 문짝, 채색 천장 등 같은 4,770면이 들어갑니다. 원본 그림과 조명의 UV를 유지하고 단색부에서만 두 좌표를 같은 색 안에서 펼칩니다. 처음 빌드할 때 `KOOP_GATE_STONE`을 찾습니다. 도면이나 색칸을 확인할 수 없으면 원본을 씁니다. 정면과 반대편에서 낮은 각도로 통로를 드나들고 밤에 아치 안쪽을 봅니다. `r.Nanite 0`에서도 돌 사이에 하늘이 비치거나 불빛이 움직이지 않아야 합니다.

[화강암 입자](Source/KOOPWorldEditor/KoopGranite.h)는 세 곳이 공유하는 선형 지도 한 장입니다. 크기는 512 x 512이고 축소본까지 압축 전 약 1.33 MiB입니다. 석영과 운모, 작은 홈의 분포와 한 칸의 폭 0.8mm는 표현을 위한 추정입니다. 원본의 두 그림을 유지하고 세 번째 UV에 돌마다 다른 시작점과 센티미터 좌표를 넣습니다. 빌드에서 `T_V4_Granite`가 하나만 생겼는지 봅니다.

[돌 표면](Source/KOOPWorldEditor/KoopGateStoneFinish.h)은 작은 결정과 큰 얼룩을 나타내기 위해 같은 지도를 다른 각도와 크기로 두 번 읽습니다. 가는 입자가 한 화소보다 작아지면 밝기와 기울기의 차이를 줄입니다. 가까이서 비를 맞는 면, 아치 밑과 위쪽 턱을 대조합니다. 눈은 위를 향한 돌에만 쌓이고 밤에는 원래 빛을 받던 곳에서만 결이 보여야 합니다. 가공하지 않은 면과 먼 거리용 원본에는 세 번째 UV가 0입니다.

#### 세 문루의 기와

광화문, 숭례문, 흥인지문 처마에서 시선을 비스듬히 올렸다가 지붕 두 면이 만나는 모서리로 이동합니다. 시네마틱에서는 수키와 끝이 닫히고, 광화문 처마의 반달 테두리와 작은 꽃무늬가 빛을 받습니다. 비가 오면 기와 골이 어두워지고, 눈은 둥근 옆면과 수직 끝판보다 골에 많이 남습니다. 눈이 아래 목재와 단청까지 번지지 않는지 봅니다. 같은 거리에서 `--base`와 비교합니다.

[공용 제작기](../../scripts/blender/gen_gwanghwamun_gate.py)가 정한 기와 중심선, 어깨와 양쪽 경사를 [에디터](Source/KOOPWorldEditor/KoopGateTiles.h)가 읽습니다. 광화문은 원래 그림의 20단, 두 도성문은 14단을 따릅니다. 4,540구간을 처마에서 추녀마루까지 1,432줄로 잇습니다. 겹침 턱 8.3mm와 골 깊이 13.2mm는 화면 표현을 위한 값입니다. 마루 장식, 벽 기와, 부재 위치와 충돌은 원본에 맡깁니다. 기존 작가 모델을 먼저 선택하고, 그림과 형식이 달라져 가공할 수 없으면 공용 모델을 유지합니다.

시네마틱과 실시간 1080p에서 나나이트가 꺼져 있으면 거리용 기와를 씁니다. 한 단마다 겹침 턱을 남기고 수키와와 수막새의 접점을 13개에서 7개로 줄입니다. 세 곳의 변환 입력은 나나이트 3,377,178면, 거리용 866,286면입니다. 화면 크기 0.29 미만에서는 같은 패키지의 원본을 씁니다. `r.Nanite 0`과 `1`로 처마 아래에서 해를 등진 수막새를 보고 틈과 그림자를 확인합니다.

처음 빌드할 때 `KOOP_GATE_ROOF`를 확인합니다. 원본 배치와 색상 지도를 그대로 씁니다. 기와 재질과 메시를 고치면 아래 검사를 먼저 돌립니다. 그 뒤 실제 기기에서 큰 처마 아래와 모서리의 밝은 선, 그림자 떨림, 비와 눈, 나나이트 페이지 사용량을 확인합니다.

#### 숭례문과 흥인지문의 막새

[숭례문 사진](https://commons.wikimedia.org/wiki/File:Sungnyemun_Signboard_May_2013.jpg)에서 밝은 테두리와 펼친 날개를, [흥인지문 사진](https://tong.visitkorea.or.kr/cms/resource/27/2536327_image2_1.jpg)에서 밝은 암막새와 어두운 수막새의 대비를 확인했습니다. 앞쪽에서 바라볼 때 문양이 좌우로 바뀌지 않게 합니다. 흥인지문 수막새 속의 세부는 뚜렷하지 않아 날개를 새기지 않습니다. [곡선과 흙결](Source/KOOPWorldEditor/KoopTilePress.h)은 게임용으로 그렸습니다. 색과 마모, 아래로 18.3mm 더 뻗은 끝은 추정입니다. 사진은 포함하지 않습니다.

원본 두 문루의 두 층을 합쳐 암막새 928개와 수막새 912개입니다. 광화문은 원래 처마 그림을 유지합니다. 별도 재질 칸과 추가 삼각형 없이 512 x 512 선형 지도 한 장을 공유합니다. 압축 전 밉을 포함해 약 1.33 MiB입니다. 첫 변환 때 `T_V4_Press`로 시작하는 파일과 `KilnPress` 입력을 확인합니다. 거리용 모델에서도 무늬가 갈라지지 않는지, 젖은 막새를 지나갈 때 흙결이 반짝이지 않는지 봅니다.

#### 처마 아래 서까래와 창호

광화문 처마 밑의 두 줄을 따라가며 서까래 사이와 꽃무늬 끝판을 봅니다. 광화문은 마름모 창살 64면입니다. 숭례문은 흰색, 흥인지문은 옥색 나선이 있는 두 짝 창호가 각각 28면입니다. 낮과 밤에 창살 윤곽과 조명색을 비교합니다. 비는 바깥쪽 꽃무늬 끝판에 광택을 남기고 눈은 처마 아래에 쌓이지 않습니다. 멀어질 때 가는 선이나 무늬가 떨리지 않는지 살핍니다.

[목재 변환기](Source/KOOPWorldEditor/KoopGateTimber.h)는 [광화문 그림](../../scripts/blender/gwanghwamun_paint.py)과 [두 도성문 그림](../../scripts/blender/gen_hanyang_gates.py)이 같은 좌표를 쓰는 점을 확인한 뒤 실제 색과 모양으로 구분합니다. 서까래 1,984개는 공용 모델에서 추녀 쪽으로 좁아지는 각 면의 폭을 따릅니다. 곡면과 새김 깊이는 시각적 추정입니다. 새 그림 파일을 만들지 않습니다. 그림 배치가 바뀌면 원본을 그대로 불러옵니다.

첫 시네마틱 빌드에서 `KOOP_GATE_TIMBER`를 찾습니다. 세 곳 합계로 나나이트 변환 전 목재 삼각형은 30,052개에서 3,072,760개가 됩니다. 그중 26,776개는 그림과 위치를 포함해 원본 그대로입니다. 공용 모델을 고칠 때는 원래 그림과 입체 목재의 모서리, 지붕과의 접점, C++ 판독기 검사와 실제 기기의 페이지 사용량을 함께 확인합니다.

일반 렌더링은 같은 원본에서 준비한 거리용 목재를 먼저 씁니다. 광화문 287,760개, 숭례문 281,534개, 흥인지문 302,536개로 세 곳에 삼각형 871,830개입니다. 화면 크기 기준은 0.43이고 그보다 작아지면 원본을 씁니다. 처마 끝과 여덟 꽃잎, 창틀 높이를 맞추고 광화문 창살의 경사는 재질로 표현합니다. 두 도성문의 나선은 실제 그림의 칠과 굴곡을 따라 촘촘한 부분을 정합니다. 실기에서 `r.Nanite 0`과 `1`로 창틀 옆을 지나며 선의 끊김, 밤의 불빛, 나선 바깥 금테의 반짝임을 확인합니다. 처마 높이와 깎은 깊이는 시각적 추정이며 면 수는 변환 입력 기준입니다.

재질만 수정할 때는 [서까래와 창호](Source/KOOPWorldEditor/KoopGateTimber.inl), [기와](Source/KOOPWorldEditor/KoopGateTiles.inl), [현판](Source/KOOPWorldEditor/KoopGateTablet.inl)에서 해당 파일을 고칩니다. 각 부위의 재질 코드를 바꾸면 해당 부위의 빌드 키가 바뀝니다. 공통 셰이더 연결을 바꾸면 다른 장소도 갱신됩니다. 팔레트의 색과 위치는 `GateDyes` 표 한 곳에서 관리합니다.

### 장면별 확인

- **동대문디자인플라자**에서 같은 시간과 위치로 `--base` 유무를 비교합니다. 시네마틱과 Nanite를 켜면 [웹 원본](../../scripts/blender/gen_ddp.py)의 `DDP_Skin` 줄눈을 따라 판 끝이 안으로 접힙니다. 낮에는 타공판과 막힌 판의 위치, 비가 오면 금속의 반사, 밤에는 조명이 켜진 판을 비스듬히 지날 때 구멍 안쪽으로 움직이는 빛을 봅니다. 16.5 mm 접힘, 4 mm 구멍 안쪽 벽과 28 mm 뒤의 확산판은 표현용 추정치입니다. 원본의 두 번째 UV가 정하는 조명과 어두운 지붕을 유지합니다. 변환 로그에서 `KOOP_DDP`를 확인합니다. 도안이 달라진 원본과 전용 교체 모델은 이 가공을 건너뜁니다.

  시네마틱과 실시간 1080p에서 나나이트를 쓸 수 없으면 [같은 판재 가공기](Source/KOOPWorldEditor/KoopPlazaFold.h)가 준비한 거리용 메시를 씁니다. 현재 고정밀 입력은 삼각형 945,004개, 거리용은 165,259개입니다. 모델 기준 높이 5 m까지 같은 깊이로 접고 7 m까지 접힘을 줄입니다. 위쪽 판은 옆판이 잘린 경계만 이어 줍니다. 멀리서는 원본 29,976개로 돌아갑니다. 높이와 전환 거리는 성능을 고려한 추정입니다. 세 단계 모두 같은 타공 도안과 야간 조명을 씁니다. 첫 변환 때 `KOOP_LANDMARK_LOD`를 확인하고, 입구에서 지붕을 향해 이동하며 틈이나 조명 변화가 있는지 살펴봅니다.

- **한강 야경**은 시네마틱 연결에서 남산타워, 롯데월드타워와 여의도 쪽을 비교합니다. 대낮, 해질녘과 밤에 `r.KOOP.Skyline 0`과 `1`을 번갈아 확인합니다. 기존 창문과 조명은 남고 추가 조명 띠만 사라져야 합니다. LG트윈타워의 방향과 지면 높이 보정, 롯데월드타워 꼭대기의 열린 틈, 가까운 건물 뒤로 가려지는 조명을 확인합니다. 색과 폭은 [공용 야경 자료](../../scripts/patches/han-towers.mjs)의 추정치입니다.

- **관악구청과 광화문 D타워**는 시네마틱으로 창 옆을 걸어 보세요. 블라인드는 창가에 남고 칸막이와 책상, 천장등은 보는 위치에 따라 가려집니다. 낮과 밤, 원거리와 기본 설정을 비교하세요. [공공건물 원본](../../scripts/lib/civic-detail.mjs)의 실내 그림을 바꾸면 [변환기](../../tools/pc/world/landmark-panes.mjs)의 `officeBands`도 확인합니다. 같은 그림의 두 영역에 UV 두 개를 그대로 쓰고, 첫 6비트는 블라인드 끝 행, 다음 1비트는 천장등 모양입니다. 반대 방향의 면과 다른 그림은 그대로 둡니다. 깊이 1.55 m는 시각 효과를 위한 추정값입니다.

- **관악 위버폴리스**에서 한 칸부터 세 칸까지 창짝과 가로대가 낮과 밤에 같은 위치인지 봅니다. [금속 창틀](../../tools/pc/world/landmark-art.mjs)은 원본 두 이미지 영역에서 끝까지 이어지는 선에만 맞춥니다. 야간 조명용 두 번째 UV를 유지하고, 환기구와 이미 입체인 난간, 창턱은 그대로 둡니다.

- **봉은사 야간 조명**은 연동 모드에서 시네마틱과 Nanite가 켜졌을 때 확인합니다. 등 아래를 걸으며 `r.KOOP.LanternLights 0`과 `1`을 비교합니다. 등 자체의 발광은 두 경우 모두 원본 시계를 따릅니다. 에디터가 등 위치와 크기, 원본의 발광 이미지에서 구한 빛의 색을 8.4m 구역별로 저장합니다. 가까운 바닥만 비추는 그림자 없는 조명은 최대 9개를 재사용합니다. 실내로 들어가거나 멀어질 때 꺼지는지, 다시 올 때 중복이 없는지 확인합니다.

- **효창공원과 봉은사**에서는 시네마틱 설정과 Nanite를 사용할 수 있을 때만 `hyochang-park`, `bongeunsa-yard`의 기와, 막새와 서까래를 추가합니다. 문고리와 못은 효창공원의 원본 문에 맞춥니다. 봉은사에서는 연등, 꼬리표, 석등 창을 각각 비교합니다. 보조 메시가 없을 때 원본을 유지합니다.
- **봉은사 범종**은 원본의 단면과 네 돌기에서 위치와 방향을 읽습니다. [주물 장식](../../tools/pc/world/yard-casting.mjs)의 연꽃과 연곽은 게임용 표현입니다. 원본을 실측한 복원 자료로 쓰지 않습니다. 다른 모델에서 형상이 달라지면 장식을 생략합니다. 처마 아래의 종은 비나 눈이 와도 녹청과 닳은 금속 표면을 유지합니다.
- **타종목, 국자, 풍경**은 연동 모드의 원본 동작 1, 2, 4번을 따릅니다. 시네마틱과 Nanite를 함께 쓰면 [원본 단면](Source/KOOPWorldEditor/KoopYardMould.h)으로 줄과 철띠, 속이 빈 국자와 풍경을 만듭니다. 옹이 주변의 휘어진 나뭇결과 단면의 나이테는 도구에 고정합니다. 도구를 흔들고 뒤로 걸으며 무늬가 미끄러지거나 깜빡이지 않는지 확인합니다. 세 도구의 합계는 근거리 38,850개, 중간 거리 3,100개, 원거리 198개 삼각형입니다. 그림이나 형태가 맞지 않으면 해당 원본을 유지합니다. 표면 장식은 게임용 해석입니다.
- **봉은사와 경의선숲길**은 연동 모드에서 확인합니다. 게임 시각으로 17시에서 20시 사이에 범종을 치고 풍경 근처로 걸어갑니다. 소원등은 원본에서 켜질 때만 보입니다. `forest-park`에서는 방문객이 앉은 자리, 개울의 흐름과 지형이 다시 로드될 때를 확인합니다. `YRD1`은 화면에 필요한 값만 전달합니다. 별도의 타종이나 보상 처리를 추가하지 않습니다.
- **경기장**에서는 `KST1`과 `KST2`를 통해 원본 좌석 위치마다 같은 의자 모델을 재사용합니다. 잠실 동문 네 경로, 고척돔 출입, 착석과 일어서기를 비교합니다. C는 원본에서 시점 전환이 허용될 때 사용합니다. `HLL1`은 고척돔 실내 상태, `VWR1`은 관람 시점에 사용합니다. 프로야구장 야간에는 `r.KOOP.PitchLights 0`과 `1`을 같은 자리에서 비교합니다.

직접 보기는 외형과 이동을 살피는 모드입니다. 방문, 시간과 시민 행동은 연동 모드에서 원본 창과 F8로 전환해 확인합니다. 원본만 있는 경우, 선택 부품이 빠진 경우, 혼합 등급, 전체 등급을 같은 시점에서 비교합니다. 재입장, 킬로미터 경계 통과, 먼 거리, 회전 중 그림자와 반짝임도 확인합니다.

### 실측 간판

- 상호, 벽면, 글꼴은 브라우저의 `public/data/street-signs`와 `street-signs-list.js`에서만 편집합니다. 원본과 같은 500 m 셀과 주변 290 m 검색으로 벽면을 찾습니다. 벽이나 공간이 맞지 않으면 원본의 제외 판정을 유지합니다.
- PC 동기화는 로컬에서 같은 글꼴과 글자 그리기 함수를 사용합니다. 조사 간판은 동서 경계를 원점에, 남북 중앙을 원점에 맞춘 8 km 구역 단위로 모읍니다. 일반 간판과 다른 구역의 글자 위치가 연쇄적으로 바뀌지 않게 합니다. 글꼴이나 조사 자료가 바뀌면 간판 캐시를 갱신합니다. `npm run test:pc-district-paint`로 명동 네 셀과 기존 보문 배치를 함께 확인합니다.

### 돌출 글자

- `raisedLetters`는 조사 자료에 깊이가 지정된 셀에만 붙입니다. 상호별 모델을 만들지 않습니다. 원본이 그린 앞면과 두 뒷면이 같은 글자이고 지정된 깊이 비율과 일치할 때만 윤곽을 잇습니다. 작은 활자, 평면 인쇄, 가장자리가 잘린 마스크는 원본을 유지합니다.
- 언리얼 시네마틱의 가까운 단계는 원본 알파 경계를 따라 획의 바깥과 속공간에 옆면을 만들고 모서리를 최대 1.6 mm 둥글립니다. 기존 조명과 젖은 표면 처리를 공유합니다. 전환은 화면에서 셀이 차지하는 크기로 정하고 먼 단계와 기본 모드는 기존 메시를 사용합니다. 재생성에 실패하면 원본 패키지를 엽니다.

### 구주성과 회령의 계절 변화

- 구주성과 회령 산책로는 원본 `createScenery`의 겨울과 여름 표시 범위를 비교해 잎만 분리합니다. 회령의 교각과 버드나무 열두 그루, 구주성 성벽은 같은 기준점을 유지합니다. 잎에는 양면 투과를 적용합니다. 구주성의 알파 해시는 언리얼에서 0.5 마스크로 근사합니다.
- 활성화된 원본 메시와 버드나무의 선형색을 `NDS1`로 보냅니다. 온성 교통공원은 연습장 바닥과 운전자를 분리합니다. 원본이 떠나거나 실내로 이동하면 숨깁니다. 지형과 충돌, 계절 계산은 원본을 따릅니다. 노드 이름이나 잎 구간을 바꿀 때 `npm run test:pc-district-paint -- --sanitize`로 계절별 삼각형 수와 재진입을 확인합니다.

### 온성 교통공원 실습 차량

- `north-onsong-drive.js`가 차량을 표시하는 동안만 기존 `ACT1`에 연결합니다. 차체와 운전자는 원본 정점을 그대로 쓰며 연습장과 함께 숨깁니다. 바퀴 축과 움직이는 부분의 범위는 `north-onsong-cars.js`에서 읽습니다.
- 처음 보이는 시점의 모델을 한 번 전송하고, 이후 한 대에 84바이트로 경사와 위치, 바퀴 평면의 두 변형 가중치를 보냅니다. 시각, 날씨, 보행자 앞 정지, 충돌은 원본이 처리합니다. 바퀴 구조를 바꾸면 `test:pc-district-paint`로 주행 중 합류, 정지, 재출발 때 정점과 법선, 색을 비교합니다.

### 온성 가로등 모델

- 가로등의 기준점은 전구 중심입니다. `public/app-ext/north-onsong-post.js`의 압축 메시와 `north-onsong-paint.js`의 색 띠를 함께 읽습니다. 발광 띠가 있는 유리만 따로 조절합니다. `north-onsong-cable.js`에서 전선의 단면과 처짐을 가져옵니다.
- 원본 모델과 함께 기둥 곡면을 보강한 PC용 모델을 준비합니다. 원본 점과 UV 경계를 유지하고 새 점의 위치만 법선으로 보간합니다. 이 곡률은 근사치입니다. `fixtures/onsong`에 전용 모델이 있으면 해당 등급에서 우선합니다. 교체할 때 전구 기준점, 바닥과 전선 접점을 유지합니다. 가로등의 이동과 점등 시각은 원본 게임에서 수정합니다.

### 온성 가로등 실시간 연동

- `north-onsong.js`가 만든 전구와 전선 행렬을 원본 장면에서 읽습니다. 경사지의 전선은 두 끝의 높이를 따르고 중력 방향으로 처집니다. 원본이 행렬을 바꾸거나 기준 타일이 바뀔 때만 위치를 갱신합니다.
- `KXB1`의 비트 값 8과 가로 시설물 전송이 모두 켜지고 모델이 있을 때만 `ONS1`을 보냅니다. 전구는 원본의 발광 세기를 따릅니다. 노면은 원본 조명표의 세기를 사용하며 기존 가로등과 조명 수 한도를 공유합니다. 실내, 단면 보기, `--base`에서는 끕니다. `node tools/pc/world/test-stops.mjs --sanitize`로 밝기와 경사, 장면 해제, 손상된 데이터를 점검합니다.

### 등대의 등실과 렌즈

- 실사 모드에서 [검토한 등대 14곳](Source/KOOPWorld/Public/KoopBeaconSites.h)의 원본 `_glow` 부분만 가공합니다. 먼저 [울산](../../scripts/lib/ulsan/lighthouses.mjs), [영도](../../scripts/lib/nampo/yeongdo.mjs), [울릉도와 독도](../../scripts/lib/east-sea/common.mjs)의 생성 규칙을 확인합니다. PC 전용 교체본을 우선하며 위치, 충돌, 색과 [점등 시간](../../src/landmarks/glow.js)은 원본을 따릅니다.
- 등실 17개의 이음매와 높이를 복원해 금속 테두리와 고무 패킹을 맞춥니다. 높은 창은 평면을 유지합니다. 노출된 짧은 렌즈에는 가운데가 볼록한 띠와 상하 프리즘을 만듭니다. [프레넬 렌즈 원리](https://www.nps.gov/articles/fresnellens.htm)를 참고했습니다. 단면, 굴절과 광학 장치의 깊이는 추정치입니다. 실제 항로표지의 점멸 신호를 재현하지 않습니다.
- `node tests/pc-unreal.mjs`에서 원본 지도와 등실 수, 1/16 cm 격자의 방향과 외곽선을 검사합니다. 창이나 출입구에 딸린 등은 원본을 보존합니다. 형상이 맞지 않으면 원본으로 돌아갑니다. 변환 로그에서 `KOOP_BEACON`을 확인합니다. 울산 간절곶의 전시 등롱과 등대에 접근한 뒤 수평선 방향으로 멀어지며 노을과 밤의 밝기를 비교합니다.

#### 등대 난간과 등실 고정구

- [원형 파이프](../../scripts/lib/leveled-kit.mjs)의 원본 점과 표면 방향에서 반지름을 구합니다. 등록한 9곳의 수평 고리 42개와 세로 부재 390개에 적용합니다. 사각 기둥과 곡선이 맞지 않는 면은 유지합니다.
- [울산](../../scripts/lib/ulsan/lighthouses.mjs)의 같은 축에 놓인 기둥과 고정구는 가려진 부분을 한 번만 만듭니다. 고정구 112개의 말린 턱과 육각 홈 볼트 448개의 단면은 추정치입니다. 원본의 도장과 건물 재질을 공유합니다.
- `node tests/pc-unreal.mjs`에서 고리 수, 끝단과 1/16 cm 격자의 면 방향을 확인합니다. 변환 로그의 `KOOP_GALLERY`를 확인한 뒤 간절곶 전망대의 난간 기둥과 독도 등대의 원형 손잡이를 둘러봅니다.

#### 나나이트를 사용할 수 없을 때

- 실사 모드와 1080p 모드의 등실과 난간은 [나나이트 대체 메시](https://dev.epicgames.com/documentation/en-us/unreal-engine/nanite-virtualized-geometry-in-unreal-engine?application_version=5.6)를 함께 준비합니다. 지원하는 GPU는 나나이트를 씁니다. 지원하지 않는 GPU는 근거리에서 LOD0을 쓰고, 화면에서 작아지면 같은 패키지 안의 원본 LOD1로 전환합니다. 기본 화면과 전용 PC 교체본 선택은 그대로입니다.
- 근거리 대체 메시의 목표 상한은 등실 3만 면, 난간이 있는 건물 11만 면입니다. 두 등대를 한 모델로 묶는 장소가 있으므로 원본의 크기와 화면 점유율에 따라 전환합니다. 이 설정은 대형 건물에 적용하지 않습니다.
- 변환 로그의 `KOOP_COASTAL_LOD`에서 두 단계의 면 수를 확인합니다. 스태틱 메시 편집기에서 `Ctrl+N`으로 나나이트와 대체 메시를 번갈아 보고, LOD1에서 원본 창과 난간이 남아 있는지 확인합니다. 실제 기기에서는 멀어졌다가 다시 접근하며 전환 시점, 그림자와 GPU 시간을 확인합니다.

### 경복궁 경회루

[경회루 변환기](../../tools/pc/world/palace-survey.mjs)는 브라우저에서 접근할 때 쓰는 [배치표와 재질](../../src/landmarks/palace-detail.js), [중복 면 제거](../../public/palaces/delivery.js), [창호와 조명](../../public/palaces/hall.js)을 함께 읽습니다. 경복궁의 원점과 방향은 그대로 두고 경회루 자리만 바꿉니다. 현재 원본 99,318개 삼각형에서 4,800개를 덜고 실측 자료 651,064개를 넣어 745,582개가 됩니다. 별도 배치나 충돌체를 추가하지 않습니다. 경복궁의 나머지 전각은 기존 모델을 씁니다.

`detail`에 직접 제작한 모델이 있으면 그 자리는 비워 둡니다. 별도 `ultra`는 계속 먼저 읽습니다. 생성한 경회루는 시네마틱에서 Nanite를 쓸 때 선택합니다. 원본 전용 실행과 변환 실패 시에는 경회루가 포함된 경복궁 원본 전체를 유지합니다. [표면 처리](Source/KOOPWorldEditor/KoopSurveyFinish.h)는 원본의 정점 음영과 선형 색 보정을 분리해 단청이 하얗게 잘리는 것을 줄입니다. 북쪽 지붕과 남쪽 현판을 번갈아 보며 젖은 기와, 눈이 쌓인 석재와 그늘진 공포를 비교합니다. 창호지 너머의 불빛, 일몰과 재진입도 확인합니다.

[국가유산청 디지털 국가유산 경복궁 경회루](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13984207324387057553&order=1&type=1) 자료를 [공공누리 제1유형](https://www.kogl.or.kr/info/licenseType1.do)에 따라 게임에 맞게 변환했습니다. 배치와 날씨에 따른 표면 변화는 추정입니다. [출처 목록](../../docs/SEOUL-PALACE-WALKS.md)과 내보낸 모델의 `credit`, `license`를 함께 유지합니다.

### 궁궐과 종묘의 연못

[연못 변환기](../../tools/pc/world/palace-ponds.mjs)는 선택한 궁궐과 종묘에 한해 브라우저의 [배치표](../../public/palaces/pond-plan.js)와 [생성기](../../public/palaces/ponds.js)를 오프라인 페인트 페이지에서 실행합니다. 바닥과 난간을 직접 복제하지 마세요. 현재 10곳에 34,248개 삼각형, 화강석 지도 한 장과 소나무 24그루를 씁니다. 경회루, 향원정, 춘당지는 원래 지형의 물을 이용합니다. 창덕궁 후원의 네 곳과 덕수궁 한 곳, 종묘 두 곳은 생성기가 제공하는 수면을 씁니다.

각 연못은 그 중심을 포함하는 1 km 구역에서 불러오고 내립니다. 연못과 나무 높이는 이미 해발 기준이므로 지면을 한 번 더 더하지 않습니다. 바닥, 수영과 난간 충돌은 웹과 같은 판정을 유지합니다. Chromium 없이 처음 준비하거나 변환이 실패하면 기존 지형과 지도 수면을 그대로 둡니다. 준비 후 `node tests/palace-ponds.mjs`와 `npm run test:unreal`로 돌다리 경사와 수면 선택을 확인합니다. 에디터에서는 세 다리의 난간 틈, 섬의 소나무, 후원과 종묘를 왕복할 때의 수면을 봅니다.

언리얼 시네마틱에서만 석축에 [화강석 결과 물자국](Source/KOOPWorldEditor/KoopGardenFinish.h)을 더합니다. UV0과 원래 색은 그대로 두고, UV1에는 면의 방향에 따라 연못 안의 거리를 cm로 기록합니다. 성문과 같은 광물 지도를 씁니다. 취향교 목재와 섬 흙바닥은 원본 생성기가 알려 준 구간으로 구분해 돌결과 물자국을 입히지 않습니다. 수면보다 10 cm 높은 경계와 그 위 22 cm의 색 변화는 원본 석축을 따릅니다. 물기가 스민 폭과 이끼 무늬는 추정입니다. 수면 높이가 없거나 기본 모드면 이 효과를 끕니다. 다리를 천천히 건너며 난간은 맑은 날에 건조하고 빗속에서는 젖는지, 수면에 닿은 돌의 얼룩은 카메라가 움직여도 제자리에 있는지 확인하세요.

윤곽과 섬, 다리는 Overture Maps와 OpenStreetMap 기여자 자료를 사용합니다. 높이와 석재, 나무 크기는 추정입니다. [자료 이용 조건](../../LICENSE-DATA.md)과 변환 결과에 남긴 출처를 유지합니다.

### 창덕궁 인정전

[인정전 원본](../../contributions/assets/changdeokgung.json)에 [웹의 재질 설정](../../src/surface-highlights.js)을 적용합니다. [변환기](../../tools/pc/world/hall-light.mjs)는 다섯 재질 이름과 압축 좌표의 원점, 축척을 확인합니다. 웹에서 모델을 다시 내보내 좌표가 달라지면 먼저 `uPalaceFrame`을 맞춥니다. 언리얼 기본 모델에만 `palaceSurface`를 기록합니다.

[인정전 재질](Source/KOOPWorldEditor/KoopPalaceFinish.h)은 복원한 모형 좌표와 면 방향을 씁니다. 월대 양쪽의 등불, 위아래 창방의 꽃무늬, 기와 골, 금속, 창호의 마름모를 낮과 밤에 확인합니다. 화면에서 작아진 무늬는 픽셀 폭에 따라 흐려집니다. 회전 배치해도 무늬가 건물에 붙어 있어야 합니다. 별도로 제작한 교체 모델의 재질은 유지합니다. 원본은 KO-OP (yj-yu/koreaworld-rpg), CC BY-SA 4.0입니다.

[현판 변환기](../../tools/pc/world/palace-ink.mjs)는 내보낼 때만 로컬 Chromium에서 웹이 그린 글자를 가로와 세로 네 배로 다시 그립니다. 한자 글꼴을 준비해 두세요. 한 장(1024 x 256, 내보낸 파일 약 1 MiB)의 지문을 목재와 금속이 공유합니다. 두 부재가 확인되고 세 글자가 구별되어야 원본 모형의 임시 글자를 뒤로 옮깁니다. 글꼴이나 Chromium이 없으면 기존 글자를 유지합니다. 글꼴만 설치한 경우 `npm run pc:sync -- --target unreal --force`로 다시 만듭니다. 정면에서 오른쪽부터 仁政殿으로 읽히고 비스듬히 봐도 테두리가 남는지 확인합니다.

[양각 가공](Source/KOOPWorldEditor/KoopPalaceRelief.h)은 기울어진 목재의 앞면 삼각형 두 개만 교체합니다. 네 모서리를 찾고 웹의 글자 농도로 획을 최대 13.6 mm 올립니다. 이 높이와 금박의 결은 근접 표현을 위한 추정치입니다. [성문 현판의 분할 방식](Source/KOOPWorldEditor/KoopTabletLods.h)을 재사용하며, 글꼴이 가장자리까지 닿거나 네 모서리를 확인할 수 없으면 평면 채색을 유지합니다. 일반 렌더링은 화면 크기 0.54에서 원래 목재로 돌아가고 Nanite는 양각에서 필요한 면을 선택합니다. 한 재질과 한 조명 시간표를 공유합니다. `KOOP_INJEONGJEON` 로그를 확인하고 측면에서 획의 그림자와 거리별 글자 방향을 비교합니다.

### 종묘 정전

[정전 네 부재](../../contributions/assets/jongmyo.json)의 순서와 꼭짓점 수를 확인한 뒤 [웹의 재질 설정](../../src/surface-highlights.js)과 [조명 시간표](../../src/landmarks/glow.js)를 그대로 사용합니다. [변환기](../../tools/pc/world/hall-light.mjs)는 이전 형상을 재사용할 때에도 원본 발광색부터 다시 읽습니다. 목재와 기와는 각각 다른 반사색으로 칠하고, 야간 등은 웹의 밝기를 따릅니다. 월대와 별도 제작한 교체 모델에는 이 반사광을 더하지 않습니다.

[정전 반사광](Source/KOOPWorldEditor/KoopHallLight.h)은 회전된 면의 방향과 원래 칠을 한 번씩 적용합니다. 방향 세 값과 밝기 두 값은 `World.json`의 `shrineBounce`로 전달합니다. 웹의 수식이 바뀌면 변환기의 수식 확인과 셰이더를 함께 수정합니다. 새로 변환한 뒤 낮, 해질녘, 밤에 월대에서 정전을 바라보고 뒤로 돌아가 목재와 기와의 반사광을 비교합니다. 원본은 KO-OP (yj-yu/koreaworld-rpg), CC BY-SA 4.0입니다.

[목재 가공](Source/KOOPWorldEditor/KoopJeongjeon.h)은 [원본 생성기](../../scripts/blender/gen_hero_jongmyo.py)의 앞뒤 기둥 40개를 연결된 면으로 찾습니다. 네 단면에서 중심, 반지름, 높이, 칠을 읽어 배흘림을 보간합니다. 끝의 둥근 모서리와 세로 자국은 근접 표현을 위한 추정입니다. 원본의 `Timber_Dancheong`만 `shrineSurface`로 구분해 PC 상세 모드에서 사용합니다. 별도 교체 모델과 다른 건물에는 적용하지 않습니다.

`KOOP_JEONGJEON_TIMBER`와 `KOOP_LANDMARK_LOD` 로그를 확인합니다. Nanite용은 원주를 144구간으로, 일반 렌더링용은 36구간으로 나눕니다. 일반 렌더링의 화면 크기가 0.63 아래로 내려가면 원본을 씁니다. 회랑에서 앞뒤 기둥의 배흘림, 주춧돌과 이음부, 조명 방향을 차례로 봅니다.

[소나무 결](Source/KOOPWorldEditor/KoopPine.h)은 에디터에서 한 번 만드는 512 x 512 무늬입니다. 기둥 40개가 함께 쓰며 전체 밉을 포함해 약 1.33 MiB입니다. [칠과 빗물](Source/KOOPWorldEditor/KoopJeongjeonFinish.h)은 세로 방향의 틈과 밑동의 젖은 정도를 색, 법선, 거칠기, 반사광에 반영합니다. 회랑의 무늬가 끊기지 않고 카메라를 움직여도 기둥에 붙어 있는지, 멀리서 원색으로 돌아오는지 봅니다.

[판문과 철물](Source/KOOPWorldEditor/KoopJeongjeonDoors.inl)은 원본 신실 19칸의 판재 228장과 마름모 장식 684개를 따릅니다. 네 귀의 높이와 틈을 지켜 판재에 두께와 둥근 모서리를 주고, 따로 들어온 철물의 두 삼각형이 같은 가로변을 공유할 때만 하나로 가공합니다. 확인할 때 옆으로 걸으며 위아래 철물과 가운데 못의 돌출, 문 사이의 틈을 살펴보세요. 금속과 판재도 기둥과 같은 텍스처를 씁니다.

[말아 올린 발](Source/KOOPWorldEditor/KoopJeongjeonBlinds.inl)은 칸마다 원본 네 면에서 굴곡과 폭을 읽고, 띠 76개와 고리 76개를 원래 위치에 둡니다. 가까이서는 갈대마다 굴곡이 있고 양쪽 끝에 말린 단면이 보입니다. 거리용은 단면의 나선을 덜고 끈과 매듭을 단순화합니다. 끈의 세 가닥은 화면에서 간격이 좁아지면 매끄럽게 사라집니다. 기둥부터 발까지 합친 목재 한 벌은 근접 1,733,034개, 거리 116,584개, 원경은 원본 23,854개 삼각형입니다.

[기와 지붕](Source/KOOPWorldEditor/KoopJeongjeonRoof.h)은 `Roof_Giwa`의 긴 경사면 2개와 익실 경사면 4개를 각각 읽습니다. 원본의 수키와 줄 296개를 기준으로 본전은 336줄씩, 익실은 35줄씩 놓습니다. 각 줄은 경사면을 따라 33장과 15장씩 겹칩니다. 성문과 [같은 기와 겹침](Source/KOOPWorldEditor/KoopTileLap.h)을 쓰고 근접용에서 가장자리에 두께를 더합니다. 용마루 양쪽의 끝점과 처마 아래 닫힘을 확인하세요. 거리용은 겹침을 덜고 원경은 원본 13,952개 삼각형을 유지합니다.

[처마 맨 앞줄](Source/KOOPWorldEditor/KoopJeongjeonEaves.inl)은 원본 수막새 296개의 중심, 칠, 반지름과 돌출 길이를 읽습니다. 새로 넣은 줄의 끝은 가까운 원본 두 개와 해당 경사면에 맞춥니다. 각 지붕 면에서 수막새 사이에만 암막새를 놓습니다. 여섯 면을 합쳐 수막새 812개, 암막새 806개입니다. 테두리와 턱을 포함한 지붕 전체가 근접 4,223,856개, 거리 168,248개 삼각형입니다. 수량과 단면은 게임 원본을 세분한 추정치입니다.

[서측실 보수 기록](https://portal.nrich.go.kr/kor/inventoryUsrView.do?m_number=128&menuIdx=597)에는 용문 암막새와 봉황문 수막새가 나옵니다. [정전 기와 재질](Source/KOOPWorldEditor/KoopJeongjeonGiwa.h)은 성문에서 쓰는 [압인 무늬](Source/KOOPWorldEditor/KoopTilePress.h)를 공유합니다. 곡선과 펼친 날개는 기록에 나온 주제를 게임에 맞게 그린 추정 표현이며 다른 경사면에도 같은 무늬를 씁니다. 가까이서 봉황의 방향과 수막새 옆면의 입자를 살펴보세요. 비가 오면 볼록한 부분보다 기왓골이 더 젖습니다. 멀어지면 원래 칠과 밝기로 돌아갑니다.

[정전 월대](https://www.gogung.go.kr/ebook/access/ecatalogt.jsp?Dir=136&callmode=admin&catimage=&eclang=ko&start=68&um=s)의 [박석 가공](Source/KOOPWorldEditor/KoopBakseokFit.h)은 웹 모델 윗단 138곳과 아랫단 133곳에서 윗면과 네 옆면을 짝짓습니다. [종묘 삼도 박석 조사](https://data.kigam.re.kr/ieg/cmmn/downloadFile.do?fileName=G150303.PDF#page=12)에 나온 평균 65 x 46cm를 나누는 간격으로 삼았습니다. 월대의 돌 10,576장과 무늬는 게임용 추정치입니다. 같은 단에서 반대편에도 박석이 이어지는 틈만 좁힙니다. 세 계단과 신로, 주춧돌은 원래 위치에 둡니다.

[근접 가공](Source/KOOPWorldEditor/KoopBakseok.h)은 내부 교차점마다 세 돌이 만나는 지점을 두 곳으로 나누고 맞닿는 모서리 양쪽에 같은 굴곡을 새깁니다. 거리용은 네 돌이 만나는 모양으로 단순화합니다. 돌 가장자리와 줄눈은 원래 높이에서 최대 1.36cm만큼 내려갑니다. 충돌 높이는 웹과 같습니다. `KOOP_BAKSEOK`을 확인한 뒤 두 단을 오가며 줄눈과 비에 젖은 결정이 보이는지 살펴보세요. 성문과 화강암 지도를 공유합니다. 석재 부재 전체는 근접용 1,693,180면, 거리용 129,220면, 원본 12,726면입니다. 원본이 UV0이나 UV1을 쓰기 시작하면 원본을 유지합니다.

### 경주 첨성대

[원본 모델](../../scripts/blender/gen_cheomseongdae.py)에는 꼭짓점 색이 있고 재질은 없습니다. [언리얼 변환](../../tools/pc/world/landmark-light.mjs)은 기본 모델의 `Cheomseongdae` 부분에 [웹의 표면 설정](../../src/surface-highlights.js)과 [조명 규칙](../../src/landmarks/glow.js)을 적용합니다. 변환한 형상을 재사용해도 매번 최신 값을 읽습니다. 교체 모델과 별도 그림이 있는 부재는 그대로 둡니다.

같은 방문에서 한낮, 해질녘, 밤 순으로 바꿉니다. 현재 광량 비율은 0, 0.55, 1이고 따뜻한 빛이 돌마다 다른 바탕색을 따릅니다. 조명색과 거칠기를 고칠 때는 웹에서 조정하고 `npm run pc:sync -- --target unreal` 뒤 `World.json`에서 이 부재의 `lampTint`, `lampPower`, `roughness`를 확인합니다. 모델 배포 시 [데이터 이용 조건](../../LICENSE-DATA.md)과 원본의 CC BY-SA 4.0 표시를 유지합니다.

[언리얼 가공](Source/KOOPWorldEditor/KoopObservatory.h)은 같은 원본의 27단에서 앞면과 네 귀퉁이가 모두 이어지는 돌 362개를 찾습니다. 앞면은 양 끝 반지름 안에서 둥글게 깎고 줄눈과 모서리의 깨진 자리는 돌마다 다르게 냅니다. 돌 색과 맞물리는 모서리는 원본을 따릅니다. [성문과 같은 화강암](Source/KOOPWorldEditor/KoopGateStoneFinish.h)을 비어 있는 UV0에 씁니다. [투광](Source/KOOPWorldEditor/KoopObservatoryWash.h)은 창 안쪽까지 빛이 차지 않게 바깥 면의 방향과 높이를 따릅니다. 원본 구조가 달라지면 가공을 건너뜁니다.

[기단과 돌보](Source/KOOPWorldEditor/KoopDressedStone.h)는 꼭짓점 여덟 개와 여섯 면의 연결로 식별합니다. 기단석 20개, 창 양쪽 돌 2개, 몸통의 돌보 8개와 정상부 돌 4개의 가장자리에 38 mm 폭으로 분할을 집중합니다. 돌이 만나는 높이와 창 뒤의 어두운 벽, 안쪽 벽체는 그대로 유지합니다. 모서리의 마모는 사진을 참고해 추정했습니다.

[석재의 얼룩](Source/KOOPWorldEditor/KoopGraniteWear.h)은 건물 좌표에서 계산합니다. 돌마다 마른 자리와 산화색의 양을 달리하고, 낮은 기단과 물이 흘러내리는 방향으로 지의류와 흰 반점을 더합니다. 가까운 두 단계에서 같은 계산을 쓰며 UV1에 두 값을 굽습니다. 비어 있는 UV1이 필요하므로 새 그림을 그린 모델에는 이 처리를 생략합니다. 표면은 성문의 기존 화강암 맵을 두 크기로 읽습니다. 성문에는 얼룩 값을 0으로 넘깁니다. 창 뒤는 투광과 격자 무늬를 끕니다.

`KOOP_CHEOMSEONGDAE`와 바로 앞 `KOOP_LANDMARK_LOD` 로그에서 근접용 1,143,710개, 일반 렌더링용 135,806개, 원경 원본 4,250개의 삼각형 수를 확인합니다. [검사](BuildTools/observatory.cpp)에서는 창 안쪽과 위아래 돌, 19단과 25단 장대석을 웹과 같은 위치에서 봅니다. [한국민족문화대백과사전](https://encykorea.aks.ac.kr/Article/E0002925)에서 구조를 확인했고, [Mosbatho의 사진](https://commons.wikimedia.org/wiki/File:Cheomseongdae_%EC%B2%A8%EC%84%B1%EB%8C%80.jpg)은 돌의 마감만 참고했습니다. 사진은 게임에 넣지 않습니다.

### 여의도 63빌딩

- [브라우저 모델](../../scripts/blender/sky_63.py)의 낮 유리와 사무실 점등은 같은 그림의 서로 다른 영역을 쓴다. `UV0`와 반대편에서 좌우가 바뀌는 `UV1`을 함께 유지한다. [사진과 설계 근거](../../scripts/blender/sky_63.md)를 참고하고 기존 로비 위 두 층, 설비층, 전망대와 별관은 그대로 둔다. 전용 모델이 우선이다.
- 실사와 1080p 모드의 [외벽](Source/KOOPWorldEditor/KoopYeouidoGlass.h)은 창 4,992칸의 테두리, 패킹과 유리를 한 메시로 만든다. 창 중심의 약 2 mm 휨, 4 cm 안쪽의 유리, 굴절률 1.52와 표면 마감은 추정이다. 꼭짓점의 RGB는 원본 색을 유지하며 알파로 재질을 구분한다. 원본에서 새로 알파를 사용하면 보강을 건너뛴다.
- 변환 로그에서 `KOOP_YEOUIDO`와 `KOOP_LANDMARK_LOD`를 찾는다. 나나이트 412,062면, 가까운 대체 외벽 92,574면, 먼 거리 원본 718면이다. 강변에서 해질녘 구름의 반사를 보고 가까이서 옆으로 이동해 유리의 반사와 불빛의 가림을 확인한다. `node tests/pc-unreal.mjs`에서 두 그림 좌표와 이음새, 원래 면과 입력이 바뀔 때의 복귀를 검사한다.

### 롯데월드타워 외벽

- `models/heroes/lotte-tower`의 `Jamsil_Curtain`을 사용합니다. [원본 제작기](../../scripts/blender/station_jamsil.py)의 두 날개와 60층에서 접은 그림을 따라 120층 15,360칸을 찾습니다. 로비, 차양과 서비스 구간은 그대로 둡니다. 자동 생성한 PC 출입구 부품과 함께 쓸 때 원본 벽의 해시와 패키지 이름이 같아야 합니다. 별도 패키지와 교체한 벽은 그대로 사용합니다.
- 실사 모드와 1080p 모드에서 나나이트를 지원하면 입체 외벽을 사용합니다. 유리는 테두리에서 5 cm 들어가며 환기구 두 개가 그려진 440칸에는 가로 날개 8,800개를 만듭니다. 깊이와 재질은 추정값입니다. UV0의 낮, 밤, 법선과 표면 지도를 보존하고 UV1로 금속과 패킹을 구분합니다. 층별 점등은 기존 게임에서 관리합니다.
- 나나이트를 사용할 수 없는 기기에서는 층별 창 한 칸을 두 삼각형으로 이은 LOD1을 사용합니다. 현재 외벽 전체는 31,304면입니다. UV1의 가로 값이 2 이상인 면에서만 재질로 창틀의 깊이, 패킹과 환기 날개를 표현합니다. 가려지는 폭은 시선 방향에 따라 바뀌며, 멀리서는 원래 그림이 남습니다. 이 대체 모델은 실물 돌출부의 그림자를 만들지 않습니다.
- 원본 야간 그림에서 양쪽 유리가 같은 불빛을 내는 창만 안쪽 벽과 천장, 블라인드에 시차를 줍니다. UV1의 세로 값으로 가림 높이를 읽고 두 단계에 같은 방을 그립니다. 기존 빛을 곱하는 방식이므로 꺼진 창은 켜지지 않습니다. 옥상 교차 조명과 모호한 무늬는 건너뜁니다. 창이 작아지거나 시선이 벽과 나란해지면 원본으로 부드럽게 돌아옵니다.
- 실사 외벽은 원본의 젖은 정도, 강수량과 적설량을 따릅니다. 유리에 맺힌 물방울과 비가 올 때 흐르는 자국을 따로 그리며 멀리서는 젖은 표면만 남깁니다. 눈은 위를 향한 턱에만 쌓입니다. 처마 아래 출입구와 로비, 창 안의 불빛은 유지합니다. 비가 그치거나 멀리서 볼 때 물자국이 계속 움직이지 않는지 확인합니다.
- `npm run test:unreal`에서 유리창의 넓이, 방향과 1/16 cm 격자의 경계를 확인합니다. 변환 로그에서 `KOOP_JAMSIL_CURTAIN`과 `KOOP_LANDMARK_LOD`를 확인한 뒤 로비에서 처마를 올려다보고, 석촌호수 쪽에서 해가 질 때 옆면을 확인합니다. 원본의 창 배치나 도면이 달라지면 원래 모델로 돌아갑니다.

### 롯데월드타워 꼭대기 철골

- `Jamsil_Structure`의 지붕 위에서 길게 이어지는 네 면을 따라 부재 370개를 찾습니다. 원래 단면과 접합 위치를 유지하면서 모서리를 둥글게 말고, 굵은 부재 양쪽에는 육각 볼트 2,640개가 들어가는 홈을 냅니다. 모서리 반경과 체결 방식은 추정입니다.
- 같은 네 꼭짓점을 반대 방향으로 덮은 내부 끝판 68쌍만 걷어냅니다. 단면이 열린 난간과 외부 끝판, 하부 구조물, 원래 칠과 재질은 그대로 둡니다. 원본과 일치하는 전용 출입구 조합에도 적용하며 작가가 교체한 부재가 우선합니다.
- `npm run test:unreal`로 접합부와 면 방향을 확인합니다. 시네마틱과 나나이트를 켜고 변환 로그에서 `KOOP_JAMSIL_STEEL`을 찾은 뒤 전망대 위와 다리 아래에서 난간 이음매를 살펴봅니다. 나나이트가 꺼지면 `KOOP_LANDMARK_LOD`의 첫 단계에서 볼트와 용접 자국을 덜어내고 370개 부재의 둥근 단면, 연결부와 발판 구멍을 유지합니다. 현재 171,568면입니다. 화면에서 작아지면 조명보다 먼저 두 번째 단계인 원본 철골로 전환합니다.

#### 스카이브릿지 발판

위의 철골과 같은 메시와 재질을 씁니다. 원본 발판 10장의 가로 이음매를 따라 처진 모양을 유지하고, 두 줄의 쇠격자와 가운데 가이드를 만듭니다. [현장 사진](https://v.daum.net/v/20260406093653891)을 참고한 형태이며 구멍의 간격과 깊이 4.8 cm는 추정입니다. `npm run test:unreal`에서 1/16 cm 압축 뒤에도 구멍 3,520개가 모두 열리는지, 양 끝 외에 내부에 막힌 판이 없는지 확인합니다. 다리 위와 아래에서 난간과 원본 조명의 위치를 맞춰 봅니다.

#### 꼭대기 세로 조명

- 실사 모드와 1080p 모드에서 `Jamsil_Crown`의 세로 띠 198개를 따라 조명 케이스 66줄을 만듭니다. 가운데 62줄은 원본 교차 무늬, 바깥 4줄은 고정색을 씁니다. 케이스와 렌즈 3,034장의 치수는 추정입니다. 로비, 다리와 빨간 항공등은 원본을 유지합니다.
- 나나이트에서는 케이스 단면의 세 굴곡을 유지합니다. 대체 모델은 굴곡을 하나로 줄이고 뒷면과 끝을 막습니다. `KOOP_LANDMARK_LOD`의 첫 대체 단계는 현재 50,664면이며 유리와 발광점 위치가 원래와 같습니다. 두 번째 단계는 원본 모델입니다. 석촌호수와 다리에서 멀어져도 조명 무늬와 항공등이 유지되는지 확인합니다.
- `UV0`은 기존 야간 그림과 연결합니다. `UV1`은 원본에서 0이고, 고무에서 가로 값 0.5, 금속에서 1, 렌즈에서 2 이상입니다. 약 6 cm 간격의 발광점은 재질에서 계산합니다. 렌즈의 가로와 세로 비율을 바꾸면 `KoopJamsilLenses.h`의 밝기 보정과 면적 검사도 함께 고칩니다.
- `npm run test:unreal`로 이음새, 방향, 그림 비율과 셰이더를 검사합니다. 변환 로그의 `KOOP_JAMSIL_LIGHTS`를 찾습니다. 낮부터 밤까지 같은 시각의 브라우저 화면과 비교하고, 가까이서 석촌호수 쪽으로 빠질 때 세로 띠의 틈이 보이고 발광점 무늬가 부드럽게 사라지는지 확인합니다.

### 남산타워 대기질 조명

- [관광지 원본](../../public/sites/namsan-tower.js)의 `glow`가 장면에 보이는 동안만 선형 RGB를 보낸다. 등급, 일몰, 시야 거리, 관람 중 소등은 원본이 결정한다. 별도 기상 요청이 없다. 양쪽이 동의한 시네마틱 연결에서 `KXB1`의 값 16과 `NSL1`을 사용한다. 색 12바이트와 머리말 8바이트가 추가되고, 블록이 사라지면 검정으로 돌아간다.
- [동기화 도구](../../tools/pc/world/tower-wash.mjs)는 원본 `wash`의 밝기와 반지름을 16 x 2048 선형 마스크 한 장에 기록한다. 나나이트와 두 대체 단계 외벽의 UV0과 창문 발광을 유지하고 UV1에 원통 방향과 높이, UV2에 축에서의 거리와 법선 방향을 넣는다. 비어 있는 층의 빛은 끈다. 투명 외피나 점광원을 추가하지 않는다. PC 전용 모델과 기존 연결은 그대로다.
- 축이 바뀌면 [투영](Source/KOOPWorld/Public/KoopTowerLight.h)과 [원본 비교](../../tools/pc/world/test-tower-wash.mjs)를 함께 확인한다. `node tests/pc-unreal.mjs`로 네 색, 주간, 먼 지상, 높은 시점, 타일 해제를 검증한다. 실제 기기에서는 전망대 유리가 물들지 않는지, 재진입 시 이전 등급이 남지 않는지 본다.

### 남산서울타워 철골

- [원본 생성기](../../scripts/blender/gen_hero_namsan_tower.py)가 만드는 빨간색과 흰색 철탑 부재, 난간과 지지대의 네 면으로 축과 반지름을 찾습니다. 같은 축에 구부린 강관 끝과 이음쇠를 추가합니다. 이음쇠 모양과 표면 굴곡은 근접 관찰을 위한 추정입니다. 탑 높이, 안테나 위치, 전경과 충돌은 원본을 유지합니다.
- 실사 모드와 1080p 모드에서 해당 등급에 PC 전용 모델이 없을 때 보강한 기본 모델을 사용합니다. 공용 모델의 네 재질 지도와 하나의 재질 슬롯을 유지합니다. `tests/pc-unreal.mjs`에서 원본 GLB로 외곽, 면 방향과 입력이 바뀌었을 때의 복귀를 확인합니다.
- 나나이트를 사용할 수 없을 때는 가까이서 170,744면의 창틀, 이음쇠와 기둥을 표시합니다. 원거리 모델은 26,920면입니다. 밝기가 급변하지 않도록 원본의 사각 기둥 910개만 팔각 강관으로 바꿉니다. `KOOP_LANDMARK_LOD`에서 두 수치를 확인합니다. 등급과 시각을 고정한 상태로 가까이 다가갔다가 멀어지며 꼭대기 철골과 전망대 위아래 조명을 비교합니다.

### 남산 전망대 창틀

- 전망대의 다섯 층은 원본 유리 띠에서 창을 두 삼각형씩 읽습니다. 긴 창을 기울인 각도와 창살 간격, 중간 가로대 높이는 원본에서 가져옵니다. 양쪽 대각선과 UV 경계를 모두 검사합니다. 창틀 두께, 모서리 곡률과 고무 틈새는 추정입니다.
- `--graphics cinematic`에서 전망대 바깥쪽을 비스듬히 보고 `--base`와 비교합니다. 고무 틈새가 모서리에서 끊기지 않고 가로대가 같은 높이로 이어지는지 확인합니다. 좌표를 1/16 cm로 반올림하는 검사는 엔진에서 실제 압축한 결과와 별도로 진행합니다.

### 남산타워 콘크리트 기둥

- 원본 외벽 96면에서 위아래 폭과 방향을 읽고, 경계에서 만나는 점을 유지하면서 곡면을 만듭니다. 같은 색 지도에 그려진 작은 창의 위치를 읽어 안으로 파고 창 주변에 턱을 만듭니다. 3m 간격 줄눈과 폭, 깊이는 연출을 위한 추정입니다.
- 지면에서 위를 볼 때 수평 줄눈이 휘거나 세로 이음새에서 하늘이 비치지 않는지 확인합니다. [검사](BuildTools/tower.cpp)는 1/16cm 반올림 전후에 면 방향을 비교하고 외벽의 두 연결선이 일치하는지 확인합니다. 원본 지도나 형식이 다르면 보강을 건너뜁니다.

### 전시장 층 전환

- 벡스코 제1전시장과 제2전시장에서는 [전시장 공용 코드](../../public/places/forum-space.js)가 로비와 각 방을 표시한다. 로컬 PC 연결도 그 그룹 순서와 표시 상태를 그대로 따른다. 문턱, 승강기, 동선과 충돌 처리는 원본에 둔다. 간판 글자, 화면 내용, 사람 이름과 저장 데이터는 이 경로에 싣지 않는다.
- 같은 세션에서 `KXB1`의 값 4를 지원하면 한 층을 `KWR1` 하나로 읽는다. 로비가 첫 섹션이고 뒤에 전시실이 온다. 같은 층의 문턱에서는 `RMS1`의 8바이트에 섹션 수와 표시 비트를 실어 보낸다. 그동안 다른 방으로 들어가면 가장 최근 상태를 적용한다. 구버전과 기본 모드, 방 구성이 다른 실내에서는 보이는 부분만 한 섹션으로 묶는다.
- 엘리베이터 왕복, 각 전시실 출입, 야간 조명, 퇴장과 재입장을 확인한다. 현재 실내 가구는 정적인 정점과 색으로 보낸다. 움직이는 전시품, 문구와 유리의 외관은 별도로 확인해야 한다.

## English

**One ID per existing site.** The Bongeunsa courtyard is a separate original place beside two buildings. Keep the existing positions of `bongeunsa-yard`, `bongeunsa` and `palace-bongeunsa`. Use the original place catalogue for anchors and visit radii. Sample terrain and nearby collision footprints from that scene. Courtyard vertices already include their ground elevation.

### Updating light and lettering

Register each model ID and its adapter files in [landmark finishes](../../tools/pc/world/landmark-finishes.mjs) for paint that uses the same geometry. The [exporter](../../tools/pc/unreal.mjs) also applies this step on mesh cache hits. Clear old effects and start at the GLB emission. Recalculate from the web colour and schedule on each export. Changing or removing a registration or its adapter invalidates only that base and its dependent additions in the [mesh cache](../../tools/pc/mesh-cache.mjs). Independent authored replacements remain eligible for reuse.

A shared GLB decoder or [raw emission](../../tools/pc/world/landmark-emission.mjs) change requires a national mesh check. Include new source inputs in `pc:sync` and run `node tests/pc-reuse.mjs` to test addition, editing and removal. Use a forced rebuild when only a system font changed.

### Editing a source

1. Edit the original builders for window panes, roof courses, seat layouts, access and activities. Follow the [shared rules](../../docs/CLIENTS.md) and [PC handoff](../../docs/PC-HANDOFF.md). Camera distance and graphics settings must leave collision, scores, outcomes and saves unchanged.
2. Keep the ID, pivot, dimensions, axes and entrances when adding high-end art. Check [registered artist variants](../../docs/PC-LAYERS.md#pc-landmarks) first. `yard-finish.mjs` leaves an existing `detail` variant intact. Fit additions to authored features such as curved roofs, doors and lanterns. Keep PC files out of the web build.
3. Include dependencies and neighbouring terrain in the [input index](../../tools/pc/asset-index.mjs). See the [courtyard builder](../../tools/pc/world/landmark-yards.mjs) and [part extraction](../../tools/pc/world/yard-parts.mjs). Keep provenance, licence, credits and estimate flags. Exclude generated packs and private saves from commits.
4. After pulling browser changes, run `pc:impact` against the previous trace first. Use `pc:sync` to refresh the inputs and `--check` to confirm. An editor-only change can still require compiling the editor and baking the affected assets while the input pack stays current. Follow the [launch guide](README.md#english).

5. Check the same IDs with `--graphics realtime` as well as `--graphics cinematic`. Repeat the same route and time with `--base` for the originals. Keep the [simulation profile](README.md) fixed for timing comparisons.

### Han River crossings

Use the water and crossings from the [shared river builder](../../public/app-ext/han-river.js). Edit the alignment, deck heights, rail paths and travel rules in the game. The [converter](../../tools/pc/world/han-scene.mjs) walks the approaches and spans to collect close railings. Check that the export includes more than the two bridges a single viewpoint can see. Add new dependencies to the Han list in [display inputs](../../tools/pc/world/display-sites.mjs).

Cut triangles at 1 km intervals with matching positions, colours, normals and surface coordinates on both sides. Each tile uses the regular placement queue once. `exhibits/han-…/0` holds water out to the vista, `/1` adds decks and steel at district range, and `/2` adds nearby fittings. Run `node apps/unreal/BuildTools/bridges.mjs` to check seams, face orientation and sample heights on roads and rail spans. Cross Mapo Bridge, check continuity of the river and railings, then return and look for duplicate surfaces. Check placement in the local preview and inspect materials and shadows in UE.

**Surface work** starts in the [concrete source](../../data/shaders/streamer-shaders/hanWater.concrete.1.glsl) and [Mapo cross section](../../public/app-ext/mapo-bridge.js). Preserve the raw colours encoding widths and lane counts and the metric UV channels. The editor compiles the original finish. The game supplies day, dusk and night lighting. Cinematic mode adds normal and reflection detail for shutter ties, bolts, wet roads and snow. Relief and puddles are visual estimates. Pedestrians and tyres follow the existing contact surface. Repeat the Mapo command below with `--base` at the same time for comparison.

**Water** uses the [shared shader](../../data/shaders/streamer-shaders/hanWater.f.glsl) for waves, short wind ripples, raindrops, shallow sediment and the filter that reduces distant glints. Keep the cross-river UV and metric east and south coordinates. A cinematic view receives one `HAN1` sample for wind response, rain, cloud and shade. The time-of-day palette comes from the original material. Unreal supplies scene and sky reflections, absorption and scattering through Single Layer Water. Bed depth and sand are visual estimates. Waves leave the water level and collisions unchanged.

After changing the shared maths, verify that the [editor rules](Source/KOOPWorldEditor/KOOPWorldEditor.Build.cs) and `bridges.mjs` still read the same source as the game. Run `python3 apps/unreal/BuildTools/shaders.py` and `npm run test:pc-weather -- --sanitize` to check both shader targets and the weather link. Under Mapo Bridge, compare pier reflections on clear and rainy days. Look across the water at a grazing angle while crossing a tile boundary. Reflections outside the view depend on the device and engine settings.

**Banpo fountain and bridge lights** use the [game's bridge geometry](../../public/app-ext/han-river.js). Assign each light strip to its midpoint tile once. Keep the source directions for the two curtains, water level, colours and light levels. The game checks the [schedule](../../src/hanriver.js) and precipitation. The Unreal cinematic view divides each original flight interval into three steps along the same trajectory. Hide inactive sections. Leave the ground mesh, shadows and movement queries unchanged.

Use the Banpo command below to inspect both sides at 21:35 in dry weather. At 21:51 or in rain only the bridge lights should remain. At 12:05 check the fountain without the lights. Leave the tile and return to check for duplicates. The [converter test](BuildTools/bridges.mjs) compares source geometry, shader inputs and tile ownership. With a C++ compiler, pass `--native` to check face indices after decoding.

### Live matches

In paired mode, start [football at Jamsil](../../public/sites/jamsil-football/pitch.js) or [a baseball game](../../public/grounds/kbo/scene.js). All eight open parks and the Gocheok interior use the same `kbo-diamond` code. The shared game owns the match, score, camera and controls. Keep the original uniforms, equipment and officials.

The [adapter](../../tools/pc/world/match-source.mjs) sends rest vertices and colours for the ball and equipment once via `KWM1`. After a matching session advertises `KXB1`, `MCH1` carries the field origin, lighting and joint matrices. The Unreal material reads both poses and resets motion on reappearance.

The [original painter](../../public/grounds/kbo/equipment.js) fits both clubs into a single 256 x 192 canvas. When supported, `KSG1` carries the cutout once. Later poses add a four-byte reference to `MCH1`. Hide just the printed panels while the image is missing and on older viewers.

Switch between playing and watching in Jamsil. Leave the Gocheok hall and return. Check the ball, bat, mitts, helmets and both club marks. The `--match` check below compares the original equipment vertices in Three.js and C++. Check the players and officials separately on the shared people stage.

#### People on the field

The [adapter](../../tools/pc/world/roster-source.mjs) selects the visible players, officials and individual ballpark spectators from the [game's people stage](../../public/people/stage.js). It follows body identity, even when uniforms match. A hidden first-person player or someone outside the view disappears with the source. The distant stand crowd uses its own path.

A viewer must advertise both matches and athletes in `KXB1`. A local worker dresses each person from the existing packs and publishes a `KAM1` once. Later `JNT1` blocks carry a field reference and 1,300 bytes per person. Both live and recorded poses feed the same GPU table of 27 joints per body, up to 48 people. Check for old motion when looking away and returning.

Run `npm run test:pc-scenes -- --roster --match --sanitize` with Chromium and a C++ compiler. After an editor bake check both shirts, the ball, caps and officials facing the play. The original window keeps all controls available with an older viewer.

#### Close shots at a match

A cinematic link additionally advertises `KXB1` value 128. Select up to four people within 18 m when the source actually drives their full 66 joint pose. Give the current choices 2 m of priority to reduce churn. Recorded walks and distant bodies keep the ordinary mesh.

The [close fitting](../../tools/pc/world/roster-fine.mjs) reuses citizen faces, hair and clothes and the index welding from skating. `KFA1` carries a `KAM1` mesh and the original surface roughness. The expression holds its initial pose. A single local worker dresses one person at a time and retains eight recent close fittings.

`HRO1` adds 3,172 bytes per actor. Positions and normals use up to four joint weights in the shared table. Match the field and the player ID. Hide the ordinary silhouette only on frames where the close version takes its place. Check entry, exit, first person controls, turning and crossing 18 m for doubles, gaps and motion trails.

#### Jamsil football stand

Use paired cinematic mode. Look across from the east when the [source crowd](../../public/sites/jamsil-football/stands.js) is active. Attendance, team colours, visibility and departure follow the game. These people are scenery. They have no collision or match logic.

[Convert the source seats](../../tools/pc/world/stand-fans.mjs) in draw order. Position, yaw, one of 32 frames and height take 20 bytes per seat, or 190,000 bytes for 9,500 people. The far quads share the [original atlas](../../public/sites/jamsil-football/supporters.webp). [Near and middle meshes](Source/KOOPWorldEditor/KoopSupportMould.h) reuse twenty seated poses from nine street characters. Seat and team colours carry across the transition. Individual faces and cheering poses can differ. Check the 43 cm seat pan and jacket dye around faces and hands. If a citizen is missing, the chairs should stay.

Check a goal, a late join, the LOD transitions and departure. After the crowd option in `KXB1` is negotiated, `MCH1` adds a 16-byte count and origin. Check `KOOP_SUPPORTERS` for close and far triangles per cast. The middle LOD targets 12% of the close faces. Inspect the built mesh to get the actual count.

#### Baseball turf and infield

Inspect the edge of the grass and dirt on the [original grounds](../../public/grounds/kbo/scene.js) in cinematic mode. Move from pitch level to a seat and then overhead. In Jamsil, compare dry and wet clay at the same hour. Watch the darker soil catch the floodlights. Keep the original lines, plate and mowing patterns. In the covered Gocheok hall the floor should stay dry when rain or snow changes.

The stadium attachment retains the original UV0 maps. Only when UV1 is free does it carry local centimetres. The [editor](Source/KOOPWorldEditor/KoopFieldFinish.h) bakes two shared square tiles of 512 and 256 pixels, about 1.67 MiB uncompressed with mips for all parks together. Filter out subpixel detail with distance. Check that no highlights flicker on the move and that a world rebase keeps the pattern still.

#### Window sills and the second rail in Yeosu

Look along the windows at Songdo Campus Town, the Taehwa River in Ulsan and Ungcheon in Yeosu. A sloping sill with a drip groove follows the same storey edge in the day and night maps. Skip areas behind piers and balconies and faces that already receive vertical trim. The original governs distant views and collision.

The windows in Yeosu have two horizontal bars per floor. The [shared reader](../../tools/pc/world/landmark-panes.mjs) measures their separation. Check at short range that light from one pane stays on its side of the rail and that the roof trim remains intact. A change to the spacing or lighting map at the next sync should leave unmatched bays alone.

#### Signs at Gwanghwamun, Sungnyemun and Heunginjimun

Compare cinematic and `--base` on the same visit. Read Gwanghwamun in gold from right to left, Sungnyemun in pale paint from top to bottom, and Heunginjimun in two columns of dark ink on a light board. In daylight, pass at an angle and watch the highlights roll over a stroke. At night check registration with the original illumination. Keep both the tilt of the south board and the quarter turn inside its map.

Run `node tests/pc-unreal.mjs` after a change to the [palace](../../scripts/blender/gen_gwanghwamun_gate.py) or [city gate](../../scripts/blender/gen_hanyang_gates.py) sources. The [editor](Source/KOOPWorldEditor/KoopGateRelief.h) registers all four corners and the inner stripe before shaping the original strokes. Stroke heights of 10.8 to 14.6 mm are visual estimates. UV1 carries coverage and trim, vertex colours carry sampled pigments and UV0 keeps the existing maps. Look for `KOOP_TABLET` on first bake. No separate texture or placement. A layout change keeps the original. Authored replacements keep priority.

With Nanite off, [street tablets](Source/KOOPWorldEditor/KoopTabletLods.h) follow the same half-texel pigment grid. Fit long strips in flat paint and retain corners on the tight gold border and brushwork. The 916,896 triangles across three detailed tablets become 213,083 for conventional rendering (122,181 at Gwanghwamun, 47,200 at Sungnyemun and 43,702 at Heunginjimun). The longer side of the painting sets the transition to the two original triangles using the material footprint at 4K. All three levels keep the night map.

For every vertex of each detailed tablet, compare ink coverage, depth and normal at the same UV on the street mesh. The mean change in depth is under 0.03 mm per tablet and the largest is under 0.59 mm across the three current meshes. These differences measure simplification only. With `r.Nanite 0` approach and retreat, checking the gold highlights and watching for a white flash as the original board returns.

#### Arch stones

[Arch carving](Source/KOOPWorldEditor/KoopGateStone.h) matches each raised face to its inner and outer returns by the edges in the shared `portal` source. Both sides of the three passages at Gwanghwamun use 110 stones in total. Sungnyemun and Heunginjimun use 42 each. The two chord lengths give the curvature. The rounded shoulders and roughly 8.6 mm rise are visual estimates. The keystone projection and passage width follow the originals. Collision stays unchanged.

[Coursed masonry](Source/KOOPWorldEditor/KoopGateCourses.h) reads the joints from the daytime painting. Gwanghwamun uses 15 courses with 119 end joints in its chart. Sungnyemun and Heunginjimun each use eight courses with 47 and 48 end joints respectively. Across the three meshes, recover 268 panels by matching shared diagonals and ease the stone shoulders. The estimated relief is about 5 to 12 mm. Keep the original perimeter against the arches.

Including the arches and coursed masonry, the three bases have 1,686,670 input triangles for Nanite, 138,810 at street level and 6,470 in the originals. All three levels include the same 4,770 untouched triangles for doors, painted ceilings and other parts. Keep both the colour and lighting charts, spreading constant samples only within verified flat swatches. Look for `KOOP_GATE_STONE` on first bake. If the layout or palette fails validation, keep the original. Cross from both sides at a grazing angle, then inspect the soffit at night. Check for daylight in the seams or sliding lights with `r.Nanite 0` too.

[Granite](Source/KOOPWorldEditor/KoopGranite.h) uses a single 512 x 512 linear tile for all three sites, about 1.33 MiB including uncompressed mips. The distribution of quartz, mica and pits and the 0.8 mm texel pitch are visual estimates. Both original paint channels remain intact. UV2 carries centimetres with a stable offset per stone. Look for one `T_V4_Granite` texture after baking.

[Stone shading](Source/KOOPWorldEditor/KoopGateStoneFinish.h) rotates the same map for the broader mottling. Reduce brightness and slope variation as grains fall below pixel size. Compare rain on the outer face, the soffit and the top ledge. Snow should settle only on upward surfaces. At night check the grain against the original illumination. UV2 is zero on untouched geometry and the far level.

#### Tiled roofs of the three gates

Start just below an eave, then look up at a shallow angle and cross the hip. Compare cinematic and `--base` at the same distance. Check the closed end tiles and the scalloped lip above the little flowers at Gwanghwamun. Rain darkens the channels. Snow should collect in the troughs first, leaving the vertical discs and sheltered paint clear.

The [editor](Source/KOOPWorldEditor/KoopGateTiles.h) joins 4,540 measured runs into 1,432 continuous ribs from the [shared generator](../../scripts/blender/gen_gwanghwamun_gate.py). Match the original 20 courses at the palace and 14 at the city gates. The 8.3 mm lip and 13.2 mm trough are visual estimates. Keep the existing roof figures, lime ridges, wall tiles and world transforms. Leave collision to the game. An artist package still wins. An incompatible layout keeps the original part.

With Nanite off, cinematic and realtime 1080p select a street mesh. Keep every lap and fit the round ends to the barrel tiles at seven points instead of thirteen. Across the gates the inputs have 3,377,178 triangles for Nanite and 866,286 for conventional rendering. Use the source in the same package below screen size 0.29. Look across the ends towards the sun with `r.Nanite 0` and `1` and check for gaps and changing shadows.

Look for `KOOP_GATE_ROOF` on the first bake. All three optional meshes together use 3,377,178 input triangles in place of 32,398. They reuse the same colour maps, placements and material slots. This is an editor input budget. Measure cooked bytes, page traffic, shadow stability and frame times on the target device. Run `node tests/pc-unreal.mjs` for the three real models, shared seams, normals, end counts, changed paint and the shader probes.

#### The end tiles at Sungnyemun and Heunginjimun

Compare the light rim and spread wings in [Mark Froelich's photograph of Sungnyemun](https://commons.wikimedia.org/wiki/File:Sungnyemun_Signboard_May_2013.jpg) and the contrast between the pale aprons and dark disks in [the view of Heunginjimun](https://tong.visitkorea.or.kr/cms/resource/27/2536327_image2_1.jpg). Keep the engraving readable from outside each side of the roof. The eastern disks are too indistinct to identify the design. Leave the wings off those centres. [The curves and fired grit](Source/KOOPWorldEditor/KoopTilePress.h) are original game art. Colours, wear and the extra 18.3 mm at the lower point are estimates. The photographs are references only.

The two city gates have 928 aprons and 912 end disks across both storeys. Keep the palace eave painting intact. Reuse the triangles and material slot with one shared 512 x 512 linear map (about 1.33 MiB with uncompressed mips). Look for `T_V4_Press` and its `KilnPress` input after the first bake. Check for a seam down the disk at both levels of detail and for sparkling grit when moving past wet clay.

#### Timber under the eaves

Walk under both rows at Gwanghwamun. Check the flowers between rows and the 64 diamond grilles. Look for 28 pairs of spiral shutters at each city gate, ivory at Sungnyemun and pale green at Heunginjimun. Compare the outlines in daylight and at night, then back away slowly. Rain gives the outer flowers a sheen. Sheltered beams and shutters should stay dry and clear of snow.

The [editor](Source/KOOPWorldEditor/KoopGateTimber.h) distinguishes the [palace paint](../../scripts/blender/gwanghwamun_paint.py) from the [city gate paint](../../scripts/blender/gen_hanyang_gates.py) at the same UVs. It fits 1,984 rounded rafters to the tapered panels, follows the actual spiral in the atlas and samples the palette once per bake. The curvature and cutting depth are visual estimates. Keep both maps on UV0. Reserve UV1 for the editor, preserve each gate's emissive tint and let authored art take precedence.

Check for `KOOP_GATE_TIMBER` on the first cinematic bake. Total timber input across the three gates goes from 30,052 to 3,072,760 triangles before Nanite. The 26,776 untouched triangles keep their original vertex data. No extra texture or material slot is needed. Run `node tests/pc-unreal.mjs` to check the paint, all shared strip edges, unchanged faces and fallback. On hardware compare the base and cinematic profiles at the same view and time, including residency, virtual shadow pages and frame time.

Conventional rendering starts at an authored street level from the same chart. Timber uses 287,760 triangles at Gwanghwamun, 281,534 at Sungnyemun and 302,536 at Heunginjimun (871,830 total). Below screen size 0.43 keep the source. Keep the shoulders of the rafters, eight flower lobes and the moulded frames. Shade the palace lattice bevels in the material. Let the original ink and relief guide the spacing around both spiral shutters. Compare `r.Nanite 0` and `1` while walking past the gold rings at an angle. Check the meeting stile, glow and the transition under the eaves. Carving depth is estimated. Measure costs on the target hardware.

Edit the matching [timber](Source/KOOPWorldEditor/KoopGateTimber.inl), [tile](Source/KOOPWorldEditor/KoopGateTiles.inl) or [tablet](Source/KOOPWorldEditor/KoopGateTablet.inl) material to invalidate only that finish. Keep shared shader wiring in `KoopMaterials.h`. Its revision affects other places as well. The cook and shader checks both read the `GateDyes` palette table.

### Scene checks

- **Dongdaemun Design Plaza.** Compare the same visit with and without `--base`. With cinematic graphics and Nanite, the edges of `DDP_Skin` fold inward along the joints in the [web source](../../scripts/blender/gen_ddp.py). Check which panels have holes in daylight, how wet metal reflects the street and how the light shifts inside a hole when you pass at an angle at night. The 16.5 mm fold, 4 mm bore wall and 28 mm diffuser setback are visual estimates. The second UV set still controls the lights and keeps the roof dark. Look for `KOOP_DDP` in the bake log. Incompatible panel maps and authored replacements skip this treatment.

  Without Nanite, cinematic and realtime 1080p select a street level built by the [same sheet cutter](Source/KOOPWorldEditor/KoopPlazaFold.h). The current model has 945,004 triangles before Nanite and 165,259 at street level. Full depth is retained through 5 m in model space and fades to zero at 7 m. Higher panels reuse only the edge cuts from adjacent folded sheets. At distance, the original 29,976 triangles take over. Heights and transition distances are estimates for performance. All levels share the punch pattern and light chart. Check `KOOP_LANDMARK_LOD` on first bake. Fly from the entrance to the roof and check seams and lighting through the transition.

- **Han River skyline.** Use a linked cinematic view of N Seoul Tower, Lotte World Tower and Yeouido. Compare `r.KOOP.Skyline 0` and `1` at noon, sunset and night. The switch should hide only the extra light strips. Check that the LG Twin Towers keep their bearing and adjusted ground height, the gap in the Lotte crown stays open and nearby walls occlude the lights. Colours and widths are estimates from the [shared skyline artwork](../../scripts/patches/han-towers.mjs).

- **Gwanak District Office and D Tower in Gwanghwamun** use parallax only in the cinematic view. Walk past the glass. The blind stays at the front while partitions occlude desks and lamps. Check night, distance and base settings. If the [civic kit](../../scripts/lib/civic-detail.mjs) changes, check `officeBands` in the [converter](../../tools/pc/world/landmark-panes.mjs). It keeps both UVs on the original sheet. Six low bits hold the roller stop row and one bit records a painted luminaire. Reversed pairs and other drawings keep the original coordinates. The 1.55 m recess is a visual estimate.

- **Gwanak Weverpolis** has one to three lights per opening. Compare the rails against both the day and night drawings. The [metalwork](../../tools/pc/world/landmark-art.mjs) follows continuous strips common to both halves. Retain the second UV set for evening light. Leave louvres, existing balcony rails and sill caps alone.

- **Bongeunsa at night** uses the linked cinematic view on Nanite hardware. Walk under the paper strings and compare `r.KOOP.LanternLights 0` and `1`. The paper follows the shared clock in either case. The editor groups actual positions and sizes into 8.4 m cells and samples the original glow sheet in linear colour. Nearby paving receives light from up to nine reusable spots without shadows. Check departure, interior entry, re-entry and the morning shutdown.

- **Hyochang Park and Bongeunsa** use the fitted ceramic courses, end caps and rafters on `hyochang-park` and `bongeunsa-yard` in cinematic mode on Nanite-capable devices. The handles and studs match the original Hyochang doors. Check the paper shells, hanging slips and stone apertures separately at Bongeunsa. Missing optional meshes must leave the original intact.
- **The Bongeunsa bell** retains the profile and orientation of the original four bosses. The [bronze ornament](../../tools/pc/world/yard-casting.mjs) interprets lotus motifs and studded panels for the game. The motifs have no survey basis. A different sculpt skips the attachment. The bell hangs under cover, so its patina and rubbed edges stay dry in rain and snow.
- **The striker, ladle and wind chime** follow the shared transforms in slots 1, 2 and 4. The linked Cinematic view on a Nanite-capable device uses the [original profiles](Source/KOOPWorldEditor/KoopYardMould.h) to turn the ropes, steel bands and hollow bowls. The grain bends around knots and the end grain shows growth rings. Swing the tools and walk back to check that the suspension points hold and the fine grain fades without sliding or shimmering. The three props total 38,850 triangles up close, 3,100 at medium size and the original 198 at distance. Each keeps its own source mesh on a paint or profile mismatch. The surface ornament is an interpretation for the game.
- **Bongeunsa and Gyeongui Line Forest Park** share outdoor activity with the game. Ring the bell between 5 and 8 pm in the game and walk up to the chime. The wish lantern follows the original on and off state. At `forest-park`, watch which mats are occupied, the brook phase and the next terrain refresh. `YRD1` supplies visual inputs only. Keep strikes and rewards in the original game.
- **Venues** use `KST1` and `KST2` for original seating layouts applied to shared chairs. Try all four east gate paths at Jamsil, enter and leave Gocheok Dome, sit down and stand up. C switches cameras when the source session permits it. `HLL1` carries the dome interior state and `VWR1` carries the spectator view. Compare `r.KOOP.PitchLights 0` and `1` from the same baseball seat at night.

Direct mode inspects geometry and movement. Use paired mode and switch with F8 for live visits, time and citizen activity. Compare base only, missing companions, mixed tiers and full detail from the same viewpoint. Return to a site, cross a kilometre boundary and orbit the camera. Check the distance transition, shadows and shimmer.

### Surveyed shop signs

- Edit names, walls and fonts once in the browser sources under `public/data/street-signs` and `street-signs-list.js`. Use the same 500 m cells and 290 m neighbour lookup. Retain the source decisions on unmatched walls and crowded facades.
- PC sync uses the local font subsets and the original canvas routines. Keep surveyed lettering in 8 km areas with an east boundary and a north midpoint at the origin. This keeps unrelated areas and the ordinary sign sheet stable across local edits. Font and survey changes invalidate the sign cache. Run `npm run test:pc-district-paint` to check four Myeongdong cells alongside the existing Bomun placement.

### Channel letters

- Set `raisedLetters` only for cells with depth in the survey. Keep one source for each name. Join a face to its two darker impressions only when all four corners, the glyph and the source depths agree. Leave small type, flat print and clipped masks alone.
- In the close Unreal cinematic level, trace both the outer stroke and the counters at the original alpha cutoff. Roll the rim by at most 1.6 mm. Share the weather material and light mask. The original is the far level by cell screen size and the fallback for base mode or unavailable packages.

### Kuju and Hoeryong seasons

- Compare bare and summer draw ranges from the original `createScenery` to isolate the leaves. Retain the anchors for the Kuju walls, Hoeryong piers and twelve willows. Use two-sided foliage transmission on leaves. Approximate the Kuju alpha hash with a 0.5 mask in Unreal.
- Send visible source meshes and the linear willow tint through `NDS1`. Keep the Onsong practice streets separate from the moving driver. Hide displays on unload and indoor entry. Terrain, collision and season selection stay in the game. When node names or cuts change, run `npm run test:pc-district-paint -- --sanitize` to compare visible triangles by season and check re-entry.

### Onsong traffic park lesson

- Use the existing `ACT1` while `north-onsong-drive.js` shows the kart. Keep the source body and driver together and hide both with the course. Read axle centres and the moving ranges from `north-onsong-cars.js`.
- Send the model once on first sight, then 84 bytes per sample for the whole kart including tilt and two wheel-plane morph weights. The lesson owns opening hours, weather, pedestrian stops and collision. After changing the wheels run `test:pc-district-paint` to compare vertices, normals and colour on a mid-lap join, stop and restart.

### Onsong lamp model

- Keep the pivot at the bulb. Decode the mesh in `public/app-ext/north-onsong-post.js` and the colour strip in `north-onsong-paint.js`. Only the glass on the emissive strip changes brightness. Take the wire section and sag from `north-onsong-cable.js`.
- Cook both the source and a smoother PC version. Preserve the original vertices and UV boundaries. Interpolate new points using surface normals. The curvature is an approximation. A dedicated model for `fixtures/onsong` takes priority in its tier. Keep the bulb pivot, foot and wire attachments aligned when replacing it. Edit pole positions and light timing in the original game.

### Live lights in Onsong

- Read bulb and cable transforms from the scene created by `north-onsong.js`. A wire on a hill follows both attachment heights and sags vertically. Refresh geometry only on a layout change or a tile rebase.
- Send `ONS1` only when the model, street fixtures and bit value 8 of `KXB1` are available. Lenses take the original emission. Street illumination uses the source gain and shares the street light budget. Hide it indoors, in cutaways and with `--base`. Run `node tools/pc/world/test-stops.mjs --sanitize` to check intensity, shear, removal and malformed rows.

### Lighthouse lanterns and optics

- In cinematic mode refine only original `_glow` parts at [14 reviewed sites](Source/KOOPWorld/Public/KoopBeaconSites.h). Start with the builders for [Ulsan](../../scripts/lib/ulsan/lighthouses.mjs), [Yeongdo](../../scripts/lib/nampo/yeongdo.mjs), [Ulleungdo and Dokdo](../../scripts/lib/east-sea/common.mjs). Dedicated PC replacements take priority. Placement, collision, tint and [light timing](../../src/landmarks/glow.js) come from the game.
- Fit metal rails and seals to the existing seams of 17 lanterns. Retain flat panes on tall enclosures. Give short exposed bands a convex belt with stepped prisms above and below, following [Fresnel lens principles](https://www.nps.gov/articles/fresnellens.htm). Profile dimensions, refraction and optical depth are estimates. This does not simulate marine navigation signals.
- Run `node tests/pc-unreal.mjs` to check atlas entries, drum counts, winding and outlines on the 1/16 cm grid. Windows and door lamps retain their original triangles. A chart mismatch retains the original asset. Look for `KOOP_BEACON` in the bake log. Check both the displayed lantern and the tower at Ganjeolgot. Back away toward the horizon and compare sunset with night.

#### Gallery rails and lantern sockets

- Recover the radii from samples and normals in the [round pipe builder](../../scripts/lib/leveled-kit.mjs). This covers 42 closed hoops and 390 upright sections at nine sites. Keep square beams and other unmatched surfaces.
- Join the aligned posts and sleeves in [Ulsan](../../scripts/lib/ulsan/lighthouses.mjs), omitting concealed overlaps. The rolled returns on 112 sleeves and the profiles of 448 socket screws are estimates. Reuse the original paint and building material.
- Run `node tests/pc-unreal.mjs` for loop counts, open ends and winding on the 1/16 cm grid. Check `KOOP_GALLERY` in the bake log. Inspect the posts at Ganjeolgot and circle the handrails on Dokdo.

#### When Nanite is unavailable

- Cinematic and 1080p modes include [Nanite fallback meshes](https://dev.epicgames.com/documentation/en-us/unreal-engine/nanite-virtualized-geometry-in-unreal-engine?application_version=5.6) for the lanterns and gallery rails. Supported devices use Nanite. Others draw LOD0 up close, then the original LOD1 in the same package as the object gets smaller on screen. The base view and dedicated PC replacements keep their normal selection.
- Target up to 30,000 triangles per lantern mesh and 110,000 for a gallery building in the close fallback. Some sites combine two towers. Derive the switch from the original bounds and projected size. Large city buildings remain on their existing path.
- Check the two counts in `KOOP_COASTAL_LOD` during the bake. Use `Ctrl+N` in the Static Mesh Editor to compare Nanite with the fallback and inspect the original windows and rails at LOD1. Approach and retreat on device to check the transition, shadows and GPU time.

### Gyeonghoeru at Gyeongbokgung Palace

The [survey converter](../../tools/pc/world/palace-survey.mjs) uses the browser's [placement and colours](../../src/landmarks/palace-detail.js), [footprint cut](../../public/palaces/delivery.js) and [door paper and lamps](../../public/palaces/hall.js) from the approach sequence. Keep the palace pivot and replace only the pavilion. The current 99,318 triangles lose 4,800 and gain 651,064 for a total of 745,582. The rest of the palace, the placement and collision stay intact.

An authored `detail` occupies the slot, and an authored `ultra` still comes first. The generated pavilion requires Cinematic with Nanite. Base-only runs and failed conversions retain the whole original palace. The [finish](Source/KOOPWorldEditor/KoopSurveyFinish.h) keeps linear colour gains separate from vertex shading so bright paint survives quantization. Compare the wet roof, snow on stone and shaded brackets from the north and from the tablet to the south. Check light through the door paper at dusk and after returning.

Adapted from the [Korea Heritage Service, Digital Heritage Service, Gyeonghoeru](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13984207324387057553&order=1&type=1) under [KOGL Type 1](https://www.kogl.or.kr/info/licenseType1.do). Placement and weathering are estimates. Retain the [source list](../../docs/SEOUL-PALACE-WALKS.md) and the exported `credit` and `license`.

### Palace and shrine ponds

The [pond cook](../../tools/pc/world/palace-ponds.mjs) runs the [shared plan](../../public/palaces/pond-plan.js) and [web builder](../../public/palaces/ponds.js) for selected hosts in an offline paint page. Edit the original walks and railings there. The current ten ponds share one granite map and use 34,248 triangles and 24 pine instances. Gyeonghoeru, Hyangwonjeong and Chundangji keep the map water. The builder supplies seven surfaces for the Secret Garden at Changdeokgung, Deoksugung and Jongmyo.

Load and retire each pond with the 1 km cell containing its centre. Keep the absolute heights of the banks and island pines. Existing walking, swimming and rail collisions remain in the game. A first cook without Chromium or a failed conversion retains the original terrain and map lakes. Run `node tests/palace-ponds.mjs` and `npm run test:unreal` for bridge slopes and water selection. Check the three bridge openings, island pines and water on a return trip from Jongmyo to the Secret Garden in the editor.

Unreal Cinematic adds [stone grain and a tide mark](Source/KOOPWorldEditor/KoopGardenFinish.h) to the granite. Keep the original UV0 and colours. UV1 stores pool-local centimetres projected onto the dominant plane of each face. Reuse the gate mineral map. Skip the stone and waterline effects on Chwihyanggyo timber and island soil using ranges reported by the original builder. The 10 cm lip above the water and the following 22 cm transition come from the shared wall. Capillary spread and moss are estimates. A missing water level or the base preset disables the finish. Cross the bridge slowly. Check that handrails darken in rain, stay dry in clear weather and that stains at the water stay fixed to the blocks through camera motion.

Outlines, islands and bridges use Overture Maps and OpenStreetMap contributors' data. Elevations, masonry and tree sizes are estimates. Preserve the [data terms](../../LICENSE-DATA.md) and the credits in the export.

### Injeongjeon at Changdeokgung Palace

Apply the [web material hook](../../src/surface-highlights.js) to the [original throne hall](../../contributions/assets/changdeokgung.json). The [converter](../../tools/pc/world/hall-light.mjs) checks the five material names, origin and quantization scale. If a new export moves the model, update `uPalaceFrame` at the source. Only the base model receives `palaceSurface`.

The [Unreal finish](Source/KOOPWorldEditor/KoopPalaceFinish.h) uses decoded positions and face directions in the model frame. Inspect the lights by the stone steps, flowers along both green beams, tile ribs, metal and paper lattice by day and at night. Fine paint fades with pixel width. Rotating the hall should keep the pattern fixed to the building. Authored replacements keep their materials. Original by KO-OP (yj-yu/koreaworld-rpg), CC BY-SA 4.0.

The [tablet converter](../../tools/pc/world/palace-ink.mjs) runs the web lettering in local Chromium during export, at four times the original width and height. Install a font with CJK coverage. Both the timber and metal refer to the same 1024 x 256 sheet (about 1 MiB on disk). Recess the proxy strokes only with both parts and three distinct glyphs. The original lettering remains available without Chromium or CJK fonts. After a font-only change, rerun `npm run pc:sync -- --target unreal --force`. Read 仁政殿 from right to left and check that the gilded frame stays intact at a grazing angle.

The [relief bake](Source/KOOPWorldEditor/KoopPalaceRelief.h) replaces only the two front triangles of the pitched board. Recover its four corners and lift the strokes up to 13.6 mm from web ink coverage. Depth and gold leaf grain are estimates for close views. Reuse the [gate tablet cuts](Source/KOOPWorldEditor/KoopTabletLods.h) and retain the flat paint if a font reaches the margin or the corners move. Conventional rendering returns to the original timber at screen size 0.54. Nanite selects geometry from the carved mesh. Both levels share one material and light schedule. Check `KOOP_INJEONGJEON` in the bake log and compare the shadows at grazing incidence and the direction of the inscription at both distances.

### Jeongjeon at Jongmyo Shrine

Check the order and vertex counts of the [four original parts](../../contributions/assets/jongmyo.json). The [converter](../../tools/pc/world/hall-light.mjs) reads the GLB emission again on a mesh cache hit. It uses the [web material hook](../../src/surface-highlights.js) and [site schedule](../../src/landmarks/glow.js) for reflected colour on timber and roof tiles and for the night lights. Skip this bounce for the stone platform and authored replacements.

The [Unreal bounce](Source/KOOPWorldEditor/KoopHallLight.h) uses the world direction after placement and the original paint once. The three direction components and two weights travel in `World.json` as `shrineBounce`. When changing the equation, update both the converter check and the shader. Inspect the wood and roof from the raised platform and behind the hall at noon, sunset and night. Original by KO-OP (yj-yu/koreaworld-rpg), CC BY-SA 4.0.

The [timber bake](Source/KOOPWorldEditor/KoopJeongjeon.h) finds the 40 connected column shells from the [web generator](../../scripts/blender/gen_hero_jongmyo.py). Interpolate the measured four rings of each shaft, preserving the centre, entasis, heights and original paint. The roundovers and faint longitudinal facets are estimates for close views. Only the original `Timber_Dancheong` marked by `shrineSurface` selects this PC detail. Leave replacements and unrelated buildings alone.

Check `KOOP_JEONGJEON_TIMBER` and `KOOP_LANDMARK_LOD`. Nanite receives 144 sections around each column. Conventional rendering uses 36 and returns to the source at screen size 0.63. Walk both galleries to inspect the changing radius, contact with the plinth and direction of reflected light.

The editor bakes one [512 x 512 pine chart](Source/KOOPWorldEditor/KoopPine.h), about 1.33 MiB with mips, for all 40 columns. The [coating](Source/KOOPWorldEditor/KoopJeongjeonFinish.h) uses longitudinal checks and splash at the foot for colour, surface normal, roughness and reflected light. Orbit a column to check the wrap. Grain should stay on the wood and fade to the original paint in the distance.

[Doors and hardware](Source/KOOPWorldEditor/KoopJeongjeonDoors.inl) follow the 228 boards and 684 iron diamonds of the 19 original spirit chambers. Rounded boards retain all four measured corners and their gaps. The two triangles of a fitting have to share the same horizontal edge to form one solid. Walk along the doors to inspect the depth of the iron shoulders and central pins, and the clearance between boards. Iron and boards share the column texture.

Each [rolled blind](Source/KOOPWorldEditor/KoopJeongjeonBlinds.inl) reads the curve and width of its four original panels. Check 76 bindings and 76 loops in place. The close mesh has individual reed ridges and a spiral on each end. The street mesh omits the spirals and simplifies the ties. Look for the three strands fading together as their projected separation shrinks. The complete timber part from columns to blinds has 1,733,034 close triangles, 116,584 at street level and the original 23,854 in the distance.

The [giwa roof](Source/KOOPWorldEditor/KoopJeongjeonRoof.h) reads the two long slopes and four wing slopes from `Roof_Giwa`. Its 296 original crest guides locate 336 runs on each long face and 35 on each wing face. They follow the curved pitch in 33 and 15 courses respectively. The close mesh shares a [lap profile](Source/KOOPWorldEditor/KoopTileLap.h) with the city gates and thickens each collar. Check the meeting points on both sides of the ridge and the closed trim under the eaves. Street geometry drops individual overlaps. The distant roof retains the original 13,952 triangles.

The [eave ends](Source/KOOPWorldEditor/KoopJeongjeonEaves.inl) read the centres, paint, radii and projection of the 296 original sumaksae. Each extra run uses the nearest pair of originals and follows its own slope. Each pair of round ends on the same slope holds one curved ammaksae apron. The six slopes have 812 discs and 806 aprons. The whole roof including rims and lips has 4,223,856 close and 168,248 street triangles. Counts and sections are estimates from the game model.

The [west chamber repair record](https://portal.nrich.go.kr/kor/inventoryUsrView.do?m_number=128&menuIdx=597) identifies dragon aprons and phoenix end discs. The [giwa finish](Source/KOOPWorldEditor/KoopJeongjeonGiwa.h) shares the [gate impression](Source/KOOPWorldEditor/KoopTilePress.h). The scrolls and spread wings are artistic approximations of these themes, extended to the other slopes. Inspect the orientation of the phoenix and the grain around the cylinder. Rain leaves the pans wetter than the crests. The detail fades back to the original paint and light at a distance.

The [woldae terraces](https://www.gogung.go.kr/ebook/access/ecatalogt.jsp?Dir=136&callmode=admin&catimage=&eclang=ko&start=68&um=s) have 138 upper and 133 lower paving beds in the web model. Match [each top to its four sides](Source/KOOPWorldEditor/KoopBakseokFit.h). The mean 65 x 46 cm in the [Jongmyo Samdo survey](https://data.kigam.re.kr/ieg/cmmn/downloadFile.do?fileName=G150303.PDF#page=12) guides the spacing. The 10,576 stones on these terraces and their patterns are estimates for the game. Narrow only the gaps facing paving at the same height. Preserve all three stairways, the raised spirit path and the plinths.

The [close relief](Source/KOOPWorldEditor/KoopBakseok.h) splits each interior crossing into two three-way joints. Both stones sample the same chips along a shared edge. The street mesh simplifies them to four-way joints. Stone lips and joints sit up to 1.36 cm below the original surface. Collision follows the shared game. Check `KOOP_BAKSEOK` and walk both terraces to inspect the joints and damp crystals. The stones share the gate granite map. The entire stone part has 1,693,180 close triangles, 129,220 at street level and the original 12,726 in the distance. If the source starts using UV0 or UV1, keep the original.

### Cheomseongdae in Gyeongju

The [source mesh](../../scripts/blender/gen_cheomseongdae.py) has vertex colours and no glTF material. The [Unreal converter](../../tools/pc/world/landmark-light.mjs) runs the [web surface setup](../../src/surface-highlights.js) and [lighting rules](../../src/landmarks/glow.js) on the base `Cheomseongdae` part even on a mesh cache hit. Authored variants and separately textured parts keep their own materials.

Switch the same visit between noon, sunset and night. The current gains are 0, 0.55 and 1, with warm light tinted by each stone. Edit colour and roughness in the web source, run `npm run pc:sync -- --target unreal` and inspect `lampTint`, `lampPower` and `roughness` in `World.json`. For distribution keep the [data terms](../../LICENSE-DATA.md) and original CC BY-SA 4.0 attribution.

The [Unreal pass](Source/KOOPWorldEditor/KoopObservatory.h) matches 362 faces to their four returns across the 27 original courses. Each stone follows its corner radii, with recessed joints, irregular lips and chips. The source sets the colour, bond and openings. Spare UV0 samples the [same granite as the gates](Source/KOOPWorldEditor/KoopGateStoneFinish.h). The [amber wash](Source/KOOPWorldEditor/KoopObservatoryWash.h) accounts for height, orientation and the dark recess. A changed layout keeps the original surface.

[Dressed stonework](Source/KOOPWorldEditor/KoopDressedStone.h) uses the eight corner positions and adjacency of six faces. The outer 38 mm of each edge gets finer cuts on 20 footing stones, two jambs, eight crossbeams and four cap stones. Preserve the bearing levels, dark backing and inner lining. Edge wear is a visual estimate.

[Stone weathering](Source/KOOPWorldEditor/KoopGraniteWear.h) computes two values in model space and bakes them into spare UV1 on both close levels. Each stone varies in oxide tint and film, with streaks, lichen and pale spots concentrated around the footing. A newly occupied UV1 disables this pass. The surface reuses both scales of the existing gate granite map. The gates receive a constant zero for weathering. Keep the backing behind the window free of projected amber and coarse grid noise.

Check `KOOP_CHEOMSEONGDAE` and the preceding LOD log for 1,143,710 close triangles, 135,806 for conventional rendering and 4,250 on the distant original. The [probe](BuildTools/observatory.cpp) checks the window, stonework immediately above and below it and the projecting beams on courses 19 and 25 from the same positions as the web test. We checked the structure against the [Encyclopedia of Korean Culture](https://encykorea.aks.ac.kr/Article/E0002925) and the finish against [Mosbatho's photograph](https://commons.wikimedia.org/wiki/File:Cheomseongdae_%EC%B2%A8%EC%84%B1%EB%8C%80.jpg). The photo is for visual reference only.

### 63 Building on Yeouido

- The [shared builder](../../scripts/blender/sky_63.py) paints daylight and occupied offices on one sheet. Preserve both `UV0` and the mirrored `UV1` on the opposite side. See the [photographs and survey notes](../../scripts/blender/sky_63.md). Leave the two modelled floors above the lobby, plant levels, observation slot and annex alone. Artist replacements take priority.
- In cinematic and 1080p views the [curtain](Source/KOOPWorldEditor/KoopYeouidoGlass.h) fits rims, seals and glass into 4,992 openings in a single mesh. The roughly 2 mm bow, 4 cm recess, glass index of 1.52 and finishes are estimates. Vertex RGB retains the original shading. Use alpha for the finish only while the original remains opaque with constant alpha.
- Check `KOOP_YEOUIDO` and `KOOP_LANDMARK_LOD` in the bake log. Expect 412,062 triangles for Nanite, 92,574 for the near fallback and the original 718 at distance. Look for clouds reflected at sunset from the riverbank. Move sideways near the facade to check reflections and the view into lit offices. `node tests/pc-unreal.mjs` checks both charts, seams, unmodified faces and rejection of changed inputs.

### Lotte World Tower curtain wall

- Use `Jamsil_Curtain` in `models/heroes/lotte-tower`. Recover the two wings, 120 storeys and 15,360 bays from the [source builder](../../scripts/blender/station_jamsil.py) and its floor 60 atlas fold. Preserve the lobby, canopy and service joint. The automatic PC entrance kit retains the wall only with a matching original digest and mesh name. Leave dedicated packages and replacement walls intact.
- Use the sculpted wall with Nanite in cinematic and 1080p modes. Recess the glass 5 cm and form 8,800 horizontal blades in the 440 bays with painted intake pairs. Depths and finishes are estimates. Keep the original day, night, normal and coating maps on UV0. Distinguish metal and gaskets on UV1. The original game controls lighting.
- Without Nanite, draw one quad per bay in a hand-built LOD1, currently 31,304 triangles for the wall. Only faces with UV1.x of at least 2 use material relief for the frame, gasket and intake blades. Vary the occlusion with view direction and fade the detail into the original paint at distance. This approximation does not cast separate shadows from protruding edges.
- For windows with the same original light in both lites, give the rear wall, ceiling and blind different apparent depths. Read the same blind hem from UV1.y at both levels. Multiply existing emission so dark windows stay dark. Skip the crossed lights at the crown and any ambiguous paint. Fade to the original at small screen sizes or grazing angles.
- Use the live wetness, rainfall and snow cover. Separate retained beads from descending rivulets and fade both to a wet film at distance. Only upward-facing ledges collect snow. Preserve the original sheltered entrance, lobby and window emission. Check for stationary droplets after the rain stops and a stable finish at long range.
- Run `npm run test:unreal` for chart coverage, face directions and seams on the 1/16 cm grid. Check `KOOP_JAMSIL_CURTAIN` and `KOOP_LANDMARK_LOD` in the bake log, look up under the entrance canopy, then view the wall at dusk from Seokchon Lake. If the chart or painting no longer matches, the renderer retains the original model.

### Lotte World Tower crown steel

- Follow the four long faces of each of 370 members above the roof in `Jamsil_Structure`. Keep the original end sections and joints. Roll the edges and seat 2,640 hex heads into the collars at both ends of the heavier members. Radii and fasteners are estimates.
- Discard only the 68 pairs of internal caps with four matching corners and opposite faces. Preserve open rails, exterior caps, lower structures, paint and material. Accept the unchanged part from the entrance kit. Give artist replacements priority.
- Run `npm run test:unreal` for joints and face directions. With cinematic Nanite active, check `KOOP_JAMSIL_STEEL` in the bake log and inspect the rail joints above the observation floor and below the bridge. Without Nanite check the first `KOOP_LANDMARK_LOD` level, currently 171,568 triangles. Omit the bolts and weld beads but retain the rounded sections on all 370 members, splices and open grating. As the projected size falls, release the deck detail before the lights and draw the original steel at LOD2.

#### Sky Bridge grating

Use the same mesh and material as the steel. Follow the transverse joints of the ten original panels to keep the sag, with two runs of open grating and a central guide. The [tour photograph](https://v.daum.net/v/20260406093653891) informs the appearance. Spacing and the 4.8 cm depth are estimates. Run `npm run test:unreal` to check for 3,520 openings and a continuous shell with only two end caps after snapping to 1/16 cm. Inspect the rails and original edge lights from above and below.

#### Crown light strips

- In cinematic and 1080p modes, follow 198 vertical strips on `Jamsil_Crown` to build 66 continuous housings. Preserve the crossed painting on the 62 inner fins and solid colours on the four leading edges. The housing and 3,034 lens dimensions are estimates. Keep the original podium, bridge and red beacons.
- Nanite keeps three bands around each glass cover. The first raster level folds them into a single rim with closed back and ends, preserving all lens vertices and emitter positions. Check `KOOP_LANDMARK_LOD` for 50,664 triangles at present. LOD2 returns to the original. Watch the light pattern and red beacons when moving away from the bridge and Seokchon Lake.
- Preserve the night atlas in `UV0`. In `UV1`, zero keeps the original, x of 0.5 selects the seal, 1 the metal rim and 2 or higher the lens. The material models optics about 6 cm apart. If the opening proportions change, update the light compensation in `KoopJamsilLenses.h` and the coverage check together.
- Run `npm run test:unreal` for seams, winding, atlas coverage and shaders. Check `KOOP_JAMSIL_LIGHTS` in the bake log. Compare the browser at the same time of day from daylight through dusk. Back away towards Seokchon Lake and check that the grid of emitters fades smoothly while the sky gaps remain open.

### N Seoul Tower air quality lights

- The [site](../../public/sites/namsan-tower.js) owns the grade, sunset, distance, visibility and visit state. Sample its visible `glow` in linear RGB. There is no second weather request. A negotiated cinematic view uses `KXB1` bit value 16 and `NSL1` with 12 bytes of colour and an 8 byte header. An absent block resets the wash to black.
- [Sync](../../tools/pc/world/tower-wash.mjs) unwraps the original `wash` strength and radius into one 16 x 2048 linear mask. Preserve UV0 and window emission on Nanite and both raster levels. UV1 holds angle and height, UV2 holds the radius and radial facing. Keep the gaps dark. No transparent shell or point lights. Dedicated PC models still take priority and older links retain their appearance.
- If the axis moves, check [projection](Source/KOOPWorld/Public/KoopTowerLight.h) against the [source fixture](../../tools/pc/world/test-tower-wash.mjs). Run `node tests/pc-unreal.mjs` for all four colours, daylight, distant street, high viewpoint and site disposal. On the target machine check the gaps over the glass and verify the previous grade clears on reentry.

### N Seoul Tower steel

- Recover the axis and radius from the four sides of each mast member, railing or strut in the [source model](../../scripts/blender/gen_hero_namsan_tower.py). Form rolled tube ends and joint sleeves along these axes. The joint profiles and curvature are estimates for close views. Keep tower height, antenna locations, silhouette and collision aligned with the source.
- Use this enhancement of the base in cinematic and 1080p modes. Dedicated PC tiers take precedence. Reuse all four original texture maps and one material slot. `tests/pc-unreal.mjs` exercises the bounds and face orientation against the original GLB and checks fallback on a changed paint layout.
- Without Nanite, the closer 170,744 triangle level keeps window frames, collars and wall relief. The distant 26,920 triangle level changes only the 910 square prism members of the original into octagonal tubes to keep their response to the wash stable. Verify both counts in `KOOP_LANDMARK_LOD` and compare the mast and bands above and below the observation floor on approach and retreat at a fixed grade and time.

### Observation drum glazing

- Read paired triangles across five rows of leaning panes in the original glass strip. Respect its tilt, mullion spacing, crossbar height and both source diagonals across UV seams. Frame projection, rolled edges and the rubber gasket are estimates.
- Compare `--graphics cinematic` and `--base` at a grazing angle outside the observation deck. The seal should meet at corners and the crossbar should stay level. The 1/16 cm local rounding test is independent of the actual engine compression check.

### Concrete shaft on Namsan

- Fit a curve between the edges of each of the 96 original panels. Read openings from the same base colour map and recess the glass behind a small lip. The three metre joint spacing, widths and depths are estimates.
- Look up from ground level. Check the course lines and watch for gaps at the vertical joints. The [probe](BuildTools/tower.cpp) pairs vertices along both horizontal seams and checks winding before and after rounding to 1/16 cm. Unsupported maps or layouts keep the original tower.

### Convention floors

- [Shared convention code](../../public/places/forum-space.js) selects each foyer and hall at both BEXCO centres. The local PC link follows the group order and visibility. Doorways, lifts, routing and collisions stay in the simulation. The mesh channel excludes text, screen contents, names and save data.
- With value 4 in the same session's `KXB1` word, a single `KWR1` holds the foyer followed by the halls on one floor. The eight-byte `RMS1` payload carries the section count and a visibility mask. Crossing a threshold on this floor only updates visibility. The most recent mask applies even while loading. Legacy viewers, base mode and other layouts use one visible-only section.
- Check lift round trips, each entrance, night lighting, departure and re-entry. The room transfer samples static vertices and colours. Moving exhibits, lettering and glazed finishes still need separate review.

## Commands

설치와 원본 준비를 마친 뒤 저장소 루트에서 필요한 명령을 고릅니다. 기존 추적 파일이 있을 때 변경 범위부터 확인합니다.

Choose the relevant commands from the repository root after setup. If a previous trace is available, inspect the changes before replacing it.

```sh
npm run pc:impact
npm run pc:sync -- --target unreal
npm run pc:sync -- --target unreal --check
npm run pc:art:check -- --visit --id bongeunsa-yard --id forest-park --id hyochang-park
node apps/unreal/BuildTools/yards.mjs
npm run test:unreal
```

설치한 언리얼 에디터와 플랫폼 컴파일러가 필요합니다. 한 번에 한 세션만 실행합니다.

The following commands need Unreal Editor and the platform compiler. Run one session at a time.

```sh
npm run pc:dev -- --direct --place bongeunsa-yard --graphics cinematic --base
npm run pc:dev -- --direct --place bongeunsa-yard --graphics cinematic
npm run pc:dev -- --direct --place ddp --graphics cinematic --at 2026-09-12T21:00:00+09:00 --base
npm run pc:dev -- --direct --place ddp --graphics cinematic --at 2026-09-12T21:00:00+09:00
npm run pc:dev -- --direct --lat 37.53385748 --lon 126.93701517 --graphics cinematic --at 2026-09-12T16:00:00+09:00
npm run pc:dev -- --direct --lat 37.53385748 --lon 126.93701517 --graphics cinematic --weather rain --at 2026-09-12T18:40:00+09:00
npm run pc:dev -- --direct --lat 37.51561004 --lon 126.99598326 --graphics cinematic --weather clear --at 2026-09-12T21:35:00+09:00
npm run test:pc-scenes -- --match
npm run pc:dev -- --paired --graphics cinematic
```

Linux에서 수행하는 변환과 소프트웨어 셰이더 검사는 실제 기기 측정과 구분합니다. 검수 기록에는 엔진 버전, GPU, 해상도, 설정, 최초 진입 및 재방문 시간과 프레임 시간 분포를 적습니다.

Report Linux conversion and software shader checks separately from device measurements. Record the engine version, GPU, resolution, settings, first and repeat visit times and a frame time distribution.
