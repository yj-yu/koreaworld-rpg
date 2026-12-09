# Copy-First 자산 이식 기록 (`docs/COPY-FIRST.md`)

`CLAUDE.md` 및 `.claude/skills/add-city-rpg/SKILL.md`의 **Copy-First 원칙**에 따라 외부 저장소에서 검증된 에셋,스킬,모듈을 재사용한 내역과 출처 SHA,라이선스,적응 사항을 기록합니다.

| 대상 모듈 / 폴더 | 출처 저장소 | 출처 커밋 SHA | 라이선스 | 적응 사항 |
|---|---|---|---|---|
| `.claude/skills/real-world-reconstruction/`, `.claude/skills/add-city-rpg/` | `yj-yu/world-rpg-template` (원본: `lastdefiance20/real-world-reconstruction-skill`) | `112721c` (이식 시점) | MIT | 서울 25구 스트리밍,한글 상가,S-Map 규칙 확장 |
| `src/zones.js` (`mergeByMaterial`, `fixCutout`, `cardToTree`) | `yj-yu/city` (`src/snu.js`) | `23c181f` | 프로젝트 동일 | 범용 근접 GLB 스트리밍 매니저로 추상화 |
| `src/fleet/specs.js`, `models.js`, `police-model.js`, `roadster.js`, `details.js` | `yj-yu/gwanak-rpg` (`fleet-specs.js`, `fleet-models.js`, `fleet-police-model.js`, `fleet-roadster.js`, `fleet-details.js`) | `f1ef1c1279b69762f1bd2ad1b1f91867cdb7c111` | 프로젝트 동일 | ES 모듈화, `+Z`→`-Z` 진행 방향 정합, `castShadow` 최적화(차체 단일 그림자), Zero-Leak `dispose()`,템플릿 캐시 통합, 경비행기(`cessna`),헬기(`heli`),낙하산(`aircraft.js`) 확장 |
| `public/avatar-assets/*`, `src/avatar/index.js` | `yj-yu/univ-rpg-template` (`avatar-assets/`, `campus-avatar.js`, 원본 Quaternius Ultimate Modular Characters) | `216a896b177a0ddeb0066be68bc7038fb152e438` | CC0-1.0 (에셋) / MIT (로더) | 동적 지연 import(`avatar` 청크 분리), Zero-GC/단일 Draw Call 얼굴 병합(`faceGroup` 1 DC), `Skeleton.dispose()` 무누수 스왑, 라이브 카메라 포커스 커스터마이징 UI 및 `univ.passport.v1` Look 인코딩 호환 |
| `src/traffic/index.js` | `yj-yu/gwanak-rpg` (`fleet-models.js` `parkedGeometry` via `src/fleet/models.js`) | `f1ef1c1279b69762f1bd2ad1b1f91867cdb7c111` | 프로젝트 동일 | 서울 간선(파랑),지선(초록) 시내버스 정점색 리버리 변환, 해치 택시,세단,SUV 및 교차로 신호등 7 `InstancedMesh` 배치, 도로 그래프,신호 정지선,정류장 배차 및 `B`키 탑승 연동 |
