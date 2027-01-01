# 향토유산 보존 현장 시즌

## 목적

기존 향토유산 수첩에서 등록 자료를 확인한 뒤 게임 안에서만 쓰는 가상 보존 현장을 계획한다. 실제 문화재 보수 지시나 현장 안전 판단을 대신하지 않는다.

## 플레이 흐름

1. 향토유산 수첩에서 보존 현장 시즌을 연다.
2. 시군구 향토유산 중 한 곳 이상과 계절, 접근성 모드를 고른다.
3. 사진, 관리인 기록, 방문자 제보를 확인해 네 가지 문제를 조사한다.
4. 기록과 안전 차단을 먼저 놓고 배수, 지붕, 안내판, 경사로 보수 순서를 계획한다.
5. 여러 현장을 잇는 경로의 거리와 예상 일수, 접근 불가 현장을 확인한다.
6. 여러 현장을 계절 캠페인으로 묶어 예산과 순회 일정을 확인한다.
7. 캠페인 계획을 저장하고 다른 장치의 최신 계획과 병합한다.
8. 기록관, 안전요원, 배수팀, 목공팀, 접근성팀을 현장에 배치한다.
9. 집중호우, 폭염, 낙엽과 눈, 한파 사건을 준비하거나 복구한다.
10. 문제별 증거 연결을 확인하고 잘못된 선택은 되감는다.
11. 사건별 준비 또는 지연을 선택해 계절 계획을 조정한다.
12. 점검 결과와 선택한 보수 순서를 보고서 미리 보기로 확인한다.
13. 예산을 넘지 않는지 확인하고 계절 보고서를 저장한다.
14. 닫았다가 다시 열어 같은 현장과 진행 상황을 복구한다.

## 현실성 경계

등록 자료는 공공 등록 목록을 가리키는 기준점이고, 보수 비용과 사례는 플레이용 모델이다. 게임은 실제 출입 가능 여부, 구조 안전성 또는 문화재 보수 방법을 판단하지 않는다. 접근성 경로는 게임의 이동 모델이며 현지 안내를 대체하지 않는다.

## 저장 호환

저장 버전 1은 버전 2로 읽을 때 기존 미래 필드를 보존한다. 여러 기기에서 진행한 같은 현장은 updatedAt이 최신인 기록을 우선하며 서로 다른 현장은 모두 남긴다.

## 검증

- node tests/local-heritage-steward.mjs
- node tests/local-heritage-steward-save.mjs
- node tests/local-heritage-steward-route.mjs
- node tests/local-heritage-steward-merge.mjs
- node tests/local-heritage-steward-ui.mjs
- node tests/local-heritage-steward-report.mjs
- node tests/local-heritage-steward-campaign.mjs
- node tests/local-heritage-steward-campaign-save.mjs
- node tests/local-heritage-steward-resources.mjs
- node tests/local-heritage-steward-events.mjs
- node tests/local-heritage-steward-evidence.mjs
- node scripts/i18n-extract.mjs --missing
- node tests/i18n-coverage.mjs
- npm run perf:quick

Cost: none. 모든 계산과 UI는 기존 모듈을 동적으로 불러오며 3D 장면과 프레임 루프를 바꾸지 않는다.
