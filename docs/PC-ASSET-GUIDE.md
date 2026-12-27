# 건물과 소품 제작 기준 / Building and prop art

[한국어](#한국어) | [English](#english) | [검사 / Checks](#checks)

## 한국어

### 한 원본에서 웹과 PC까지

신규 건물, 랜드마크와 중요한 소품은 가까이에서 관찰할 수 있는 최고 정밀도의 편집 원본부터 제작한다. 한 원본에서 웹과 휴대폰 공용 `base`, 설치판의 근거리 `detail`을 함께 뽑는다. 설계 원본, 절차 생성기, 고해상도 재질, 베이크 설정과 권리 기록을 보존한다. 기존 건물은 같은 ID로 보강한다. 웹 모델만 있는 건물과 기존 PC 전용 모델도 계속 지원한다.

| 단계 | 사람이 실제로 확인하는 기준 | 전달 위치 |
| --- | --- | --- |
| 원본 | 실루엣, 층수, 내외부 접점, 창틀 깊이, 난간 단면, 석재 이음매, 업무용 원본 UV와 재질을 보존한다. 반복은 인스턴스로 작성한다. | 별도 원본 저장소. 공개 가능한 생성기는 도구로 관리 |
| `base` | 보행과 주행 중 같은 건물임을 바로 알아본다. 지붕선, 입구, 보도 접점과 고유 표지를 남긴다. 작은 홈과 거칠기는 굽고 내부의 보이지 않는 면을 없앤다. | `public/<id>.glb` |
| `detail` | **현재 제작 우선순위. 시각 목표는 nycbike 이상**이다. 자전거에서 보는 높이로 지나갈 때 입구의 후퇴, 창과 벽 사이 깊이, 처마 밑, 실제 틈이 있는 난간, 간판의 두께와 빛, 차도와 보도 경계를 읽을 수 있어야 한다. | `out/pc/detail/<id>.glb` 또는 등록된 Unreal 정적 메시 |
| `ultra` | **후속 작업. 현존 최고 수준의 근접 표현을 넘어서는 것이 목표**다. 극근접 실루엣, 물리 기반 표면과 마모, 유리 뒤 공간, 시간과 날씨에 따른 재질을 검토한다. 현재 출시 조건에서 제외한다. | `out/pc/ultra/<id>.glb` 또는 등록된 Unreal 정적 메시 |

여기서 단계는 에셋 등급이다. 메뉴의 최고 화질이나 시네마틱을 선택한 것만으로 에셋 품질을 인증할 수 없다. nycbike는 비교 목표로만 사용한다. 승인된 비교 자료가 없으면 미확인으로 기록한다. 자체 제작하거나 사용 권한을 확인한 자료만 사용한다.

### 팀 간 인계

1. 모델 키는 `public/` 아래 경로에서 확장자를 뺀 값이다. 예를 들어 `models/heroes/63-building`이다. 모델 키, 지리상의 장소 ID, 배치 ID를 구분한다. 건물을 두 번 배치하지 않는다. 좌표, 충돌, 입구, 간판 문구, 조명 앵커, 상호작용과 저장은 공통 게임이 정한다.
2. GLB는 미터 단위 동쪽 X, 위 Y, 남쪽 Z다. 언리얼은 cm 단위 북쪽 X, 동쪽 Y, 위 Z다. 좌표 변환은 한 번만 한다. 기준점과 외곽 여섯 값은 원본과 각각 2 mm 이내로 맞춘다. 외곽 자동 검사를 통과해도 출입구, 지면, 간판과 피벗은 겹쳐서 확인한다.
3. 정적 GLB는 장면 하나, 삼각형, 유한한 정점 값으로 전달한다. 기본색, 법선, ORM의 RGB에 차례로 차폐, 거칠기, 금속성을 넣고 UV 변환은 미리 굽는다. 재질 수를 줄이고 공유 텍스처를 재사용한다. 리깅, 애니메이션, 유리와 반투명 재질은 대상 렌더러에서 별도 검증한다.
4. `tools/pc/variants.json`의 같은 키와 등급에 `baseSha256`, `license`, `credit`을 등록한다. 네이티브 Unreal 메시의 경우 [Art](../apps/unreal/README.md#art)에 따라 `Content/KOOP/Art`와 `tools/pc/unreal-variants.json`을 사용한다. Nanite 사용 여부는 해당 에셋과 대상 기기에서 측정한다. 자동 생성 폴더를 손으로 편집하지 않는다.
5. 원본과 선택 팩은 웹 배포, 서비스 워커, 첫 로딩, 전국 기본 다운로드와 저장에서 제외한다. PC 전용 모델은 설치판의 로컬 자산에서만 읽는다. 웹판은 PC 팩 요청이 0건이어야 한다.

### 끊김 없이 표시하는 기준

- 먼저 `base`를 그린다. 근거리에서 허용된 최고 등급부터 `ultra → detail → base` 순서로 유효한 모델을 선택한다. 현재 목표는 `detail`이다. 기존 호환 전환 예시는 접근 40/110 m, 이탈 47/120 m다. 큰 건물은 피벗 대신 외곽까지 거리와 화면 점유율을 본다.
- 파일 해시와 기준 모델이 맞고 디코딩과 GPU 준비가 끝난 뒤 한 번에 교체한다. 누락, 기준 변경, 파일 손상, 메모리 부족, 빠른 이동 또는 취소 시 기존 건물을 계속 표시한다. 늦게 끝난 요청이 떠난 지역이나 다른 인스턴스에 적용되면 안 된다.
- 그림자는 시점 회전 시 깜빡이거나 접지점이 바뀌면 실패다. 저사양은 동적 그림자를 끈 채 유지한다. 부하가 지속되면 추가 업로드와 표시 거리를 먼저 줄인다. GPU 병목에서만 장면 해상도를 낮추고 여유가 지속되면 천천히 복구한다. 등급이 경계에서 반복 전환되지 않아야 한다.
- [웹 규격](CONTRIBUTING-ASSETS.md)은 종류별로 지킨다. 일반 랜드마크의 상한은 60,000 삼각형, 1,536 KiB, 메시 8개, 최대 1,024 px 텍스처 4장이다. 소품은 5,000 삼각형, 256 KiB, 메시 3개, 최대 512 px 텍스처 2장이다. 예외와 최신 수치는 [검사 코드](../public/contribute/asset-checks.mjs)를 따른다.
- PC는 화면 전체의 [성능 예산](../CLAUDE.md)을 기준으로 심사한다. 60 fps에서 한 프레임은 약 16.7 ms다. 기준 PC의 목표는 p99 프레임 시간 16.6 ms 미만, 메인 스레드 8 ms 미만, 보이는 삼각형 400만 미만, 그리기 호출 220회 미만이다. GLB 크기와 GPU 상주량을 따로 기록한다. 장면 비용을 통과하는 범위에서 가까운 실루엣과 재질에 우선 투자한다.

## English

### One master for both clients

Author new buildings, landmarks and important props as editable high polygon masters. Keep source geometry, procedural inputs, UVs, high resolution materials, bake settings and rights together. Derive the common web and mobile `base` and the installed client's near `detail` from that master. Upgrade existing IDs in place. Keep existing PC art and support every base-only building.

| Tier | Acceptance at the intended viewing distance | Delivery |
| --- | --- | --- |
| Master | Preserve silhouette, floor count, recessed openings, trim, railing sections and masonry joints. Instance repeated parts. | Separate source storage |
| `base` | Keep the roofline, entrance, ground contact and identifying features readable in motion. Bake fine relief. Remove hidden faces. | `public/<id>.glb` |
| `detail` | **Current priority. Target at least nycbike visual quality** at cycling height. Look for recessed doors and glazing, soffits, open railings, dimensional signs, light spill and clear curb transitions. | `out/pc/detail/<id>.glb` or registered Unreal mesh |
| `ultra` | **Future work. Aim beyond today's best close-up detail** in silhouette, physical surfaces, wear, interior depth and response to time and weather. The current release does not depend on it. | `out/pc/ultra/<id>.glb` or registered Unreal mesh |

Art tiers are independent of graphics presets. Use nycbike only as a visual benchmark. Mark comparisons unverified without authorized reference material. Use original or licensed work.

### Handoff and runtime

1. Use the extensionless path relative to `public/`, for example `models/heroes/63-building`. Place IDs and placement IDs remain distinct. Keep the shared location, entrance, collision, lettering, lighting anchors, interactions and saves. Replace only the visual.
2. Convert east X, up Y, south Z in metres to Unreal north X, east Y, up Z in centimetres once. Match the pivot and each of six bounds within 2 mm. Overlay anchors, ground contact and entrances manually.
3. Deliver a single static scene with finite triangle data. Share material slots and textures. Bake UV transforms. Supply base colour, normal and packed occlusion, roughness and metallic in RGB. Test transparency, animation and skinning separately on the target renderer.
4. Register `baseSha256`, `license` and `credit` per key and tier in `tools/pc/variants.json`. Follow [Unreal art](../apps/unreal/README.md#art) for authored meshes in `Content/KOOP/Art` and `tools/pc/unreal-variants.json`. Measure Nanite on target hardware. Keep generated content reproducible.
5. Keep masters and optional art out of the web build, service worker, startup, national base download and saves. The browser makes zero PC pack requests. Installed clients show base immediately and prefer the best validated local tier allowed nearby. Usual approach thresholds are 40/110 m with exit at 47/120 m. For large buildings consider projected size and distance to bounds.
6. Swap after verification, decode and GPU preparation. Keep the current visual on missing, obsolete or damaged art, cancellation, fast motion or memory pressure. Discard late results after leaving the area. Check camera rotation for flickering, shadow contact and repeated changes at tier boundaries. Keep dynamic shadows off on Low. Shed extra uploads and reach first. Scale world resolution only under GPU pressure. Recover gradually.
7. Apply the [web validator](../public/contribute/asset-checks.mjs) to base. For desktop use the [whole scene budgets](../CLAUDE.md). Target under 16.6 ms p99 at 60 fps, under 8 ms on the main thread, fewer than 4 million visible triangles and fewer than 220 draws on reference hardware. Measure GPU residency separately from file bytes.

## Checks

```sh
node tools/pc/catalog.mjs
id=models/heroes/63-building
node scripts/validate-assets.mjs --file "public/$id.glb" --kind landmark
node tools/pc/convert.mjs pc "$id" detail
node tests/pc-compat.mjs
```

- `out/pc/catalog.json`에서 실제로 선택한 등급을 확인한다. `detail` 요청이 `base`로 돌아간 경우를 고정밀 모델 통과로 세지 않는다. [웹 후보 변환기](CLIENTS.md#models)는 단색 불투명 정적 소품에 한정된다.
- Inspect the catalog and staged provenance for the tier actually selected. A fallback is a compatibility pass only. The [web candidate converter](CLIENTS.md#models) handles opaque solid-colour static props only.

### PR 인계표 / Review record

| 제출 / Item | 기록 / Evidence |
| --- | --- |
| ID와 권리 / ID and rights | 모델, 장소, 배치 ID, 원본 버전, 기본 해시, 등급, 출처, 라이선스, 생성 명령 / Keys, master revision, base digest, tier, credit, rights, build command |
| 비용 / Cost | 등급별 삼각형, 재질, 드로 호출, 파일 크기, 상주 메모리 최고치 / Per-tier triangles, materials, draws, file bytes, peak residency |
| 시각 / Visual | 같은 위치, 날씨, 시간, 카메라. 도보, 자전거, 30 m/s 주행, 좌우 회전, 낮과 밤 / Matched walk, cycling, 30 m/s drive, camera orbit, day and night |
| 성능 / Timing | 기기, 해상도, 렌더러, 첫 진입과 재방문, p50/p95/p99, 최장 멈춤, 비교 자료 / Device, resolution, backend, cold and warm runs, percentiles, longest stall and reference |
| 복구 / Recovery | 기본만, 정상 팩, 누락, 손상, 오래된 팩, 순간 이동, 저사양과 웹 요청 수 / Base only, valid, missing, corrupt, stale, teleport, Low and web network capture |

실행하지 않은 기기와 미확인 비교는 명시한다. 프레임 또는 시각 기준 미달 시 해당 등급의 기본 활성화를 보류한다.

List untested targets and unverified comparisons. Keep the tier opt-in until both visual and timing checks pass.
