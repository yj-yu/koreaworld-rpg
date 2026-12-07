# feat/bldg-integrate — 통합 브랜치 작업 노트

- 2026-12-07 09:28Z | [BLDG-A5] 워커 바이트 정리(출력 지오메트리 완전 동일) | worker gzip: `gzip -9c` 15,478→**14,883B** · perf-budget(zlib.gzipSync) 15,604→**15,000B**(가드 15,360B, 여유 360B) / DC 106(≤120) / 삼각형 1,146,845(변화 없음) / totalJS 359.4KB(<375) · build·audit(buildingOverlap 0, buildingOnRoadNonBridge 0)·perf exit 0 · wgc `--report-only`: underground 0 / inBuilding 58 / lowOverRoad 9 / flipped 0(정리 전과 같음) | 지오메트리 해시: 전체 2,624청크 × near/mid + DEM 타일 10개(buildTerrain) + 오류 경로, 결과 객체의 모든 typed array 바이트·키·스칼라 FNV → 정리 전 워커와 **전부 일치**(대표 12청크 TOTAL 379025f, 전체 TOTAL 3ce2bcd3) | 완료

## 측정 방법 메모
- 브리프의 15,478B는 `gzip -9c` 값. `tests/perf-budget.mjs` 가드는 `zlib.gzipSync`(기본 레벨)로 재며 같은 파일에서 약 120B 더 크게 나온다(정리 전 15,604B). 주거 브랜치(+약 300B)가 들어와도 가드 기준 약 15,300B < 15,360B.
- 해시 도구: `.agent-shots/worker-hash.mjs <worker 경로> [청크,목록]`(git 제외 폴더). 정리 전 워커는 `git show HEAD:src/chunk-worker.js`로 꺼내 같은 폴더의 chunk-format/han-geo/earcut와 함께 비교.

## 바꾼 것 (모두 `[BLDG-A5]` 태그, 기능 제거 없음)
- `bil()`: 타일·개요 DEM 삼각 보간 공용(heightAt/sampleGridHeight 통합), `cvAt()`: 피복 조회 공용.
- `quad()`: 무창 0.06 텍셀 3·4점 면 공용 → `wq`·`box` 윗면·차양(awning)·플랫폼 캐노피 옆면·모임/박공 지붕면이 사용. 정점 생성 순서와 삼각형 순서는 그대로(캐노피 밑면은 box보다 정점을 먼저 만드는 순서라 손대지 않음).
- `grid25()`: 25m 격자 색인 공용 → 도로 색인(makeRoadIndex), [BLDG-A4] 건물 격자 inB, 교차로 nearJ(40m 격자 3×3 탐색 대체). [BLDG-B] `free()`도 전체 건물을 도는 대신 inB를 쓴다(같은 판정: 점을 담는 건물은 반드시 그 칸에 등록돼 있음). inB/간판 검사의 `insideWithMargin(…,0)`은 `pointInPoly`와 같은 값이라 교체, insideWithMargin 안의 교차 판정도 pointInPoly를 호출.
- 건물 루프: `hr(a,b)` 중심 해시 공용(피로티·박공색은 같은 값인 `r` 재사용), `fr()` 외벽 앞 도로 샘플 공용, 외벽 정점 `wv()`, 상가 띠 정점 `sv()`, 발코니 밑면 `U()`, 코핑·발코니·지붕 톤 색 계산을 map으로.
- 도로: ribbon 가장자리 정점 `E()`, 차선 `mk()`(여러 오프셋), 횡단보도·정지선 `zb()`, 보도 두 줄 반복문.
- 나무 행렬 기록 `put()`, 지형 정점 `set()`, GeoBuf.pack 배열 변환, onmessage의 terrain/build 분기 통합(같은 메시지·같은 오류 형식).
- 비교 대입 min/max를 `Math.min/max`로(경계·나무 bbox·슬래브 축).
- `src/han-geo.js`: 어디서도 쓰지 않는 `HAN_MASK_BBOX` 계산에 `/* @__PURE__ */` 주석만 추가 → 워커 번들에서 죽은 코드 제거(-45B). 동작 변화 없음.

