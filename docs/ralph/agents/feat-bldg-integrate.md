# feat/bldg-integrate, 통합 브랜치 작업 노트

- 2026-12-07 09:28Z | [BLDG-A5] 워커 바이트 정리(출력 지오메트리 완전 동일) | worker gzip: `gzip -9c` 15,478→**14,883B**, perf-budget(zlib.gzipSync) 15,604→**15,000B**(가드 15,360B, 여유 360B) / DC 106(≤120) / 삼각형 1,146,845(변화 없음) / totalJS 359.4KB(<375), build,audit(buildingOverlap 0, buildingOnRoadNonBridge 0),perf exit 0, wgc `--report-only`: underground 0 / inBuilding 58 / lowOverRoad 9 / flipped 0(정리 전과 같음) | 지오메트리 해시: 전체 2,624청크 × near/mid + DEM 타일 10개(buildTerrain) + 오류 경로, 결과 객체의 모든 typed array 바이트,키,스칼라 FNV → 정리 전 워커와 **전부 일치**(대표 12청크 TOTAL 379025f, 전체 TOTAL 3ce2bcd3) | 완료

## 측정 방법 메모
- 브리프의 15,478B는 `gzip -9c` 값. `tests/perf-budget.mjs` 가드는 `zlib.gzipSync`(기본 레벨)로 재며 같은 파일에서 약 120B 더 크게 나온다(정리 전 15,604B). 주거 브랜치(+약 300B)가 들어와도 가드 기준 약 15,300B < 15,360B.
- 해시 도구: `.agent-shots/worker-hash.mjs <worker 경로> [청크,목록]`(git 제외 폴더). 정리 전 워커는 `git show HEAD:src/chunk-worker.js`로 꺼내 같은 폴더의 chunk-format/han-geo/earcut와 함께 비교.

## 바꾼 것 (모두 `[BLDG-A5]` 태그, 기능 제거 없음)
- `bil()`: 타일,개요 DEM 삼각 보간 공용(heightAt/sampleGridHeight 통합), `cvAt()`: 피복 조회 공용.
- `quad()`: 무창 0.06 텍셀 3,4점 면 공용 → `wq`,`box` 윗면,차양(awning),플랫폼 캐노피 옆면,모임/박공 지붕면이 사용. 정점 생성 순서와 삼각형 순서는 그대로(캐노피 밑면은 box보다 정점을 먼저 만드는 순서라 손대지 않음).
- `grid25()`: 25m 격자 색인 공용 → 도로 색인(makeRoadIndex), [BLDG-A4] 건물 격자 inB, 교차로 nearJ(40m 격자 3×3 탐색 대체). [BLDG-B] `free()`도 전체 건물을 도는 대신 inB를 쓴다(같은 판정: 점을 담는 건물은 반드시 그 칸에 등록돼 있음). inB/간판 검사의 `insideWithMargin(…,0)`은 `pointInPoly`와 같은 값이라 교체, insideWithMargin 안의 교차 판정도 pointInPoly를 호출.
- 건물 루프: `hr(a,b)` 중심 해시 공용(피로티,박공색은 같은 값인 `r` 재사용), `fr()` 외벽 앞 도로 샘플 공용, 외벽 정점 `wv()`, 상가 띠 정점 `sv()`, 발코니 밑면 `U()`, 코핑,발코니,지붕 톤 색 계산을 map으로.
- 도로: ribbon 가장자리 정점 `E()`, 차선 `mk()`(여러 오프셋), 횡단보도,정지선 `zb()`, 보도 두 줄 반복문.
- 나무 행렬 기록 `put()`, 지형 정점 `set()`, GeoBuf.pack 배열 변환, onmessage의 terrain/build 분기 통합(같은 메시지,같은 오류 형식).
- 비교 대입 min/max를 `Math.min/max`로(경계,나무 bbox,슬래브 축).
- `src/han-geo.js`: 어디서도 쓰지 않는 `HAN_MASK_BBOX` 계산에 `/* @__PURE__ */` 주석만 추가 → 워커 번들에서 죽은 코드 제거(-45B). 동작 변화 없음.

## 판단,주의
- 교차로 격자 교체는 `R+4 < 40m`일 때 기존과 같은 판정. 현재 전체 청크의 차도(c≤4) 최대 폭은 27m(R+4 ≤ 17.5m). 72m 넘는 도로가 생기면 기존 코드가 놓치던 교차로까지 잡는다(더 정확한 쪽).
- `Math.min/max`는 −0/+0 동점에서만 비교 대입과 다를 수 있다(값은 같음). 해시 결과 실데이터 차이 없음.
- 지형 색을 계산할 때 정점마다 작은 배열을 할당한다(타일당 약 1만 개). 측정 가능한 비용은 아니지만 필요하면 `_gc` 재사용으로 되돌릴 수 있다(+약 20B).
- 시도했다가 되돌림(gzip이 오히려 커짐): LM_TREE_CLEAR 문자열 압축 표기(+30B), Math 별칭(-50B지만 파일 전체를 고쳐야 해 병합 충돌 위험), `free()`의 some 표기, 지형 범위 헬퍼, insideWithMargin의 n 인자 제거.

- 2026-12-07 09:38Z | [BLDG-A5b] 병합(3c8be929) 뒤 워커 바이트 재정리(출력 완전 동일) | worker: perf-budget(zlib.gzipSync) 15,406→**15,266B**(−140B, 가드 15,360B,목표 ≤15,280B), `gzip -9c` 15,298→15,150B / DC 106 / 삼각형 1,164,359(병합본과 같음) / totalJS 359.7KB, build,audit(buildingOverlap 0, buildingOnRoadNonBridge 0),perf exit 0, wgc `--report-only`: underground 0 / inBuilding 167 / lowOverRoad 0 / flipped 0, 정리 전 병합본(3c8be929) 워커와 같은 수치(167은 detail=10000 면, 이번 변경과 무관) | 해시: 대표 12청크 TOTAL **2bd2edde**(리드 값과 같음), 전체 2,624청크 × near/mid + DEM 10타일 + 오류 경로 TOTAL cfd54a82, 정리 전과 전부 일치 | 완료

### A5b 변경 (모두 동작 동일)
- 새로 들어온 코드: 파라펫 지연 배치 DQ를 검사점 1개 형식 `[x, z, f, Y]`로(항상 점 1개였음), 파라펫 색을 배열 하나로 넘김, 공장 셔터 기둥,[BLDG-A6] 발코니 6점 검사가 변 위 점 헬퍼 `ep(t, o)` 공유, 변 단위 `ux, uz`를 한 번만 계산(차양,간판,캐노피가 재계산하던 것).
- `quad()`가 정점별 uv `[x, y, z, u, v]`를 선택적으로 받음 → 상가 1층 띠도 quad 사용. `cap()`: 다각형 수평 정점 추가 공용(지붕,도봉산 플랫폼 캐노피 위,아래판).
- 외벽 정점 `wv(j, y, f)`: v 좌표 `(y − gc)/floorA`를 안에서 계산(vb*va,vt 상수 제거, 같은 식).
- 나무 배치 검사 한 줄로(`inLandmarkPlaza`를 some으로, 건물 검사 `coll.some`), 한강 마스킹 도로 분기 통합.
- 시도했다가 되돌림(gzip이 커짐): 모임지붕 꼭짓점 배열 공유(+22B), 용마루 반길이 변수(+3B).

- 2026-12-07 09:50Z | [BLDG-A5c] civic 회귀 2항목 해소(공공 국기 게양대,현관 캐노피) | worker(zlib.gzipSync) 15,320→**15,318B**(순 −2B, 가드 15,360B), `gzip -9c` 15,211→15,218B / DC 106 / 삼각형 1,164,359→1,164,319 / totalJS 359.7KB, build,audit(buildingOverlap 0, buildingOnRoadNonBridge 0),perf exit 0 | `tests/worker-geometry-check.mjs --all --baseline`: underground `det detail=10000 colored` 37→**9**(기준선 9), lowOverRoad `det detail=10000 colored` 127→**0**(기준선 0), inBuilding `detail=10000 colored` 33→32, 남은 회귀는 `inBuilding det detail=2 gray0.4 +5`(bldg-a 담당, 손대지 않음 → 그래서 exit 1), 유형 총계 underground 9 / inBuilding 125 / lowOverRoad 0 / flipped 0 | 완료

### A5c 원인과 조치
- 서명 색 [0.72,0.72,0.65] = `AC_COL`(lin 0.86,0.86,0.82), detail 10000 = detB 박스. 표본 좌표가 0.15m 상자,1.1m 간격 → [BLDG-B] 공공(k=7) **국기 게양대**. 남은 9개(지면 위 2.1~2.4m, 두께 0.3m,윗면 0.8배 색) → [BLDG-B] **현관 캐노피**.
- 게양대 underground: 밑면을 기둥 중심 지반 높이에 두어 경사지에서 오르막 쪽 모서리가 0.07~0.16m 묻힘 → 밑면을 네 모서리 지반 최고점으로(내리막 쪽은 몇 cm 뜰 수 있음, 밑면 없는 기둥이라 거의 안 보임).
- 게양대 lowOverRoad: `free([px, pz])`가 중심점만 검사해 모서리(±0.075m)가 차도에 걸림 → `free(rect4(px, pz, 0.075, 0.075, 1, 0))` 네 모서리 검사.
- 캐노피 lowOverRoad: 생략 검사 사각형이 외벽 0.1~2.9m 앞(반깊이 1.4m)인데 그린 판은 0~3.0m → 바깥 0.1m 띠가 차도 위로 → 검사 사각형을 0.05m 바깥으로 옮겨 반깊이 1.45m(외벽 0.1~3.0m 앞, 벽 쪽 0.1m 여유는 그대로).
- 생략된 인스턴스(전체 청크 near): 게양대 ≈2,192→2,131(−2.8%), 캐노피 ≈2,158→2,111(−2.2%), 기능 유지. 바뀐 출력은 near LOD 551청크뿐(mid,지형 불변).
- 바이트 상쇄용 같은 출력 리팩터(기능 수정만 넣은 판과 전 청크 해시 일치 확인): makeRoadIndex 조회를 some으로, 나무 kind를 불리언으로, 피복별 나무 확률을 표로, 모임지붕 면 법선,색 분기를 배열 하나로.

- 2026-12-07 09:58Z | [BLDG-A5d] origin/feat/bldg-commercial(bd550041, A8) 병합 충돌 해결 | worker(zlib.gzipSync) 해결 직후 15,377B → **15,330B**(가드 15,360B,목표 ≤15,330B), `gzip -9c` 15,214B / DC 106 / 삼각형 1,164,207 / totalJS 359.7KB, build,audit(buildingOverlap 0, buildingOnRoadNonBridge 0),perf exit 0 | `tests/worker-geometry-check.mjs --all --baseline` **exit 0**(늘어난 유형,서명 없음, `inBuilding det detail=2 gray0.4` +5 해소), 총계 underground 9 / inBuilding 41 / lowOverRoad 0 / flipped 0 | 해시: 충돌 해결본과 바이트 축약본이 전체 2,624청크 × near/mid + DEM 10타일 + 오류 경로에서 일치(TOTAL 4700ee24) | 완료(`git add`까지, 커밋은 리드)

### A5d 해결 내용
- 충돌 1(건물 격자): 통합본의 `grid25()` 기반 `inB`(pointInPoly)를 유지하고 A8의 `clr()` 헬퍼를 그대로 추가(2m 이하 간격 × 깊이 0.1m,d 2줄, `inB`,`street` 사용). A8이 `insideWithMargin(…, x, z)`처럼 m을 생략한 것은 통합본 함수에서도 m²=NaN → 거리 조건 무시 → m=0과 같다(간판 검사 줄은 자동 병합).
- 충돌 2(발코니 띠): A8의 `clr(xi, zi, dx, dz, nx, nz, 0.25)`를 사용(ep 6점 검사를 대체). clr 안의 좌표식 `xa + dx*t/m + nx*o`는 `ep()`와 부동소수점 결과가 달라 ep로 바꾸지 않음(A8 출력 보존).
- 차양 `aok`,`ay`는 자동 병합됨. `ay`의 세 heightAt만 map으로 같은 값 축약. clr 주석의 'd/3'은 실제 코드(0.1m)에 맞게 고침.
- 바이트 상쇄(출력 동일): grid25와 교차로 노드 표를 Map 대신 일반 객체로(정수 키 조회 전용 / "x,z" 문자열 키라 삽입 순 순회 유지, 번들의 `/* @__PURE__ */ new Map` 주석과 get/set 제거, −34B), `free()` some 표기, 지형 인덱스 `idx.set`, 나무 크기,종류 식 정리, 교차로 반경 변수. 시도했다가 되돌림: insideWithMargin n 인자 제거(+2), 나무 높이 식(+3), 교차로 R의 map 표기(+1), 지형 인덱스 오프셋 직접 계산(+1).

## main 병합 준비

2026-12-07 10:20Z 작성, 기준 `origin/main` 5ec2e66d ... `feat/bldg-integrate` a49b6a97(T59 전봇대 병합 포함), 측정 스크립트 `.agent-shots/merge-prep-{measure,lamps,clone}.mjs`(git 제외 폴더, origin/main 워커 사본은 `.agent-shots/worker-main/`).

### 1. diff 요약 (13파일, +1,476 / −441)
| 파일 | 변경 | 기능, 출처(브랜치 / 커밋) |
|---|---|---|
| `src/chunk-worker.js` | +~260 / −~260 | 아래 기능표 전부. 통합 정리 A5,A5b(출력 동일 축약), A5c(게양대,캐노피 수정), A5d(A8 충돌 해결, 병합 de54887a) |
| `src/earcut.js` | −178 | z-order 해시 가속 경로 제거, commercial `180c8185`(T60). 80정점 초과 다각형 252개 인덱스 동일 확인(커밋 노트). 현재 최대 368정점(c_3_3) |
| `src/han-geo.js` | 1줄 | 미사용 `HAN_MASK_BBOX`에 `/* @__PURE__ */`, integrate A5 `aaae18e7` |
| `scripts/vite-glsl-trim.mjs`, `vite.config.js` | +89 / 3줄 | 빌드 전용 GLSL 공백,주석 제거(totalJS −2.3KB), commercial `d98a8386`(A2) |
| `tests/worker-geometry-check.mjs`, `tests/worker-geometry-baseline.json` | +383 / +34 | 워커 지오메트리 자동 검사,기준선 회귀 게이트, house `4a60d2bb`(C2),`9a5e84db`(C4) |
| `src/street-poles.js`, `src/main.js` | +221 / +10 | 골목 전봇대 1단계(기둥,완목,변압기), civic `ab12f613`(T59) |
| `docs/ralph/agents/*.md` | +~470 | 에이전트 노트 4개 |

워커 기능표 (모두 Near LOD, `detB`/`wallB` 기존 버퍼 → DC 증가 0, 형태는 절차적 추정):
| 기능 | 브랜치 | 커밋 |
|---|---|---|
| 상업 1층 차양, 옥상 간판 틀 | commercial | `a534ec1a` A → `76aa5ad8` A3(차도,경사,오목 외벽) → `d28e0212` A4(맞벽 이웃) → `bd550041` A8(`clr()` 2m×2줄 검사) |
| 아파트 발코니 띠 침범,경사 정리, 옥상 소품 이웃 침범 | commercial | `4e8e17be` A6, `9c7421a7` A7, `bd550041` A8 |
| 다세대 옥탑방(착지 충돌체) | commercial | `180c8185` T60 |
| 교회 첨탑(충돌), 학교,공공 현관 캐노피, 국기 게양대 | civic | `b7e7131b` B → `d0802fb1` B3 → integrate `1fb17324` A5c(경사 매몰,차도 침범) |
| 공장 도로면 1층 화물 셔터(야간 발광 없음) | civic | `c0f2cc10` T58 → `eded6d6d` B5 |
| 다세대,저층 아파트 옥상 난간(파라펫, 변마다 충돌 띠), 물탱크 모서리 검사 | house | `2f00eea2` C → `6fdbd11d` C3(외부 계단,창 차양은 제거) → `c2067d6e` C5(이웃 벽 속 변 생략) |

### 2. 성능 (perf-budget, 같은 기계에서 연속 실행)
| 항목 | origin/main | integrate | 비고 |
|---|---:|---:|---|
| DC(perf 장면) | 106 | 106 | shot 99→100, avatar 123→125 |
| 삼각형 | 1,143,619 | 1,165,623 | +1.9%(예산 +3% 이내) |
| p99 | 1000ms | 1000ms | 헤드리스 렌더러 고정값, 프레임 시간 근거로 못 씀. 실기기 측정 필요 |
| bootMs | 1,808 | 2,343 | 단일 실행값, 변동 큼(예산 15,000) |
| flight500 maxCommitMs | 0.2 | 0.2 | overBudget 0 |
| worker gzip(가드 기준) | 14.3KB | 14.6KB | 가드 15KB |
| totalJS | 361.3KB | 362.3KB | 가드 375KB |
| perf,audit | exit 0 | exit 0 | audit buildingOverlap 0, buildingOnRoadNonBridge 0 |
| 지오메트리 기준선 |, | exit 0 | 리드 확인(T60 병합 후); underground 9(=main), lowOverRoad 0, flipped 0 |

### 3. 충돌체,삼각형 (대표 12청크 Near, `merge-prep-measure.mjs`)
| 청크 | coll main→integ | 그중 파라펫 띠 | det 삼각형 main→integ | wall 삼각형 |
|---|---:|---:|---:|---:|
| c_0_0 | 215→328 | 114 | 240→1,148 | 9,821→9,835 |
| c_-1_1 | 337→392 | 57 | 440→1,364 | 12,915→12,919 |
| c_1_1 | 587→962 | 374 | 1,200→3,678 | 25,425→25,487 |
| c_2_0 | 1,002→1,055 | 54 | 1,090→3,132 | 34,709→35,129 |
| c_7_-1 | 1,556→2,680 | 1,128 | 10,874→14,810 | 49,807→49,949 |
| c_-17_17 | 1,927→**5,082** | 3,163 | 7,122→20,484 | 55,566→55,578 |
| c_15_-8 | 1,772→2,479 | 709 | 9,086→11,668 | 36,493→36,503 |
| c_-10_19 | 758→1,881 | 1,125 | 3,824→8,480 | 25,562→25,572 |
| c_-12_-10 | 1,026→3,390 | 2,366 | 10,830→19,976 | 39,593→39,593 |
| c_-10_-13 | 1,372→4,378 | 3,012 | 6,988→19,114 | 50,912→50,916 |
| c_14_5 | 550→666 | 117 | 1,220→2,278 | 15,938→16,952 |
| c_-16_21 | 345→386 | 41 | 3,140→3,196 | 13,502→14,302 |
| **합** | 11,447→**23,679**(×2.07) | 12,260 | 56,054→**109,328**(×1.95) | 370,243→372,735 |

전체 2,624청크: coll 854,343→1,897,975(×2.2, 파라펫 띠 1,046,956 = 55%), 청크 최대 1,927→5,082(c_-17_17), det 삼각형 10.51M→14.03M(+33%, 450m 밖 숨김), wall +0.1%.

### 4. 위험 지점
1. **ChunkCollider.push/roofAt 선형 탐색 비용 (주의).** 둘 다 3×3 청크 목록을 bbox 거르기로 전부 훑는다. 12청크 각 3×3 이웃 총 충돌체 74,029→150,814. 무작위 4만 점 평균 `push(r=0.35, y=−∞)` 26.2→**61.9µs**, `roofAt(y=∞)` 16.6→**37.2µs**. 플레이어 프레임당 push 1~3회,roofAt 1~2회는 0.2ms 안팎이라 괜찮다. 문제는 **메인 스레드 일괄 호출**:
   - 가로등 재배치(`placeStreetlights` → `isBlocked` → `coll.push`, 청크 커밋 뒤 0.5s마다 가능): 실제 배치 코드로 측정(`merge-prep-lamps.mjs`) c_7_-1 7.6→**16.9ms**(324회), c_-17_17 4.6→7.2ms, c_0_0 8.5→10.7ms. 배치 결과(가로등 수)는 같음. 16.9ms는 60fps 한 프레임을 넘는 끊김 후보. 버스정류장 배치(`isBlocked`)도 같은 경로.
   - T59 `street-poles.js`는 `coll.byChunk`를 20m 격자로 다시 색인하며 띠 포함 전체를 순회 → 청크당 색인 비용도 띠 수에 비례.
   - 완화안(main 병합 전 또는 직후, 워커 바이트 영향 없음): (a) 파라펫 띠를 건물 항목의 속성으로 합치거나 `push`가 `y=−∞` 호출에서 `bx` 띠를 건너뛰기(띠는 옥상 보행자 전용), 지상 판정 결과는 그대로, (b) ChunkCollider에 청크별 격자 색인(streamer.js 충돌 코드, 재질,셰이더 영역 아님, 담당 확인 필요).
2. **워커 Near 빌드 시간,결과 전송.** 같은 청크 near 빌드(오프스레드) c_-17_17 23.6→51.1ms, c_-10_-13 24.5→40.2ms, c_7_-1 22.8→36.4ms(검사 헬퍼 inB*clr,grid 조회 증가). flight500 overBudget 0이라 스트리밍 예산 안이지만 고속 이동 시 Near 도착이 늦어질 수 있다. coll structuredClone(postMessage 근사) 1.48→3.30ms(c_-17_17), 메인 스레드 역직렬화 몫이 청크 커밋마다 붙는다.
3. **det 삼각형 +33%(전 청크),장면 +1.9%.** 450m 밖 자동 숨김이라 perf 장면 영향은 작다. 저사양(모바일 DC<120은 그대로)에서 다세대 밀집 구역(c_-17_17 det 7k→20k) 근접 시 정점 처리량 확인 필요.
4. **경사지.** 기준선 검사기는 underground 9(main과 같음),lowOverRoad 0. A5c로 게양대 밑면을 모서리 지반 최고점에 둬 내리막 쪽이 수 cm 뜰 수 있음(밑면 없는 0.15m 기둥). 발코니(A7,A8),차양(A3,A8)은 지반 최고점 기준 생략/상향. 검사기는 `det` 버퍼만 보므로 `wallB`에 들어간 셔터,첨탑,옥탑은 이 검사 범위 밖, 경사지 육안 확인 권장.
5. **earcut 해시 경로 제거.** 큰 다각형에서 O(n²)이지만 현재 데이터 최대 368정점, 80정점 초과 207동(전 청크), 커밋 노트상 시간 합 13→8ms. 향후 수천 정점 풋프린트가 들어오면 재검토.
6. **충돌 띠의 게임플레이.** 파라펫 띠(top=옥상+1m)는 옥상 테두리에서 보행자를 막고 roofAt 착지 후보에서는 빠짐(step 0.6). 차량,카메라 프로브(`main.js:926` shot probe, fleet)는 y 조건으로 대부분 건너뜀, 헬기,드론 저고도 옥상 비행 시 반응 확인 권장.

### 5. 병합 권고
- 기능,게이트(build,audit,perf,지오메트리 기준선)는 통과, 병합 가능.
- 다만 위험 1(가로등 재배치 16.9ms)은 체감 끊김 후보라, main 병합과 함께 완화안 (a)를 별도 작은 PR로 붙이거나 병합 후 첫 과제로 잡는 것을 권장. 실기기(데스크톱,모바일) p99를 c_-17_17,c_7_-1 근처에서 한 번 재는 것도 필요(헤드리스 p99는 1000ms 고정).

## A5f 지상 판정 충돌 탐색 경감 (main 병합 전 위험 1 해소)

- 2026-12-07 10:29Z | ChunkCollider 지상 판정 목록 분리 | build 0, audit 0/0, 기준선 `--all --baseline` exit 0(늘어난 유형,서명 없음, 워커 변경 없음), perf exit 0: DC 106 / 삼각형 1,172,303(T61 병합분 포함) / worker 14.8KB / totalJS 362.6KB, flight500 overBudget 0, zero-hitch 누수 0 | 대표 청크 c_7_-1, c_-17_17, c_0_0, c_-10_-13 | 완료

**변경(`src/streamer.js` 충돌 코드만, +7/−4 줄; 재질,셰이더 무관):** 완화안 (a)를 택함. `setChunk`가 청크마다 옥상 부속(`bx` 보유 항목, 파라펫 띠,물탱크,옥탑방,T61 옥상 소품 충돌체) 뺀 목록 `_gNum`을 함께 만든다. `push(p, r)`처럼 **y를 생략한 호출**(= y=−∞, 지상 판정)은 이 목록만 훑는다. 옥상 부속은 소속 건물 풋프린트 안 지붕 위에 있으므로, 지상 점은 어차피 건물 본체가 막는다. 그래서 결과는 같고 탐색량만 준다. y를 넘기는 호출(보행 `st.pos.y+0.5`, 비행, 촬영 프로브)과 `roofAt`은 전체 목록 그대로라 옥상 난간 막힘,착지가 유지된다. y 생략 호출: 가로등,버스정류장 `isBlocked`, 스폰,텔레포트,하차 위치 보정(`main.js` 601/633/646/657/1079/1081). 모두 지상 위치라 의미가 같다. 메모리는 청크당 배열 하나 추가(항목 객체 공유). (b) 격자 색인은 아래 수치상 불필요해 보류.

**전후 측정(같은 작업 트리, `streamer.js`만 HEAD↔A5f 교체):**
| 항목 | A5f 전 | A5f 후 | 참고 origin/main |
|---|---:|---:|---:|
| 가로등 재배치 c_7_-1 (`merge-prep-lamps.mjs`, 5회 평균) | 10.0ms (A5e 단발 16.9ms) | **5.1ms** | 7.6ms(A5e 단발) |
| 가로등 재배치 c_-17_17 / c_-10_-13 / c_0_0 | 6.0 / 12.8 / 5.4ms | 1.9 / 3.1 / 3.7ms |, |
| 가로등 배치 결과(개수,위치 FNV) | 46 `20a7382a`, 17 `5b4a1ba7`, 85 `fb71a9f1`, 33 `cd70603a` | **완전 동일** |, |
| push y 생략(지상) µs, 12청크 3×3 무작위 4만 점 (`a5f-bench.mjs`) | 61.9 | **22.9** | 17.1 |
| push y=40(보행) µs | ≈62 | 47.5(변경 없음, 띠 포함 유지) | 16.2 |
| roofAt µs | 37.2 | 35.3(변경 없음) | 13.3 |

- 보행 push,roofAt은 플레이어 프레임당 1~3회라 0.15ms 안팎이다. roofAt 반복 루프(`shotViewClear`,`nearestFreeSpot`)는 `__game.shot` 디버그 경로뿐이다. 그래서 (b) 격자 색인은 지금 필요 없다. 충돌체가 더 늘면 그때 ChunkCollider 내부 20m 격자로 진행.
- **street-poles 색인 비용**(`chunkPoles`의 20m 격자, 3×3 이웃, 청크당 1회,프레임당 1청크 분산): 전체 목록 0.57ms, 옥상 부속 제외 시 0.37ms, main 데이터 0.36ms. 청크마다 한 번이고 예산 분산도 돼 있어 손대지 않았다. T59 `street-poles.js`는 civic 담당 파일이기도 하다. 원하면 `collOf`가 `bx` 항목을 거르면 된다(지상 판정이라 결과 동일 예상, 전봇대 위치 해시로 확인 필요).
- **브라우저 확인**(`.agent-shots/a5f-browser.py`, 헤드리스 크롬, 실게임 `__game.tick`,`streamer.collider`), c_-17_17,c_7_-1 각각:
  - 난간 6곳: 지붕 안 2.5m에서 바깥으로 3초 걷기. 12/12 지붕 안에 머묾, 최저 y = 옥상 높이(추락 0). 같은 띠 중점에서 보행 push는 띠에 맞고(12/12), 지상 push는 띠를 무시(12/12).
  - 옥탑방 4곳,물탱크 4곳: 꼭대기 +3m에서 낙하 → 16/16 착지(top과 오차 < 5cm). pageErrors 0.
  - 스크린샷은 시작 화면만 찍혀 판단에 쓰지 않음(수치 검사로 대체, 파일 삭제).
- 측정 스크립트: `.agent-shots/merge-prep-lamps.mjs`(반복 평균,위치 해시 추가), `.agent-shots/a5f-bench.mjs`(`WORKER=` 로 main 사본 비교), `.agent-shots/a5f-browser.py`.
- 주의: 비교 중 `_hit`가 공유 결과 객체라 push 두 번을 연달아 부르면 앞 결과가 덮인다(기존 동작, 문서화만). 검사 스크립트는 즉시 값 복사로 처리.

## A5g origin/main(M5B-2) 병합 충돌 해결

- 2026-12-07 10:46Z | origin/main e71a51d7 병합(충돌 10블록, `src/chunk-worker.js`) + 도로 코드 출력 동일 중복 제거 | build 0, audit 0/0, 기준선 `--all --baseline` exit 0(underground 9→9, inBuilding 6667→40, lowOverRoad 0, flipped 0, 늘어난 유형 없음), **perf exit 1: worker 15,800B > 가드 15,360B(+440B)**, 가드 수정 안 함, 기능 제거는 리드 결정 대기 | 전 청크 해시 | 진행(병합 해결,스테이징 완료, 워커 가드만 미달)

**충돌 해결 원칙과 결과** (`git merge --no-commit origin/main` → `git add`, 커밋은 리드):
| 블록 | 채택 |
|---|---|
| `box()` 윗면 | main의 `det` 전달,`det<0` 밑면(교각용) 유지. 두 면은 통합본 `quad()`로 냄(정점 순서,식 같음) |
| `ribbon()` | main(M5B-2: 배열 y,`loc` uv,`segN`) |
| `cap()` vs `extrude`,`rbtIsland`,`buildViaduct` | 둘 다 유지(통합본 `cap`은 건물 지붕,캐노피 전용) |
| 교차로 수집,`nearJ` | main(교량,회전교차로 제외, `rbts` 판정) |
| 도로 메시,보도,연석,고가,데칼, 횡단보도 | main 전부. 통합본의 `lineB`,`mk`,`zb` 축약은 main에서 그 코드가 사라져 함께 폐기 |
| `streamer.js` | 자동 병합(main의 `hanBridges` 전달,도로 셰이더 + A5f 지상 충돌 목록 공존) |

**도로 출력 동일 증명:** `.agent-shots/road-hash.mjs <A> <B> all`. 건물 버퍼(wall,glass,shop,det*coll,bs)를 뺀 모든 키(road,water,line,roadSegs,나무,나무 경계구 등)를 키별로 FNV 해시하고, 지형 타일 `buildTerrain`도 비교. 결과:
- origin/main 워커 사본(`.agent-shots/worker-main2/`) vs 병합본: 2,624청크 × near,mid = 5,248빌드, 지형 720타일 **완전 동일**. 회전교차로 교통섬은 `coll`(건물 충돌체)과의 겹침을 검사하는데, 통합본은 충돌체가 많아도 결과가 같았다.
- 중복 제거 후 재실행해도 **완전 동일**.
- 건물 포함 전체 출력: 중복 제거 전 병합본 사본(`.agent-shots/worker-merge0/`)과 대표 12청크 near,mid,지형,오류 경로 전체 해시 `dd8020d` **동일**.

**중복 제거(출력 동일, 15,981→15,800B, −181B)**, 전부 `[BLDG-A5g]` 주석:
- 한강 `inHanWater`,`bridgeSurfaceAt` → `hanAt(x, z, br)` 하나(같은 식,순서)
- 선분 길이 `sl(P, i)`(리본,단면,고가 4곳)
- `ribbon` 좌우 모서리 `E(s)`, `extrude` 단면 끝 정점 `V()`
- 교차로 40m 격자 → 통합본 `grid25()`(A5와 같은 근거)
- 교통섬 원 위 점 `pt()`
- 고가 연석,방음벽 `rail()`, 보도,연석 좌우 루프
- 횡단보도 데칼 꼭짓점 `v(t, s, wv)`

남은 도로 코드는 이미 조밀해 더 줄여도 수십 B 수준이다. 440B는 출력 동일 축약으로 메우기 어렵다.

**크기 분해(같은 vite 빌드, zlib.gzipSync):** origin/main 단독 15,208B, 병합 전 통합본(c2a5ce63) 15,191B, 단순 병합 15,981B, 중복 제거 후 15,800B.

### 제거 후보(제거 안 함, 리드 결정용, 실측)
B6 표 하위부터(파라펫 21위 제외), 현재 병합본에서 블록과 그 블록만 쓰는 헬퍼까지 지운 사본(`.agent-shots/a5g-var/*.js`)을 실제 vite 빌드해 측정. 각 행은 앞 행까지 누적.
| 후보 | B6 순위,출처 | 사본 | 워커 B | 누적 절감 | 가드 대비 |
|---|---|---|---:|---:|---:|
| (현재) |, |, | 15,800 |, | +440 |
| B 공공 국기 게양대 | 15, civic | v1 | 15,726 | −74 | +366 |
| + B 교회 첨탑(탑,십자가,충돌) | 19, civic | v2 | 15,609 | −191 | +249 |
| + B 학교,공공 캐노피(+`free`,`cano`) | 20, civic | v3 | 15,434 | −366 | **+74(미달)** |
| T61 옥상 화분,대야,평상만 | B6 이후 기능(표에 없음), commercial | t61 | 15,574 | −226 | +214 |
| 게양대 + 첨탑 + T61 |, | v2t61 | 15,388 | −412 | +28(미달) |
| **게양대 + 첨탑 + 캐노피 + T61** |, | **v3t61** | **15,215** | **−585** | **−145(통과)** |

- **perf 통과 사본 = `v3t61`**: 국기 게양대, 교회 첨탑, 학교,공공 캐노피(`free`,`cano` 포함), T61 옥상 화분,고무 대야,평상 블록을 뺀 것. 이 사본을 `src`에 잠시 넣어 실행한 perf는 exit 0: worker 14.9KB, DC 101, 삼각형 1,197,459, flight500 overBudget 0, zero-hitch 누수 0. 실행 후 `src`는 중복 제거 병합본(15,800B)으로 복원했다.
- B6 세 항목(게양대,첨탑,캐노피)만으로는 74B 모자란다. 다음 B6 하위는 18위 T33 실외기(main, B6 표 70B)라, 이를 더하면 대략 경계선이다(미측정). T61(가치 미평가, 226B)은 대안이다.
- T61 제거 시 `O`,`fr` 점유 원 코드 일부가 죽은 코드로 남아 몇 B 더 줄일 여지가 있다.

**재현:** `.agent-shots/a5g-size.sh`(빌드+워커 gzip), `.agent-shots/road-hash.mjs`, `.agent-shots/worker-hash.mjs`(이번에 `hanBridges` init 추가).

## A5h T61 옥상 화분,고무 대야,평상 → 메인 스레드 공용 API 이관

- 2026-12-07 11:09Z | `src/rooftop-props.js` 신규(street-props `target:'coll'`, 생성기 compute) + bundle export 한 줄 + `main.js` 생성,update,`__game.rooftopProps` | build 0, audit 0/0, 기준선 exit 0(워커 무수정), perf exit 0: DC 101 / 삼각형 1,197,459 / worker 14.9KB / totalJS 370.3KB, flight500 overBudget 0, zero-hitch 누수 0 | 공중 2컷(원래 T61 시점) | 완료(병합 대기: origin/feat/bldg-civic B8을 `--no-commit` 병합한 위에 작업, 충돌 없음)

**병합:** 리드 지시대로 `git merge --no-commit origin/feat/bldg-civic`(B8: T64 외벽 실외기, street-props `target`,`ctx.coll`,생성기 compute,`stats`). 자동 병합, 충돌 0. bundle export는 기존 세 줄에 `createRooftopProps` 한 줄을 더함.

**원래 규칙의 출처:** `git show aac33040:src/chunk-worker.js > .agent-shots/t61-src.js`(T61 블록). 지금 워커의 T33 물탱크,T60 옥탑방,실외기 규칙(A9 축약본)과 대조.

**충돌체에서 그대로 복원되는 것(근사 없음):**
- 건물 충돌체 `pts`,`x0~z1`,`top` → 꼭짓점 평균 중심 cx*cz, 부호 면적, 건물 해시 `hr`. 워커와 같은 정수 해시 `rnd`이고 순서도 같아 g*hv,실외기 해시가 일치.
- 점유 원:
  - 중앙 코어 근사: bbox 짧은 변 ×0.16+1. 원래도 근사식이라 동일.
  - 물탱크: tank 충돌체 → 중심, 반경 = 한 변.
  - 옥탑방: bx 항목 중 top = 옥상+2.4 → 중심 x0+2.6, 반경 2.6.
  - 실외기: 충돌체가 없어 워커 해시 규칙(`hr(23,29)<0.35`, 꼭짓점 0.7 지점, 여백,이웃 검사)으로 다시 계산.
- 화분,대야,평상 배치식: 변 선택, 0.9m,2.4m 안쪽, 1.1m 간격 최대 5개, 4번째 대야, g<0.1 평상, 반경+0.25 여백, 이웃 ±r 3×3점, 점유 원 검사. 원래 T61 그대로.

**근사(워커에만 있는 정보: 용도 k*h,채움,기와):**
- 평지붕(ridge 없음), h 6~20m, 면적 40㎡+.
  - h = 옥상 − min(꼭짓점 지반 평균, 중심 지반)으로 워커 h를 복원(옥상이 '지반 최고+2.6' 하한에 걸린 건물만 다름).
- 그리고 다음 중 하나:
  - (a) 옥상 부속(물탱크,옥탑방,파라펫 띠)이 있음.
  - (b) 부속이 없고 hv ≥ 0.7(워커가 물탱크를 시도하지 않음), 또는 hv < 0.7이지만 워커 물탱크 검사가 실패할 자리.
  - 물탱크가 들어갈 자리인데 없으면 다세대가 아니므로 제외.
- 이웃 건물 판정: 워커는 같은 청크 건물, 이관본은 이웃 3×3 충돌체 건물. 경계 근처에서 약간 더 엄격하다.

**검증**(`.agent-shots/a5h-check.mjs`: 같은 배치 함수에 실제 k*h,채움,기와를 넣은 '원래 조건' 결과와 비교):

| 범위 | 근사 배치 | 원래 조건 | 공통 | 원래 재현율 | 근사 정밀도 |
|---|---:|---:|---:|---:|---:|
| 대표 12청크 | 2,738 | 2,149 | 2,149 | 100% | 78.5% |
| 서울 전체 2,624청크 | 227,259 | 190,611 | 190,545 | **100.0%** | **83.8%** |

- 남는 16%는 다세대가 아닌 6~20m 평지붕(상가,공공 등, b에서 섞임)과 저층 아파트(k=1, h<15, a에서 섞임) 위 소품이다.
- 첫 근사 (a)만 쓰면 12청크에서 재현율 72%,정밀도 99.8%였다. 원래 air1 컷의 평상 건물(k=2, h 7.6m, 부속 없음, hv 0.66)이 빠져 (b)를 추가했다.
- (b)를 'hv≥0.7만'으로 두면 95%,82%였다.

**메시,성능:**
- 단위 상자(밑면 없음, 윗면 0.8배 음영 = 워커 `box`) InstancedMesh 1개 + instanceColor, MeshLambertMaterial(vertexColors), 셰이더 0.
- 반경 450m(저사양 300m), maxCount 2500. 그림자 투사 끔.
- **DC +1:** 같은 장면에서 메시 표시/숨김으로 렌더 호출 98/97, 132/131, 86/85, 107/106.
- **totalJS:** 377,790→379,222B(**+1,432B gzip**). 거의 전부 지연 청크 street-props-bundle(6,668→8,066B)이고 boot 영향 0. perf 표기 370.3KB(< 375KB).
- **재배치 비용:**
  - 노드 청크당 compute(생성기 전체): 12청크 평균 7.4ms,최대 12.6ms, 서울 전체 평균 2.4ms,최대 58.7ms. 건물 4동마다 yield라 공용부가 프레임당 3ms씩 나눔.
  - 브라우저(헤드리스, 단독 실행) `stats`: sliceMsMax 3.2/2.9ms, rebuildMsMax 3.4/3.8ms. 같은 실행의 외벽 실외기는 7.6/3.0ms.
  - 다른 측정과 동시에 돌린 실행에서는 5.5~8.6ms까지 나왔다(CPU 경합).
- 공용 API 한계: `target:'coll'`은 충돌체가 있는 Near 청크만 계산하므로 Near 반경 밖(450m 안이라도)은 비어 있다. 원래 워커 detB도 Near 전용이라 같다.

**공중 2컷**(원래 T61 컷 좌표, 눈높이 26m,pitch −40°, `.agent-shots/a5h-air1.png`,`a5h-air2.png`):
- air1 (37.47830,126.92537 북향): 회색 지붕의 화분 줄 + 붉은 대야 + 평상. 원래 노트 설명과 같다. 근사 1차에서는 빠졌다가 (b) 보강 후 나타났다.
- air2 (37.47809,126.92671 동향): 녹색 지붕의 평상 + 화분 2개와 뒤쪽 지붕의 화분 줄,대야가 원래 T61 컷과 같은 자리다. 실외기,물탱크와 겹침 없음.
- 원래 air1 이미지는 다른 작업 트리에 있어 직접 비교는 air2만 했다(리드 지시로 다른 트리 파일은 읽지 않음).
- 색은 MeshLambert 조명이라 워커 detB 셰이더와 미세하게 다를 수 있다. 눈으로 보기에 큰 차이는 없다.

**재현:** `node .agent-shots/a5h-check.mjs [all|청크목록]`(`NEAR=x,z`,`WHY=x,z` 진단 옵션), `/home/snupi/Work/.team/venv/bin/python -I .agent-shots/a5h-shots.py dist '[[lat,lon,heading,eye,pitchDeg,"out.png"]]'`.

## A5i 교회 첨탑,학교/공공 캐노피,국기 게양대 → 메인 스레드 공용 API로 복원

- 2026-12-07 11:23Z | 워커 건물 충돌체에 용도 `k` 한 필드 추가 + `src/civic-props.js` 신규(`target:'coll'`, 생성기) + bundle export 한 줄 + `main.js` 생성,update,`__game.civicProps` | build 0, audit 0/0, 기준선 exit 0, perf exit 0: DC 101 / 삼각형 1,197,459 / worker 14.9KB / totalJS 371.4KB, flight500 overBudget 0, zero-hitch 누수 0 | 05-shop-eye 외 3컷 | 완료(첨탑 충돌체만 생략)

**워커 변경:** `coll.push({ pts: P, …, ridge, k })` 한 곳.
- worker gzip 15,215→15,217B(**+2B**).
- 출력 지오메트리 불변: `EXCL=coll node .agent-shots/road-hash.mjs <변경 전 사본> src/chunk-worker.js all` → 2,624청크 × near,mid의 wall,det,glass,shop,road,water,line,나무,roadSegs와 지형 720타일 **완전 동일**. 충돌체 객체만 달라졌다.

**원래 규칙 출처:** 리드가 말한 origin/feat/bldg-civic 워커(`.agent-shots/civic-src.js`)는 A5c 수정 전 판이다(캐노피 판 검사 0.1~2.9m, 게양대 밑면이 중심 지반). 그래서 통합본에서 A5c까지 반영된 마지막 워커 c2a5ce63(`.agent-shots/a5c-src.js`)의 [BLDG-B],[BLDG-B3],[BLDG-A5c] 블록을 그대로 옮겼다.
- 길 판정: 워커처럼 이 청크 roadSegs만, 25m 격자에 경계 상자 ±폭/2.
- 건물 판정: 이 청크 건물만, 자기 포함.
- 변 순서,법선,중점,층고선 식은 부동소수까지 같게 맞췄다(`(xi+xj)/2`, `top-(gmin-1.2)`).

**충돌체에서 복원:**
- 중심,면적,해시 r,r2.
- 첨탑 기준 옥상 = top − ridge 상승분.
- h = 옥상 − min(꼭짓점 지반 평균, 중심 지반).

**근사:**
- 채움,유리 BFLAG는 충돌체에 없다. 채움 아님으로 두고, 유리는 높이,해시 규칙만 적용한다.

**검증**(`.agent-shots/a5i-check.mjs`): 원래 워커 c2a5ce63 사본(`.agent-shots/worker-a5c/`)에 첨탑,캐노피,게양대 위치 기록만 넣은 계측판과, 이관본 배치를 위치(소수 3자리),높이(1e-6)로 비교했다.

| 범위 | 첨탑 원래/이관/일치 | 캐노피 | 게양대 |
|---|---|---|---|
| 대표 12청크 | 6 / 6 / 6 | 14 / 14 / 14 | 6 / 6 / 6 |
| 서울 전체 2,624청크 | 920 / 927 / 920 | 2,116 / 2,116 / 2,116 | 2,133 / 2,133 / 2,133 |

- 원래 배치는 전부 같은 위치,높이로 재현됐다.
- 이관에만 있는 7개는 모두 첨탑(0.8%)이다. 채움,유리 플래그 건물로 추정한다(플래그가 충돌체에 없음).
- compute: 노드 청크 평균 0.34ms,최대 16.6ms(생성기, 4동마다 yield).

**생략,차이:**
- **첨탑 충돌체(착지)는 생략.** 공용 API는 충돌체를 추가하는 경로가 없다. 충돌체 목록을 소품 모듈이 직접 고치면 streamer 소유 데이터를 건드리고, 재계산 때 중복된다. 탑 위 착지,옥상 보행 막힘이 원래보다 빠진다.
- 탑 가시 거리: 원래는 wallB(Near,Mid, B6 표 ≤1,900m), 이관본은 Near 청크(850m,저사양 520m)만.
- 색: MeshLambert 조명이라 워커 셰이더와 미세하게 다를 수 있다.

**메시:** rooftop-props와 같은 단위 상자(이번에 밑면 포함 옵션 추가, 캐노피 밑면) InstancedMesh 1개 + instanceColor, maxCount 600.
- **DC +1:** 메시 표시/숨김 111/110, 106/105, 124/123, 122/121.

**totalJS:** 379,222→380,356B(**+1,134B ≤ 1,200B**). 지연 bundle 8,066→9,168B. `lin`,`insideWithMargin`,`rnd`,상자 지오메트리를 rooftop-props에서 공유했고, 검증용 `info` 경로를 빼서 35B를 더 줄였다. perf 표기 370.3→371.4KB.

**재배치 비용:** 브라우저(헤드리스) `stats` sliceMsMax 1.8~6.1ms, rebuildMsMax 2.4~7.6ms. 같은 실행의 외벽 실외기는 3~10.6ms였다.

**컷**(`.agent-shots/a5i-*.png`):
- `a5i-05-shop-eye.png`(37.573193,126.991369, 166°, 눈높이 1.7m, pitch 2°, B2 감사 05번 눈높이 컷): 대로 끝 오른쪽 건물 위 첨탑과 십자가.
- `a5i-civic9.png`(37.570047,126.977675, 180°, 25m, −27°): 공공 건물 현관 캐노피 + 보도 위 게양대 3본(원래 civic9 컷 설명과 같음).
- `a5i-school6.png`(37.565363,126.992635, 270°, 6m): 학교 정면 1층 위 캐노피.
- `a5i-spire.png`(37.566711,126.966287, 0°, 45m, −25°): 원래 첨탑 1번 확인 좌표지만 이 프레임에서는 첨탑을 식별하지 못했다(캐노피만 보임). 카메라 위치 보정(snap) 차이로 추정하며 미확인.
- 컷 촬영은 free-spot 보정(snap 20)으로 했다. snap 0이면 벽 속에서 찍혀 다시 찍었다.

**참고:** A5h 옥상 소품도 이제 충돌체의 k로 '다세대' 판정을 정확히 할 수 있다(정밀도 83.8% → 크게 개선 예상). 이번 과제 범위 밖이라 손대지 않았다.

## A5j 메인 스레드 거리 소품 6종 누적 비용 측정 + 공용 프레임 예산 + 중복 공용화

- 2026-12-07 | `src/street-props.js` 공용 스케줄러,공용 보조 + 6개 모듈(`street-poles`,`projecting-signs`,`wall-units`,`rooftop-props`,`civic-props`,`alley-pots`) 정리 | build 0, audit 0/0, 기준선 exit 0, perf exit 0: DC 101 / worker 14.9KB / totalJS 371.6KB(372.6에서 −1.0), flight500 overBudget 0, zero-hitch 누수 0 | 배치,지오메트리 HEAD와 동일 | 완료
- 원격 64fff5a8(A10,B10,C10, worker,streamer만)을 작업 중 `git pull --ff-only`로 받음. 겹침 없음(pull이 자동 stash 후 그대로 적용).

### (1) 누적 비용 측정, `.agent-shots/a5j-measure.py`
- 방법: 6개 모듈의 `update`를 감싸 프레임마다 모듈별 ms를 기록했다. 실제 rAF처럼 tick 하나 = 태스크 하나가 되도록, tick 뒤에 마이크로태스크를 비웠다.
- 시나리오:
  - flight: perf flight500과 같은 경로(0,0에서 140m/s 동쪽), 180프레임.
  - trip: 관악 −8250,8750 근방 ±250m 왕복(60m/s), 1800프레임.
- 기록 항목: 커밋 후 프레임 수(sinceCommit), 힙(gc 후).
- 헤드리스 swiftshader라 실행마다 편차가 있다. HEAD 빌드와 새 빌드를 번갈아 2회씩 돌렸다.

| | flight 프레임 합계 최대 | flight p99 | flight p95 | trip 최대 | trip p99 | 힙(trip 끝, gc 후) |
|---|---|---|---|---|---|---|
| HEAD 1,2회 (모듈별 3ms 따로) | **12.5 / 10.2ms** | 7.9 / 6.3 | 3.4 / 4.4 | 3.3 / 3.2 | 0.1 / 0.1 | 151.2 / 151.0MB |
| A5j 1,2회 (공용 3ms) | **5.1 / 3.7ms** | 3.4 / 3.2 | 3.1 / 3.0 | 3.1 / 3.3 | 3.0 / 3.0 | 150.8 / 151.0MB |

**몰림:** HEAD는 3ms를 넘는 프레임이 전부 커밋 직후 40프레임 안에 몰렸다(9/9, 12/12). 커밋이 6개 모듈의 서명을 동시에 무효화해 같은 프레임에 6개가 각자 3ms 가까이 쓴다. 최악은 커밋 직후 1프레임에서 6개 합계 11.2ms였다(측정 초판).

**A5j 후:**
- 같은 프레임에 여럿이 돌아도 합계가 3ms 근처에서 멈춘다.
- 남은 초과(최대 5.1ms)는 마감 직전에 시작한 한 단계가 길었던 경우다. 단계 길이 자체가 원인이다.
- trip p99가 0.1→3.0ms로 오른 것은 일을 뒤로 미뤄 여러 프레임에 펴 바른 결과다. 최대는 같다.

**힙:** 증가 없음. trip 시작 대비 끝이 오히려 낮다(gc 후 ~151MB). flight 직후 값은 흔들려서(164~198MB) 판단에서 제외했다.

### 공용 스케줄러(리팩터)
- 모듈 전체가 프레임당 **SLICE 3ms(저사양 2ms) 하나**를 나눠 쓴다.
  - 그 프레임 첫 재배치가 마감 시각을 정하고, tick이 끝나면 마이크로태스크로 초기화한다. 그래서 main.js는 바꾸지 않았다.
  - 마감이 지나면 그 프레임에는 분할 단계를 시작하지 않고, 이동,커밋으로 생긴 전체 재배치(`due`)도 다음 프레임으로 미룬다.
  - 우선순위는 tick 호출 순서다: 전봇대 → 간판 → 실외기 → 옥상 → 첨탑 → 화분.
- 동기 함수였던 전봇대 `placePoles`(+전선),간판 `placeSigns`를 생성기로 바꿨다(길,면 8개마다 yield). 원래는 한 번에 최대 3~4ms 단일 단계였다.
- 동기 이름(`placePoles`,`placeSigns`)은 `run()` 래퍼로 남겼다.

### (2) totalJS 절감, 중복 공용화
- `street-props.js`에 공용 보조를 추가했다:
  - `segD`(점-선분 거리, 원래 6곳)
  - `roadIndex`(길 세그먼트 격자 + 노면 판정, 4곳, civic은 워커와 같은 25m 칸으로)
  - `ring`(중심,면적,지반 합/최저, 4곳)
  - `edge`(변 값, 4곳)
  - `run`(생성기 실행, 4곳)
  - `isBldg`(2곳)
  - `mergeParts`(색 부품 병합 + morph 접기, 4곳)
  - `gridSteps` 칸 크기 인자
  - `createStreetProps` 기본값: vertexColors Lambert 재질, 기본 write(s→compose / 아니면 yaw 회전, col → instanceColor, `morph` 키 → morph 0번), `alias`(items 별칭: units,pots,signs,poles), ctx `H`,`ter`
- 모듈별 정리:
  - write,재질,래퍼 객체 제거. 생성 함수는 `o => createStreetProps({ ...o, … })` 형태로 바꿨다.
  - civic `grid25` 삭제, rooftop 상자 지오메트리를 짧게, 화분의 상가 면 해석은 `facesFromShop`을 재사용.
  - 상수 객체(UNIT,PSIGN,POT*POLE,WIRE)는 지역 const로 바꿔 최소화 때 숫자로 접히게 했다. 객체 export는 도구용으로 남겼고, 번들에서는 트리 셰이킹으로 빠진다.
- 간판 항목에는 `s: [1, h, 1]`이 추가됐다(기본 write용). 값 자체는 같다.
- **결과:** 지연 bundle gzip 10,321 → 9,184B(**−1,137B**, 스케줄러 증가분 포함). totalJS 381,536 → 380,506B(perf 372.6 → 371.6KB).

### 결과 동일성 검증
- **노드** `.agent-shots/a5j-place.mjs all`: HEAD 사본(`.agent-shots/a5j0/`)과 현재 src를 비교했다. 같은 입력(워커 build 3×3 roadSegs,충돌체,상가 띠)으로 6개 배치 함수 결과를 직렬화 해시로 대조했다. 서울 **2,624청크 × 6종 전부 동일**(차이 0):
  - 전봇대 128,050
  - 간판 155,840
  - 실외기 1,976,823
  - 옥상 208,786
  - 첨탑/캐노피/게양대 6,842
  - 화분 70,647
- **브라우저** `.agent-shots/a5j-hash.py`: 4지점(0,0, −8250,8750, 1180,−742, −1033,−23)에서 정착 후 6종 배치 해시와 InstancedMesh 지오메트리 해시(position,normal,color,morph)를 봤다. HEAD dist와 **완전 동일**하다.
- civic `a5i-check.mjs`(원래 워커 계측판 대조) 12청크도 그대로 6/6,14/14,6/6이다.

### 남은 점
- 마감 직전에 시작한 단계 하나가 길면 그 프레임이 최대 ~5ms까지 간다. 옥상 `inR` 9칸 조회나 실외기 건물 1동이 그런 예다. 더 줄이려면 단계를 잘게 나눠야 하는데, 해당 모듈의 yield 간격 조정이라 이번에는 하지 않았다.
- 우선순위가 tick 순서라, 커밋 직후에는 뒤쪽 모듈(옥상,첨탑,화분)이 몇 프레임 늦게 채워진다. 측정상 수십 프레임 이내였다.

## A5k civic B11 입간판 병합(공용 스케줄러,보조에 맞춤)

- 2026-12-07 | `git merge --no-commit origin/feat/bldg-civic`(b3b6cd66 B11 + 문서 B10,B12) | build 0, audit 0/0, 기준선 exit 0, perf: 1회차 `Avatar geometry leak: 119 -> 120` 실패, 재실행 2회 연속 exit 0(DC 101, zero-hitch 누수 0), 지연 소품 청크 로딩 시점과 아바타 누수 측정 구간이 겹친 시점성 편차로 추정(재현 안 됨, 기록만), totalJS 371.9KB(+0.3), worker 14.9KB | 완료

**충돌 해결:**
- `src/alley-pots.js`: 통합본 판을 유지했다. segD는 공용 `street-props.js`에서 이미 export된다(civic 판의 `export const segD`는 버림).
- `src/main.js`: bundle import 목록을 합쳤다(rooftop,civic,boards 모두).
- `street-props-bundle.js`: 자동 병합, export 둘 다 유지.
- civic의 street-props.js는 병합 범위에 없었다(civic은 B11에서 이 파일을 바꾸지 않음). 통합본 판 그대로다.

**`src/sidewalk-boards.js` 정리:**
- 규칙(해시 30%, 벽 1.1m 앞, 네 모서리,중심 판정, 색)은 그대로다.
- `placeBoardsSteps` 생성기(면 8개마다 yield), 공용 `roadIndex(roads, 5, , 0.3)`, `mergeParts`, 기본 write(yaw+col), `alias: 'boards'`, ctx `H`,`ter`를 쓰도록 바꿨다.
- 재질은 기본 vertexColors Lambert이고, 지오메트리에 흰색 color 속성을 붙여 렌더는 같다. 원래 판은 비색인 변환을 했고 지금은 색인 그대로지만, 삼각형은 같다.
- **검증** `.agent-shots/a5k-place.mjs all`: civic 판 사본(`.agent-shots/a5k0/`)과 비교했다. 서울 2,624청크에서 입간판 **67,222 전부 동일**하고, 기존 6종도 그대로 동일하다.

### 공용부 API 변경점(civic이 통합본 street-props.js를 다시 받을 때, A5j,A5k 누적)
- `createStreetProps`:
  - `material` 생략 = vertexColors Lambert.
  - `write` 생략 시: 항목 `s` → 위치,yaw,크기 compose, `s` 없음 → `makeRotationY(yaw)`+위치. `col` → setColorAt. `morph: '키'` → 그 키가 참이면 morph 0번 = 1(maxCount 행 미리 할당).
  - `alias: '이름'`은 `items` 별칭 getter.
  - `heightAt`을 받으면 compute ctx에 `H`(heightAt)와 `ter(x, z)`(지형 로딩)가 추가된다. 그래서 생성 함수는 `o => createStreetProps({ ...o, name, … })`로 쓰면 된다.
- **공용 프레임 예산:** 모든 모듈 합계가 프레임당 3ms(저사양 2ms)다. 마감이 지나면 분할 단계,전체 재배치를 다음 프레임으로 미루고, 우선순위는 tick 호출 순서다. **compute는 생성기로 yield할 것**, 동기 compute는 한 단계라 끊을 수 없다(재리뷰 nit 2).
- 새 export:
  - `segD`(점-선분 거리)
  - `run(gen)`
  - `isBldg(b)`
  - `ring(P, H?)` → [cx, cz, 면적×2, n, 지반 합, 최저 지반]
  - `edge(P, i, n)` → [xi, zi, dx, dz, L, xj, zj]
  - `roadIndex(roads, maxC, C?, pad?)` → `on(x, z, d, hi, lo, noBridge)`: 생성기, 상자 ±(폭/2+pad)
  - `mergeParts([[geo, rgb, x, y, z]…], fold?)`
  - `gridSteps(items, box, C?)`: 칸 크기 인자
- alley-pots는 segD를 export하지 않는다. `street-props.js`에서 가져올 것.
- 상수 객체(UNIT,PSIGN,POT*POLE,WIRE)는 export를 유지한다. 내부는 지역 const다.
- 간판 항목에 `s: [1, h, 1]`이 추가됐다.

## 재리뷰(bldg-integrate-recheck.md) important 1,4, 이관 코드 수정

- 2026-12-07 | `src/civic-props.js`,`src/rooftop-props.js` | build 0, audit 0/0, 기준선 exit 0, perf exit 0(DC 101, zero-hitch 누수 0, totalJS 371.9KB) | 완료

### important 1 첨탑 충돌체
- 배치 때 워커판(c2a5ce63 `cb(rect4(tx,tz,1.6,1.6,u), tx, tz, 2.3, top+th)`)과 같은 충돌체를 만든다.
  - 형태: pts 회전 사각형 반폭 1.6m, 상자 ±2.3m, top = 탑 꼭대기.
  - 소속 표시 `bx/bz`(교회 x0/z0)와 `spire: 1`을 단다.
- civic compute 끝에서 그 청크의 충돌 목록 배열(`coll.byChunk`,`_byNum`이 공유하는 streamer ChunkCollider 배열)에 넣는다.
  - 지상 목록 `_gNum`은 setChunk 때 bx 제외 복사본이라 그대로다(A5f 규칙 유지).
  - 청크 해제,재빌드로 목록이 바뀌면 함께 사라진다. 새 목록은 서명이 바뀌어 다시 계산,추가된다.
  - 같은 목록을 재계산하면 `spire` 항목을 먼저 지운다. 탑 항목은 항상 배열 끝에 있어서, 다른 모듈의 진행 중 순회 위치를 밀지 않는다.
- 다른 소품 모듈은 bx 항목을 이미 제외한다(blds,isBldg). 옥상 소품은 parts로 묶이지만 교회는 k≠2라 무관하다.
- **재현 c_2_1 (1313.883, 753.450)**, 노드 `.agent-shots/recheck1.mjs`, 실제 ChunkCollider:

  | | `roofAt(…, 200)` | 탑 중간 높이(62.65m) `push` | 지상 `push`(y 생략) |
  |---|---|---|---|
  | 전 | 58.944 | 충돌 없음 |, |
  | 후 | **66.364** | **충돌(hit.b.top 66.364 = 탑)** | 탑 무시(bx 제외) |

- **브라우저** `.agent-shots/recheck1-browser.py`:
  - 게임에서 `roofAt` 66.364, 2,1 청크 목록에 탑 1개.
  - ±200m 왕복 재배치 6회 뒤에도 1개(중복 없음), 목록 길이 465 그대로.
  - 탑 위 80m에서 떨어뜨리면 **66.364m에 착지**.
- 배치 결과는 그대로다(a5i-check 12청크 6/6,14/14,6/6).

### important 4 옥상 화분 용도
- 런타임 경로에서 충돌체 `b.k === 2`(다세대)만 대상으로 한다. 이전의 용도 추론 폴백(옥상 부속 유무,워커 물탱크 시도 실패 추정)은 삭제했다.
- 남은 근사는 채움 플래그 1개뿐이다(충돌체에 없음).
- **측정** `.agent-shots/a5h-check.mjs all`(실제 k*h,채움,기와 조건과 비교), 서울 2,624청크:

  | | 근사 배치 | 원래 규칙 배치 | 일치 | 정밀도(근사 중 일치) | 재현율(원래 중 재현) |
  |---|---|---|---|---|---|
  | 전(폴백) | 227,259 | 190,611 | 190,545 | 83.8% | 100.0% |
  | **후(k=2)** | **199,723** | 190,611 | 190,545 | **95.4%** | 100.0%(99.97%) |

- c_0_0 (465.929, 187.367) k=3 상업 옥상의 화분은 사라졌다(근처 근사 배치 0).
- 남은 4.6% 초과분: 채움(fill) 건물, 그리고 h 복원값이 경계(6,20m)에서 실제 h와 엇갈리는 경우.

### nit 2(기록만)
- 동기 compute 한 번은 중단할 수 없다는 지적은 A5j에서 공용 프레임 예산과 전봇대,간판,입간판 생성기화로 대부분 해소했다.
- 남은 것: 생성기 한 단계(예: 옥상 4동, 실외기 1동)가 마감을 넘기면 그 단계는 끝까지 간다(측정 최대 ~5ms). 실기기 프레임 시간은 측정하지 않았다.

## main 병합 준비 (2차)

기준은 통합본 **38dc6df7**(A12 ff2e847f + civic B13/B15 병합)이고, main 비교 대상은 e71a51d7(병합 기준점)과 최신 origin/main **46074442**(M5C)다. 이 보고서 작업 중에는 코드를 바꾸지 않았다.

### diff 요약 (origin/main...HEAD, 23+α파일)

| 파일 | 기능 | 출처(태그) |
|---|---|---|
| `src/chunk-worker.js` | 상가 1층 차양,옥상 간판 틀, 공장 화물 셔터, 다세대 옥상 난간(파라펫),윗면,변 생략, 물탱크,옥탑방, 발코니 띠(침범,경사지,오목 모서리 검사), 창 차양 제거, 충돌체 용도 k, 파라펫 띠 충돌체. 바이트 정리(출력 동일): A5,A5b,A9,A5g | bldg-commercial(A,A3,A4,A6~A8), bldg-civic(B,B3,B5,B10,B14), bldg-house(C,C3,C5,C7,C10), 통합(A5*,A10,A12) |
| `src/streamer.js` | ChunkCollider: 지상 판정 목록 `_gNum`(bx 제외, A5f), 파라펫 띠 안쪽 밀기(A10), 띠는 보행 차단 전용(A12). 충돌 코드만, 재질,셰이더 무변경 | 통합 A5f,A10,A12 |
| `src/street-props.js`,`street-props-bundle.js` | 메인 스레드 거리 소품 공용부: 청크 캐시,서명 무효화, 생성기 시간 분할, **공용 프레임 예산 3ms**, 보조(segD,roadIndex,ring,edge,mergeParts…), 지연 청크 1개 | bldg-civic B7, 통합 A5j,A5k |
| `src/street-poles.js` | 골목 전봇대,변압기,전선 2가닥 | T59,T59b(commercial) |
| `src/projecting-signs.js` | 상가 돌출 세로 간판(문자,상호 없음) | T63 |
| `src/wall-units.js` | 다세대 외벽 실외기(워커 T64 → 메인 스레드) | B8 |
| `src/rooftop-props.js` | 옥상 화분,고무 대야,평상(워커 T61 → 메인, k=2) | A5h,재리뷰 4 |
| `src/civic-props.js` | 교회 첨탑(+탑 충돌체),학교/공공 캐노피,국기 게양대(워커 → 메인) | A5i,재리뷰 1 |
| `src/alley-pots.js`,`sidewalk-boards.js`,`apt-numbers.js` | 골목 화분,대야, 상가 앞 A형 입간판, 판상형 아파트 'NNN동'(실제 동 번호 아님) | B9,B11,B13/B15 |
| `src/main.js` | 소품 지연 로딩,update,`__game` getter | 각 소품 |
| `src/chunk-format.js`,`earcut.js`,`han-geo.js` | 해시 가속 경로 제거(바이트 상쇄),미사용 정리 | T60,A5 |
| `scripts/vite-glsl-trim.mjs`,`vite.config.js` | 빌드 전용 GLSL 공백,주석 제거(−2.3KB) | A2 |
| `tests/worker-geometry-check.mjs`,`-baseline.json` | 워커 지오메트리 자동 검사,기준선 | C2,C4 |
| `docs/ralph/agents/*` | 각 브랜치 기록 |, |

### 수치 (통합본 38dc6df7, 리드 기준 수치와 일치 확인)
- **worker** 15,299B (가드 15,360, 여유 61B)
- **totalJS** 372.8KB (가드 375KB, 여유 2.2KB)
- **DC** 101 (목표 ≤120)
- **삼각형** 1,198,543 (perf 첫 장면; main e71a51d7 C12 측정 1.30M 장면과 측정 위치 다름)
- flight500 overBudget 0, zero-hitch 누수 0
- **GPU 실측** (bldg-c C12, RTX 5090 헤드리스, 64fff5a8, 제한 해제 + GPU 동기, 번갈아 3회):

  | | 삼각형 | DC | rAF p99 |
  |---|---|---|---|
  | main | 1.30M | 109~110 | 4.0 / 7.0 / 5.3ms |
  | 통합 | 1.40~1.45M | 112~123 | **8.5** / 4.6 / 6.6ms (≤ 8.5ms) |

  - vsync 60Hz에서는 두 빌드 모두 p99 16.8ms, 프레임 누락 없음.
  - 통합본이 프레임당 대략 +0.5ms(p50), +1ms(p99) 더 든다.
  - 측정 중 부하 평균이 7~18이라 회차 편차가 컸다. swiftshader perf의 p99=1000ms는 frameDt 1초 포화 때문이라 판정에 쓰지 않는다.
- **충돌체**(현재 워커, 서울 2,624청크, `.agent-shots/a5m-coll.mjs`):
  - 전체 1,658,633(청크당 632.1, 최대 4,367)
  - 지상 658,142(청크당 250.8)
  - 옥상 부속 bx 1,000,491(파라펫 띠 783,210, 물탱크 191,957, 옥탑방 25,324)
  - 첨탑 탑 충돌체는 런타임에 civic-props가 추가한다(서울 전체 첨탑 920개 수준).
- **push/roofAt 비용**(`a5f-bench.mjs`, 12청크 3×3 무작위 4만 점):

  | | 지상 push(y 생략) | 보행 push(y=40) | roofAt | street-poles 3×3 색인 |
  |---|---|---|---|---|
  | A5f 전 | 61.9µs | ≈62µs | 37.2µs |, |
  | A5f 직후 | 22.9µs | 47.5µs | 35.3µs |, |
  | **현재** | **23.6µs** | **45.9µs** | **34.0µs** | 전체 0.88ms / bx 제외 0.48ms |
  | main | 17.1µs | 16.2µs | 13.3µs |, |

  - 보행 push,roofAt은 프레임당 1~3회라 0.15ms 안팎이다.

### origin/main 변경 (e71a51d7 → 46074442, M5C)
- 바뀐 파일: 가로수(느티,은행,소나무) GLB,서울 신호등 갠트리 GLB, `src/glb-lite.js` 신규, `src/traffic/index.js`, `src/streamer.js`(+109, 자동 병합됨), `src/chunk-worker.js`(수목: 줄기 행렬 제거, 정점당 6값 → 5값).
- **충돌:** `src/chunk-worker.js` 수목 2곳. 통합본 A5 축약(출력 동일)과 main 수목 재작성이 같은 줄이다. 통합본 쪽 수목에는 기능 변경이 없어서, main 판 위에 A5식 축약만 다시 얹으면 된다.
- **워커 크기**(병합은 안 하고, 병합 트리를 scratch에서 빌드):

  | | worker | 가드 15,360 대비 |
  |---|---|---|
  | main 판 그대로 | 15,234B | 여유 126 |
  | main 판 + A5 축약 | **15,219B** | **여유 141** |
  | 현재 통합본 | 15,299B | 여유 61 |

  병합하면 줄기 코드가 빠져 −80B다.
- **병합 시험 트리 perf** exit 0:
  - DC 104(+3)
  - 삼각형 1,503,775(+0.3M, 가로수 GLB)
  - worker 14.9KB
  - **totalJS 374.4KB(+1.6KB, 가드 375까지 0.6KB)**
  - flight500,zero-hitch 통과

### 남은 위험,잔여
1. **totalJS 여유 0.6KB(main 병합 후).** M5C의 glb-lite,traffic 증가분 때문이다. 다음 소품을 추가할 여유가 사실상 없다. 후보:
   - 거리 소품 지연 청크를 더 공용화한다.
   - 상수,래퍼를 정리한다(A5j 방식).
   - 리드 판단으로 저가치 소품을 끈다(B12 끌 우선순위 표).
2. **워커 여유 141B(병합 후).** 워커에 기능을 추가하면 메인 스레드 이관이 기본이다.
3. **예각 오목 모서리 발코니 띠:** B14가 면 끝을 0.1m 줄였다. 예각일 때 띠가 자기 날개 속으로 들어가는 경우는 생략으로 처리했다(B10,civic 기록 483~488행). 기준선 수치에 잔여가 있다.
4. **파라펫:**
   - 예각 모서리와 맞벽 이웃 벽 속 바깥면 5cm(C11 기록).
   - 원거리 점선은 swiftshader 전용이다. GPU 실측(C12)에서는 없다.
   - 파라펫이 생략된 변은 지붕 cap이 이미 줄어 건물 속이 보일 수 있다(C11 299행, 미해결).
5. **노치 3건:** 리드가 말한 '노치 3건'은 이 트리의 기록에서 원문을 찾지 못했다(grep 없음). 리드 쪽 출처로 확인이 필요하다.
6. **전봇대 교차로 잔여** 6건(0.005%, 얕은 Y자 분기, civic 258행).
7. **소품 시간 분할(재리뷰 nit 2):** 생성기 한 단계가 마감을 넘기면 끝까지 간다(최대 ~5ms). 실기기에서는 측정하지 않았다.
8. **충돌 비용:** 보행 push,roofAt이 main의 약 2.6~2.8배(46 대 16µs)다. 프레임당 1~3회라 실영향은 0.15ms 안팎이다. 격자 색인은 보류.
9. **perf 1회성 실패:** A5k 때 `Avatar geometry leak 119 -> 120` 1회, 재실행에서는 재현되지 않았다.

## A5n origin/main(46074442, M5C 가로수,신호등 갠트리) 병합, 3차 재리뷰 important 1

- 2026-12-07 | 38dc6df7에서 `git merge --no-commit origin/main` | build 0, audit 0/0, 기준선 exit 0(늘어난 유형 없음), perf exit 0: DC 104 / 삼각형 1,503,775 / worker 14.9KB / **totalJS 374.4KB** / flight500 overBudget 0 / zero-hitch 누수 0 | 완료(커밋은 리드)

**충돌:**
- `src/chunk-worker.js` 수목 2곳만 충돌했다. streamer.js,traffic,glb-lite,GLB*docs는 자동 병합됐다.
- 해결 기준은 main M5C 판이다: 정점당 5값(x, y, z, h, rot), 줄기 행렬 없음, 수관 행렬 스케일 h, 경계 구 pad 0.65h+2,y−0.15h~y+h+2.
- 그 위에 통합본 A5 축약(출력 동일)을 다시 얹었다: `kind` 불리언 + push 한 줄, `Math.min/max` 경계.
- 통합본 쪽 수목에는 기능 변경이 없었으므로(A5는 출력 동일 리팩터), '수관,줄기 변경'은 이 축약뿐이다. 줄기는 main이 GLB로 옮기며 없앴다.
- stride는 `/ 5`,`k * 5`로 main과 일치한다.

**워커:** 15,299 → **15,219B**(−80B, 가드 15,360 여유 141B). 메인 스레드 이관 후보는 필요 없다.

**main과 출력 비교** `.agent-shots/road-hash.mjs .agent-shots/main-46074442/chunk-worker.js src/chunk-worker.js all`: 건물 버퍼를 뺀 출력이 2,624청크 × near/mid **전부 동일**하다.
- 비교 키: road,water,line,roadSegs,trees0Mats,trees1Mats,treeBs
- 지형 720타일도 동일하다.

**perf 변화**(병합 전 38dc6df7 대비):
- DC 101 → 104(+3, 가로수,신호등 GLB)
- 삼각형 1.20M → 1.50M
- totalJS 372.8 → **374.4KB(가드 375까지 0.6KB)**. glb-lite,traffic 증가분이다. 병합 준비 2차 '남은 위험 1' 참고.

**컷:** `.agent-shots/a5n-05-shop-eye.png`(05 눈높이), 소품 정상, DC 메시 토글 104/103.

## A5o totalJS 여유 확보(출력 동일 리팩터) + perf 'Avatar geometry leak +1' 간헐 실패 원인,수정
기준: 28065b4c(C14 포함). gzip 합(perf와 같은 방식) HEAD 383,534B(374.5KB) → **383,213B(374.2KB), −321B**. **목표 2KB에는 못 미침**(아래 "남은 차이").

### 절감 내역(모두 소품 쪽, 배치,화면 출력 동일)
| 변경 | 파일 | gzip |
|---|---|---:|
| main.js 소품 8종 배선(let 8,생성 8줄,update 8줄×2,getter 7개) → `streetProps` 배열 1개 + 번들의 `createAllStreetProps(o, __game)` 하나(생성 순서 = update 순서 = 공용 프레임 예산 우선순위, 이전과 같음). `__game.<이름>` 속성은 번들이 붙임(streetPoles,projSigns,wallUnits,rooftopProps,civicProps,alleyPots,boards,aptNumbers, aptNumbers는 이번에 새로 노출) | main.js, street-props-bundle.js | index −235 |
| 배치 함수 인자 이름을 공용 compute ctx 이름(coll,blds,H*ter,shop)으로 바꿈 → `compute: placeXSteps`(래퍼 화살표 6개 제거). signs,boards는 `faces = facesFromShop(shop)` 기본값으로 처리 | alley-pots, sidewalk-boards, projecting-signs, rooftop-props, wall-units, apt-numbers, civic-props | |
| 전봇대 도로 격자를 직접 만들던 코드 → 공용 `gridSteps`(같은 20m 칸,같은 ±폭/2 상자,같은 등록 순서, 칸 조회는 `at(gi*CELL, gj*CELL)`) | street-poles | |
| 전선 완목 끝 좌표 계산 3번 반복 → `arm(P, e)` | street-poles | |
| 쓰이지 않던 반경 필터(cx*cz,R=∞) 제거 | street-poles | |
| 첨탑의 충돌 목록 기록(`sl`)을 compute 래퍼에서 placeCivicSteps 안으로 | civic-props | |
| (참고) 아래 warm 수정 +약 70B 포함 | | 번들 −87 |

증명: `.agent-shots/a5o-place.mjs all`(a5k-place에서 파생, 옛 판 = `.agent-shots/a5o0/`의 HEAD 사본, 새 판은 ctx 이름 인자. 8종 모두, 첨탑 충돌체 sc의 pts,상자,top*rt,bx*bz 포함) → 2,624청크 **차이 0**
(poles 128,050, signs 155,840, wall 1,976,823, roof 182,714, civic 6,842, boards 67,222, apt 56,340, pots 70,647).

### 남은 차이, 2KB에 못 미친 이유와 후보(리드 판단)
- 번들(10.4KB gzip)에 남은 것은 거의 모두 모듈별 배치 로직이라, 중복을 없애도 줄어드는 양이 적음(gzip이 이미 반복을 압축함). 남은 작은 후보: stats 제거(약 50B, 하지만 .agent-shots 측정 도구 6개가 씀), rooftop `info` 검증 분기 제거(약 60B, a5h-check가 씀). 둘 다 이번엔 하지 않음.
- 측정만 하고 적용하지 않은 것: vite codeSplitting 그룹으로 소품 번들을 traffic 청크에 합치기 → 합계 −3.1KB이지만 공유 청크(districts,han-geo,models,zero-hitch,BufferGeometryUtils)까지 traffic으로 끌려 들어가 부트/지연 로딩이 바뀜 → **부적합**. traffic과 vite 설정은 소관 밖.
- main.js의 `loop()`와 `tick()`이 같은 갱신 순서를 두 번 씀(소품 외 모듈 다수). 하나로 합치면 줄어들지만, 두 경로가 완전히 같지는 않고(hanRiver,univOnline,HUD) 다른 루프 줄이라 손대지 않음.

### perf 'Avatar geometry leak +1' 간헐 실패, 원인과 수정
- 계측: `.agent-shots/perf-a5o.mjs`(perf-budget 사본, 가드는 그대로. memAvatar1/2 시점의 renderer.info.memory.geometries,보이는 지오메트리 목록,소품별 mesh.count/jobs 출력). 수정 전 3회: geometries 124/124, 122/122, 122/122. 그중 2번째 회차에서 **apt-numbers가 측정 두 시점 사이에 처음 보임(count 0 → 4, jobs 1 → 2)**.
- 원인: 소품은 시간 분할 배치라 첫 인스턴스가 생기는 프레임이 실행마다 다름. 비어 있는 동안은 `visible=false`라 지오메트리(와 apt 아틀라스,morph 텍스처)가 GPU에 안 올라가고, **처음 보이는 프레임에 renderer.info.memory.geometries가 +1**. 그 프레임이 아바타 측정 구간(tick 4 두 번) 안에 걸리면 'leak +1'(실제 누수 아님). 가설로 든 "지연 번들 로딩 시점"은 직접 원인이 아님: 번들은 훨씬 먼저 생성되고, 문제는 첫 배치 완료 시점.
- 수정(소품 쪽만): 공용 `warm(o)`(street-props.js). 생성 직후 첫 렌더 1회는 비어 있어도 컬링 없이 렌더 목록에 넣어 지오메트리,텍스처를 올리고(three: 인스턴스 0이면 `renderInstances`가 그리기 전에 반환 → **드로콜 0**), onBeforeRender에서 컬링을 복구. 첫 렌더 전엔 보임 갱신이 숨기지 않게 `count > 0 || !frustumCulled`. 전봇대 전선 LineSegments에도 같은 처리.
- 확인: 수정 뒤 계측 2회 모두 memAvatar1 geometries **131**(=122 + 소품 8 + 전선 1, 측정 전에 이미 올라가 있음), 131→131. perf 본 테스트 2회 PASS(zero-hitch geometries 163,0 leaks, T21 0 GPU leaks, DC 104 그대로).

### 게이트(28065b4c + 이 작업)
build OK, audit buildingOverlap 0 / buildingOnRoadNonBridge 0, worker-geometry 기준선 "늘어난 유형,서명 없음", perf 2회 PASS: worker 14.9KB, **totalJS 374.2KB**, DC 104, 삼각형 1,503,775.
도구: `.agent-shots/a5o-place.mjs`, `.agent-shots/a5o0/`(HEAD 사본), `.agent-shots/perf-a5o.mjs`.

## A5p 소품 번들 모듈별 남은 바이트 + 공통 패턴 흡수 시험(미적용, 표만)
기준 92c4880c. 실제 빌드: totalJS 383,236B(374.3KB), 소품 지연 청크 `street-props-bundle-*.js` gzip **10,355B**(이 청크 전체가 totalJS 가드에 포함됨, 지연 로딩이어도 같음).
측정 도구 `.agent-shots/a5p-size.mjs`(rolldown+minify, three,districts,BufferGeometryUtils 외부. 번들 근사 10,341B로 vite와 14B 차이).
- 단독 = 그 모듈만 번들(street-props,rooftop-props,projecting-signs 외부), 번들 기여 = 전체 번들 − 그 모듈을 뺀 번들

| 모듈 | 단독 min | 단독 gz | 번들 기여 min | 번들 기여 gz |
|---|---:|---:|---:|---:|
| street-poles(전선 포함) | 4,680 | 2,518 | 4,344 | **1,786** |
| civic-props | 2,373 | 1,410 | 2,108 | 941 |
| apt-numbers | 2,034 | 1,207 | 1,794 | 743 |
| rooftop-props | 2,754 | 1,591 | 1,680 | 736 |
| wall-units | 2,302 | 1,369 | 1,879 | 698 |
| alley-pots | 1,936 | 1,175 | 1,595 | 626 |
| projecting-signs | 2,013 | 1,176 | 1,470 | 527 |
| sidewalk-boards | 1,065 | 679 | 791 | 253 |
| street-props(공용부) | 6,685 | 3,275 |, |, |
| 합(번들) | 23,199 | 10,341 | | 기여 합 6,310 |

### 공통 패턴 흡수 시험 → −33B(목표 −0.8KB 미달, 되돌림)
createStreetProps 옵션으로 흡수: `tint`(instanceColor 미리 할당, signs,boards), `shade`(receiveShadow, wall-units), `onDispose`(poles 전선,apt 텍스처,civic 탑 충돌체 해제 래퍼 3곳). 번들 10,341 → 10,308B(**−33B**). 기준 미달이라 코드는 원래대로 되돌림(작업 트리 변경 없음).
이유: InstancedMesh 생성,기본 write(색,morph,scale),dispose,보임 갱신은 A5j~A5o에서 이미 공용부로 흡수되어, 모듈에 남은 공통 패턴은 한 줄짜리 3~4종뿐. 남은 바이트는 모듈별 배치 규칙(번들 기여의 대부분)과 지오메트리 빌더라 출력 동일 범위에선 더 줄일 곳이 거의 없음.

### 리드 판단 후보(적용 안 함)
- 소품 지연 청크(10.1KB)는 landmark heroes처럼 지연 로딩이지만 totalJS 375KB 합계 가드에 그대로 들어감. 별도 지연 예산으로 분리하는 것은 가드 정의 변경이라 리드/테스트 소관.
- (A5o 기록) 소품 번들을 traffic 청크와 합치는 vite 그룹 −3.1KB는 공유 청크가 함께 끌려 들어가 부적합.

## A5q 통합본 → main 병합 최종 준비(origin/main e3beb953 병합 시험)
- `git pull --ff-only`(dd66b2a8, 이미 최신) → `git merge --no-commit --no-ff origin/main`(e3beb953): **자동 병합, 충돌 0**.
- main은 46074442 이후 src,public,tests,scripts 변경이 없음(2fb80d41은 내용 변화 없는 병합, fa365987,e3beb953은 문서,audit). 병합으로 들어오는 것: `audit/conflicts.json`(생성 시각만), `docs/ralph/REALISM-QUEUE.md`(R10 `[~]`). → 통합본 src는 병합 전과 같음.
- 크기(병합 트리): 워커 15,251B(가드 15,360 아래, perf 표시 14.9KB), totalJS 383,247B(374.3KB, 가드 375 아래).
- 해시: `.agent-shots/road-hash.mjs`로 main(e3beb953) 워커와 비교, 2,624청크 건물 외 출력(도로,노면,물,선,도로 세그먼트,나무,지형 720타일) **IDENTICAL**.
- 게이트: build OK, audit buildingOverlap 0 / buildingOnRoadNonBridge 0(재생성 결과는 main판과 생성 시각만 다름 → main판 유지), worker-geometry 기준선 "늘어난 유형,서명 없음", perf PASS(worker 14.9KB, totalJS 374.3KB, DC 104, 삼각형 1,503,775, zero-hitch 0 leaks).
- 병합 상태는 커밋하지 않고 git add까지(MERGE_HEAD 유지). 남은 사항: totalJS 여유 0.7KB, 가드 정의 변경은 BLOCKED(사용자 판단).

## A5r BLOCKED 판단 자료, totalJS 가드 선택지 ②(소품 지연 청크 별도 예산) 사실 정리(측정,문서만, 테스트 수정 없음)
기준 c7aaa147. 빌드 gzip: totalJS **383,731B(374.7KB)**, 소품 지연 청크 `street-props-bundle-*.js` **10,840B(10.6KB)**(B17r 포함), traffic 14,667B, bootJS 213,642B(208.6KB), totalJS − 소품 청크 = 372,891B(364.2KB).

### 1. 소품 번들이 부트 경로 밖인가, **예(부트 JS 아님), 다만 시작 직후 무조건 받음**
- 정적 import 없음. `index.html`의 modulepreload는 vendor-three,zero-hitch,districts,han-geo,BufferGeometryUtils,preload-helper뿐이고 소품 청크는 없음.
- 받는 시점: `src/main.js:353` `import('./street-props-bundle.js')`는 `ensureTraffic()`(main.js:341) 안, **traffic 청크 import가 끝난 뒤(.then)** 순차로 실행됨.
- 부르는 곳(조건):
  - **시작 버튼 클릭**(`main.js:1115` onclick → `:1123 void ensureTraffic()`), 사용자가 시작하면 항상 받음
  - `ensureAll()`(:465, 테스트,도구용)
  - 버스 탑승 `toggleBusRide`,`ensureReady`(:262,:265)
- 로딩 화면(시작 버튼 전)과 첫 프레임 렌더에는 필요 없음. 소품은 생성 후 시간 분할 배치로 몇 프레임에 걸쳐 나타남.
- perf의 bootJS 정의(`tests/perf-budget.mjs:206-208`: index,vendor-three,zero-hitch,districts,BufferGeometryUtils,chunk-worker)에도 들어가지 않음. 현재 lazy 165.6KB에 포함됨.

### 2. 첫 화면 전송량(CLAUDE.md '초기 코어 + 첫 3×3 < 8MB')에 포함되는가, **현재 가드 계산엔 미포함**
- perf 가드 `tests/perf-budget.mjs:165-167`은 `manifest.stats.initialBootBytes`만 봄. 이 값은 `scripts/build-chunks.mjs:360-375`에서 **첫 3×3 청크 + 초기 지형 타일 + HLOD 바이트**로 계산되며 JS는 하나도 들어가지 않음(현재 1,068,915B = 1.07MB).
- 실제 첫 플레이 전송으로 보면 소품 청크(10.6KB)는 시작 클릭 직후 traffic(14.3KB) 다음에 받으므로 '첫 화면 직후' 전송에 들어감. JS를 다 더해도 8MB 대비 무시할 크기(boot 208.6KB + traffic,소품 약 25KB)라 ②를 택해도 이 가드엔 영향 없음.

### 3. landmark heroes 별도 예산 정의(`tests/perf-budget.mjs`)
- `:221-227`: totalJS 가드 `TOTAL_JS_GUARD_KB = 375`(`:223`)
  - 주석 `:221-222`: "부팅 경로는 bootJS,entry 가드가 지키므로 totalJS는 트리셰이킹 회귀만 잡는 여유 가드… 2026-12-07 M5B-1 오케스트레이터 통합 승인, 개별 브랜치에서 낮추지 말 것"
- `:228-246`([SENTINEL-08]):
  - `HERO_CHUNK_RE`(:231): `src/landmarks/heroes/*.js` 파일명으로 청크 식별
  - `MAX_HERO_CHUNK_KB = 6`(:232, 청크당)
  - `MAX_HERO_LAZY_TOTAL_KB = 40`(:233, 합계)
  - `MAX_LANDMARK_CORE_KB = 20`(:234, landmarks-* 공용 청크)
  - assert :238-240,:245-246
- **중요: heroes는 totalJS에서 빠지지 않음.** totalJsGzip(:196-202)은 모든 .js를 더하고, heroes,landmark core는 그 위에 **추가 하위 가드**를 둔 것. 그래서 ②를 'heroes와 같은 방식'으로만 하면(하위 가드 추가) totalJS 여유는 늘지 않음. 여유를 만들려면 **소품 청크를 totalJS 합에서 빼고 별도 상한을 두는 정의 변경**이 필요함.

### 4. ②를 택할 때의 가드 정의 초안(diff 텍스트만, 적용 안 함)
```diff
--- a/tests/perf-budget.mjs
+++ b/tests/perf-budget.mjs
@@ (:196 근처)
 const gzipMap = {};
 let totalJsGzip = 0;
+// [②안] 거리 소품 지연 청크(시작 클릭 후 traffic 다음에 받음, 부트 경로 밖)는 totalJS 합에서 빼고 별도 상한으로 감시
+const PROPS_CHUNK_RE = /^street-props-bundle-[\w-]{8}\.js$/;
+const MAX_PROPS_LAZY_KB = 14; // 현재 10.6KB + 대기 수요 여유(값은 사용자 결정)
+let propsLazyGzip = 0;
 const vendorJs = [];
 for (const f of jsFiles) {
   const gz = zlib.gzipSync(fs.readFileSync(path.join(assetsDir, f))).length;
   gzipMap[f] = gz;
-  totalJsGzip += gz;
+  if (PROPS_CHUNK_RE.test(f)) propsLazyGzip += gz; else totalJsGzip += gz;
   if (f !== entryJs) vendorJs.push(`${f}=${(gz / 1024).toFixed(1)}KB`);
 }
@@ (:224 근처)
 assert.ok(
   totalJsGzip < TOTAL_JS_GUARD_KB * 1024,
   `Total JS gzip ${(totalJsGzip / 1024).toFixed(1)} KB exceeded ${TOTAL_JS_GUARD_KB} KB tree-shake guard`
 );
+assert.ok(propsLazyGzip > 0, 'Missing street-props-bundle lazy chunk (props merged into boot path?)');
+assert.ok(propsLazyGzip < MAX_PROPS_LAZY_KB * 1024, `Street-props lazy chunk ${(propsLazyGzip / 1024).toFixed(1)} KB exceeded ${MAX_PROPS_LAZY_KB} KB`);
@@ (:247 근처, lazy 집계,출력)
-const lazyJsGzip = totalJsGzip - bootCoreGzip;
+const lazyJsGzip = totalJsGzip + propsLazyGzip - bootCoreGzip;
 ...
-  `..., total=${(totalJsGzip / 1024).toFixed(1)} KB (< ${TOTAL_JS_GUARD_KB} KB)`
+  `..., props=${(propsLazyGzip / 1024).toFixed(1)} KB (< ${MAX_PROPS_LAZY_KB} KB)], total(소품 제외)=${(totalJsGzip / 1024).toFixed(1)} KB (< ${TOTAL_JS_GUARD_KB} KB)`
```
- 효과(현재 값): totalJS 374.7 → **364.2KB**(여유 0.3 → 10.8KB). 소품 청크는 10.6KB / 상한 14KB(가정치).
- 주의:
  - (a) `:222` 주석의 "오케스트레이터 승인 가드" 정의 자체를 바꾸는 것이라 사용자 승인이 필요함.
  - (b) 소품 청크가 실수로 부트 경로로 합쳐지면 이름이 바뀌어 `propsLazyGzip > 0` 단언이 잡음(bootJS 300KB 가드도 함께 막음).
  - (c) 다른 선택지와 비교: ① 375KB 상향, ③ 대기 패치 축소,보류. ②는 "트리셰이킹 회귀 감시"라는 totalJS 본래 목적은 유지하면서, 성장하는 소품만 따로 상한을 둠.

## A5s 워커 여유 확보(건물 블록만, 출력 동일)
기준 dcbe1a49(C19 포함, 워커 15,263B) → **15,126B(−137B, 가드 15,360 대비 여유 109 → 234B)**. 목표 −150B에는 13B 모자람(아래 "측정 방식"). C21(bc10bc9d, hlod.bin,recolor 스크립트) 이후 rebase 했고 워커는 변화 없음. recolor-hlod.mjs가 소스에서 읽는 GLASS,WALL,rnd는 건드리지 않음.

### 변경(모두 `src/chunk-worker.js` 건물 블록과 건물 전용 보조, 도로,수목,교량,도봉산 승강장(T20) 코드는 그대로)
| 변경 | 근거(같은 값) | gzip(개별 측정) |
|---|---|---:|
| 파라펫 윗면 정점 4개+삼각형 2개 → `quad(detB, …, 0,1,0, ...cc.map(v=>v*q))` | quad = 같은 정점 순서,uv .06,d 생략, 삼각형 (0,1,2)(0,2,3) | −27 |
| 상가 차양 `awning()`(호출 1곳) 인라인 | 같은 식,같은 quad 두 번 | −22 |
| 필로티 기둥 띠 좌표 `xi+dx*t` → `ep(t, 0)` | `+nx*0`은 같은 값(-0 차이 없음, 해시로 확인) | −11 |
| 모임지붕 네 모서리 검사 for+ok 플래그 → `[0,1,2,3].every` (C19 조건 줄은 C19 판 그대로) | 첫 실패에서 멈춤, 같은 판정 | −11 |
| 물탱크 충돌 4점 리터럴 → `rect4(px,pz,hs,hs,-1,0)` | 같은 모서리 순서,같은 덧셈 순서 | −10 |
| 물탱크 네 모서리 여유 검사 → `rect4(…,1,0).every(…)`, `hs` 공용 | sz/2 = sz,0.5 정확히 같음 | −9, −5 |
| 지붕색 if/else → 삼항 하나 | 해시 hr(7,7)은 순수 함수 | −9 |
| `cop`,`copTone` 1회 사용 변수 인라인 |, | −6 |
| 외벽색 `r0,g0,b0` → `wc.map(v=>v*shade*sw)` 구조 분해, `oc` map, `gi,gj` 구조 분해, `facadeTop` 건물당 1번, rect4 화살표, `{h,k,pts:P}=b` | 같은 곱셈 순서 | 각 −3~−5 |
| (측정만, 미적용: gzip이 늘거나 0) 반올림 해시 `rr`, bbox 면적,짧은 변 변수, 첫 두 변 길이 E0/E1, 조건 변수 d2,lowRes, T2 삼각형 쌍, 모임지붕 꼭짓점 배열, slab Math.min(...), includes, `!!` 제거, cb 인라인 | 이미 반복 문자열이라 gzip이 압축 → 공용화가 이득 없거나 손해 | +9~0 |

측정 방식: `.agent-shots/a5s-wsize.mjs`(rolldown+minify, vite 워커 빌드와 ±3B), `.agent-shots/a5s-try.py`(후보를 하나씩 적용해 gzip 차이). 중복 제거보다 "고유 코드를 기존 헬퍼(quad,rect4,ep,every) 호출로 바꾸기,1회 호출 함수 인라인"이 효과가 있었음. 남은 건물 블록은 대부분 고유 규칙이라 출력 동일 범위에선 추가 절감 여지가 작음.

### 증명
- `.agent-shots/a5s-hash.mjs`(worker-hash.mjs 파생, `all` = 전 청크): 2,624청크 × near,mid + 지형 타일 + 오류 경로 5,970줄 **완전 동일**(dcbe1a49 판 TOTAL 2f8da0a3 = 새 판 2f8da0a3. C19 이전 c7aaa147 기준으로도 5131cab0 동일).
- `.agent-shots/road-hash.mjs`(건물 외 출력) IDENTICAL.
- 게이트: build OK, audit buildingOverlap 0 / buildingOnRoadNonBridge 0, worker-geometry 기준선 "늘어난 유형,서명 없음", perf PASS(worker 14.8KB, totalJS 374.6KB, DC 104, 삼각형 1,503,775, zero-hitch 0 leaks).

## A5t main 병합 리허설
- origin/main e3beb953 그대로(A5q 이후 변화 없음) → `main..be2bb03e`는 **fast-forward 가능**(77커밋, 병합 커밋,충돌 해결 불필요). A5q 병합 시험,A5s 전 청크 해시 결과가 그대로 유효.
- 수치(be2bb03e, B20 포함): 워커 15,126B(<15,360), totalJS 374.6KB(<375), DC 104, 삼각형 1,503,775.
- main 문서 초안: `.agent-shots/main-merge-notes.md`(TASKS 완료 목록,출처 커밋, PROGRESS 한 줄, LEARNINGS 3줄, 남은 과제). main 파일은 수정하지 않음.
  - ⚠ main TASKS의 T59(옥탑방),T60(전봇대) 번호가 커밋(ab12f613 T59 전봇대, 180c8185 T60 옥탑방)과 반대, 반영 때 정리 필요.

## A5u main(1cc30f61 R07,c3b62f13) 병합 시험 + BLOCKED totalJS 선택지 사실 자료(측정,문서만, 코드,테스트 수정 없음)
기준: 통합본 b6955cbb(C24), origin/main c3b62f13.

### (1) 병합 시험 결과, `git merge --no-commit` 후 `git merge --abort`(트리 원상 복구 확인)
- **충돌 0**(자동 병합: src/streamer.js*src/landmarks/index.js*tree GLB 3개,blender 스크립트,문서).
- 크기:

  | 항목 | 통합본 단독 | 병합본 | 가드 |
  |---|---:|---:|---:|
  | 워커 | 15,144B | 15,144B(main 변경은 워커 무관) | 15,360B |
  | totalJS | 383,657B(374.7KB) | **390,656B(381.5KB)** | 375KB → **6,657B 초과** |
  | 소품 지연 청크 | 10,871B | 10,871B | |
  | bootJS | | 208.5KB | 300KB |

- 증가분 +6,999B는 모두 main R07 쪽: han-geo(streamer 공유 청크) +5,136, landmarks +1,853, 그 밖 ±3.
- 가드 외 항목: perf 사본 `.agent-shots/perf-a5u.mjs`(TOTAL_JS_GUARD만 400으로 바꾼 측정용 사본, tests 원본 무수정) **PASS**:
  - bootMs 3,363ms, DC 104(shot 101,avatar 126,campus 48,lotte 68)
  - 삼각형 1,416,163(R07 수목 변경으로 감소), flight500 maxCommit 0.3ms
  - zero-hitch 0 leaks, T21 아바타 0 GPU leaks
  - landmark core 16.6KB(<20), heroes 24.4KB(<40)
- audit buildingOverlap 0 / buildingOnRoadNonBridge 0, worker-geometry 기준선 "늘어난 유형,서명 없음".

### (2) ③ 기능 삭제의 사실 자료, 소품 모듈별 가치/바이트
번들 기여는 `.agent-shots/a5p-size.mjs`(rolldown 근사, 번들 10,864B ≈ vite 10,871B). 장면당 인스턴스는 `.agent-shots/a5u-count.py`(실브라우저, 설치 반경 안 mesh.count, 고사양 반경).

4지점:
- 시청 (0,0)
- 관악 주택가 (−8250, 8750)
- (1180, −742)
- (−1033, −23)

| 모듈 | 번들 기여 gz | DC | 인스턴스(4지점) | 리뷰 이력 |
|---|---:|---:|---|---|
| 전봇대+전선(T59,T59b) | 1,773 | 2 | 69,73,75,56 (전선 22,5,14,15쌍) | B7 리뷰 수정, 전선 nit 1 |
| 첨탑,캐노피,게양대(A5i) | 939 | 1 | 50,14,46,66 | 재리뷰 important 1(첨탑 충돌), 3차 important 2,3(A14) |
| 동 번호(B13) | 743 | 1 | 0,164,0,56 (글자 수) | C13 결함 → B17r(k=1만) |
| 옥상 화분,평상(T61→A5h) | 739 | 1 | 92,**1,001**,126,153 | 재리뷰 important 4(k=2) |
| 외벽 실외기(T64,B8) | 704 | 1 | 54,**1,094**,596,398 |, |
| 골목 화분,대야(B9) | 659 | 1 | 28,136,67,42 | 3차 important 5,6(B17r), 4차 important 1(B20 보도 높이) |
| 돌출 간판(T63) | 536 | 1 | 41,229,226,109 |, |
| A형 입간판(B11) | 283 | 1 | 34,67,78,51 | B17r(경사 생략), B20 |
| 공용부(street-props.js) | 약 3,750 |, |, | A5j 예산,C14 차례표,A5o warm |

DC는 지점마다 소품 8종 합계 최대 9입니다(perf DC 104에 포함).

**6.5KB(정확히 ≥6,657B)를 빼려면**, 공용부(약 3.7KB)는 소품이 하나라도 남으면 그대로 남습니다. 그래서 모듈 기여 합(8종 6,376B)만으로는 부족합니다.
- **모듈 하나만 남기는 경우**(`.agent-shots/a5u-keep.mjs`, 남긴 번들 gz → 절감 = 10,864 − 남은 크기):

  | 남길 모듈 | 남은 번들 | 절감 | 6,657 충족 |
  |---|---:|---:|---|
  | 동 번호 | 3,630 | 7,234 | ✓ |
  | 돌출 간판 | 3,926 | 6,938 | ✓ |
  | 옥상 화분 | 3,943 | 6,921 | ✓ |
  | 입간판 | 4,004 | 6,860 | ✓ |
  | 외벽 실외기 | 4,162 | 6,702 | ✓(여유 45B) |
  | 첨탑,캐노피 | 4,414 | 6,450 | ✗ |
  | 골목 화분 | 4,573 | 6,291 | ✗ |
  | 전봇대 | 4,887 | 5,977 | ✗ |

- 즉 ③은 **소품 8종 중 7종 이상 삭제**(또는 소품 번들 전체 삭제 −10.9KB)가 필요합니다. 두 종 이상 남기면 6.5KB가 안 됩니다.
  - 7종 삭제 후에도 여유는 최대 0.6KB라 대기 중인 B18r(+0.45),A15(+0.7)는 다시 막힙니다.
- 첨탑 충돌체(A5i,A14)는 civic 소품 삭제와 함께 사라집니다. 옥상 보행 충돌 동작이 바뀝니다.
- 워커 쪽 건물 기능을 지우는 방법도 있습니다(워커 15.1KB도 totalJS에 포함). 기능별 바이트는 B6 표 참조(feat-bldg-civic 보고). 다만 워커 기능은 대부분 0.1~0.5KB 단위라 6.5KB는 다수 기능 삭제가 됩니다.

### (3) ② 소품 청크 분리를 적용했을 때 병합본 수치(A5r 초안 diff 기준)
- totalJS(소품 청크 제외) = 390,656 − 10,871 = **379,785B(370.9KB)** → 375KB 가드 대비 **여유 4,215B(4.1KB)**.
  - B18r(+0.45),A15(+0.7),B16 등 대기분 수용 가능.
- 소품 청크 10,871B(10.6KB) / 초안 상한 14KB(가정치, 사용자 결정).
- 참고: ① 상향은 병합본이 381.5KB라 최소 382KB 이상 필요(대기분까지면 약 384KB).

## A5v 소품 공용부 출력 동일 축약(기준 HEAD ea59be71)
- **결과(vite 실측)**:

  | 항목 | 전 | 후 | 차이 |
  |---|---:|---:|---:|
  | 소품 청크 | 10,871B | 10,596B | **−275B** |
  | totalJS | 383,657B | 383,380B(374.4KB) | **−277B** |

  - 목표 −300B에는 23B 모자람. 가드 375KB까지 여유 620B.
  - 워커 15,144B 그대로.
- **함수별 gzip 기여**(`.agent-shots/a5v-fn.py`: 그 함수 본문을 비운 번들과의 차, 8종 번들 10,864B):

  | 함수 | 기여 |
  |---|---:|
  | update | 1,313 |
  | rebuild | 1,127 |
  | chunkItems | 641 |
  | groundIndex(B20) | 320 |
  | mergeParts | 255 |
  | chunkJob | 174 |
  | roadIndex | 138 |
  | 기본 write | 105 |
  | ring | 103 |
  | gridSteps | 93 |
  | signature | 87 |
  | pip | 84 |
  | meshes(B20c) | 65 |
  | segD | 53 |
  | warm(A5o) | 52 |
  | edge | 41 |

- **누적 코드가 원인인가**: 기능을 통째로 지워 측정만 해 봄(적용 안 함).
  - C14 차례표 −95B, A5o warm −8B, B20c 도로 메시 수집,필터,서명 −71B.
  - 셋 합쳐도 약 0.17KB라 커진 주원인이 아님. 공용부 대부분은 B7 때부터 있던 update,rebuild,chunkItems 골격.
- **적용한 축약**(모두 출력 동일, 후보마다 gzip 재측정 `.agent-shots/a5v-try.py`, 늘어난 후보(gLocals +15, needsUpdate 루프 +6, same 0)는 버림):
  1. 도구 전용 기본값,인자 제거
     - projecting-signs의 `bAt = gridIndex(...)`
     - wall-units의 `near = own`,`roads = []`,`ter = () => true`,`bAt ||= gridSteps`
     - alley-pots의 `ter` 기본값
     - 공용부는 이 값들을 늘 넘김
  2. apt-numbers compute를 생성기로 바꿈(`placeNumbersSteps`, 동기판은 run 래퍼). 공용 chunkJob의 비생성기 분기 제거
  3. 상가 띠 Map(`meshes`)과 B20c 도로 메시 목록을 같은 순회 한 번으로(같은 조건,같은 순서)
  4. groundIndex 삼각형 상자를 한 번 계산해 필터와 격자에 재사용
  5. signature 도로 수: 펼친 배열 길이로
  6. update 차례표 분기 단순화: 주인은 먼저 내려놓고, 못 돌면 다시 잡음
     - F.tok*F.at 전이 동일(아래 모의 시계 프레임 추적 해시로 증명)
  7. rooftop `insideWithMargin`을 공용 `segD`로
  8. 모듈 래퍼를 공용 옵션으로
     - `col`: instanceColor 미리 할당(간판,입간판)
     - `shadow`(실외기 false)
     - `mo`: apt-numbers 11개 morph 텍스처 미리 할당
     - `onDispose`(전선,탑 충돌체)
     - `material.map?.dispose()`(apt 아틀라스)
  9. 죽은 줄: 전선 `visible = false`(곧바로 warm이 true로 덮음). `Color(1,1,1)`→`Color()`
  10. 공용부 기본값 `withShop = false, ground = false` 제거(falsy 판정 동일)
- **증명**:
  - **배치 동일**: `.agent-shots/a5v-place.mjs all`(a5o-place 사본, HEAD 사본 `.agent-shots/a5v0` 대 src, 둘 다 ctx 인자)
    - B20 groundIndex에 이웃 3×3 **워커 실제 노면 삼각형**(rm)을 넣음
    - **2,624청크 × 8모듈 diff 0**(wall 1,976,823,roof 182,714,signs 155,840,poles 128,050,boards 63,905,pots 57,173,apt 52,140,civic 6,842 항목 동일)
  - **스케줄러 동일**: `.agent-shots/a5v-sched.mjs`(c14-sched 사본)
    - 바꾼 점 1: 즉시 모듈 compute를 '바로 끝나는 생성기'로, 실제 8종이 모두 생성기라 공용부가 생성기만 받음
    - 바꾼 점 2: 프레임마다 모듈 count,jobs,가짜 시계 추적 해시를 추가
    - 사본으로 HEAD를 돌린 결과 = 원본 c14-sched로 HEAD를 돌린 결과
    - hll,hhlllll,lhlhl 세 시나리오 모두 HEAD와 A5v의 요약,**추적 해시 일치**(1893625995/1800, 2434693554/4200, 1834714342/3000)
  - **실브라우저**(`.agent-shots/a5u-count.py`, 4지점): HEAD 빌드와 A5v 빌드의 8종 mesh.count,전선 쌍 수 **동일**
- 게이트:
  - build OK
  - audit 겹침 0,도로 위 0
  - worker-geometry 기준선 "늘어난 유형,서명 없음"
  - perf PASS: totalJS 374.4KB, DC 104(shot 101,avatar 125,campus 50,lotte 68), 삼각형 1,508,059, 누수 0

## A5w 상가 건물 2,3층 창 간판(B21 3위), projecting-signs 메시에 병합(DC 0)
기준: 통합본 e299b9da(B23b 포함). 절차적 추정이며 실측 아님. 문자,상호 없음.

- **규칙**(`src/projecting-signs.js` placeSignsSteps, 돌출 간판과 같은 상가 띠 면 `facesFromShop`):
  - **대상 면**: 돌출 간판과 같은 저층(옥상−gc ≤ 25m),자기 건물 면. 면 해시 g<0.5(50%)
  - **크기,색**: 가로 색 시트 폭 min(L−2.4, 2+8g)m, 높이 1+g m. 면 가운데라 모서리 0.9m 돌출 간판 자리를 비킴. 색은 그 면 상가 띠 색
  - **층**: g<0.2면 위층에도 하나 더(층고 간격)
  - **높이**: 밑면 = max(상가 띠 위 st+0.1, 시트 높이 안의 가장 높은 층선 L+0.8)
    - 층선은 실외기(wall-units)와 같은 격자: gc = 메인 스레드 H(꼭짓점 평균), 층고 = (옥상−0.9−gc)/round(÷3.1)
    - 실외기 띠(층선 +0.05~0.65m)와 다음 층선 사이에 들어감
    - 워커 shop gc를 쓰면 DEM 차이로 7%가 실외기와 겹쳐서 메인 스레드 H로 바꿈. 2층 건물은 다음 층선이 옥상 위라 띠 바로 위에 붙임
  - **생략**: 시트 위가 옥상 0.5m 안, 양끝이 자기 건물 앞이 아니거나 더 높은 이웃 안
- **메시**: 기존 돌출 간판 InstancedMesh에 인스턴스만 추가(**DC 0**, maxCount 1200→3000)
  - 같은 판 지오메트리를 yaw만으로 '로컬 Z = 벽 법선'이 되게 놓고 s = [폭/0.6, 높이, 0.4]
  - 판 앞면이 벽에서 3.5cm, 밝은 판면(1.12)이 안쪽 테두리처럼 보임
  - 철물은 벽 속(깊이 −0.025~−0.005m)이라 안 보임
- **바이트**(vite 실측, B23b 포함 HEAD 빌드와 비교):

  | 항목 | 전 | 후 | 차이 |
  |---|---:|---:|---:|
  | totalJS | 383,503B | 383,734B(374.7KB) | **+231B**(상한 0.3KB 안) |
  | 소품 청크 | 10,706B | 10,939B | +233B |

  - 가드 375KB까지 남은 266B, B23b 0.1KB 예약은 이미 반영된 상태.
- **검증**:
  - **기존 8종 배치 동일**: `.agent-shots/a5w-place.mjs all`
    - HEAD 사본 `.agent-shots/a5w0` 대 src, 간판은 새 창 간판(s[2]=0.4)을 빼고 비교
    - 2,624청크 × 8모듈 diff 0(civic은 B23b 포함 52,364 항목)
  - **새 항목 수**: 창 간판 205,976개 / 상가 띠 면 396,973개
  - **실외기 겹침**: 같은 방향 0. 판정 범위(±0.6m) 안 47건은 모두 반대 방향 실외기(0.52~0.59m 앞 맞은편 벽)라 몸체(0.22~0.54m)와 시트 앞면(0.035m) 사이가 떨어짐
  - **실브라우저 4지점**(`.agent-shots/a5u-count.py`):
    - 간판 메시 41→79, 229→555, 226→565, 109→306(창 간판 포함, maxCount 3000 안)
    - 나머지 7종은 HEAD와 같음. 다만 옥상 소품이 (−1033,−23)에서 153 대 152, 노드 전 청크 해시는 동일, A5v 측정 때도 두 빌드 모두 153이라 스트리밍 시점 차로 봄
  - **GPU 눈높이 컷**(RTX 5090, `.agent-shots/a5w/{before,after}/`, 비교 `cmp-*.png`, B21 shots-final 01,02,10 시점):
    - 01 종로: 우측 2층 상가 위 노란 가로 판
    - 02 홍대: 좌측 상가 2층,3층과 가운데 모퉁이 건물 2,3층 붉은 시트
    - 10 영등포: 이 시점 건물은 대상 아님(변화 없음)
    - 렌더 호출 111/101/134~136으로 전후 같음(영등포 134↔136은 실행마다 흔들림)
  - **게이트**: build OK, audit 겹침 0,도로 위 0, worker-geometry 기준선 "늘어난 유형,서명 없음", perf PASS(totalJS 374.7KB, DC 104, 누수 0, 삼각형 1,515,289)
- **남은 점**(nit):
  - 시트가 창 열과 맞춰지지 않아 창 일부를 가림. 창 열은 워커 텍스처 정보라 메인 스레드에서 모름

## A5x 유리 업무 타워 저층부 석재 띠(B24 3위,B21 5위, 워커만, 패치)
- 산출 `.agent-shots/a5x-integrate.patch`(chunk-worker.js 1줄). 통합본 f1804550에서 작업 후 되돌림(src 무변경)
  - `git apply --check` 통과(a/b 접두, 이 저장소 diff 설정이 접두 없음이라 `--src-prefix=a/ --dst-prefix=b/`로 만듦)
  - bldg-c 한옥 축소판과 같은 파일이라 충돌은 리드 정리
- **규칙**(절차적 추정): 공용 유리 판정(`procGlass`) 건물 중 h≥20(플래그 유리 저층 제외, 띠가 코핑을 넘지 않게)
  - 대상: 상가 띠가 없는 면(lo === base)
  - 범위: 기초(base)~gc+7.6m(유리 층고 3.8×2 = 1~2층). 그 위부터 커튼월
  - 색: 기존 `COPING_GLASS` 회색 × 면 음영. 무창 텍셀,detail 0 → 셰이더 화강석
  - wallB에 그림(추가 DC 0). Mid도 같은 코드라 띠가 같이 나옴(LOD 튐 없음). HLOD 재굽기 색은 무변경
- **바이트**: 워커 vite 15,114 → **15,145B(+31B)**, 상한 15,360. 한옥 +179B 뒤에 남는 67B 안이며 합산 시 15,324B
- **검증**(패치 적용 트리):
  - audit 겹침 0,도로 위 0
  - worker-geometry 기준선 "늘어난 유형,서명 없음"
  - perf PASS: worker 14.8KB, totalJS 374.7KB, DC 104, 삼각형 1,515,465(+176), 누수 0
- **GPU 눈높이 컷**(RTX 5090, B21 shots-final 07 테헤란로 시점):
  - `.agent-shots/a5x/{before,after}/07-gangnam-office.png`, 비교 `.agent-shots/a5x/cmp-07-gangnam-office.png`
  - 우측 유리 타워와 좌측 타워 길가 면 1~2층이 회색 석재 띠로 바뀌어 커튼월이 지면까지 내려오지 않음
  - 렌더 호출 101 = 101
- **남은 점**(B24 원안의 나머지, 바이트 여유 생기면):
  - 로비 높은 유리,석재 기둥,캔틸레버 차양은 미포함(색,높이만)
  - 상가 띠가 있는 유리 면은 기존 띠 그대로

## A5y 독립 리뷰 d430f1f0..6ed3937e(A5v,B23b,C26,A5w,A5x), 정확성만, 코드 변경 없음
방법: diff 정독 + 전 청크 노드 측정(`.agent-shots/a5y/*.mjs`, a5w-place 머리 공용) + GPU 컷 1장. 자기 커밋(A5v,A5w,A5x)도 같은 기준으로 봄.

### important
1. **B23b 아파트 캐노피 판이 워커 2층 발코니 띠와 겹침**, `src/civic-props.js:52`(k<2 분기)
   - 판은 `heightAt(판 중심)+2.6 ~ +3.0m`, 벽에서 0~2.4m
   - 워커 [T42,T43] 발코니 띠(`chunk-worker.js` balc, 15m+ k=1 모든 장변)는 `gc + floorA`(k=1 층고 약 2.9)부터 1.2m 높이, 벽에서 0.2m
   - 측정(`.agent-shots/a5y/canopy.mjs all`, 측벽,clr 생략은 무시한 근사): 캐노피 15,174개 중 **4,566개(30%)가 띠와 높이 구간이 겹치고**, 그중 3,039개는 0.15m 넘게 겹침
     - 겹침 분포 0.0:449, 0.1:1,078, 0.2:1,025, 0.3:589, 0.4:1,425
     - 경사지에서 판 중심 지반이 gc보다 높으면 판 전체(0.4m)가 띠 속
   - GPU 컷 `.agent-shots/a5y/canopy-balcony.png`(x −4750.6, z −7444.6, 북면): 판 윗부분이 2층 발코니 띠에 묻혀 판과 띠가 한 덩어리로 보임
   - **수정 제안**: 판 윗면 ≤ gc + floorA − 0.05로 내림. floorA는 워커와 같은 식(옥상−0.9−gc를 2.9로 나눈 층고), gc = heightAt(ring 중심)
     - 밑면 높이가 2.2m 미만이 되면 그 칸 생략
     - 또는 판 깊이를 0.2m 띠 앞(0.25m~)부터 시작

### nit
2. **A5w 창 간판이 모임지붕 처마 위로 나감**, `src/projecting-signs.js:38`
   - 윗끝 조건이 `own.top − 0.5`인데, 모임지붕 건물의 충돌체 top은 용마루 높이(처마 = top − ridge[4], civic-props와 같은 식)
   - 측정(`.agent-shots/a5y/ridge.mjs all`): 창 간판 **373/205,976(0.18%)** 이 처마 −0.5m 위로 나가 지붕 경사 앞에 뜸
   - 같은 이유로 기존 돌출 간판(`:42`)도 2/155,840(기존 결함)
   - 수정: `own.top − (own.ridge ? own.ridge[4] : 0)`(바이트 약 +15B)
3. **B23b 캐노피 판정이 이 청크 건물,도로만 봄(청크 경계)**, `src/civic-props.js:25-26`
   - `bg`,`onRoad`가 이 청크 `list`,`own`만 씀(학교 캐노피 규칙을 그대로 따름)
   - 아파트 캐노피 15,174개로 대상이 커져 **82개(0.5%)** 가 이웃 청크 도로(73),건물(9)에 걸림(`.agent-shots/a5y/edge.mjs all`)
   - 예: (−5007.4, −4762.9), (−6221, −2496.4), 모두 청크 경계(500m 배수) 근처
   - 수정: compute ctx의 3×3 `roads`,`bAt`(blds)로 free 판정(바이트 소폭)
4. **B23b 치수 표기 불일치**, `src/civic-props.js:52`
   - 주석 "3.2×0.25×2m", 커밋 메시지 "판 1.8m"인데 코드는 3.2×0.4×2.4m(add w,h,d)
   - 추정 표기("절차적 추정, 실제 현관 위치 데이터 없음")는 있음
5. **B23b 기둥 밑면** = 판 중심 지반 −0.8m
   - 기둥은 판 중심에서 바깥으로 1m,옆으로 1.4m 떨어져 있어, 그 사이 낙차가 0.8m를 넘는 급경사(약 25°+)면 기둥이 뜸
   - 기둥 충돌체 없음(학교 캐노피와 같은 기존 방식)
6. **A5x 저층부 띠**(`src/chunk-worker.js:637`)
   - Near,Mid는 같은 코드라 일치
   - HLOD 재굽기에는 띠가 없음(2.4km+ 7.6m 띠라 무시 가능)
   - 띠가 붙은 유리 면은 lo ≠ base라 T30 지면 접촉 음영 행이 빠짐(외관 차이만)

### 확인했고 문제 없음
- **C26**(b4d70cd5): 독립 재측정, `a5s-hash.mjs all`로 전 청크 near,mid + 지형 해시가 부모 e299b9da와 같음(TOTAL ad86bf51 = ad86bf51)
  - 새 외곽 `ax`,`az`(판상형 축)는 차양 블록의 `const ax/az`가 안쪽 블록이라 sideWall(`:638`),T40 코어에서 가리지 않음
  - 모임지붕 네 모서리 검사: 모서리 i에서 변 i만 4m 검사하지만 네 모서리가 네 변을 한 번씩 보고, every는 전부의 논리곱이라 판정 같음
  - `detailFacade` 합침은 h≥9 아래에서 h≥6 항이 자명해 같음
- **A5v**: dispose 경로, apt 아틀라스 `material.map?.dispose()`, 전선,탑 충돌체 `onDispose`가 메시 해제 뒤 한 번. 누수 없음(A5v perf zero-hitch 0)
  - `col`,`mo` 미리 할당은 count=maxCount 시점
  - 차례표 전이는 A5v 모의 추적 해시로 동일
- **A5w**: 시트 끝(면 끝에서 ≥1.2m)과 돌출 간판(모서리 0.9±0.125m)은 안 겹침
  - 같은 방향 실외기 겹침 0
  - Near 전용 소품이라 Mid 불일치 없음
- 추정 표기: 5개 커밋 모두 주석,커밋에 '절차적 추정' 표기 있음

## A5z A5y 수정, important 1만(바이트 +20B 한도), nit 2,3 보류
기준: 통합본 9b15b479(A18 포함). 리드 지시: 합계 +20B 이하, 넘으면 nit 2를 빼고 important 1 우선.

- **important 1 적용**(`src/civic-props.js`, 아파트 캐노피 분기 2줄):
  - civic 층고식에 k=1 → 2.9(워커 floorA와 같은 식: (옥상−0.9−gc)/round(÷2.9), gc = 꼭짓점 평균 지반, 브라우저는 워커와 같은 DEM 타일)
  - 판 밑 y = min(칸 지반+2.6, gc+floorA−0.45) → 판 윗면 ≤ 워커 1층 선 −0.05m(2층 발코니 띠 시작) 아래
  - 칸 지반 위 2.2m 미만(경사 오르막 쪽)이면 그 칸 생략
    - 리드 원안은 '그 동 생략'이었으나, 동 단위면 평지 칸까지 잃고 바이트도 더 들어 칸 단위로 함
  - 기둥은 그대로(판 밑에서 3.4m 아래, 판이 내려가도 밑면 ≤ 칸 지반−0.8이라 새로 뜨는 곳 없음)
  - 주석 치수 정정(nit 4): 판 3.2×0.4×2.4m
- **재측정**(`.agent-shots/a5z/canopy-z.mjs all`, 이번부터 노드 지형도 브라우저와 같은 DEM 타일 heightAt):

  | 항목 | 전(HEAD) | 후 |
  |---|---:|---:|
  | 캐노피 | 15,193 | 10,585(−30%, 오르막 칸 생략) |
  | 2층 발코니 띠 겹침 | 4,245(0.15m 초과 2,808) | **0** |
  | 판 밑 칸 지반+2.2 미만 | 0 | 0 |
  | 뜬 기둥(기존 nit 5) | 55 | 39 |

  - 다른 시도: 판 높이를 1층 선에 고정하면 겹침 0이지만 경사에서 낮은 판 4,568,뜬 기둥 3,922 → 버림
- **기존 8종 배치 동일**: `.agent-shots/a5z-place.mjs all`(a5w-place 사본, DEM 지형, HEAD 사본 `.agent-shots/a5z0`)
  - civic은 아파트를 k=9로 가려 비교(장애물로는 남김)
  - 2,624청크 × 8모듈 diff 0(간판은 창 간판 제외 비교)
- **바이트**(vite 실측): totalJS 383,970 → **383,988B(+18B)**. 가드 384,000까지 12B 남음
- **GPU 컷**(노원 북측 판상형, x 6299,z −10487, 남향으로 봄): `.agent-shots/a5z/{before,after}/nowon-north-canopy.png`, 비교 `cmp-nowon-north-canopy.png`
  - 전: 오른쪽 캐노피 판 윗면이 2층 발코니 띠에 붙어 한 덩어리
  - 후: 두 캐노피 모두 판이 띠 아래로 떨어짐
  - 렌더 호출 116 = 116
- **게이트**: build OK, audit 겹침 0,도로 위 0, 워커 무변경(기준선 "늘어난 유형,서명 없음"), perf PASS(totalJS 375.0KB 표시, 가드 −12B, DC 104, 누수 0, 삼각형 1,516,153)
- **보류**(바이트 없음, BLOCKED totalJS 가드 판단에 연결):
  - nit 2 창,돌출 간판 처마 한계: 약 +15~25B. DEM 지형 재측정에서 기존 돌출 간판 460개도 해당(A5y의 2개는 개요 지형 근사였음)
  - nit 3 캐노피 3×3 경계 검사: 약 +100B, bldg-b B26 공용 3×3 색인 뒤가 쌈
  - nit 5 기존 뜬 기둥 39

## A5aa A5y nit 2, 돌출 간판,창 간판 윗끝 한계를 처마로(기준 52653504, A19 포함)
- **변경**(`src/projecting-signs.js` 3줄)
  - 두 간판의 윗끝 한계 `own.top − 0.5`를 `T = own.top − 0.5 − (own.ridge ? own.ridge[4] : 0)`(처마 −0.5m)로 바꿈
    - 모임,박공지붕은 충돌체 top이 용마루이므로 처마로 보정. civic-props와 같은 처마 식
  - 저층 판정(top−gc ≤ 25)과 창 간판 층선 격자(실외기와 같은 b.top 식)는 그대로
- **바이트**(vite 실측): totalJS 383,677 → **383,683B(+6B, 상한 25B)**, 소품 청크 10,759 → 10,767B
- **전후 개수**(`.agent-shots/a5z-place.mjs all`,`.agent-shots/a5z/ridge-z.mjs all`, 브라우저와 같은 DEM 타일 지형):

  | 항목 | 전 | 후 |
  |---|---:|---:|
  | 돌출 간판 | 156,214 | 155,754(−460) |
  | 창 간판 | 206,828 | 206,102(−726) |
  | 처마 −0.5m 위로 나간 돌출 간판 | 460 | **0** |
  | 처마 −0.5m 위로 나간 창 간판 | 726 | **0** |
  | 모임지붕 건물에서 나간 것 합계 | 1,186 | 0 |

  - 줄어든 수 = 나가던 수(다른 간판은 그대로)
  - 나머지 7종(전봇대,실외기,옥상,civic,입간판,동 번호,화분) 2,624청크 diff 0. 간판(창 간판 제외 비교)은 277청크에서 차이, 모두 위 460개 제거
- **게이트**: build OK, audit 겹침 0,도로 위 0, 워커 무변경(기준선 "늘어난 유형,서명 없음"), perf PASS(totalJS 374.7KB, 누수 0)
  - DC는 실행마다 104/106 흔들림: 같은 빌드 3회 106,104,106, HEAD 104. 간판은 같은 메시라 DC 변화 요인 없음

## A5ab 독립 리뷰, 52653504..f21dea59(A19,B27,A5aa) + C30b 패치(코드 변경 없음)
범위: A19 축약(7파일), B27 상가 띠 팔레트, A5aa 간판 처마 상한, `bldg-house/.agent-shots/c30b-integrate.patch`(HLOD h≥40m 블록 추가).
C30b는 이 사본에 임시 적용해 검사한 뒤 되돌림(작업 트리 깨끗).

### important: 0건

### nit
1. **[B27] `src/world.js:164` 옛 팔레트 사본**
   - `SIGN`이 주황,보라 그대로 남음. `buildBuildings`(world.js:180)는 어디서도 import되지 않아 화면 영향은 없음.
   - 다음에 그 경로를 살리면 색이 어긋남. 정리하거나 "미사용" 주석을 달면 됨.
2. **[C30b] `src/streamer.js:936~938` 주석 수치와 업로드 비용**
   - 마스킹이 바뀔 때마다 instanceMatrix 전체를 올림: 13,291 → 21,745블록이면 0.85 → 1.39MB.
   - 주석 "13k×64B ≈ 0.85MB"가 낡음. streamer.js는 bldg 영역 밖이라 기록만.
   - 정확성 문제는 아님: perf의 HLOD 마스킹 검사 PASS.
3. **[C30b] `scripts/build-seoul-25gu.mjs:969` C21b 주석 "크기 불변이라 아래 manifest 값은 그대로 맞음"**
   - 이제 hlod-add-tall이 크기를 바꾸므로 틀린 말. 바로 아래 C30b 주석이 순서를 바로잡지만 앞 문장이 남아 혼동됨.
4. **[C30b] `scripts/hlod-add-tall.mjs` 청크 파일을 폴더째 읽음**
   - `--dir`의 `c_*.bin`을 전부 읽으므로, 빌드 격자가 바뀌어 옛 청크 파일이 남으면 그 건물까지 블록이 됨.
   - 지금 빌드는 고정 격자라 해당 없음.
5. **[기존, A5aa와 같은 부류] `src/wall-units.js:21~56` 실외기 윗줄이 처마 위로**
   - 층선 격자를 충돌체 top(모임,박공지붕은 용마루)으로 잡음.
   - 전 청크 실외기 1,961,340개 중 모임지붕 외벽 159,617개, 그중 **490개**가 처마 위(최대 약 6m, 예 (−4929.7, −6489.3)).
   - 간판(A5aa)과 같은 처마 식으로 고칠 수 있음. 바이트,배치 변화가 있으니 별도 과제 후보.

### 확인한 것(문제 없음)
- **A19**
  - 상수 리터럴화: POLE,WIRE,UNIT,POT,PSIGN 값이 객체 표와 같음. 연산 순서 유지(`10 - 0.7` 등).
  - wall-units `tri` 법선: `computeVertexNormals`의 감기 방향으로 +X/−X가 원래 sx와 일치(외적 계산으로 확인). uv는 원래도 `mergeParts`가 지움(street-props.js:81).
  - street-poles `ter`: 공용 ctx `ter = streamer.hasTerrainAt`(street-props.js:149)와 같음.
  - rooftop `put`,`h` 앞당김: 평가 순서와 단락 평가 같음(`g < 0.1 && ok(...)`). BENCH 분해 = 원래 `slice(0, 3)` 값.
  - civic `Object.assign`: 키 순서 sl → sc 같음.
  - info 인자 제거: 공용 호출부가 원래 넘기지 않음.
- **B27**
  - 7색 길이,순서 같음(해시 인덱스 불변). 워커 기준선 회귀 0.
  - 소품의 띠 색은 워커 shop 색 배열에서 읽으므로 같이 바뀜.
- **A5aa**: `ridge[4]` 처마 식이 civic-props:34와 같음. 처마 위 0건(A5aa 보고). 층선 격자는 실외기와 같은 top 식을 유지.
- **C30b**(`.agent-shots/a5z/c30rev.mjs`,`c30dup.mjs`)
  - 패치는 `git apply --check` 깨끗.
  - 결과: 블록 13,291 → 21,745(+8,454). hlod 521,892B, manifest hlod,stats,initialBootBytes 1,271,811B가 실제 파일과 일치.
  - 중복 없음
    - 덧붙인 블록 중 기존 블록과 5m,1m 안에서 같은 건물인 것 **0개**
    - h≥40,110㎡ 후보가 두 청크 파일에 중복 저장된 것 0, 중심이 자기 청크 밖인 것 0. 따라서 `setChunkMasked`가 올바른 청크로 가림.
    - 중심이 다른 블록 안에 든 것 20개(기존 16,새 4): 저층부와 탑처럼 실제로 겹친 부분 건물로 보임.
  - 용도 k가 전부 1~7이라 yaw 단계와 묶는 `kind & 7`에 잘림 없음.
  - 새 블록 색: recolor 일치 21,745/21,745. 회색(128) 남은 것 0.
  - 재실행 멱등: 재실행 시 추가 0, recolor 색 바뀜 0.
  - 빌드 순서: 청크 쓰기(946) → hlod 쓰기(968) → add-tall → recolor → manifest(1119)는 최종 파일 크기로. `(bytes − 12)/24` = encodeHLOD 형식.
  - audit `--fix` HLOD 동기화(audit-conflicts.mjs:387~)도 같은 1.0m,0.2m 판정이라 새 블록과 맞물림. audit을 돌려도 hlod.bin 해시 그대로(e0b91a10).
  - 게이트(C30b 적용 상태): build OK, audit 겹침 0,도로 위 0, perf PASS(boot 1242.0KB, DC 104, 누수 0, HLOD 마스킹 검사 통과)

## A5ac A5ab nit 5.1,3(기준 d5118054, C30b,B29 포함)
- **nit 5(실외기 처마 상한): 철회, A5ab의 측정 오류, 코드 변경 없음**
  - 처마 상한(`y > b.top − 0.6 − ridge[4]`이면 그 층부터 생략, +15B)을 넣어도 전 청크 배치가 그대로였음. 실외기 diff 0.
  - 소유 건물을 단 실외기 사본(`.agent-shots/a5z/wall-own.mjs`)으로 다시 잼:
    - 모임,박공지붕 건물 소유 실외기 158,656개 중 처마 위 **0**
    - 최소 여유 0.078m, ridge[4] 최대 3m
    - 맨 윗줄 본체 윗면 = top − fh − 0.25이고, 층고 fh ≥ 2.4라 rise ≤ 3m면 처마를 넘지 못함
  - A5ab의 "490개"는 도구가 실외기를 가장 가까운 모임지붕 건물 변에 붙인 탓. 실제로는 그 변과 맞닿은 이웃 평지붕 건물의 실외기라 문제없음.
  - 바이트만 드는 무효 변경이라 넣지 않음. A5ab 보고의 nit 5는 이 절로 정정.
- **nit 1**: `src/world.js:164` `SIGN`을 워커 B27 팔레트와 같게 + "buildBuildings 미사용" 주석
  - 빌드 산출 JS가 바이트까지 같음(gzip 합 383,811B, 파일 해시 757f1990 전후 동일) → **0B**
- **nit 3**: `scripts/build-seoul-25gu.mjs:969` C21b 주석 정정
  - "크기 불변이라 manifest 그대로" → recolor는 색만 바꿈. 단 C30b add-tall이 블록을 더하므로 manifest는 최종 파일 크기로. `node --check` OK.
- **배치**(`a5z-place all`, B26 공용 길 색인 `rd`를 도구 ctx에 추가, HEAD 사본 갱신): 8종 전부 2,624청크 diff 0. 이번 묶음은 소품 코드 변경 없음.
- **게이트**: build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS(totalJS 374.8KB, DC 104, 누수 0)

## A5ad C31 리뷰, HLOD instanceMatrix 부분 업로드(`bldg-house/.agent-shots/c31-hlod-partial-upload.patch`, streamer.js), T36 회귀 중점
**결론: important 0, T36 회귀 없음(실 GPU 판독으로 확인).** 패치는 통합본 HEAD에 `patch --dry-run` 깨끗. 검사는 scratch 사본에서만 하고 이 작업 트리 streamer.js는 무변경.

### T36 원인 판정
- C31 주석의 원인 설명이 맞음. T36 이전 코드(8f7ff8d9^):
  - `maxIdx − minIdx ≥ 128`이고 범위 < 32면 범위를 넣지도 비우지도 않고 needsUpdate만 올림.
  - 그 결과 같은 프레임 앞 호출의 범위만 업로드되고, 이 구간의 숨김,복원이 GPU에 안 올라감.
- three r187 `WebGLAttributes.updateBuffer`: 범위가 있으면 범위만 올림(정렬,인접 병합), 없으면 전체를 올림. 끝에 `clearUpdateRanges` + `onUploadCallback`(WebGLAttributes.js:151).
- C31은 바뀐 블록마다 `addUpdateRange(o, 16)`(단위 = 원소, o = idx×16 맞음). 범위가 64개를 넘거나 전체 업로드가 예약돼 있으면(`fullPending`) 범위를 비우고 전체로 보냄. `fullPending`은 실제 업로드 콜백에서만 내림.
  - 이 구조로 "범위 누락"(옛 원인)과 "전체 예약 뒤 범위 추가로 전체가 부분으로 바뀌는 경우"가 둘 다 막힘.

### 실 GPU 검증(`.agent-shots/a5ad/gpu-hlod.py`, RTX 5090 ANGLE GL-EGL)
- 방법
  - `bufferData`를 가로채 HLOD instanceMatrix의 WebGL 버퍼를 식별.
  - 메인 장면을 렌더할 때마다 `gl.getBufferSubData`로 GPU 버퍼 전체를 읽어 CPU 배열과 블록 단위로 비교.
  - perf-budget의 hlodMasking 검사는 CPU 배열만 봐서 T36(GPU에만 옛 행렬)을 못 잡음.
- 경로(13구간, 구간마다 240프레임)
  - 시청 → 600m,1.2km 이동(청크 경계)
  - 1.8km+ 순간이동 4회(preempt, 대량 해제,마스킹)
  - 시청 재진입 4회(청크 LRU 해제 뒤 재적재, loadRefs 재계수)
  - 3구간마다 프레임당 3m 연속 이동(경계 연속 통과)

| 빌드 | 렌더 검사 | GPU≠CPU 프레임 | 어긋난 블록(누적) | 그중 "숨겨야 하는데 GPU에 보임" | 업로드 방식 |
|---|---:|---:|---:|---:|---|
| T36 이전 코드(양성 대조) | 4,415 | **2,538** | 188,477 | 161,971(한 프레임 최대 382블록) | 범위 |
| HEAD(전체 업로드) | 4,488 | 0 | 0 | 0 | 전체 |
| **C31** | 4,297~4,474 | **0** | **0** | **0** | 범위 195회 + 전체 13회(순간이동, 범위 최대 62개) |

- 대조군이 T36 증상(숨긴 HLOD 박스가 GPU에 남아 Near 건물을 덮음)을 그대로 재현하므로 검사가 민감함.
- C31은 범위 경로와 64 초과 → 전체 경로를 둘 다 지나면서 0건.

### 경로별 점검
- **마스킹 변경 경로**: `setChunkMasked` 호출부는 둘뿐(streamer.js:1599 적재 시 숨김, :2089 해제 시 복원).
  - HLOD 행렬을 쓰는 다른 곳 없음(1274는 나무 InstancedMesh).
  - 범위는 실제로 플래그가 바뀐 블록만(`masked[idx] === flag`면 continue 뒤).
- **청크 재진입,LRU**: loadRefs 계수와 baseMatrices 복원은 무변경. 재진입 4회,해제 경로 모두 GPU 0건.
- **dispose**: HLOD 메시는 세션 동안 유지(dispose 경로 없음, 기존과 같음). 클로저 변수 하나,콜백 하나라 누수 없음.
  - 컨텍스트 복구 시 createBuffer(전체 bufferData) → onUpload → fullPending 해제로 정상.
- **렌더러**: WebGLRenderer는 main.js:23 하나. 그림자,사진 촬영도 같은 렌더러라 업로드 주체 하나.
- **perf(C31 적용 사본)**: PASS. totalJS 374.9KB(+약 0.1KB, 여유 약 0.1KB), DC 104, 누수 0, hlodMasking 0 violations.

### nit
1. **렌더러 하나 가정**
   - 두 번째 WebGLRenderer가 같은 장면을 렌더하면, 그쪽 업로드 콜백이 메인 렌더러 업로드 전에 `fullPending`을 내림.
   - 그 뒤 범위가 더해지면 메인은 부분만 올려 T36과 같은 누락이 생김.
   - 지금은 해당 없음. 주석에 "렌더러 1개 전제" 한 줄을 권함.
2. **three 버전 의존**
   - `fullPending` 해제는 `updateBuffer`도 `onUploadCallback`을 부른다는 전제(r187 확인).
   - 이 동작이 없는 버전이면 fullPending이 영구 true → 항상 전체 업로드. 안전한 방향(성능만 손해)이라 기록만.
3. **첫 업로드 전 범위**
   - 첫 렌더 전에 쌓인 범위는 createBuffer(전체 bufferData)가 비우지 않아 다음 갱신 때 한 번 더 올라감.
   - 현재 값을 다시 올리는 것이라 정확성 문제 없음. 64 문턱 계산에만 섞임.
4. **`onUpload`는 슬롯 하나**: 다른 코드가 `instanceMatrix.onUpload`를 다시 지정하면 해제가 끊김(→ 항상 전체, 안전 방향). 현재 지정처 없음.

## A5ae 출력 동일 축약 2차, 결과: 소품 지연 청크를 교통 청크와 합쳐 totalJS −922B(기준 eb8c79d7)
### 변경
- `src/tp-entry.js`(새, 코드 2줄): `export * from './traffic/index.js'` + `export { createAllStreetProps } from './street-props-bundle.js'`
- `src/main.js` ensureTraffic 두 줄
  - `import('./traffic/index.js')` → `import('./tp-entry.js')`(createAllStreetProps도 받음)
  - 안쪽 `import('./street-props-bundle.js').then(...)` → `Promise.resolve().then(...)`. 소품 생성은 전처럼 이 콜백 뒤 마이크로태스크라 busStops 생성 뒤 순서 그대로.
- `src/street-props-bundle.js`: 머리 주석 1줄. 소품 모듈,공용부(street-props.js),교통 코드는 무변경.

### 바이트(vite 실측 gzip 합)

| | 전(HEAD) | 후 |
|---|---:|---:|
| totalJS | 383,856B | **382,934B(−922B)**, perf 표기 374.9 → **374.0KB** |
| 청크 수 | 48 | 47 |
| 교통 + 소품 지연 청크 | 14,666 + 10,895 = 25,561B | 24,685B(한 청크) |
| index(부트) | 39,023B | 39,045B(+22B: 동적 import 경로 이름,mapDeps 차이), 부트 정적 import 목록은 같음(vendor-three,districts,BGU*han-geo*zero-hitch,preload-helper) |

### 조사(청크 경계 gzip 손해)
- 소품 청크를 다른 청크와 이어 압축했을 때 공유되는 양:
  - 교통 692B, index 317B, BufferGeometryUtils 183B, districts 30B
  - 같은 three 사용 패턴(인스턴스 행렬,좌표 계산)이 많은 교통 청크와 가장 겹침. 글자 그대로 같은 40자 이상 조각은 435B뿐이라 통계적 공유임.
- 소품 청크는 교통 import가 끝나자마자 곧바로 불리므로(같은 ensureTraffic 안) 로딩 시점 손해 없이 합칠 수 있음. fetch는 2번에서 1번으로 줄어듦.
- 시도했다 버린 방법(vite.config codeSplitting 그룹, 실측):
  - 그룹 이름 `traffic` 기본값: districts 등 공용 의존이 끌려 들어가 index가 교통 청크를 정적 import(부트 +수십 KB) → 불가
  - `includeDependenciesRecursively: false`: rolldown이 교통을 둘로 나누고 81B 껍데기 청크를 남겨 **+225B** → 불가
  - 진입점을 하나로 합치는 방법(위 변경)만 이득

### 코드 축약 후보(A19 외 공용부, 적용 안 함, `.agent-shots/a5ae-cands.json`, rolldown 추정 gz)
- 캐시 정리 `split(',')`에서 `map(Number)` 제거 −7B, edge,segD 기본 인자화 −3B,−2B, `ter = streamer.hasTerrainAt` −2B(this 의존 위험)
- 서명에서 roadsOf 재사용은 **+5B**, 키 문자열 `+` 연결 +2B, needsUpdate 루프 −1B
- 합쳐도 −15B 안팎이고 이번 −922B 옆에선 의미가 없어 보류. A19와 같은 "기존 헬퍼로 바꾸기" 여지는 공용부에 거의 남지 않음.

### 증명
- **배치,스케줄러**
  - 소품 모듈과 공용부 코드가 무변경(`street-props.js`는 HEAD 사본 a5z0과 바이트 동일, 번들은 주석만).
  - 그래서 a5v/a5z 배치 해시와 c14 스케줄러 모의는 입력이 같아 그대로임.
- **실브라우저 개수**(`.agent-shots/a5u-count.py`, 4지점 × 소품 8종 + 전선)
  - 3지점은 전 항목 같음.
  - (−1033, −23)은 전봇대 56/57, 실외기 400/401이 실행마다 흔들림(HEAD 자체가 56,400 / 57,401 / 56,401). 같은 범위 안이라 차이 없음.
- **게이트**: build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS(boot 208.6KB, total 374.0KB, DC 105, 실행마다 104~106, 누수 0), tests/bus-stops,han-bridges(교통 index 직접 import) exit 0
- **main 병합 위험**: main.js ensureTraffic의 교통 import 줄을 바꿈. main이 그 줄을 고치면 충돌이 단순하게 남(경로만 tp-entry로 바꾸면 됨). 교통 코드 자체는 무변경.

## A5af B31 3위 저층 방범창 시제품, 패치만(`.agent-shots/a5af-integrate.patch`, 기준 69176453)
**결과: 2층 방범창, 실외기 메시에 병합(DC 0), totalJS +136B(383,856 → 383,992, 375KB 가드까지 8B).** 목표 ≤100B는 못 맞춤, 아래 표의 두 정확성 항목(+34B)을 빼면 +100B. 작업 트리 wall-units.js는 HEAD 그대로(패치 `git apply --check` OK).

### 설계(`src/wall-units.js`만, 절차적 추정, 실제 방범창 설치 데이터 없음)
- **대상**: 실외기와 같은 건물 필터(옥상−지반 9~20m, 60~600㎡) 중 k=2(다세대).
  - 도로 쪽이 아닌 면만(실외기 facing 판정 + 워커 상가 띠 판정 거리 앞 4,10,16m, c≤4, 여유 2m).
  - 2층 창 칸마다.
- **창 격자 재사용**: 실외기 루프의 칸 중심,층선을 그대로 씀. 단 워커 창 칸 수 `round(L / (3.3,(0.8+0.35,hr(13,13))))`가 실외기 칸 수 `round(L/3.3)`와 같은 변만 둠.
  - 이때 두 격자의 칸 중심이 정확히 같음.
  - 판 = 칸 폭 × 0.68(유리 0.656), 높이 층고 × 0.5, 바닥 = 층선 + 층고 × 0.22(유리 v 0.28~0.77).
- **한 메시(DC 0), 거울 트릭**: 실외기 지오메트리에 세로 창살 12개(평면)를 벽 뒤 z = −0.09에 붙임.
  - 방범창 항목은 인스턴스 크기 `s = [창 폭, 창 높이, −1]`(z 거울). 실외기 부품은 벽 속으로 접혀 안 보이고, 창살은 벽 앞 +0.09로 나옴.
  - 실외기 항목(s 없음)에선 창살이 벽 속이라 안 보임.
  - 거울은 감기 방향을 뒤집으므로 창살 평면은 법선만 −Z(`scale(1,1,−1)`)로 둠. 첫 시도(`rotateY(π)`)는 컬링돼 안 보였음.
  - morph 방식(+약 45B)보다 쌈. 셰이더,재질 변경 없음.
- **실외기 출력 불변**
  - 방범창은 별도 배열에 모아 끝에 붙임. 청크 상한 4000은 실외기만 셈, HEAD도 상한에 닿는 청크가 있어 상한을 올리면 26청크 실외기가 바뀌었음(시도 후 되돌림).
  - 메시 maxCount 2400 → 4800.

### 바이트(vite 실측 totalJS 증분)

| 단계 | 증분 |
|---|---:|
| A: AC 격자 그대로, 2층(정렬 검사 없음) | +87B, 창과 어긋남 24%(가로) |
| C4: + 워커 칸 수 일치 변만(정렬) | +100B |
| D0: + 실외기 상한 분리(실외기 불변) | +110B |
| **D3: + 워커 상가 면 제외(창 간판 겹침 3,980 → 16)** | **+136B(패치)** |
| (참고) 1층 추가, 필로티 판정 hr(3,3)<0.5 | 약 +22B 더 |

### 검증
- **8종 배치**(`.agent-shots/a5af-place.mjs all`, wall은 방범창을 빼고 HEAD와 비교): 2,624청크 전부 diff 0. 실외기 1,961,340개 그대로.
- **방범창 수**
  - 전 청크 773,638개.
  - 실브라우저 4지점(`.agent-shots/a5af/count.py`) 장면당 3 / 601 / 8 / 59개. 그때 실외기 54 / 1,102 / 596 / 400(HEAD 401, 기존 실행 흔들림 범위).
  - DC 158 / 97 / 127 / 134로 HEAD와 같음.
- **창 정렬**(`.agent-shots/a5af/bars-align.mjs`, 청크 10% 표본 80,360개): 판이 워커 유리와 가로,세로 70% 이상 겹침 **96.2%**.
  - 가로는 99.99%.
  - 세로가 어긋난 4%는 실외기 층선을 쓰기 때문(모임지붕은 충돌체 top이 용마루라 층고가 약간 큼, A5ac 측정과 같은 원인, 기와 판정 건물 약 4%는 코핑 없음).
- **창 간판(A5w)과 같은 면 겹침**: 16건(창 간판 206,102개 중). 상가 면 제외 전 C4는 3,980건.
- **GPU 눈높이 컷**(`.agent-shots/a5af/cmp-*.png`, 왼쪽 HEAD, 오른쪽 패치, 시점은 `pick-shots.mjs`로 방범창 많은 벽 앞 11m 길 위)
  - 홍대(hongdae-1): 필로티 위 2층 창 5칸에 창살이 창틀에 맞음.
  - 신림(sillim-1): 골목 끝 건물 2층 창 2칸,오른쪽 건물 측면.
  - 망원(mangwon-2): 먼 건물 2층.
  - 실외기는 그대로. 창살은 짙은 강철색(실외기 받침과 같은 색).
- **게이트(패치 적용 상태)**: build OK, audit 겹침 0,도로 위 0, perf PASS(total 375.0KB = 383,992B < 384,000, DC 105, 누수  0). 워커 무변경.

### 남은 것,선택지
- 바이트를 확보하면 그대로 반영 가능. 줄이려면 아래 중 고름:
  - ① 상가 면 제외를 빼고(−24B) 창 간판 겹침 약 4천 건 감수
  - ② 정렬 검사를 빼고(−13B) 어긋남 24% 감수
- 1층(필로티 아닌 건물)은 +22B 더.
- 시점 고르기에서 카메라 방향이 벽 정면이 아닌 컷이 있음(shoot의 시점 보정). 표시용이라 판정과 무관.

## A5ag 출력 동일 축약 3차, 결과: totalJS −204B(383,935 → 383,731, 기준 58d04caa)
교통 청크 합치기는 제외. 소품 8종 배치,지오메트리,스케줄러는 HEAD와 같고, 바뀐 것은 디버그 이름(mesh.name)뿐.

### 변경(9파일, 모두 `src/`)

| 묶음 | 내용 | 추정 gz |
|---|---|---:|
| 이름 | `createStreetProps`의 `name` 인자,`mesh.name` 제거, 8모듈 `name:` 제거, 전선 `wires.name` 제거. 코드,테스트 사용처 없음(옛 도구 a5f-browser.py의 getObjectByName만) | −77, −17 |
| wall-units(A5af 포함) | 실외기 지오메트리 상수 리터럴화(W/H/D/GAP 계산값 = 0.3,0.2,0.354,±0.32,0.35, node로 비트 동일 확인), 법선 `D*uz, −D*ux`, 3점 `[0,−hw,hw].map`, facing `[4,8].some`, 면적 `|s|<120`(÷2 정확) | −11, −7, −7, −8, 약 −8 |
| projecting-signs | 기둥 모서리 상수 리터럴(0.75,0.125,0.15,0.45, 계산값과 같음) | −17 |
| civic | `list.filter(k!==undefined)` 제거(178>>undefined&1 = 0이라 nb 증가 전에 걸러짐, yield 시점 같음), 탑 방향을 `edge(P,0,n)`로 | −16, −13 |
| street-poles | `...o` 전달(새 키는 heightAt뿐, compute는 ctx H 안 씀), 측벽 판정 `edge`를 `P.some` 한 줄로(같은 순서,인자), ends를 길 단위로 | −13, −3, −1 |
| 공용부,기타 | `segD`,`edge` 기본 인자화, 캐시 정리 `map(Number)` 생략(A5ae 후보), rooftop 부호 D 한 번, alley `[3,6].some`, boards `[1,−1].map(panel)` | 약 −11, −5, −2, −1 |

- 버린 후보(늘거나 0): 구조 분해(+23), `ins`/`bl` 도우미(+4,+9), 간판 yaw 공유(+4), 상점 재질 기본 인자(+1, 재질 교체 시 의미도 다름), `same`,needsUpdate 루프(0), 도로 판정 도우미 `fr`(+11), apt sg 끌어올림(+4)
- 버린 후보(출력 다름): 간판 지오메트리 `0.15+0.6/2` → 0.45(실제 값 0.44999999999999996), 실외기 앞 오프셋 `0.05+0.3+0.1`(0.45 아님), 탑 판정 순서 변경
- 보류: 별칭(`.units`,`.signs` 등) 제거는 약 수십 B지만 `__game` 디버그 API 변경이라 넣지 않음. 이름 대신 키를 넣는 안(`mesh.name = 'wallUnits'` 등)은 −64B(이름 완전 제거 −77B 대비 +13B)

### 증명
- **배치 해시**(`.agent-shots/a5ag-place.mjs all`, a5af-place 사본, HEAD 사본 a5z0과 비교, 방범창도 포함): 2,624청크 × 8종 diff 0
  - 전봇대 128,050, 간판 344,590, 실외기+방범창 2,734,978, 옥상 243,834, civic 7,016, 입간판 61,315, 동 번호 52,112, 화분 46,528
  - 창 간판 206,102 그대로(실외기 겹침 147,같은 면 16 = A5af와 같음)
- **지오메트리**(`.agent-shots/a5ag-geo.mjs`): 8종 생성 직후 정점,법선,색,morph,index 해시, maxCount, 그림자가 전부 같음. 다른 것은 mesh.name(빈 문자열)뿐
- **스케줄러**(`.agent-shots/a5v-sched.mjs`): 3시나리오 trace 해시,첫 채움 프레임,프레임 최대,지각 0이 HEAD와 같음
- **실브라우저 개수**(`.agent-shots/a5af/count.py`, HEAD 빌드와 같은 세션): 3지점은 9항목,DC 전부 같음
  - (−1033, −23)은 간판 458/459, 실외기 399/400, civic 129/130이 실행마다 흔들림(우리 빌드 두 번 실행끼리도 다름, A5ae에서 본 HEAD 흔들림과 같은 지점)
- **게이트**: build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음"(워커 무변경), perf PASS(boot 208.5KB, total 374.7KB, DC 104, 누수 0)
- 여유: 384,000 − 383,731 = **269B**(A5af 반영 후 65B에서)

## A5ah 확인, 새 HEAD(bc93131a) 대 e9d52b90(A21a, A5ag 이전): 소품 8종 동일
- 비교 기준: `.agent-shots/a5z0`의 9파일을 e9d52b90 판으로 바꿈(`git show` 대조로 9파일 모두 일치 확인).
- **배치 해시**(`.agent-shots/a5ag-place.mjs all`): 2,624청크 × 8종 diff 0.
  - 전봇대 128,050, 간판 344,590, 실외기+방범창 2,734,978, 옥상 243,834, civic 6,982(A21a로 7,016에서 줄어든 값, 양쪽 같음), 입간판 61,315, 동 번호 52,112, 화분 46,528
  - 창 간판 206,102(실외기 겹침 147,같은 면 16) 같음
- **지오메트리**(`.agent-shots/a5ag-geo.mjs`): 8종 해시,maxCount,그림자 같음. 다른 것은 mesh.name(빈 문자열)뿐, A5ag 의도.
- **스케줄러**(`.agent-shots/a5v-sched.mjs`): 3시나리오 출력 md5 같음.
- 충돌 해결 확인: civic의 `list.filter` 제거는 A21a에도 같은 내용으로 있어 HEAD 쪽(A21a 주석)이 남음. A5ag의 탑 방향 `edge(P,0,n)`,이름 제거는 반영됨.
- 별칭(`.units` 등) 제거는 디버그 API라 보류 유지(리드 결정).

## A5ai 리뷰(정확성만), B29(17faa09e),B32(7f80a5a5),A5af(c5cd037b),A21a(e9d52b90)
A5af는 내가 쓴 코드라 독립성이 약함(아래 A5af 항목은 자기 점검). 수치는 전부 `.agent-shots/a5ai-awn.mjs all`(a5ag-place 사본 + 차양 끝점 검사, 2,624청크)과 코드 읽기.

### important
1. **B32 상가 칸 차양의 끝을 검사하지 않음, 9.3%가 차도 위,다른 건물 속까지 나감**(`src/projecting-signs.js:45-47`)
   - 생략 규칙이 칸 가운데 앞 1m 한 점(X, Z)만 봄(차도,건물,지면). 차양 폭은 칸 폭 − 0.6m(최대 약 6.2m)라 양끝이 가운데에서 최대 3m 떨어짐.
   - 측정(차양 188,836개): 바깥 끝 두 모서리(벽 앞 1.025m) 중 하나가 같은 판정(`rd(x,z,−0.3,5,0,1)`) 차도 안 **14,294**, 끝 4점(바깥 + 벽 앞 0.1m) 중 하나가 차양보다 높은 건물 속 **3,513**, 합계(중복 제외) **17,546개(9.3%)**. 예: (5411.2, −13665.7) 등 차도 쪽.
   - 대체된 워커 면 차양은 [BLDG-A3],[A8]에서 끝선,6×2점(`clr`)으로 차도 0.5m,건물 침범을 막았음 → 그 수정의 회귀.
   - 고칠 방법: 바깥 끝 두 점 `X ± u,(w−0.6)/2`에 같은 `overRoad`,`bAt` 검사를 추가(중앙 점 검사는 그대로). 바이트 약 +30B 예상(미측정).

### nit
2. **B32 차양 실제 폭이 명목보다 8% 넓음**(`src/projecting-signs.js:77`과 47), 간판 메시의 안쪽 면 상자 깊이가 `0.25 + 0.02`라 z 배율 `w,4 − 2.4`에서 바깥 상자보다 넓음.
   - 차양 끝에 1.12배 밝은 띠가 칸당 최대 약 0.25m씩 더 나감(w = 6.75 → 6.64m 대 6.15m). 면 끝까지 남는 여유가 0.3m에서 약 0.05m까지 줄어듦.
   - 위 1번 검사를 넣을 때 반폭을 `0.27,(w,4 − 2.4)/2`로 잡아야 함. 눈에 띄는 오류는 아님.
3. **B29 간판 lightMap uv는 정의되지 않은 범용 attribute 값을 읽음**(`src/projecting-signs.js:86`, uv는 `mergeParts`가 지움)
   - three는 ShaderMaterial에만 `defaultAttributeValues`를 넣고(`WebGLBindingStates.js:323` 이하), Lambert는 비활성 배열의 마지막 범용 값을 그대로 씀. 장면의 ShaderMaterial(streetlights,bus-stops,hanriver)이 같은 location에 color [1,1,1]이나 uv [0,0]을 남길 수 있음.
   - 지금은 무해: 상가 텍스처가 RepeatWrapping(`streamer.js:253`)이고 남는 값이 0이나 1뿐이라 같은 모서리 텍셀을 읽음. 텍스처를 clamp로 바꾸거나 소수 기본값을 쓰는 재질이 생기면 간판 밤 색이 바뀜 → 주석에 전제로 남기기를 권함.
   - 상가 map은 생성 시 동기 할당,재바인딩 없음(`streamer.js:994`, bind는 roughnessMap만) → lightMap 참조는 유효. 공용 dispose는 `material.map`만 지워 공유 텍스처를 지우지 않음, 맞음.
4. **A5af 방범창이 청크 실외기 상한에 묶임**(`src/wall-units.js:59`), 방범창 push가 `out.length < maxCount`로 도는 실외기 루프 안에 있어, 실외기가 4,000에 닿은 청크(A5af 시험에서 26청크 이상)에선 그 뒤 건물의 방범창도 안 생김.
   - 장면 상한 4,800은 청크 순서로 채우므로 이론상 앞 청크 방범창이 뒤 청크 실외기를 밀어낼 수 있으나 관측 최대 1,703이라 해당 없음.
5. **A5af 실외기 항목마다 숨은 창살 12장**: 정점이 54 → 126(2.3배). 장면 실외기 최대 약 1,100개면 +8만 정점, 전체 삼각형 1.6M 대비 작음. 정보.

### 문제 없음
- **A21a**(`src/civic-props.js:18,44,48`) rect4 9점의 소비처:
  - free(): 모든 판,기둥,현관, 의도대로 9점.
  - 탑 충돌 다각형: `slice(0, 8)`로 앞 4점만 씀.
  - 국기봉 높이: `[0, 2, 4, 6]` 인덱스만 써서 영향 없음.
  - `rnd,2 | 0`은 [0, 2) 음 아닌 값이라 `Math.floor`와 같음.
  - filter 제거는 yield 시점이 같음(A5ag와 같은 근거).
- **B29** 세기 getter: 인스턴스 자기 속성을 configurable 데이터 속성 위에 다시 정의함. three가 매 프레임 읽으므로 environment 프리셋을 따라감.
- **B32** 차양 폭: L < 2.25면 `round = 0 → w = ∞`라 반복하지 않음. 바깥 for의 `w`는 블록 범위라 뒤 간판 코드에 영향 없음. 차양 높이(띠 −1.5 ~ −1.1m)는 돌출 간판(띠 +0.4m~),창 시트(띠 위)와 겹치지 않음.

## A5aj B32 차양 끝점 검사(A5ai important 1) + B29 uv 전제 주석(nit 3), 결과: 겹침 17,546 → 0, totalJS +45B
### 변경(`src/projecting-signs.js`만)
- **차양 생략 조건**: 가운데 한 점 대신 5점이 모두 차도 밖(`overRoad`, 전과 같은 판정),어느 건물 밖이어야 함. 지면 +2.3m 조건은 그대로.
  - 5점: 가운데(전과 같음) + 양끝 바깥(벽 앞 1.025m) 2점 + 양끝 벽쪽(벽 앞 0.1m) 2점
  - 반폭은 실제 메시 기준 `0.54w − 0.324`. 안쪽 면 상자 깊이 0.27 × z 배율 (4w − 2.4) / 2라서 명목(0.25)보다 8% 넓음(A5ai nit 2).
  - 대체된 워커 차양의 [BLDG-A3],[A8] 끝선 검사와 같은 취지. 차양 크기,위치,색은 그대로.
- **B29 주석**: uv 배열이 없을 때 GPU 범용 attribute 값을 읽는다는 전제를 적음. 지금은 무해한 이유(남는 값은 0,1뿐, 상가 텍스처 RepeatWrapping)와 깨지는 조건(clamp로 바꾸거나 소수 기본값 재질 추가)도 함께. 0B.

### 측정(`.agent-shots/a5ai-awn.mjs all`, 반폭을 실제 0.27로 고쳐 다시 잼, HEAD 사본 a5z0 = 2d7b0a07 대비)

| | 전(HEAD) | 후 |
|---|---:|---:|
| 차양 | 188,836 | 169,332(−19,504, −10.3%) |
| 끝이 차도 위 | 14,294(반폭 0.25 기준) | **0** |
| 끝이 건물 속 | 3,513(〃) | **0** |
| 간판 메시 전체 | 344,590 | 325,086(줄어든 수 = 차양 감소분과 정확히 같음 → 돌출 간판,창 시트 수 불변) |

- 실제 반폭(8% 넓음)과 모든 높이 건물을 보도록 바꿔서, 지운 수(19,504)가 A5ai 측정값 17,546보다 큼.
- **나머지 7종**(전봇대,실외기+방범창,옥상,civic,입간판,동 번호,화분): 2,624청크 diff 0.
- **을지로,종로 GPU 눈높이 컷**(`.agent-shots/a5aj/cmp-*.png`, 왼쪽 HEAD, 오른쪽 수정, 시점은 `.agent-shots/a5aj-rm.mjs`로 고른 '사라진 차양' 앞 9m)
  - **을지로 1**(1228, 11): 좁은 건물보다 넓어 양옆 이웃 앞까지 나가던 차양이 사라짐.
  - **을지로 2**(1173, 79): 모퉁이 너머 옆길로 나가던 끝 칸 차양만 사라지고 가운데 칸은 남음.
  - **종로 1,2**(1357, −480),(1310, −480): 나머지 차양은 그대로, 시야 안 차이는 작음.
  - 을지로,종로 표본 2청크(c_2_0, c_2_−1): 차양 486개 남음, 끝 겹침 0, 83개 지움.
- **게이트**: build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS(total 374.8KB, DC 104, 누수 0).
- **바이트**: totalJS 383,791B(HEAD 383,746 → +45B), 여유 **209B**.

## A5ak 단지 안 주차 구획선 시제품(B31 1위 중 구획선만, 차량 제외), 패치만(`.agent-shots/a5ak-integrate.patch`, 기준 87a09509)
**결과: civic 메시에 병합(DC 0), totalJS +89B(383,791 → 383,880), 전 청크 43,917줄.** 작업 트리 civic-props.js는 HEAD 그대로(`git apply --check` OK). 반영은 bldg-a 담장과 여유 배분 뒤.

### 설계(`src/civic-props.js`만, 절차적 추정, 실제 주차장 배치 데이터 없음)
- **자리**: B23 현관 캐노피와 같은 루프, 아파트(k=1) 북향(법선 −z) 20m+ 장변, 현관 칸(약 24m 간격)마다 칸 가운데 ±10m에 2.5m 간격 흰 선 9줄(8대).
  - 길이 5m, 벽 앞 3.5~8.5m. 캐노피는 벽 앞 약 2.4m까지라 겹치지 않음. 캐노피 유무와 무관.
- **선 = civic 단위 상자 인스턴스** 0.12 × 0.1 × 5m, 색 AC(크라운,캐노피와 같은 흰 회색). 지오메트리,재질 무변경, DC 0.
  - 처음 시도한 '−1000m 빗살 + y 거울'(A5af 방식, 2대,3줄 판 1개)은 지오메트리 +71B,배치 +75B로 +146B → 버림.
- **생략**: 선마다 얇은 rect4 9점이 차도(c ≤ 7, civic 기존 `free`) 밖,건물 밖이어야 함.
- **경사**: 선마다 모서리 4점 + 중심 + 양끝 중점 7점의 지면 차가 0.1m 미만일 때만 놓음. 윗면 = 그 최고점 +2cm, 밑면은 0.1m 아래.
  - 선마다 따로 높이를 잡으므로 단지 경사를 2.5m 간격 계단으로 따라감.
  - 모서리 4점만 보던 첫 판은 선 가운데가 최대 0.26m 떠서 중심,양끝 중점을 추가.
- civic maxCount 1600 → 9600. 실측 장면 최대 1,413(노원)이라 줄일 여지 있음.

### 측정
- **전 청크**(`.agent-shots/a5ak-place.mjs all`, a5ag-place 사본 + 아파트를 가리지 않은 civic으로 선 검사, 선마다 5점 × 양옆 2줄 = 10점)

  | 항목 | 값 |
  |---|---:|
  | 선 | 43,917(청크 최대 355) |
  | 차도 c ≤ 9 / c ≤ 7 | **0 / 0** |
  | 건물 속(검사 9점 사이 표본) | 7 |
  | 캐노피 판과 겹침 | 2 |
  | 지면 대비 최대: 묻힘 / 뜸(표본점) | 0.22m / 0.27m(극단값, 분포 미측정) |

  - 건물 7,캐노피 2는 rect4 9점 사이(선 1/4 지점)에서만 걸리는 경우. 표본을 늘리면 0이 되지만 바이트가 듦.
- **나머지 7종 + 아파트 외 civic**: 2,624청크 diff 0.
  - 아파트 캐노피는 코드상 같은 반복 안에서 캐노피 add 뒤에 선을 붙이기만 하므로 항목은 같고 순서만 섞임.
- **실브라우저**(`.agent-shots/a5ak/count.py`, 전 HEAD → 후)

  | 지점 | civic | 선 | DC |
  |---|---:|---:|---:|
  | 중구 (0, 0) | 57 → 71 | 14 | 158 그대로 |
  | 상계 (7590, −10780) | 358 → 809 | 451 | 119 그대로 |
  | 노원 (7990, −8490) | 552 → 1,413 | 861 | 131 그대로 |
  | 잠실 (10130, 5680) | 296 → 892 | 596 | 104 그대로 |

- **GPU 눈높이 컷**(`.agent-shots/a5ak/cmp-*.png`, 왼쪽 HEAD, 오른쪽 패치, 선 앞 10m에서 동 쪽을 내려다봄)
  - 상계(c_15_−22),잠실(c_20_11): 동 앞 마당에 흰 구획선 줄, 차도 가장자리에서 끝남.
  - 노원(c_16_−17): 회색 지면이라 대비가 약함.
  - 선은 10cm 상자라 눈높이에서 옆면이 보여 낮은 연석처럼 보임. 판으로 더 얇게 하면 경사에서 묻히는 대신 바이트는 같음.
  - 잠실 엘스,리센츠 청크(c_18_11,c_19_11)는 북향 20m 장변 판상 동 판정에 안 걸려 0줄(탑상형).
- **게이트**(패치 적용 상태): build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS(total 374.9KB, DC 104, 누수 0).

### 남은 것,선택지
- 건물 7,캐노피 2를 0으로: 검사 점을 늘리면 됨(약 +10~15B 예상).
- 극단 지면 오차(0.2m대) 줄이기: 경사 허용치 0.1 → 0.05(선 수 감소, 0B).
- 탑상형 단지(잠실 엘스 등): 이 규칙에서 빠짐. 별도 규칙이 필요.

## A5al 주차 구획선 반영 전 확인,수정, 패치 `.agent-shots/a5al-integrate.patch`(기준 fecbf113, A5ak 패치를 대체)
**결과: 겹침 0(차도,건물,캐노피), 높이 3cm, 경사 한계 0.05m, 기존 civic 잘림 없음(상한 4800), totalJS +97B(383,864 → 383,961, 여유 39B).**
- 리드가 말한 B23의 상한 600은 현재 HEAD에서 1600임(`git log -S`: e299b9da에서 올림).
- 작업 트리 civic-props.js는 HEAD 그대로(`git apply --check` OK).

### ① civic 인스턴스 상한,잘림
- 공용부는 청크 순서로 상한까지 채우므로, 넘치면 뒤 청크의 캐노피,첨탑,게양대가 잘림.
- **최악 장면 추정**(전 청크 per-chunk 수 `.agent-shots/a5ak/per-chunk.json`을 반경 안 청크로 합산)
  - 반경 850m 청크 중심 기준: 1,776(c_16_16 개포,수서, 선 943 + 기존 833)
  - 청크 반대각 여유 포함 보수 추정: 3,432(c_14_17)
  - 저사양 520m: 1,776
  - 기존 civic만으로도 보수 추정 1,610이라 옛 1600이 이미 빠듯함.
- **상한 1600 → 4800**(A5ak 9600에서 절반으로, 보수 추정의 1.4배, 인스턴스 버퍼 약 365KB). 구획선 별도 상한은 공용부 변경이 필요해 바이트상 택하지 않음.
- **실브라우저**(`.agent-shots/a5ak/count2.py`, HEAD 대 패치): 구획선을 뺀 civic 수가 4지점 모두 HEAD와 같아 잘림 없음. DC도 같음.

  | 지점 | HEAD | 패치(전체 / 선 / 기존) | DC |
  |---|---:|---|---:|
  | 개포 (8250, 8250) | 763 | 1,602 / 839 / 763 | 109 |
  | (7250, 8750) | 513 | 1,328 / 815 / 513 | 104 |
  | 노원 (7990, −8490) | 552 | 1,161 / 609 / 552 | 131 |
  | 잠실 (10130, 5680) | 296 | 748 / 452 / 296 | 104 |

  - 개포 1,602는 옛 상한 1600을 넘는 실제 장면 → 상한 조정이 필요했음을 확인.

### ② 겹침 0
| 단계 | 건물 | 캐노피 | 바이트 |
|---|---:|---:|---|
| 처음(A5ak) | 7 | 2 | |
| 길이 1/4 지점 rect4 추가 | 0 | 1 | |
| 같은 rect를 옆 ±2.5m로 넓힘 | 0 | **0** | 같은 바이트 |

- 남은 1건은 V자 동(c_8_4)의 오목부: 선이 맞은편 변 캐노피(변 앞 ≤ 2.4m) 옆에 있었음.
- 버린 시도
  - 선이 자기 변 길이 안(0 < t + e < L): 이 1건이 변 안쪽이라 못 잡음, +8B
  - 자기 동 모든 변에서 2.5m+(segD): 확실하나 +42B로 가드 초과

### ③ 높이,경사
- 상자 높이 0.1 → 0.03m(윗면 = 7점 최고점 +2cm, 밑면 −1cm). 경사 한계 0.1 → 0.05m.
- 선 수 43,917 → 30,779(−30%). 대부분 경사 한계 탓이며, 잠실 컷처럼 줄 사이 빈 칸이 생김.
- 지면 대비(선마다 10점 표본)
  - 밑면이 2cm+ 뜬 선 8,940(29%), 5cm+ 85
  - 윗면이 묻힌 점이 있는 선 86
  - 극단값: 묻힘 0.08m, 윗면이 지면보다 0.16m 높음
- 원인: 높이를 최고점에 맞추고 상자가 3cm라 낮은 쪽에 최대 4cm 틈. 밑면을 최저점까지 늘리면 틈은 0이나 옆면이 다시 보임(약 +6B).
- **GPU 컷**(`.agent-shots/a5al/cmp-*.png`, 왼쪽 HEAD, 가운데 A5ak 10cm, 오른쪽 A5al 3cm, 같은 시점): 상계,잠실에서 연석 같던 선이 칠한 선처럼 얇아짐.

### ④ 바이트,게이트
- vite 실측 totalJS 383,961B = HEAD(fecbf113, B35 포함 383,864) **+97B**, 여유 39B.
- **나머지 7종 + 아파트 외 civic**: 2,624청크 diff 0.
- **게이트**(패치 적용 상태): build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS(total 375.0KB < 가드, DC 104, 누수 0).

## A5am 출력 동일 축약 4차, 결과: −10B만(383,922 → 383,912), 목표 −150B는 출력 동일로는 불가
대상 6파일(civic,sidewalk-boards,alley-pots,projecting-signs,wall-units,street-props) 중 main.js,streamer.js,chunk-worker 무접촉. 기준 8652d9c4.

### 반영(git add)
| 파일 | 변경 | vite 실측 |
|---|---|---:|
| `src/sidewalk-boards.js` | `createSidewalkBoards`를 화살표 함수로, 판 함수 인라인 | −7B |
| `src/civic-props.js` | 아파트,공공 변 법선 `sg*dz/L` → `sg*uz`(±1배라 비트 동일, A5ag 때 vite 잡음으로 뺐던 후보) | −3B |

### 시도했으나 0이거나 늘어난 것
- 간판 차양 반폭 `0.54w − 0.324`를 for 초기화 변수로: 0B
- A5ae,A5ag에서 이미 잰 공용부 후보(same,needsUpdate,signature roadsOf 등): 0 또는 증가
- 소품 번들 minified 전체를 다시 읽음. 남은 반복은 이미 gzip이 압축하는 같은 문자열(좌표 배열,`Math.*`)이고, 함수 인라인,헬퍼 재사용 여지는 A19,A5o,A5s,A5ag에서 소진.

### 출력이 바뀌는(디버그 API) 후보, 리드 판단용, 미반영(vite 실측)
| 후보 | 절감 | 영향 |
|---|---:|---|
| 공용부 `stats`(sliceMsMax,rebuildMsMax,jobs) 제거 | **−74B** | `__game.<소품>.stats` 사라짐. 코드,테스트 사용처 없음, 내 스케줄러 증명 도구 `a5v-sched.mjs`가 trace에 `stats.jobs`를 씀(도구 수정 필요) |
| + api의 `cache` 노출 제거 | −77B(합) | 사용처 없음 |
| 별칭(`.units`,`.signs`,`.pots`,`.boards`,`.poles`) 제거 | −36B | 보류 중(리드 결정) |
- 셋을 다 넣으면 이번 −10B와 합쳐 약 −123B. −150B에는 여전히 못 미침.

### 증명
- **배치 해시**
  - `.agent-shots/a5ag-place.mjs all`(a5z0 = HEAD 8652d9c4): 2,624청크 × 8종 diff 0
  - `.agent-shots/a5am-place.mjs all`(civic을 아파트 가림 없이 비교, 법선 변경이 아파트 캐노피 경로라 추가): civic 38,536 diff 0
- **지오메트리**(`.agent-shots/a5ag-geo.mjs`): 8종 SAME
- **스케줄러**(`.agent-shots/a5v-sched.mjs`): 3시나리오 md5 같음
- **실브라우저**(`.agent-shots/a5af/count.py`, HEAD 빌드 대 최종 빌드): 3지점 전 항목,DC 같음. (−1033, −23)은 늘 흔들리는 지점이라 ±1~2(양방향).
- **게이트**: build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS(total 374.9KB, DC 104, 누수 0)
- **여유**: 384,000 − 383,912 = **88B**. A5al 주차선(+97B)은 여전히 9B 부족. stats 제거(−74B)를 넣으면 들어감.

## A5an 소품 공용 API stats,cache 제거(리드 승인, DECISIONS) + A5al 주차 구획선 합본
기준 47fc90f5. main.js,streamer.js,chunk-worker 무접촉.

### 변경(전체 staged)
- **`src/street-props.js`**: 반환 api에서 `stats`(sliceMsMax,rebuildMsMax,jobs)와 `cache` 노출을 없앰.
  - 측정용 `performance.now()` 두 곳(t0,T0)과 `stats.jobs++`도 함께 삭제. job 선택은 const 하나로 합침.
  - 내부 `cache` Map은 그대로(청크 캐시 동작 불변). 별칭은 유지.
  - 사용처 재확인: src,tests,scripts에서 소품 `.stats`,`.cache`를 읽는 곳 없음(남은 `.stats` 사용은 streamer,traffic,landmarks,manifest의 별개 API).
- **`src/civic-props.js`**: `.agent-shots/a5al-integrate.patch` 적용(3-way, 충돌 없음). 단지 주차 구획선 3cm, maxCount 1600 → 4800. A5am의 법선 `sg*uz`는 유지.
- **`.agent-shots/a5v-sched.mjs`**(도구, .gitignore 대상이라 커밋 밖, 로컬 수정):
  - `m.stats.jobs` 대신 도구가 compute를 감싸 모듈별 호출 수를 셈.
  - 세는 시점이 바뀌어(일감 생성 → compute 진입) 해시 값이 A5an 이전 기록과 다름. 증명은 같은 도구로 HEAD,새 파일을 비교.

### 바이트(vite 실측, gzip 합)
| 단계 | totalJS | 여유 |
|---|---:|---:|
| 47fc90f5 | 383,912 | 88 |
| stats,cache 제거 | 383,824 | 176(**−88B**, 예상 −77B) |
| + A5al 주차선 | **383,919** | **81** |

### 증명
- **스케줄러**(수정 도구, 47fc90f5 street-props 대 새 파일): 3시나리오 출력 md5 같음 `b2eb23a8…`. 시간 분할,공용 3ms 마감,차례표 불변.
- **배치**(`a5am-place.mjs all`, a5z0 = 47fc90f5): 2,624청크 중 7종 diff 0.
  - civic만 38,536 → 69,315(+30,779 = A5al 구획선 수와 정확히 같음 → 기존 항목 유실 없음). 다른 청크는 1,053개(구획선이 있는 청크).
- **지오메트리**(`a5ag-geo`): 7종 SAME. civic DIFF는 maxCount 4800(인스턴스 버퍼 크기) 때문.
- **실브라우저**(A5am 최종 빌드 대 합본):
  - civic만 늘어남: (0,0) 57→66, (−8250, 8750) 146→202, (−1033,−23) 126→146. (1180,−742)는 전 항목 같음.
  - 다른 종은 같음. (−1033,−23)의 ±1은 늘 흔들리는 지점.
- **게이트**: build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS(total 374.9KB, DC 104, 누수 0).

## A5ao 독립 리뷰 87a09509..e99e97de (정확성만, 코드 변경 없음)
범위: fecbf113 B35(워커 필로티), 63773b38 C33b(main.js 한옥 착지 수집 + 워커 coll `gw`), 8652d9c4/e99e97de A5al,A5an(**자기 리뷰**, 내가 쓴 코드), 47fc90f5 A5am(자기, 출력 동일 증명 완료라 생략).
결론: **important 0**, nit 4(B35 2, A5al 1, 기존 1).

### B35 필로티 후퇴면, `src/chunk-worker.js`
확인해서 문제없는 것:
- `tri()`가 법선과 외적을 비교해 감기 방향을 스스로 고침(`chunk-worker.js:174`) → 후퇴면,측면의 법선(+u/−u, 바깥 n) 방향 선택만 맞으면 됨. a쪽 측면 +u, e쪽 −u 맞음.
- `j = c & 1 && …every(…) && PILOTI_D`: 짝수 칸 0, 실패 false → `-j` = −0, `j ? facadeTop : y` 모두 의도대로.
- 직각 모서리: 모서리 기둥 폭 = 후퇴 깊이(0.8)라 이웃 변 후퇴 띠끼리 겹치지 않음. 둔각도 안 겹침.
- 후퇴면,측면이 facadeTop까지 서도 바깥 외벽(지면+2.6m 위),지붕판이 가려 밖에서 안 보임. `pil`은 `ao` 안에서만 참이라 `aoY − pil*.6` 경로는 필로티 면에 한정.

- **nit B35-1, 예각(약 45°~90°) 모서리 "지느러미" 잔존** `chunk-worker.js:666-668`
  - 대체 조건은 "후퇴 모서리가 풋프린트 밖"뿐. 내각 45°~90°이면 후퇴 모서리 (a, −0.8)가 풋프린트 안이라 통과함.
  - 그런데 그 점이 이웃 변 후퇴 띠(이웃 변에서 0.8m 안, 기둥 0.8m 너머) 안에 들어감. 예: 내각 60°에서 (0.8, 0.8)은 이웃 변까지 0.29m, 이웃 변 축 투영 1.09m ≥ 0.8.
  - → 한 변의 후퇴면,측면이 이웃 변의 빈 칸 안을 가로지름. 주석이 막는다고 한 지느러미가 예각 쪽에서 다시 생김. 어두운 면끼리라 눈에 덜 띔.
  - 수정안: 후퇴 모서리 판정을 `pointInPoly` 대신 "모든 변에서 ≥ PILOTI_D"(rooftop의 insideWithMargin 같은 꼴)로.
- **nit B35-2, 보 띠에 유리가 비칠 수 있음(주석 근거 오류)** `chunk-worker.js:648`
  - 주석: "외벽 텍스처 v 0.81~1 = 창 위 벽". `windowTexture`(`streamer.js:192`, 128px, flipY) 유리는 y 30~92px → v 0.28~0.77, 그 위 무창은 v > 0.77.
  - 보 아랫단 v = 2.6/floorA. k=2 floorA = facadeH/round(facadeH/3.1)이고, h 9~20m(행 3~5)에서 최대 약 3.62/3.49/3.41m.
  - floorA > 2.6/0.77 ≈ 3.38m이면 보 아래쪽 최대 약 0.16m(floorA 3.62)에 1층 행 유리 윗단이 띠로 보임. 셰이더(`streamer.js:326/339`)가 창을 덮어쓰는지는 미확인, 실제 화면 확인 필요.
  - 수정안: 보 아랫단을 `gc + 0.77*floorA` 이상으로, 또는 보 면만 무창 텍셀(0.06).
- 참고(문제 아님): 충돌체는 풋프린트 그대로라 후퇴 칸 안으로 못 걸어 들어감(커밋에 "대상 판정 불변"으로 명시).

### C33b 한옥 착지 수집, `src/main.js:755-768`, `src/chunk-worker.js:815`
확인해서 문제없는 것:
- 워커 `gw`(`chunk-worker.js:713`)는 같은 건물 루프의 지역 변수. Near coll에만 실림. 기와 건물은 `hipRise = gB*.6`,`ridge`가 설정되어(`:787-797`) `roofAt`→`slopeTop` 경사 착지 → `lastRoof` = 그 건물 항목. 걷기(`:829`),낙하산(`:799`) 두 착지 경로 모두 `tankCheck` 호출.
- 키 분리(`seoulworld.giwa.v1` / tanks),저장소 지연 로드(`stores[K] ||=`),`loadStore` 타입 검사 정상. 물탱크는 평지붕에만 있어 `gw`와 겹치지 않음. 제거된 전역 `tanks`를 쓰는 다른 곳 없음(grep).
- coll 항목에 필드 하나 추가는 지오메트리,소품 서명(`byChunk` 배열 동일성 비교)에 영향 없음.
- **nit 기존-1(FUN-07부터, C33b가 한옥에도 물려받음)** `main.js:765-767`: 500개 상한에서 `shift()` 뒤 길이가 늘 500 → 501번째부터 새 지붕마다 "500개 돌파! 🎉" 토스트가 반복되고 개수가 더 오르지 않음. 한옥은 Near 기와 판정 건물 수상 500 도달이 드묾 → 기록만.
- 물탱크 10단위 토스트 문구가 "🛢️🎉 물탱크 N개 돌파!" → "🛢️ 물탱크 N개 돌파! 🎉"로 바뀜(의도된 공용화로 봄, 정확성 무관).

### A5al 주차 구획선, `src/civic-props.js:63` (자기 리뷰)
확인: `R[8],R[9]` = rect4 다섯째 점(중심), Y 표본 [0,2,4,6,8,14,16] = 모서리 4,중심,길이 양끝. 크기 [0.12, 0.03, 5]에 yaw = atan2(−uz, ux) → 폭 0.12가 변 방향, 길이 5가 법선 방향 맞음. 중심이 벽에서 1.2 + 4.8 = 6m → 3.5~8.5m(주석과 같음). 캐노피 if 안이라 캐노피가 놓인 칸에만.
- **nit A5al-1, 이웃 현관 칸끼리 구획선 중복,어긋남(PLAUSIBLE, 해석상)**
  - 칸 간격 m = L/round(L/24)인데 선은 칸 중심 ±10m(폭 20m).
  - m < 20(L 36~40m → m 18~20)이면 두 칸의 선 묶음이 겹쳐 0.5~2m 간격 이중선이 생김(예: m=18이면 +7.5/+8, +10/+10.5).
  - m = 20(L = 20,40,60m 근처)이면 끝 선이 정확히 같은 자리에 두 번(같은 높이면 같은 인스턴스 두 개).
  - 측정은 안 함(조건은 위 L 범위의 북향 20m+ 장변 + 양 칸 캐노피 성공).
  - 수정안: 선 범위를 ±min(10, m/2 − 0.1)로, 또는 e를 칸마다 [−m/2, m/2)로.

### A5an stats,cache 제거, `src/street-props.js` (자기 리뷰)
- `job` 선택이 `hit.job`이 유효하면 재사용, 아니면 `chunkJob`, 원래와 같음. 지운 `t0`,`T0`는 stats 계산 외 사용처 없음(빌드,스케줄러 해시 동일로 확인). 내부 `cache` Map,청크 축출,dispose의 `cache.clear()`는 그대로.
- src,tests,scripts에서 소품 `.stats`,`.cache` 소비처 없음. 이상 없음.

## A5ap A5al nit 수정, 이웃 진입 칸 구획선 겹침 0
`src/civic-props.js` 구획선 루프에 `if (Math.abs(e) <= m / 2 - 1.25)`를 넣음(m = 그 변의 현관 칸 간격).

### 판단: 리드 안(m/2 − 0.1) 대신 m/2 − 1.25
- m/2 − 0.1은 같은 자리 중복(9쌍)은 없애지만, 이웃 칸 끝 선끼리 0.2~2.4m로 붙는 쌍이 **418건** 남음. 남은 쌍은 모두 같은 줄(법선 방향 차 < 0.05m)이라 같은 변의 이웃 칸끼리임.
  - 이유: e는 2.5m 배수라 m이 20.2~22.4m일 때 양쪽 끝 선이 모두 남음. 예: m = 20.5 → ±10이 남아 0.5m 간격.
- m/2 − 1.25: 두 칸 끝 선 간격이 m − 2,(m/2 − 1.25) ≥ 2.5m(한 칸 이상) → 이중선 0.
  - 대가: m이 2.5의 배수에 가깝지 않으면 칸 경계에 2.5~5m 빈 칸(통로처럼 보임). 칸 하나뿐인 변(L 20~36m, m = L)도 끝 선이 줄 수 있음(L=20 → 9줄 → 7줄).

### 측정(`.agent-shots/a5ap-place.mjs all`, a5ak-place 사본 + 같은 방향,중심 2.4m 미만 쌍 집계, a5z0 = HEAD 627d0375)
| | 구획선 | 2.4m 미만 쌍 | 같은 자리 | 도로,건물,캐노피 겹침 | 0.05m 넘게 뜸 |
|---|---:|---:|---:|---:|---:|
| HEAD(±10) | 30,779 | 901 | 9 | 0,0,0 | 85 |
| m/2 − 0.1(리드 안, 시험) | 29,971 | 419(같은 줄 418) | 0 | 0,0,0 | 82 |
| **m/2 − 1.25(반영)** | **27,898** | **0** | **0** | 0,0,0 | 75 |
- 다른 소품 7종과 civic 비구획선(캐노피,첨탑,게양대 38,536): 2,624청크 diff 0.

### 실브라우저,바이트,게이트
- **실브라우저**(`a5af/count.py`, A5an 빌드 대 이번): (−8250, 8750) civic 202 → 199. 나머지 3지점 전 항목 같음.
- **totalJS**: 383,919 → **383,932(+13B)**, 여유 **68B**. 시험한 다른 표기 `e*e < (m/2-.1)**2`는 +4B 더 커서 버림.
- **게이트**: build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS(374.9KB, DC 104, 누수 0).

## A5aq main 병합 현황 재측정(측정만, 코드,가드 무변경)
기준: 통합본 bbd0a41c, origin/main **d15235da**(2026-12-08 fetch).
임시 트리는 스크래치 worktree 2개(병합본 `--no-commit`, 순수 main)이고 측정 뒤 제거. 커밋,push 없음.
부작용 하나: git rerere가 충돌 preimage 2건을 공용 `.git/rr-cache`에 기록함(내용 무해, 다음 같은 충돌 때 자동 해결 제안에 쓰임).

### 1. 병합 상태
- main은 e3beb953 뒤 **39커밋**, 통합본은 117커밋 앞섬 → **이제 fast-forward 불가**(A5t 때와 다름). 병합 커밋 필요.
- **텍스트 충돌 2파일 38덩어리**:
  - `src/chunk-worker.js` 36덩어리
  - `src/streamer.js` 2덩어리(FUN-10 `b.ledge`와 A12 `b.in` 조건, 둘 다 넣으면 됨)
  - 나머지(main.js,audit 등)는 자동 병합.
- 워커 충돌의 원인:
  - main R08(f0b3f612, +252/−386)이 우리 A5 축약과 **같은 공용 함수들을 다르게 줄임**: 지형 보간 `bil`↔`triH`, 한강 `hanAt`↔`hitHan`, 25m 격자 `grid25`↔`addGrid/gKey`, `segDist`, 바운딩 구, pack, 메시지 처리.
  - 도로 쪽 기능 변경: 보도 리본 이동, 교차로 판정 재작성, `street/mainSt` 색인 → `onRoad(x,z,pad,cls)`.
  - 건물부(22~26)는 양쪽 기능이 섞임: FUN-06 `win`, FUN-10 `lb/lt` 디딤판, FUN-11 `pil`, 우리 `k*gw`,B14 등.
- **마커 밖 의미 충돌 4건**(측정용 해결에서 발견):
  1. `insideWithMargin` 꼬리를 우리 쪽 `return pointInPoly(...)`로 두면 main의 `pointInPoly = (…) => insideWithMargin(…, 0)`과 서로 불러 **무한 재귀**(전 청크 Maximum call stack) → main 형태 `return inside`로.
  2. 우리 쪽이 지운 `const _gc = [0,0,0]`을 main 지형 코드가 씀 → 지형 타일 전부 `_gc is not defined` → 스트리밍이 끝나지 않음(perf 'Streaming did not settle') → 되살림.
  3. 상가 띠의 `mainSt/street`가 main에서 없어짐 → `onRoad(…, 3/4)` 별칭.
  4. `hanAt` → `inHanWater/bridgeSurfaceAt` 별칭.
- 측정용 해결 규칙(정식 해결 아님):
  - 공용,지형,도로 덩어리는 main 쪽, 건물 덩어리는 양쪽 합침, 위 4건 보정.
  - 결과 파일: `.agent-shots/a5aq/chunk-worker.merged-measure.js`, `streamer.merged-measure.js`.
- **병합 회귀(important, 정식 병합 때 처리 필요)**:
  - FUN-10이 발코니 디딤판 충돌체(`ledge`, 4점 pts, k 없음)를 같은 `coll`에 넣음. 우리 소품 필터(`street-props.js` k(): `!tank && bx === undefined && pts.length >= 6`)를 통과해 **건물로 취급**됨.
  - 실브라우저(HEAD 대 병합본) civic 감소: (−8250, 8750) 199→67, (−1033,−23) 146→97, (0,0) 66→60, (1180,−742) 49→46.
    - 캐노피 판 rect4가 디딤판에 걸려 생략되고, 캐노피 if 안의 주차선도 같이 빠지는 것으로 추정(원인 미확정).
  - 같은 지점에서 실외기 1,703→1,680, 화분 −1~5, 입간판 +1.
  - 수정안: k(),bAt 건물 목록에 `!b.ledge` 추가(소품 공용부, 수 B).
  - 우리 워커 검사 도구(`tests/worker-geometry-check.mjs`)도 같은 이유로 main에선 inBuilding 7.4M로 폭주 → `!c.ledge` 필터 필요(스크래치 사본에서만 넣고 측정).

### 2. 측정(스크래치)
| 항목 | 순수 main d15235da | 통합본 HEAD bbd0a41c | **병합본(측정용 해결)** | 가드(main 현재 / 원래) |
|---|---:|---:|---:|---:|
| totalJS gzip | 395,700B (386.4KB) | 383,932B (374.9KB) | **405,298B (395.8KB)** | 390KB 임시 / 375KB |
| 워커 gzip | 15,436B (15.1KB) | 15,182B (14.8KB) | **16,024B (15.6KB)** | 16KB 임시 / 15KB |
| bootJS / lazy | 213.2 / 173.2KB | 208.6 / 166.3KB | 212.1 / 183.7KB | boot < 300KB |
| index(entry) | 41.8KB |, | 40.7KB | < 60KB |
| 부트 데이터 | 1,043.9KB | 1,242.0KB | 1,242.0KB | |
| DC | 107 | 104 | 107 | < 120 |
| 삼각형 | 1,406,359 | 1,642,241 | 1,569,759 | |
| zero-hitch geo/tex | 157/50 | 163/52 | 166/54(누수 0) | |
| HLOD 블록 / streamedKB | 13,291 / 439.6 | 21,745 / 604.6 | 21,745 / 439.6 | |
| audit 겹침,도로 위(비교량) |, | 0,0 | 0,0 | 0 |
| 워커 검사 유형 총계(ledge 제외) | 기준선과 같음(inBuilding 6,667,lowOverRoad 1,138) | inBuilding 17,lowOverRoad 0 | **HEAD와 같음**(17,0, 오류 0) | 늘어난 유형 0 |
| perf | PASS | PASS | totalJS 단언만 실패. 그 단언을 로그로 바꾼 스크래치 사본(`a5aq/perf-budget-aq.mjs`)으로 **나머지 전 항목 PASS** | |
- 병합본 지형 타일 출력 = main과 같음(120타일 md5 `357c0ffa…`, `a5aq/terrain-hash.mjs`).
- 순수 main도 이미 원래 가드 밖: totalJS 375KB +11,700B(11.4KB), 워커 15KB +76B.
- 병합으로 더해지는 몫: totalJS +9,598B(병합본 − main), 워커 +588B.
- 부트 데이터,HLOD 블록은 병합본이 통합본 청크 데이터를 씀.

### 3. BLOCKED 선택지별 수치(병합본 기준)
| 선택지 | 병합본 totalJS | 390KB 임시 가드 | 375KB 원래 가드 | 비고 |
|---|---:|---|---|---|
| 현재(아무것도 안 함) | 405,298B (395.8KB) | **−5,938B 실패** | −21,298B 실패 | |
| ① 가드 상향 | 405,298B | 396KB면 여유 206B, **400KB면 여유 4,302B** |, | 워커도 16KB 임시 유지 필요(여유 360B). 15KB 복귀 시 −664B |
| ② 소품 지연 청크 제외(별도 예산) | 394,285B (385.0KB) | 여유 5,075B 통과 | −10,285B 실패 | 소품 청크 street-props-bundle 11,013B(별도 상한 안: 12KB). main의 rooftop-props 지연 청크 2,333B는 미포함 |
| ③ 교통 청크 합치기(A5ae) | 404,411B (395.0KB, −887B) | −5,051B 실패 | 실패 | tp-entry 1청크 25,495B. 단독으로는 부족 |
| ②+③ | 합친 청크라 ② 정의가 흐려짐 |, |, | ③을 하면 ②는 "교통+소품" 청크 제외로 재정의 필요 |
- 결론:
  - 390KB 임시 가드 안에 들게 하는 것은 ② 하나뿐이고, ①은 396KB 이상이면 됨.
  - 375KB 원래 가드는 어느 선택지로도 불가. main 단독이 이미 386.4KB라 JS-DIET 규모 감량이 필요.
  - ③은 −0.9KB 보조 수단.

## A5ar JS-DIET 관점, 우리 기여분 기능별 "서울다움 대비 바이트" 순위,제거 후보(측정만, 코드 변경 없음)

### 방법
- 스크래치 worktree(HEAD d487d6d8)에서 기능 하나씩 끄고 실제 vite 빌드, gzip(레벨 6) 합 차이를 잼(`ar-run.py`, 28변형, 측정 뒤 worktree 제거).
- 끄는 방법:
  - 소품 모듈: 번들 목록 `ALL`에서 뺌.
  - 하위 기능: 조건을 `0`으로 바꿔 압축기가 죽은 코드를 지우게 함.
  - 워커 기능: 플래그를 `0`으로.
- 하위 기능 값은 "그 분기만" 뺀 값이라 공용 지오메트리,헬퍼가 남음 → 완전 제거 시 조금 더 줄어듦(예: 방범창 지오메트리 12판은 남음).
- 기준선: 병합본에서 우리 몫이 가장 큰 덩어리는 소품 지연 청크 10,958B(+ 메인 쪽 로더 몇십 B)이고, 워커,main.js 증분은 기능별로 수십~수백 B.
- **서울다움(1~5)은 판단값이고 이 트리 안 자료로만 매김**:
  - B6 기준(보이는 거리,동수,화면 크기, `docs/ralph/agents/feat-bldg-civic.md`의 B6,B9,B11,B13 보고)
  - 모듈 반경(코드: 동 번호 700m, 캐노피/첨탑 850m, 옥상,골목 화분 450m, 전봇대 320m, 간판,입간판 260m, 실외기 170m)
  - 배치 수(아래 손실 열)
  - 이 트리 `.agent-shots/` 컷(a5h,a5i,a5w,a5x,a5z,a5af,a5aj,a5al)
  - 서울 고유성: 다른 도시에도 흔한 요소면 −1
  - 다른 워크트리(bldg-civic,bldg-commercial,bldg-house) 컷은 **경로만 인용, 열어 보지 않음**.
- **가치/100B = 서울다움 × 100 / 바이트.**
- 손실(배치 수):
  - 전 청크 수: a5ap-place(2,624청크).
  - 실브라우저 4지점(0,0 / −8250,8750 / 1180,−742 / −1033,−23): count.py(HEAD 빌드).

### 기능별 표(가치/100B 낮은 순 = 위쪽부터 제거 후보)
| 순위(낮음→) | 기능 | totalJS 차이 | 서울다움 | 가치/100B | 제거 시 손실(전 청크 / 4지점) | 효과 컷 |
|---:|---|---:|---:|---:|---|---|
| 1 | 전봇대 모듈 전체(전선 포함) | −1,596B | 5 | 0.31 | 전봇대 128,050, 4지점 56~75개, 전선 5~22 | bldg-civic `t59-gwanak-eye.png`,`t59b-dongdaemun-eye.png` |
| 2 | 소품 공용부(전체 지연 청크) | −10,756B |, |, | 소품 8종 전부 |, |
| 3 | 아파트 측벽 'NNN동'(B13, 실제 번호 아님) | −702B | 3 | 0.43 | 52,112, 4지점 0/164/0/56 | bldg-civic `b13-nowon-eye.png`,`b13-jamsil-air.png` |
| 4 | 옥상 화분,대야,평상(A5h, 크라운 제외) | −398B | 2 | 0.50 | 옥상 소품 243,834 중 대부분, 4지점 92/1,041/124/153(크라운 포함) | `.agent-shots/a5h-air1.png`,`a5h-air2.png`(이 트리, 공중에서 점 크기) |
| 5 | 골목 화분,고무 대야(B9) | −595B | 3 | 0.50 | 46,528, 4지점 28/136/67/42 | bldg-civic `b9-gwanak-eye.png`,`b9-dongdaemun-eye.png`(경로만) |
| 6 | 실외기(B8, 방범창 제외 ≈ 모듈 −628) | −689B(모듈) | 4 | 0.58 | 실외기 4지점 54/1,102/596/400 | bldg-civic audit-01~04-villa |
| 7 | 돌출 간판 모듈 전체 | −866B | 5 | 0.58 | 325,086, 4지점 117/744/762/439 | bldg-commercial `sign1~5.png` |
| 8 | 교회 첨탑(탑,십자가,충돌) | −221B | 4 | 1.81 | 약 920동 | `.agent-shots/a5i-spire.png` |
| 9 | civic 학교,공공 현관 캐노피 + 게양대 | −141B(게양대 −76 포함) | 1.5 | 1.06 | 약 2,163 + 744동, 근접에서만 | `.agent-shots/a5i-school6.png`,`a5i-civic9.png` |
| 10 | 파라펫(워커 C) | −244B | 3 | 1.23 | 135,258동, 3~5층 윗선 | bldg-house `para1~3.png` |
| 11 | A형 입간판(B11) | −240B | 3 | 1.25 | 61,315, 4지점 34/67/78/51 | bldg-civic `b11-jongno-eye.png` |
| 12 | 아파트 현관 캐노피(B23, 주차선 제외 ≈ −120) | −120B | 2 | 1.67 | 북향 장변 현관 | `.agent-shots/a5z/cmp-nowon-north-canopy.png` |
| 13 | 상가 칸 차양(B32) | −149B | 3 | 2.0 | 상가 칸 일부 | `.agent-shots/a5aj/cmp-jongno-*.png` |
| 14 | 공장 셔터(T58) | −76B | 2 | 2.6 | 2,508동 | bldg-civic `audit-10-fac-eye.png` |
| 15 | 단지 주차 구획선(A5al) | −116B | 3 | 2.6 | 27,898줄 | `.agent-shots/a5al/cmp-sanggye-*.png` |
| 16 | 창 간판(A5w) | −169B | 4 | 2.4 | 상가 2,3층 | `.agent-shots/a5w/cmp-*.png` |
| 17 | 한옥 기와지붕(C25/26) + 밟기 수집(C33b) | −117 + −33B | 4 | 2.7 | 기와 한옥 판정 건물 | (C25 보고 컷) |
| 18 | 고층 크라운(A18) | −87B | 3 | 3.4 | k=1 60m+ | bldg-commercial `a18/cmp-*.png` |
| 19 | 간판 야간 lightMap(B29) | −52B | 2 | 3.8 | 밤에만 |, |
| 20 | 방범창(A5af, 조건만) | −61B | 3 | 4.9 | 4지점 3/601/8/59 | `.agent-shots/a5af/cmp-*.png` |
| 21 | 전선(T59b, 전봇대 중) | −320B | 5 | 1.6 | 처진 전선 | `t59b-*` |
| 22 | 유리 타워 석재 띠(A5x) | −21B | 2 | 9.5 | 유리 h≥20 | `.agent-shots/a5x/cmp-07-gangnam-office.png` |
| 23 | 녹색 우레탄 옥상(C16) | −27B | 4 | 14.8 | 저층 주거 약 66% |, |
| 24 | 필로티 후퇴면(B35) | −20B | 3 | 15 | 필로티 다세대 |, |
- civic 모듈 전체 −1,119B 중: 첨탑 221, 아파트 캐노피+주차선 236, 학교 캐노피+게양대 141, 나머지 약 520B는 모듈 공용(배치 틀,첨탑 충돌체 연결,지오메트리).
- 옥상 모듈 −724B 중: 화분,평상 398, 크라운 87, 나머지 약 240B는 공용(건물 해시,`buildGeometry`는 civic도 씀).

### 제거,축소 후보 상위 5(바이트 큰 것 중 가치/100B 낮은 순)
| | 후보 | 절감 | 손실,판단 |
|---|---|---:|---|
| 1 | **옥상 화분,대야,평상**(크라운은 남김) | 약 −400B | 공중,언덕에서만 점 크기, 거리 높이에선 안 보임. 같은 자리 워커 물탱크,옥탑방이 옥상 인상을 이미 줌 |
| 2 | **아파트 'NNN동'** | 약 −700B | 반경 700m로 단지 원경까지 보여 인상은 강하나 실제 번호가 아니라 오해 소지(추정 표기). 캔버스 텍스처,morph 1종 함께 사라짐. 중간안: 남기되 저사양 끔(바이트 이득 없음) |
| 3 | **골목 화분,고무 대야** | 약 −600B | 1m 안팎 지면 소품(alley-pots.js 지오메트리)이고 4지점 28~136개로 전봇대,간판보다 적음. B13 보고 표의 B9 비용 1,872~4,752개,0.14MB(`feat-bldg-civic.md:554`). 서울 골목다움은 있으나 화면 기여가 작음 |
| 4 | **학교,공공 캐노피 + 국기 게양대** | 약 −140B | 현관 근접에서만, 게양대는 0.15m 기둥. 첨탑,아파트 캐노피는 남김 |
| 5 | **A형 입간판** | 약 −240B | 상가 앞 근거리 소품. 간판,차양이 상가 인상을 이미 담당 |
- **상위 5 합 약 −2.1KB**: 병합본 390KB 임시 가드 초과 5,938B의 약 1/3. 단독으로는 부족 → ②(소품 청크 별도 예산)나 ①과 함께 써야 함.
- 순위 1인 전봇대(가치/100B 최저)는 서울다움 5라 제거 후보에서 뺌. 줄이려면 배치 검사 간소화 같은 출력 변경 축소가 필요(바이트 미측정).
- 남기기 권장: 돌출 간판,실외기,전봇대/전선(서울 거리 인상의 핵심)과 값싼 워커 항목(C16,B35,A5x,방범창,크라운).

## A5as 독립 리뷰, B36 42ffd4df(필로티 예각,보 아래 유리 띠, 워커 +11B), 정확성만
결론: **important 0, nit 3.**

### 확인해서 문제없는 것
- `insideWithMargin(P, n, x, z, m)` 인자 순서,의미 맞음(`chunk-worker.js:278`). `n`은 건물 루프의 꼭짓점 수(`:526`), 이 블록에서 가려지지 않음.
  - 후퇴점은 자기 변에서 정확히 0.8m라 0.7 여유에 걸리지 않음. 같은 직선 위로 쪼개진 이웃 변도 거리 ≥ 0.8.
  - 직각 모서리 (0.8, 0.8)는 이웃 변까지 0.8 → 통과. 둔각은 더 멂.
  - 오목(270°) 모서리는 두 후퇴면이 한 점에서 만나기만 해 겹치지 않음.
  - 남는 지느러미 상한 = 이웃 변 후퇴 띠(깊이 0.8) 안으로 최대 0.8 − 0.7 = **0.1m**(해석값). 커밋의 "7cm 미만" 실측과 모순 없음.
- 보 밑 `y = gc + max(2.6, 0.77,floorA)`(`:648`):
  - `windowTexture`(`streamer.js:192`, 128px,flipY) 유리 y 30~92px = v 0.281~0.766 → 0.77은 유리 위끝 바로 위.
  - 야간 발광 맵 창(y 32~88px = v 0.31~0.75)도 아래.
  - floorA 최대(k=2, 행 3에서 약 3.62m)여도 0.77,3.62 = 2.79m < aoY 3.2m → `ao` 조건(aoY < facadeTop − 0.5) 안에서 보 높이 > 0 유지.
  - A5ao에서 미확인으로 남겼던 셰이더 덮어쓰기: 시차 실내 셰이더(`applyParallaxInterior`, `:298`)는 `mats.glass`에만 적용(`:987`)되고, 필로티는 비유리(`!glass`) 외벽 재질이라 해당 없음 → 해소.
- 기둥,평면 칸(`j ? facadeTop : y`)과 위 외벽 A2/B2가 같은 y를 써 틈 없음. A5af 방범창 받침(지면+2.9m까지)은 새 보 밑(≤2.79m)보다 위라 여전히 보 속.

### nit
1. **주석 낡음** `chunk-worker.js:648`, `:661`
   - :648 줄 끝에 B35 원문 "외벽 텍스처 v 0.81~1 = 창 위 벽"이 남음(실제 유리 위끝 0.766, B36이 고친 근거와 모순).
   - :661 "기둥,평면 칸은 보 밑(지면+2.6m)까지"도 이제 max(2.6, 0.77,floorA).
2. **텍스처 필터 여유가 얇음** `:648`
   - 0.77 − 0.766 = v 0.0044 = mip0에서 약 0.56텍셀. 쌍선형,밉맵(멀수록 텍셀이 커짐, anisotropy 8)에서는 유리 윗단 색이 보 밑 몇 cm에 번질 수 있음(멀리서 옅은 어두운 선).
   - 0.78~0.79면 1~3텍셀 여유(보 시작이 최대 약 7cm 올라감, +0B). 화면 미확인.
3. **(B35부터, 미해결) 후퇴면 가운데 경로 미검사** `:666`: 두 후퇴 모서리만 여유 검사. 그 사이 후퇴선이 오목 꼭짓점 근처를 지나며 다른 변에 0.7m 넘게 가까워지는 경우는 안 봄. 칸 폭 ≤ 약 8m라 드묾 → 기록만.

## A5at 독립 리뷰, A23+A22 ebea2997(정확성만)
결론: **important 1(A22), nit 3. A23 축약은 원래 동작과 같음, 560m 경계 처리 맞음.**

### A23 출력 동일 여부, 같음
- 워커 상수 인라인(`SHOP_H` 4.2, `PILOTI_D` .8, `BALC_OUT` .2, `ROOFTOP_TANK_P` .7): 모든 사용처가 같은 리터럴로 바뀜. 남은 참조 없음(빌드 OK).
- `streamer.js:783` 충돌:
  - `b.ridge && y > slopeTop(…)` → `y > slopeTop(…)`. ridge 없으면 `slopeTop = b.top`(`:740`)이고 앞의 `y > b.top`에서 이미 걸러짐 → 같음.
  - y 생략(undefined) 호출도 양쪽 다 false.
- `streamer.js:785`,`:834`: 교차 판정을 `pointInPoly`(`:117`)로. 같은 식,같은 꼭짓점 순서(j = n−1부터),같은 비교 → 비트 같음.
  - `:785`는 루프 안 토글을 빼고 루프 전에 한 번 계산. 루프의 나머지(최근접 변)는 inside에 의존하지 않음.
- `streamer.js:912-938` HLOD: `minIdx/maxIdx`는 `maxIdx ≥ minIdx`(하나라도 바뀜) 판정에만 쓰였고, 갱신 위치(`continue` 뒤, 실제로 바뀐 블록만)가 `ch = true`와 같음 → 같음.
- `street-props.js` 서명:
  - `signature()`는 호출마다 새 배열 → `push(nr)`가 캐시된 서명을 바꾸지 않음.
  - far 없는 레이어는 undefined가 붙어 서명끼리 비교 결과 불변.
  - 인덱스 18,19,slice(1, 37)(3×3 공용 입력 키)는 nr보다 앞이라 영향 없음.
  - 검증: `a5at-place.mjs`(a5z0 = HEAD) 7종 + civic 비교 diff 0(nr 없는 기본 ctx).

### 560m 경계, 맞음
- 담 표시 반경 200m(항목 r)이고, 청크 안 어느 점이든 청크 중심에서 ≤ 250√2 = 353.6m → 플레이어 200m 안 담이 있는 청크는 중심 거리 ≤ 553.6m < 560(여유 6.4m).
- nr 판정과 200m 거르기가 같은 재배치 위치(x, z)를 씀 → 한 번의 재배치 안에서 어긋나지 않음.
- 저사양(반경 520m)도 담 200m < 520.
- nr이 바뀌는 청크는 civic 청크 전체(캐노피,주차선 포함)를 다시 계산. 결과는 같고 시간 분할 일감만 늘어남(정확성 문제 아님).

### important
1. **담장이 현관 캐노피 밑을 지나 입구를 막음**, `civic-props.js:64-72`
   - 담 선은 변 바깥 1.5m. 아파트 캐노피 판(벽 앞 0.05~2.35m, 북향 길쪽 변)과 학교 캐노피 판(벽 앞 0.05~3.05m, 같은 f 판정 변) 바로 밑이고, `free()`는 길,건물만 보고 캐노피는 안 봄.
   - 측정(`a5at-place.mjs`, nr 참): 담 조각 **68,464개 중 5,931개(8.7%)**가 캐노피 평면 안(아파트 2,452, 학교 3,479).
   - 높이로는 안 부딪힘(담 윗면 지면+1.5m, 캐노피 밑면 ≥ +2.2m)이지만, 현관 바로 앞을 1.5m 담이 가로막아 "출입구 앞 담"으로 보임. 커밋의 "대문 틈 없음" 단순화보다 눈에 띄는 경우(캐노피가 입구 표시라서).
   - 수정안(택1):
     - (가) 캐노피를 놓은 칸 ±(캐노피 반폭 + 0.5m)에서는 담 조각 생략.
     - (나) 아파트 캐노피 칸 위치(t = m/2 + i*m)와 학교 변(break 전 캐노피 변) 담 생략.

### nit
1. **학교(k=4) 담이 첫 캐노피 변 이후 변에서 빠짐**, `civic-props.js:64`(담), `:84`(`break`)
   - 담 계산이 변 루프 안 캐노피 판정 앞에 있음. 학교는 첫 캐노피를 놓고 `break` → 그 뒤 변(길에 면해도)은 담이 없음.
   - 아파트는 `continue`라 모든 변을 돎.
   - 의도라면 주석 필요, 아니면 담 루프를 분리.
2. **변 판정 f는 이 청크 길(own) 색인만 봄**(현관 캐노피와 같은 한계): 청크 경계에서 이웃 청크 길에 면한 변은 담이 안 생김. 기록만.
3. **civic 인스턴스 상한 4,800 여유 미확인**: 담(반경 200m 안)이 같은 메시에 더해짐. 이전 최악 추정 3,432(캐노피,주차선)에 장면 최대 담 수를 더한 측정이 커밋에 없음. 순서상 청크 루프에서 잘릴 수 있어 확인 권장(A5al과 같은 방식).

## A5au A5at important 수정, 현관 캐노피 앞 담 조각 생략 + nit1(학교 break 뒤 변 담) + nit3(civic 상한 최악 장면 실측)
`src/civic-props.js` 변 루프만 바꿈(기준 721a1036).

### 변경
- **담을 캐노피 판정 뒤로 옮김.** 변마다 놓은 캐노피를 `T = [[변 위 t, 반폭 + 0.5]]`로 기록:
  - 아파트 칸 캐노피 [t, 1.6 + 0.5], 기존 판정(free 통과 후 add)에서만.
  - 학교,업무 캐노피 [L/2, 2.5 + 0.5].
  - 담 조각 [t ± l/2]가 그 범위에 걸치면 생략(`!T.some(([c, w]) => |t − c| < w + l/2)`).
  - 같은 변 캐노피 판정을 그대로 재사용(새 검사점 없음).
- **nit1**:
  - 학교,업무(k=4,7) 첫 캐노피 뒤 `break` → 건물별 플래그 `D`(캐노피 1회).
  - 캐노피,게양대는 전과 같고, 뒤 변도 담 판정을 받음.
  - 아파트 `continue` → `else if`로 같은 흐름.

### 검증(`.agent-shots/a5at-place.mjs`, A5au에서 담끼리 겹침,상한 최악 장면 계산 추가, a5z0 = HEAD 721a1036)
| | HEAD | 수정 |
|---|---:|---:|
| 담 조각(nr 참) | 68,464 | **64,592** |
| 캐노피 평면 안 담 조각 | 5,931(아파트 2,452, 학교 3,479) | **0** |
| 담끼리 겹침 |, | **0** |
- 순변화 −3,872 = 캐노피 앞(±0.5m 여유 포함) 생략 − 학교 뒤 변 추가(따로 나눠 세지는 않음).
- 담 없는 비교(nr 없음):
  - civic 비아파트 가림 6,982, 아파트 포함 실제 ctx 66,434 모두 diff 0.
  - 캐노피,첨탑,게양대,주차선 불변, 다른 소품 7종 diff 0.
- 담 길,건물 검사는 기존 free(9점) 그대로.

### nit3 civic 상한 4,800 최악 장면(담 포함, 실측)
- 방법: 2,624청크 civic 항목(nr 참, 담 전부) 위치를 모음 → 50m 격자 플레이어 위치마다 (반경 R 안 비담 항목) + (200m 안 담)을 셈. 100m 칸 합으로 후보를 고른 뒤 상위 300곳은 항목별 정확 거리로 다시 셈.
- 결과:
  - 고사양 R 850: 최악 **1,856**(비담 1,856,담 0, (8075, 8217)).
  - 저사양 R 520: 1,153(담 22).
  - 장면 최대 담 수(200m 안, 25m 격자 상위 400곳 정확 계산): 278 at (11275, 7717).
- **상한 근거 = 비담 최악 1,856 + 담 최대 278 = 2,134 ≤ 4,800(여유 2.2배)** → 잘림 없음.
- A5al의 3,432는 청크 단위 보수 추정이었음.

### 실브라우저,바이트,게이트
- **실브라우저**(`a5af/count.py`, HEAD 빌드 대 수정):
  - civic (1180, −742) 52 → 49, (−1033, −23) 159 → 156(캐노피 앞 담 생략).
  - (0,0),(−8250, 8750) 같음.
  - 다른 종 같음. 전봇대 ±1은 늘 흔들리는 지점.
- **totalJS**: 383,929 → **383,965(+36B)**, 여유 **35B**.
  - 시험: 첫 안(every,반폭+0.5를 비교식에) +41B → 반폭에 0.5를 미리 더함 +38B → `!some`으로 +36B.
- **게이트**: build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS(total 375.0KB 표기 = 383,965B < 384,000, DC 104, 누수 0).

## A5av 출력 동일 축약 5차, civic 담 근처 청크 판정(nr/far) 제거 + 죽은 spire 키(기준 874e6012)
**totalJS 383,965 → 383,906(−59B), 여유 35 → 94B**. 목표 −60에 1B 못 미침.

### 변경
1. **A22 `nr`/`far` 제거**, `street-props.js` far 옵션,서명 끝 nr,compute ctx nr,청크 중심 거리식, `civic-props.js` nr 인자,`far: 560`. −54B.
   - 담은 항목 반경 `r` 200m로 배치 때 걸러짐. 560m 밖 청크의 담은 플레이어에서 > 560 − 353.6 = 206m라 어차피 배치되지 않음 → **배치 결과(화면) 같음**.
   - 달라지는 것은 계산량뿐:
     - 고사양 civic 반경(850m)의 모든 청크에서 담을 계산함. 전에는 중심 560m 안 청크만.
     - 대신 플레이어가 560m 경계를 넘을 때마다 civic 청크 전체(캐노피,주차선 포함)를 다시 계산하던 일이 없어짐.
   - 담 조각은 전 청크 64,592개(청크당 평균 약 25, 조각마다 9점 free 검사)이고 공용 3ms 시간 분할 안에서 돎. perf PASS.
   - ⚠ bldg-a A22의 "560m 밖 계산 생략" 설계를 되돌린 것이라 리드 판단 필요. 되돌리면 이 −54B는 없어짐.
2. **`spire: 1` 제거**(탑 충돌체 sc): 읽는 곳 없음(`grep spire` = 이 줄뿐, sync는 `sc`/`sl`, streamer는 x0~z1,top*rt,bx*pts). −6B(합산 −59).
- 시험했으나 늘어서 버림: free(rect4(…ux, uz)) 래퍼 +7, 점 helper +4, 캐노피 지반 표본 재사용 +5, 담 루프 for 합치기 +10, 높이 표본 helper +8, every↔some +3(위 1,2와 함께 재측정해도 모두 −59보다 나빠짐).

### 증명
- **청크 단위 해시**(`.agent-shots/a5av-place.mjs`, a5z0 = HEAD 874e6012, 전 2,624청크):
  - civic: 옛 `nr: true` 대 새(nr 없음) **131,026 = 131,026, diff 0**(spire 키만 비교에서 뺌; 옛 출력 927개 모두 spire = 1이었음).
  - civicNW: 옛 nr 없음 대 새에서 담(r = 200) 뺀 것 **66,434 = 66,434, diff 0**.
  - 다른 소품 7종 diff 0.
- **실브라우저**(`a5af/count.py`, HEAD 빌드 대 새): 4지점 전 종 같음(civic 67,199,49,156).
- **게이트**: build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS(374.9KB = 383,906B, DC 104, 누수 0).

### A5av 추가, CPU 실측(채택 판단: 악화 기준 미달 → nr 제거 유지)
- **방법**: bldg-a `cpu.py`는 이 트리에 없어 같은 취지로 새로 짬(`$S/cpu/cpu.py`,`build.sh`, 스크래치).
  - 측정 전용 빌드 2개: HEAD 874e6012 / A5av. `createStreetProps` api.update를 레이어별(R_HI 키, civic = 850) 누계 계측으로 감쌌고, 작업 트리는 원복(staged 그대로).
  - 지점마다 정착 후 +x로 1m/틱 × 900틱 이동(80m마다 재배치,560m 경계 통과, 30틱마다 스트리밍 정착). 틱 시간과 소품 update 누계를 잼.
  - 지점: 노원 단지 (7600, −11300), 노원역 (7350, −9830), 종로 (441, −422). HEAD/A5av 3회 번갈아(순서 교대), 헤드리스 swiftshader.

| 지점 | 판 | 소품 총 ms 중앙(평균) | civic ms 중앙(평균) | civic 몫 | 프레임 최대 중앙 | p99 중앙 |
|---|---|---:|---:|---:|---:|---:|
| 노원 단지 | HEAD | 22.9 (65.9) | 8.3 (14.5) | 22.0% | 3.4 | 1.0 |
| | A5av | 78.0 (58.2) | 11.6 (9.6) | 16.6% | 3.6 | 3.1 |
| 노원역 | HEAD | 47.1 (48.4) | 5.5 (5.5) | 11.4% | 10.5 | 3.1 |
| | A5av | 39.1 (30.2) | 4.8 (4.3) | 14.1% | 10.6 | 3.0 |
| 종로 | HEAD | 388.8 (421.3) | 27.6 (30.1) | 7.1% | 36.5 | 14.1 |
| | A5av | 402.6 (421.2) | 27.2 (27.5) | 6.5% | 35.7 | 16.7 |

- **판정**:
  - 프레임 최대 차이(중앙) +0.2, +0.1, −0.8ms → 기준 +2ms 미만.
  - civic ms(평균) 14.5 → 9.6, 5.5 → 4.3, 30.1 → 27.5. 중앙은 노원 단지만 8.3 → 11.6(×1.4). 2배 기준 미달 → **A5av 그대로(nr 제거 + spire) 유지**.
- **잡음**:
  - 회차 간 편차가 큼. 노원 단지 소품 총 16~154ms, 첫 페이지가 무겁고 실행 순서 영향이 있음.
  - 노원역 A5av 3회차(6.1ms)는 이상치로 보임(스트리밍 상태 차이 추정).
  - 프레임 최대(종로 ~36ms)는 두 판이 같고, 소품이 아니라 스트리밍,헤드리스 렌더 몫.
- 리드 알림 B39(chunk-worker.js −2B)는 이 변경 파일과 겹치지 않음. rebase는 리드가 함.

## A5aw 독립 리뷰, B38 f1be9171(길가 1층 상가 앞면),B39 2208dcf1(30㎡ 제외), 정확성만
결론: **important 0, nit 4**. 띠 위끝 상한,경사지,작은 동,입간판 등 자동 부착 모두 큰 문제 없음.

### 측정(`.agent-shots/a5aw-review.mjs`, 874e6012 워커(old) 대 HEAD 워커(cur) 계측 사본 `.agent-shots/a5aw/{old,cur}`, 전 청크, DEM 지형)
| | old | cur | 차 |
|---|---:|---:|---:|
| 상가 띠 면(facesFromShop) | 396,973 | 425,849 | +28,876 |
| 입간판 | 61,315 | 64,984 | +3,669 |
| 칸 차양 | 169,332 | 172,087 | +2,755 |
| 돌출 간판 / 창 시트 | 155,754 / 206,102 | 155,768 / 206,126 | +14 / +24 |
| 장면 최악(260m 안) 입간판 / 상한 | 144 / 1,200 | 155 / 1,200 | |
| 장면 최악(260m 안) 간판,차양,시트 / 상한 | 1,433 / 3,000 | 1,436 / 3,000 | |
- 새 면(h < 6.5, k=3) 28,876:
  - 띠 높이(st − b0) min 0.53, p5 2.6, 중앙 2.9, p95 4.2. 1.5m 미만은 7면.
  - st가 gc + 4.2보다 낮아진(상한 적용) 면: 새 24,540 + 기존 6.5m+ 18(커밋 "19면"과 맞음).
  - k=6 공장 새 대상 0(B38은 k=3만).
- **띠 위끝 상한**:
  - h < 6 동은 detailFacade가 아니라 facadeTop = top → 띠 위 0.6m 외벽이 정상으로 남음. 지붕을 뚫는 띠 0.
  - 돌출 간판(y = st + 0.4, y + h ≤ 처마 − 0.5),창 시트(st + 1.1 < 처마 − 0.5)는 1층 동에서 자동으로 빠짐 → 지붕 위로 튀는 소품 없음(+14,+24만).
- **작은 동(B39)**: bA > 30이 h ≥ 3을 대신함. 1층 기본 높이가 3.5m라 h < 3인 동이 없다는 근거와 맞음.
- **텍스처**: 1층 띠는 vb ≈ 0.31~1, 곧 간판 띠와 유리 위 2/3만 보이고 유리가 바닥까지 내려옴. 늘이기 없이 잘리는 것이라 결함 아님(기록).

### nit
1. **`facesFromShop`의 `gc: st − 4.2` 전제가 깨짐**, `projecting-signs.js:69`
   - B38 상한 뒤로 24,558면은 st < 실제 gc + 4.2 → f.gc가 최대 약 3.7m 낮게 나옴.
   - 지금 쓰는 곳은 `own.top − f.gc > 25` 거르기(`:32`)뿐이고, 상한이 걸리는 면은 저층(top − gc ≤ 약 6)이라 결과 영향 없음.
   - 전제 주석을 고치거나 f.gc를 다른 데 쓰지 않도록 기록 권장.
2. **상한 `top − .6`가 coping(detailFacade면 facadeTop = top − 0.9)보다 높음**, `chunk-worker.js:612`
   - st ∈ (facadeTop, top − 0.6]인 면 **20개**(새 2,기존 경사지 18): lo = st > facadeTop라 그 면 외벽 사각형이 0.3m 뒤집혀(tri가 감김을 고쳐 보임) 띠 위 0.3m와 겹침. coping 띠도 같은 0.3m를 덮음 → z-fighting 가능.
   - 수정안: `Math.min(gc + 4.2, top - .6, facadeTop)`. h < 6이면 facadeTop = top이라 저층 결과는 같음.
   - B38 전에는 이 면들의 띠가 지붕 위로 뚫고 나갔으므로 개선은 맞음. 남은 0.3m만 기록.
3. **경사지 오르막 면은 띠가 낮음**, `chunk-worker.js:612`(st 기준이 동 중심 지반 gc)
   - 새 면 중 1,721면은 띠 위끝이 그 면 자기 지반(꼭짓점 높이 max) + 2.2m보다 낮음. 1m 안은 16면(전체 1,040면, 기존 메커니즘).
   - 상한(top − 0.6) 때문에 저층에서 더 자주 보임. 문 높이 미만 상가 앞면. 기록만.
4. **B39 `bA`는 축 정렬 bbox 면적**, `chunk-worker.js:571`
   - 45° 기운 동은 실제 면적의 최대 2배라 15~30㎡ 키오스크도 통과할 수 있음.
   - 같은 블록의 부호 면적 `s`(`:536`, 실면적 = |s|/2)로 `Math.abs(s) > 60`을 쓰면 실면적 기준. 바이트는 측정 필요.

### 기록(정확성 문제 아님)
- 입간판 +3,669(+6.0%)는 용도 데이터 없는 k=3 길가 창고,부속동에도 붙음. B38 커밋이 이미 추정으로 표기. 장면 상한 여유 큼(155/1,200).
- 칸 차양 +2,755는 1층 상가 중 내리막 면만(지면 < st − 3.8 조건) → 차양 밑 2.3m+ 유지.

## A5ax A5aw nit 2,4.1 반영(기준 36d3c992)
**totalJS 383,932 → 383,935(+3B), 여유 65B**, A25 몫 남김. 워커 15,202 → 15,201B.

### 변경
- **nit 2** `chunk-worker.js:612`: `st = Math.min(gc + 4.2, top - .6, facadeTop)`, +4B.
  - detailFacade 면에서 띠가 coping(top − 0.9),뒤집힌 외벽 0.3m와 겹치던 면을 막음.
  - h < 6은 facadeTop = top이라 같음.
- **nit 4** `chunk-worker.js:571`: B39 `bA > 30` → `Math.abs(s) > 60`(실면적 |s|/2 > 30㎡). 같은 블록의 부호 면적. −1B.
- **nit 1** `projecting-signs.js` `facesFromShop` 위 주석 한 줄(gc = st − 4.2는 근사, 지반으로 쓰지 말 것). 번들 0B(주석만 넣은 빌드 = 383,935 같음).

### 출력 비교(`.agent-shots/a5ax-cmp.mjs`, HEAD 워커 대 수정 워커 계측 사본 `.agent-shots/a5ax/{old,cur}`, 전 2,624청크 워커 출력 전체 해시)
- 해시 다른 청크 **324곳 전부 대상 면으로 설명됨**(설명 안 되는 청크 0).
  - **nit 4로 빠진 상가 띠 면 947개**: bbox > 30이지만 실면적 ≤ 30㎡인 기운,불규칙 초소형 동(예: 실면적 24.9㎡, bbox 37.1㎡, h 3.5). 새로 붙은 면 0(실면적 ≤ bbox라 줄기만 함).
  - **nit 2 대상 면 21개**: A5aw 20 + 공장 k=6 1. A5aw 집계는 k=6을 뺐음.
  - 남은 면은 식별 값(꼭짓점,k*h,면적,top,facadeTop,gc) 변화 0.
- 소품: 빠진 947면에 붙던 입간판,차양도 함께 빠짐(수는 따로 세지 않음, 소품 코드 무수정).

### 게이트
- build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음"
- perf PASS: total 374.9KB(383,935B), worker 14.8KB(< 15KB), DC 104, 누수 0

## A5ay 독립 리뷰, C36 17c113dd(단층 기와 한옥 흰 회벽) + C37 사전 리뷰(보류)
결론: **C36 important 1, nit 2.** C37은 패치를 읽지 못해 보류(아래).

### C36 확인한 것(문제 없음)
- `chunk-worker.js:566`: `wc`를 `roofIdx` 뒤로 옮김. `unpackRoofIndex`는 순수 함수라 순서 무관. 대상 밖 색 불변(커밋 주장과 같음).
- **wc가 쓰이는 곳**(`:621` 상가 기단,`:635` 외벽,`:679` 발코니,`:695` 코핑,`:726`,`:767` 옥탑방,`:805` 박공 벽):
  - h ≤ 4 k=2에선 박공,모임 벽(`:805`)과 외벽만 해당. shopOK(h ≥ 6.5),detailFacade(h ≥ 6),옥탑방(h ≥ 9),발코니(k=1)는 닿지 않음 → 박공 삼각 벽도 같은 흰색으로 일관.
- **HLOD**: `scripts/build-chunks.mjs:246` HLOD 블록은 h ≥ 11,w*d ≥ 90만 → h ≤ 4 대상은 HLOD에 없음.
  - `scripts/recolor-hlod.mjs`(WALL 팔레트로 HLOD 재굽기)에 C36 예외가 없어도 색 어긋남 0. 재실행 불필요.
- `src/world.js:210`의 WALL 팔레트는 옛 단일 JSON 경로(지붕 팔레트 판정도 없음)라 무관.

### 측정(`.agent-shots/a5ay-giwa.mjs`, 계측 워커 `.agent-shots/a5ay/w`, Near,전 청크, roofIsGiwa k=2 동을 h*gw(한옥 지붕 형태 판정 `:715`)로 나눔)
| 지붕 팔레트 | h ≤ 4, gw 0 | h ≤ 4, gw 1 | 4 < h ≤ 8, gw 0 | 4 < h ≤ 8, gw 1 | h > 8 |
|---|---:|---:|---:|---:|---:|
| 8 먹기와 | 5,150 | 6,125 | 268 | 417 | 0 |
| 15 갈색 기와,싱글 | 964 | 1,188 | 1,839 | 4,297 | 10,785 |
- C36 대상 = h ≤ 4 합 **13,427**(커밋 수치와 같음).

### important
1. **대상 선택이 "단층 기와 한옥"과 크게 어긋남**, `chunk-worker.js:566`(조건 `k === 2 && h <= 4 && (roofIdx === 8 || roofIdx === 15)`)
   - (가) 대상 13,427동 중 **6,114동(45.5%)은 gw 0**: 한옥 지붕 형태 판정(`:715` OBB 비율,폭 1.5~5m,h ≤ 8)을 통과하지 못해 평지붕 cap(기와색)으로 그려지는 동. 흰 회벽 + 평평한 짙은 지붕이 됨.
   - (나) 한옥 지붕으로 그려지는 gw 1 동 12,027 중 **4,714동(39%)은 4 < h ≤ 8이라 제외** → 같은 한옥 군 안에서 흰 벽,적갈 벽이 섞임. 북촌처럼 높이 데이터가 4~5m로 흩어진 곳에서 그대로 보임.
   - 수정안: 조건을 gw(한옥 지붕을 실제로 그리는 동)로 맞춤. gw 계산식(`:715`, 입력 s,a0~w1,h,roofIsGiwa)은 모두 `:566` 전에 정해짐 → `roofIsGiwa`,`gw` 정의를 wc 앞으로 옮기고 `wc = … gw ? [0.86, 0.84, 0.78] : …`.
   - 대상 h ≤ 4 13,427 → gw 1 12,027(+4,714 −6,114)이 됨. 바이트는 측정 필요(식이 짧아져 늘지 않을 가능성).

### nit
1. **13,427동 모두 같은 RGB** [0.86, 0.84, 0.78](면 방향 shade만): 다른 외벽은 팔레트 3~4색 해시로 갈림. 한옥 군이 한 색 판처럼 보일 수 있음. 해시 ±3% 톤 정도면 덜함. 기록.
2. **주석 근거**(`:565`): "C25 기와지붕 대상과 같은 지붕색 판정", C25 판정(roofIsGiwa)은 roofIdx 0도 포함하지만 C36은 8,15만. 실측상 roofIsGiwa Near 동 중 roofIdx 0인 k=2는 0동이라 결과 차이는 없음. 주석 정확도만.

### C37 사전 리뷰, 보류
- 패치 `/home/snupi/Work/seoulworld-rpg-wt/bldg-house/.agent-shots/c37-integrate.patch`는 bldg-house 워크트리의 gitignored 폴더에만 있음(`git log --all`,이 트리에 사본 없음).
- 이 트리 밖 파일 읽기는 권한 프롬프트가 떠서(리드 규칙: 프롬프트 뜨는 명령 금지, 다른 워크트리 파일 열지 않기) 열지 않음.
- 리드가 이 트리 `.agent-shots/c37-integrate.patch`로 복사하거나 브랜치에 올리면 바로 리뷰함.

## A5az C37 사전 리뷰, `.agent-shots/c37-integrate.patch`(리드 복사본, 읽기,계측만)
결론: **C37 고유 important 0, nit 2.** C36 important 1(hk 대상 선택)을 그대로 물려받음.

### 확인
- 패치 기준 fa97969(C36)지만 HEAD 7cd8a780에 `git apply --check` 깨끗이 적용됨.
- `hk`(`:566`) = C36 조건을 변수로 뺀 것 → 외벽색 출력은 같음.
- `bays << hk`(`:605`):
  - true/false → 1/0으로 2배/그대로. `<<`가 콤마보다 먼저 묶여 선언 목록 안에서도 의도대로.
  - `per += bays`(`:707`)도 2배 값을 더해 다음 변 u0 = round(per)의 이음이 끊기지 않음.
- 창 칸 u를 쓰지 않는 곳: 측벽(sideWall),궁궐 문은 u = 0.06 고정이라 무관. 박공,모임 면(`:805` quad)도 무관. 유리 시차 셰이더는 glass 재질만이라 hk(비유리)와 무관.

### 계측(`.agent-shots/a5az-c37.mjs`, 패치 적용 계측 워커 `.agent-shots/a5az/w`, Near 전 청크 hk 외벽 변)
- hk 외벽 변 **87,542개**.
- 창 칸 폭(L/bays): 전 중앙 3.04m(p5 0.92) → 후 **1.52m**(p5 0.46, min 0.05).
- rows 중앙 1(층고 3.5m), 최대 6. 경사지 내리막 면이 facadeH로 여러 줄이 되는 것은 기존 메커니즘(C37과 무관).

### C36 important 1과의 관계
- hk가 C36 대상과 같아서 한옥 지붕이 아닌 평지붕 6,114동(45.5%)도 창이 촘촘해짐(창살창 근사가 현대식 소형 주택에도 적용). 4~8m 한옥 지붕 동 4,714동은 빠짐.
- C36을 gw(한옥 지붕 판정) 기준으로 고치면 hk를 그 판정으로 정의하는 것만으로 C37도 함께 맞음(gw 정의를 wc 앞으로 옮길 때 hk = gw로).

### nit
1. **짧은 변의 창 칸이 최소 2칸이 됨**, 패치 `:605`
   - `Math.max(1, …) << hk`라 한 칸 미만 변(L < bay/2)도 2칸이 됨: **9,459변(10.8%)**. 칸 폭 < 0.8m 9,335변, < 0.5m **4,799변(5.5%)** → 곡선,모서리 분할 변에 실 같은 창.
   - 수정안: `Math.max(1, Math.round(L / bay * (hk + 1)))`. 비대상은 ×1이라 비트 같음. 짧은 변은 1칸 유지.
2. **주석 "폭 절반 2분할 창"이 실제 동작과 다름**, 칸 폭만 절반이고 칸 안 창/벽 비율(텍스처)은 같음. 곧 2분할 창살이 아니라 좁은 창이 2배 촘촘한 것. 문구만.

## A5ba 독립 리뷰, B41 3031cab2(창고 박공 h > 3, 옥탑 코어 h ≥ 12)
결론: **important 1, nit 2.** 박공 자체(이웃,도로 겹침, 충돌체 용마루, 처마 높이)는 문제 없음.

### 박공(h 3~4m 창고), 확인
- **평면 겹침 없음**: 박공은 처마선 Q = P(풋프린트 그대로, 기와 gw만 0.6m 밖) → 지붕이 자기 풋프린트 밖으로 안 나감. 이웃 건물,도로와 새로 겹치는 평면 0(audit 0과 맞음).
- **처마 높이** = 벽 위끝 top(yb = top − gw,0.18, 비기와는 top). 용마루 = top + hipRise.
  - hipRise = min(2, 짧은 변 × 0.15) → 경사 약 16.7° 고정, 2m 상한.
  - 새 3~4m 창고 박공 **588동**(후보 744, 4모서리 직각,변 4m+ 통과): hipRise min 0.6, 중앙 1.24, max 2.0m.
  - 3.5m 벽에 최대 2m 지붕 = 용마루 5.5m. 비율 이상 없음.
- **충돌체 용마루**: `coll.push({ top: top + hipRise, ridge })`.
  - `slopeTop`(`streamer.js:740`)이 박공(ins = 0)을 `r[6] ? … : 0`으로 처리 → 0 나누기 없음, 끝면 경사 없이 장변 경사만.
  - 메인 스레드 소비처: civic(k 마스크 178에 6 없음), 돌출 간판 처마식 `top − 0.5 − ridge[4]`(상가 띠는 k=6이면 h ≥ 6.5라 새 동 해당 없음), rooftop-props(ridge 제외) → 영향 없음.

### important
1. **옥탑방(T60) 코어 회피 조건이 B41 코어 조건과 어긋남 → h = 12.0 대형 평지붕에서 옥탑방이 새 코어와 겹침**, `chunk-worker.js:765`
   - 옥탑방 배치는 "코어가 있으면 떨어짐"을 `(bA <= 250 || h <= 12 || 중심 거리 > 2.6 + bM,0.16)`로 판정함. 옛 코어 조건 `h > 12`의 부정을 손으로 복제한 식인데, B41이 코어를 `h >= 12`(`:725`)로 바꾸면서 정확히 h = 12인 동은 코어가 생겼는데도 회피 검사를 건너뜀.
   - 측정(`.agent-shots/a5ba-b41.mjs`, 계측 워커 `.agent-shots/a5ba/w`, Near 전 청크):
     - 옥탑방 25,324개 중 h = 12,bA > 250(,n ≥ 4,비채움 = 코어 있음) 101개.
     - 그중 **76개가 코어 회피 거리 안**(거리 − (2.6 + 0.16,bM) min −4.74, 중앙 −1.64m) → 옥탑방 상자(폭 3~4m,깊이 3m)와 코어 상자(한 변 0.22,bM, 높이 3m)가 겹치거나 맞닿음.
     - h > 12 동은 회피가 작동해 회피 거리 안 0개(같은 측정).
   - 수정안: `h <= 12` → `h < 12`(0~+1B). 근본적으로는 두 조건을 한 변수(예: `core = isNear && !isFill && bA > 250 && h >= 12 && n >= 4`)로 묶어야 같은 어긋남이 다시 안 생김.

### nit
1. **박공은 Near 전용**(`gable = … isNear …`, `:584`): Mid(900m+)에선 같은 창고가 평지붕 → LOD 전환 때 지붕 형태가 바뀜.
   - C19가 모임지붕은 Near,Mid 공통으로 맞췄으나 박공은 그대로. 기존 동작인데 B41로 대상 588동 늘어남. 기록.
2. **h = 12 모임지붕 동에도 코어 상자**: 코어(`:725`)는 hipRise를 보지 않고 `top`에 놓임.
   - k=2 모임지붕(h 9~20, 해시 30%) 중 bA > 250,h ≥ 12인 동은 코어가 지붕 경사면 속에 반쯤 묻힘.
   - 기존 h > 12에도 있던 결함이고 B41은 h = 12만 더함. 기록(코어 조건에 `!hipRise` 추가 권장, 동 수 미측정).
- `src/world.js:253`의 `h > 12`는 옛 단일 JSON 경로라 무관.

## A5bb A5ba important(옥탑방-코어 겹침) + nit 2(모임,박공지붕 코어) 수정(기준 645aeac5)
**totalJS 383,932 → 383,929(−3B), 여유 71B, 워커 15,201 → 15,199B.**

### 변경(`chunk-worker.js`)
- 옥탑 코어 조건을 공용 변수로: `const core = isNear && !isFill && !hipRise && bA > 250 && h >= 12 && n >= 4; if (core) {`(`:726`).
- T60 옥탑방 회피 `(bA <= 250 || h <= 12 || 거리 > …)` → `(!core || 거리 > …)`(`:767`), 손 복제 조건이 다시 어긋날 일 없음.
  - T60 블록은 이미 isNear,!isFill,!hipRise 안이라 core = bA > 250,h ≥ 12,n ≥ 4. 옛 식(+h < 12 수정)과의 차이는 n = 3 동뿐(코어 없음 → 회피 불필요, 아래 +1이 이것일 수 있음).
- nit 2: `!hipRise`, 모임,박공지붕 경사면에 코어 상자가 묻히던 것 제외. 박공(h < 12)과 코어(h ≥ 12)는 원래 겹치지 않으므로 실제로는 k=2 모임지붕.
- 바이트 시험(`$S/bb-run.py`, 리터럴 경로만 지우는 `$S/ax-size.sh`):

| 안 | totalJS | 워커 |
|---|---:|---:|
| h < 12만 | −1 | −1 |
| 공용 변수 | −2 | −5 |
| **공용 변수 + !hipRise(채택)** | **−3** | **−2** |
| h < 12 + !hipRise | 0 | +1 |

### 전 청크 비교(`.agent-shots/a5bb-cmp.mjs`, 계측 워커 `.agent-shots/a5bb/{old,cur}` = HEAD 대 수정, `.agent-shots/a5bb-prep.py`로 생성)
- 워커 출력 전체 해시가 다른 청크 **754곳 전부 아래 대상으로 설명됨**(설명 안 되는 청크 0).
  - **코어 제거 2,622개, 모두 hipRise > 0**(모임지붕 동). 새로 생긴 코어 0.
  - **옥탑방 −76 / +1**: −76은 A5ba의 h = 12 코어 겹침 76개 그대로(예: c_-10_12 (−4980.9, 6009.4) h 12,bA 322). +1은 개별 확인 안 함(코어 없는 n = 3 동이거나 같은 동 다른 자리, 두 경우 모두 코어와 겹치지 않음).
- **옥탑방-코어 겹침(코어가 있는 동에서 회피 거리 안)**: HEAD 77 → 수정 **0**(규칙 기준).
  - 같은 측정에 남는 1건은 거리 − 회피거리 = +0.000(경계값 통과, c_12_19 h 15.3, HEAD에도 같은 자리, 이번 변경 무관).
- 삼각형 1,642,327(perf 장면).

### 게이트
- build OK, audit 겹침 0,도로 위 0, 워커 기준선 "늘어난 유형,서명 없음"
- perf PASS: total 374.9KB(383,929B), worker 14.8KB(< 15KB), DC 104, 누수 0

## A5bc 독립 리뷰, C36b+C37 7dbb9205(한옥 흰 회벽,창 칸 2배), C39b 8ab54d33(한옥 지붕 점프), 정확성만
결론: **important 0, nit 2**(둘 다 주석,기록 수준). A5ay important 1,A5az nit 1,2가 제대로 반영됨.

### C36b+C37 확인(`chunk-worker.js:565~568`,`:606`)
- **gw를 앞으로 옮김**:
  - 입력(roofIsGiwa,palaceGate,h*s,a0~w1)은 모두 첫 꼭짓점 루프(`:536~540`)와 `:564`에서 이미 정해짐. 식은 그대로라 지붕 형태 판정이 바뀌지 않음.
  - `gA`,`gB`는 같은 블록 스코프에 한 번만 선언됨. 아래 처마선 Q(`:790`),`hipRise = gB*.6`이 그대로 씀.
  - roofIsGiwa를 앞으로 옮겨도 뒤 소비처(detailFacade,`:742` 옥상 소품,지붕 cap 텍스처)는 같은 값을 받음.
- **대상 = gw**(한옥 지붕을 실제로 얹는 동): A5ay important 1의 두 어긋남(평지붕 비한옥 6,114 포함,4~8m 한옥 4,714 누락)이 정의상 사라짐.
  - roofIdx 0인 k=2 동은 Near에 0동(A5ay 측정)이라 roofIsGiwa에 0이 들어 있어도 차이 없음.
- **창 칸 `Math.round(L / bay * (gw + 1))`**: A5az nit 1 수정안 그대로.
  - 비대상은 ×1(정확히 같은 비트), 대상의 짧은 변(L < 3,bay/4)은 1칸 유지. `per += bays`라 다음 변 u 이음도 정수.
- **LOD 일관**: gw,hipRise(기와 지붕)는 isNear 조건이 없어 Mid도 같은 흰 벽,2배 창,한옥 지붕. HLOD는 h ≥ 11만이라 대상(h ≤ 8) 없음.

### C39b 확인(`main.js:825`)
- `coll.lastRoof`는 roofAt 호출마다 null로 초기화(`streamer.js:825`)되고 착지 후보에서만 설정됨.
  - `g === roof`라야 도약 → 지면이나 roofAt 미호출(발이 지면 +1m 이하)일 때는 이전 옥상의 gw가 남아 있어도 적용 안 됨.
- gw 동 충돌체는 ridge(`slopeTop`)로 경사면 높이에 착지 → 경사면 위에서도 onGround이고 점프가 됨. 도약 10 → 최고점 10²/(2,20) = 2.5m(커밋 실측 2.42m와 맞음).
- 모바일 점프 버튼도 같은 `Space` 키 경로(`mobile-touch.js:301`)라 같은 규칙.
- 콤보(roofHop)의 같은 건물 재착지 제외, 한옥 지붕 정복(tankCheck, C33)은 무수정,영향 없음.

### nit
1. **주석 "0~5% 어둡게"가 실제보다 작음**, `chunk-worker.js:565`
   - `[0.86, 0.84, 0.78].map(v => v - r * .05)`는 lin(2.2승) 전 sRGB 값에서 빼는 것. 선형 밝기로는 r → 1에서 (0.81/0.86)^2.2 ≈ 0.877, 곧 최대 약 12% 어두워짐.
   - 의도가 5%면 `v * (1 - r * .05)`를 lin 뒤에 하거나 주석을 "sRGB −0.05(선형 최대 약 12%)"로.
2. **처마(Q, 벽 밖 0.6m)는 충돌체 밖**, C39b와 직접 무관한 기존 동작(C33).
   - 한옥 충돌체 pts = 풋프린트 P라 처마 위에 서면 지붕으로 판정되지 않고 떨어짐.
   - 2.5m 도약이 생기면서 그 처마 위로 착지하려다 빠지는 경우가 더 자주 보일 수 있음. 기록만(충돌 다각형을 Q로 넓히면 이웃 동,골목과의 관계를 따로 봐야 함).

## A5bd A5bc nit 1(주석) 반영 + nit 2(한옥 처마 충돌체) 바이트,착지 측정(반영 보류, 기준 b5390257)

### nit 1, 반영(staged)
- `chunk-worker.js:565` 주석: "0~5% 어둡게" → "lin 전 sRGB에서 −0~0.05(선형 밝기 기준 최대 약 12%, (0.81/0.86)^2.2 ≈ 0.877)".
- **번들 0B**: totalJS 383,944(= 리드가 준 여유 56B와 같은 값, 주석만).
- 게이트: build OK, audit 0,0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS.
- 같은 판정을 공유하는 기능: 없음(주석만, 코드 불변).

### nit 2, 측정만(코드 미반영, 리드 판단)
변형(`$S/bd-run.py`, 바이트는 `$S/ax-size.sh`):
- **A** = 본 충돌체는 그대로 두고 한옥(gw)마다 처마선 Q 다각형 항목을 하나 더 넣음.
  - `{ pts: Q, x0−1…x1+1, top, ridge, gw, bx: x0, bz: z0 }`, bx를 달아 옥상 부속으로 취급.
  - main.js 한옥 정복 키를 `g ? b.bx ?? b.x0 : b.x0`로(처마에 착지해도 본 건물과 같은 키). 물탱크 키는 그대로.
- **A-worker** = A에서 main.js 키 수정만 뺀 것.
- **B** = 본 충돌체 다각형 자체를 Q로, 상자를 ±gw(1m) 넓힘.

| 안 | totalJS | 워커 |
|---|---:|---:|
| A | **+40B** | +28 |
| A-worker(키 수정 없음) | +26B | +28 |
| B | +20B | +21 |

**착지,부작용 시험**(`.agent-shots/a5bd-land.mjs`, 변형 워커 `.agent-shots/a5bd/{cur,A,B}`(`.agent-shots/a5bd-prep.py`)의 Near 충돌체를 실제 `ChunkCollider`(src/streamer.js)에 넣음, 전 청크 한옥 12,027동):

| 항목 | 현재 | A | B |
|---|---:|---:|---:|
| 처마 띠 점(벽 밖 약 0.1~0.5m, 96,042점) 착지 | 571(0.6%) | **93,589(97.4%)** | 93,589 |
| 처마 착지 때 정복 키 = 본 건물 키 |, | 92,576(98.9%, 나머지는 겹친 이웃 한옥 처마) | **0**(B는 x0가 −1 이동 → 키가 바뀜) |
| 풋프린트 중심 착지 높이 불변 | 12,027 | 11,643(96.8%) | 11,643 |
| 처마 밑 지상 보행 push로 밀림(벽 밖 0.7m, 60,053점) | 10,618(17.7%, 붙은 이웃) | 10,641(+23) | **60,053(100%)** |
| 다른 건물 옥상 중심 착지 불변(25,718) |, | 100% | 100% |

- **중심 착지 384동(3.2%)이 바뀜**(A*B 같음): 이웃 한옥 처마선 Q(OBB + 0.6m)가 이 동 중심까지 덮는 곳.
  - 이웃 지붕 메시가 실제로 그 위에 그려져 있어(C26b 처마) 충돌이 그림과 맞게 되는 것이지만, 착지 대상 건물이 바뀜. 콤보,정복이 이웃 동으로 잡힘.
- **B는 채택 불가**:
  - 처마 밑 지상 보행이 전부 막힘(본 항목은 bx가 없어 지상 push 대상).
  - 한옥 정복 저장 키(C33 `seoulworld.giwa.v1`, round(x0))가 바뀌어 기존 기록과 어긋남.
  - 소품 건물 판정,외벽 소품(isBldg,blds의 pip)이 Q 기준으로 바뀜.
- **A-worker는** 처마에 착지하면 정복 키가 round(x0 − 1)이라 같은 한옥이 두 번 셀 수 있음 → 키 수정을 포함한 A(+40B)가 맞는 형태.

**A의 같은 판정,변수를 공유하는 다른 기능**(회고 #56 규칙):
- 새 항목(bx 보유)이 지나가는 곳:
  - `ChunkCollider._gNum`(지상 목록, 제외)
  - `push`(bx는 top − 3 아래 높이에서 건너뜀 → 지상 보행 +23점만, 높이가 다른 이웃 한옥 처마)
  - `roofAt`(착지, 의도)
  - street-props `near()` blds,`isBldg`(`!b.bx`, 제외)
  - rooftop-props parts(소속 건물이 ridge라 건너뜀)
  - civic(k 없음 → 178 마스크로 제외)
  - main.js roofHop(`bx ?? x0` → 본 건물과 같은 건물로 봄, 콤보 부풀림 없음)
  - tankCheck(키 수정 필요, A에 포함)
  - landedOnRoof(높이만)
  - C39b 도약(gw 있음 → 처마에서도 높이 뛰기)
- 충돌체 수 +12,027(청크당 평균 약 +4.6).

**권고**: 반영한다면 A(+40B, 여유 56 → 16B).
- 바이트가 부담이면 보류. 처마 낙하는 기존 동작이고, 놀이 규칙 C39b의 체감 문제.
- 중심 착지 384동의 이웃 지붕 판정은 그림과 일치하는 쪽이라 결함은 아님(기록).

## A5be 출력 동일 축약 6차(기준 f3f472ca, −44B, 목표 −30B)

**결과**: totalJS 383,944 → **383,900(−44B, 여유 56 → 100B)**, 워커 15,202 → 15,160(perf 14.8KB < 15KB). 바꾼 파일은 `src/chunk-worker.js`뿐(main.js 후보는 모두 0B 이상이라 미반영).

### 반영 2건
1. **한옥 기와 판정 비트 마스크(−5B)**, `chunk-worker.js:567`
   - `(roofIdx === 0 || roofIdx === 8 || roofIdx === 15)` → `33025 >> roofIdx & 1` (1 + 2⁸ + 2¹⁵).
   - 전제: roofIdx < 32. `unpackRoofIndex`는 6비트(0~63)지만 팔레트는 0~15, 전 청크 실측 1~15(1: 186,495 … 15: 19,693동, 16 이상 0). 주석에 전제를 적음.
   - **값 형태 차이 1건**: 비한옥 k=2 동의 `roofIsGiwa`/`gw`가 `false` 대신 `0`.
     - 충돌체 `gw` 키에 0이 실림(near 전 청크 443,567개). 불리언을 유지하는 형태(`> 0`, `!!`, `&& true`)는 +5~7B라 절감이 사라짐.
     - 소비처는 모두 참거짓으로만 씀 → 동작 동일(아래 목록).
2. **Math 별칭(−39B)**, 파일 첫머리 `const { min, max, hypot, round, abs } = Math;`, 본문 `Math.min(` 등 147곳(46,41,26,22,12)을 별칭으로.
   - 지역 이름 충돌 없음(소스에 min*max,hypot,round,abs 선언 0개, `max` 2건은 주석). 주석에 "이 파일에서 이 5개를 지역 이름으로 쓰지 말 것" 경고.
   - `floor`는 지역 변수 `floor`(층고, `:574`)와 겹쳐 제외. 지역 변수를 바꿔 넣으면 −35B로 오히려 덜 줄어듦. sin*cos,sqrt,atan2를 더 넣으면 −33,−30B.

### 측정했지만 미반영(바이트 증가,0)
| 후보 | 바이트 |
|---|---:|
| 기와 판정 공용 변수 `gk`(C36b 공유) | +22 / `!palaceGate` 생략판 +13 |
| 상가 띠 위끝 `st`를 facadeTop 하나로(A5ax) | +7 |
| `Math.abs(s)` 공용 변수(B39,A5ax,C26b,T33) | +21 |
| 상가 띠 대상 k 마스크 `76 >> k & 1`(B43) | −3 단독, 기와 마스크와 합치면 +1 → 미반영 |
| T44 모임,박공 hipRise 한 식 | −1(합치면 0) |
| main.js C39b 도약 조건 2형태 | +1,(미측정 1안) |
| main.js 옥상 착지 3종 묶음 함수(화살표,function) | +6,+2 |
| main.js 콤보 초기화 함수(2곳) | 0 |
| 상수 9개(COPING_H 등) 사용처 숫자로 | 0(압축기가 이미 인라인) |
| 외벽 uLo/uHi 공용 변수, 사각형 2삼각 도우미 | +8,+8 |

### 출력 동일 증명(HEAD 워커 대 작업 트리 워커, `.agent-shots/a5be-mk.py` → `a5be-cmp.mjs`,`a5be-cmp2.mjs`)
- **near 전 청크 2,624**: 출력 전체 해시 raw 차이 2,298청크, 전부 충돌체 `gw: false → 0` 때문.
  - `gw === 0`을 `false`로 정규화한 뒤 **차이 0청크**.
- **mid 전 청크 2,624**: 차이 0(오류 0). mid는 충돌체가 없어 raw도 같음.
- **buildTerrain DEM 869타일**: 차이 0. 같은 폴더의 청크,HLOD,개요 2,626개는 양쪽 모두 같은 오류 응답(해시 같음).
- **실브라우저**(`a5af/count.py`, HEAD 빌드 대 새 빌드, 4지점 × 소품 8종,전선,DC): 전부 같음.
  - 첫 실행에서 HEAD 빌드의 [-1033,−23] 전봇대가 57(새 56). 각 2회 재실행에서 둘 다 56 → 스트리밍 타이밍 잡음(워커 출력 해시는 같음).
- 게이트: build OK, audit buildingOverlap 0, buildingOnRoadNonBridge 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS(totalJS 374.9KB, worker 14.8KB).

### 같은 판정,변수를 공유하는 기능(회고 #56)
- **`roofIsGiwa`(값이 0일 수 있음)**:
  - `gw` 식(`:568`)
  - 외벽 상세 `detailFacade`(`!roofIsGiwa`)
  - T44 모임지붕 조건(`!roofIsGiwa`)
  - 다세대 지붕색 덮어쓰기(`!roofIsGiwa`)
  - 평지붕판 기와 텍스처(`roofIsGiwa ? -noWallDetail : …`)
  - T33 옥상 소품 조건(`!roofIsGiwa`)
  - 모두 참거짓 문맥이라 출력 동일(해시로 확인).
- **`gw`(값이 0일 수 있음)**:
  - 워커 안: C36b 흰 회벽(`gw ? … : …`), C37 칸 밀도(`gw + 1`, 0 + 1 = false + 1 = 1), 처마선 Q,hipRise,`s0`,`yb = top - gw * .18`(0 × .18 = false × .18 = 0), 기와 경사면 `gw && f > 0`. 모두 같은 값(해시로 확인).
  - 충돌체 `gw` 키의 메인 스레드 소비처:
    - main.js `tankCheck`(`g = b?.gw`, `g ?` 삼항,`!g`)
    - C39b 도약(`?.tank || ?.gw`)
    - 둘 다 참거짓만 봄. 다른 소비처 없음(src 전체 grep: `.gw` 2곳뿐). 저장 키,문자열에 gw 값이 들어가는 곳 없음.
- **Math 별칭**: 워커 파일 안 모든 Math.min/max/hypot/round/abs 호출(지형,도로,건물. HLOD는 메인 스레드 streamer.js라 무관). 위 세 증명(near,mid,지형)이 모든 메시지 유형을 덮음.

### rebase(리드 요청)
- 리드 커밋 4164ed2a가 origin B44(589cdba4, 같은 파일)와 충돌 → `git pull --rebase`로 해결, 새 커밋 6d1032ae.
- 해결법: B44 워커를 그대로 두고 A5be 변환 2건(기와 마스크 줄 + Math 별칭)을 스크립트로 다시 적용. 같은 스크립트를 옛 기준 f3f472ca에 적용하면 4164ed2a와 바이트까지 같음 → 결과 = B44 + A5be 정확히.
- 589cdba4 대비 다시 증명: near 정규화 차이 0(raw 2,298 = gw 0/false), mid 0, 지형 869타일 0, 실브라우저 4지점 같음. 383,940 → 383,898(−42B). 게이트 통과.

## A5bf C43 안 2, civic 주차 구획선 표시 반경 300m(기준 6d1032ae, +4B)

**변경**: `src/civic-props.js` 주차선 `add(…, AC, ux, uz)` → `add(…, AC, ux, uz, 300)`(항목 반경 r, A22 담 200m와 같은 경로) + 주석. totalJS 383,898 → **383,902(+4B, 여유 98B)**. 워커 불변.

**왜 해결되나**: C43 원인 = Near 가장자리 청크를 계산할 때 이웃 Mid 청크의 길,건물이 색인에 없음. 주차선을 300m 안만 그리면 그 거리의 청크와 이웃은 Near 안쪽이라 색인이 다 있음(high nearR 850,med 680,low 520에서 300 + 청크 반대각 354 + 도로 넘침 약 40 ≈ 694, med*low에선 엄밀히 이 여유보다 작지만 실측 0, 아래).

### 실측(실브라우저, `.agent-shots/a5bf/ex.py` 추출 → `chk.mjs` 검사)
- 검사: 항목 상자 중심,장축 양끝 3점 중 하나라도 c ≤ 7 도로(전 청크 원본 길, LOD 무관) 중심선에서 반폭 − 0.5m 안이면 침범.
- 지점: 기본 7곳(0,0, −8250,8750, 1180,−742, −1033,−23, 7600,−11300, −5250,−4000, 6750,−11000)은 base에서도 high,med 침범 0이라 재현이 안 돼, **불광(−11,−10),상계(13,−21) 청크 중심에서 750m 8방위씩 16곳**을 추가 탐색.

**16곳 침범(base → A5bf)**:
| 화질 | 주차선 | 캐노피 | 캐노피 기둥 |
|---|---:|---:|---:|
| high | 1(786m) → **0** | 2 → 2(818,840m) | 4 → 4 |
| med | **61**(428~786m) → **0** | 6 → 6(564~840m) | 12 → 12 |
| low | 9(506~517m) → **0** | 0 → 0 | 0 → 0 |
- 기본 7곳 low: 주차선 1(475m) → 0. 캐노피 2,기둥 4(421~450m)는 그대로.
- med 침범이 가장 많음: med는 nearR 680인데 civic 반경은 고사양 850 그대로(isLowSpec 아님), C43 표의 high,low 사이 빈칸.
- **캐노피(+기둥) 침범은 남음**(안 2 범위 밖, C43 예상대로). high 818~840m,med 564~840m,low 421~450m. 해결하려면 안 1(+32B) 또는 캐노피에도 r(같은 방식, 바이트 측정 필요).

**인스턴스 수(civic 메시 count 합)**:
| 화질 | 기본 7곳 | 탐색 16곳 |
|---|---|---|
| high | 1,527 → 1,123(−26%) | 6,303 → 3,907(−38%) |
| med | 1,187 → 849(−28%) | 5,380 → 3,295(−39%) |
| low | 507 → 410(−19%) | 2,098 → 1,577(−25%) |
- 주차선만 줄어듦(high 7곳 436 → 32, 16곳 2,765 → 369). 300m 밖 주차선은 화면에서 0.12m 폭이라 거의 안 보임(픽셀 이하).
- maxCount 4,800 여유 커짐: 탐색 16곳 high 최대 장면 793(7280,−9720) → 454(7280,−10780, 같은 지점 7280,−9720은 365).

게이트: build OK, audit 0,0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS.

### 같은 판정,상수,변수를 공유하는 기능(회고 #56)
- **항목 반경 `it.r`**(`street-props.js:223` `(it.r || radius)`, 8개 레이어 공용 배치 루프): r을 쓰는 항목은 civic 담(200)과 이번 주차선(300)뿐(src grep). 다른 7개 레이어는 r 없음 → 변화 없음(실브라우저 count.py 대상 아님, civic만 바뀜).
  - r이 레이어 반경보다 크면 r이 이김(`||`). 300 < low 520이라 해당 없음.
- **civic `add()`의 r 인자**: 담,주차선만 넘김. 캐노피,기둥,국기 게양대,학교 차양은 기본 반경 그대로(위 표에서 캐노피 수 불변으로 확인).
- **civic `sync`(탑 충돌체)**: `it.sc`만 봄, 주차선은 sc 없음 → 충돌체 불변.
- **배치 판정 `free()`,`T`(캐노피 칸),담 생략**: 계산(compute)은 그대로, 거르기는 배치 단계 → 주차선 위치,개수(청크 단위 결과)는 불변, 표시 범위만 줄어듦. 청크 캐시,서명 불변.
- **civic 레이어 radius [850, 520],move 80**: 불변. 재배치 주기(80m 이동)는 그대로라 300m 경계에서 선이 80m 단위로 생기고 사라짐(담 200m와 같은 동작).

## A5bg C45 4번, 아파트 현관 캐노피 앞 가운데 주차선 생략(기준 f6aac1dd, +16B)

**변경**: `src/civic-props.js` 주차선 루프 조건에 `&& !T.some(([c, w]) => Math.abs(t + e - c) < w)` + 주석.
- `T` = 이 변에 놓은 캐노피 [변 위 t, 반폭 + 0.5m](A5au 담 생략과 같은 목록,같은 식). 아파트는 1.6 + 0.5 = 2.1m.
- 선 간격 2.5m라 걸리는 건 캐노피를 놓은 칸의 가운데 선(e = 0, 기둥 ±1.4m 사이)뿐. ±2.5m 선은 남아 현관 앞 5m가 비고 양옆 칸은 그대로.
- 캐노피를 못 놓은 칸(경사,free 실패)은 T에 없어 선 9줄 그대로.
- 루프 조건에 넣어 생략되는 선은 지면 7점 표본(heightAt)도 안 함.

**바이트**: totalJS 383,907 → **383,923(+16B, 여유 77B)**. 워커 불변.
- **aa76cbb9(C46) 위로 `git pull --rebase --autostash` 후(리드 알림)**: 383,910 → **383,927(+17B, 여유 73B)**. 충돌 없음(C46은 워커, 이번은 civic). 전 청크 비교 결과 위와 같음(−2,913, 추가 0, 그 밖 동일).
- 게이트 재실행: build,audit 0,0,워커 기준선 통과. perf 1회차 SENTINEL-04(500km/h 비행 commit 예산, overBudgetFrames 1, maxCommitMs 3.3) 실패 → 재실행 2회 모두 PASS. 청크 commit 큐 타이밍 잡음으로 판단(civic 배치는 commit 경로 밖).
| 형태 | 바이트 |
|---|---:|
| 루프 조건 `!T.some(… < w)` (채택) | +16 |
| 선 조건 안(free 앞) 같은 식 | +16 |
| `T.every(… > w)` | +16 |
| 선 폭 반영 `< w + .06` | +17 |
| 칸 t 일치만 `(e \|\| !T.some(([c]) => c == t))` | +13, 폭 판정을 버려 "같은 변 캐노피 판정 재사용"이 아님, 미채택 |
| `(e \|\| T.at(-1)?.[0] != t)` | +15 |

**전 청크 비교**(`.agent-shots/a5bg-cmp.mjs`, HEAD civic(`.agent-shots/a5bg/old`) 대 작업 트리, 같은 워커 출력,ctx, near 2,624청크):
- civic 항목 131,026 → 128,113, **주차선 27,898 → 24,985(−2,913, −10.4%)**. 차이 청크 753.
- 빠진 2,913개 **전부 주차선**, 전부 같은 방향 캐노피 중심에서 변 방향 0m(법선 쪽 4.8m 앞 = 가운데 선). 추가 0, 그 밖 항목(캐노피 10,518,기둥,담,게양대,학교) 직렬화 다중집합 동일.
- 옛 출력에서 가운데 선이 있던 캐노피 2,913개 = 빠진 수(하나도 안 남음).

게이트: build OK, audit 0,0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS.

### 같은 판정,상수,변수를 공유하는 기능(회고 #56)
- **`T`(변별 캐노피 목록)**: A5au 담 조각 생략(`!T.some(… < w + l / 2)`)과 공유. 이번 변경은 T를 읽기만 함 → 담 출력 불변(위 다중집합 비교에 담 포함).
  - 학교 캐노피 `[L/2, 3]`도 T에 들어가지만 주차선 루프는 아파트(k < 2) 분기 안이라 무관.
  - 주차선 루프 시점의 T에는 앞 칸들 캐노피까지만 있음. 이웃 칸 캐노피는 칸 간격 m/2 + 1.25m 이상 떨어져 2.1m에 안 걸림(실측: 빠진 선 전부 자기 칸 캐노피 0m).
- **캐노피 판정,위치,기둥**: 불변(읽기만).
- **주차선 A5ap 범위(±min(10, m/2 − 1.25)),A5al 지면,free 검사,A5bf 반경 300m**: 불변. 남은 선은 같은 위치,같은 값.
- **civic `sync`(sc),maxCount 4,800,반경**: 주차선은 sc 없음, 개수만 줄어 상한 여유 증가.

## A5bh 리뷰, C44(a096f9a0),C46(aa76cbb9),A5bf(f6aac1dd) (기준 96639d75)

**요약: important 0, nit 4.** A5bf는 내 패치라 독립 리뷰가 아님(자기 검토로만 봄).

### C44 녹색 방수 옥상 해시 분리, `chunk-worker.js:594`, 문제 없음
- `r * 9 % 1 < .28`: r = `hr(3, 3)` = `rnd`(32비트 해시 / 2³², 균등). k=2 외벽색 = `WALL[2][floor(r × 9)]`(9색, `:192`) → 각 색 칸 안에서 r × 9 % 1은 [0, 1) 균등 → 해시 선택 비율이 색마다 정확히 28%. 녹색 = 그 28% ∪ 보정 팔레트 1,2 → 외벽색과 독립. 커밋 설명(색마다 66%)과 맞음.
- near,mid 같은 규칙(isNear 조건 없음) → LOD 전환 때 지붕색 튐 없음. HLOD 재굽기(`scripts/recolor-hlod.mjs`)는 외벽색만 굽고 지붕 규칙은 안 씀 → 영향 없음.
- 같은 r을 쓰는 다른 기능:
  - 외벽색(`floor(r × pal.length)`): 불변.
  - 한옥 회벽 변주(`r * .05`): 기와 동은 조건 `!roofIsGiwa`로 빠져 무관.
  - 필로티(`r < PILOTI_P` 0.5): 출력 불변. 다만 결합이 바뀜: 예전엔 해시로 녹색이 된 동(r < .28)이 전부 필로티 후보(r < .5)였는데, 이제는 녹색과 필로티가 독립.
  - 초기 rc의 `k === 2 && r > 0.35` 분기: 전 청크 roofIdx가 1~15라(A5be 실측) 이 분기는 실제로 안 탐 → 무관.
- **nit 1**(아주 작음): k=2 유리 동(데이터 BFLAG_GLASS만 해당, procGlass 절차 규칙은 k=2 제외)은 외벽 팔레트가 GLASS라 "외벽색과 독립" 전제가 그 동들엔 정확하지 않음. 녹색 선택은 여전히 28% 균등이라 실제 피해 없음. 주석에 "(유리 동 제외)" 정도면 충분.

### C46 오목 풋프린트 밖 중앙 코어 생략, `chunk-worker.js:739`, 정확, 다만 과하게 빠짐
- 판정 확인:
  - `insideWithMargin(P, n, cx, cz, m)`(`:279`) = 모든 변까지 거리 ≥ m이고 점이 안.
  - 이 원판(반경 0.16 bM)이 풋프린트 안 → 코어(축 정렬 0.22 bM 정사각, 반대각 0.156 bM)는 회전과 관계없이 전부 안. **상자가 밖으로 나가는 코어 0**(아래 실측: 원 통과,상자 실패 0).
  - core 변수는 그대로 → T60 옥탑방 코어 회피,rooftop-props 점유 원(`rooftop-props.js:56`)은 코어가 빠진 동에서도 중심을 비움 = 커밋 설명대로(빈 자리만 남음, 겹침 없음).
  - near 전용(core에 isNear) → mid 불변(커밋 설명과 같음).
- **nit 2, 원 판정이 상자 판정보다 엄격해 멀쩡한 코어 4,545동(5.7%)이 빠짐.**
  - 계측(`.agent-shots/a5bh-c46.mjs`, 워커 사본 `.agent-shots/a5bh/w`, 조건 줄에 기록만 추가, near 전 청크):
    - 대상 79,813동: 중심 안 76,356, 원 통과(C46 채택) **56,605**, 상자 통과 **61,150**.
    - 상자 판정 = 코어 정사각 네 모서리가 풋프린트 안 + 풋프린트 꼭짓점이 상자 안에 없음.
  - 상자 통과,원 실패 4,545: k3 1,822, k2 1,368, k1 863, k4 245, k7 123, k5 76, k6 48. 대부분 좁은 변 쪽으로 원이 걸리는 직사각,기운 동(축 정렬 상자는 들어가는데 반대각 원은 변에 닿음).
  - 원 통과,상자 실패 0 → 안전 쪽 오차.
  - 고치려면 상자 판정(바이트 큼, 미측정)이나 여유를 반폭 0.11로(상자가 축 정렬이라 기운 동에선 모서리가 나갈 수 있음, 그대로는 비권장). 출력상 코어 없는 평지붕 동이 조금 더 많은 정도라 nit.

### A5bf 주차선 표시 반경 300m, `civic-props.js` 주차선 `add(…, 300)`, 자기 검토
- 실측 침범 0(high,med*low, 23지점)은 A5bf 보고대로.
- **nit 3, 여유 계산이 재배치 간격 move 80을 빼먹음.**
  - 배치는 마지막 재배치 지점 기준 거리라 플레이어가 그 지점에서 최대 80m 벗어남 → 플레이어 기준 실제 표시 거리 220~380m.
  - 최악 380 + 청크 반대각 354 + 도로 넘침 약 40 = 774m: high nearR 850 안(보장), med 680,low 520 밖(이론상 남음).
  - A5bf 보고의 "300 + 354 + 40 ≈ 694"를 774로 바로잡아야 함. med*low 실측은 0이지만 보장은 아님, 보장하려면 r ≈ 200(med: 200 + 80 + 354 + 40 = 674 < 680), low는 r로는 불가(C43 안 1 몫).
- **nit 4, 주석의 실측 거리(“med 428~786m”)는 base 빌드의 침범 거리**라 맞지만, 300m 경계 근거로 읽히기 쉬움. 표현만, 코드 영향 0.
- 같은 판정 공유: `it.r || radius`(8개 레이어 공용, r은 담 200,주차선 300뿐), A5bf 보고 목록과 같음, 추가 영향 없음.

## A5bi A5bh nit 3(주차선 반경 300 → 200m) + nit 1,4 주석(기준 9729d539 B47, −3B)

**변경**:
- `src/civic-props.js` 주차선 `add(…, 300)` → `add(…, 200)`(담과 같은 값). 주석을 실제 여유 계산으로 정정(nit 3,4): 200 + move 80 + 청크 반대각 354 + 도로 넘침 약 40 = 674m < med nearR 680. high 보장, low(520)는 반경으로 불가(C43 안 1 몫). 실측 침범 거리는 "수정 전 빌드 값, 반경 근거 아님"으로 명시.
- `src/chunk-worker.js:594` C44 주석에 "유리 동은 GLASS 팔레트라 칸이 다르지만 28% 균등은 같음"(nit 1). 워커 바이트 불변(15,161).
- **바이트**: totalJS 383,924 → **383,921(−3B, 여유 79B)**. B47 pull 전 기준(afde5e5d)에서도 383,927 → 383,923(−4B).

**전 청크 비교**(`.agent-shots/a5bi-cmp.mjs`, HEAD civic(`.agent-shots/a5bi/old`) 대 작업 트리, near 2,624청크):
- 항목 r을 뺀 직렬화가 **전 청크 동일**(차이 청크 0, 빠짐,추가 0, 128,113개).
- r 변화는 주차선 24,985개 300 → 200뿐. 담 64,592개 r 200,나머지 38,536개 r 없음은 그대로.

**실브라우저**(`.agent-shots/a5bf/ex.py` → `chk.mjs`, 21지점 = 기본 5 + A5bf 탐색 16, 빌드는 B47 pull 전 afde5e5d 기준 대 수정, B47은 필로티 지오메트리만이라 civic 입력(충돌체,도로) 무관):
| | 수정 전(r 300) med | 수정 후(r 200) high | med | low |
|---|---:|---:|---:|---:|
| 주차선 차도 침범 | 0 | **0** | **0** | **0** |
| 캐노피 침범(+기둥) | 6(+12) | 2(+4) | 6(+12) | 2(+4) |
| civic 인스턴스 합 | 3,750 | 4,324 | 3,543 | 1,563 |
| 주차선 수 | 327 | 120 | 120 | 120 |
- 캐노피 침범은 반경 변경과 무관(같은 거리,같은 항목, C43, 보류 결정대로).
- med 주차선 327 → 120(−63%), civic 합 3,750 → 3,543(−5.5%).

게이트: build OK, audit buildingOverlap 0,buildingOnRoadNonBridge 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS.

**rebase 기록**: 리드 알림(B47 push) 뒤 `git pull --rebase --autostash`, autostash 적용 때 `chunk-worker.js:594` 충돌(B47이 바로 아래 필로티 줄을 바꿈, 내 변경은 C44 주석 한 줄). upstream 블록을 그대로 두고 내 주석 삽입만 다시 적용해 해결.
- 충돌 상태를 풀려고 `git reset -q src/chunk-worker.js`(경로 unstage만, 커밋,HEAD 이동 없음)를 실행함. "reset 금지" 규칙 범위일 수 있어 기록. 이후 내 autostash 항목만 SHA(85d5fea2)로 확인해 drop.

### 같은 판정,상수,변수를 공유하는 기능(회고 #56)
- **항목 반경 `it.r || radius`**(`street-props.js:223`, 8개 레이어 공용 배치 루프): r을 넘기는 항목은 civic 담(200),주차선(이제 200)뿐 → 다른 7개 레이어 무관. 담 r 불변(위 비교).
- **civic `add()` r 인자**: 캐노피,기둥,게양대,학교는 기본 반경, 표의 캐노피 수,거리 불변으로 확인.
- **A5bg 캐노피 앞 생략(T),A5ap 범위,A5al 지면,free**: 계산 단계라 불변(r 제외 직렬화 동일).
- **civic radius [850, 520],move 80,maxCount 4,800**: 불변. 주차선이 담과 같은 200m 경계에서 함께 나타나고 사라짐.
- **C44 주석**: 코드 불변(워커 바이트,기준선 동일).

## A5bj 리뷰, B47(9729d539 다세대 필로티 해시 r → r2) (기준 f862625c)

**결과: important 0, nit 0.** 커밋 설명과 실측이 일치.

### 확인한 것
1. **바뀐 것은 필로티 선택뿐**
   - B47 워커에서 필로티 해시만 r로 되돌린 사본(`.agent-shots/a5bj/revert`) 대 부모 afde5e5d 워커(`.agent-shots/a5bj/old`)를 near 전 청크 2,624 출력 전체 해시로 비교(`.agent-shots/a5bj-cmp.mjs`): **차이 0**.
   - 함께 들어간 T44 `run` 재사용 축약(`ins = min(run, …)`, 아래 `const run` 제거)은 출력 동일. ridge의 run 값도 같음.
   - 조건 순서 변경(`r2 < PILOTI_P`를 앞으로)은 부수효과 없는 불리언 단락이라 무관.
2. **분포**(계측 사본 `.agent-shots/a5bj/{oldI,newI}`, piloti 줄 뒤 기록만, `.agent-shots/a5bj-pl.mjs`):
   - 후보(k=2,비유리,detailFacade,9~20m) 150,646동. 필로티 75,062 → 75,410(+0.46%). 새로 필로티 37,683, 빠짐 37,335(후보의 약 절반이 뒤바뀜, 독립 해시라 기대값과 같음).
   - 외벽색 칸 floor(r × 9)별 필로티 비율:

     | 색 칸 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
     |---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
     | 전(r) | 100 | 100 | 100 | 100 | 49.9 | 0 | 0 | 0 | 0 |
     | 후(r2) | 49.8 | 49.9 | 50.4 | 51.2 | 49.6 | 50.1 | 50.2 | 49.6 | 49.6 |

   - 커밋 설명("색 0~3 전부,5~8 전무 → 색마다 약 50%")과 정확히 맞음(r < 0.5 = floor(r,9) ≤ 3 전부 + 4 칸 절반).
3. **r2를 쓰는 다른 기능**(`chunk-worker.js:562` `r2 = rR(cz * 5, cx * 2)`):
   - `procGlass(b.flags, k, h, r2)`: 절차적 유리 규칙은 k=3,k≠1,2(40m+),k=7 → k=2는 데이터 플래그만. 필로티와 결합 없음.
   - 상업 옥상 간판 틀(`:630` `r2 > 0.8`): `k === 3` 블록 안 → k=2 필로티와 겹치지 않음.
   - 즉 k=2에서 r2는 필로티 전용.
4. **r의 다른 사용처와의 독립**: 외벽색(floor(r,9)),C44 녹색 옥상(r,9 % 1)은 r, 필로티는 r2(입력 좌표,배율이 다른 rnd) → 셋이 서로 독립.
5. **메인 스레드 소비처**: src 안 `piloti`,`PILOTI` 참조는 워커뿐. 소품은 필로티 여부를 모름.
   - 벽 실외기,방범창(`wall-units.js:49`)은 `f = 1`(2층)부터라 1층 빈 칸에 소품이 놓일 일 없음.
   - 2층 방범창 받침이 필로티 빈 칸에 드러나는 문제는 B35,B36 기하 처리(모든 필로티 동 공통)라 대상 동이 바뀌어도 같음. 커밋의 "소품 8종 전 청크 합계 동일"과 맞음.
6. **LOD**: piloti는 detailFacade(isNear)라 near 전용, mid 무관.

### 같은 판정,상수,변수를 공유하는 기능(회고 #56)
- `r2`: procGlass(k=2 무관),상업 옥상 간판 틀(k=3 전용),필로티, 위 3.
- `PILOTI_P`(0.5): 필로티 한 곳만.
- `piloti` 변수: 같은 변 루프의 AO 행,필로티 칸(B35,B36),후퇴면, 모두 piloti 참인 동에 같은 규칙. 대상 동만 바뀜.
- `run`(T44): ridge 충돌 경사(main 스레드 slopeTop),면 법선, 값 동일(1번 해시 비교).

## A5bk 리뷰, A26(17674a44 단독주택 골목 담 + C47 A2),C53(7856cd3f 유리 로비) (기준 17674a44)

**요약: important 0, nit 4, pre_existing 2.**

### A26, `src/civic-props.js`
**정확한 것**:
- k 마스크 `182 >> k & 1` = k 1,2,4,5,7. k=5 탑 블록은 `k === 5`라 k=2 무관.
- `k == 2 ? h >= 6.5 : …`: civic h = top − min(평균 지반, 중심 지반)이고, 워커 top = max(min(…) + h, gmax + 2.6)이라 civic h ≥ 워커 h → 워커 상가 띠(shopOK h ≥ 6.5),필로티(9~20m) 동은 빠짐(주석 설명대로).
- 캐노피 `k > 2 && …` → k=2 캐노피 없음. 아파트 분기 `k < 2`는 그대로.
- 색 `W5[r2 * 2 | k == 2]`: `==`가 `|`보다 먼저 → k=2는 `floor(r2,2) | 1 = 1` = W5[1] 적벽돌, 그 밖은 `| 0` = 전과 같음.
- A2 조각 수 `ceil(W/4 + |Δh|/0.6)`: 조각당 지면 차 ≤ 0.6 → 조각 끝 ±0.3m. 몸체 = 중심 지반 −0.6 ~ +1.5라 위쪽 끝도 0.3m 묻히고 아래쪽 끝도 0.3m 묻힘 → 뜸 없음.
- free(rect4)는 civic rect4 9점(모서리 + 중심,변 중점)이라 짧아진 조각도 같은 검사.
- 앞쪽 탐침 `inB(wx + nx,1.8, …)`: inB는 free의 건물 검사와 같은 식(공용화, 판정 같음).

**nit 1, 커밋 설명 "k=1,4 담 … 동일"이 A2와 맞지 않음.**
- 전 청크(`.agent-shots/a5bk-chk.mjs`, 부모 7856cd3f civic `.agent-shots/a5bk/old` 대 A26, near 2,624청크):
  - k=1,4 담(k=2 제외로 다시 배치): 64,592 → **82,720조각(+28%)**, 그대로 같은 조각 **21,489(33%)**. A2가 경사 변마다 조각을 더 잘게 나눔(의도된 A2 동작).
  - k=2 새 담 11,122조각. 담 합계 64,592 → 93,842(+45%). 커밋의 civic 최악 장면 875/4,800이면 상한은 충분.
- 결함은 아니고 보고 문구 정정 몫("k=1,4 담 판정,위치 동일, 조각 분할만 A2로 바뀜").

**nit 2, 새 단독주택 담 뒤로 숨는 골목 화분 +569.**
- 화분 무리(`alley-pots.js`, 벽에서 0.3~1.0m)는 담(벽에서 1.5m) 안쪽 → 담이 있는 변에선 화분이 집과 담 사이, 지상 1.5m 담에 가려 거의 안 보임(겹침은 아님).
- 담 조각 장축 범위 안,담 선에서 1.6m 안 화분: 담 수정 전(k=1,4 담) 2,601 → A26 뒤 3,170(화분 44,325개 중 7.2%). 늘어난 569개가 k=2 담 몫.
- 기존 2,601은 아파트,학교 담 몫(pre_existing 1). 고치려면 화분이 담 있는 변을 건너뛰거나 담 쪽에서 화분 변을 피함(바이트, 미측정). "골목 담장 앞 화분" 취지와 반대 방향이라 기록.

**nit 3, 전봇대가 담 몸체 안에 서는 곳 +54.**
- 전봇대 중심이 담 조각 장축 범위(±0.2m 여유) 안,담 선에서 0.25m 안(기둥 반경 + 담 반두께):
  - 수정 전 담 268(pre_existing 2) → A26 뒤 k=1,4 담 278(+10, A2 분할로 틈 위치가 바뀜) + k=2 담 44.
- 원인: 담 free()는 길,건물만 보고 다른 레이어(전봇대) 위치는 모름. 전봇대 114,034개 대비 작음.

**pre_existing**
1. 아파트,학교 담 뒤 화분 2,601(A22 이후).
2. 아파트,학교 담 몸체 안 전봇대 268(A22 이후).

### C53, `src/chunk-worker.js:643-651`
**정확한 것**:
- `lb = ao && glass`, `fA = ao ? lb || AO_BASE : 1` → 로비 면은 fA = true(= 1, 음영 배수 없음), 비유리 면은 AO_BASE 그대로.
- `wv(j, y, f, v)`: v = `lb && 1.26` → 비로비 면은 false라 `v || (y − gc)/floorA`로 기존 v. 다른 wv 호출 4곳은 인자 2개라 무관(grep 6곳 전부 확인).
- 로비 아래 정점 v 1.26, 위 정점 y = gc + 1.8,floorA(v 1.8) → 창 텍스처 유리 구간(v .28~.77)이 큰 판 하나. 위 정점을 본 외벽과 공유해 위층 창 줄 이음.
- 필로티(`pil = ao && piloti`)는 piloti가 `!glass`라 로비와 배타.
- 상가 띠 면은 `lo === base` 조건으로 빠짐(띠 위 lo ≠ base).
- 벽 실외기,방범창(`wall-units.js`)은 9~20m 동만이라 20m+ 유리 타워 로비 면에 소품 없음.

**nit 4, 로비 높이 상한이 없음(잠재, 현재 데이터 0건).**
- A5x 무창 띠엔 `h >= 20` 가드가 있었는데 `lb`엔 없음 → 플래그 유리 저층(외벽 1줄, rows = 1)이면 floorA = facadeH라 로비 위끝 gc + 1.8,floorA가 facadeTop보다 0.8,facadeH 높아져 위 외벽 사각형이 뒤집히고 코핑을 뚫음.
- 계측(`.agent-shots/a5bk-c53.mjs`, 워커 사본 `.agent-shots/a5bk/w`, 로비 줄에 기록만, near 전 청크): 외벽 면 3,752,970 중 로비 90,359면, **전부 h ≥ 20 동, 로비 위끝 > facadeTop 0면**.
- 지금은 안전. 데이터에 저층 유리 플래그가 생기면 드러남 → `lb = ao && glass && h >= 20`(바이트 소폭) 또는 기록만.

### 같은 판정,상수,변수를 공유하는 기능(회고 #56)
- **A26 `inB`**: civic free()의 건물 검사와 공용, free 판정 불변(k=1,4 담 위치,캐노피,구획선 위치 같음, 위 nit 1의 조각 분할만 변화).
- **A26 담 반경 r 200,`it.r`**: 주차선(200)과 같은 값, 다른 레이어 무관.
- **A26 k=2 진입**: civic의 r2 = `rnd(round(cz,5), round(cx,2))`는 워커 B47 필로티 r2와 같은 식이지만 k=2 담에선 색에 안 씀(`| 1`) → 필로티와 결합 없음.
- **A26 다른 소품 레이어**: 화분(nit 2),전봇대(nit 3)는 civic을 모름(서로 검사 없음). 입간판,돌출 간판은 상가 면 → k=2 h < 6.5는 상가 띠 없음(위 civic h ≥ 워커 h).
- **C53 `ao`**: 지면 음영 행,필로티 보 높이(B36)와 공유, 비유리 면은 aoY,AO_BASE 그대로(분기만 추가).
- **C53 `glass`,`floorA`**: 유리 창 간격(bay 1.6),층고 3.8은 그대로. 로비가 2층 창 줄 하단 0.8칸을 대신함.

## A5bl A5bk nit 4 로비 h ≥ 20 가드(반영, +3B) + nit 3 담 안 전봇대 해소안 측정(미반영, 15B 안에 맞는 안 없음) (기준 0702a378 A27)

### nit 4, 반영(staged)
- `chunk-worker.js:643` `lb = ao && glass` → `lb = ao && glass && h >= 20` + 주석.
- **바이트**: totalJS 383,982 → **383,985(+3B, 여유 15B)**. A27 pull 전 기준(db5edf55)에선 +2B. 워커 15,168 → 15,170.
- **출력 동일**(HEAD 0702a378 워커 대 작업 트리, `.agent-shots/a5be-mk.py`(기준을 HEAD로) → `a5be-cmp.mjs`,`a5be-cmp2.mjs`): near 2,624청크 raw 차이 0, mid 2,624청크 0, DEM 869타일 0. 현재 데이터에서 로비 면이 전부 h ≥ 20(A5bk 계측)이라 기대대로 동일, 잠재 결함 예방만.
- 게이트: build OK, audit buildingOverlap 0,buildingOnRoadNonBridge 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS.
- A27(civic 담 길 검사) 위로 `git pull --rebase --autostash`, 충돌 없음(이번 변경은 워커만).

### nit 3, 측정만(코드 미반영, 리드 판단)
두 레이어(전봇대 `street-poles.js`,civic 담 `civic-props.js`)는 서로 위치를 모름. 어느 쪽에서 빼든 상대 위치를 다시 만들거나 근사해야 함.

**전 청크 효과**(`.agent-shots/a5bl-poles.mjs`, 담 = A27 직전 src civic, 전봇대 = `placePoles` + 건물 차단만 같은 식으로 재현(실제 isBlocked의 지형,랜드마크,캠퍼스,궁궐 정문은 빠져 전봇대 수가 실제보다 약간 많음), near 2,624청크):
| 안 | 고치는 곳 | 전봇대 | 담 조각 | 담 안 전봇대 | totalJS |
|---|---|---:|---:|---:|---:|
| 현재 |, | 119,518 | 93,842 | 322 |, |
| P1 band18 | 전봇대: 아파트,학교(k 1,4) 변 바깥 1.25~1.75m 띠면 생략 | −1,041(−0.9%) | 0 | 45(k=2 담 몫 남음) | +23 |
| P1' band22 | 같은 띠, k 1,2,4 | −8,750(−7.3%) | 0 | 1 | +26 |
| P1'' bandL | band22 + 변 8m+, k=2는 지붕 − 지반 < 6.5 | −1,191(−1.0%) | 0 | 5 | 미측정(+30 이상 추정) |
| P2 near18 | 전봇대: k 1,4 변 1.75m 안이면 생략(띠 대신 거리 상한만, 가장 쌈) | −2,075(−1.7%) | 0 | 45 | **+19** |
| W1 | 담: 조각 중심이 c4~6(비교량) 길에서 반폭 + 1.45m 안이면 생략(`rd(…, 1.45, 6, 4, 1)`) | 0 | −17,713(−19%) | 18 | +8 안팎(미측정) |
| W2 | 담: civic 안에서 전봇대 후보를 `placePolesSteps`로 다시 만들어 조각 반경 안 전봇대면 생략 | 0 | 소수(미측정) | 소수 | **+45** |

- 담 안 전봇대 322 중 A26이 늘린 몫은 54(A5bk). 나머지 268은 A22 이후 기존.
- **15B 이하로 맞는 안 없음.** 가장 싼 P2(+19B)도 여유 15B를 넘고 k=2 담 몫 44는 못 고침. W1은 싸지만 담 19%를 잃음.
- **권고: 기록만(보류).** 전봇대 0.3m 기둥이 담 0.19m 몸체를 관통하는 시각 결함이 장면당 드묾(114,034개 중 0.28%). 바이트 여유가 생기면 P1 band18(+23B, 전봇대 −0.9%).

### 같은 판정,상수,변수를 공유하는 기능(회고 #56)
- **`lb`**: 로비 정점 v(1.26),로비 위끝 y*fA(음영 배수) 세 곳, 모두 h ≥ 20 유리 면에서만 참, 그 밖은 기존 AO 경로. 현재 데이터 출력 동일(위 해시).
- **`ao`,`glass`,`h`**: ao는 지면 음영 행,필로티(B36)와 공유, 비유리 면 불변. `h`는 워커 건물 높이(데이터), A5x와 같은 기준.
- **nit 3 측정 도구는 코드 변경 없음**: 전봇대 차단(`street-poles.js` isBlocked,edge),civic free/rd는 그대로.

## A5bm A27 짧은 리뷰 + 출력 동일 축약 후보(측정만, 코드 미반영) (기준 1f3d1794, totalJS 383,985, 여유 15B)

### A27(0702a378) 리뷰, important 0, nit 0
- 변경: 담 조각 `free(rect4(wx, wz, l/2, 0.3, …))`에 `free(rect4(wx, wz, l/4, 0.3, …))` 추가. rect4는 9점(네 모서리,변 중점,중심) → 1/4 지점이 더해져 조각 길이 방향 표본 간격이 l/2에서 l/4로.
- **전 청크 civic 비교**(`.agent-shots/a5bm-a27.mjs`, 부모 db5edf55 civic 대 A27, near 2,624청크): 항목 157,363 → 157,357(**−6**, 전부 담 조각 0.19m 두께,길이 2.85~3.74m). 추가 0, 구획선 24,985 그대로, 다른 종류 변화 0. 빠진 6곳: c_13_−7(6622.4, −3340, 커밋이 노린 곳),c_−14_−3,c_−20_3,c_19_3,c_−17_13,c_7_14, 모두 같은 원인(길 폭이 표본 간격보다 좁아 l/2 표본 사이로 빠짐)이라 정당한 제거.
- 남은 한계(기록만): 조각 길이 ≤ 약 4m이므로 표본 간격 ≤ 1m. rd 판정은 중심선 거리 < 반폭이라, 반폭 0.5m 미만 길이 표본 사이로 빠질 수 있음(이번 회차 미계측, 남은 담,길 교차 수는 세지 않음). 폭 방향은 ±0.3m 그대로.
- 공유: `free`는 캐노피,기둥,구획선과 공유하지만 이번 줄은 담 조건에만 추가됨, 다른 항목 해시 동일(위 비교,커밋 메모와 일치).

### 출력 동일 축약 후보(범위: chunk-worker 상단 공용 도우미 ~ 500줄 전 + civic 공용부. 상가,창고,학교,필로티(bldg-b),civic 담(bldg-a)은 제외)
측정: `be-run.py`(파일 바꿔 빌드 → 복원), totalJS,워커 gzip 차이. 해시: w1+g2+g3 묶음을 HEAD 대비 near 2,624,mid 2,624,DEM 869타일 비교 → **raw 차이 0**.
| ID | 위치 | 변경 | totalJS | 워커 | 판정 |
|---|---|---|---:|---:|---|
| **w1** | `quad` | `if (I[3] !== undefined)` → `if (V[3])`(V[3]은 있으면 배열, 같은 참거짓) | **−8** | −4 | **채택 권고** |
| **c1** | civic `sync` | `{ const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); }` → `&& l.includes(c)) l.splice(l.indexOf(c), 1)` | **−1**(w1과 함께 −1 더) | 0 | 채택 가능(충돌체 목록 정리, 동작 같음, 조회 1회 더) |
| g2 | `GeoBuf.v` | `return this.p.push(…) / 3 - 1`(push 순서 뒤로) | 0(단독),w1과 함께 +7(gzip 상호작용) | −2 | 보류, totalJS 이득 없음 |
| g3 | `GeoBuf.tri` | 6개 차를 `[0,1,2,0,1,2].map(…)` 구조분해로 | −9(w1과 −10, w1+c1과 −12) | −8 | **기각**, 삼각형마다 배열,클로저 생성. near 80청크 빌드 1,488~1,691ms → 1,822~2,004ms(**약 +20%**, `.agent-shots/a5bm-time.mjs` 3회 번갈아) |
| g1 | `GeoBuf.tri` | A=a*3 등 지역 변수 | +16 | +13 | 기각 |
| w2 | `grid25` | Math.floor(,/25) 도우미 f | +4 | +5 | 기각 |
| w4 | `lin` | `Math.pow(v, 2.2)` → `v ** 2.2` | 0 | 0 | 기각(차 없음) |
| w7,w8 | `pointInPoly` | `c = false` → `0`(+ `c ^= 1`) | 0 / +4 | −1 / +2 | 기각(반환형이 0/1로 바뀜, 호출부 `!pip`류는 같으나 이득 없음) |

- **권고 묶음: w1 + c1 = −9B**(여유 15 → 24B). 둘 다 출력 동일,성능 차 무시 가능. 나머지 상단 도우미(box*wq,cap,extrude,ribbon,segN,makeRoadIndex,insideWithMargin,computePosBoundingSphere)는 이미 A5e~A5be 회차에서 축약돼 1~2B 이상 남는 후보를 못 찾음.
- 같은 판정,상수 공유(회고 #56): `quad`는 box*wq,cap(box 안),도봉산 캐노피,지붕 판 등 워커 전 무창 면 공용, w1은 4점 여부 판정만 같은 의미로 바꿔 전 출력 해시 동일. `sync`는 civic 탑 충돌체 등록(onRebuild,onDispose) 전용, 메시 출력 무관, 충돌 목록 내용,순서 같음(splice 대상,위치 동일).
- 이번 회차 코드 변경 없음(측정 사본은 be-run 복원,a5be-mk 사본만, `git status` 깨끗).

## A5bn A5bm w1 단독 반영, `quad` 4점 판정 `V[3]`(출력 동일, −4B) (기준 0e1751cd = B50 899ae870 위)
- `chunk-worker.js` `quad`: `if (I[3] !== undefined)` → `if (V[3])` + 주석. V[3]은 4점 입력일 때 배열(참), 3점이면 undefined, 같은 참거짓.
- **바이트**: totalJS 383,949 → **383,945(−4B, 여유 55B)**, 워커 15,135 → 15,131. A5bm 측정(1f3d1794 기준)의 −8B보다 작은 건 B50(−36B, 같은 파일)이 먼저 들어와 gzip 문맥이 바뀐 탓, 기준을 HEAD로 다시 잼.
- **출력 동일(w1 단독)**: `.agent-shots/a5be-mk.py`로 old = HEAD 워커(diff로 HEAD와 같음 확인),cur = 작업 트리(w1만) → `a5be-cmp.mjs` near 2,624청크 **raw 차이 0**(norm 0), `a5be-cmp2.mjs` mid 2,624청크 **0**, DEM 869타일 **0**.
- 게이트: build OK, audit buildingOverlap 0,buildingOnRoadNonBridge 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS.
- 같은 판정 공유(회고 #56): `quad`는 `wq`(→ `box` 네 면),`box` 위아래 판(`cap` 지역 함수),지붕/캐노피 판 등 워커 무창 면 전부가 거침. 판정 의미가 같아 전 출력 해시 동일(위). 3점 호출(삼각 면)도 V 길이 3 → 두 번째 삼각형 없음, 전과 같음.
- c1(civic `sync`)은 리드 지시대로 bldg-a A28 뒤 따로.

## A5bo B50(899ae870) 독립 리뷰, important 0, nit 1 (출력 동일 주장 재확인)

### 전 청크 재증명(독립)
- 워커 사본: old = `899ae870^`, cur = `899ae870`(`.agent-shots/a5be/{old,cur}`에 git show로 직접 씀) → `a5be-cmp.mjs` near 2,624청크 **raw 차이 0**, `a5be-cmp2.mjs` mid 2,624청크 **0**, DEM 869타일 **0**.

### 네 변경 정확성
1. **필로티 cuts 루프(`e < 1` 종료)**, 동일.
   - 앞 변의 `if (L < 0.05) continue`(601~602줄)로 여기 L은 양의 유한값. IEEE 나눗셈은 정확 반올림이라 마지막 `L / L`은 **정확히 1** → 마지막 칸 뒤 반드시 멈춤.
   - 중간 칸은 모두 1 미만: 2.5 ≤ L에서 `.8 / L ≤ 0.32`, `(L − .8)` < L(0.8은 L의 ulp보다 훨씬 큼 → 반올림해도 L 미만), L > 9에서 `L,0.5 + 0.25 < L`. 그러니 중간에서 일찍 멈추거나 넘어가는 경우 없음. 칸 수,c 홀짝(기둥/빈 칸),a(처음 +0 = 옛 0/L = +0),e 같음.
   - 실험(`.agent-shots/a5bo-cuts.mjs`): L 2,020,012개(0.05,0.8,1.6,2.5,9 각 ±2,000 ulp 연속 + 무작위 0.05~400) 옛/새 (c, a, e) 열 **불일치 0**, 무한 루프 0, a = −0 0.
   - 잠재(현재 무관): 미래에 cuts 끝이 L이 아니게 바뀌거나 L 가드(0.05)가 빠지면(L = 0 → NaN) 루프 의미가 달라짐, 옛 식은 길이로, 새 식은 값으로 멈춤. B50 주석에 "마지막 L/L = 1에서 멈춤"이 적혀 있어 충분.
2. **발코니 `clr` 인라인**, 동일. m = `Math.ceil(L / 2)`, L = `hypot(dx, dz)`(601줄, 같은 dx*dz) = 옛 기본값 `ceil(hypot(dx, dz) / 2)`. e .05 → `(t + .05) / (m + .05 + .05)` 같은 평가 순서, d 0.25,p .1,[0.1, d] 순서 같음. `clr` 다른 호출처 없음(grep 0) → 정의 삭제 안전.
3. **옥상 간판 틀 조건 바깥 if로**, 동일. 블록 안은 w*px,pz 순수 계산 + 주석 + 그 if뿐(블록 뒤 다른 문 없음, 624~631줄) → 조건 거짓일 때 하는 일 없음은 전과 같음. 조건 식 순수(부작용 없음).
4. **창고 셔터 기둥 a*c 인라인**, 동일(같은 식, 같은 인자 순서).

### nit
- **nit 1(주석 고아)**: `clr` 정의는 지웠는데 설명 주석 3줄(`chunk-worker.js` 516~518, [BLDG-A8],[BLDG-B10] "…발코니 띠,차양 공용 / e: 검사점을…")이 그대로 남아 다음 줄 `inR` 설명처럼 읽힘. 또 "차양 공용"은 옛 설명(현재 발코니 띠만). 677줄 인라인 옆으로 옮기거나 지우면 됨(주석이라 0B). 680줄 "clr 검사점" 언급도 이름만 남음.

### 같은 판정,상수 공유(회고 #56)
- cuts,PILOTI 칸: 필로티 빈 칸 후퇴(B36 insideWithMargin 0.7),기둥 측면, 같은 a*e를 그대로 받음 → 해시 동일로 확인.
- 발코니 검사점: 띠(B14 q = .1/L 끝 줄임)는 검사와 별개 식, 불변. `inB`,`street`는 차양,간판 등과 공유하나 호출 인자 같음.
- 간판 틀 조건(h 12~26,n < 6,r2 > 0.8): r2는 워커 B47 필로티 선택과 같은 변수지만 읽기만(civic A26 담의 r2는 같은 식의 별도 변수).

## A5bp A5bo nit 1 옛 clr 주석 정리(0B) + A5bm c1 civic 충돌체 목록 정리(−4B) (기준 a4764872 = A28 d9a71843 위)
- **nit 1**(`chunk-worker.js`): `inR` 위에 고아로 남은 [BLDG-A8],[BLDG-B10] `clr` 설명 3줄 삭제. 발코니 띠 `q` 줄의 "clr 검사점"을 "발코니 검사점 …, [BLDG-A8,B10] 검사는 B50부터 위 if 조건에 인라인: 변 앞 2m 이하 간격,깊이 0.1,0.25m 2줄이 건물 밖,차도(패드 .1) 밖, 끝점 안쪽 .05로 오목 모서리 자기 날개 회피"로(지운 설명의 요지를 사용처로 옮김).
  - 빌드된 워커 파일 **바이트 동일**(md5 a325efb5e520, HEAD와 같음), 주석만이라 해시 증명 대신 산출물 동일로 확인.
- **c1**(`civic-props.js` 99줄 `createCivicProps`의 `sync`): `if (want.get(c) !== l) { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); }` → `if (want.get(c) !== l && l.includes(c)) l.splice(l.indexOf(c), 1)` + 주석.
  - bldg-a A29(담 루프, 80줄대)와 겹치지 않음, `placeCivicSteps` 밖 래퍼 함수, 담 루프 줄 미접촉.
  - **바이트**: totalJS 383,915 → **383,911(−4B, 여유 89B)**, 워커 15,131 그대로. (A5bm 때 1f3d1794 기준 −1B였는데 A28 축약 뒤 gzip 문맥이 바뀌어 −4B.)
  - **동등성**: 배치 결과(compute)와 무관한 충돌체 등록 목록 정리라 청크 해시 대상 아님 → `.agent-shots/a5bp-sync.mjs`로 옛/새 정리 줄을 무작위 2,000회 × 40단계(충돌체 12,목록 3, 다른 경로가 넣은 중복 포함) 돌려 목록 상태 **불일치 0**. 의미: 있으면 첫 위치 1개 제거, 같음(indexOf가 한 번 더 도는 것만 다름, 목록은 장면 탑 수 수준이라 무시 가능).
- 게이트: build OK, audit buildingOverlap 0,buildingOnRoadNonBridge 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS.
- 같은 판정 공유(회고 #56): `sync`는 civic 탑 충돌체의 onRebuild,onDispose 두 경로만(src에 다른 sync 정의 없음, grep), 두 경로 모두 같은 함수라 함께 같은 동작. 워커 주석 정리는 출력 무관.

## A5bq B52(eb3934d3) 독립 리뷰, important 0, nit 3 (+ 한옥 창 변화 판단 요청)

### 근거
- 외벽 창 텍스처: 층마다 유리 v 0.28~0.77(`wall-units.js:57` 주석, B36 `floorA * .77`과 같음), v = (y − gc)/floorA(641줄 `wv`). 그러니 새 층고 floor 3.1이면 창 = 지면 위 **0.87~2.39m**, 2층 유리 시작 = 1.28 × 3.1 = **3.968m**.
- h < 6이면 `detailFacade`가 거짓(h ≥ 6 조건) → facadeTop = top(코핑 없음), facadeH = top − gc.
- 계측(`.agent-shots/a5bq-b52.mjs`, 계측 워커 `.agent-shots/a5bq/w`, floorA 줄 앞 k=2 동마다 `__Q.push`만, near,mid 2,624청크): k=2 동 474,600(near). floorA가 바뀐 동 **near 50,907, mid 50,907**(같은 규칙, 커밋 "near,mid 같음" 확인). 커밋의 50,793과 114 차이, 셈 방식 차이로 보임(나는 "옛 floorA ≠ 새 floorA" 동 수, 유리 0). facadeH 분포: 3.25~3.75m에 91%(46,161), 2.0~2.75m 393.

### 경계 검토
- **`facadeH < 4`(위 경계)**: 의도("4m 이상은 그대로, 2층 창 잘림 방지")는 맞지만, 정확한 무절단 경계는 3.968m. facadeH ∈ [3.968, 4)인 **346동**은 맨 위에 2층 유리가 ≤ 3.2cm 띠로 보임(외벽 위끝에서 잘림). → **nit 2**.
- **아래 경계(없음)**: 옛 식은 facadeH ≤ 0.6 × 3.1 = 1.86에서 이미 floor였으므로 바뀐 범위는 (1.86, 4). facadeH < 0.77 × 3.1 = 2.387이면 새 창 위끝 2.39m가 외벽 위를 넘어 **창이 지붕선에서 잘림, 9동**(전부 h = 3.5,facadeH 2.06~2.38, 경사지에서 gc가 높은 동; 예 c_−16_9 2동,c_−17_15,c_−4_12,c_−7_13,c_−9_16,c_10_−11,c_12_−10,c_1_20). 옛 식(floorA = facadeH)에선 창 위끝 0.77,facadeH라 잘림 0 → B52가 새로 만든 것. 커밋의 "잘린 창 11동"과 수가 가깝고 같은 현상으로 보임(gw 한옥 0). → **nit 1**.
- **`h < 6`**: facadeH < 4만으로는 대신 못 함, h ≥ 6인데 facadeH < 4(코핑 0.9 뺀 경사지 동) **33동**이 있어 h < 6을 빼면 출력이 바뀜(축약 불가). 반대로 h < 6,facadeH ≥ 4 6,390동은 그대로(의도대로).

### C37 기와 한옥 창살창
- 바뀐 동 중 **gw(실제 기와지붕 한옥) 6,815동**, roofIsGiwa(기와 지붕색 포함) 12,517동. C37은 가로 칸 폭(gw면 칸 2배 밀도)만 바꾸고 세로는 floorA를 그대로 써서 B52가 한옥에도 적용됨. 커밋 메시지는 "단층 주택"만 말하고 한옥은 언급 없음.
- 영향: 전형 facadeH 3.3m에서 옛 창 0.92~2.54m → 새 0.87~2.39m(위끝 15cm 낮아짐, 높이 1.63 → 1.52m). 한옥 창호는 실제로 처마 밑까지 키 큰 띠살문,창이 흔해 "낮아짐"이 사실성에 꼭 맞진 않지만, 처마가 위끝을 가리는 각도가 많아 눈높이에서 차이 작음. **결함은 아님, 의도에 포함할지 리드/bldg-b 판단**(빼려면 `!gw` 추가, 바이트 미측정 약 +4B 추정).
- gw 한옥은 잘린 창 9동,띠 346동 어느 쪽에도 0(위 잘림 9동 gw 0).

### nit 정리, 수정 바이트(be-run, 기준 d020fd71 383,922)
| | 내용 | 수정안 | totalJS |
|---|---|---|---:|
| nit 1 | 외벽 2.39m 미만 9동 창 위끝이 지붕선에서 잘림(새 결함) | `&& facadeH > 2.4` | +6 |
| nit 2 | facadeH 3.968~4 346동 맨 위 2층 유리 ≤ 3.2cm 띠 | `facadeH < 3.96` | +10 |
| 둘 다 | | `facadeH < 3.96 && facadeH > 2.4` | +7 |
| nit 3 | 커밋 수 50,793 vs 재계측 50,907(114 차이) | 기록만(셈 기준 명시 권장) | 0 |
- 권고: nit 1+2 묶음 +7B(여유 78 → 71B)는 해볼 만함. 9동,346동 모두 작은 결함이라 우선순위 낮음.

### 같은 판정,변수 공유(회고 #56)
- `floorA`는 창 v(641줄),필로티 보 밑 `floorA * .77`(646줄),유리 로비 `1.8 * floorA`(639,646줄),발코니 층선 `gc + f * floorA`(680줄)과 공유. B52 범위(k=2,h < 6)에선 필로티(h ≥ 9),로비(유리 h ≥ 20),발코니(k=1 h ≥ 15) 모두 해당 없음 → 커밋의 "해시 동일" 주장과 일치(조건상 겹침 0).
- `wall-units.js` 실외기,2층 창살 판은 자체 층고(facadeH/rows, 3.1 기준)를 쓰지만 대상이 h 9~20m(37줄)뿐 → B52 범위(h < 6)와 겹침 0, 영향 없음.

## A5br B52 경계 합본 수정 `facadeH < 3.96 && facadeH > 2.4`(A5bq nit 1,2, +7B) (기준 5de03341)
- `chunk-worker.js:576` floorA 조건 `facadeH < 4` → `facadeH < 3.96 && facadeH > 2.4` + 주석. 범위 밖 동은 옛 층고(facadeH/rows, 창이 외벽에 맞게 늘거나 줄어 잘림 없음).
- **바이트**: totalJS 383,922 → **383,929(+7B, 여유 71B)**, 워커 15,143 → 15,150.
- **잘림,띠 0**(`.agent-shots/a5br-b52.mjs`, a5bq 계측 워커 + 새 규칙, near,mid 2,624청크): 창 위끝 지붕선 잘림 9 → **0**, 2층 유리 띠 346 → **0**. B52 적용 동 50,907 → 50,486(near,mid 같음), 그중 gw 한옥 6,815 → 6,760.
- **바뀐 동 421**(B52 대비): 잘림 9 + 띠 346 + 여유 띠 66(facadeH 2.387~2.4,3.96~3.968, 결함은 아니었으나 경계를 둥근 수로 잡아 함께 옛 층고로). 모두 바뀐 청크 276개 안.
- **대상 외 동 해시 동일**(`.agent-shots/a5br-cmp.mjs`, HEAD 워커 대 작업 트리, 전 버퍼 경로별 성분 비교): near,mid 각 2,624청크 중 다른 청크 **276 = 대상 동이 있는 청크 276과 정확히 같음**, 다른 배열은 **`wall.uv`만**(성분 11,012, near,mid 같음), 위치,법선,색,인덱스,detail,충돌체,다른 버퍼 전부 동일. floorA는 이 범위에서 창 v(641줄)만 바꾸므로 기대와 일치.
- 게이트: build OK, audit buildingOverlap 0,buildingOnRoadNonBridge 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS.
- 같은 판정,변수 공유(회고 #56): `floorA`의 다른 사용처(필로티 보 밑 h ≥ 9,유리 로비 h ≥ 20,발코니 k=1 h ≥ 15)는 k=2,h < 6과 겹침 0, 위 비교에서 wall.uv 외 차이 0으로 확인. `wall-units.js` 층고(h 9~20)와도 겹침 0. 한옥 창 변화는 리드 결정대로 수용(DECISIONS).

## A5bs [FUN] 사전 조사, 골목 담 위 걷기/파쿠르 (측정만, 코드 미반영) (기준 f39a8866, 여유 71B)

### 현재 상태(코드 + 실브라우저)
- **담 충돌체 없음**: civic 항목 중 충돌체(`sc`)를 단 건 옥상 탑(44줄)뿐. 담 `add(…, 200)`(84줄)은 `sc` 없음 → `streamer` ChunkCollider에 안 들어감 → **보행이 담을 그대로 통과**.
- **점프**: `main.js:825` 도약력 6, 중력 20 → 최고 6²/40 = **0.9m**(물탱크,한옥 gw 위만 10 → 2.5m). 담 윗면 = 지면 + 1.5m(높이 2.1,0.6 매립) → 충돌체가 있어도 지금 점프로는 못 올라감.
- **착지 규칙**: `roofAt`은 발이 지형 + 1m를 넘을 때만 조회(`main.js:820`), 후보는 top ≤ 발 + 0.6. 가로 막힘(`push`)은 `y = 발 + 0.5 > top`이면 건너뜀. 그러니 1.5m 담에 서려면 발이 1.0m를 넘는 순간 담 풋프린트 위에 있어야 함 → 도약력 ≥ √40 = 6.33.
- **실브라우저(현재 dist, `.agent-shots/a5bs/wall.py`)**, 지점 3곳(6622,−3340 아파트 담, −1033,−23, 1180,−742) 각 가장 가까운 담 조각(길이 2.5m+, 한쪽 0.8~2.4m 평지):
  - 걷기 2초: **3곳 모두 담 통과**(d 1.2 → −1.14, 집 외벽 r 0.35 앞에서 멈춤).
  - 달리며 점프: 최고 0.82~0.86m, 담 위 착지 0.
  - 컷: `.agent-shots/a5bs/cur/w-0-inside.png`(담 몸통 속에 선 플레이어, 충돌체 없음). (cur의 w-1,w-2 컷은 로딩 화면이 덮인 첫 실행 것이라 무효.)

### 최소 구현안과 실측(임시 빌드 `/tmp/claude-1000/s/311455680839/scratchpad/dist-fun`, src는 HEAD로 되돌림)
- **F1 담 충돌체**: 담 `add`에 `{ sl: list, sc: { pts: rect4(wx, wz, l/2, .3, ux, uz).slice(0, 4).flat(), x0: wx − 3, z0: wz − 3, x1: wx + 3, z1: wz + 3, top: heightAt(wx, wz) + 1.5 } }`(탑과 같은 등록 경로 `sync`). 풋프린트 폭 0.6m(보이는 0.19m보다 넓게, 서 있기 쉬움, 막힘은 담 몸통 0.2m 앞).
- **F2 점프 6 → 7**(최고 1.225m, `main.js` 숫자 하나).
- **바이트**(be-run, 기준 383,929): F1 **+46**, F2 **0**, F1+F2 **+46**, F1을 탑과 공용 도우미 `cb(x, z, a, b, ux, uz, top, e)`로(탑 상자 2.3 → 3, 사전 거르기만 넓어져 판정 같음) **+42**, F1+F2 + 담 윗면 도약 10(`sc.w`,`lastRoof?.w`, 담 → 단층 지붕 연결) **+50**.
- **실브라우저(F1+F2 빌드, 같은 3곳)**:
  - 걷기: **3곳 모두 막힘**(d 0.66 = 0.3 + 0.35 + 0.01에서 멈춤).
  - 달리며 점프: **3곳 모두 담 위(+1.50m) 착지**. 다만 달리기 9m/s면 0.6m 폭을 4프레임에 지나 반대편으로 떨어짐.
  - 착지 순간 키 떼고 담 방향 걷기(climb): 2곳 착지 후 **31~33프레임(약 0.5초,2.2m) 윗면 걷기** 뒤 조각 끝(문,T 캐노피 틈 또는 담 끝)에서 떨어짐. 1곳(1180,−742)은 시작 위치에서 착지 실패(접근 각도), 조작 감도 문제로 기록.
  - 컷: `.agent-shots/a5bs/fun/w-1-ontop.png`(적벽돌 단독주택 담 위에 선 플레이어, 배치 컷: 위치를 담 윗면에 놓고 찍음), `fun/w-*-front.png`(담 앞).

### 재미 판단, 위험
- 지금은 담이 "유령"(통과)이라 그 자체가 결함에 가까움 → F1만으로도 사실성 이득. 파쿠르는 F1+F2(+46B)로 "뛰어올라 담 위 걷기"까지는 됨. 담 → 지붕 연결(+4B 더)이면 북촌 지붕 놀이(C39)처럼 골목 → 담 → 단층 지붕 동선.
- **위험 1, 옥상 콤보 오인**: 담 착지도 `wasAir && g === roof` → `roofHop`이 담 조각마다(x0 다름) "🦘 옥상 연속 착지"를 셈 → 담 조각 사이 점프로 콤보 부풀리기. 막으려면 `roof − terrain < 2`면 roofHop 생략 등(바이트 미측정, 약 +10B 추정). `landedOnRoof`는 상대 높이 8m 미만이라 도장 없음, `tankCheck`는 tank,gw 없어 무관.
- **위험 2, 점프 7 전역**: 모든 지면 점프가 0.9 → 1.225m. 1.5m 미만 충돌체(옥상 난간 1m는 이미 넘음)에 새로 올라설 수 있게 됨, 현재 지상 충돌체는 건물,탑뿐이라 영향 작음(미계측). 담 근처만 올리려면 바이트 더 듦.
- **위험 3, 차량,소품 판정 순서**: `setChunk`가 지상 목록 `_gNum`을 그 순간 복사 → civic이 나중에 넣은 담은 보통 `_gNum`에 없음(차량 `push(c.pos, 1.6)`,소품 isBlocked는 담 무시). 청크를 다시 setChunk하면 담이 `_gNum`에 들어가 차가 골목 담에 걸릴 수 있음 → 구현 때 담에 `bx`류 표시로 지상 목록에서 빼는 게 안전(+수 B).
- **위험 4, 비용**: 장면 담 조각(반경 200m) 수백 개가 9청크 push 루프에 더해짐, 매 프레임 비용 미계측(perf 게이트로 확인 필요).
- 판정 공유(회고 #56): `sync`(civic 탑 등록),`push`,`roofAt`,`roofHop`,`landedOnRoof`,`tankCheck`,`slopeTop`(ridge 없으면 top),main 점프식(물탱크,gw 10과 같은 줄).
- **권고**: [FUN] 회차로 F1 + F2 + 콤보 제외(합 약 +56B, 여유 71B 안) + 담 `_gNum` 제외 확인. 담 → 지붕 도약(+4B)은 선택.

## A5bt [FUN-58] 담장 위 걷기 시제품 패치(사본만, 통합 트리 미반영,미스테이징) (기준 98a08ab0 A29, 여유 79B)

### 패치 `.agent-shots/a5bt/a5bt-fun.patch`(사본 `.agent-shots/a5bt/src/{civic-props,main}.js`, `git apply --check` OK)
- **civic-props.js**:
  - 공용 충돌체 도우미 `cb(x, z, a, b, ux, uz, top, bx, e) → { sl: list, sc: { pts(회전 사각 네 모서리), x0..z1 = ±3m, top, bx, ...e } }`를 `placeCivicSteps` 안에 둠(`list` 참조).
  - 옥상 탑: `cb(tx, tz, 1.6, 1.6, ux, uz, top + th, b.x0, { rt: top, bz: b.z0 })`, 키,값 같고 경계 상자만 ±2.3 → ±3(push,roofAt의 사전 거르기만, 판정은 pts*top이라 결과 같음).
  - 담(F1): `cb(wx, wz, l / 2, .3, ux, uz, heightAt(wx, wz) + 1.5, wx)`, 풋프린트 폭 0.6m, 윗면 지면 + 1.5m, **bx = 조각 중심 x → 지상 목록 `_gNum` 제외**(차량 push,소품 isBlocked는 담 무시, setChunk 재실행 때도 bx로 걸러짐, A5bs 위험 3 해소). roofHop 같은 건물 판정에도 조각마다 다른 값.
- **main.js**:
  - F2 지면 점프 6 → 7.
  - 콤보 제외: `if (wasAir && g === roof && roof - terrain > 2)`, 지면 2m 미만 착지(담 1.5m)는 roofHop,landedOnRoof,tankCheck 모두 생략. 콤보를 끊지도 않음(옥상 → 담 → 옥상은 이어짐, 설계 선택).
- **바이트(최신 98a08ab0 기준)**: totalJS 383,921 → **383,969(+48B, 목표 ≤ 50 충족, 반영 후 여유 31B)**, 워커 불변. (A29 전 f39a8866 기준으로는 +46B.) 구성: 담,탑 도우미 +38, 점프 0, 콤보 조건 +7(나머지는 gzip 상호작용).
- **게이트(패치 임시 적용 → 측정 → 되돌림,dist 재빌드)**: build OK, audit buildingOverlap 0,buildingOnRoadNonBridge 0, 워커 기준선 "늘어난 유형,서명 없음", perf PASS(totalJS 375.0KB < 375KB, DC 104).

### 전역 점프 0.9 → 1.225m 영향(`.agent-shots/a5bt/jump.mjs`, 워커 충돌체 near 2,624청크 658,142동, DEM 높이)
- 닿는 높이 = 최고점 + 착지 step 0.6: 1.5 → **1.825m**. 실브라우저 평지 점프 최고점 **1.167m**(옛 실측 0.85m, PROGRESS #49, 한옥,물탱크 10은 2.42m 그대로).
- **A 지면 → 건물 지붕**: 옛 점프는 발이 지면 + 1m를 못 넘어 `roofAt` 조회가 아예 없음 → 새로 닿는 동만 셈: **2동**(k 4,7 각 1, 반지하처럼 한쪽 처마가 지면에 가까운 동). 기와 한옥(gw) 0.
- **B 옥상 → 이웃 옥상**(상자 1m 안, 출발이 평지붕,비gw): 높이 차 (1.5, 1.825] 새로 닿는 쌍 **30,350**(기존 0.25~1.5 196,526의 15%), 옥상 건너뛰기(FUN-05 콤보) 동선이 늘어남. 재미 쪽 이득이지만 콤보 난도 약간 낮아짐.
- **C 옥상 → 부속(물탱크 등, 파라펫 제외)**: 새로 닿음 **0**(물탱크 191,957개 전부 기존 1.5m 안). civic 옥상 탑은 th = 4 + 0.3h ≥ 4m라 무관.
- 물탱크,gw 위 도약 10(2.5m) 규칙은 그대로(같은 줄 삼항의 다른 쪽).

### 실브라우저(임시 빌드 `/tmp/claude-1000/s/311455680839/scratchpad/dist-fun`, `.agent-shots/a5bt/fun.py`, 3지점)
- 걷기: **3곳 모두 담 앞 0.66m에서 막힘**(통과 0).
- 달리며 점프: **3곳 모두 담 위(+1.50m) 착지**. 착지 뒤 담 방향 걷기: 1180,−742는 **90프레임(1.5초) 내내 윗면**, 나머지 2곳은 31~33프레임 뒤 조각 끝에서 떨어짐(담이 문,T 캐노피,A29 생략으로 끊긴 곳).
- 담 사이 점프 2회: 콤보 토스트 없음(지면 2m 미만 제외 동작).
- **충돌 루프 비용**(보행 push 2만 회 평균, 담 충돌체 있음/뺌): 6622,−3340(3×3 충돌체 8,509 중 담 95) 31.3 vs 28.5µs(**+2.8µs**), −1033,−23(담 18) 58.6 vs 57.2µs(+1.4), 1180,−742(담 5) 31.2 vs 29.6µs(+1.6). 프레임당 보행 push 1회 기준 ≤ 3µs, 16.6ms 예산 대비 0.02%. (swiftshader,같은 CPU 노이즈 포함.)
- **영상/컷**: `.agent-shots/a5bt/video/climb.gif`(480×270, 56프레임, 담 앞 달리기 → 점프 → 적벽돌 담 위 착지 → 담 위 걷기, 프레임은 렌더 직후 canvas toDataURL로 동기 캡처: 비동기 스크린숏은 대기 중 게임 루프가 키 입력으로 물리를 돌려 위치가 튀어서), `video/strip.png`(GIF 3프레임), `shots/f-*-front.png`,`f-*-ontop.png`(배치 컷). Playwright 영상(webm)은 ffmpeg 미설치라 다운로드 대신 GIF로.

### 같은 판정,변수 공유(회고 #56)
- `cb`,`sc`: 옥상 탑 충돌(push,roofAt,roofHop bx)과 공유, 키,값 같음, 상자만 넓어짐(사전 거르기). `sync`(onRebuild,onDispose)는 담 수만큼 등록 늘어남.
- `bx`: streamer `_gNum` 필터,push의 옥상 부속 높이 조건(`y < rt ?? top − 3`, 담은 top − 3이 지면 아래라 항상 막힘),roofHop 같은 건물 판정.
- 점프식(main 825줄): 물탱크,gw 10과 같은 줄, 그쪽 불변. 착지 if(829줄): 낙하산 착지 경로(794줄)는 별도라 콤보 제외 미적용(낙하산으로 담에 내릴 일은 드묾, 기록).
- 지면 2m 조건: landedOnRoof(8m 이상만 도장),tankCheck(물탱크,gw)도 함께 건너뜀, 지면 2m 미만 물탱크 0(C), gw 지면 1.825m 이하 0(A). 1.825~2m gw는 미계측.

## A5bv main(63694013) 병합 충돌 해결 (기준 HEAD 9dce86f0, 커밋 전,스테이징까지)

### 해결 결과
- UU 6개 모두 해결,`git add`. 미병합 경로 0, 작업 트리 미스테이징 변경 0. 커밋,reset,merge --abort,push 안 함.
- **chunk-worker.js**(56덩어리): `.agent-shots/a5bv/resolve-worker.py`(diff3 입력) + 사후 보정. 공용,지형,도로 덩어리는 main, 건물 덩어리는 양쪽 합침.
  - main 살림: ARCH-3 `buildChunkMesh(buf, lod, skip)`,veto,`archVeto`, JS-DIET-W(`ROOF_PALETTE`는 init 수신), FACADE_PILOTI/GABLE/HIP,`proceduralFacade`, FUN-06 `win`,FUN-10 `ledge`(lb*lt),FUN-11 `pil`, T57 발코니 유리 띠, 박공 용마루 끝 보정(우리 `hl`과 합침), 도로 `ways`/`onRoad` 격자.
  - 우리 것 유지: 상가 띠 지오메트리(B22,B38,B43, 밑변,위끝,shopOK), 담,파라펫,옥상 부속 충돌체, 한옥 gw 판정 등 건물 덩어리 전부.
  - main T58 공장 슬랫(a4b2e78f)은 **뺌**: 우리 T58(c0f2cc10, k=6 셔터 두 띠)과 같은 기능이고 같은 면에 겹침. 주석으로 기록. → B60 ③ 현황 참고.
  - 충돌체 필드: main(`proceduralFacade`,`pil`,`win`)과 우리(`k`,`gw`) 모두 유지. `coll.push({ pts, x0, z0, x1, z1, top: top + hipRise, ridge, k, gw, proceduralFacade, pil, win: win * rows })`.
- **C60 반영**(bldg-c): ① ARCH skip 경로 충돌체에 `k`,`gw` 추가 ② skip 판정을 `gw` 계산 뒤로 옮기고 기와 한옥(`gw`)은 교체 제외(veto) ③ 상가 띠 동 제외는 하지 않음 ④ hlod.bin은 HEAD 것.
- **streamer.js**(2): push에 main `b.ledge` 건너뜀 + 우리 `bx`/`rt` 조건. roofAt에 main 디딤판 착지 높이식 + 우리 `b.in && y < Infinity` 제외,`pointInPoly` 재사용. 셰이더,재질 영역은 main과 바이트 동일(우리 쪽 변경 없음, installShopDetail 포함).
- **main.js**(2): 점프 `물탱크,gw 10, FUN-10 디딤판 12, 그 외 7(FUN-58)`. 착지는 main `recordRoofLanding`(ledge면 return) + FUN-58 `roof − terrain > 2` 조건.
- **han-geo.js**(1): main(JS-DIET-2 han-river.json 주입 구조).
- **vite.config.js**: main `glslMinifyPlugin` 하나만. 바이트(total/worker): main만 408,015/15,619, 우리 glslTrim만 410,361/15,619, 둘 다 408,015/15,619 → glslTrim은 효과 0이라 빼고, 참조가 문서뿐인 `scripts/vite-glsl-trim.mjs`도 `git rm`(지시 외 판단, 남기려면 `git restore --staged --worktree`로 되돌리면 됨).
- **hlod.bin**: HEAD(C21~C30b, 21,745블록, md5 c5eb65d1…)로. 참고: main `scripts/style-hlod.mjs`가 우리 블록 위에도 돈다(21,745 전부 단일 매치,3,833블록 아키타입 색,지붕 높이 적용, 재실행 `--check` 통과), C60 ④에 따라 적용 안 함, 나중에 원하면 `node scripts/style-hlod.mjs` 한 번이면 재생성 가능.

### 마커 밖 의미 충돌 보정(A5aq 4건 + 추가 발견)
1. `insideWithMargin` 끝 `return pointInPoly(…)`, main은 `pointInPoly = insideWithMargin(…, 0)`이라 **무한 재귀**(전 청크 워커 예외 "Maximum call stack size exceeded"). main 형태 `return inside`로.
2. main T57 유리 띠의 `ox / 2`(main BALC_OUT 변수), 통합본엔 `ox` 없음(전 청크 "ox is not defined"). `nx * .1`(= 0.2/2)로.
3. `street`/`mainSt` → main `onRoad(x, z, p, 4|3)` 별칭(우리 `makeRoadIndex` 제거). **출력 영향 있음** → 아래 상가 해시.
4. `hanAt` → `inHanWater`/`hitHan`, 쓰이지 않는 `cvAt` 삭제, `_gc` 선언 복원.
5. (추가) main.js `getRoofProgress`의 `tanks ??=`, 통합본은 `stores[키]`(C33)라 미정의 → quests 패널 토글 시 ReferenceError(perf 실브라우저에서 발견). `stores[TANK_KEY] ||= loadStore(…)`로.
- FUN-10 ledge 제외: `street-props.js` `isBldg`,이웃 `blds`(bAt 격자) 필터, `tests/worker-geometry-check.mjs` 건물 필터에 `!ledge`.
- `tests/worker-geometry-check.mjs` init을 main 계약으로(`self.location`, 메인 디코드 overview, `roofPalette`), 가드 값 무변경.
- 검증 도구: `.agent-shots/a5bv/undef.mjs`(rolldown parseAst 스코프 인식 미정의 식별자 검사, `tanks` 되돌린 사본에서 검출 확인) → 병합 src 전 파일 clean(streamer `meta`는 import.meta 오탐).

### 게이트
- `npm run build` OK.
- `audit-conflicts`: buildingOverlap 0, buildingOnRoadNonBridge 0.
- `worker-geometry-check --all --baseline`(C60 반영본): rc 0, 오류 청크 0, underground 9→9, inBuilding 6667→17, lowOverRoad 1138→0, flippedNormal 0, 늘어난 유형,서명 없음.
- perf: 가드 상향(사용자 승인 2026-12-08) 반영, totalJS 390→400KB, 워커 15→15.5KB(15,872B), 주석 '임시, JS-DIET 때 복귀'. 다른 가드 무변경. 병합본 totalJS 408,030B(398.5KB), 워커 15,618B(15.3KB) / main 386.8KB,14.8KB. 재현 결과는 아래 "perf 재현".

### 실브라우저
- **civic 4지점**(A5aq 지점, high, `.agent-shots/a5bf/ex.py`): HEAD 대 병합본 **항목 집합 완전 동일**, (−8250,8750) 163=163, (−1033,−23) 144=144, (0,0) 65=65, (1180,−742) 71=71. A5aq 측정 병합의 199→67 등 회귀 해소(ledge 필터).
- **야간 Mid 창 조명**(C63): `.agent-shots/a5bv/night/cmp-0-t2.png`,`cmp-1-t2.png`(위 main,가운데 HEAD,아래 병합). 병합본은 main과 같은 **창별 조명**, HEAD의 평평한 주황 발광은 사라짐(셰이더가 main과 동일).
- **주간 거리**(`.agent-shots/a5bv/day/cmp-{0,1,2}-t0.png`): main 쪽 유리 1층 상가,볼라드,화분,벽돌 텍스처,아키타입 건물과 우리 쪽 돌출 간판,차양,실외기,상가 띠(아키타입 교체 안 된 동),담이 함께 보임. 아키타입으로 교체된 동은 우리 상가 띠가 없음(C60 ③ "ARCH 몫"대로).

### B60 확인(bldg-b)
- ① installShopDetail: main 것(streamer 셰이더 영역 main과 바이트 동일).
- ② 상가 띠 지오메트리 코드: 우리 것(shopB 호출부 HEAD와 동일).
- ③ k=6 셔터 이중: **이 병합본엔 이중 없음**, main T58 슬랫을 해결 단계에서 뺐음(위). B61로 정리할 계획이면 이미 정리된 상태. main 슬랫을 되살려 "그대로"로 맞추길 원하면 알려 주면 됨.
- **상가 메시 해시**(near 전 청크, HEAD 워커,HEAD 계약 대 병합 워커,main 계약, `.agent-shots/a5bv/shop-cmp.mjs`): 2,321청크 중 **2,219 동일, 102 다름**(빈 청크 303 제외). 다른 청크는 상가 띠 1면 정도 많음(예: c_−10_−9 정점 4944→4956).
  - 원인 확정: 보정 3(`street`/`mainSt`를 main `onRoad`로), main `ways`(한강 수면 밖으로 쪼갠 도로) 기반 격자라 우리 `makeRoadIndex(ch.roads)`와 도로변 판정이 조금 다름. 사본에서 `makeRoadIndex`를 되살리면 **2,321청크 전부 동일**.
  - 측정한 선택지: (a) 그대로(main 도로 목록 기준, 0B) (b) `makeRoadIndex` 복원으로 HEAD와 해시 동일, 워커 +176B, totalJS +174B.
  - **리드 결정: (a) main `onRoad` 그대로, 102청크 상가 띠 변화 수용**(DECISIONS 기록은 리드). (b)는 사본 측정만 했고 src에는 적용 안 함.

### 같은 판정,상수,변수를 공유하는 다른 기능(회고 #56)
- `onRoad`(보정 3): main 도로변 판정 사용처 전부(main 기능) + 우리 상가 띠 `fr(street|mainSt)`, 우리 쪽 출력만 바뀜(상가 102청크). `shopOK` 이하 띠 지오메트리 식은 불변.
- `isBldg`,`blds`(ledge 제외): 소품 레이어 전부(alley-pots,wall-units,apt-numbers,civic 등), civic 4지점 HEAD와 동일 확인, ledge는 main에만 있던 충돌체라 HEAD 출력과 같아지는 방향.
- `insideWithMargin`/`pointInPoly`: 옥탑방,실외기,파라펫,streamer 충돌(push,roofAt), 식 동일(main 형태), worker-geometry-check 증가 0.
- ARCH skip(C60): veto 늘어남(기와 한옥은 인스턴스 대신 기존 메시), 메인 arch-instancing이 veto 동을 뺌. skip 경로 충돌체 `k`,`gw`는 소품 isBldg,k 판정,콤보가 읽음(gw는 이 경로에서 늘 false).
- 점프식,착지식: 물탱크,gw 10(우리),디딤판 12(main),지면 7(FUN-58) 한 줄, `recordRoofLanding`의 ledge return(main)과 지면 2m 조건(우리)이 같은 호출에 겹침.
- `getRoofProgress.tankN`: quests 패널, `stores[TANK_KEY]`는 tankCheck와 같은 캐시를 공유(값 동일).

### perf 재현 (실제 `tests/perf-budget.mjs`, 상향 가드, swiftshader 같은 환경,순차 실행)
| 회차 | 병합본 | main 63694013 |
|---|---|---|
| 1 | FAIL Avatar geometry leak 146→148 | PASS |
| 2 | FAIL Avatar geometry leak 145→147 | FAIL SENTINEL-08b flight commit 5.1ms > 1.8ms |
| 3 | **PASS(전 항목)** | PASS |
- 그 전 계측 사본 실행(바이트 단언만 로그로 바꾼 사본 7회) 포함 병합본 누계: Avatar +2 실패 6회, SENTINEL-08b 실패 2회(2.3ms,4.6ms), 스트리밍 정지 1회(tanks 수정 전).
- 병합본 PASS 회차 수치: boot 6,508ms, drawCalls 118(shot 112,avatar 139,campus 50,lotte 69 / 목표 ≤120,상한 220), T50 모바일 104(<120), triangles 1,876,474, zero-hitch geo 178/tex 55, flight500 leg1 cpuMax 1.8ms(p95 0.8),leg2 0.4ms, totalJS 398.5KB(<400), 워커 15.3KB(<15.5), bootJS 213.8KB, entry 42.7KB. main: drawCalls 117, flight cpuMax 0.5~0.7ms, geo 169/tex 51.
- **SENTINEL-08b 판단**: main 자체도 3회 중 1회 실패(5.1ms) → 타이밍 단언이 이 환경(swiftshader,CPU 공유)에서 흔들림. 병합본은 커밋 부하가 조금 큼(PASS 회차 leg1 1.8ms 대 main 0.5~0.7ms, 병합본 near 청크 메시,버퍼가 더 많음: geo 178 대 169). 병합 회귀라기보다 경계 근처 노이즈 + 병합본 여유 축소.
- **Avatar geometry +2 원인 확정**(계측 사본 `.agent-shots/a5bv/perf-budget-bv.mjs`, `addEventListener('dispose')` 훅으로 첫 GPU 업로드 추적): 두 스냅샷 사이 업로드 3건 = **스냅샷 1 시점에 이미 장면에 있던 청크 메시 2개**(`Mesh<Group<chunk-streamer`, 정점 22,796,768, 속성 position,surfaceDetail,normal,color,uv, near 청크 벽,상가류) + 아바타 얼굴 교체 1(나간 얼굴과 상쇄). 스냅샷 사이 장면 집합 변화는 얼굴 1개뿐, 카메라 위치 동일, 새로 시야에 든 메시 0, 일시 생성,제거(transient) 0.
  - 즉 **누수가 아니라 계측 순서 문제**: `settleStreaming()`의 `flushCommits(0)`가 청크를 장면에 넣은 직후 렌더 없이 `memSnap()` → `renderer.info.memory.geometries`는 GPU에 올라간 것만 세므로, 아직 한 번도 그려지지 않은 새 청크 메시가 다음 렌더(아바타 2회차)에서 처음 올라가며 +N. 통과 회차는 스냅샷 1 직전 settle에서 커밋이 없었던 경우. main도 같은 경로지만 3/3 통과, 병합본은 청크당 메시,SENTINEL-08b 업로드 분할 커밋이 더 생겨 겹칠 확률이 높음(추정).
  - 테스트 수정 안 함(지시). 참고로 고친다면 스냅샷 전 `renderer.render` 1회(또는 settle 뒤 1프레임), 리드 판단.
- 도구: `.agent-shots/a5bv/perf-repro.sh`, 로그 `/tmp/claude-1000/s/311455680839/scratchpad/rep-{bv,main}-{1,2,3}.log`,`rep-inst.log`.
- 실브라우저 컷(civic,야간,주간)은 GPU 모드 공지 전이라 swiftshader로 촬영.

## A5bw 대기 패치 큐 적용 가능성 사전 점검 (기준 b55d7e50 사본, 시험만, 통합 트리 무변경)
- 도구: `.agent-shots/a5bw/try.sh`, 스크래치 워크트리(b55d7e50)에 번호 순 누적 `git apply --3way --index`, 단계마다 빌드 후 gzip(게이트와 같은 기본 레벨) total/worker. 충돌 시 그 패치 빼고 워크트리 재생성 후 앞선 ok만 재적용(reset 미사용). 결과 `.agent-shots/a5bw/result-{A2,B,C,D}.tsv`.
- 리드 복사본 11개(`patches/`) + 내가 만든 기준 맞춤본(`patches2/`: 01 c68,10 c65는 patch(1)로 적용해 git diff 형식으로, 04 b56-F2는 03 뒤 상태 기준, 09 a31은 충돌 해결본). B61은 패치 없음.
- 기준선 b55d7e50: totalJS **408,891B** / 워커 **15,795B**(가드 409,600 / 15,872 → 여유 709 / 77B).

| # | 패치 | 원본 그대로(앞 패치 누적) | 충돌,실패 내용 | 기준 맞춤본 | 단계 Δ total / worker (패스 D) |
|---|---|---|---|---|---|
| 01 | c68-ALL(축약) | **실패**, index 줄 없음(3-way 불가), 덩어리1 문맥이 C60 ARCH skip 블록 삽입으로 달라짐 | `patch -F3` 6덩어리 모두 적용(덩어리1 퍼지 3이지만 정확히 gw 줄에 들어감 확인, `!palaceGate` 제거) | ok | −59 / −64 |
| 02 | b65-all(축약) | 단독 ok(−34 / −27) | 08과 chunk-worker 충돌(같은 B65 내용) → 지시대로 **02 빼고 08만** |, | (건너뜀) |
| 03 | b55 | ok |, | ok | 0 / +3 |
| 04 | b56-F2 | **충돌**(03 뒤): chunk-worker `bay`(B55),`floor`(B56) 이웃 줄 | 의미 충돌 없음, bay는 B55, floor는 B56로 합치면 끝. 단독(03 없이)은 ok(+17 / +13) | ok | +20 / +17 |
| 05 | b57-P | ok |, | ok | +21 / 0 |
| 06 | b58-bd | ok |, | ok | +3 / 0 |
| 07 | b59 | ok |, | ok | −2 / 0 |
| 08 | b63-64-65 | 02 적용 시 충돌, 02 빼면 ok |, | ok | +5 / +14 |
| 09 | a31 | **충돌** main.js 2곳,streamer.js 1곳, 모두 main 병합 drift(main `recordRoofLanding`,FUN-10 `b.ledge`) | 해결: 담 제외를 `recordRoofLanding` 첫 줄 `if (coll.lastRoof?.ledge \|\| coll.lastRoof?.w) return;`로, 착지 조건은 a31대로 `wasAir && g === roof`(2m 조건 삭제), 낙하산 착지는 `recordRoofLanding` 유지(→ w 제외 자동 적용, 야경 nightSpot도 함께 제외), streamer는 a31 줄 + `b.ledge \|\|`. civic-props는 깨끗 | ok | +11 / 0 |
| 10 | c65 | **실패**, normal diff(`git apply` 입력 아님) | `patch(1)`로는 기준에 깨끗이 적용(633줄 정확 일치) | ok | +23 / +23 |
| 11 | a33 | a31 없이는 ok(+46 / 0), a31 뒤 **충돌** civic-props 담 줄(같은 줄) | 합치기 쉬움: a33 줄에서 `cb(…, y + 1.5, wx)` 끝 인자를 a31의 `b, { w: 1 }`로 | (미작성) | 약 +46 / 0(추정) |

- **합계(패스 D: 01,03~10, 02 제외)**: 408,891 → **408,913B**(+22), 워커 15,795 → **15,788B**(−7). a33 합치면 약 **408,959B**(추정). 모두 새 가드(400KB,15.5KB) 안, 워커 여유 84B, total 약 640B.
- 주의: 워커 단계 최대치는 c65 직전 15,765 → c65 +23. c68 축약(−64)이 먼저 들어가야 워커 여유가 남음(c68 없이 나머지면 15,795+17+14+23 = 약 15,852, 가드 20B 앞).
- 시험 중 첫 패스에서 `git apply --3way`가 공용 저장소 rerere(rr-cache)에 충돌 전 상태를 기록함("Recorded preimage"), 이후 패스는 `-c rerere.enabled=false`. 남은 rr-cache 항목은 무해(원하면 리드가 정리).
- 출력 동일,게이트,실브라우저는 이 점검 범위 밖(적용 시 각 패치 담당 검증 필요). 커밋,푸시 안 함.

## A5bx a33 합본 + 큐 누적 게이트 3종 (기준 b55d7e50 사본, 커밋,푸시 안 함)
### ① `patches2/11-a33.patch` (a31 뒤 상태 기준)
- a33 담 줄에서 `cb(wx, wz, l / 2, .3, ux, uz, y + 1.5, wx)` → `cb(…, y + 1.5, b, { w: 1 })`(a31 담 표시,소속 건물). 줄 끝 주석은 a31 주석(`[BLDG-A31] w: 담 표시 …`)을 앞에, a33의 기와 띠,Q[b.gw ? 0 : 1] 등 나머지 a33 변경은 그대로(3덩어리).
- 덧붙여 `patches2/09-a31.patch` 주석의 임시 꼬리표 "[A5bw 시험 병합]"을 "[BLDG-A5bw] main recordRoofLanding 병합 보정"으로(주석만, 코드 동일).
### ② 누적 적용 + 게이트 (patches2 01,03,04,05,06,07,08,09,10,11, 02 제외)
- 새 스크래치 워크트리(b55d7e50)에 순서대로 `git apply --3way --index` → **10개 모두 깨끗이 적용**, 미병합 0, 8파일 +51/−52.
- `npm run build`: OK.
- `audit-conflicts`: buildingOverlap **0**, buildingOnRoadNonBridge **0**.
- `worker-geometry-check --all --baseline`: rc **0**, 오류 청크 0, "늘어난 유형,서명 없음". 총계 underground 9→9, inBuilding 6667→**19**, lowOverRoad 1138→0, flippedNormal 0.
  - 기준 b55d7e50 자체는 inBuilding **17** → 큐 적용으로 **+2**(가드 통과지만 새 점). 둘 다 c_0_4 (286.1, 53.4~53.8, 2110.9), `det` 짙은 남색(0.12~0.15, 0.14~0.17, 0.19~0.24), 이웃 지붕 59.71m 안 깊이 5.9~6.3m.
  - 이분: chunk-worker 패치만 누적(01→03→04→08→10)으로 08에서 0→2, **08 단독으로도 2** → **08(b63-64-65)의 B63/B64 옥상 간판 틀 확장**(상업 `h >= 12` → `h >= 6.5`, 판 높이 `.2 * min(12, h)`, 밝은 색 → 짙게 `.6 − v/2`)이 낮은 상업 건물 옥상 간판 판을 키 큰 이웃 건물 몸체 안에 세움. 간판 판 위치 검사(`insideWithMargin`,`inB`)는 자기 지붕 안,다른 건물 풋프린트 밖만 보는데, 판 높이가 커져 이웃 벽 안으로 들어가는 경우(수평이 아닌 높이 문제)로 추정, bldg-b 확인 필요.
### ③ 패치 담당별 검증 필요 항목
| 패치 | 담당 | 성격 | 필요한 검증 |
|---|---|---|---|
| 01 c68 | bldg-c | 출력 동일 축약(주장) | near,mid,지형 전 청크 워커 해시 기준 대비 동일. 특히 덩어리1 `gw`에서 `!palaceGate` 제거(→ 흥례문 gw 판정)와 C60 ARCH skip(`!gw`),흥례문 경로가 같은 결과인지, 퍼지 3 적용 위치(gw 줄) 재확인 |
| 03 b55 | bldg-b | 외형 변경(k=6 전 높이 1.6m 띠창) | k=6 동만 바뀌고 나머지 해시 동일, 컷 |
| 04 b56-F2 | bldg-b | 외형 변경(k=6 h≥12 층고 4.5,wv v 좌표) | 대상 동만 변경, 03과 합친 bay/floor 줄 의도대로인지, 컷 |
| 05 b57-P | bldg-b | 색 변경(돌출 간판 밝은 띠색) | 인스턴스 수,위치 동일, 색만 |
| 06 b58-bd | bldg-b | 색 변경(입간판 밝은 띠색) | 인스턴스 수,위치 동일, 색만 |
| 07 b59 | bldg-civic(b) | 위치 변경(동 번호 글자판 중심 옥상 −2m) | k=1 아파트 번호만 이동, 지붕선 넘침 0 |
| 08 b63-64-65 | bldg-b | B65 축약(출력 동일, `SIGN.length` → 7: SIGN 7개라 동일 확인) + B63/B64 외형 변경 | 축약 부분 해시 동일 증명, 외형 부분 대상만 변경 증명, **inBuilding +2(c_0_4) 원인 확인,수정**, rooftop-props,projecting-signs 실브라우저 컷 |
| 09 a31 | bldg-a(원작) + 나(병합 보정) | 동작 변경(담 표시 w, 차량 반경 > 1은 담 통과, 담 착지 콤보 제외) | 보정이 원작 의도와 같은지 리뷰: 담 제외를 `recordRoofLanding` 안으로(→ **야경 nightSpot도 담 착지 시 제외**, 원작 시점엔 nightSpot 없음), 낙하산 착지도 같은 함수라 담 제외 적용, 2m 조건 삭제(경사지 낮은 지붕 콤보 복원). 실브라우저: 담 위 점프 콤보 0,차량 골목 통과,걷기 담 막힘 유지 |
| 10 c65 | bldg-c | 외형 변경(한옥 골목 면 무창) | gw 동만 변경, Mid 불변(onRoad 없음), 컷 |
| 11 a33 | bldg-a | 외형 변경(한옥 기와 담,1조각 담 허용) + a31 합본 | civic 항목 변화가 gw 동 주변만인지(4지점 이상 항목 집합 비교), 새 담 조각 충돌체에 `w`,`bx = b` 들어가는지, 기와 띠 지붕선,도로 침범 0 |
- 공통: 적용 후 perf 게이트(상향 가드 기준), 바이트(예상 total 약 408,959B,워커 15,788B)는 통합 브랜치에서 리드가 재측정.

## A5ca perf 'Avatar geometry/texture leak' 간헐 실패, 원인 2개 특정 + v3 패치 (기준 main e693789d = c34946f2와 src 동일, 커밋 안 함)

**결론: 아바타 누수 아님. 두 스냅샷 사이에 "이미 있던 것이 처음 GPU에 올라가는" 시점 차이 2종.** `renderer.info.memory`는 geometry를 첫 렌더 때, 텍스처를 첫 업로드 때 센다. 테스트(수정 안 함)는 렌더 → settleStreaming → memAvatar1 → 아바타 4회 → tick(4),렌더 → memAvatar2 순서.

계측 방법: 게이트 사본(`.agent-shots/a5ca/perf-a5ca.mjs`, 테스트 원본 무변경)에서 memAvatar1 직후 `addEventListener('dispose')`를 가로채 두 스냅샷 사이 처음 등록된 geometry/텍스처와 소유 객체를 출력.

| 원인 | 증거(실패 회차) | 기전 | 수정 |
|---|---|---|---|
| ① geometry 146→148 | 추가 2개 = `Mesh < Group < chunk-streamer`(정점 22,796,948, Mid 청크 벽+1). shot 직후 inFlight 8,queued 24, 아바타 렌더 때 8,19,4 | `shot()`이 시작 링만 기다리고 끝남 → 아바타 구간의 settleStreaming이 청크 수십 개 커밋, 그중 시야 안 것이 렌더 없이 memAvatar1을 지나 다음 렌더에 등록 | `shot()` 끝에 스트리밍 정지 대기 |
| ② texture 54→55 | 추가 = 2×1500 DataTexture, 소유 = 전봇대 InstancedMesh(`Mesh < Scene`, count 7, 스냅샷1에 이미 존재). 아바타 뼈 텍스처 16×16 9개는 새 9개 등록,옛 9개 해제로 상쇄 | `setMorphAt(0)`이 만든 morph DataTexture는 version 0 → warm 첫 렌더에 바인딩만 되고 업로드 안 됨. 첫 배치(rebuild, 프레임 예산) 때 `needsUpdate` → 그 뒤 렌더에서 첫 업로드(+1). 배치가 스냅샷 사이에 끝나면 실패 | 생성 직후 `needsUpdate = true`(warm 첫 렌더에 업로드, A5o 의도대로) |

경과: v1(대기 조건 3큐) → geometry 해결, texture 2/3 실패. v2(+signQueue,pendingDisposals, 리드 배치 perf 중) → texture 1/3 실패. 계측 5회 중 실패 회차에서 범인 = 전봇대 morph 텍스처(간판 캔버스 아님).

**최종 v3 패치**
- `.agent-shots/a5ca/a5ca-shot-settle-v3.patch`: 깨끗한 c34946f2에 적용. 내용:
  - `src/main.js` `shot()`: 끝에 정지 대기를 넣음. 매 반복 `streamer.update(강제)`(지연 간판 복구 요청은 update에서만 나감) → `flushCommits(0)`. inFlight,queued,commitQueueLen,signQueue,pendingDisposals,signFetching 모두 0을 연속 2회 보면 끝. 실제 경과 8초 상한(`performance.now`), 상한에 걸리면 반환값에 `settled: false`. Q23 P1,P2 반영.
  - `src/streamer.js` `stats().zeroHitch.signFetching`: 다운로드 중 지연 간판 수.
  - `src/street-props.js:142` `setMorphAt(0, mo).morphTexture.needsUpdate = true`.
- `.agent-shots/a5ca/a5ca-v2-to-v3.patch`: v2가 이미 들어간 현재 작업 트리용 증분. `git apply --check` 통과.
- perf-static(같은 계산): totalJS 409,059 / 409,600B(여유 541B, v3 전체 +약 280B), 워커 15,795B(무변경), entry 43,818B, bootJS 219,287B. audit-conflicts 0. 워커 무변경이라 worker-geometry 생략.
- 전체 perf: 정책에 따라 리드 push 배치 1회. v3 자체는 계측 사본으로 아직 안 돌림, 그 1회가 텍스처로 떨어지면 재확인.

**같은 판정,상수,변수를 공유하는 다른 기능**
- `__game.shot()` 호출처: `scripts/audit-streetview.mjs`(거리뷰 대조, 촬영당 최대 8초 늘 수 있음, 대신 미완 스트리밍 촬영 없음), perf 게이트의 세스나 이륙,거리뷰 촬영 단계(draw call 측정 `callsShot`, v1에서 124, 상한 220), CLAUDE.md §4 콘솔 사용. 반환값 필드 `settled` 추가(기존 필드 불변).
- `stats()` 소비처: perf 게이트 `streamingIdle`(새 필드 안 읽음), HUD/디버그. `signFetching`은 근접 청크 수만큼 순회(촬영,stats 호출 때만).
- morph `needsUpdate` 한 줄 공용부: 전봇대(`tr`, 1500행),골목 화분(`tub`, 2000행),동 번호(`mo` 11개, 800행) 세 레이어 모두 생성 직후 첫 렌더에 업로드(전엔 첫 배치 뒤). 텍스처 수,VRAM 총량은 같고 업로드 시점만 앞당김. 렌더 결과 불변(rebuild가 다시 needsUpdate).
- 별건(A5by): 같은 계측에서 락 아래 비행은 cpuMax 0.6ms,스파이크 0(v1 fix-2). 이전 스파이크는 머신 부하 영향.

## A5cb A5ca v3를 origin/main 5b6e7de2 기준으로 재작성 + 축약 짝 (사본, 커밋 안 함)

5b6e7de2에는 v2만 들어 있다(`settled`,morph `needsUpdate` 없음). v2→v3 증분을 그대로 얹으면 totalJS +69B → 409,659B로 가드 초과(여유 10B). v3 루프를 줄이고 출력 동일 축약을 짝으로 붙였다.

- 패치: `.agent-shots/a5ca/a5cb-v3-on-5b6e7de2.patch`. 5b6e7de2에 `git apply --check` 통과. main.js,streamer.js,street-props.js, +14/−21줄.
- **v3 본체**(동작은 A5ca v3와 같음):
  - `shot()` 정지 대기 루프를 짧게 씀. 6개 큐 개수의 합이 0인 상태를 연속 2회 보면 끝. 실제 경과 8초 상한, 반환 `settled: settled > 1`.
  - `stats().zeroHitch.signFetching`.
  - 전봇대 등 morph 텍스처 `needsUpdate`.
- **축약 짝**(출력 동일): `stats()`에서 저장소 어디서도 안 읽는 필드 제거.
  - 제거한 필드: `hlodMasked`, `hlodVisible`, `zeroHitch.maxUploadBytesCap`, `zeroHitch.p50CommitMs`, `activeJobs`, `zeroHitch.lastUploadBytes`.
  - 읽는 곳이 없어 같이 지움: 변수 `lastUploadBytes`(대입,리셋만 있었음), HLOD `maskedCount` 카운터와 getter(위 두 필드만 썼음).
  - 확인 범위: src,tests,scripts 전역 grep. stats 전체 객체는 테스트 오류 메시지 JSON과 `environment.js` `latestPerf.chunks`에만 쓰이고, 이 이름들을 읽는 곳은 없다.
- 바이트(perf-static):

  | | 값 |
  |---|---:|
  | 5b6e7de2 기준 | 409,590B |
  | 패치 후 totalJS | 409,591B / 409,600B (여유 9B) |
  | 부위별: v3 루프,반환 | +30B (v2 대비) |
  | 부위별: signFetching | +21B |
  | 부위별: needsUpdate | +6B |
  | 부위별: 축약 | 약 −56B |
  | 워커 | 15,702B (무변경) |

  audit-conflicts 0. 워커 무변경.
- 같은 판정,상수,변수를 공유하는 다른 기능: A5ca 목록과 같다. 추가로 HLOD `setChunkMasked`,`isChunkMasked`는 카운터만 빠지고 마스킹 동작은 무변경. perf 게이트가 읽는 stats 필드(`maxActiveJobs`,`terrainCached`,`abortedFetches`,`maxUploadBytes`,`p95CommitMs` 등)는 유지.
- 전체 perf: 메인 스레드 런타임 변경이라 리드 push 배치에서 1회.

## A5cc B71 짝 축약, zero-hitch 죽은 코드 제거 −504B (기준 5b6e7de2 + A5cb, 사본, 커밋 안 함)

- 패치: `.agent-shots/a5cc-shrink.patch`. `src/zero-hitch.js`만, −107줄. A5cb와 파일이 겹치지 않아 5b6e7de2에 단독으로도, A5cb와 함께도 `git apply --check` 통과.
- 제거한 것:
  - `zeroHitch.createCommitScheduler`(74줄, 옛 커밋 스케줄러, 지금은 streamer `flushCommits`가 대신함), `zeroHitch.scoreChunk`, `zeroHitch.chunkInFrustum`(scoreChunk만 썼음).
  - 이 셋만 쓰던 `_box`,`_minV`,`_maxV`.
  - 반환 객체의 세 항목.
- 출력 동일 근거:
  - src,tests,scripts 전역 `grep -w` 결과, 세 이름은 zero-hitch.js 안의 정의,반환 객체에만 있다. 외부 호출, 구조분해, 테스트 사용 모두 없음.
  - perf-budget이 zero-hitch를 언급하는 곳은 boot 청크 파일명 필터(212행)와 로그 문자열뿐이다. `zeroHitch.info`,`initTexture`,`prewarmShaders`,`updateLabels`,`cullChunkDetails`,`updateFrustum`,`disposeObject3D`,`createPlaceLabels`는 유지.
  - `updateFrustum`이 계산하는 `_frustum`,`_camPos`는 라벨(updateLabels)이 계속 사용.
- 바이트(perf-static): 5b6e7de2+A5cb 409,591B → **409,087B (−504B, 여유 513B)**. 워커 15,702B 무변경. audit-conflicts 0. 워커 무변경이라 worker-geometry 생략.
- 같은 판정,상수,변수를 공유하는 다른 기능: `updateFrustum`/`_frustum`(라벨 시야 판정, streamer 2124행 호출)은 무변경. `CHUNK_SIZE`는 `cullChunkDetails`가 계속 사용. streamer의 자체 청크 점수,프레임 예산 커밋은 원래 이 함수들을 쓰지 않았다.
- 검토했지만 넣지 않은 후보:
  - streamer `disposePbrTextures`(외부 사용 0, 약 50줄): 금지 영역인 streamer 텍스처 코드라 제외. 리드 승인 시 추가 축약 가능.
  - `arch()` 진단: ARCH 루프 영역이라 제외.
  - `__game`의 미사용 멤버 16개(ensureFleet 등): 다른 에이전트 임시 스크립트,콘솔에서 쓸 수 있고 gzip 절감도 작아 제외.
  - `isLowSpec` 람다 5중복 통합: 약 15B 예상, 보류.
- 실수 기록: zero-hitch 단위 테스트를 찾으려던 루프가 `tests/perf-budget.mjs`를 perf-run.sh,락 없이 한 번 실행했다. 즉시 rc=1로 끝났고(브라우저 단계 전 종료로 보임) 남은 프로세스는 없다. 재실행하지 않았다.

## A5cd main의 기존 실패 2건 원인 (기준 ac01bc96, 임시 작업트리, 커밋 안 함), 둘 다 병합에서 생긴 것, 리드 결정 필요

### ① `tests/regress-rooftops.mjs` 51행 `assert.equal(piloti?.pil, true)`, 원인 = 코드(B47 해시 변경과 main QA-1 테스트의 병합 조합)
- 테스트(main `06fd86ad` QA-1)는 고정 좌표의 k=2,12m 건물 하나(중심 115,25)가 필로티로 뽑힌다고 가정한다. 필로티 선택은 해시라서, 해시가 바뀌면 다른 건물이 뽑힌다.
- 우리 B47(`9729d539`)이 필로티 해시를 `r → r2`로 바꿨다. 외벽색 floor(r,9)과의 결합을 없애려는 변경이었다. main에는 B47이 없어서 통과했고, 병합(5e0ba290) 이후 실패한다.
- 실증(ac01bc96 사본): 필로티 줄의 `r2`만 `r`로 되돌리면 rc=0, HEAD는 rc=1.
- `r2`는 필로티만 쓰지 않는다. `procGlass`(유리 판정),`tv0`(톤),상업 길가 면(`r2 > 0.8`)과 공유하므로 `r2` 자체를 바꾸면 안 된다.
- 리드 결정지:
  - (A) B47의 필로티 해시만 되돌림. `.agent-shots/a5cd/optA-revert-b47-piloti.patch`, 1줄, 워커 +1B(여유 139B). 테스트는 통과하지만 B46이 발견한 필로티↔외벽색 결합이 돌아오고, 시내 필로티 선택이 B47 이전으로 바뀐다(출력 변경).
  - (B) B47 유지 + 테스트 픽스처 수정. 고정 건물 대신 필로티가 뽑히는 건물을 찾게 하는 방식이며, 테스트 수정이라 사용자 승인이 필요하다.
  - (C) 픽스처가 뽑히도록 다른 해시를 고르는 방법: 테스트에 맞춘 조정이라 권하지 않는다.
  - 권고: (B). B47의 의도(색 분리)를 지키고, 테스트가 특정 해시값에 묶인 결함을 고친다.

### ② `scripts/style-hlod.mjs --check` 'HLOD styling is stale', 원인 = 데이터(C60 결정의 결과)
- 시점: 입력 파일(hlod.bin,아키타입 카탈로그,arch-map,models/arch,스크립트,manifest)이 바뀐 first-parent 커밋을 모두 검사했다.

  | 커밋 | 결과 | 비고 |
  |---|---|---|
  | main de625302 | 통과 | |
  | 5e0ba290 (병합) | 실패 | 처음 실패 |
  | b55d7e50 | 실패 | |
  | 1a0b2f3a (다른 루프의 아키타입 40종) | 실패 | |

- 병합에서 C60 결정에 따라 hlod.bin을 우리 것(21,745블록, C29,C30b 재굽기)으로 채택했고, main의 ARCH-1b 스타일 스크립트는 다시 적용하지 않았다. 그래서 스크립트 기준으로는 stale이다.
- 재적용 영향(ac01bc96 사본에서 실행):
  - 21,745블록 중 아키타입 블록 **3,833개**(17.6%)가 바뀐다. 나머지 17,912개는 변화 0.
  - 평균 RGB 차 30/26/19, 높이는 평균 +3.9m,최대 11.4m(아키타입 지붕 높이 반영).
  - 파일 크기는 같다(521,892B). 재적용 후 `--check` 통과.
- 리드 결정지:
  - (A) 재적용 채택. 결과 파일은 `.agent-shots/a5cd/hlod-restyled.bin`(md5 6c8544e8…, 현재 87649e75…). ARCH 치환 건물의 Mid 아키타입 GLB와 원거리 블록의 색,지붕 높이가 맞아서 Mid→Far 팝이 줄 것으로 예상하지만 촬영 대조는 하지 않았다. C29 HLOD_DIM 색 맞춤은 이 3,833개에서 아키타입 견본색으로 덮인다.
  - (B) C60 결정 유지. `--check`는 기존 실패로 남는다(스크립트는 테스트가 아니라 내가 고치지 않음).
  - 권고: 원거리 한 컷 대조(gpu-a, 아키타입 밀집 지역) 뒤 (A). 대조 없이 넣는다면 원거리 외관 변경으로 DECISIONS에 기록.
- 같은 판정,상수,변수를 공유하는 다른 기능: ①의 `r2` 공유처는 위에 적었고, (A)는 필로티 줄만 바꾼다. ②는 hlod.bin 데이터만 바꾸며 코드는 무변경이다. HLOD를 읽는 곳은 streamer HLOD 마스킹(블록 순서,개수 불변이라 영향 없음)과 C31 부분 업로드 범위다.
- 검증 범위: node 테스트,스크립트만 돌렸다. 빌드는 (A)①의 perf-static 측정 1회. 브라우저와 perf는 돌리지 않았다. 임시 작업트리 2개는 정리했다.
- 리드 결정 후속: ①은 사용자 승인 필요로 BLOCKED, 손대지 않음. ②는 대조 후 결정하기로 해 대조 재료를 3b601657 기준으로 준비했다(gpu-a 전달용).
  - 재적용 결과는 ac01bc96 때와 같다(md5 6c8544e8…, 3,833블록). 파일은 `.agent-shots/a5cd/hlod-restyled-3b601657.bin`.
  - `.agent-shots/a5cd/before`,`after`: 3b601657 빌드 두 개. `diff -rq`로 확인한 차이는 `chunks/hlod.bin` 하나뿐이다.
  - `.agent-shots/a5cd/shots.json`: 바뀐 블록이 가장 많은 1km 칸 중 서로 4km 이상 떨어진 3곳을 골랐다.

    | 시점 | 군집 중심 (x, z) | 바뀐 블록 | 평균 높이 변화 |
    |---|---|---:|---:|
    | arch-1 | 3327, −5443 | 50 | +4.3m |
    | arch-2 | 4471, 7571 | 47 | +3.2m |
    | arch-3 | −6492, 4302 | 44 | +4.0m |

    카메라는 군집 남쪽 2.75km,서쪽 0.6km, eye 180m, pitch −4°, fov 60, heading 12.3°, snap 0이다. 군집이 near/mid 반경 2400m 밖이라 HLOD로 보인다. 바뀐 블록은 시내에 고르게 퍼져 있다(1km 칸당 최대 50개).
- 3e8e7332 재확인(재생성 안 함, 리드 요청).
  - `hlod.bin`은 변화 없음(md5 87649e75…).
  - 스타일 입력은 바뀌었다. ARCH 루프 `9ea4801f`,`1f7875d4`에서 잔여 아키타입 10종(21~30)이 활성화됐다: `building-archetypes.json`, `models/arch/21~30.glb`,`atlas.json`, `style-hlod.mjs`(잔여 아키타입 허용 `residual`), `chunk-format.js`, manifest.
  - `style-hlod --check`는 여전히 실패(stale).
  - 지금 재적용하면 **4,349블록**이 바뀐다(3b601657 때 3,833 → +516). 평균 RGB 차 29.8/26.7/20.2, 높이는 평균 +3.61m,최대 11.4m.
  - 결과: `.agent-shots/a5cd/hlod-restyled-3b601657.bin`과 before/after 빌드는 옛 입력 기준이다. 채택이 결정되면 3e8e7332(또는 그때 main)에서 다시 생성해야 한다. gpu-a 대조는 같은 종류의 변화라 판단 근거로는 유효하지만, 새로 추가되는 516블록은 컷에 없다.
- 리드 결정: ②는 ARCH 루프 몫으로 보류(입력이 계속 바뀜).

## A5cf GitHub 'Quality Gate CI' 실패 원인 판정 (감시만, 코드 수정,재실행,push 없음)

**결론:** main CI의 마지막 통과는 695472d0(01:46)이다. 그 뒤 실패는 원인이 둘이다.
- 하나는 **우리 병합의 워커 증가**다. 이미 해소됐다.
- 다른 하나는 **CI 러너에서 SENTINEL-08b 비행 1.8ms 판정**이다. 우리 병합 전 main에서도 실패했고, 지금도 남아 있다.

| 구간(커밋) | 실패 단계 | 수치 | 판정 |
|---|---|---|---|
| 1051516d,63694013,de625302 (01:51~03:46, 우리 병합 전 main: qa-2,arch-cluster,도로 수정) | 브라우저 perf,SENTINEL-08b | 비행 최대 5.3,2.1ms 등, 워커 14.8~15.0KB(통과) | 우리 것 아님, main 자체 |
| 85b17e90,e693789d(07:31, 우리 병합) ~ 1b8f5da0,…,ac01bc96,3b601657,db648756,dd9b2876(arch-cluster 병합) | 번들 단계 `chunk-worker JS >= 15KB gzip` | 워커 15.3~15.4KB | **우리 병합 원인**, 로컬 가드는 사용자 승인으로 15.5KB로 올렸지만 CI 워크플로의 <15KB는 그대로였다. 이 단계에서 멈춰 뒤의 perf는 실행되지 않음 |
| 3e8e7332 (48070478702) | 브라우저 perf,SENTINEL-08b | 워커 **14.9KB(통과)**, 비행 다리 2.3.1.5,3.0ms(스파이크 taskCpu 6.46ms, gc 0) | 병합 전 main과 같은 유형. 러너 부하 성격의 한 태스크 CPU 스파이크 |
| 48069111308 (dd9b2876) | 워커 15.4KB |, | 직전 실행과 같은 워커 원인. 3e8e7332의 비행 실패와는 원인이 다름 |

- 근거: 각 실행의 `gh run view --log-failed`. 번들 단계 로그 `{ entryKB, workerKB, bootKB, initMB }`와 Assertion 줄로 판정.
- 남은 일:
  - SENTINEL-08b는 A5by 계측상 커밋 단계 자체 비용이 작다(병합본 다리당 2.5~3ms 합). 실패 프레임은 단일 태스크 CPU 스파이크라 CI 러너 성능에 좌우된다. 로컬 락 아래에서는 0.6ms,스파이크 0이었다.
  - 코드로 줄일지, CI 판정(재시도,러너)을 바꿀지는 리드,사용자 결정이다. 테스트,가드 수정은 금지라 손대지 않았다.
- 진행 중이라 결과가 나오면 추가할 실행: ba164ce8(48073243785), 5f997ee6, c65281df, f75649f3, 2344c5b6(48079337440).
- 추가 결과: b3fedcaf(48075460373, 다른 루프의 arch-cluster 병합)도 SENTINEL-08b로 실패했다. 첫 다리 최대 14.8ms. 같은 유형이고 우리 배치와 무관하다.
- 추가 결과: 5f997ee6(48073712745, origin/main 병합)도 SENTINEL-08b로 실패했다. 첫 다리 최대 4.3ms. 같은 유형이다.
- 추가 결과(나머지 넷):
  - ba164ce8(48073243785): SENTINEL-08b로 실패. 첫 다리 최대 0.9ms이고, 1.8ms 초과는 뒤 다리에서 났다.
  - **c65281df(48076343204): 통과.** 695472d0 이후 첫 통과다. 다른 루프의 arch-models 병합이고, 우리 B73,C78,C79가 들어간 ba164ce8 이후 커밋이다.
  - f75649f3(48078508700): SENTINEL-08b로 실패. 첫 다리 최대 7.3ms, p95 3ms.
  - 2344c5b6(48079337440, 우리 B74,B75,C80b,C81b): SENTINEL-08b로 실패. 첫 다리 최대 3.2ms.
- 판정: 워커 원인은 해소됐다. 남은 실패는 모두 같은 비행 판정이다. 같은 계열 커밋(c65281df)이 통과하고 바로 다음 병합(f75649f3)이 7.3ms로 실패하는 것으로 보아, 코드 차이보다 러너 부하에 좌우되는 간헐 실패로 본다(통과,실패가 섞임).
- 추가 결과(다음 셋, 모두 SENTINEL-08b 실패, 다른 단계는 전부 통과):
  - d97fe6e0(48085824685, origin/main 병합): 첫 다리 최대 2.9ms.
  - d72c298e(48087291965, 다른 루프의 arch-9 병합): 첫 다리 최대 4.7ms.
  - 0dd9f881(48088265416, 우리 A38b,B76b,C82~C87): 첫 다리 최대 2.1ms, p95 1.8ms. 워커 14.4KB로 15KB 미만이다.
- 추가 결과(다음 다섯):
  - 214adf43(48095007127, korean-character-pack 병합): SENTINEL-08b 실패, 최대 3.2ms.
  - 85d32f37(48096721426, auto-3d-assets-2 병합): SENTINEL-08b 실패, 최대 2.7ms.
  - 7cf71915(48099687574, 우리 B80 보류,rooftops stats() 제거): **다른 판정** `Chunk geometry leak: 170 -> 171`(perf-budget.mjs:1116). 한 번만 났다. A5ca의 '첫 렌더 시점' 계수 흔들림과 같은 종류인지는 미확인이다. 다음 두 실행은 이 판정 전에 멈춰 재현 여부를 알 수 없다.
  - **1471db90(48100778562, 우리 A42,A40,B80,C94b),24863c5c(48104548505, 이를 포함한 병합): 실제 런타임 오류.** perf 단계 Playwright `page.evaluate`가 `ReferenceError: rnd is not defined`로 중단됐다.

### A5cf-1 [important] A42 `rnd` 재수출이 로컬 바인딩을 만들지 않음, 1471db90 런타임 오류
- 위치: `src/rooftop-props.js:18`. A42가 `export function rnd(…)`를 `export { rnd } from './streamer.js'`로 바꿨다.
- 원인: `export … from`은 재수출만 하고 이 모듈 안에 `rnd` 이름을 만들지 않는다. 같은 파일 39행 `placeRooftopSteps`의 `hr = (a, c) => rnd(…)`가 호출될 때 ReferenceError가 난다. 이 파일에서 import하는 `civic-props.js:14`,`wall-units.js:13`은 정상이다(모듈 밖 import는 재수출로 해결됨).
- 재현(로컬, 1471db90): `import('src/rooftop-props.js')` 후 `placeRooftop({ coll: [b], bAt: () => [b], H: () => 0 })`(b = 12m 사각 건물, top 15) → `ReferenceError: rnd is not defined`. 스크립트: `/tmp/claude-1000/s/311455680839/scratchpad/rnd-repro.mjs`.
- 로컬 게이트가 못 잡은 이유: build는 통과한다(번들러가 잡지 않음). regress-push-props,data-contracts는 `src/props/rooftop-props.js`(다른 파일)만 import하고, `src/rooftop-props.js`의 `placeRooftopSteps`를 부르는 테스트가 없다. 브라우저 perf에서만 드러난다.
- 수정안(리드,작성자 판단, 내가 코드는 고치지 않음):
  - 18행을 `import { rnd } from './streamer.js'; export { rnd };`로 바꾼다. 출력은 A42 전과 같고, 바이트는 몇 B 늘어난다(totalJS 여유 57B 안).
  - 또는 civic-props,wall-units가 `rnd`를 `./streamer.js`에서 직접 import하고, rooftop-props는 `import { rnd } from './streamer.js'`만 둔다.
- 같은 판정,상수,변수를 공유하는 다른 기능: `rnd`를 쓰는 rooftop 계산(옥상 화분,대야,평상 등 `placeRooftopSteps` 전체), civic-props(정자,게양대 등),wall-units(실외기,방범창 Q 해시)의 `rnd` import 경로. 같은 `export … from` 형식인 `fleet/index.js:9`,`traffic/index.js:5,7,8`은 로컬 사용이 없어 문제없다.
- 수정 후 CI(9822171d 48111542128, 1a552a0e 48112559481, ede9640e 48114352616): **우리 원인 실패 없음.**
  - `rnd` ReferenceError가 사라졌다.
  - 7cf71915에서 한 번 났던 `Chunk geometry leak`(perf-budget.mjs:1116)도 세 실행 모두 통과했다. 실패 지점인 SENTINEL-08b(1143행)가 그 뒤에 있다.
  - 세 실행 모두 기존 SENTINEL-08b로만 실패했다. 첫 다리 최대 0.5,4.8,7.5ms.
- 감시 방식: `gh run watch` 셋을 동시에 돌리다 GitHub API 시간당 한도(계정 공유 5,000회)를 소진했다(17:23Z, 1분 뒤 리셋). 이후 5분 간격 단일 `gh run list`로 바꿨다.

## A5cg 리뷰, ba164ce8(B73,C78,C79),2344c5b6(B74,B75,C80b,C81b) BLDG diff, 버그 관점 (코드 수정 없음)

범위: `git show ba164ce8`,`git show 2344c5b6`의 `src/chunk-worker.js`,`civic-props.js`,`alley-pots.js`,`props/rooftop-props.js`,`wall-units.js`,`scripts/build-playgrounds.mjs`.
결론: **important 없음, nit 3 + pre_existing 1.** 실행 재현이 아니라 코드 경로 추론이다(아래 재현 조건 참고).

| # | 등급 | 위치 | 결함 | 재현 조건 |
|---|---|---|---|---|
| 1 | nit | `civic-props.js` B74 스탠드 + `main.js:914` | 주석은 "최고 단 1.8m < 옥상 착지 기록 2m"라고 한다. 하지만 윗면 = 9표본 **최고** 지반 + 1.8이고, 빌드 허용 지반 범위는 0.6m까지다. 그래서 낮은 쪽에서 `roof − terrain`이 최대 2.4m가 되어 `> 2`를 넘는다 → 스탠드 3단 착지가 옥상 착지로 기록된다(콤보,도장,물탱크,야경 판정) | 스탠드 자리 지반 범위가 0.2~0.6m인 운동장에서, 지반이 낮은 끝 쪽 2단에서 3단으로 점프 착지(`wasAir` 참). 2,3단 사이는 0.3m라 걸어 오르면 기록되지 않고, 점프 착지일 때만 |
| 2 | nit | `alley-pots.js` B75 | 종량제 봉투 더미는 무리 중심에서 로컬 X 1.65~2.15m까지 나간다. 바닥 검사는 X 2.2로 넓혔지만, 상가 띠(출입구) 생략 검사 `sAt(x, z)… segD < 1.5`는 중심 기준 1.5m 그대로다. 원래 무리 끝 1.4m에 맞춘 여유라, 대야 무리에서는 봉투가 상가 띠 앞에 놓일 수 있다 | 같은 외벽에서 상가 띠 선분이 대야 무리 중심으로부터 1.5~2.2m 떨어진 경우(봉투 쪽 +X 방향) |
| 3 | nit | `props/rooftop-props.js` C80b `pw` | 주석은 "워커 무창 측벽과 같은 판정"이라고 한다. 하지만 탐침이 `coll.roofAt`(모든 충돌체: 골목 담 `w`, 정류장 캐노피, 소품 충돌체 등)이고, 워커 `inB`는 같은 청크의 건물 풋프린트만 본다. 이웃 건물이 아닌 담,캐노피가 2,4m 점에 걸리면, 워커가 창을 그린 면도 +99점으로 밀린다. 현관 수는 그대로이고 다른 면으로 옮겨질 뿐이라 영향은 작다 | 다세대 외벽에서 25%,75% 지점 바깥 2m(또는 4m)가 둘 다 담 충돌체(두께 0.19m) 안인 경우, 담 선이 외벽에서 1.9~2.1m(또는 3.9~4.1m)일 때 |
| 4 | pre_existing | `main.js` 낙하산 착지(882행) | 낙하산 착지 경로는 `recordRoofLanding`에 `> 2` 문턱이 없다(914행 일반 착지에만 있음). B73 조회대(윗면 지반 + 1.2~1.8),B74 스탠드는 새로 생긴 착지 가능 상자라, 낙하산으로 내리면 옥상 착지로 기록된다 | 낙하산 하강 중 학교 조회대,스탠드 위를 통과. 담,캐노피 등 기존 충돌체도 같다(기존 동작) |

확인했고 문제 없는 것(같은 판정을 공유하는 기능 포함):
- C78,C79 `pw`(워커 `inB`,`ep` 정의가 사용보다 앞섬, 468,371행),`sideWall` 재사용: 출력이 C77b와 같다.
- wall-units `inAny` 범위: 3×3 이웃이라 워커보다 넓다(주석대로 창 있는 면에서 방범창이 빠질 수는 있어도 빈 벽에 남지는 않음). 워커 `inB`에만 있고 메인 충돌체에 없는 건 정류장 캐노피 동(405행 `continue`)뿐, 드물어 제외.
- B73,B74 빌드 `rangeAt` 중심,축이 런타임 `at(p, k)`,`rect4` 9표본과 같다. 비트 연산 우선순위(`a | (b) << 1`) 정상. 옛 행(6번째 없음)은 `n & 1`,`n & 2`가 0이라 배치한다.
- B74 스탠드는 골대(|k| ≤ 3.8, |g| > 7),조회대(p 0±3),게양대(p 5~7.9)와 겹치지 않는다.
- C81b `hit(dep)`는 옛 앞 가림 루프와 같은 점,순서다. `sz`는 `best`와 함께만 정해져 `undefined`가 생기지 않는다. `put` 기본값(sx*sy,sz = 1) 호환.
- NaN: alley-pots `y !== y` 검사 유지. 스탠드,조회대 `Mmax`/`Mmin(...Q)`는 F가 free일 때만 배열이라 빈 배열이 없다.

## A5ch 로컬 게이트가 못 잡는 BLDG 경로 목록 (코드 수정 없음, 24863c5c + 리드 A5cf-1 수정 작업본 기준)

방법:
- 브라우저를 쓰지 않는 node 테스트 17개(perf-budget,asset-audit 제외, worker-geometry-check는 기본 청크 범위)를 `NODE_V8_COVERAGE`로 돌렸다. 모두 rc=0이다.
- 프로세스별 커버리지를 합쳐 `[BLDG` 표식이 있는 `src` 파일마다 '한 번도 불리지 않은 이름 있는 함수'를 뽑았다.
- 도구: `.agent-shots/a5ch/cov-report.mjs`(gitignore 폴더).

### 1. 어떤 node 테스트도 로드하지 않는 메인 스레드 BLDG 모듈 (A5cf-1과 같은 사각지대)
`src/alley-pots.js`, `src/apt-numbers.js`, `src/civic-props.js`, `src/projecting-signs.js`, `src/rooftop-props.js`, `src/sidewalk-boards.js`, `src/street-poles.js`, `src/street-props.js`, `src/street-props-bundle.js`, `src/wall-units.js` (그리고 `main.js`,`world.js`,`subway.js`)
- regress-push-props,data-contracts가 import하는 것은 `src/props/rooftop-props.js`(다른 파일)이고, 거기서 이 모듈들로 가는 경로가 없다. regress-rooftops,regress-playgrounds는 워커,빌드 스크립트 쪽만 검사한다.
- 결과: 위 모듈의 배치 계산(`place*Steps`)에서 나는 ReferenceError,TypeError,NaN은 build를 통과하고, CI 브라우저 perf에서만 드러난다. 그 사이 push될 수 있다.

### 2. 보강 도구(제안): `.agent-shots/a5ch/smoke-bldg.mjs`
- `node .agent-shots/a5ch/smoke-bldg.mjs $PWD [시드 수=20]`. 가짜 청크(0,0)를 만든다: 골목 c5,큰길 c2,c4 세로길, 그 양쪽에 k 1,2,3,4,6,7,9, 높이 4~45m, 간격 0.2~8m, 오목형 20%, 필로티,한옥(gw),박공 지붕 일부. 경사 지형, 도로 메시(groundIndex용), 상가 띠 사각, 운동장 한 행(생략 비트 0~3)을 넣는다.
- 이 위에서 7개 모듈의 `place*Steps`와 `placePoles`를 끝까지 돌리고 예외를 모은다. three는 지오메트리 객체만 쓰고 브라우저는 필요 없다. 30시드에 약 수 초 걸린다.
- 검증:
  - 1471db90의 `src`(git archive)에서 돌리면 `rooftop: ReferenceError: rnd is not defined @ rooftop-props.js:39` ×30으로 **A5cf-1을 잡는다.**
  - 현재 작업본(리드 수정 포함)에서는 오류 0이다. 30시드 출력 수: pots 292, numbers 12, civic 504, signs 1135, rooftop 507, boards 271, units 13948, poles 894.
- 테스트 파일로 넣을지(예: `tests/smoke-bldg-props.mjs`), perf:quick,batch.sh 단계에 붙일지는 리드 결정이다. 테스트,가드 추가는 내 권한 밖이라 넣지 않았다.

### 3. 보강 도구로도 여전히 안 불리는 경로 (남은 사각지대)
| 경로 | 왜 안 불리나 | 위험 |
|---|---|---|
| 각 모듈 `create*`(createAlleyPots,createCivicProps,createWallUnits,createProjectingSigns,createSidewalkBoards,createAptNumbers,createStreetPoles,createRooftopProps(src/),createStreetProps) + `build*Geometry`(buildPotGeometry,buildSignGeometry,buildUnitGeometry,rooftop buildGeometry),`mergeParts` | scene,streamer,청크 스케줄러(`warm`,`gridIndex`,`frameEnd`,`late`)가 있어야 함 | 높음: B75 봉투처럼 지오메트리 부품 추가가 여기에 들어가며, C82가 mock streamer(`root`)에서 터진 곳도 이 층이다 |
| `src/props/rooftop-props.js` `placeFacade`(C80b,C81b 빌라 현관 면 역할,깊이 축소),`inRect` | regress-push-props의 가짜 세계에 플레이어 260m 안의 h ≥ 6.5 건물이 없음 | 중간: A5cg에서 리뷰한 C80b,C81b가 실행 검사 없이 push됨 |
| `src/chunk-worker.js` `buildPlatformCanopy` | 청크 12,−28 특정 승강장만(404,405행 좌표 조건), 기본 청크 목록에 없음 | 낮음: `--all` 기준선에는 들어감 |
| `src/chunk-worker.js` `ew`(576행, `dm` 외벽 장식 띠) | 기본 청크 범위에 해당 동이 없음. batch.sh ⑥의 `--all --baseline`에서는 실행됨 | 낮음 |
| `streamer.js` 텍스처,지형 개요,시차 내부(`windowTexture`,`setParallaxNight` 등) | 캔버스,WebGL 필요 | 금지 영역(재질,셰이더,텍스처), 목록만 |

- 같은 판정,상수,변수를 공유하는 다른 기능: 이 목록은 검사 범위만 다루고 코드는 바꾸지 않아 출력 영향이 없다. smoke 도구는 `street-props.js`의 `run`,`gridSteps`,`roadIndex`를 런타임과 같은 방식으로 써서 색인을 만든다.

## A5ci 출력 동일 축약 −58B (C98 +101B 자리 확보), 패치 `.agent-shots/a5ci-shrink.patch`

- 기준: f955265b(totalJS 409,512B, 여유 88B). 작업은 임시 worktree `/home/snupi/Work/seoulworld-rpg-wt/tmp-a5ci`에서 했고 끝난 뒤 `git worktree remove`로 지웠다. 이 트리의 src는 건드리지 않았다.
- 결과: totalJS **409,454B(−58B, 여유 146B)**. C98 +101B를 넣어도 45B가 남는다. 워커 14,954B는 변화 없다(워커 파일 무수정). `git apply --check`가 f955265b에서 통과한다.
- 내용(둘 다 디버그용 getter이고 읽는 곳이 없다):
  1. `createStreetProps`의 `alias` 옵션과 `Object.defineProperty(api, alias, { get: () => placed })` 제거. 이 별칭은 `items` getter와 **같은 `placed` 배열**을 돌려줬다. 5개 모듈의 `alias: 'pots','boards','poles','units','signs'` 인자도 뺐다(alley-pots,sidewalk-boards,street-poles,wall-units,projecting-signs).
  2. `street-poles.js`의 `Object.defineProperty(props, 'wireCount', …)` 제거 → `return props`.
- 읽는 곳 확인: `src`,`tests`,`scripts`,`/home/snupi/Work/.team/tools`에서 `.pots/.boards/.poles/.units/.signs/.wireCount`와 `__game.<소품 이름>.<속성>`을 검색했다.
  - 맞는 것은 `tests/streetlights.mjs`의 `lights.poles`(가로등 모듈의 다른 객체)와 regress-bldg-paths의 `mods.*` 모듈 이름뿐이다.
  - 문서에는 옛 작업 기록(`__game.wallUnits` 등 객체 자체)만 있다.
  - perf-budget,Python 프로브 문자열에도 없다.
  - **콘솔에서 `__game.wallUnits.units` 같은 별칭을 쓰던 사람은 `__game.wallUnits.items`로 같은 배열을 얻는다.**
- 검사(임시 worktree, 패치 적용 상태):
  - perf:quick PASS. audit-conflicts rc 0(buildingOverlap 0, `audit/conflicts.json` 원복).
  - regress-push-props,regress-rooftops PASS. regress-playgrounds OK(791곳,521청크). regress-bldg-paths PASS(같은 개수). streetlights PASS.
  - smoke-bldg 30시드 오류 0, 배치 수가 축약 전과 완전히 같다(pots 292,numbers 12,civic 504,signs 1135,rooftop 507,boards 271,units 13948,poles 894).
- 같은 판정,상수,변수를 공유하는 다른 기능:
  - `createStreetProps`를 쓰는 8개 소품 레이어 전체. `items`,`mesh`,`update`,`dispose` API는 그대로라 main.js,`__game` 소비자에게는 별칭 속성만 사라진다.
  - 전선(wires) 지오메트리,`wireN` 계산은 그대로다. `onRebuild`,`onDispose`가 계속 사용한다.
- 33b26076(A47) 위 재측정: A47과 겹치지 않아 그대로 적용된다. totalJS 409,496 → 409,438B(−58B, 여유 104 → 162B). regress-bldg-paths PASS.

## A5ci-b 배치 통합 자동화 `batch.sh` v2 (설치: `/home/snupi/Work/.team/tools/batch.sh`, 원본 `.agent-shots/batch-tool/batch.sh`, v1 백업 `batch.v1.sh`)

- 사용: `bash /home/snupi/Work/.team/tools/batch.sh [--geom] [--perf] [--no-pull] [--keep] [--allow-staged-docs] [--log-dir=DIR] 패치…`. 패치 없이 부르면 dry-run이다.
- 단계:
  - ① 상태
  - ② `git pull --rebase --autostash origin main`(`PULL_FROM`으로 바꿀 수 있음). 멈추면 해결하지 않고 그 상태로 끝낸다.
  - ③ 3-way 적용,충돌 표식. a/ b/ 접두사 없는 패치는 '읽을 수 없음'으로 즉시 중단한다.
  - ④ `npm run perf:quick`
  - ⑤ perf-static: totalJS 여유 B, worker는 **CI 한도 15,360B 기준 여유**이고 넘으면 실패.
  - ⑥ audit-conflicts(+`audit/conflicts.json` 원복)
  - ⑦ `tests/regress-*.mjs` **전부**(지금 7개, 요청의 6종 + regress-seoul-data. 모두 오프라인,1초 미만이고 새 회귀 파일은 자동 포함)
  - ⑧ `build-playgrounds --check`
  - ⑨ `--geom`: worker-geometry `--all --baseline`
  - ⑩ `--perf`: perf-run.sh
  - ⑪ 단계별 줄 + **마지막 한 줄 `BATCH OK|FAIL@단계 …`**
- 실패하면 적용한 패치만 되돌린다(`git checkout HEAD -- 경로`). pull로 받은 커밋은 되돌리지 않는다. commit,push,reset,stash,rm은 하지 않는다.
- dry-run(bldg-integrate, 깨끗한 33b26076, 6초, vite 8 빌드 660ms):
  `BATCH OK 33b26076 | 0 patch(es) | pull 33b26076->33b26076 | perf:quick OK | totalJS 409496B left 104, worker 14954B CI-left 406 | audit OK | regress 7/7 | playgrounds OK | geom skip`
  (첫 dry-run은 worker 여유를 로컬 가드 기준 918로 표시했다. CI 기준 406으로 고친 뒤 `--no-pull`로 다시 확인했다.)
- 실패 경로 확인(`--no-pull`): 빌드를 깨는 1줄 패치 → `4 perf:quick FAIL` → 되돌림 1경로 → `BATCH FAIL@perf:quick … regress 6/7 (regress-bldg-paths)`. 끝난 뒤 트리는 깨끗했다.
- 같은 판정,상수,변수를 공유하는 다른 기능: 런타임 코드 변경 없음. 기존 v1 사용자는 ② pull과 ⑦,⑧이 추가되고, worker-geometry는 이제 `--geom`일 때만 돈다는 점이 다르다.

## A5cj 리뷰, 33b26076..108f080f BLDG 커밋(A47,A5ci,A48,B85,B86,B87,A50,A49b,B88), 버그 관점 (코드 수정 없음)

결론: **important 3, nit 4.**
- important는 모두 학교 운동장 데이터 단계에서 나온다(B86 평탄화,B88 판). 런타임 JS 변경(A47,A5ci,A48,A50,B87 civic,signs)에서는 버그를 찾지 못했다.
- 수치는 108f080f 작업본에서 스크립트로 재현했다(아래 도구 경로). 눈 대조(gpu-a 컷)는 하지 않았다.

### important
| # | 위치 | 결함 | 재현 |
|---|---|---|---|
| I1 | `scripts/flatten-school-yards.mjs` 규칙 4(도로,건물 꼭짓점 유지) | 유지는 **10m 격자 꼭짓점**만 보호한다. 도로 가장자리,건물 모서리 높이는 런타임 삼각 보간이라, 10m 옆 바뀐 꼭짓점(최대 4m)에 끌려 **도로 노면이 옆으로 기울고 건물 둘레 지반이 어긋난다**. 33b26076 → 108f080f 비교(341타일, 1,349청크): 도로 표본(2m 간격, 중심,양 가장자리) ≥1m 이동 2,470, **양 가장자리 높이 차 변화 ≥1m 804**(c1 8, c2 39, c3 57, c4 506, c5 166, c7 21, `fix-dem-roads`가 평탄화한 간선 c≤3 포함). 건물: 외곽선 3m 밖 지반과 외곽선 지반의 변화 차 ≥1m 673동, ≥2m 98동(최악은 학교 k=4: 외곽선 −1.29~+2.55m, 3m 밖 −1.55~+3.19m) | 도로 (x −1424, z 1630.5) = 37.551804, 126.961862, c4 폭 7.2m, 운동장 (−1464.5, 1602.7)에서 49m. 중심 56.06 → 54.87, x−3.6m 55.99 → **53.58**, x+3.6m 56.14 → **56.14** = 가로 경사 2.56m/7.2m(약 20°). 둘째 (2878, −7233.4) = 37.631695, 127.010617, c5 폭 5.2m, 2.51m. 건물 (−4399.7, 6766) = 37.505518, 126.928138 k=4, (10647.5, 2477.5) = 37.544170, 127.098669 k=4 |
| I2 | 타일 ↔ `manifest.playgrounds` 불일치 + `flatten` 헤더의 재실행 주장 | 지금 타일은 B86 때 행 849개로 평탄화됐다. B88이 행을 831개로 바꾼 뒤 다시 평탄화하지 않았다. `node scripts/flatten-school-yards.mjs --check`가 **rc 1: 타일 331, 꼭짓점 11,121 변경, 최대 2.2m**다. 헤더의 "두 번째 실행은 최대 0.1m"와 다르다. 결과로 **운동장 831곳 중 451곳(54%)이 판 없이**(`bake-school-yard` 'ground range > 0.3 m'로 건너뜀) 흙색 피복만 남는다. 사용자 요청 기능의 절반이 안 나온다 | `node scripts/flatten-school-yards.mjs --check` → rc 1. `node scripts/bake-school-yard.mjs --check` → 'plates 380 (skipped 451…)' |
| I3 | `school-yard.glb` 판 높이(`bake-school-yard` y = 표본 **최고** 지반, 모델 윗면 +0.06) + 판 충돌체 없음(OBSTACLES에 31 없음) | 판 윗면 − 지반: 중앙값 0.06m이지만 **380판 중 약 100판(26%)에서 0.3~0.36m**다(중앙,골대 네 기둥,조회대,철봉 자리 모두 같은 분포). 플레이어,골대,조회대,스탠드는 지형(heightAt)에 서므로 그 판에서는 **발과 장비 밑동이 흙 판 속 최대 0.36m에 묻힌다**. 골대 가로대는 판 위로 2.08m(2.44 − 0.36) | `node /tmp/claude-1000/s/311455680839/scratchpad/plate-gap.mjs $PWD` → goal,platform,bar,centre 모두 'p90 0.36, >0.2m 약 100/380' |

수정 방향(판단은 리드,작성자):
- I1: 유지 꼭짓점 주변을 같은 폭으로 섞거나(도로,건물에서 10~20m 페이드), 도로 가장자리,건물 모서리가 걸친 삼각형의 세 꼭짓점을 모두 유지.
- I2: 행이 바뀌면 flatten → build-playgrounds → bake-school-yard → trim → bake-alley-hydrants → bake-bike-parks 순서로 다시 돌리고, `--check`를 batch.sh에 넣기(아래 nit 4).
- I3: y = 표본 중앙값(또는 최저 + 0.06), 또는 판 범위를 0.1m로 좁히기.

### nit
1. **A50 `bake.json` fetch에 시간 제한이 없다.** `getJ`는 `readyPromise`(GLB 32개 + JSON `Promise.all`) 안에 있다. 그래서 fetch가 실패하면 조용히 넘어가지만, 응답이 멈추면 rooftop props 전체(옥상,입면,소화전)가 영영 ready가 되지 않는다. 기존 JSON도 같은 구조라 새 위험은 아니고, 139KB 파일이 하나 늘었을 뿐이다.
   - ①의 순서 자체는 안전하다. `ready`가 bake.json 도착 뒤에야 1이 되므로 rebuild 전에 오든 늦게 오든 첫 rebuild는 항상 `bk`를 본다. 실패하면 `bk`가 빈 배열이고 나머지 배치는 그대로다.
2. **A49b 골목 소화전(굽기)이 런타임 큰길 소화전(`hyds`, 70m 간격)과 간격 검사를 하지 않는다.** 골목과 큰길이 만나는 곳에서 몇 m 안에 두 개가 설 수 있다. 같은 슬롯 상한 200은 공유한다(굽기 400m 원 최대 약 30이라 여유 있음).
3. **`bake-props.mjs` `heightAt`의 타일 캐시 `T`가 첫 호출의 `dir`로 고정된다.** 한 프로세스에서 다른 `--dir`로 다시 부르면 옛 폴더 타일을 쓴다. 지금 스크립트들은 한 폴더만 써서 실제 영향은 없다.
4. **batch.sh*CI의 굽기 재현성 검사.** 제안: batch.sh ⑧에 `bake-school-yard --check`,`bake-alley-hydrants --check`,`trim-school-cover --check` 추가(셋 다 rc 0, 각 수 초). `flatten --check`는 I2 해결 전까지 rc 1이라 넣으면 실패한다. (C106 게이트 기록에 'bake --check 3종'이 있어 리드 쪽에서는 이미 돌리는 것으로 보인다, 설치된 batch.sh에 넣을지는 리드 결정.)

### 확인했고 문제없는 것
- A47(rooftop 두 루프 합침): `O`는 `O.every`로만 읽어 원 순서가 바뀌어도 판정이 같다. wall-units `D`를 건물 루프로 옮긴 것은 값이 같다.
- A5ci 별칭 제거: 읽는 곳 없음(A5ci 절).
- A48,A50 런타임 `for (const r of bk) d2 < 16e4 && put(...r)`:
  - 기존 배치 뒤에 넣어 기존 결과가 불변이다. `put`은 슬롯 메시가 없거나(GLB 실패) 가득 차면 넘긴다.
  - 슬롯 31(판)은 OBSTACLES 없음 = 충돌체 없음(I3의 원인이기도 함). 슬롯 11(소화전)은 기존 0.9m 기둥 충돌체를 그대로 받는다.
- B87 civic: 골대 0.2m 기둥 ±3.76 < 자리 검사 ±3.8, 가로대 7.52가 두 기둥을 덮는다. 철봉 기둥 12,13,14와 봉 1.1m 둘(11.95~13.05,12.95~14.05)이 free 자리 13 ± 1.1 안이다. `WH = [1,1,1]`은 lin(1) = 1과 같다.
- B87 projecting-signs: `top − st > 20.8`은 옛 `top − (st − 4.2) > 25`와 대수적으로 같다(경계 부동소수 차이만).
- ③ 장비 자리 ↔ 판 범위: 판 축소 한계(축 L − 2, 학교 쪽 |g| + 1.5, 반대 |g| + 0.5)가 골대(L − 4),조회대(|g| ± 1.5),스탠드(|g| + 1.2),철봉(|g| ± 0.1)을 모두 판 위에 둔다. 높이 문제는 I3뿐이다.
- ② 다른 루프 지형 사용처: HLOD 블록에는 높이가 없다(cx*cz,w*d,h, 런타임이 지형에 얹음) → 평탄화 뒤 낡은 값이 없다. 소화전,판은 평탄화 뒤에 구워져 지금 타일과 맞다(`--check` rc 0). 도로,건물은 I1.
- ④ 결정성: `build-playgrounds`,`bake-school-yard`,`bake-alley-hydrants`,`trim-school-cover`의 `--check`는 모두 rc 0(같은 입력 → 같은 바이트). 예외는 flatten(I2).
- 검사 중 `public/chunks/bake.json`이 수정됨으로 보인 것은 리드 C104 배치(bike-parks 슬롯 13,14,15,28~30, 09:22:36)다. 내 `--check` 실행은 쓰지 않았다(슬롯 11,31 '변화 없음').

도구: `/tmp/claude-1000/s/311455680839/scratchpad/flat-impact.mjs <root> 33b26076`(도로,건물 영향), `flat-point.mjs <root> 33b26076 x z 반폭`(한 점 전후), `plate-gap.mjs <root>`(판 − 지반).
같은 판정,상수,변수를 공유하는 다른 기능: 코드 변경 없음. I1,I2를 고치면 지형 타일이 바뀌므로 `build-playgrounds`(생략 비트),`bake-school-yard`,`bake-alley-hydrants`(y),`bake-bike-parks`(y),`trim-school-cover`, 그리고 런타임 heightAt을 쓰는 모든 레이어(도로 메시,차량,NPC,소품)가 함께 바뀐다.

### A5cj-2 다음 대상: C104 배치(리뷰 당시 staged, C106 커밋에서는 C88,C89,C98이 제외됨)
- 결론: **important 0, nit 0.**
- 남은 참조 확인: rooftop-props에서 지운 `bAnc`,`parks`,`hanParks`,`SLIDE`,`PAV_PTS`,`bikePts`,`HR`는 남은 참조가 없다(A5cf-1과 같은 ReferenceError 위험 없음). 남은 `spanH`,`rPts`,`clamp`,`Mcos`,`Msin`은 정의가 그대로다.
- staged 상태로 regress-push-props,regress-bldg-paths PASS.
- 워커(C88,C98, 커밋에선 제외, C98b 재설계 때 참고): `onRoad`(363행),`ceil`(10행)은 새 코드보다 앞에 정의돼 있다. `K = ceil((gL − gc)/floorA + .7)`는 평지(gL = gc)에서 1이라 옛 `gc + floorA`와 같다. 내리막 낮은 끝에서 0,음수가 되어도 띠 시작 높이,v가 유한하다. C100 `gL = min(gi, gj) || gc`는 유리 면(0, 0)에서 gc다.
- wall-units C89,C98(커밋에선 제외): `pw = Q && findIndex + 1`(0 = 없음, 3 = 6m)이다. 옛 `!pw` 조건은 결과가 같다. 워커 n6의 '앞 2m 길 아님' 조건은 재현하지 않는다(주석에 명시).
- C103 bake-bike-parks: 워커를 Node에서 돌려 런타임과 같은 충돌체,도로를 얻는다. 높이는 굽는 시점 지형이므로 I2 평탄화를 다시 돌리면 이 스크립트도 다시 돌려야 한다.

### A5ck C104가 깨는 `tests/data-contracts.mjs`, 목록,표 갱신 패치 `.agent-shots/a5ck-data-contracts.patch` (리드 공지: 사용자 승인 범위), **대체됨**
- 문제: C104를 적용하면 data-contracts가 rc 1이다.
  1. 소비자 표: `ddareungi-parks`,`hanriver-parks`,`seoul-parks.json`의 런타임 소비자가 사라짐(→ `scripts/bake-bike-parks.mjs`).
  2. 단언 `subway station JSON must seed bike placement`: 런타임 대여소 배치가 bake로 옮겨져 실패.
- 패치 내용(테스트 한 파일):
  - `scripts/`도 소비자로 센다(읽기만: `readFileSync(... 'public/data/<file>')` 직접 또는 그 helper `J('<file>')`). 표를 실제 소비자로 맞췄다(bake-bike-parks + 다른 루프 스크립트 4개).
  - 단언은 지우지도 완화하지도 않음: `count > 0`과 메시지는 그대로이고, 입력만 실제 manifest origin,실제 `bake.json`,가산디지털단지 역 좌표(−8417.8, 9475.1)로 줬다. **단언 하나 추가(더 엄격)**: `bake.json`에 역 100m 안 slot 13 행(지금 47.9m).
  - 확인(임시 worktree = 108f080f + staged C104 + 이 패치): data-contracts PASS, regress 7/7 PASS. 임시 worktree는 지웠다.
- **결과(67d9d8d6):** 리드가 C106에서 data-contracts를 직접 갱신했다(`buildConsumers` 표 + 스크립트 문자열 포함 검사). 이 패치는 더는 적용되지 않는다. 지금 data-contracts PASS.
- nit(C106 판): 대여소 단언의 목 fetch가 합성 행 `[13, 3, 0, 4, 0]`을 준다. 그래서 subway JSON이 실제로 bake 행을 만드는지와 무관하게 통과한다(메시지와 검사 내용이 다름). A5ck 판의 추가 단언 한 줄(실제 `bake.json` 역 100m 안 slot 13 행)만 옮기면 메시지대로 검사된다.
- 같은 판정,상수,변수를 공유하는 다른 기능: 런타임 코드 무변경.

## A5ck-b batch.sh ⑧b 굽기 재현성 단계 (설치 `/home/snupi/Work/.team/tools/batch.sh`, 원본 `.agent-shots/batch-tool/batch.sh`)

- 내용: `scripts/bake-*.mjs` 중 `--check`를 지원하는 것을 전부 `--check`로 돌린다. 지금은 bake-school-yard,bake-alley-hydrants,bake-bike-parks 3개(각 0.3.1.6,22초). `bake-props`(공용 도우미),`bake-fleet-models`(다른 형식)는 제외한다.
  - 하나라도 다르면 `8b bake --check: FAIL n/m, differs: <이름>`, 한 줄 요약은 `BATCH FAIL@bake … | bake 2/3 (<이름>)`이고 적용한 패치는 되돌린다.
  - `--check`는 비교만 하고 쓰지 않는다(`bakeSlot`이 다르면 쓰기 전에 exit 1). 새 bake 스크립트는 `--check`만 지원하면 자동으로 들어간다.
- 설치 전 확인: 설치본이 v2 원본과 같았다(리드 수정 없음). 그래서 이 블록만 더해 덮어썼다.
- 시험(임시 worktree 6bb79555, `--no-pull`, 끝난 뒤 `git worktree remove`):
  - 통과 경로: `BATCH OK 6bb79555 | 0 patch(es) | perf:quick OK | totalJS 408959B left 641, worker 14985B CI-left 375 | audit OK | regress 7/7 | playgrounds OK | bake 3/3 | geom skip`
  - 실패 경로: 소화전 행 하나의 y를 +0.5m 바꾼 bake.json 패치 → `BATCH FAIL@bake … | bake 2/3 (bake-alley-hydrants)` → 되돌림 1경로, 트리 깨끗.
- 포함하지 않은 것(리드 지시 범위 = bake-*): `trim-school-cover --check`(rc 0, bake 이름 아님)와 `flatten-school-yards --check`. 후자는 지금도 rc 1이라 넣으면 항상 실패한다(아래 재측정).
- 같은 판정,상수,변수를 공유하는 다른 기능: 런타임 코드 변경 없음. batch 한 번에 약 24초 늘어난다(bike-parks가 워커를 Node에서 돌림).

### A5cj 재측정 (6bb79555, B89,B90 뒤)
- I1(평탄화가 도로,건물 둘레를 기울임): **그대로**다. 33b26076 대비 변경 타일 375. 도로 가장자리 기울기 변화 ≥1m 804(c1 8, c2 39, c3 57), 건물 둘레 ≥1m 680동,≥2m 98동.
- I2(타일 ↔ 행 불일치): **커졌다**. `flatten-school-yards --check` rc 1, 행 660, 타일 361, 꼭짓점 15,522 변경, 최대 4.0m(B88 때 11,121,2.2m). 판은 599(건너뜀 229, 전 451)로 늘었다, B89,B90이 행 쪽을 지형에 맞춰 정리한 결과다.
- I3(판이 지반보다 떠 발,장비가 묻힘): **커졌다**. 판 윗면 − 지반 중앙값 0.06 → **0.16m**, 0.2m 넘는 판 100/380 → **193/599(32%)**, 최대 0.36m 그대로(중앙,골대,조회대,철봉 같은 분포).
- bake `--check` 3종,trim `--check`는 모두 rc 0이다(굽기는 지금 타일과 맞음).

## A5cl 리뷰, d3994e3d(A51 bake 1km 타일,A52 시계탑,A53 봉투,A54 간판 상자), 버그 관점 (코드 수정 없음)

결론: **important 1, nit 4.** 런타임 타일 순서,슬롯 상한,행끼리 겹침은 문제없다.

### important
| # | 위치 | 결함 | 재현 |
|---|---|---|---|
| I1 | `scripts/r2-deploy.mjs` `cacheControlFor` (A51 `public/_headers`와 불일치) | A51은 `_headers`에 `bake_*.json`,`bake-tiles.json`을 `max-age=300`(다시 구우면 같은 이름으로 내용이 바뀜)으로 넣었다. 그러나 `pages.yml`이 `VITE_ASSET_BASE_URL = vars.ASSET_BASE_URL`을 주면 `assetUrl`은 R2를 가리킨다. R2 객체의 Cache-Control은 `_headers`가 아니라 `r2-deploy.mjs`가 정하고, 두 이름 모두 기본값 `max-age=86400, stale-while-revalidate=86400`(최대 2일)으로 떨어진다. 다시 구운 뒤 최대 2일 동안 **색인(낡음)과 타일(새것)이 섞여**: 새 행 있는 타일은 색인에 없어 안 받고(행 사라짐), 지운 타일은 받으려다 404(조용히 무시), 같은 타일 안에서는 옛 행,새 행이 다른 타일과 섞인다. 로컬 게이트(perf:quick,regress)는 R2 경로를 안 탄다 | `r2-deploy.mjs` 61~74행, `chunks/manifest.json`만 300s, `c_/s_/height_` 7일, 나머지 기본 1일. `_headers` 31~37행은 300s |

수정 방향(리드 판단, r2-deploy는 BLDG 밖 파일일 수 있음): `cacheControlFor`에 `/^chunks\/(bake_-?\d+_-?\d+|bake-tiles)\.json$/` → manifest와 같은 `max-age=300, stale-while-revalidate=3600` 한 줄. (`bake.json`,`bake-meta.json`은 런타임이 안 받으므로 R2에 올릴 필요도 없음, nit 4.)

### nit
1. **타일 fetch 실패는 세션 동안 다시 안 받는다.** `ix.delete(k) && getJ(...)`가 키를 먼저 지우고, 실패하면 getJ가 조용히 넘긴다 → 그 1km² 안 bake 행(소화전,판,시계탑,봉투,대여소)이 새로고침까지 없다. 한 파일(A50) 때도 재시도는 없었지만, 이제 551번 요청이라 일시 실패를 만날 확률이 늘었다. 실패 시 `ix.add(k)`로 되돌리면 다음 rebuild가 다시 받는다.
2. **이동 중 400m 가장자리 행이 한 박자 늦게 나온다.** rebuild는 140m 이동마다(0.75초 간격) 돈다. 상자 여유는 500 − 400 = 100m < 140m라, 새 타일의 행 중 플레이어에서 약 360~400m인 것은 도착 + 다음 rebuild(≈0.75초+fetch) 뒤에 나온다. 소품이 작고 멀어 눈에 거의 안 띄고, 결국 같은 결과로 수렴한다(리드 설명의 '첫 rebuild'와 같은 성격). 상자를 ±540m로 넓히면 없어진다(타일 수는 같은 2×2~3×3).
3. **시계탑 기단이 운동장 판 속에 묻힌다(A5cj I3과 같은 원인).** 시계탑 y = 9점 **최저** 지반, 판 y = **최고** 지반 + 0.06. 시계탑 자리(k = g, p = 10)는 판 범위(학교 쪽 |g| + 1.5) 안이라, 판 있는 운동장에서는 기단 아래 최대 0.36m가 흙 판 속이다. 판이 없는 운동장(시계탑 702 > 판 599)은 해당 없음.
4. **`bake.json`(278KB),`bake-meta.json`이 이제 런타임에서 쓰이지 않는데 dist,R2에 계속 올라간다.** 빌드 원본이라 `public/` 밖(예: `data-src/`)이나 r2-deploy 제외 목록으로 옮길 수 있다. 전송 예산엔 영향 없음(요청 0).

### 확인했고 문제없는 것
- A51 타일 덮기: 표본 −500,0,+500 × 2축은 1km 격자에서 [p−500, p+500] 상자에 걸치는 타일을 빠짐없이 고른다(간격 500 < 타일 1000). `bk`는 타일마다 한 번만 쌓여(키 삭제) 중복 행 없음. 최대 4만9천 행이라 매 rebuild 전 행 거리 검사 비용도 작다.
- 행 순서 의존: 400m 원 안 슬롯별 최대 행 수(아무 행 중심), 11: 25, 13: 1, 15: 10, 28: 8, 31: 6, 32: 6, **33: 38, 34: 28**, 모두 상한 200보다 훨씬 작아, 타일 도착 순서가 달라도 put 결과(인스턴스 순서 말고는)가 같다.
- bake 행끼리 1.2m 안 겹침(봉투 33,34 ↔ 시계탑 32 ↔ 소화전 11): **0쌍**. 시계탑끼리 30m 안 0쌍(가장 가까운 49.9m = 다른 운동장).
- 타일 크기: 551개, gzip 최대 1,702B,중앙 199B, 색인 3,978B. `bakeSlot` `--check`가 색인,타일,지운 타일(stale)까지 비교한다(A5ck-b ⑧b가 그대로 잡음).
- A52 OBSTACLES 32: `put`의 충돌 상자는 행 행렬(축척 포함)로 변환되므로 1.4 × 0.56 ≈ 0.8m 반폭이 맞다.
- A54 간판 상자: 외곽 x 0.15~0.75, y 0~1, z ±0.135가 옛 판면(±0.135)과 같아 차양,끝 검사 불변. 색 1.12는 옛 판면이 덮던 앞면 86%(0.552×0.94/0.6)와 같아 전체 밝기 변화는 테두리 2~3cm뿐.

같은 판정,상수,변수를 공유하는 다른 기능: 코드 변경 없음. I1을 고치면 R2의 다른 기본값 파일(`chunks/*.json` 중 manifest,s_ 외)은 그대로다. nit 1,2는 `rooftop-props` rebuild 한 곳(`ix`,상자 ±500)만 바뀐다.

## A5cm 리뷰, 48c50792(B91 대야 봉투 bake,B92 필로티 색), 버그 관점 (코드 수정 없음)

결론: **important 0, nit 3.** 대야 무리 재현은 런타임과 같은 입력이다(아래 확인). 걸리는 것은 운영 비용과 다른 루프 코드와의 결합이다.

### nit
1. **봉투 행이 런타임 배치 코드의 '사진'이라, 다른 루프가 그 경로를 바꾸면 조용히 낡는다.**
   - `tub-bags.mjs`는 `src/chunk-worker.js`(Near 빌드,충돌체),`src/street-props.js`,`src/alley-pots.js`,`ChunkCollider.quads`,`worker-tables`를 Node에서 그대로 돌려 대야 자리를 얻는다.
   - 이 중 하나라도(다른 루프 푸시 포함, 워커는 공용) 대야 자리를 옮기면 bake 행은 옛 자리에 남는다: 대야 없는 봉투 더미, 또는 옮겨진 담,길 위 더미.
   - CI는 bake `--check`를 돌리지 않는다. 그래서 그다음 BLDG batch의 ⑧b가 **상관없는 패치에서** `FAIL@bake (bake-alley-bags)`로 처음 드러난다.
   - 제안(리드 판단): CI quality gate에 `node scripts/bake-alley-bags.mjs --check` 한 줄(약 2분), 또는 ⑧b 실패 메시지에 '워커,street-props,alley-pots가 바뀌었으면 다시 굽기만 하면 됨'을 명시.
2. **⑧b가 약 2분 길어졌다.** `bake-alley-bags --check`가 6스레드로 전 청크 Near 빌드를 다시 해서 **114초**다(A5ck-b 때 bake 3종 합 24초). 결과는 rc 0(4,658,9,480행 변화 없음). 지금은 통합이 60분,패치 3개마다라 감당할 만하다. 줄이려면 대야 행을 캐시하고(입력 파일 해시가 같으면 재사용) 바뀐 경우에만 다시 계산하면 된다.
3. **`--dir`를 주면 대야 쪽 행이 빠진다, `--dir public/chunks`처럼 같은 폴더를 줘도.** `bakeSlot`은 슬롯째 바꾸므로 그렇게 실행하면 대야 봉투 9천여 행이 지워진 채 써진다(`--check`면 '다름'으로 실패). 지금 `--dir`로 부르는 테스트,스크립트는 없다(`git grep` 0). 조건을 '`--dir`가 public/chunks가 아니면'으로 바꾸면 없어진다.

### 확인했고 문제없는 것
- 입력 일치: 런타임 `chunkJob`은 `near()`(3×3 roads,`!bx && !tank && !ledge` 건물 quads,bAt ±0.4,`roadIndex(roads, 9, undefined, 0.3)`) + own*coll,shop,heightAt,ter*rm(±12m)이다. `tub-bags`가 같은 식,같은 상수로 만든다.
- 런타임이 이웃 청크,지형 타일 도착 전에 먼저 배치해도 서명(칸당 길,충돌체,지형 + rm)이 바뀌면 다시 계산하므로 결국 같은 3×3 결과로 수렴한다 → 대야와 bake 봉투가 맞는다. 도착 전 잠깐은 대야만 보일 수 있다.
- 결정성: 청크를 6조각으로 나눠도 행을 정렬한 뒤 `bakeSlot`이 다시 정렬한다. hash는 `Math.sin` 기반(V8 fdlibm, 플랫폼 같음).
- 상한: 400m 원 안 최대 58,81 < 200(리드 측정). A53 무리와 2m 안이면 대야 쪽을 생략해 같은 자리 두 더미가 없다.
- B92 `PILOTI_COL` 0.3 → 0.42: 소비처는 워커 필로티 면뿐(`worker-tables` 상수), batch `--geom` 통과.

같은 판정,상수,변수를 공유하는 다른 기능: 코드 변경 없음. nit 1의 결합 대상 = `chunk-worker.js`,`street-props.js`,`alley-pots.js`,`streamer.js`(ChunkCollider),`worker-tables.js`를 바꾸는 모든 루프.

### CI (Quality Gate), 3cbcdc73,df210683,4c37b4c9,108f080f, 덤으로 dcbe8159
- 다섯 run 모두 failure. 원인은 모두 알려진 **SENTINEL-08b**(500km/h 3-pass 비행 commit 비용 > 1.8ms) 하나뿐이다. BLDG 원인(ReferenceError,TypeError,workerKB,다른 단언)은 없다.
- 48c50792(B91,B92),95275da2는 진행 중, 5분 간격 단일 조회로 계속 본다.
- 감시 도구 메모: 처음 루프는 `gh run list --limit 15`에서 ID를 골랐는데, 그사이 run이 15개 넘게 쌓여 빈 결과로 끝났다. 이제 `gh run view <id>`로 ID별 조회한다.
- 48c50792(B91,B92): failure, 원인 SENTINEL-08b 하나뿐(BLDG 원인 없음).

## A5cn 축소 −390B, `.agent-shots/d-shrink-9527.patch` (55ea4388 기준, `git apply --check` 통과)

- 결과(perf-static, 55ea4388 빌드): totalJS **409,599 → 409,209B, 여유 1 → 391B**. 대기 B95 13 + A57 111 + A58 54 = 178B를 넣어도 213B 남는다.
  - 워커 번들은 안 바뀜(15,007B).
- 같은 GLB 목록,같은 요청 순서,같은 배치 → 출력은 동일하다.

### ① GLB 슬롯 이름 목록을 번들 밖 `manifest.propModels`로 (−326B)
- `src/props/rooftop-props.js`의 `FILES` 문자열(37개 이름, 571자, gzip 326B)을 지우고 `const FILES = manifest.propModels || []`로 읽는다.
  - manifest는 부팅 때 이미 받아 `createRooftopProps`에 넘기는 객체다 → **요청 추가 0, 대기 0**. 이름,순서는 HEAD의 `FILES`와 비트 동일(스크립트로 비교 true).
- 원본 목록은 `scripts/lib/prop-models.mjs`(`PROP_MODELS`, 끝에만 추가 규칙 그대로). 쓰는 곳:
  - `scripts/build-chunks.mjs`: manifest를 새로 쓸 때 `propModels`를 넣는다(B71e playgrounds와 같은 '재생성 때 빠짐' 위험 차단).
  - `scripts/bake-props.mjs` `bakeSlot`: `manifest.propModels`가 목록과 다르면 고쳐 쓰고, `--check`면 실패 → batch ⑧b가 잡는다.
- 소스 정규식으로 `FILES`를 읽던 스크립트 둘을 `PROP_MODELS` import로: `bake-props.mjs`(import 뒤 export, 파일 안에서도 쓰므로 로컬 바인딩 필요, A5cf-1 교훈), `trim-school-cover.mjs`.
- manifest.json 변화: 키 `propModels` 하나 추가뿐(다른 키 0 변경, 스크립트 비교). manifest 전송량은 +약 300B gzip, totalJS에서 같은 양이 빠짐(초기 전송 합 거의 불변).

### ② 지하철역,교차로 소품 다섯 루프 공용 함수 + 같은 점 간격 검사 묶음 (−64B)
- `tp(...)`: '간격 검사 → spanH → put,목록 기록'이 같은 꼴인 루프 다섯 곳(폴사인 2,환풍구,거치대,그늘막,신호제어함)을 한 함수로.
  - 검사 순서와 단락 평가가 같다. 먼저 계산되는 인자(rPts,점 배열,Matan2)는 순수하다.
  - 높이는 `y0 + o + e`: 옛 `y0 + SW` = `(y0 + SW) + 0`, 거치대 옛 `y0 + SW − .01` = `(y0 + SW) + (−.01)`로 덧셈 순서와 비트가 같다.
- `F(x, z, 목록, 반경, …)`: 같은 점 `far` 여러 개를 한 호출로(6곳, 순서,단락 그대로).
- gzip은 반복을 이미 잘 줄여서 이런 구조 축약은 다섯 루프를 합쳐도 수십 B뿐이다. 250B는 '한 번만 나오는 내용'(이름 목록)을 빼야 나왔다.

### 테스트 (사용자 승인 범위, 목록,고정값 갱신, 단언 삭제,완화 없음)
- 목 manifest 세 곳에 `propModels: PROP_MODELS` 추가: `regress-push-props`,`data-contracts`,`regress-bldg-paths`(2곳). 안 넣으면 GLB를 하나도 안 받아 기존 단언이 실패한다, 단언은 그대로.
- **단언 하나 추가(더 엄격)**: `regress-playgrounds`, 실제 `manifest.propModels`가 `PROP_MODELS`와 같아야 함(빠지면 옥상,입면,거리 소품,bake 행이 조용히 사라지므로).
- 확인(임시 worktree 55ea4388 + 패치, 표적만 6코어 병렬):
  - 통과: regress-push-props, regress-bldg-paths, data-contracts, regress-playgrounds, regress-rooftops PASS, bake `--check` 5종 rc 0(alley-bags 포함), `trim-school-cover --check` rc 0, smoke-bldg 30 seed 'no errors'.
  - 실패 경로: manifest에서 `propModels`를 지우면 regress-playgrounds rc 1, `bake-school-yard --check` rc 1('manifest.propModels가 다름'). 되돌린 뒤 rc 0.
  - perf:quick,전체 게이트는 리드 batch에서(지시대로 넘기기 직전 1회는 batch가 함).
- 같은 판정,상수,변수를 공유하는 다른 기능:
  - `FILES` 슬롯 번호를 쓰는 모든 것, bake 스크립트 전부(`bakeSlot` 이름 → 슬롯), `bake-meta.json` names 검사, `OBSTACLES`,`FAC`,`meshes[i]` 슬롯 상수, 런타임 bake 행 `put(...r)`.
  - 이름,순서가 같아 모두 그대로다. 새 GLB는 이제 `scripts/lib/prop-models.mjs` 끝에 추가한 뒤 아무 bake 스크립트를 한 번 돌리면 된다(bake-props 오류 문구도 그 경로로 바꿈).
  - `build-chunks.mjs`는 다른 루프와 공유하는 빌드 스크립트, import 한 줄,대입 한 줄만 더했다.
- **상태: 보류(리드)**, cf0f9bff에서 JS-DIET-6(−8.5KB)으로 여유 752B가 되어 당장 불필요. 다시 필요해지면 그 main 기준으로 다시 뽑는다.

## A5co cf0f9bff에서 깨진 BLDG 검사 3개, 고침 `.agent-shots/d-fix-cf0f.patch` (깨끗한 cf0f9bff에 `git apply --check` 통과)

결론: 세 실패 모두 다른 루프 병합이 **입력을 바꿨거나(① ②) 생성 파일이 1 ulp 어긋난(③)** 결과다. BLDG 코드 버그는 없다. 재생성 스크립트로 맞췄고, 테스트는 고치지 않았다.

| # | 증상 | 원인 | 고침 |
|---|---|---|---|
| ① | `build-playgrounds --check` 'manifest 불일치'(828곳) | 5a9f77a4(A15,A18 히어로 랜드마크)가 청크 `c_0_9`,`c_1_-1`을 다시 구움 → `playgroundsMeta.inputSha256`(청크,지형 입력 해시)만 달라짐 | `node scripts/build-playgrounds.mjs` 재실행. **운동장 행 828개는 비트 동일**, `playgroundsMeta`만 바뀜(스크립트로 키별 비교). 판,시계탑,봉투,소화전 bake는 행이 같아 `--check` rc 0 |
| ② | `bake-bike-parks --check` ERR_UNKNOWN_FILE_EXTENSION | 이 스크립트는 옛 런타임 avoid(지하철 지상 출구)를 재현하려고 `src/subway.js`를 Node에서 import한다. JS-DIET-6(3751fa58)이 거기에 `import './subway.css'`와 모듈 첫 줄 `await fetch('data/subway-meta.json')`을 넣어 Node에서 둘 다 실패 | 스크립트 두 줄: CSS는 빈 모듈 훅(`registerHooks`, `tests/search-teleport.mjs`와 같은 방식), 상대 경로 fetch는 `public/` 파일로 답함(그 밖 URL은 원래 fetch). 그 뒤 '다름'(slot 13)이라 **다시 구움**(아래) |
| ③ | `data-contracts` deepEqual 실패 `[0.62,0.74…]` | `public/data/worker-tables.json`(JS-DIET로 워커가 fetch하는 표)이 `src/worker-tables.js` `WORKER_TABLES`와 **값 하나**가 다름: `.11.1` = B92 `PILOTI_COL` lin(0.42), JSON `0.3746242985388657` vs JS `0.37462429853886575`(1 ulp). f80154f7 'sync worker-tables.json'이 다른 방법으로 계산한 듯 | `JSON.stringify(WORKER_TABLES)`로 다시 씀, 그 한 숫자만 바뀜(나머지 바이트 동일 확인). 런타임 워커(JSON)와 Node bake 스크립트(JS 표)가 다시 같은 값을 씀 |

### ② 다시 굽기 내용 (slot 13 따릉이 대여소 56 → 54행, 나머지 슬롯 변화 없음)
- 빠짐 5, 생김 3: (37.55581, 126.89528)→(37.55560, 126.89460), (37.48555, 126.90186)→(37.48561, 126.90165), (37.53072, 127.06670)→(37.53045, 127.06676), 없어짐 (37.60379, 127.02480),(37.51623, 127.13084).
- 원인 확인: 55ea4388과 cf0f9bff에서 `createSubwaySystem` 지상 출구 100점을 뽑아 비교 → **3개 역에서 출구 6점이 0.14~51m 옮겨짐**(예 (348.3, 9958.0) → (302.0, 9946.6) 47.7m, (−6731.4, 8976.4) → (−6727.6, 8975.9) 3.9m, (13479.2, 5589.8) 0.14m). 대여소는 출구 9.5m 회피,간격 판정을 따르므로 같이 움직였다.
- **리드 참고(다른 루프)**: JS-DIET-6은 '출력 동일 축소'로 보이지만 `subway.js` 지상 출구 위치가 바뀌었다(위 3역). 의도한 변경인지 그 루프에 확인할 가치가 있다, BLDG 쪽은 지금 런타임을 따라 다시 구웠다.

### 확인 (임시 worktree cf0f9bff + 고침, 표적만 6코어 병렬, 끝나고 worktree 지움)
- `--check` rc 0: build-playgrounds, bake-school-yard, bake-school-clock, bake-alley-hydrants, bake-alley-bags, bake-bike-parks, trim-school-cover.
- PASS: data-contracts(23 JSON,2624 ARCH), regress-playgrounds, regress-bldg-paths, regress-push-props, regress-rooftops.
- 패치: 9파일(manifest.json,bake.json,bake_{tx}_{tz} 5개,worker-tables.json,bake-bike-parks.mjs), 4.0MB(manifest,bake.json이 한 줄 JSON이라).
- 테스트 수정 없음. 단언 그대로.

같은 판정,상수,변수를 공유하는 다른 기능:
- `worker-tables.json` = 워커가 받는 색 표 전부, 바뀐 값은 필로티 색 하나뿐이고 1 ulp라 화면 차이 없음.
- `manifest.playgroundsMeta`를 읽는 것은 `build-playgrounds --check`,`regress-playgrounds`뿐.
- `bake-bike-parks.mjs`의 fetch,CSS 훅은 이 스크립트 프로세스 안에서만 적용된다(런타임 무관).
- **재발 방지 제안**:
  - `worker-tables.json` 생성 스크립트가 저장소에 없다(손 동기화). `node -e`로 `JSON.stringify(WORKER_TABLES)`를 쓰는 한 줄 스크립트나 data-contracts 실패 문구에 그 명령을 넣으면 같은 일이 안 생긴다.
  - 청크를 다시 굽는 루프는 `build-playgrounds`와 bake 스크립트를 함께 돌려야 한다(B71e 규칙과 같은 성격).
- **결과**: 리드 통과,푸시(89053dfb).

## A5cp worker-tables 생성 스크립트 + bake 공용 Node 셔임, `.agent-shots/d-shim-gen.patch` (89053dfb에 `git apply --check` 통과)

### ① `scripts/gen-worker-tables.mjs` (새 파일)
- `public/data/worker-tables.json` ← `JSON.stringify(WORKER_TABLES)`(`src/worker-tables.js`). `--check`면 쓰지 않고 다르면 exit 1.
- 지금 파일과 바이트 동일(1,915B, 끝 줄바꿈 없음 그대로) → `--check` rc 0.
- `tests/data-contracts.mjs`: `assert.deepEqual(workerTables, WORKER_TABLES)`에 **메시지 인자만** 추가, 'public/data/worker-tables.json ≠ src/worker-tables.js WORKER_TABLES, node scripts/gen-worker-tables.mjs 로 다시 생성(--check로 확인)'. 비교 대상,방식 그대로.
- 시험: JSON 끝자리를 A5co 때 값(…657)으로 되돌리면 `--check` rc 1이고, data-contracts는 위 문구로 실패한다. `node scripts/gen-worker-tables.mjs`가 다시 쓴 파일은 원본과 `cmp` 동일.

### ② `scripts/lib/node-shim.mjs` (새 파일), bake,빌드 스크립트 공용 대역
- CSS import → 빈 모듈(`registerHooks`), 상대 경로 `fetch('data/…')` → `public/` 파일(없으면 404 Response). 절대 URL은 원래 fetch. 두 번 import해도 한 번만 건다.
- 연결:
  - `scripts/bake-props.mjs`가 import → 모든 bake 스크립트에 적용.
  - `scripts/lib/tub-bags.mjs` 워커 스레드 첫 줄에서 import(훅,fetch는 스레드마다 따로).
  - `bake-bike-parks.mjs`의 A5co 인라인 훅,fetch 두 줄은 지우고 셔임으로.
- 한계(파일 머리에 적음): 정적 import는 셔임 실행 전에 모두 로드된다. 그래서 src/ 모듈은 셔임 뒤 동적 import로 불러야 하고, 정적 그래프에 CSS가 있으면 `node --import ./scripts/lib/node-shim.mjs <스크립트>`로 실행한다.
- 시험:
  - 셔임 뒤 `await import('src/subway.js')` 성공(CSS + 모듈 첫 줄 fetch).
  - `node --import ./scripts/lib/node-shim.mjs`로 정적 CSS가 있는 `src/search/index.js` import 성공.
  - `bake-bike-parks --check`는 인라인 두 줄 없이 rc 0이다 → 셔임이 실제로 쓰임.

### 확인 (임시 worktree 89053dfb + 패치, 표적 6코어 병렬, worktree 지움)
- `--check` rc 0: bake-school-yard, bake-school-clock, bake-alley-hydrants, bake-alley-bags(tub-bags 워커 경로), bake-bike-parks, trim-school-cover, gen-worker-tables.
- PASS: data-contracts, regress-push-props.
- 테스트 변경은 data-contracts 메시지 문구 한 곳뿐(단언 무변).

### batch.sh (패치 밖, 설치본 갱신 `/home/snupi/Work/.team/tools/batch.sh`)
- ⑧b 목록에 `scripts/gen-worker-tables.mjs`를 파일이 있을 때만 추가 → 이 패치가 들어간 뒤부터 '8b bake --check 6/6'(bake 5 + gen 1)로 센다. 다르면 `FAIL@bake (gen-worker-tables)`.
- 설치 전 설치본 = 내 원본 확인(리드 수정 없음). `bash -n` 통과.

같은 판정,상수,변수를 공유하는 다른 기능:
- `WORKER_TABLES`를 읽는 것: 런타임 워커(JSON fetch), Node bake 스크립트(tub-bags,bike-parks, JS 직접), data-contracts. gen 스크립트는 둘을 같게 유지할 뿐 값은 안 바꾼다.
- 셔임은 bake-props를 import하는 프로세스(모든 bake 스크립트)의 전역 `fetch`를 바꾼다. 지금 그 스크립트들 안의 fetch 사용은 src/ 모듈의 상대 경로 fetch뿐이다(절대 URL은 그대로 통과).
- 런타임 번들 변화 0(scripts/,tests/만).
- 리드 메모: batch.sh 설치본 수정은 무해했지만, 앞으로 `.team/tools` 수정은 먼저 리드에게 말하고 승인 뒤 설치한다.

## A5cn-b 축소 −390B 다시 뽑기 (89053dfb 기준), `.agent-shots/d-shrink-a5cn.patch` (27.7KB, 9파일)

- 내용은 A5cn과 같다: GLB 슬롯 이름 목록을 `manifest.propModels`로 옮기고(원본 `scripts/lib/prop-models.mjs`), `rooftop-props`에 `tp`,`F` 헬퍼를 넣는다. 테스트 목 manifest 4곳에 목록을 넣고, regress-playgrounds에 더 엄격한 단언 1개를 더한다.
  - 37개 이름은 89053dfb `FILES`와 비트 동일(스크립트 비교 true).
- **manifest.json은 패치에서 뺐다.** 패치를 적용한 뒤 batch 전에 아래 명령을 실행한다:
  - `node scripts/bake-school-yard.mjs`
  - `bakeSlot`이 `manifest.propModels`가 없거나 다르면 써 넣는다. 그 밖의 bake 파일은 같은 바이트로 다시 쓰이므로, git에는 `manifest.json` 한 키 추가만 보인다(확인함).
  - 이 명령 없이 batch를 돌리면 regress-playgrounds가 'manifest.propModels ≠ scripts/lib/prop-models.mjs, node scripts/bake-school-yard.mjs(아무 bake 스크립트) 실행 필요'로 실패한다. bake `--check`도 'manifest.propModels가 다름'으로 실패한다. 빠뜨려도 조용히 지나가지 않는다.
- 결과(perf-static, 같은 기계,같은 빌드): 89053dfb **totalJS 409,028B(여유 572) → 408,638B(여유 962) = −390B**. 워커 15,028B 그대로.
- 확인(임시 worktree 89053dfb + 패치 + 위 명령, 표적 6코어 병렬, worktree 지움):
  - PASS: regress-push-props, regress-bldg-paths, data-contracts, regress-playgrounds, regress-rooftops. smoke-bldg 30 seed 'no errors'.
  - `--check` rc 0: bake-school-yard, bake-school-clock, bake-alley-hydrants, bake-alley-bags, bake-bike-parks, trim-school-cover.
- 대기열 A5cp(`d-shim-gen.patch`)와 같은 파일(`bake-props.mjs`)을 고치지만 덩어리가 겹치지 않는다. 깨끗한 89053dfb에서 A5cn 단독 / A5cp → A5cn / A5cn → A5cp 세 순서 모두 `git apply --check` 통과.
- 같은 판정,상수,변수를 공유하는 다른 기능: A5cn 절과 같음(슬롯 번호 소비처 전부 그대로). 새 GLB는 `scripts/lib/prop-models.mjs` 끝에 추가한 뒤 아무 bake 스크립트를 한 번 돌린다.

## A5cq 리뷰, 55ea4388,89053dfb의 A56(타일 요청),A57(uv 정밀도 셰이더),A58(촬영 대기 루프), 버그 관점 (코드 수정 없음)

결론: **important 0, nit 5(그중 1개는 PLAUSIBLE, 측정 안 함).**
- 리드 질문 ①(A58이 실제 게임 루프에 영향?) → **없다.**
- 리드 질문 ②(A57 512 배수 분리가 모바일 mediump에서 안전?) → **안전하다. 이전보다 낫다.**

### ① A58, 비촬영 게임 루프 영향 없음 (근거)
- 30회 `p.update(.05, st.pos)`는 `async function shot()`의 대기 루프 안에만 있다(main.js 1050행). 실제 루프 `loop()`(1314행),`tick()`(1344행)은 그대로 `p.update(dt, …)` 한 번이다.
- `street-props` `update`에서 dt가 쓰이는 곳은 `sinceRebuild += dt`(커밋 뒤 0.5초 재배치 지연) 하나뿐이다. 애니메이션,타이머 없음.
  - 그래서 촬영 중 30 × 0.05 = 1.5초 '가짜 시간'은 그 지연을 건너뛸 뿐이다. 촬영이 끝난 뒤 남는 상태는 '배치가 촬영 위치 기준으로 끝나 있음'뿐이고, 다음 실제 update가 플레이어 위치로 다시 맞춘다.
- `busy` getter는 shot만 읽는다(`git grep`, 다른 소비처 없음). 대기는 실제 시간 8초 상한이 그대로다.
- `shot()`을 부르는 곳: audit-streetview,asset-audit,**perf-budget(약 10회)**. perf-budget은 `shot().settled`를 단언하지 않는다(393,716행 settled는 자기 waitFor) → 촬영 대기가 길어질 수는 있어도 실패 조건은 안 바뀐다.

### ② A57, mediump 안전성 (근거)
- 렌더러는 `precision` 지정 없음 = three.js 기본 'highp'. WebGL2(GLSL ES 3.00)는 **조각 셰이더 highp float가 필수**라, 정상 기기에서는 mediump로 떨어지지 않는다.
- 만약 mediump(fp16)이라도:
  - `vT45 = floor(uv.y/512),512`는 정점 단계(highp)에서 계산된다. 값 512,k(k ≤ 64)는 fp16에서 정확히 표현된다.
  - 텍스처,fract,fwidth에 쓰는 `vMapUv.y`는 이제 작은 값이라 오히려 **이전보다 정밀**하다(A57 전에는 varying 자체가 약 32,784라 fp16 간격 32 → 텍스처가 통째로 깨졌을 것).
  - 남는 약점은 `t45Cell(vMapUv + vec2(0., vT45))`의 덧셈이다. fp16에서 합이 약 32,768이면 간격이 32라 `floor`로 얻는 층(row) 번호가 ±16까지 틀린다 → 창 점등 패턴이 층 묶음으로 뭉친다. A57 전에도 똑같았던 성질이다(악화 아님).

### nit
1. **(A57) `t45Cell` 재조합을 정수로 하면 highp,mediump 모두 정확하다.**
   - `t45Cell(vMapUv+vec2(0.,vT45))` 대신 `floor(vMapUv)` 정수에 `int(vT45)`를 더하는 꼴.
   - highp에서도 합 ~32,784의 float32 간격 0.0039 때문에 층 경계 0.4% 안 화소는 `floor`가 다음 층으로 반올림될 수 있다(A57 전과 같음, 눈에 거의 안 띔).
   - 셰이더는 streamer 소관이라 리드 판단.
2. **(A57) 정점 패치가 `vRoughnessMapUv`만 `#ifdef USE_ROUGHNESSMAP`로 감싸고 `vEmissiveMapUv`는 `USE_MAP` 안에서 무조건 쓴다.**
   - 지금은 세 재질(wall,glass,shop) 모두 생성 때 `emissiveMap`이 있고, 그것을 null로 바꾸거나 재질을 clone하는 코드가 없어(`git grep` 0) 안전하다.
   - 나중에 저사양 등에서 emissiveMap을 빼면 셰이더 컴파일 실패(건물이 통째로 안 보임)로 이어진다. `#ifdef USE_EMISSIVEMAP` 한 쌍이면 막힌다.
3. **(A56, PLAUSIBLE) 타일 도착마다 즉시 rebuild라, 타일 경계를 넘을 때 2~3개가 거의 동시에 오면 rooftop 전체 rebuild가 연달아 2~3번 돈다.**
   - 도착마다 `dtSum = 9, lastC = -1`, rebuild가 `dtSum = 0`으로 되돌리면 다음 도착이 다시 9로 만든다.
   - rooftop `update`에는 street-props 같은 `isFastFlight` 가드가 없어 500km/h 비행 중에도 그렇다.
   - 전에는 0.75초 간격 제한이 묶어 줬다. rebuild 1회 비용은 재지 않았다(브라우저 측정 안 함).
   - 제안: `--nf || (dtSum = 9, lastC = -1)`, 받는 중인 타일이 0이 될 때 한 번만. 바이트도 줄어든다. 늦게 오는 타일 하나가 다른 타일 행 표시를 그만큼 늦추는 것이 대가다.
4. **(A58) rooftop `busy`는 rAF 루프의 `rooftopsReal.update`에 기대고, 거리 소품은 대기 루프가 직접 돌린다, 불균형.**
   - 탭이 숨겨져 rAF가 멈추는 환경(백그라운드 탭)에서는 타일 도착 뒤 rebuild가 안 돌아 `busy`가 안 풀리고 매 촬영이 8초 상한(`settled: false`)까지 간다.
   - 헤드리스,보이는 탭에서는 50ms `setTimeout` 사이에 rAF가 돌아 문제없다. 대기 루프에 `rooftopsReal?.update(.05, st.pos, env.tod)` 한 줄이면 대칭이 된다.
5. **(A58) 대기 반복마다 30조각 × 공용 3ms ≈ 90ms+를 렌더 없이 연속으로 쓴다.** 촬영 중에만이라 게임 영향은 없다. perf-budget의 shot 약 10회는 그만큼 실행 시간이 길어질 수 있다(측정 창이 shot 안에 있지 않아 지표 영향은 없음).

### 확인했고 문제없는 것
- A56 요청 비용: 매 프레임 키 9개(floor,문자열,`Set.delete`)뿐이다. 색인(`ix`) 도착 전에는 `ix`가 비어 요청 0이다, 주석의 '색인 도착 전에도 요청'은 실제로는 '색인 도착 직후부터'.
- 저사양: rooftop은 그리지 않는데 타일은 받는다(1km²당 0.2~1.7KB gzip), 무시할 만함. busy는 저사양이면 rebuild 대기를 빼서 막히지 않는다.
- `settled = … + (rooftopsReal?.busy || 0) + streetProps.some(p => p.busy) ? 0 : settled + 1`: `+`가 삼항보다 먼저라 합 → 판정이 맞다(불리언은 0/1로 더해짐).
- A57 `vT45>=512.`(태그 있음 판정)는 옛 `vMapUv.y>=512.`와 같다(태그 블록 하한 = 512,1 + 16 → floor,512 ≥ 512).

같은 판정,상수,변수를 공유하는 다른 기능: 코드 변경 없음. nit 1,2는 streamer 셰이더(세 재질 공용 `t45Uv`,night-windows `t45Cell`), nit 3,4는 rooftop-props `update`,main `shot` 대기 루프.

### CI (Quality Gate), 55ea4388,89053dfb
- 둘 다 failure. 원인은 둘 다 **SENTINEL-08b**(500km/h 3-pass 비행 commit 비용 > 1.8ms) 하나뿐이고 BLDG 원인(ReferenceError,TypeError,workerKB,다른 단언)은 없다.
  - 55ea4388: maxCommitMs 1.4, overBudgetFrames 0인데도 실패(다른 pass 값 때문으로 보임, 로그 앞부분만 확인).
  - 89053dfb: maxCommitMs 5.8, overBudgetFrames 1.
- 리드 참고: 89053dfb에는 다른 루프의 SENTINEL-08b 고침(3751fa58)이 병합돼 있는데도 실패가 남았다. 측정 대상이 streamer commit이라 BLDG rooftop rebuild(A5cq nit 3)와는 직접 관련이 없어 보이지만, 비행 중 메인 스레드 작업이라는 점은 같아 그 루프에 알릴 가치가 있다.

## A5cr `scripts/regen-bldg-derived.mjs`, BLDG 파생물 전부 의존 순서대로 재생성 + `--check` (`.agent-shots/d-regen-derived.patch`, 새 파일 1개, 7379d7a5에 `git apply --check` 통과)

- (A5cn 축소는 리드 취소, JS-DIET-7이 같은 효과.)
- 왜: 다른 루프가 청크,지형을 다시 만들 때마다 운동장 표 meta,bake 행이 어긋나 오늘만 세 번 손으로 다시 만들었다(A5co,3674390b 등).

### 순서(앞 단계가 쓴 것을 뒤 단계가 읽음, 각 스크립트 입력을 grep으로 확인)
| # | 단계 | 읽는 것 → 쓰는 것 |
|---|---|---|
| 1 | build-playgrounds | 청크 + 지형(피복 4) + OSM 학교 운동장 → `manifest.playgrounds`(+Meta) |
| 2 | bake-school-yard | 운동장 표 + 지형 → slot 31(운동장 판) |
| 3 | trim-school-cover | slot 31 → 지형 타일 피복 |
| 4 | bake-school-clock | 운동장 표 + 지형 → slot 32 |
| 5 | bake-alley-hydrants | 청크 + 지형 → slot 11 |
| 6 | bake-alley-bags | slot 11(3m 간격) + 런타임 골목 화분(워커) → slot 33~36 |
| 7 | bake-bike-parks | 청크 + 지하철 출구,정류장,가로등(런타임 모듈) → slot 13~15,28~30 |
| 8 | bake-apt-yards | OSM + 운동장 표 + 청크 → apt-playground,bike-rack |
| 9 | gen-worker-tables | `src/worker-tables.js` → `public/data/worker-tables.json` |

- 쓰기 모드: 위 순서로 차례로 실행한 뒤 전체를 `--check`로 다시 확인한다. trim이 지형 피복을 쓰고 build-playgrounds가 피복을 읽는 순환 가능성이 있어 다르면 체인을 다시 돈다(최대 3회, 그래도 다르면 '고정점 없음'으로 실패).
- `--check`: 쓰지 않고 병렬(JOBS 기본 min(6, 코어)). 다르면 exit 1 + 'Regenerate: node scripts/regen-bldg-derived.mjs'.
- 가드: `scripts/bake-*.mjs` 중 `--check`를 지원하는데 ORDER에 없는 것이 있으면 exit 2('ORDER에 추가하라'). 새 bake 스크립트가 조용히 빠지지 않는다.
- **제외: flatten-school-yards**, 지형 높이를 최대 4m 옮긴다(A5cj I2 미해결, 지금도 `--check` rc 1). 실행하면 눈에 보이는 변화라 별도 결정이 필요하다. 그 단계를 하려면 먼저 손으로 돌리고 이 스크립트를 실행한다(파일 머리에 적음).

### 시험 (임시 worktree 3674390b, worktree 지움)
1. 깨끗한 main `--check`: 9/9 ok, rc 0, 약 2.6분(느린 셋 alley-bags,bike-parks,apt-yards가 병렬).
2. 일부러 어긋나게: manifest `playgroundsMeta.inputSha256`을 0으로, bake.json 소화전 행 하나의 y를 +0.5m. `--check`는 rc 1, 7/9 DIFF와 재생성 명령 안내.
   - bake 6종이 모두 DIFF인 것은 `bakeSlot`이 bake.json 전체,타일을 비교하기 때문이다(행 하나만 달라도 모든 bake가 '다름').
3. 재생성: rc 0, 495초(순차 쓰기 약 4.6분 + 확인), 1회 만에 '--check clean on all 9'. 끝난 뒤 `git status` = 새 스크립트만 → **main과 바이트 동일로 복원됨**.
- 7379d7a5(지금 main)는 3674390b 이후 청크,지형,manifest 변화가 없다(`git diff --name-only`) → 파생물은 지금도 맞다.

### batch.sh 제안 (설치 안 함, 리드 결정)
- 파일: `.agent-shots/batch-tool/batch.a5cr-proposed.sh`, 차이 `.agent-shots/batch-tool/batch.a5cr-proposed.diff`. `bash -n` 통과.
- ⑧b: `scripts/regen-bldg-derived.mjs`가 있으면 그 `--check` 하나로 한다. 요약은 '8b derived --check: OK 9/9', 실패면 'differs: … (다시 만들 것: node scripts/regen-bldg-derived.mjs, 로그 …)'이고 FAIL@bake. 없으면 지금의 bake 루프 그대로라 이 패치 전에도 무해하다.
- 실행 시간은 지금 ⑧b(순차 bake 루프)보다 짧아질 것으로 보인다, 병렬 약 2.6분 vs 순차 합.

같은 판정,상수,변수를 공유하는 다른 기능: 런타임 번들 변화 0(새 스크립트 하나). 각 단계 스크립트는 바꾸지 않았고 순서대로 부를 뿐이다. 새 bake 스크립트를 추가하는 루프는 ORDER에 의존 순서대로 넣어야 한다(빠지면 exit 2로 알려 줌).

### A5cq 검토 결과 요약 (위 A5cq 절)
- important 0, nit 5.
- A58 30회 update는 `shot()` 안에서만 돈다 → 실제 게임 루프 영향 없음.
- A57은 WebGL2 조각 셰이더 highp가 필수라 안전하다. mediump라도 이전보다 낫다.
- nit:
  1. `t45Cell` 재조합을 정수로.
  2. 정점 패치의 `vEmissiveMapUv` `#ifdef` 누락(지금은 안전).
  3. 타일 도착마다 rebuild 연달아(비행 중 포함, PLAUSIBLE).
  4. shot 대기가 rooftop을 직접 안 돌림(숨긴 탭에서 8초 상한).
  5. 대기 반복당 약 90ms 연속 계산.
- CI 55ea4388,89053dfb: SENTINEL-08b만.

## A5cs A5cq nit 3,4 고침, rooftop 타일 도착 rebuild 묶기, shot 대기 루프가 rooftop 직접 돌림 (`.agent-shots/d-a5cs-rooftop-wait.patch`, 2cd96c50 기준, src 2파일 +4/−1, chunk-worker 무변)

- 리드 공지 반영: main=2cd96c50, 워커 여유 48B, 이 패치는 워커 0B.
- `src/props/rooftop-props.js`: 타일 도착 콜백 `(nf--, dtSum = 9, lastC = -1)` → `--nf || (dtSum = 9, lastC = -1)`.
  - 받는 중 타일이 0이 될 때 한 번만 즉시 rebuild를 건다. 타일 경계에서 2~3개가 거의 함께 와도 전체 rebuild는 1번(전에는 2~3번 연달아, 비행 중 포함).
  - 대가: 늦게 오는 타일 하나가 먼저 온 타일 행 표시도 그만큼 늦춘다(같은 2×2 묶음 요청이라 보통 수십 ms 차이).
  - `getJ`는 실패를 try/catch로 삼켜 항상 resolve → `nf`가 안 줄어드는 경로 없음(확인).
- `src/main.js` `shot()` 대기 루프: 소품 30조각 뒤 `rooftopsReal?.update(.05, st.pos, env.tod);` 한 줄.
  - rAF가 멈춘 숨긴 탭에서도 타일 도착 뒤 rebuild가 돌아 `busy`가 풀린다(전에는 8초 상한까지).
  - 영향은 shot 안에서만. dt .05는 rooftop 간격 제한(`dtSum`) 누적에만 쓰인다(street-props A58과 같은 성격).
- 검사(표적): `node --check` 2파일, regress-rooftops,regress-push-props 통과, `perf:quick` PASS(totalJS 392.9KB < 400, worker 15.0KB < 15.5, boot 210.0KB).
- 같은 판정,상수,변수를 공유하는 다른 기능:
  - `nf`,`lastC`,`dtSum`: rooftop `busy` getter(shot 대기만 읽음), rooftop `update`의 0.75초 간격 rebuild(커밋 수,정류장,이동 140m 판정, 무변).
  - shot 대기 루프의 `settled` 합(streamer,zones,street-props,rooftop busy, 판정식 무변). shot 호출처: audit-streetview,asset-audit,perf-budget(settled 단언 없음).
  - 부팅 때 `rooftopsReal.update(1, …)`(main 506행) 무변.

## A5ct 기본 건물 결함 기계 전수 탐지, 전 청크 워커 지오메트리(Node) (`.agent-shots/d-a5ct-defect-audit.patch` = 새 파일 `scripts/audit-building-defects.mjs`, 결과 `.agent-shots/a5ct/`), 고침 없음, 배정 대기

- 범위: 892db141, 2,624청크 전부(오류 0), 건물 658,135동, 삼각형 57,696,281개(wall,det,glass,shop). 6스레드 297초.
- 부팅 경로는 `tests/worker-geometry-check.mjs`와 같다(가짜 self로 `src/chunk-worker.js` Near 빌드). 소스,데이터는 읽기만 한다.
- 모든 수치는 기계 후보(estimated)다. 눈 확인은 gpu-a 촬영 목록으로 한다.

### 결과 요약 (`defects.json` totals)
| 유형 | 건수 | 판단 |
|---|---:|---|
| **DEM 세로 골(x = 1940, 경도 127.0000°)** | 단일 셀 667개, 최대 609.6m 꺼짐 | **important, 지형 데이터 결함, 건물 아님**(아래) |
| ① 같은 평면 겹침, 보일 후보(재질이 다르거나 정점색 차 > 0.03) | 18,721곳, 9,976m² | 아래 분류 |
| ① 같은 평면 겹침, 같은 재질,같은 색(깜박여도 안 보임) | 2,764,894곳 | 정보만(C10 파라펫 1cm 등 의도) |
| ② 퇴화 삼각형(면적 < 1e-5m²) | 96,505 | 거의 전부 지붕 cap earcut(wall d=±10000), 안 보임, nit |
| ② 실 삼각형(최소 높이 < 1mm, 긴 변 > 0.1m) | 2,072 | nit |
| ② 뒤집힌 삼각형(인덱스 법선,정점 법선 반대) | **0** |, |
| ② 안쪽을 향한 벽(폭 ≥ 1m) | 142 | 후보, 촬영 확인 |
| ② 〃 폭 < 1m(풋프린트 미세 변,노치) | 4,508 | 대부분 판정 한계로 보임 |
| ③ 떠 있음(벽 밑단 gmin − 1.2보다 지형이 변 중간에서 더 낮음) | 385동(최대 5.7m) | 후보. 1km 타일 걸침 46, DEM 골 탓 29는 따로 셈 |
| ③ 한 층 이상 묻힘(변 지형 > 1층 바닥 + 3m) | 9,602동(최대 72.7m) | 경사지. 타일 걸침 698, DEM 골 탓 422는 따로 셈 |
| ④ 이웃 건물 관통(꼭짓점이 상대 풋프린트 안 ≥ 0.3m) | 4,318쌍(상위 60쌍 모두 ≥ 3m, 최대 10.4m) | 후보 |
| ④ 거의 같은 풋프린트 중복 | 0 |, |

### important: DEM 세로 골 (지형 루프 소관, 6b808fd9 서울 전역 개통 때부터)
- 1km 지형 타일(`public/chunks/height_1_*.bin`, 즉 x 1000~2000 열)에서 x = 1940 한 열(10m 셀)이 이웃보다 수십~600m 낮다.
- 예:
  - z = −5,632: 108 / **15** / 106m
  - z = −14,400(북한산): 618 / **8** / 623m
- 남북으로 667셀이 이어진 폭 10m 협곡이다. 원천 래스터 도엽 경계(동경 127°)의 nodata가 약 8m로 채워진 것으로 보인다(추정).
- 다른 축 선(zLine),구덩이는 133셀(최대 행 z = 14,760에 10셀)이다. 목록은 `.agent-shots/a5ct/dem-spikes.json`, 재현 스크립트는 `.agent-shots/a5ct/dem-spikes.mjs`.
- 건물 영향: 이 열에 걸린 건물은 워커가 gmin,1층 바닥을 골 높이로 잡아 떠 보이거나(최대 16m) 크게 묻힌 것으로 잡힌다(초벌 상위가 모두 이것). 이 감사에서는 ③을 'DEM 탓'으로 따로 센다.
- 고칠 곳: 지형 굽기(이웃 셀 보간으로 채움). 그 뒤 우리 파생물은 `node scripts/regen-bldg-derived.mjs`로 다시 만든다.

### ① 보일 후보 분류(상위 서명)
- **맞벽 공유 변 외벽 0cm (wall×wall, 서로 다른 색), 수백 곳, 면적 최대(한 곳 178m²).** 두 풋프린트가 같은 변을 공유하고 높이가 달라 겹친 층 구간 외벽이 같은 평면에서 색만 다르다. 실제 z-fighting이다.
  - 예: c_-3_2 37.553857, 126.962117(높이 57~65m).
  - 같은 계열 서명: `wall d=var × wall d=var gray`, `wall d=10000 × wall d=var` 등, 합계 약 1,000곳.
  - 고침 후보: 워커 C5 파라펫 생략처럼 '이 변이 더 높은 다른 건물 변과 겹치면 낮은 쪽 외벽 생략'.
- 발코니 밑면 모서리 겹침(det d=2 × det d=2, 0cm 수평) 약 11,200곳, 볼록 모서리에서 이웃 변 띠 밑면이 겹치고 변별 음영이 달라 아래에서 보면 보일 수 있다. 다만 한 곳 약 0.01m²라 nit.
- 옥탑 코어 문(어두운 0.9×2m 판, gray0.1)이 코어 상자에서 2cm 앞, 6,635곳. 의도한 2cm 띄움이다. 먼 거리(깊이 정밀도)에서만 의심되는 nit.
- 같은 재질,같은 색 2.76M곳(예: C10 파라펫 바깥면 1cm 밖 × 외벽 위 띠, 상자끼리 겹친 윗면), 색,재질이 같아 깜박여도 안 보인다. 수치만 기록.

### ④ 관통 상위 (좌표 lat, lon)
- c_-15_16 37.492516, 126.894551 깊이 10.4m(k 3.1)
- c_-16_21 37.468127, 126.888018 9.2m
- c_16_-6 37.59268, 127.072376 8.7m
- c_11_3 37.548461, 127.041694 8.4m
- c_-8_-14 37.628526, 126.933673 7.8m
- 원인 후보: V-World 원천 중복,부속동 겹침(데이터). 고친다면 bake,청크 단계에서 작은 쪽 잘라내기나 높이 우선.

### ③ 상위 (DEM 골,타일 걸침 뺀 것)
- 떠 있음:
  - c_5_3 37.550408, 127.012341 5.7m
  - c_19_8 37.529312, 127.090987 4.0m
  - c_20_-2 37.572978, 127.09133 2.9m
  - 원인: 벽 밑단이 꼭짓점 지면 최소(gmin − 1.2)라, 긴 변 가운데의 골은 못 본다. 고침 후보: 워커 gmin을 변 1~2m 간격 표본으로.
- 묻힘:
  - c_10_14 37.501817, 127.037555 72.7m
  - c_20_-2 37.572527, 127.092896 66.9m
  - 매우 큰 값은 절벽,채석장 같은 지형이거나 DEM 국소 결함일 수 있어 촬영 확인이 먼저다.

### 산출물
- `.agent-shots/a5ct/defects.json`: 유형별 총계, 서명별 건수, 유형별 상위 25청크(`perChunk`), 유형별 상위 60건(좌표 x*y,z*lat,lon, 깊이,간격,면적, ① 두 삼각형 정점).
- `.agent-shots/a5ct/gpu-a-shots.json`: 66컷. 유형별 12컷(①,④,③ 떠 있음,③ 묻힘,② 안쪽 벽)과 DEM 골 6컷이다.
  - 각 항목에 `call: "__game.shot(lat, lon, heading, eye, pitch, fov)"`.
  - 카메라는 대상에서 18m 떨어져 대상을 본다. 벽은 법선 쪽에서, 수평면은 위에서(eye ≥ 25, pitch −40) 본다. DEM 골은 30m 동쪽에서 서쪽을 본다.
- 다시 돌리기: `node scripts/audit-building-defects.mjs [--threads 6] [--chunks …] [--top 60] [--shots 12]`(env `A5CT_OUT`,`A5CT_KEEP`).

### 판정 기준,한계 (감사 도중 고친 것 포함)
- ① 평면 거리는 '서로의 평면까지 정점 거리 최대값 < 2cm'다. 법선 dot > 0.9998, 2D 겹침 > 0.01m².
  - 초벌은 세계 좌표 n*p 차로 거리를 쟀다. 8km 좌표에서 법선 0.01° 차가 수십 cm로 커져 발코니 띠(벽에서 0.2m)를 0.4cm로 잡았다(가짜 85k). 그래서 정점 거리로 바꿨다.
  - '보일 후보'는 재질이 다르거나(det는 `mats.wall`로 그리므로 wall과 같은 재질) 정점색 차 > 0.03인 것이다. UV,창 무늬 차이는 반영하지 않았다.
- ③ 참값 지형은 그 점을 담은 1km 타일(halo 20m)이다. 워커와 같은 보간식이고, 벽 밑단,1층 바닥은 워커 식 그대로(gmin − 1.2, min(꼭짓점 평균, 중심))다.
- ④ 꼭짓점이 안에 들어가지 않고 십자로 교차하는 관통은 놓친다.
- ARCH 아키타입 인스턴스로 그리는 고층은 워커 메시가 생략돼 ①②에서 빠진다(충돌체로 ③④는 포함).

같은 판정,상수,변수를 공유하는 다른 기능: 코드 변경 없음(새 감사 스크립트 하나, 번들 0B). 고칠 때 공유가 걸리는 곳은 다음과 같다.
- DEM 골: 지형 메시,`heightAt` 전부, 모든 bake(지형 높이),`regen-bldg-derived`.
- 맞벽 외벽 생략: 워커 C5 파라펫 소유 검사,`inB`,충돌체.
- gmin 표본 변경: 벽 밑단,top 식(`base`,`top`)과 그것을 읽는 옥상 소품,충돌.

## A5cu regen 병렬화 (다시 적음, 가운뎃점 정리 때 이 절이 빠짐), `.agent-shots/d-a5cu-regen-parallel.patch` (a12a8fa0에 다시 맞춤, `scripts/regen-bldg-derived.mjs`,`scripts/bake-props.mjs`)

- 기본 동작: 모든 단계를 쓰기 모드로 의존 그래프(DEPS) 순서대로, 동시에 최대 JOBS(기본 min(6, 코어)). 각 스크립트의 `--check`가 쓰기와 같은 계산이고 쓰기는 같으면 아무것도 안 쓰므로, '먼저 check 후 어긋난 것만'은 계산이 두 배(실측 642s 중 check 477s). 그 형태는 `--stale-first`로 남김. `--verify`는 끝에 전체 `--check`.
- trim-school-cover가 바꾸는 피복을 먼저 읽는 두 단계(build-playgrounds, bake-school-yard)는 trim 뒤 다시 확인, 최대 3회.
- `bakeSlot`에 디렉터리 잠금(`public/chunks/.bake.lock`, 10분 넘은 잠금은 지움), 병렬 bake가 bake.json 행을 서로 덮던 것 방지.
- a12a8fa0 다시 맞춤: 가운뎃점 정리로 bake 로그의 '행' 뒤 구분자가 가운뎃점에서 쉼표(`행, 전체`)로 바뀌어 바뀜 감지 정규식도 고침. 새 전역 가운뎃점 가드(`tests/community-oss.mjs` 5번)에 맞게 두 파일과 A5ct 패치(`d-a5ct-defect-audit.patch`)에서 가운뎃점 제거.
- 시간: 기본 389s(깨끗한 main), 소화전 1행 어긋남 288s, `--check` 237s. 이번 a12a8fa0 전체 재생성(JOBS 3) 633s.
- batch.sh 제안(설치 안 함): `.agent-shots/batch-tool/batch.a5cu-proposed.sh`, ⑧b에서 `regen --check`, 선택 `REGEN=1`이면 어긋날 때 재생성 후 다시 확인.

같은 판정,상수,변수를 공유하는 다른 기능: bake 7종이 모두 `bakeSlot`(잠금은 그 바깥만 감쌈, 행 계산 불변), `batch.sh` ⑧b.

## A5cv 1:1 OSM 도로망(221fe97e) 영향 측정 + bake-bike-parks 고장 고침 (`.agent-shots/d-a5cv-bike-parks-dom.patch`, a12a8fa0에 `git apply --check` 통과)

### 먼저: main에서 bake-bike-parks가 import 때 죽음 (리드 재생성에도 걸림)
- 원인: Wave 17 번들 다이어트(a6cae375)부터 `src/subway.js` 모듈 첫 줄이 `D = document`를 읽음. 우리 빈 DOM 대역은 import 뒤 `if (AVOID)` 안에서 만들어서 `ReferenceError: document is not defined`. node-shim의 전역 postMessage(6c7b890f) 건과는 별개.
- 고침: 대역 두 줄을 subway.js import 앞으로 옮김(+4/−3, 우리 스크립트만, subway.js는 안 건드림).
- bc14d94a 확인: A5cu,A5ct,이 패치 모두 `git apply --check` 통과. A5cu 적용 트리에서 `regen --check`(JOBS 3) 9/9 최신, 297s, 리드 재생성 결과(놀이터 1,244, 거치대 6,122, 운동장 827)가 내 측정과 같음.
- **bc14d94a 뒤: 이 패치는 버려도 됨**, 리드가 node-shim에 무동작 document를 넣어(B99) 같은 문제가 해결됨. 패치는 bc14d94a에도 적용되지만 `document ??=`라 효과 없음(중복).
- 확인: a12a8fa0와 a0436056 두 트리에서 고친 스크립트로 regen 전체 통과. a0436056에서 bike-parks 결과는 커밋된 bake와 같음(바뀐 것은 이미 알던 apt-yards 슬롯 22 한 행뿐) → 대역 위치를 옮겨도 배치 결과 불변.
- main에 남은 또 하나의 어긋남: 도로 병합이 `src/worker-tables.js`를 바꿨는데 `public/data/worker-tables.json`은 그대로, `[11][1]` 부동소수 끝자리 하나(0.3746242985388657 → …575). 무해, regen이 다시 씀.

### 방법
- 전(a0436056 = 도로 병합 직전 첫 부모)과 후(a12a8fa0) 두 임시 워크트리에서 우리 bake를 모두 다시 굽고(위 고침 + A5cu 적용) 같은 스크립트로 측정. '전'에는 그 뒤 들어온 chunk-worker 커밋(2d2d7a91 고가 정리 등)이 없으므로 차이 일부는 그 몫일 수 있음.
- 도구: `.agent-shots/a5cv-roads.mjs`(bake 슬롯별 행 수, 차도 위 bake 행, 도로 중심선이 지나는 건물, civic placeCivic 전 청크, 런타임 3×3 ctx), `a5cv-compare.mjs`, `a5cv-civic-road.mjs`(차도 위 civic, 등급별 길이), `a5cv-civic-why.mjs`(바뀐 원인 분류), `a5cv-facade.mjs`(rooftop-props 입면 소품 표본 40곳, 모의 streamer). 결과 `.agent-shots/a5cv/`.
- '차도 위' = 지상(다리,층 아님) 도로 중심선까지 거리 < 폭/2 − 0.3m. '건물 관통' = 중심선 표본이 외곽선 안 1m 넘게.

### 도로 데이터 자체
- 등급 0~4만 바뀜(5~7 그대로): 길이 c0 561→657km, c1 938→1008, c2 730→774, c3 570→615, c4 5177→5310.
- **큰길 폭이 크게 줄어듦**(길이 가중 평균): c0 21.3→10.4m, c1 18.0→11.3m, c2 14.0→11.7m, c3 10.0→9.6m, c4 7.2→7.2m. 1:1 OSM이라 상하행이 따로 그려진 것으로 보임(추정). 아래 civic 변화 대부분이 이것 때문.

### ① 우리 bake 행 수 (슬롯별, 전 → 후, 둘 다 새로 구움)
| 슬롯 | 이름 | 전 | 후 | 차 |
|---|---|---:|---:|---:|
| 11 | seoul-hydrant | 4,332 | 4,342 | +10 |
| 13 | ddareungi-station | 54 | 55 | +1 |
| 22 | bike-rack | 6,108 | 6,122 | +14 |
| 31 | school-yard | 599 | 598 | −1 |
| 33 | alley-bags-3 | 2,341 | 2,355 | +14 |
| 34 | alley-bags-2 | 4,741 | 4,760 | +19 |
| 35 | alley-bags-3m | 2,317 | 2,327 | +10 |
| 36 | alley-bags-2m | 4,735 | 4,745 | +10 |
| 37 | apt-playground | 1,235 | 1,244 | +9 |
| 계 | | 27,349 | 27,435 | +86 (+0.3%) |
나머지 슬롯(시계탑 701, 한강 쉼터 등)은 그대로.

### ② 도로 위 건물,소품 (전 / 후)
- 도로 중심선이 지나는 건물(채움 제외 65.8만 동): **9,695 → 9,694**. 전부 등급 5~7 길(이번에 안 바뀐 길) 몫, 새 큰길(0~4) 관통 0. 회귀 아님, 기존 값(c7 5,141, c5 4,488, c6 65). 단지 안 길,건물 통로 OSM으로 보이나 확인 안 함.
- 차도 위 bake 행: 다시 구운 뒤 전 63 → 후 65, 모두 c6,c7(안 바뀐 길)의 봉투 4종과 따릉이 7, 기존 값.
- **지금 main(옛 bake × 새 길)**: 소화전 7(c3,c4), 단지 놀이터 1(c2 `[7623.8, −9996.4]`), 봉투 +1~2 → 재생성하면 0. 리드 재생성으로 해소됨.
- civic(현관 캐노피,담,교문,게양대) 차도 위: 전,후 모두 **0**.
- 입면 소품(표본 40곳) 차도 위: 빌라 현관 85/7,867 → 87/7,900, 거의 전부 c7 길(80 → 82). 기존 값(현관 면 고르기가 c ≤ 5 길만 봄, 기록만, 이번 도로 변화와 무관).

### ③ 현관,담장 판정 변화
| 항목 | 전 | 후 | 같은 자리 | 빠짐 | 생김 |
|---|---:|---:|---:|---:|---:|
| 학교,공공 현관 캐노피 | 2,088 | 2,064 | 2,011 | 77 | 53 |
| 아파트 현관 캐노피 | 10,515 | 10,531 | 10,515 | 0 | 16 |
| 단지,학교 담 조각 | 94,250 | 93,810 | 93,056 | 1,194 | 754 |
| 교문 기둥 | 2,154 | 2,106 | 2,078 | 76 | 28 |
| 게양대 기둥 | 4,586 | 4,588 | 4,495 | 91 | 93 |
- 원인 분류(가장 가까운 c ≤ 7 길 가장자리 거리, 전/후): 빠진 담 1,194 중 1,122가 '가까운 길이 바뀜', 대부분 c0~c2 큰길이 2~7m에서 7m 넘게로 멀어짐(폭이 줄어서) → 변이 더는 '길에 면함'(변 중점 바깥 4.5m에서 2m 안)이 아니게 됨. 생긴 담 754 중 508은 옛 길이 담 자리를 덮던 곳에서 길이 비켜남. 캐노피,교문도 같은 꼴.
- 입면 소품(표본 40곳, 빌라 현관 밀집 20 + civic 변화 많은 청크 20): 빌라 현관 7,867 → 7,900(빠짐 83, 생김 116), 상가 차양 610 → 623, 편의점 정면 720 → 737, 유리 캐노피 199 → 202, 한옥 대문 1 → 1(자리 이동).

### 판단: 큰 회귀 없음, 담당 제안
- 어긋남은 모두 1~2.5% 안이고, 새 길 위에 올라간 건물,소품은 0(옛 bake 8행은 재생성으로 해소).
- 눈에 띄는 것은 **큰길 폭이 절반쯤으로 줄어든 것** 자체: 큰길 쪽 담,캐노피가 일부 빠지고, 길과 건물 사이 빈 띠가 넓어짐. 폭이 실제와 맞는지는 도로 루프(221fe97e 담당) 확인 대상. 맞다면 우리 쪽은 '길에 면함' 거리(2m)를 보도 띠까지 넓힐지 검토 정도, 지금은 고칠 필요 없음.
- 기존 값(이번과 무관, 기록만): 등급 5~7 길이 건물 9.7천 동을 관통(도로/OSM 쪽), 빌라 현관 약 1%가 c7 길 위(rooftop-props 입면, bldg-c 계열, 면 고르기가 c ≤ 5만 봄).

같은 판정,상수,변수를 공유하는 다른 기능: 고침은 bake-bike-parks의 DOM 대역 위치뿐, `globalThis.window = globalThis`가 이제 streetlight-placement,streetlights,traffic import보다 먼저 정해짐. 그 모듈들을 쓰는 버스 정류장,가로등 회피 결과는 a0436056에서 커밋본과 같음(위 확인).

## A5cw DEM 한 칸 스파이크 고침, x = 1940 세로 골 + 구덩이,짧은 선,바늘 (`.agent-shots/d-a5cw-dem-seams.patch`, 53cbdf67에 `git apply --check` 통과, 105파일 4.5MB 이진 포함)

- 작업 위치: 처음에 본 트리에서 돌려 리드 통합 패치에 섞임(리드가 `d-a5cw-wip-saved-by-lead*.patch`로 저장 후 되돌림). 이후 임시 worktree `tmp-a5cw`에서만. 리드 저장 패치 두 개(103파일)는 내 패치와 파일 내용이 모두 같음(0 차이). 내 패치는 거기에 regen 결과 `bake.json`,`bake_-7_-2.json` 두 개가 더 있음 → **`d-a5cw-dem-seams.patch` 하나만 쓰면 됨**.
- 새 `scripts/fix-dem-seams.mjs`:
  - 모든 height 타일을 세계 좌표 격자 하나로 읽음(헤일로 사본 852,200개 전부 값,피복 일치 확인, 다르면 멈춤).
  - 판정: 한 축 두 이웃 모두보다 20m 넘게 낮거나 높은 꼭짓점(x축, z축, 둘 다 = 구덩이). 네 이웃이 다 있는 곳만.
  - 채움: 그 축 두 이웃 평균(구덩이는 네 이웃), 0.1m 정수 그대로. 두 번째 패스부터 다시 걸린 꼭짓점은 네 이웃 평균(안장점, x 이웃 높고 z 이웃 낮은 (−3600, −2850), 이 축 채움 사이를 영원히 오가던 것). 패스 반복, 5패스에 수렴.
  - 피복: 축 이웃 둘이 같은 피복이고 꼭짓점만 다르면 이웃 것으로(골 칸이 피복 2, 이웃 1이라 높이만 고치면 10m 색 띠가 남음). 341개.
  - 쓰기: 바뀐 꼭짓점의 int16 높이,피복 바이트만 그 꼭짓점이 든 모든 타일(헤일로 포함)에 덮어씀 → 나머지 바이트는 그대로. 개요: 바뀐 꼭짓점과 겹치는 개요 꼭짓점이 옛 값과 같을 때만 새 값(1개).
  - 멱등: 두 번째 실행 0 꼭짓점. `--check`(어긋나면 exit 1 + 명령 안내), `--list <json>`.
- 결과: **876 꼭짓점**(낮음 703, 높음 173), 타일 98/869 + 개요 1점, 최대 변화 612.5m.
  - x = 1940 골 649(전부 8.0m nodata 값, 북한산 구간 최대 609.6m 깊이), 남은 8.0m 칸 1개는 이웃보다 낮지 않은 실제 저지대.
  - 나머지: x축 낮음 13, z축 낮음 33, 구덩이 낮음 8, 높은 바늘 173(x 74, z 79, 구덩이 20, 해발 50~150m 시가지, 95m,105m대 같은 값 반복, x = −9590 짧은 선, 여의도 135m 건물 밑 115m 혹 등).
  - **범위 판단(리드 확인 요청)**: 지시는 '골 667 + 구덩이 133'(A5ct 타일별 셈)이었는데, 같은 기준(한 칸, 20m)에 걸리는 높은 바늘,다른 x선도 같은 가짜로 보고 함께 고침. 서울 10m DEM에서 한 칸 양옆 20m(63°) 칼날,우물은 실제 지형이 아님. 높은 쪽을 빼려면 판정에 `low` 조건 한 줄, 원하면 다시 뽑음.
- **비트 동일 확인**: HEAD 대비 바뀐 바이트 2,202개(99파일) 전부가 목록 876 꼭짓점의 높이 2바이트 또는 피복 1바이트. 그 밖 0. 헤더 0.
- regen 순서: `fix-dem-seams`를 DEPS 맨 앞에(build-playgrounds,bake-alley-hydrants가 의존 → 나머지는 그 뒤로 이어짐). `wrote()`에 'N vertices' 감지 추가.
  - flatten-school-yards는 regen에 넣지 않음: 한 번만 도는 단계라 지금 main에서도 `--check`가 15,654 꼭짓점(최대 4.0m)을 바꾸겠다고 함(멱등 아님). 머리말에 'fix-dem-seams 먼저' 한 줄, regen 머리말 Excluded 줄도 같은 내용. 고친 꼭짓점 중 운동장 사각형 30m 안은 3개뿐((−6640…−6620, −1970)).
- 파생물 재생성(임시 트리, JOBS 4, 425s): 바뀐 것 = 소화전 1행 이동 `[11, −6640.8 → −6637.5, 40.1, −1980.3 → −1975.9]`, 봉투(slot 36) 1행 추가 `[−6630.2, −1971.6]`, 둘 다 고친 61.7m 혹(상가 건물 밑) 옆, manifest는 `playgroundsMeta.inputSha256`만(운동장 행 같음). 그 뒤 `regen --check` 10/10 최신(350s).
- 테스트(패치 적용 임시 트리): han-bridges,r21-mountains,elevated-roads,r18-streams,korea-stream,road-continuity,worker-geometry-check,data-contracts 통과. community-oss 실패는 **main 원래 문제**, B99가 남긴 가운뎃점(`scripts/lib/node-shim.mjs` 1줄, `src/props/rooftop-props.js` 주석 3줄). 고침 `.agent-shots/d-a5cw-oss-dots.patch`(주석만, 번들 0B) 적용하면 통과.
- 안 한 것: GPU 촬영 전후 비교(A5ct `gpu-a-shots.json`의 DEM 골 6컷이 그 용도), perf:quick(JS 변경 없음).
- **ff2d1ac2에 다시 뽑음**(같은 파일 이름 `d-a5cw-dem-seams.patch`, 105파일): 53cbdf67판은 그 뒤 manifest.json이 바뀌어 안 붙음. 임시 트리 `tmp-a5cy`에서 스크립트,타일,개요만 적용 → `fix-dem-seams --check` clean → regen(614s) → 바뀐 것은 53cbdf67 때와 똑같음(소화전 1행 이동, 봉투 1행, manifest는 `playgroundsMeta.inputSha256`만). 가운뎃점 패치 `d-a5cw-oss-dots.patch`는 **버림**, main이 이미 정리함(두 파일 가운뎃점 0).

같은 판정,상수,변수를 공유하는 다른 기능: height 타일,개요를 읽는 모든 것, 런타임 지형 메시,`heightAt`(도로 높이,차량,NPC,보행,소품 바닥), 도로 루프 fix-dem-roads(타일을 읽어 다시 씀, 원본에서 다시 만들면 골이 돌아올 수 있음, 그때 fix-dem-seams 다시), flatten-school-yards(중앙값 대상), 우리 bake 전부(regen으로 확인), A5ct 감사(floatingDem,buriedDem 분류가 줄어야 함, 미측정).

## A5cx 겹친 풋프린트의 공유 변 외벽 z-fight 고침 (`.agent-shots/d-a5cx-shared-edge.patch`, `src/chunk-worker.js` +7/−3, f98c97c1,ff2d1ac2에 `git apply --check` 통과)

- 원인(A5ct 표본 다시 봄): 맞벽(서로 반대 방향)이 아니라 **같은 방향**, 두 풋프린트가 겹치면서 한 변 선을 같이 쓰고(V-World 부속동,중복), 그 변의 두 외벽이 같은 평면,같은 법선에 색만 다름. 최대 표본 c_-3_2(37.553857, 126.962117): 45m 변, 두 벽 모두 밑 56.83m, 위 64.7 / 65.1m.
- 고침(Near만, 청크 건물 격자 `bgAdd`가 Near에서만 있음):
  - 앞 단계에서 각 풋프린트 배열에 높이 `Q.h = h`.
  - `inB(x, z, S, H)`에 선택 인자 H: 높이가 H 이상인 풋프린트만(`!(Q.h < H)`, H가 없으면 늘 참이라 기존 호출 7곳은 그대로).
  - 변마다: 변 안쪽 0.2m의 가운데,양끝(t = .5, .02, .98) 세 점이 모두 같거나 더 높은 다른 풋프린트 안이면 그 변의 입면 전체를 법선 반대로 5cm 들임(`xi,zi,xj,zj`를 그대로 옮겨 그 변의 외벽,상가 띠,간판,발코니,코핑,파라펫,필로티가 함께 움직임). 높은 벽이 앞에서 깊이 시험을 이김.
  - 건너뛰기(벽 생략) 대신 들임으로 한 이유: 상대 건물이 그 루프에서 일찍 빠지는 경우(ARCH 인스턴싱 `aroof` 건물, 박공 등)를 미리 알 수 없어 생략하면 구멍이 날 수 있음. 들임은 상대 벽이 없어도 5cm 들어간 벽일 뿐.
  - 같은 높이 쌍은 둘 다 들어가 전과 같음(바이트 때문에 순서 비교 뺌). 순서 비교(인덱스)와 5점 판(+108B)을 먼저 만들어 같은 감사를 돌렸는데 결과가 **완전히 같아서** 줄인 판으로 냄.
- 측정(A5ct 감사 `scripts/audit-building-defects.mjs`, 전 청크, 기준 = 53cbdf67 워커):
  | 항목 | 전 | 후 |
  |---|---:|---:|
  | 보이는 같은 평면 wall×wall 0cm(서명 합) | 518 | 198 |
  | 보이는 같은 평면 면적 합 | 9,976m² | 5,278m² |
  | 상위 표본 최대 면적 | 178m² | 6m² |
  | 상위 60 표본 중 wall×wall 면적 | 2,674m² | 112m²(그중 56m²는 x = 1940 DEM 골, A5cw로 사라짐) |
  - wall×wall 서명 `d=var × d=var gray0.4/0.5/0.7`, `d=10000 gray0.8 × d=var` 등 큰 묶음은 0. 남은 198은 부분 겹침(세 점 중 하나가 밖), 청크 경계 쌍(격자가 청크 안만), 같은 높이 쌍, DEM 골 건물.
  - 다른 항목(det×det 발코니 모서리 등, 묻힘,뜸,관통)은 그대로(±12, 감사 표본 경계 차).
- 비용: 워커+공유 gzip 15,809 → 15,857B(+48B), 한도 15,872B까지 **여유 15B**(main f98c97c1 기준 원래 여유 63B, A62~A64가 대부분 씀). 상쇄할 우리 쪽 코드를 못 찾음, 리드 판단 필요(다음 워커 변경 전에 여유 확보). 점-다각형 호출 +11%(밀집 40청크 Near 45회 빌드 1,106만 → 1,228만회). 머신 부하(load 31/32)로 시간 측정은 무의미해 호출 수로 셈.
- 테스트(f98c97c1 + 패치): worker-geometry-check, regress-bldg-paths, regress-rooftops, regress-arch-runtime, regress-push-props, regress-playgrounds, night-windows, r11-night-windows, data-contracts 통과. `npm run perf:quick` 통과(worker 15.5KB < 15.5KB, totalJS 377.8KB).
- 안 한 것: GPU 전후 촬영(A5ct `gpu-a-shots.json` coplanar 12컷, c_-3_2 37.553857,126.962117 등).

같은 판정,상수,변수를 공유하는 다른 기능: `inB`(H 없이 부르는 7곳, k=2 맞벽 pw, 상가 간판 띠 검사, 옥상 상자, 발코니, 코어 문, `inR`, 동작 불변), 들인 변의 입면 전체(외벽,상가 띠,A62~A64 간판,발코니,유리,코핑,파라펫,필로티가 5cm 같이), `gi,gj` 지면 높이(5cm 안쪽 표본), 충돌체(풋프린트 P 그대로, 5cm 차이), Mid LOD(격자 없음, 그대로 z-fight, 900m 밖).

## A5cy-1 DEM 고침(A5cw) 뒤 건물 결함 감사 재실행 + 경사지 묻힘 후보 (`.agent-shots/a5cy-gpu-a-shots.json` 38컷)

- 방법: f09731e4 그대로(후) vs f09731e4에 A5cw 높이 타일 98개,개요만 되돌린 트리(전, `fix-dem-seams --check`가 876꼭짓점 다시 잡음)를 같은 `scripts/audit-building-defects.mjs`(전 청크 2624, 건물 658,062)로 비교, DEM 차이만 남김.
  | 항목 | 전 | 후 |
  |---|---:|---:|
  | 떠 있음(DEM 스파이크 아닌 것) | 384 | 385 |
  | 묻힘(DEM 스파이크 아닌 것) | 9,596 | 9,601 |
  | 떠 있음 중 DEM 스파이크 탓(floatingDem) | 29 | 11 |
  | 묻힘 중 DEM 스파이크 탓(buriedDem) | 422 | 336 |
  | 보이는 같은 평면(coplanar) | 7,155 | 7,082 |
  | 같은 평면 면적 | 5,159m² | 5,056m² |
  - 스파이크 탓이 −18 / −86. 일반 떠 있음,묻힘 +1 / +5는 스파이크로 분류되던 건물이 일반으로 옮긴 것(진짜 경사지). 관통(overlap) 4,318 그대로(B102 결론대로 손대지 않음).
- 남은 묻힘 9,601(비 스파이크) 분류(감사 복사본으로 전부 기록, 임시 스크립트는 지움):
  - 묻힘 깊이 중앙값 3.9m, 상위 10% 6.7m, 1% 12.8m. 용도 k=2 3,994, k=1 2,364, k=3 1,746, k=4 906.
  - **(가) 지붕 가라앉음 195동**: 지붕이 변을 따라 잰 가장 높은 지면 + 2.6m보다 낮음(4동은 지면 아래). 원인: 워커가 지붕 하한을 꼭짓점 지면 최고값 `gmax + 2.6`으로만 잡는데, 변 중간 DEM이 꼭짓점보다 높음(195동 모두 해당, 349동은 1m 넘게 높음).
  - **(나) 반 넘게 묻힘 2,157동**: 위쪽 지면이 건물 높이의 반보다 높음. 위쪽 입면엔 위층 창만 보임, 서울 경사지에서 흔한 모습이라 결함이라기보다 표현 문제.
  - **(다) 큰 풋프린트 1,892동(1,000m² 이상)**: 단지,학교 등이 경사를 가로지름.
  - **(라) 타일 경계를 넘는 건물 685동(떠 있음 46동)**: **감사 자체 결함 가능성이 큼**, 감사는 `demBuf`(자기 1km 타일)만 보내고 런타임(`src/streamer.js` 931행)이 보내는 이웃 타일 `extraDemBufs`를 안 보내, 타일 밖 꼭짓점이 100m 개요로 샘플됨. 감사 고침(이웃 타일 전달)은 내 쪽 A5ct 후속으로 하겠음.
  - **(마) 여러 칸 DEM 덩어리**: 위 상위 묻힘 일부(c_10_14 37.5018,127.0376의 72~92m 등)는 경사가 아니라 3×3~7×7칸이 30~95m 솟은 덩어리(이웃 칸과 56→133m 절벽). 도시 전체 37곳 1,137칸(20m 이상 계단으로 둘러싸인 80칸 이하 연결 영역, 꺼진 것 0). 3곳은 높이가 106m 근처로 똑같아 평탄화류 스크립트 흔적이 의심됨(미확인, 추정). 묻힘 bury>15m 78동 중 14동이 여기. A5cw는 한 칸만 고쳐서 못 잡음, `fix-dem-seams` 확장(덩어리 메움)은 내 쪽 후속 후보(지형은 도로,차량 루프도 쓰므로 리드 승인 뒤).
- **bldg-b에 넘길 경사지 묻힘 고침 후보**(효과 큰 순):
  1. (가) 지붕 하한을 변 표본 최고 지면으로: `top = max(floor + h, gEdgeMax + 2.6)`, `gEdgeMax`는 변을 1~2m 간격으로 `heightAt` 샘플. 195동 해결 예상. 워커 바이트 증가 주의(현재 여유 거의 없음, A5cy-2 축소 뒤).
  2. (나) 위쪽 변의 창 줄 시작을 그 변 지면에 맞춤: `wv`의 v(층 좌표)를 `(y − gc)` 대신 그 변의 지면 기준으로, 위층 창만 보이는 건 그대로 두되 창이 지면에 반쯤 걸린 줄을 없앰. 효과는 촬영으로 확인 필요.
  3. (다) 큰 풋프린트는 지면 기준을 중앙값으로 바꾸는 안(`floor = min(평균, 중심)` → 중앙값)을 먼저 감사로 수만 비교, 아래쪽이 떠 보이는 수와 맞바꿈이라 측정 뒤 결정.
  4. (라),(마)는 bldg-b가 아니라 내 쪽(감사 고침, DEM 덩어리), 고친 뒤 수가 줄면 1~3의 대상도 줄어듦.
- 촬영 목록 `a5cy-gpu-a-shots.json` 38컷: 떠 있음 12, 묻힘 12(감사 상위), 지붕 가라앉음 8(위에서 내려다봄), DEM 덩어리 6. 각 항목에 `__game.shot(...)` 호출문.

같은 판정,상수,변수를 공유하는 다른 기능: 없음(감사,측정만, 소스,데이터 변경 0). 후보 1~3이 건드릴 곳: 워커 `top`(충돌체 top, 옥상 소품,파라펫,코어 높이, ARCH 인스턴싱 지붕 높이, HLOD 높이와 비교되는 원거리 전환), `gc`(창 줄,상가 띠 높이), 감사 `floor` 정의.

## A5cy-2 워커 번들 축소 (`.agent-shots/d-a5cy-shared-chunk.patch`, 4파일, f09731e4에 적용 확인), 목표 400B 중 132B

- 한 것(워커 코드 0줄 변경, 메인 전용 코드를 워커 공유 청크 밖으로):
  - `decodeTerrainOverview`를 `src/chunk-decode.js` → `src/chunk-format.js`로(워커는 init에서 이미 디코딩된 개요를 받음). 공용 `demBody`만 export 추가. chunk-format이 chunk-decode를 `export *`하므로 import 쪽 변경 0.
  - 밤 창 점등 표 `WINDOW_LIGHT_RATES`,`windowLightProbability`,`isWindowLit`(+내부 `sample`)를 새 `src/night-windows-lit.js`로, `src/night-windows.js`가 다시 내보냄(import 쪽 변경 0). 워커가 쓰는 `windowBuildingSeed`,`windowUvOffset`만 남음.
  - 결과: chunk-shared gzip 1,906 → 1,774B, 워커+공유 15,860 → 15,728B(f09731e4, −132B). perf:quick 통과(worker 15.4KB).
- 출력 동일: 워커 소스 그대로라 출력 바이트 동일. 전용 해시 하네스(175청크 × near,mid × arch 마스크 유무 = 700빌드, 모든 출력 필드 sha256, 실제 bldgColors,treeClear,이웃 DEM 포함, 두 번 돌려 결정적 확인)는 축소 실험용으로 `/tmp` 스크래치에 있음. 테스트: worker-geometry-check, night-windows, r11-night-windows, data-contracts, elevated-roads, korea-stream, r18-streams, road-continuity, regress-bldg-paths 통과.
- **BLDG 경로 출력 동일 축소로는 400B에 못 미침(측정)**: 워커는 이미 손으로 줄여 놓아 반복 문자열은 gzip이 거의 공짜로 처리, 글자만 줄이는 리팩터는 gzip이 오히려 늘었음(외곽 bbox 한 번 계산 +10B, 발코니 충돌체 +9B, 구조 분해 +12B, 변 벽 도우미 +15B). 줄일 수 있는 건 '고유 로직 제거'뿐. 기능별 상한(그 블록을 통째로 지웠을 때 gzip 감소): 옥상 소품 788, 상가 628, 박공,우진각,기와 지붕 552, 발코니 329, 파라펫 255, 간판 글자 235, 필로티 175, 코어 155, 모두 살아 있는 기능.
- **400B를 넘길 수 있는 단일 항목은 T20 도봉산역 승강장 지붕(`buildPlatformCanopy` + c_12_-28 판정) 401B 하나**(BLDG가 아니라 T20 기능이라 손대지 않음). 출력 동일로 빼는 방법 검토:
  - 데이터로 굽기: 지붕 3개 near 1,118 + mid 678 정점 → JSON 약 300KB를 모든 클라이언트가 init에 받음, 부적합.
  - 워커 안 지연 import: 콜드 워커마다 결국 받으므로 예산 취지 우회 + 동기 테스트 하네스(worker-geometry-check, compare-worker-buffers는 c_12_-28 포함)와 충돌, 부적합.
  - 남는 안: (가) 승강장 지붕을 히어로,구역 쪽 메시로 옮김(워커 출력에서 빠짐, 출력 동일 아님, 그 청크 드로콜 +1, 담당 루프 결정), (나) 그대로 두고 예산 조정. 리드 판단.

같은 판정,상수,변수를 공유하는 다른 기능: `decodeTerrainOverview`를 쓰는 모든 스크립트,테스트(chunk-format 경유, chunk-decode에서 직접 가져오는 곳 0, grep 확인), `demBody`(타일,개요 디코더 공용), 밤 창 점등(streamer.js `WINDOW_LIGHT_RATES` 유니폼, r11/night-windows 테스트, 재내보내기로 그대로), vite `chunk-shared` 그룹 정규식(`night-windows\.js$`라 새 파일은 자동으로 메인 쪽 청크).

## A5cz A5ct 감사가 런타임 지형을 그대로 쓰게 고침 (`.agent-shots/d-a5cz-audit-terrain.patch`, `scripts/audit-building-defects.mjs`만, 번들 0B)

- 고친 것 세 가지(감사 쪽 모델이 실제 렌더와 달랐음):
  1. 이웃 DEM 타일: 런타임(`src/streamer.js` runCJ)은 워커에 자기 타일 + 청크 쪽 x,z,대각 이웃 타일 3개(`extraDemBufs`)를 보내는데 감사는 자기 타일만 보내 타일 밖 꼭짓점이 100m 개요로 샘플됨. 같은 3개를 보내고 감사 쪽 `H`도 워커와 같은 순서(자기 → 이웃 → 개요)로.
  2. 물 칸 보정: 워커,streamer는 `decodeTerrainTile(buf, 1)`(fixWater)인데 감사는 0으로 디코딩, 1로 맞춤.
  3. 벽 밑단: B104(3643b1fa)가 워커 `gmin`에 변 중점 지면을 넣었는데 감사는 꼭짓점만 봐서 B104 효과가 감사에 안 보였음(3643b1fa에서도 떠 있음 385). 워커와 같은 식(`x + ex / 2`)으로 중점 포함.
- 결과(3643b1fa, 전 청크 2624, 건물 658,051):
  | 항목 | 이전 감사 | +이웃 타일,물 칸 | +B104 밑단 |
  |---|---:|---:|---:|
  | 떠 있음 | 385 | 366 | **44** |
  | 떠 있음 중 타일 경계 | 46 | 27 | 4 |
  | 떠 있음 DEM 스파이크 탓 | 11 | 11 | 5 |
  | 묻힘 | 9,601 | 9,595 | 9,595 |
  | 묻힘 중 타일 경계 | 698 | 696 | 696 |
  | 같은 평면,관통 | 7,070 / 4,318 | 같음 | 같음 |
  - B104 보고의 62동보다 적은 44동, 이웃 타일 반영분(19동)과 겹친 결과. 남은 떠 있음 상위: c_5_-12 1.67m, c_3_6 1.61m, c_-2_-6 1.29m(모두 타일 경계 아님).
  - **정정**: A5cy-1에서 '타일 경계 묻힘 685동은 감사 결함 가능성 큼'이라 했으나 실제로는 696 → 696으로 거의 그대로, 진짜 경사지 묻힘이다(감사 결함은 떠 있음 쪽만, 46 → 4). `a5cy-bury-candidates.json`에서 타일 경계 건물을 뺀 것은 과했음, bldg-b는 타일 경계 696동도 후보로 볼 것.
- 테스트: 감사 스크립트만(번들 아님), 3청크 연기 시험 + 전 청크 실행 오류 0.

같은 판정,상수,변수를 공유하는 다른 기능: 감사 출력을 쓰는 것(`.agent-shots/a5ct/defects.json`,`gpu-a-shots.json`, bldg-a,b 측정 보고), 떠 있음 수가 이 고침으로 크게 바뀜(비교 시 같은 감사 버전으로). 워커,데이터 변경 0. 워커의 `gmin` 식이 바뀌면 감사 쪽 같은 줄(`[BLDG-A5cz]` 표시)도 같이 바꿔야 함.

## A5da 남은 떠 있음 44동 원인 + 퇴화 삼각형 정리 (`.agent-shots/d-a5da-giwa-degenerate.patch`, `src/chunk-worker.js` 1줄, 워커 +5B)

### 떠 있음 44동(A5cz 감사, e78924c9)
- 감사 복사본으로 44동 모두 기록(간격 위치 t, 변 길이 L, 변 따라 9점 지형 단면). **44동 전부 간격이 꼭짓점과 변 중점 사이**(t 0.09~0.4 또는 0.6~0.9), B104가 `gmin`에 꼭짓점 + 변 중점만 넣어서 그 사이 골을 못 봄. 변 길이 중앙값 약 45m, 최대 간격 1.67m(c_5_-12 37.616,127.010 부근, L 23m, t 0.21). 짧은 변(<10m) 2동(c_-6_14 6.4m 급경사 V자, c_11_-13). DEM 스파이크 탓 5동은 따로(A5cw 기준 20m 미만 스파이크).
- 고침 제안 → **bldg-b**(B104 담당): `gmin = min(gmin, heightAt(x + ex / 2, z + ez / 2))` 한 줄을 `for (let t = 1; t < 8; t++) gmin = min(gmin, heightAt(x + ex * t / 8, z + ez * t / 8));`(8등분, t = 4가 지금 중점과 같은 값). 측정: 워커 gzip +8B(4등분 [.25,.5,.75]도 +8B). 간격 변의 단면으로 추정한 남는 떠 있음: 지금 42(실측 44와 맞음) → 4등분 9동(최대 1.09m) → **8등분 1동(최대 0.58m)**(다른 변이 gmin을 더 낮추는 효과는 빼서 상한). heightAt 호출은 건물 변마다 1 → 7회. 감사의 `[BLDG-A5cz]` 줄도 같은 식으로 바꿔야 함.

### 퇴화 삼각형 96,495(실제로 지붕 cap earcut 아님)
- 서명: `wall d=10000 colored` 48,174, `wall d=-10000 gray0.0` 26,168, `wall d=-10000 colored` 21,941, 표본은 모두 **기와 지붕(gw)** 같은 자리 위,아래면. 원인: gw 지붕 루프에서 i가 홀수(양 끝 합각면)일 때 `p`와 `o`가 같은 용마루 끝점이라 중점 `c === p` → `face([a, m, c, p])`,`face([m, e, o, c])` 사각형의 반쪽이 넓이 0. 위면,아래면(f = −1) 모두. earcut 앞 단계 filterPoints를 먼저 돌려 봤지만 퇴화 수 그대로(12,268 → 12,271)라 원인 아님, 되돌림.
- 고침: 홀수 i일 때 넷째 점을 빼 삼각형으로(`.slice(0, 4 - (i & 1))`). 남는 삼각형 (a,m,c),(m,e,o)는 전과 같은 정점,같은 법선, 넓이 0 반쪽만 사라짐(정점도 면마다 1개 줄어듦). 다른 표기(삼항 +4B, 펼침 +11B)보다 이것이 가장 작음.
- 측정: 표본 60청크 퇴화 12,268 → 28, 삼각형 3,253,740 → 3,241,500(−0.38%). 북촌 3×3(c_-3..-1, -4..-2) 257,996 → 255,772(−0.86%, 퇴화 2,226 → 2). 도시 전체 퇴화 96,495 → 209(감사 실측). 
- GPU 의미: 도시 삼각형의 0.17%, 한옥 밀집 Near 시야에서 약 0.9%. 넓이 0 삼각형은 픽셀을 안 만들어 정점,래스터 준비 비용만, **프레임 시간에는 거의 무의미**, 정리 차원. 바이트는 +5B(완전 중립 아님, 여유 약 126B), 리드 판단으로 넣거나 빼도 됨.
- 테스트: worker-geometry-check, regress-rooftops, t51-gable, regress-bldg-paths, regress-arch-runtime, data-contracts 통과.

같은 판정,상수,변수를 공유하는 다른 기능: gw 지붕 `face`(위면 d = −10000, 아래면 PALETTE[6]), 남은 삼각형,법선,색 동일, 정점 수만 줄어 지붕 인덱스 순서가 달라짐(워커 출력 바이트는 달라짐, 화면 동일). 우진각,박공 지붕(같은 `face`, 홀수 분기 없음)은 그대로. 감사 퇴화 수(대부분 사라짐). 떠 있음 제안은 B104 줄 + 감사 `[BLDG-A5cz]` 줄.

## A5db gpu-a 촬영 목록 갱신 + 경사지 '창 줄이 지면에 잘림' 시각 영향 (`.agent-shots/a5db-gpu-a-shots.json`, 코드 변경 0)

### 감사 재실행(bf93fd25, A5cz 감사)
- 떠 있음 44(교차 타일 4, DEM 스파이크 5), 묻힘 9,595(교차 696, DEM 331), 퇴화 96,425(A5da 고침 전 기준, A5da 들어가면 약 200), 겹침 4,318(B102 결론 그대로), 안쪽 벽 142.
- 촬영 목록 36장: 떠 있음 12(1위 c_5_-12 1.67m), 묻힘 12(감사 상위), **창 잘림 12**(아래 측정에서 '반 넘게 묻힌 창' 길이가 가장 긴 면, 청크당 1장, 카메라는 벽 바깥 법선 쪽 18m, 눈높이 2.2m). 전 목록(`a5cy-gpu-a-shots.json`)의 sunkRoof,demBlob은 A5cw,B104 뒤 바뀌어 뺌.

### 창 줄 잘림 측정(전체 2,624청크 Near, 워커 실제 출력)
- 방법: 워커 벽 버퍼에서 수직 면 중 v가 층마다 1씩 오르는 면(1.9~4.7m/층)만 골라, 면 아래 지면선을 0.5m 간격으로 따라가며 지면 높이에서의 frac(v)를 읽음. 입면 셰이더의 창 띠는 frac(v) 0.23~0.79 → 지면이 띠 안이면 '잘림', 0.51~0.79면 '창이 반 넘게 묻힘'. 벽 v = (y − 중심 지면 gc) / 층높이 + 정수 오프셋이라 평지에서는 지면이 층 경계에 딱 맞아 잘림 0, 잘림은 전부 경사(면 지면 ≠ gc) 탓.
- 결과: 지면에 닿는 벽면 3,684,723개, 지면선 24,713km. 창 잘림 지면선 16.6%, **반 넘게 묻힘 8.5%**. 지면선의 30% 넘게 반 넘게 묻힌 면 **269,363개(7.3%)**(30% 넘게 잘림은 509,947개, 13.8%).
- 어느 줄이 잘리나(반 넘게 묻힌 길이 기준): **gc 아래 줄 80.8%**(내리막 쪽에 드러난 한 줄, 창 윗부분만 보여 반지하 창처럼 읽힘, 서울 경사지에서 실제로 흔한 모습), 1층 18.0%(오르막 쪽 1층 창이 지면에 반 넘게 묻힘), 2층 이상 1.2%(묻힘 건물).

### 고칠 가치 판단
- **따로 고치지 않음을 제안.** 80%는 반지하처럼 보여 오히려 그럴듯하고, 진짜 어색한 1층 묻힘(18%, 면 수로는 약 5만 추정, 길이 비율로 곱한 추정치)은 경사지 묻힘과 같은 원인(gc 기준 층 배치)이라 bldg-b 묻힘 고침(A5cy 후보)이 같이 줄임.
- 대안 검토: 벽마다 v 기준을 그 면의 지면으로 → 모서리에서 층 줄이 어긋나 더 눈에 띔(나쁨). 지면 아래 한 줄을 창 없는 받침으로 → 셰이더(우리 금지 구역) 또는 벽 분할(정점,바이트 증가). 둘 다 이 영향 크기에 비해 비용 큼.
- gpu-a 창 잘림 12장으로 눈 확인 뒤, 1층 묻힘이 거슬리면 bldg-b 묻힘 고침 범위에 넣는 것을 권함.

같은 판정,상수,변수를 공유하는 다른 기능: 없음(측정,촬영 목록만, 코드,데이터 변경 0). 측정 기준은 입면 셰이더 창 띠(0.23~0.79)와 워커 벽 v 식(`(y - gc) / floorA + lightV`), 둘 중 하나가 바뀌면 이 수치는 다시 재야 함. 상가 1층(v 4.2m/층)도 포함됨(상가 띠는 일반 창과 달라 약간 과대 가능).

## A5dc regen-bldg-derived 1회 수렴 + 다른 루프 bake 무시 (`.agent-shots/d-a5dc-regen-order.patch`, `scripts/regen-bldg-derived.mjs`만)

### 원인
- school-clock: `trim-school-cover`가 수렴하는 동안 build-playgrounds와 bake-school-yard를 스스로 다시 돌려 `manifest.playgrounds`를 다시 씀. clock은 build-playgrounds에만 걸려 있어 trim과 나란히 돌며 옛 운동장 표를 읽음 → 1회차 뒤 다름.
- apt-yards: `scripts/lib/apt-yards.mjs`가 자기 4슬롯(apt-playground, bike-rack, park-pavilion, park-bench-lamp) 밖의 **bake.json 모든 행**(소화전 11, 봉투 33~36, 운동장 판 31, 시계탑 32, bike-parks 13,28~30 …)을 겹침 피하기에 읽음. 그런데 build-playgrounds에만 걸려 맨 앞에서 돌아 다른 bake가 쓰기 전 행을 읽음. bike-parks도 B98에서 같은 lib를 부르므로 같은 문제.
- 덤: alley-hydrants가 trim과 나란히 돌며 trim이 다시 쓰는 지형 타일 파일을 읽을 수 있었음(쓰기 도중 읽기 경쟁).

### 고침
- DEPS: clock ← trim, hydrants ← trim, bike-parks ← trim + clock + bags, apt-yards ← bike-parks. 순서: fix-dem-seams → build-playgrounds → bake-school-yard → trim-school-cover → {clock, hydrants} → bags → bike-parks → apt-yards (gen-worker-tables 나란히). 읽는 단계는 모두 그것을 쓰는 마지막 단계 뒤.
- 가드: '`scripts/bake-*.mjs` 중 --check 지원인데 DEPS에 없으면 exit 2'를 지움, DEPS(우리 BLDG 10단계)만 돌고 다른 루프의 bake-*.mjs는 무시. 지금 main(4c85c7d7)에는 다른 루프의 `bake-zone-models.mjs`가 있어 고침 전 스크립트는 바로 exit 2였음. 다른 루프가 bake.json에 굽는 행은 apt-yards가 디스크 그대로 읽음(그쪽 재생성은 그쪽 스크립트로 먼저), 머리 주석에 적음.

### 확인(임시 worktree, main 4c85c7d7)
- 우리 슬롯 셋(소화전 11, 운동장 판 31, 시계탑 32)을 bakeSlot으로 비워 낡게 만든 뒤 고친 스크립트 1회 → 바로 `--check` 10단계 전부 ok(exit 0). 첫 시도는 bike-parks 도중 외부에서 끊겨(exit 144) 같은 상태에서 다시 1회 돌렸고, 그 1회 뒤 `--check` 깨끗. 1회 793s(bags 178s, bike-parks 313s, apt-yards 219s가 이제 직렬, 고침 전 병렬 대비 느려지는 값, 대신 2회차 불필요).
- 이번 데이터에서는 trim이 덮개를 바꾸지 않아(tiles 0) clock ← trim 경로가 실제 차이를 낸 경우는 재현 못 함, 순서는 스크립트 입력 추적으로 정함.
- **알림: main의 bake.json은 지금 입력 기준으로 이미 낡음**(마지막 재생성 d3e78d67). 재생성 결과는 slot 11 4,341 → 4,414, 봉투 33~36 합 14,188 → 19,618(+38%), 22 6,122 → 6,044, 31 598 → 596, 32 701 → 705, 37 1,244 → 1,239, 13~15 ±1. bake.json gzip 348,847 → 423,939B. 이 패치에는 데이터 없음, 통합 때 `node scripts/regen-bldg-derived.mjs` 한 번 돌리고 봉투 증가가 맞는지(어느 쪽 입력 변경인지) 보는 것을 권함.

같은 판정,상수,변수를 공유하는 다른 기능: regen-bldg-derived의 `DEPS`,`COVER_READERS`(그대로), bake-props `bakeSlot` 잠금(그대로, 직렬화가 늘어 잠금 경합은 줄어듦), `--stale-first`의 closure(새 DEPS로 낡은 단계의 의존 단계가 더 많이 따라 돎, 예: trim이 낡으면 clock,hydrants,bags,bike-parks,apt-yards까지), 각 bake 스크립트 자체는 변경 0. 다른 루프 bake-*.mjs는 이제 이 스크립트가 돌리지도 막지도 않음.

## A5dd totalJS, BLDG src 순수 축소 1KB 탐색 (결론: 순수 축소로는 불가, 패치 없음)

### 측정(main eb03677e, perf-budget과 같은 gzip 합)
- totalJS 404,949B / 가드 409,600B(400KB) → 여유 4,651B(리드 4.6KB와 일치).
- 소스맵 빌드로 모듈별 gzip 몫 추정(번들 gzip을 모듈 조각 gzip 비율로 나눔). BLDG 메인 스레드 모듈 합 약 19.9KB: props/rooftop-props 6.7KB(R04~R06 realism과 공동), street-props 3.2, civic-props 2.2, street-poles 1.8, projecting-signs 1.4, rooftop-props(A5h) 1.2, wall-units 1.0, apt-numbers 0.9, alley-pots 0.8, sidewalk-boards 0.5, bundle 0.1. 워커 13.5KB + chunk-shared(decode 0.8, earcut 0.8)도 totalJS에 들어감.

### 찾아본 것과 결과
- 죽은 모듈,기능: 8개 소품 모듈 모두 `street-props-bundle.js` ALL에서 생성, rooftop-props-meta 52슬롯 GLB와 data 4종 파일 모두 존재 → 도달 안 되는 분기 없음. 디버그,console 코드는 props/rooftop-props의 경고 2줄뿐.
- 중복 번들: 같은 모듈이 두 출력 파일에 들어간 경우 0(three 래퍼 `?` 몫 제외).
- 중복 헬퍼: pip,segD,hash,ring,edge,run,mergeParts,Math 별칭은 B71d에서 이미 street-props 하나로 모임, 7개 모듈 모두 import. 남은 사본은 props/rooftop-props(realism 공동 파일)의 `segD`,`clamp`, `segD`를 street-props 것으로 바꿔 보니 totalJS **−32B**(lazy-app −34B). 공동 파일이고 이득이 작아 되돌림(넣을 경우 출력 동일: 길이 0 선분에서 둘 다 t = 0).
- 축소된 출력(minify 조각)을 모듈마다 읽어 봄: 이미 A36b,B71d,JS-DIET 때 별칭,공용화가 끝나 남은 반복은 각 소품의 배치 규칙 자체. 위와 같은 수십 B짜리를 다 모아도 약 100~200B로 추정, 1KB 순수 축소(동작 동일)는 안 됨.

### 1KB 넘게 줄이려면(제안, 동작은 같지만 '순수 코드 축소'는 아님)
- 런타임 배치 계산(compute 제너레이터)을 bake로 옮기기, build-playgrounds가 운동장 채우기를 뺀 방식, apt-yards가 워커로 청크를 빌드해 굽는 방식과 같음. 출력 동일 확인은 노드에서 런타임 compute 결과와 bake 행을 비교.
  - civic-props(교회 첨탑,현관 캐노피,게양대, 2.2KB 중 compute 약 90%) → 약 −1.9KB JS. 런타임에 남는 것: 상자 형상 + 충돌 상자(sc) 쓰기 → bake 행에 충돌 상자 필드가 필요(bake 형식 확장).
  - wall-units(1.0KB), apt-numbers(0.9KB), rooftop-props A5h(1.2KB)도 같은 방식 후보(충돌체 기준 계산이라 워커 빌드 필요, bake.json 행 수 증가, 행 수는 굽기 전에 재야 함).
  - 대가: bake.json 크기(타일별 1km 지연 fetch, JS 아님), regen 단계 추가(DEPS에 넣기), 동적 변경(청크 재빌드 반영) 없음.
- 리드가 원하면 civic-props부터 A5de로(행 수,bake 크기 먼저 재고 판단).

같은 판정,상수,변수를 공유하는 다른 기능: 없음(코드,데이터 변경 0, 측정만).

## A5de civic-props bake 이동 측정 (리드 결정: 중단, 코드 변경 0)

- 측정(main 044dca01): `scripts/lib/apt-yards.mjs`의 노드 설정(워커로 Near 청크 빌드, 런타임 ctx)을 복사한 임시 하네스로 전 청크 `placeCivic`.
  - 항목 **185,944개**(지금 bake.json 전체 32,856행의 5.7배), 충돌 상자(sc) 달린 것 109,630개, 색 6종, 크기는 거의 항목마다 다름.
  - 많은 종류: 주차 구획선 0.12×0.03×5 24,649, 십자가 가로대 0.3×3.4×0.3 21,770, 현관 캐노피 3.2×0.4×2.4 10,413, 게양대 0.15×9×0.15 4,805.
  - 1km 타일 572개, 타일당 평균 약 325, 최대 1,220.
- bake 증가: 행(위치 0.01m, yaw 0.001, 크기, 색 번호, 반경) JSON 9.5MB, **gzip 2.06MB**. 충돌 상자를 그대로 실으면 gzip +2.81MB, 항목 위치,방향에서 다시 만들 수 있는 값만 실으면 약 0.8MB로 추정. 합계 약 +2.5~3MB gzip(지금 bake.json 1.29MB, gzip 426KB). 첫 3×3 전송 약 +80~300KB.
- JS 절감: 대신 넣을 타일 읽기(근사)로 빌드해 totalJS 404,949 → 403,322B, **−1,627B**(예상 1.9KB보다 작음, 타일 읽기,충돌 상자 복원 코드가 남음).
- 결론: JS 1.6KB를 데이터 약 2.5~3MB(약 2,000배)로 바꾸는 손해 → 리드 결정으로 중단. civic 항목은 우리 소품 중 가장 촘촘해 bake 이동 후보로 맞지 않음. 다른 bake 후보(wall-units, apt-numbers 등)도 같은 방법으로 행 수부터 잴 것.

같은 판정,상수,변수를 공유하는 다른 기능: 없음(측정만, 하네스는 지움).

## A5df 같은 면 깜빡임(감사 coplanar) 61% 감소: 오르막 필로티 외벽 뒤집힌 사각형 (`.agent-shots/d-a5df-coplanar-piloti.patch`, `src/chunk-worker.js` 4줄, 워커 gzip -3B)

### 고른 유형과 원인
- 감사(main cbc785c3) 남은 우리 몫: coplanar 438곳(199.5m²), sliver 2,068, inwardWall 140(모두 이웃 건물 안쪽을 보는 맞벽, 보이지 않음), inwardNarrow 4,475(1m 미만 노치), degenerate 203. 묻힘 9,587은 bldg-b 몫. 눈에 보이는 결함(깜빡임)은 coplanar라 이것을 고름.
- coplanar 상위 40곳을 건물 외곽 변에 대어 분류: 한 건물 안 30곳(72.9m²), 두 건물 4, 수평(지붕 겹침, B102 원본 외곽 겹침) 5, 기타 1. 한 건물 안이 우리 워커 문제.
- 예(c_-3_10, 37.5209,126.9628, k=2, h 9.5m): 외벽 띠 14.57~15.44m에 창 입면 사각형과 꼭대기 띠(facadeTop~top, `eq(wallB, facadeTop, top, cc)`)가 0cm로 겹침. 오르막 쪽 필로티 변에서 1층 높이 `y = gL + max(2.6, floorA * .77)`(변 지면 기준)가 facadeTop(top - 0.9)보다 높아져, `W.q(A2, B2, wv(1, facadeTop), wv(0, facadeTop))`가 위(15.44)에서 아래(14.57)로 뒤집힌 사각형이 되어 꼭대기 띠 위에 그대로 놓임(색이 달라 깜빡임). 감사 샘플 하나만 고쳐 본 것이 아니라, 같은 식을 쓰는 lb(유리 1.8층) 경로도 같은 한도로 묶임.
- 앞서 A5cx 맞벽 판정점([.5, .02, .98], PROFILE[13])을 [.5, .25, .75], [.5], [.5, .15, .85]로 넓혀 봤지만 coplanar가 그대로이거나 늘어(344 → 344~359) 원인 아님.

### 고침(워커만, 셰이더,데이터 0)
- `y = min(…, facadeTop)`: 1층 높이를 꼭대기 띠 아래로. 그 변은 필로티 기둥(lo~facadeTop)과 꼭대기 띠만 남고, 입면 사각형은 높이 0.
- `geo().t`: 넓이 0 삼각형(외적,법선 내적 f == 0)은 인덱스에 넣지 않음 → 위 높이 0 사각형과 원래 남아 있던 정확히 0인 퇴화가 빠짐. 이것으로 A5da의 기와 지붕 홀수 변 `.slice(0, 4 - (i & 1))`가 필요 없어져 원래 `face([a, m, c, p])`로 되돌림(바이트 상쇄).
- 바이트: 워커 minify gzip 13,777 → 13,774B(-3B). perf:quick worker 15.0KB(< 15.5), totalJS 397.0KB(< 400).

### 측정(전체 2,624청크, 감사 같은 버전)
- coplanar 438 → **172**(-61%), 면적 199.5 → 85.1m². degenerate 203 → 69(남은 것은 넓이가 1e-5m² 미만이지만 0은 아님). 삼각형 57,391,464 → 57,391,272(-192 = 줄어든 퇴화와 새 높이 0 사각형 수와 같음, 넓이 있는 삼각형은 안 빠짐). 다른 유형(sliver, inward, floating 1, buried, flipped 0)은 모두 같음.
- 북촌 3×3(c_-3..-1, -4..-2): main과 삼각형 255,970, 퇴화 2로 같음(A5da 기와 지붕 효과 유지).
- 남은 172: 한 건물 안 11, 두 건물 18, 수평 10, 기타 1(상위 40 분류). 두 건물,수평은 원본 외곽 겹침(B102)이라 손대지 않음.
- 테스트: worker-geometry-check, regress-rooftops, regress-bldg-paths, regress-arch-runtime, t51-gable, data-contracts, regress-push-props, regress-playgrounds, perf:quick 통과. 테스트 변경 0.
- gpu-a 확인 권장(남은 coplanar 상위, 감사 새 목록): c_-6_15 `__game.shot(37.49653, 126.945333, 113, 2.2, 21, 60)`, c_18_7 `__game.shot(37.532608, 127.083841, 338, 2.2, -4, 60)`. 고친 곳 전/후: c_-3_10 37.5209,126.9628 북쪽 벽.

같은 판정,상수,변수를 공유하는 다른 기능: `geo().t`는 워커의 모든 버퍼(wall, det, glass, shop, road, 지붕 등)가 씀, 넓이 0 삼각형만 빠지고 감사상 넓이 있는 삼각형 수는 같음(f == 0은 법선이 면 안에 있을 때도 0이지만 감사 전체에서 그런 넓이 있는 삼각형은 빠지지 않음). 필로티 `y`는 `A2,B2`(1층 위 입면 시작), 필로티 기둥 높이(`y`), lb 유리 1.8층 띠가 공유, facadeTop보다 낮을 때는 그대로. A5da 기와 지붕 `face` 출력은 같음(같은 삼각형이 t에서 빠짐). 감사 `[BLDG-A5cz]` 줄 무관.

## A5dh 감사 sliver 2,068 원인 분류 (코드 변경 0)

- 겹침 확인: main(c2361cb9) docs/ralph/agents, audit 문서에서 'sliver'는 audit-conflicts의 얇은 건물 외곽(0건)과 local-realism GLB 이음매뿐. 삼각형 sliver를 다룬 에이전트 없음.
- 방법: 감사 복사본으로 sliver 삼각형(가장 긴 변 0.1m 초과, 가장 짧은 높이 1mm 미만) 2,068개 전부 기록(버퍼, 꼭짓점, 법선, uv, detail).
- 결과: **2,068개 모두 수평(ny = ±1), 세 꼭짓점 y가 같고 uv v 일정 = 평지붕 뚜껑(earcut)**. 버퍼는 모두 wall(지붕 뚜껑이 wall 버퍼). 서명: 윗면 d = 10000 colored 1,891, gray(지붕 팔레트) 131, 아랫면 d = -10000 46.
  - 긴 변: 1m 미만 608, 1~3m 452, 3~10m 516, 10m 이상 492. 높이: 0.1mm 미만 642, 0.5mm 미만 1,153, 1mm 미만 273.
  - 원인: 건물 외곽에 이웃 두 점을 잇는 직선에서 1mm 안으로 거의 붙은 점(직선 변 위의 남는 점)이 있으면, earcut이 그 점을 귀로 잘라 높이 1mm 미만 삼각형을 만듦. earcut filterPoints는 정확히 일직선인 점만 빼서 이런 점이 남음. 청크 데이터 전수: 외곽 꼭짓점 4,751,239개 중 이런 점 4,911개(건물 3,981동), Near 감사 sliver 2,068과 같은 크기(점마다 sliver가 생기지는 않음, 귀 순서에 따라).
- 시각 영향: 높이 1mm 미만이라 화면에서 픽셀을 거의 만들지 않고, 같은 면,같은 법선,같은 색이라 음영 차이도 없음 → **사실상 보이지 않음.** 비용은 삼각형 2,068개(전체 5,739만의 0.004%).
- 고칠 곳 제안(필요할 때만): 청크 빌드에서 외곽 점 중 이웃 직선과 1mm 안인 점 제거(데이터, 런타임 바이트 0, 점 4,911개 감소) → 청크 빌드 담당. 워커 earcut 앞에서 거르면 워커 바이트가 늘어 비권장. 우선순위 낮음.

같은 판정,상수,변수를 공유하는 다른 기능: 없음(측정만, 감사 복사본은 지움).
