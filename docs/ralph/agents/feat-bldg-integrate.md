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