## 판단·주의
- 교차로 격자 교체는 `R+4 < 40m`일 때 기존과 같은 판정. 현재 전체 청크의 차도(c≤4) 최대 폭은 27m(R+4 ≤ 17.5m). 72m 넘는 도로가 생기면 기존 코드가 놓치던 교차로까지 잡는다(더 정확한 쪽).
- `Math.min/max`는 −0/+0 동점에서만 비교 대입과 다를 수 있다(값은 같음). 해시 결과 실데이터 차이 없음.
- 지형 색을 계산할 때 정점마다 작은 배열을 할당한다(타일당 약 1만 개). 측정 가능한 비용은 아니지만 필요하면 `_gc` 재사용으로 되돌릴 수 있다(+약 20B).
- 시도했다가 되돌림(gzip이 오히려 커짐): LM_TREE_CLEAR 문자열 압축 표기(+30B), Math 별칭(-50B지만 파일 전체를 고쳐야 해 병합 충돌 위험), `free()`의 some 표기, 지형 범위 헬퍼, insideWithMargin의 n 인자 제거.

- 2026-12-07 09:38Z | [BLDG-A5b] 병합(3c8be929) 뒤 워커 바이트 재정리(출력 완전 동일) | worker: perf-budget(zlib.gzipSync) 15,406→**15,266B**(−140B, 가드 15,360B·목표 ≤15,280B) · `gzip -9c` 15,298→15,150B / DC 106 / 삼각형 1,164,359(병합본과 같음) / totalJS 359.7KB · build·audit(buildingOverlap 0, buildingOnRoadNonBridge 0)·perf exit 0 · wgc `--report-only`: underground 0 / inBuilding 167 / lowOverRoad 0 / flipped 0 — 정리 전 병합본(3c8be929) 워커와 같은 수치(167은 detail=10000 면, 이번 변경과 무관) | 해시: 대표 12청크 TOTAL **2bd2edde**(리드 값과 같음), 전체 2,624청크 × near/mid + DEM 10타일 + 오류 경로 TOTAL cfd54a82 — 정리 전과 전부 일치 | 완료

### A5b 변경 (모두 동작 동일)
- 새로 들어온 코드: 파라펫 지연 배치 DQ를 검사점 1개 형식 `[x, z, f, Y]`로(항상 점 1개였음), 파라펫 색을 배열 하나로 넘김, 공장 셔터 기둥·[BLDG-A6] 발코니 6점 검사가 변 위 점 헬퍼 `ep(t, o)` 공유, 변 단위 `ux, uz`를 한 번만 계산(차양·간판·캐노피가 재계산하던 것).
- `quad()`가 정점별 uv `[x, y, z, u, v]`를 선택적으로 받음 → 상가 1층 띠도 quad 사용. `cap()`: 다각형 수평 정점 추가 공용(지붕·도봉산 플랫폼 캐노피 위·아래판).
- 외벽 정점 `wv(j, y, f)`: v 좌표 `(y − gc)/floorA`를 안에서 계산(vb·va·vt 상수 제거, 같은 식).
- 나무 배치 검사 한 줄로(`inLandmarkPlaza`를 some으로, 건물 검사 `coll.some`), 한강 마스킹 도로 분기 통합.
- 시도했다가 되돌림(gzip이 커짐): 모임지붕 꼭짓점 배열 공유(+22B), 용마루 반길이 변수(+3B).

- 2026-12-07 09:50Z | [BLDG-A5c] civic 회귀 2항목 해소(공공 국기 게양대·현관 캐노피) | worker(zlib.gzipSync) 15,320→**15,318B**(순 −2B, 가드 15,360B) · `gzip -9c` 15,211→15,218B / DC 106 / 삼각형 1,164,359→1,164,319 / totalJS 359.7KB · build·audit(buildingOverlap 0, buildingOnRoadNonBridge 0)·perf exit 0 | `tests/worker-geometry-check.mjs --all --baseline`: underground `det detail=10000 colored` 37→**9**(기준선 9) · lowOverRoad `det detail=10000 colored` 127→**0**(기준선 0) · inBuilding `detail=10000 colored` 33→32 · 남은 회귀는 `inBuilding det detail=2 gray0.4 +5`(bldg-a 담당, 손대지 않음 → 그래서 exit 1) · 유형 총계 underground 9 / inBuilding 125 / lowOverRoad 0 / flipped 0 | 완료

