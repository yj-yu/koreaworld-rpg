# 로컬 GPU 렌더링 벤치마크

Node 22와 데스크톱 Google Chrome이 필요하다. 테스트는 빌드한 게임을 127.0.0.1에서 제공하고 새 Chrome 프로필에서 실행한다. 플레이어 설정과 일반 배포 파일은 바꾸지 않는다. 그래픽 드라이버와 전원 상태가 결과에 영향을 주므로 다른 GPU 작업을 멈추고 같은 전원 상태에서 비교한다.

```sh
npm ci
npm run shaders
npm run build
npm run bench:render -- --smoke
npm run bench:render -- --suite triangles --seconds 3 --rounds 2 --out out/triangles
npm run bench:render -- --suite effects --seconds 4 --rounds 2 --out out/effects
npm run bench:render -- --suite live --seconds 8 --rounds 2 --pictures --out out/live
```

옵션 없이 실행하면 세 실험을 조건당 6초씩 두 번 진행한다. 기본 화질은 high다. 고성능 GPU에서 800만 개를 넘어서는 조건도 확인하려면 triangles 명령에 `--stress`를 추가한다. 시네마틱 전체 렌더링은 `--suite live --quality cinematic`으로 확인한다. `--smoke`는 일부 조건을 1초씩 한 번 확인하는 용도다. 결과는 기본적으로 `out/render-benchmark/` 아래 실행별 폴더에 보관한다. 기존 결과가 있으면 다른 출력 경로를 쓴다. 같은 커밋에서 다시 빌드하고 각 기기에서 같은 인자와 순서로 실행한다.

## 실험 구성

세 실험 모두 맑은 여름 정오, 오프라인, 기본 1920×1080 화면을 사용한다. 주 스레드의 난수 시드는 고정한다. 워커와 스트리밍 완료 시점, 사람과 차량의 위치는 조금씩 달라질 수 있다. 초기 컴파일과 준비 프레임을 제외한다. GPU가 실제로 픽셀을 그리는지 확인하기 위해 소프트웨어 렌더러는 거부한다.

| 실험 | 측정 조건 | 해석 |
| --- | --- | --- |
| live | 강남역, 명동, 서울역, 여의도, 한강, 관악산에서 카메라를 좌우로 약 29도씩 돌린다. 경부고속도로 천안 구간에서는 약 657m를 지상 40m 높이로 이동한다. | 시뮬레이션, 스트리밍, 그림자, 후처리, 프레임 조절을 포함한 실제 게임 루프다. 고속도로는 이동 카메라로 검사하며 차량 충돌 시뮬레이션은 하지 않는다. 측정 시간이 바뀌면 이동 속도도 바뀐다. |
| triangles | 화면 면적의 64%를 덮는 격자 100개를 인스턴싱으로 한 번에 그린다. 재질,영역,32비트 인덱스는 유지하고 분할 수만 바꾼다. 격자 단독과 강남역 위에 추가한 경우를 모두 잰다. | 기본 50만~800만 개에 `--stress`를 지정하면 1,200만~9,600만 개 실험까지 추가한다. city+ 뒤 숫자는 추가량이며 총량은 triangles 열에 기록한다. 단일 격자의 처리량을 서로 다른 건물이나 인물에 그대로 적용할 수 없다. |
| effects | 720p,1080p,1440p, 그림자 끄기,캐시 사용,매 프레임 다시 그리기, 같은 100만 개 격자의 Basic,Lambert,Standard 재질을 각각 비교한다. | flat-road, flat-wall, flat-road-wall은 실제 도로와 벽의 정점 변환을 유지하고 해당 프래그먼트 셰이더를 단색으로 바꾼 실험이다. 같은 회차의 city-1080과 비교한다. |

