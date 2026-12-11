## 요약 (Summary)
<!-- 어떤 동네 명소,건물색,캠퍼스,기능을 추가하거나 수정했는지 간단히 적어 주세요. -->

## 기여 트랙 (Contribution Track)
- [ ] **Track 1/2, 월드 데이터 기여** (`contributions/{places,buildings}/<id>.json` + `npm run contrib:build`)
- [ ] **Track 3, 대학 캠퍼스 / 3D GLB 특화 구역** (`contributions/zones/<id>.json` + `public/zones/`)
- [ ] **Asset, 3D model or texture** (`contributions/assets/<id>.json` + file under `public/`, see `docs/CONTRIBUTING-ASSETS.md`)
- [ ] **Track 4, 코어 엔진 / 히어로 랜드마크 / AI 시민 / UI 코드** (`src/`, `scripts/`, `tests/`)
- [ ] **문서 / CI / 개발자 도구 개선**

## 위치 또는 스크린샷 (Location / Screenshot)
<!-- 해당 위치의 위경도(예: 36.3277, 127.4273) 또는 인게임 스크린샷을 첨부해 주시면 리뷰가 훨씬 빨라집니다! -->

## 체크리스트 (Pre-PR Checklist)
- [ ] `npm run contrib:check` 통과 (`contributions/` ↔ `public/data/community.json` 동기화 및 안전성 검증)
- [ ] `npm run perf:quick` 통과 (`bootJS < 300 KB`, `totalJS < 400 KB`, `worker < 15.5 KB`)
- [ ] 외부 에셋/데이터 포함 시 라이선스(`MIT` / `CC0-1.0` / `CC-BY-4.0` / `ODbL-1.0`)가 호환되며 개인정보가 포함되지 않음을 확인했습니다.

## Assets only (에셋 PR만)
- [ ] `npm run assets:check` passes (meters, +Y up, base on y = 0, within budget)
- [ ] License is CC0-1.0, CC-BY-4.0 or MIT, with `ownWork` or `sourceUrl` (and `attribution` for CC BY)
- [ ] No logos, brand names, trade dress, copied models, traced map imagery, faces or plates
- [ ] Day and night screenshots from the upload page (`/contribute/`) attached