### A5c 원인과 조치
- 서명 색 [0.72,0.72,0.65] = `AC_COL`(lin 0.86,0.86,0.82), detail 10000 = detB 박스. 표본 좌표가 0.15m 상자·1.1m 간격 → [BLDG-B] 공공(k=7) **국기 게양대**. 남은 9개(지면 위 2.1~2.4m, 두께 0.3m·윗면 0.8배 색) → [BLDG-B] **현관 캐노피**.
- 게양대 underground: 밑면을 기둥 중심 지반 높이에 두어 경사지에서 오르막 쪽 모서리가 0.07~0.16m 묻힘 → 밑면을 네 모서리 지반 최고점으로(내리막 쪽은 몇 cm 뜰 수 있음, 밑면 없는 기둥이라 거의 안 보임).
- 게양대 lowOverRoad: `free([px, pz])`가 중심점만 검사해 모서리(±0.075m)가 차도에 걸림 → `free(rect4(px, pz, 0.075, 0.075, 1, 0))` 네 모서리 검사.
- 캐노피 lowOverRoad: 생략 검사 사각형이 외벽 0.1~2.9m 앞(반깊이 1.4m)인데 그린 판은 0~3.0m → 바깥 0.1m 띠가 차도 위로 → 검사 사각형을 0.05m 바깥으로 옮겨 반깊이 1.45m(외벽 0.1~3.0m 앞, 벽 쪽 0.1m 여유는 그대로).
- 생략된 인스턴스(전체 청크 near): 게양대 ≈2,192→2,131(−2.8%), 캐노피 ≈2,158→2,111(−2.2%) — 기능 유지. 바뀐 출력은 near LOD 551청크뿐(mid·지형 불변).
- 바이트 상쇄용 같은 출력 리팩터(기능 수정만 넣은 판과 전 청크 해시 일치 확인): makeRoadIndex 조회를 some으로, 나무 kind를 불리언으로, 피복별 나무 확률을 표로, 모임지붕 면 법선·색 분기를 배열 하나로.

- 2026-12-07 09:58Z | [BLDG-A5d] origin/feat/bldg-commercial(bd550041, A8) 병합 충돌 해결 | worker(zlib.gzipSync) 해결 직후 15,377B → **15,330B**(가드 15,360B·목표 ≤15,330B) · `gzip -9c` 15,214B / DC 106 / 삼각형 1,164,207 / totalJS 359.7KB · build·audit(buildingOverlap 0, buildingOnRoadNonBridge 0)·perf exit 0 | `tests/worker-geometry-check.mjs --all --baseline` **exit 0**(늘어난 유형·서명 없음, `inBuilding det detail=2 gray0.4` +5 해소) · 총계 underground 9 / inBuilding 41 / lowOverRoad 0 / flipped 0 | 해시: 충돌 해결본과 바이트 축약본이 전체 2,624청크 × near/mid + DEM 10타일 + 오류 경로에서 일치(TOTAL 4700ee24) | 완료(`git add`까지, 커밋은 리드)

### A5d 해결 내용
- 충돌 1(건물 격자): 통합본의 `grid25()` 기반 `inB`(pointInPoly)를 유지하고 A8의 `clr()` 헬퍼를 그대로 추가(2m 이하 간격 × 깊이 0.1m·d 2줄, `inB`·`street` 사용). A8이 `insideWithMargin(…, x, z)`처럼 m을 생략한 것은 통합본 함수에서도 m²=NaN → 거리 조건 무시 → m=0과 같다(간판 검사 줄은 자동 병합).
- 충돌 2(발코니 띠): A8의 `clr(xi, zi, dx, dz, nx, nz, 0.25)`를 사용(ep 6점 검사를 대체). clr 안의 좌표식 `xa + dx·t/m + nx·o`는 `ep()`와 부동소수점 결과가 달라 ep로 바꾸지 않음(A8 출력 보존).
- 차양 `aok`·`ay`는 자동 병합됨. `ay`의 세 heightAt만 map으로 같은 값 축약. clr 주석의 'd/3'은 실제 코드(0.1m)에 맞게 고침.
- 바이트 상쇄(출력 동일): grid25와 교차로 노드 표를 Map 대신 일반 객체로(정수 키 조회 전용 / "x,z" 문자열 키라 삽입 순 순회 유지 — 번들의 `/* @__PURE__ */ new Map` 주석과 get/set 제거, −34B), `free()` some 표기, 지형 인덱스 `idx.set`, 나무 크기·종류 식 정리, 교차로 반경 변수. 시도했다가 되돌림: insideWithMargin n 인자 제거(+2), 나무 높이 식(+3), 교차로 R의 map 표기(+1), 지형 인덱스 오프셋 직접 계산(+1).
