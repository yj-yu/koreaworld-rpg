# 오픈소스 전국 확장 로드맵

서울에서 시작해 전국 17개 시도의 지형, 도로, 건물이 하나의 세계로 이어져 있습니다. 서울 밖은 아직 기본 건물과 도로 위주라, 각 지역을 잘 아는 분들의 도움이 필요합니다.

## 모집 분야

| 분야 | 예시 | 넣는 곳 |
|---|---|---|
| 실제 건물 색과 간판 | 자주 가는 건물의 외벽 색, 1층 상호 | 게임 안 `오픈소스 (O)` 버튼, `contributions/buildings/` |
| 동네 명소 | 전통시장, 골목 명소 | `npm run contrib:new`, `contributions/places/` |
| 대학 캠퍼스 | 캠퍼스 건물과 길 | `public/zones/`, `scripts/import-campus-zones.mjs` |
| 랜드마크 3D 모델 | 지역 대표 건축물 | [에셋 기여 안내](CONTRIBUTING-ASSETS.md) |
| 시민 시뮬레이션 | 지역 인구, 생활 패턴 | `research/seoulsim/` |

## 좋은 첫 기여
1. 게임 안 `O` 버튼으로 내 동네 건물 색 제보하기
2. `npm run contrib:new`로 명소 JSON 파일 하나 추가하기
3. 우리 학교 캠퍼스를 `public/zones/`에 추가하기