triangles와 effects는 게임의 시간 진행을 멈추고 같은 카메라로 Three.js 장면을 직접 그린다. 시뮬레이션과 화면 후처리 비용은 제외한다. 짝수 회차에는 순서를 뒤집는다. 그림자 전체 갱신은 캐시를 무효화하므로 항상 마지막에 실행한다. 비교할 때 같은 회차의 삼각형 수와 드로우콜이 의도한 대로 변했는지 확인한다.

## 결과 읽기

- `summary.csv`에 각 회차의 FPS, 하위 1% FPS, p95,p99 프레임 간격, 33ms,50ms 초과 횟수, CPU,GPU 시간, 삼각형 수와 드로우콜, 버퍼와 텍스처의 추정 MiB를 기록한다. 메모리 수치는 드라이버 전체 사용량이나 최대 점유량을 뜻하지 않는다.
- `runs.json`은 프레임별 원자료와 브라우저, GPU, 커밋, 카메라, 해상도 및 조건을 담는다. `--pictures`를 지정하면 live 첫 회차의 마지막 프레임을 측정 종료 시점에 JPEG로 저장한다.
- FPS는 그리기 명령 제출 간격으로 계산한다. 하위 1%는 가장 긴 1%의 간격 평균으로 계산한다. 화면에 실제로 표시되는 시각과 차이가 있다. cpu는 업데이트 시작부터 렌더링 명령 제출까지 주 스레드에서 흐른 시간이며 드라이버 대기도 들어간다.
- GPU 시간은 WebGL 2 타이머 쿼리로 비동기 수집한다. live는 주 장면 그리기부터 후처리까지, 나머지는 직접 렌더링 구간을 잰다. 대기와 중첩 작업이 들어갈 수 있어 CPU 시간과 더하거나 역수로 FPS를 구하면 안 된다. 지원하지 않는 환경에서는 GPU 열이 비어 있다. 타이머 불연속이 발생하면 진행 중인 측정을 버리므로 gpuSamples도 확인한다. pollMs는 이전 결과를 확인하는 데 쓴 주 스레드 시간이다.
- 짧은 실행의 꼬리 지연값은 표본 수에 민감하다. 실제 한도 변경 전에는 여러 기기에서 긴 회차를 반복하고, 발열과 메모리 압박 여부를 별도로 확인한다. 이 명령은 기존 성능 목표, CI 검사, 화질 등급을 변경하지 않는다.

## 가려질 픽셀 세기

`node scripts/shade-count.mjs`는 한 장소에서 재질마다 칠한 픽셀과 그중 화면에 남는 픽셀을 센다. 게임이 그리는 순서대로, 깊이 시험을 통과한 조각마다 스텐실 값을 1씩 올려서 세므로 어떤 GPU에서도 같은 값이 나온다.

```sh
npm run build
node scripts/shade-count.mjs --place gangnam
node scripts/shade-count.mjs --place gangnam --order "gangnam-blocks=0"
```

- shaded는 화면 대비 칠한 양, visible은 그중 끝까지 보이는 양, hidden은 칠하고 나서 가려진 양이다. hidden이 큰 재질은 자신을 가리는 것보다 먼저 그려진다.
- `--order "이름=순서"`는 이름이 그렇게 시작하는 메시의 그리기 순서를 바꿔서 센다. 게임 파일은 그대로다.
- 이 수는 시간이 아니다. 조각 하나의 비용은 재질마다 다르고, 알파 시험으로 버려진 조각은 세지 않는다. 순서를 바꾸기 전에 실제 GPU에서 프레임 시간을 번갈아 재서 확인한다.

## Android 실기기

Node 22, JDK 21, Gradle 8.14.3, Android SDK 36과 platform-tools가 필요하다. 저장소에서 먼저 `npm ci`를 실행한다. 원격 예약에는 [Android CLI](https://developer.android.com/tools/agents/android-cli)도 설치한다. Google 계정이나 프로젝트 ID를 저장소에 기록하지 않는다.

```sh
android auth login
npm run bench:mobile -- --projects
export ANDROID_STREAM_PROJECT='YOUR_PROJECT_ID'
npm run bench:mobile -- --models
# 위 목록에서 실제로 제공되는 모델/API 조합을 하나 고른다.
export ANDROID_STREAM_DEVICE='tokay/35'
npm run bench:mobile -- --smoke --minutes 5
npm run bench:mobile -- --scenes gangnam,station,hangang --caps 30,60 --seconds 8
```

[Google 프로젝트 설정](https://docs.cloud.google.com/developer-device-platform/quickstart)에서 Device Streaming과 Cloud Testing API를 확인한다. CLI가 프로젝트 권한을 조회하려면 Cloud Resource Manager API도 필요하다. [기기 사용량과 가격](https://docs.cloud.google.com/developer-device-platform/device-streaming)을 확인하고 실행한다. 목록 조회는 예약하지 않는다. `--project ID --device CODENAME/API`는 환경 변수보다 우선한다. 기기 사용 시간이 차감되며 유료 프로젝트는 무료 한도 이후 과금될 수 있다. CI에서는 예약하지 않는다.

APK를 빌드한 후 기기를 예약한다. `--minutes`는 이때부터 시작하는 클라이언트 측 중단 시간(기본 8분)이다. 연결 대기와 정리로 실제 사용량은 달라질 수 있다. 측정 중 Ctrl+C로 중단해도 자신이 설치한 벤치마크 앱과 포트 연결을 정리하고 직접 생성한 예약을 반환한다. 강제 종료나 네트워크 장애 후에는 `android device remote list --project="$ANDROID_STREAM_PROJECT"`에서 남은 예약을 확인하고 자신의 예약만 `android device remote remove RESERVATION_ID --project="$ANDROID_STREAM_PROJECT"`로 반환한다.

```sh
# USB 기기, Android Studio에서 이미 연결한 원격 기기
adb devices
npm run bench:mobile -- --serial SERIAL --smoke
# 직접 연결한 기기에서만 현재 소스를 빌드하고 로컬로 제공
npm run bench:mobile -- --serial SERIAL --local --scenes gangnam,highway
# 가상 기기는 자동화 확인용으로 구분
npm run bench:mobile -- --serial emulator-5554 --emulator --local --reuse-build --smoke
node tests/mobile-benchmark.mjs
```

`--serial`은 기존 기기의 연결과 예약을 유지한다. Google 원격 기기는 역방향 포트 연결을 지원하지 않아 기본값인 배포된 게임을 사용한다. USB와 가상 기기에서 `--local --reuse-build`는 기존 dist를 사용한다. 벤치마크용 디버그 앱의 패키지는 io.github.yjyu.koop.bench다. 동일 패키지가 이미 있으면 덮어쓰지 않는다.

모바일 기본값은 low, 7개 live 장면, 30,60 FPS, 조건당 8초, 1회다. `--caps 0`은 게임 내 제한을 해제한다. `--rounds 2`로 두 번째 회차에서 제한 순서를 뒤집을 수 있다. 기기 WebView에서 프레임을 측정한다. 화면 전송 속도와는 다르다. 측정 중 해상도와 화질의 변경을 검사한다. 실제 발열, 브라우저 버전, 화면 재생률과 클라우드 기기 환경도 결과에 영향을 준다.

기본 저장 위치는 `out/mobile-benchmark/<시각>/`이며 `--out`은 새 디렉터리를 지정한다. 조건이 끝날 때마다 summary.csv와 runs.json을 갱신한다. runs.json의 complete, kind, device, api, source, browser.build와 각 장면의 gpu를 먼저 확인한다. runnerCommit은 측정 도구의 로컬 커밋이다. GPU 타이머를 사용할 수 없으면 GPU 시간은 비워 둔다. storageMiB는 추적한 WebGL 버퍼와 텍스처 크기의 추정치다.
