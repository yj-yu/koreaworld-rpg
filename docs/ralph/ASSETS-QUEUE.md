# Seoul World RPG 3D 에셋 · 랜드마크 자율 확장 큐 (`ASSETS-QUEUE`)

표기: `[ ]` 대기 · `[~]` 진행 중 · `[x]` 완료 · `[!]` 블로커(사유 기재)

이 파일은 로컬 Herdr(Claude Code + Codex) 3D 에셋 자동 루프(`scripts/local-3d-loop.ps1`)가 사용하는 전용 백로그입니다.
클라우드 T20 청크/DEM 감사 루프(`docs/ralph/TASKS.md`)와 파일 충돌을 피하기 위해 **랜드마크 히어로 모델(`src/landmarks/`), CC0 PBR 텍스처(`public/textures/`), CC0 3D 소품(`public/models/`), 출처 문서(`docs/ASSETS.md`)** 범위에 집중합니다.

---

## 절대 규칙 (매 회차 필수 준수)
1. **1회차 1작업 & 중복 작업 절대 금지**:
   - 아래 `[ ]` 항목 중 최상위 1건만 완결합니다.
   - 착수 전 반드시 `src/districts.js`(`SEOUL_HERO_LANDMARKS`), `src/landmarks/index.js`, `src/zones.js`, `docs/ASSETS.md`를 조회해 **동일 ID 또는 반경 150m 이내 기구축 랜드마크·캠퍼스·텍스처가 이미 있으면 새로 만들지 않습니다.**
   - 이미 688,466동 V-World/Overture 실측 청크가 있으므로 일반 건물을 개별 수작업하지 않고, **상징 랜드마크 · 공유 PBR · 인스턴싱 소품**만 확장합니다.
   - 새 히어로 랜드마크 추가 시 반드시 `src/districts.js`의 `SEOUL_HERO_LANDMARKS`에도 등록하고, 기존 일반 청크 건물과 겹치면 `node scripts/audit-conflicts.mjs --fix`로 겹침을 정리합니다.
2. **성능 예산 엄수 (`CLAUDE.md` §3)**:
   - Draw Calls: 데스크톱 `< 220`, 모바일 `< 120` (기존 7-PBR-버킷 공유 `src/landmarks/index.js` 또는 `InstancedMesh` 사용)
   - 초기 코어 + 첫 3×3 청크 전송량 `< 8 MB`, JS 번들 gzip 증가 최소화 (지연 로딩 유지)
   - 모든 신규 지오메트리/머티리얼/텍스처는 해제 경로(`dispose()`)에 연결해 메모리 누수 `0`
   - 건물·도로·캠퍼스 겹침 `0건` (`node scripts/audit-conflicts.mjs`)
3. **CC0 / 라이선스 · 출처 보존**:
   - 외부 텍스처·GLB는 검증된 CC0 소스(Poly Haven, KayKit, Kenney, Quaternius 등 — `world-rpg-template/docs/OPEN-ASSET-SOURCES.md` 참조)만 사용.
   - 추가한 모든 외부 파일은 `docs/ASSETS.md`에 **원본 URL · 라이선스 · 포맷/용량 · SHA-256(앞 12자)**을 반드시 등재.
   - `.glb` 최적화 시 `devDependencies`에 설치된 `gltfpack` 또는 `@gltf-transform/cli`를 우선 활용.
   - S-Map / 카카오 로드뷰 / 네이버 거리뷰는 눈 대조 참조 전용(무단 스크래핑·타일 저장 금지).
4. **지반·좌표 실측 기준**:
   - 새 랜드마크는 실제 WGS84 좌표(`lat`, `lon`), 실제 높이(m), `heightAt()` 지반 밀착(공중 부양/땅 파묻힘 금지), `LM_TREE_CLEAR` 광장 수목 배제 및 S-Map Cutaway/TOD 야간 조명을 연동.
5. **검증 게이트**:
   - `npm run build`
   - `node scripts/audit-conflicts.mjs`
   - `npm run perf`
   - 전부 통과 후 이 파일의 완료 항목을 `[x]`로 바꾸고 하단 `진행 로그`에 1줄 추가.

## 기구축 3D 자산 레지스트리 (중복 제작 금지 — `public/data/world-static.json` 기준 46거점)
- **히어로 랜드마크 39모델 / 46거점 (`src/landmarks/heroes/*.js` · `public/data/world-static.json`)**: `lotte-tower`, `namsan-tower`, `63-building`, `ifc-parc1`, `parc1`, `gwanghwamun`, `ddp`, `seoul-station`, `assembly`, `city-hall`, `sac`, `coex`, `jamsil-stadium`, `sebit`, `worldcup`, `cheongwadae`, `sungnyemun`, `heunginjimun`, `dokripmun`, `gocheok-dome`, `peace-gate`, `botanic-greenhouse`, `dream-forest-tower`, `hyperion`, `myeongdong-cathedral`, `daehanmun`, `seokjojeon`, `cgp-gate`, `seoul-forest`, `national-museum`, `bosingak`, `war-memorial`, `changdeokgung-donhwamun`, `changdeokgung`, `kspo-dome`, `nodeul-island`, `dmc-mbc`, `tower-palace`, `seongsu-towers`, `eunpyeong-hanok`, `gangnam-stn`, `hongdae`
- **특화 대학 캠퍼스 4곳 (`src/zones.js` · `public/zones/`)**: 서울대(`snu` / `gwanak-rpg`), 서울과기대(`seoultech` / `seoultech-rpg`), 서울시립대(`uos` / `UOS-rpg`), 한체대(`knsu` / `knsu-rpg`)
- **공용 3D 인프라**: 한강 27교량·야간조명(`src/hanriver.js`), 지하철 50역 캐노피·승강장(`src/subway.js`), 한양도성 타임머신 홀로그램 성문(`src/quests/index.js`), 아바타 84파츠(`src/avatar/index.js`), Blender GLB 거리/공원/따릉이/수목 소품(`src/props/`), Poly Haven PBR 17장(`docs/ASSETS.md`)
- **중요 계약 (JS-DIET 이후)**: 새 히어로 랜드마크는 반드시 `src/landmarks/heroes/<id>.js` 지연 청크 모듈로 분리하고, 메타데이터는 `public/data/world-static.json`의 `heroLandmarks`에 등록한다.

---

## Phase 1 — 서울 랜드마크 Tier 2 히어로 모델 확장 (완료)
> 기존 Top 15 + Tier 2(A01~A10) 28개 히어로 모델 구축 완료.

- [x] **A01** **숭례문(남대문, 중구 `37.55998, 126.97530`) & 흥인지문(동대문, 종로구 `37.571153, 127.009639`)** — 홍예문 보행 통과, 석축 기단 + 2층 우진각/팔작 기와지붕 + 야간 경관조명 (`far: false`)
- [x] **A02** **독립문 (서대문구 현저동 `37.57242, 126.95957`)** — 화강석 개선문 아치 보행 통과, 현판·태극기 장식, 독립공원 광장 정합 (`far: false`)
- [x] **A03** **고척스카이돔 (구로구 고척동 `37.49818, 126.86712`)** — 은빛 비대칭 타원 돔 지붕 + 외벽 루버 + 야간 LED 띠 + 원거리 스카이라인 LOD (`far: true`)
- [x] **A04** **올림픽공원 세계평화의문 (송파구 방이동 `37.51867, 127.11572`)** — 양날개 경사 단청 처마 + 중앙 보행 통과 광장 + 평화의 성화대 야간 발광 (`far: false`)
- [x] **A05** **서울식물원 온실 (강서구 마곡동 `37.56945, 126.83513`)** — 오목 접시형 대형 유리 온실 + 방사형 금속 리브 트러스 + 야간 온실 내부 발광 (`far: false`)
- [x] **A06** **북서울꿈의숲 전망대 (강북구 번동 `37.62047, 127.04145`)** — 사선 캔틸레버 전망타워 + 경사 엘리베이터 매스 + 유리 파사드 (`far: true`) — (원본 31ffe461 → SENTINEL-08 `src/landmarks/heroes/dream-forest.js` 지연 청크 1.5KB gzip로 포팅, feat/a06-port)
- [x] **A07** **목동 현대하이페리온 101~103동 (양천구 목동 `37.52766, 126.87505`)** — 서남권 대표 69층(256m) 3동 초고층 타워군 스카이라인 LOD (`far: true`)
- [x] **A08** **명동성당 (중구 명동 `37.56327, 126.98731`)** — 고딕 적벽돌 종탑 첨탑(45m) + 스테인드글라스 장미창 야간 발광 (`far: false`)
- [x] **A09** **덕수궁 대한문 · 석조전 (중구 정동 `37.56580, 126.97514`)** — 전통 정문 + 신고전주의 이오니아 열주 파사드 + 분수 정원 축선 (`far: false`)
- [x] **A10** **어린이대공원 정문 아치 (광진구 능동 `37.54994, 127.07855`) & 서울숲 거울연못·보행교 (성동구 `37.54438, 127.03744`)** — 공원 진입 상징 조형 (`far: false`)

---

## Phase 2 — CC0 오픈소스 PBR · 거리/공원 소품 확장 (REALISM 통합 완료)
- [x] **A11** **Poly Haven CC0 추가 PBR 맵 (기와/화강석/수피)** — **REALISM R01로 구현 완료**
- [x] **A12** **서울 보도 소품 CC0 인스턴싱 팩** — **REALISM R02/R03/R04로 구현 완료**
- [x] **A13** **공원 조경 소품 & 따릉이 거치대** — **REALISM R05/R06으로 구현 완료**
- [x] **A14** **전체 신규 3D 에셋·랜드마크 주간/노을/야간 `__game.shot()` 시각 회귀 + `dispose()` 메모리 누수 최종 감사** (`tests/asset-audit.mjs` + `src/landmarks/index.js` LRU VRAM 회수 통합 완료)

---

## Phase 3 — 서울 랜드마크 Tier 3 히어로 모델 확장 (`src/landmarks/heroes/<id>.js` 지연 청크 · `public/data/world-static.json`)
> 각 항목은 기존 35거점과 150m 이상 이격된 신규 랜드마크. `heroes/<id>.js` 독립 파일로 구현해 다중 로컬 서버 병렬 작업 시 파일 충돌 최소화.

- [x] **A15** **국립중앙박물관 (용산구 용산동6가 `37.52398, 126.98047`)** — 거대 화강석 수평 매스 + 열린마당 통경축 보행 통과 + 거울못 수면 반사 + 청자정 + 야간 열주 조명 (`far: true`, 지연 청크 `1.68 KB` gzip)
- [x] **A16** **전쟁기념관 (용산구 용산동1가 `37.53655, 126.97714`)** — 좌우 반원형 회랑 열주 + 평화의 광장 + 6·25 상징 조형탑 + 야간 투광 (`far: false`, 지연 청크 `1.87 KB` gzip)
- [x] **A17** **창덕궁 돈화문 · 인정전 (종로구 와룡동 `37.577858, 126.989937` / `37.579456, 126.991079`)** — 2층 목조 정문(보행 통과) + 2단 월대 위 중층 팔작지붕 정전 + 전통 처마 야간 조명 (`far: false`, 지연 청크 `2.13 KB` gzip)
- [x] **A18** **보신각 (종로구 관철동 `37.569787, 126.983679`)** — 종로 사거리 중층 목조 종루 + 보신각종 + 기단 계단 + 야간 황금빛 경관조명 (`far: false`, 지연 청크 `1.43 KB` gzip)
- [x] **A19** **올림픽체조경기장 KSPO DOME (송파구 방이동 `37.519232, 127.127415`)** — 반투명 백색 PTFE 케이블 서스펜션 돔(4단 동심 텐션링·16본 방사형 케이블 리브) + 외주 워렌 강철 트러스 링·24쌍 경사 V-스트럿 + 원형 콘코스 기단·8방향 계단 + 야간 한·난색 링 LED (`far: true`, 지연 청크 `1.49 KB` gzip)
- [x] **A20** **상암 DMC 누리꿈스퀘어 · MBC 신사옥 (마포구 상암동 `37.581053, 126.890440`)** — 쌍둥이 디지털미디어 유리 방송타워 + 상부 워렌트러스 스카이브리지 + 경사 유리 아트리움 로비 + 옥상 송신탑·위성안테나 + 야간 시안/백색 미디어 파사드 LED (`far: true`, 4버킷 공유 + Far 1-call, 지연 청크 `1.00 KB` gzip)
- [x] **A21** **도곡 타워팰리스 3차 G동 (강남구 도곡동 `37.487134, 127.052866`)** — 69층(264m) 3날개 Y형 트레포일 초고층 주거 타워 + 4단 테이퍼 계단식 크라운 테라스 + 수직 메탈 챔퍼 핀 + 화강석 포디움 광장 + 야간 창호·크라운 업라이팅·항공 장애등 (`far: true`, 4버킷 공유 + Far 1-call, 지연 청크 `0.76 KB` gzip)
- [x] **A22** **노들섬 복합문화공간 (용산구 이촌동 `37.518141, 126.958036`)** — 한강대교 서측 56.2m 이격 무간섭 배치 · 적벽돌·시더목재 단차 파빌리온(라이브하우스·노들서가) + 중앙 개방 통경광장·스카이브리지 + HDEM 추종 노들마당 잔디 원형극장·목재 테라스 + 북·서안 수변 보드워크 난간·야간 산책등 (`far: false`, 지연 청크 `1.99 KB` gzip)
- [x] **A23** **성수 아크로서울포레스트 · 갤러리아포레 (성동구 성수동1가 `37.54463, 127.04372`)** — 서울숲 북측(`seoul-forest` 554.8m 이격) 49F/199m 아크로 쌍둥이 주거타워 + 33F/152m 디타워 + 아트센터 포디움 + 45F/170m 갤러리아포레 쌍둥이 샴페인/스톤 타워 (`far: true`, 4버킷 공유 + Far 1-call, 지연 청크 `1.09 KB` gzip)
- [x] **A24** **은평한옥마을 삼각산금암미술관 · 진관사 일주문 (은평구 진관동 `37.64102, 126.93836`)** — 북한산 자락 HDEM 경사(-2.4..+2.5m) 정합 화강석 기단(-3.8m 스커트) + 2층 전통 한옥 미술관 누각·별채·담장 + 중앙 보행 통과 진관사 일주문 + 야간 처마·석등 조명 (`far: false`, 5버킷 공유, 지연 청크 `1.05 KB` gzip)

---

## Phase 4 — Zero-JS GLB 히어로 파이프라인 & 서울 Tier 4 랜드마크 (`A25` ~ `A34`)
> **중요 예산 주의 (`2026-12-09` JS-DIET-8 이후 실측):** JS `heroes` 38청크 **`37.2 / 40.0 KB`**, `totalJS` **`394.8 / 400 KB`**. `A25`에서 공용 GLB 히어로 로더를 열어두면, 이후 모든 로컬 Blender 서버가 **`public/models/heroes/<id>.glb` (`gltfpack -cc`) + `landmarks-meta.json` 메타 등록만으로 `+0 B JS`** 무제한 극사실 랜드마크를 추가할 수 있다.

- [ ] **A25** **[선결 아키텍처] 공용 Zero-JS GLB 히어로 랜드마크 로더 (`src/landmarks/index.js` + `public/data/landmarks-meta.json`)** — `glb: "models/heroes/<id>.glb"` 필드가 있는 랜드마크를 근접 시 `GLTFLoader`+`MeshoptDecoder`로 지연 로드, HDEM `heightAt()` 지반 동기화, Cutaway/TOD 야간 발광(`_emissive` 머티리얼/노드), A14 LRU `dispose()` 회수 연동 (`<= +0.6 KB` gz JS 1회 투자로 이후 랜드마크 `+0 B JS`)
- [ ] **A26** **경희궁 흥화문 · 숭정전 (종로구 신문로2가 `37.57128, 126.96821`)** — 5대 궁궐 완결(1/2), Blender GLB(`models/heroes/gyeonghuigung.glb`) + 보행 통과 정문·월대 (`far: false`)
- [ ] **A27** **창경궁 홍화문 · 명정전 (종로구 와룡동 `37.57885, 126.99518`)** — 5대 궁궐 완결(2/2), `changdeokgung`과 380m+ 이격, Blender GLB + 야간 처마 조명 (`far: false`)
- [ ] **A28** **종묘 정전 (종로구 훈정동 `37.57463, 126.99416`)** — UNESCO 101m 수평 장대 목조 정전 + 박석 월대, Blender GLB (`far: false`)
- [ ] **A29** **서울로 7017 공중보행로 (중구 회현동~만리동 `37.55678, 126.97360`)** — 구 서울역 고가 공중정원·원형 콘크리트 화분·야간 블루 LED 띠 (`seoul-station` 동측~회현역 축선 정합, Blender GLB)
- [ ] **A30** **여의도 FKI 타워 (전경련회관, 영등포구 여의도동 `37.52223, 126.91972`)** — 245m 태양광 사선 유리 파사드 (`far: true`, IFC와 580m+ 이격, Blender GLB + Far 스카이라인)
- [ ] **A31** **테헤란로 강남파이낸스센터 GFC · 포스코센터 (강남구 `37.50002, 127.03657` / `37.50569, 127.05586`)** — 테헤란로 쌍벽 초고층 오피스 (`far: true`, 강남역/코엑스와 700m+ 이격, Blender GLB)
- [ ] **A32** **서초 대법원 본관 (서초구 서초동 `37.49246, 127.00527`)** — 화강석 대칭 열주·중앙 포티코 법조타운 랜드마크 (`far: false`, `sac`와 1.5km 이격, Blender GLB)
- [ ] **A33** **서울아산병원 동·서관 복합타워 (송파구 풍납동 `37.52665, 127.10820`)** — 한강 남단 대형 의료복합 스카이라인 (`far: true`, 롯데타워와 1.6km 이격, Blender GLB)
- [ ] **A34** **김포국제공항 국내선·국제선 청사 & 관제탑 (강서구 방화동 `37.55866, 126.80312`)** — 서울 서부 항공 거점 + 관제탑 야간 항공 비콘 (`far: true`, 서울식물원과 3km 이격, Blender GLB)

---

## 진행 로그 (최신이 위)
- 2026-12-09 | JS-DIET-8 + A23·A24 (**24/24 = 100% 완결**) | **JS-DIET-8 히어로 감량**: 기존 대형 히어로 12종(13빌더)의 순수 좌표/박스/링/호안 스펙을 `public/data/landmarks-meta.json` 및 `src/landmarks/index.js` 공용 헬퍼(`run`/`boxes`/`col`/`poolRim`/`flatPoly`)로 무손실 이관(13/13 빌더 Float32 지오메트리 SHA-256 100% 비트 일치 검증) → `heroes 36청크 38.8→35.1 KB (-3.7 KB gzip)`, `bootJS 210.2 KB (+0 B)` 유지 · **Tier 3 최종 2건 완결**: **A23 성수 아크로서울포레스트 · 갤러리아포레**(`src/landmarks/heroes/seongsu-towers.js`, `1.09 KB` gzip, 4버킷 `stone/glass/metal/glow` + Far 1-call 5타워 실루엣, Near 2.3km, `seoul-forest` 554.8m 이격, OSM `c_11_4 #398/#403/#404/#405` 외곽·방위 `ry=-0.355`/`-0.709` 정합 · 아크로 쌍둥이 49F/199m·디타워 33F/152m·아트센터·갤러리아포레 쌍둥이 45F/170m + 복층 유리 포디움 + 야간 주거/오피스/크라운·항공등, HDEM `19.42m`/`19.37m`, 중앙 광장 `13m`/서울숲2길 `15m` 개방), **A24 은평한옥마을 삼각산금암미술관 · 진관사 일주문**(`src/landmarks/heroes/eunpyeong-hanok.js`, `1.05 KB` gzip, 5버킷 `stone/heritage/glass/glow/dark`, Near 1.1km, OSM `c_-7_-17 #75`·`c_-8_-17 #25` 방위 `ry=-0.635` 정합 · 북한산 경사 추종 화강석 기단(-3.8m 스커트)·2층 한옥 누각·동측 별채·기와 담장·보행 통과 진관사 일주문(중앙 통로 여유 `2.0m`, 중정 `3.0m`, 좌우 기둥·본관 차단)·야간 처마/석등 조명, HDEM `66.88m`/`66.90m`) · `world-static.json`+`landmark-tree-clear.json`+`landmarks-meta.json` 등록 후 `audit-conflicts --fix`로 정확히 3청크 6동(`c_11_4 #398/#403/#404/#405`, `c_-7_-17 #75`, `c_-8_-17 #25`) + 고아 간판 1건만 제거(부수 제거 0) 및 `arch-inst`(3청크)/`arch-map`/`building-archetypes.json` 외과적 동기화 · 최종 번들: `heroes 38청크 = 37.2/40.0 KB`, `landmark core = 14.5/20.0 KB`, `bootJS = 210.2 KB (+0 B)`, `worker = 15.0 KB`, `totalJS = 394.8/400.0 KB` · `perf:quick`·`data-contracts`·`arch-residual-models`·`worker-geometry-check`·`regress-seoul-data`·`audit-conflicts`(충돌 0건) ALL PASS · 헤드리스 Chromium 4컷 육안 검수 완료(DC `95~106 < 150`, `groundDelta 0.000m`, 오류 `0`, 2회 LRU `clearNear`/재조립 GPU 누수 `0` `[4,4,4]`/`[5,5,5]`) · 외부 에셋 0
- 2026-12-09 | A20·A21 | Tier 3 서울 스카이라인 히어로 2건 초경량 지연 청크 구축(2건 합계 `1.76 KB` gzip, `heroes 36청크 = 38.8/40.0 KB`, `bootJS 209.8 KB(+0 B)`, `totalJS 393.1/400 KB`): **A20 상암 DMC 누리꿈스퀘어 · MBC 신사옥**(`src/landmarks/heroes/dmc-mbc.js`, `1.00 KB` gzip, 4버킷 `stone/glass/metal/glow` + `landmarks-meta.json` Far 1-call, Near 1.9km, OSM `c_-16_-4 #84` 중심 `37.581053,126.890440` · 성암로 축 `ry=-0.6751` · 쌍둥이 디지털미디어 유리 방송타워·상부 워렌트러스 스카이브리지·3단 경사 유리 아트리움·옥상 송신탑/위성접시·야간 시안/백색 미디어 파사드 LED, HDEM `11.48m`/`11.504m`, 광장 push `0.00m`/타워 `18.51m` 차단), **A21 도곡 타워팰리스 3차 G동**(`src/landmarks/heroes/tower-palace.js`, `0.76 KB` gzip, 4버킷 `stone/glass/metal/glow` + `landmarks-meta.json` Far 1-call, Near 2.3km, OSM `c_13_17 #35` 3날개 Y형 중심 `37.487134,127.052866` · 120° 대칭 `a0=-0.895` · 69층 264m 4단 테이퍼 계단식 크라운·수직 메탈 챔퍼 핀·피난층 루버·화강석 포디움 광장·야간 주거 창호·샴페인 골드 크라운 랜턴/업라이팅·적색 항공 장애등, HDEM `9.64m`/`9.645m`, 광장 베이 push `0.00m`/날개 `8.97m` 차단) · `world-static.json`+`landmark-tree-clear.json`+`landmarks-meta.json`(`meta`+`specs`+`farShapes`) 등록 및 `audit-conflicts --fix`로 정확히 2동(`c_-16_-4 #84`, `c_13_17 #35`)만 제거(부수 제거 0·고아 간판 0) 및 `arch-inst`/`arch-map` 동기화 · `perf:quick`·`data-contracts`·`arch-residual-models`·`worker-geometry-check`·`audit-conflicts`(충돌 0건) ALL PASS · 헤드리스 Chromium 4컷 육안 검수 완료(DC `98~130 < 150`, `groundDelta 0.000m`, 오류 `0`, 2회 `clearNear`/재조립 GPU 누수 `0` `[4,4,4]`) · 외부 에셋 0
- 2026-12-09 | A19·A22 | Tier 3 히어로 랜드마크 2건 지연 청크 구축: **A19 올림픽체조경기장 KSPO DOME**(`src/landmarks/heroes/kspo-dome.js`, `1.49 KB` gzip, 5버킷 `stone/glass/metal/accent/glow` + Far 1-call, Near 1.8km, OSM `c_26_10 #3` 32각 원형 중심 `37.519232,127.127415` · 4단 동심 텐션링 백색 PTFE 케이블 돔·16본 방사 케이블 리브+중앙 오큘러스 랜턴+외주 워렌 트러스 링·24쌍 경사 V-스트럿+360° 유리 포이어+원형 콘코스 기단·8방향 계단·단차 소맷돌+야간 한·난색 링/방사 LED, HDEM `17.40m`, 외곽 보행 push `0.00m` / 본체 `1.41m` 차단), **A22 노들섬 복합문화공간**(`src/landmarks/heroes/nodeul-island.js`, `1.99 KB` gzip, 5버킷 `accent/stone/glass/metal/glow`, Near 1.3km, OSM `c_-4_10 #8` 면적 중심 `37.518141,126.958036` · 방위 `ry=-0.4593` 한강대교 직교 · 한강대교 최소 이격 `56.19m` 무간섭 · 동측 라이브하우스·서측 노들서가 적벽돌/목재 단차 파빌리온+중앙 개방 통경광장·스카이브리지+HDEM 추종 노들마당 잔디 원형극장·목재 테라스·야외 스테이지+북·서측 한강 수변 보드워크 난간(남산·63빌딩 조망)+야간 산책로·처마 난색 조명, HDEM `8.78m`, 광장·잔디·보드워크 push `0.00m` / 동·서관 `1.41m` 차단) · `world-static.json`+`landmark-tree-clear.json` 등록 및 `audit-conflicts --fix`로 정확히 2동(`c_26_10 #3`, `c_-4_10 #8`) + 고아 간판 1건만 제거(부수 제거 0) 및 `arch-inst`/`arch-map` 동기화 · `bootJS +0 B`, `npm run build`·`data-contracts`·`arch-residual-models`·`worker-geometry-check`·`audit-conflicts`(충돌 0건) PASS · 헤드리스 Chromium 4컷 육안 검수 완료(DC `111~124 < 150`, `groundDelta 0.000m`, 오류 `0`, 2회 `clearNear`/재조립 GPU 누수 `0`) · 외부 에셋 0
- 2026-12-08 | A16·A17 | Tier 3 히어로 랜드마크 2건 지연 청크 구축: **A16 전쟁기념관**(`src/landmarks/heroes/war-memorial.js`, `1.87 KB` gzip, 5버킷, Near 1.4km, OSM c_-1_6 #43 외곽 정합 `37.53655,126.97714` · 남향 `ry=0.0502` · 대칭 화강석 본관·중앙 8본 후퇴 열주 현관홀+좌우 명비 회랑·엔드 파빌리온+쌍 반원형 회랑 열주+평화의 광장 보행 개방·평화의 연못 `WATER_UV`+남측 중앙축 6·25 상징 조형탑·금동 링·야간 투광, HDEM 23.0m/조형탑 20.86m), **A17 창덕궁 돈화문·인정전**(`src/landmarks/heroes/changdeokgung.js`, `2.13 KB` gzip, 4/5버킷, Near 1.0/1.1km · **돈화문** OSM c_2_-3 #31 `37.577858,126.989937` `ry=0.2469` HDEM 36.83m 정면 5×2칸 중층 목조 정문·중앙 3칸 분할 충돌 보행 통과·동측 경사 기단·편액·이중 `koreanRoof` · **인정전** OSM c_2_-3 #49 `37.579456,126.991079` `ry=0.1071` HDEM 45.90m 2단 화강석 월대·석난간·어계/답도·품계석 어도·청동 드므·빗살 분합문·중층 팔작지붕·금동 이화문 5기·야간 월대/처마 투광) · `world-static.json`+`landmark-tree-clear.json` 등록 및 `audit-conflicts --fix`로 정확히 3동(c_-1_6 #43, c_2_-3 #31·#49)만 제거(부수 제거 0) + `arch-inst`/`arch-map`/`building-archetypes.json` 동기화 · `bootJS +0 B`, `perf:quick`·`data-contracts`·`worker-geometry-check`·`audit-conflicts`(충돌 0건) PASS · `__game.shot()` 주간/야간 6컷 육안 검수 완료(DC 87~102 < 140, groundDelta 0.00m, 오류 0, 보행 통과 6/6, A14 LRU `clearNear`/`dispose` 미해제 0·재조립 `[5,4,5]` 정상) · 외부 에셋 0
- 2026-12-08 | A15·A18 | Tier 3 히어로 랜드마크 2건 지연 청크 구축: **A15 국립중앙박물관**(`src/landmarks/heroes/national-museum.js`, `1.68 KB` gzip, 5버킷+Far 1-call, Near 1.8km, OSM r35 방위 `ry=-0.056` · 동관/서관 수평 화강석 매스+수직 루버·열주+열린마당 하늘지붕 무충돌 통경축[남산타워 조망, 보행 push 0.00m / 동·서관 1.46m 차단]+거울못 `WATER_UV`+청자정 고려 청자기와 팔각정+야간 열주/수변 투광, HDEM 16.8m), **A18 보신각**(`src/landmarks/heroes/bosingak.js`, `1.43 KB` gzip, 4버킷, Near 1.0km, OSM c_1_-1 #149 중심 `37.569787,126.983679` · 북서향 `ry=-2.238` · 화강석 기단·전후 계단+정면 5칸·측면 4칸 개방 1·2층 주홍 열주+계자난간+중층 `koreanRoof`+중앙 청동 보신각종·당목+야간 황금빛 처마·종실 투광, HDEM 41.34m) · `world-static.json`+`landmark-tree-clear.json` 등록 및 `audit-conflicts --fix`로 정확히 2동(c_0_9 #24 청자정, c_1_-1 #149 보신각)만 제거 + `arch-inst`/`arch-map`/`building-archetypes.json` 동기화 · `bootJS +0 B`, `data-contracts`·`worker-geometry-check`·`audit-conflicts`(충돌 0건) PASS · `__game.shot()` 주간/야간 4컷 육안 검수 완료(DC 117~128 < 140, groundDelta 0.00m, 오류 0, A14 LRU `clearNear`/`dispose` 미해제 0·재조립 정상) · 외부 에셋 0
- 2026-12-07 | A14 | 신규 `tests/asset-audit.mjs`(`npm run audit:assets`) 추가: 히어로 27곳 × 주간/노을/야간 자동 `__game.shot` 회귀(81프레임 가시·DC 69~144 < 220·빈 화면 0·TOD 동기 81/81·야간 휘도<주간·glow 연동, 공유 버킷 ≤7 메시, demSynced 지반 Δ 0.00m·부양 0) + 누수 감사로 **실제 누수 발견·수정**: Near 히어로 지오메트리가 근접 후 영구 상주(순회 시 27곳 누적) → `src/landmarks/index.js` LRU 해제(`nearRadius+700+1500m` 밖 `geometry.dispose()`, `nearGen` 세대 토큰으로 지연 조립 경합 차단, `stats().nearResident/evictions`, 재접근 모듈 캐시 재조립), 추적 지오메트리 131개 미해제 0·상주 0·2회차 메모리 비증가·재조립 27/27, 가로등/버스정류장/`landmarks.dispose()` 최종 해제 확인 · perf 지연로딩 단언은 `nearFetched`로 판정 · 등록 높이 초과 경고 3건(서울역·국회·대한문, 컬링 안전, 데이터 미변경) · 외부 에셋 0 · build/audit(overlap 0)/perf PASS (drawCalls 101, heroLM 27, totalJS 352.6/360KB) · 상세 `audit/streetview.md` A14 절
- 2026-12-07 | A07 | 목동 현대하이페리온 A·B·C(`heroes/hyperion.js` `buildHyperion`: OSM #254298829 A 256m·69F · #254298828 B 239m·63F · #254298830 C 201m·54F 외곽 회전 직사각형 맞춤 · 3동 중심 37.526986,126.874855(큐 좌표는 타워 북측 75m로 OSM 우선), 석재 포디움+커튼월 본체(bay 3.2m·층고 3.5m)+모서리 석재 피어+피난층 띠+세트백 상층+크라운 격자·링+야간 상층 띠/정수리 조명+항공 장애등, 타워별 HDEM dy 추종) 추가, 5버킷 + Far 1-call 스카이라인(공유 `HYPERION_TOWERS` 스펙 → near/far/충돌 3용도, 신규 헬퍼 0), 오목 exclusionOutline·`LM_TREE_CLEAR` 등록 후 `audit-conflicts --fix`로 c_-19_8 #1(3동 병합 단일 외곽 h 250.7m, 하이페리온 중복 원본) 1동 제거·HLOD 갱신 — 동측 백화점 포디움 #0(h 12, OSM 현대 #254292805 정합)은 외곽 절결로 보존 · 외부 에셋 0 · SENTINEL-08 구조(`src/landmarks/heroes/hyperion.js` 지연 로드 청크 0.5KB, 스펙·실루엣·충돌은 index.js)로 이전 후 build/audit/perf PASS (drawCalls 100, heroLM 28, heroes 27청크 23.9/40KB, boot 204.4/300KB, totalJS 348.6/360KB) · `__game.shot` 시각 대조 미실시
- 2026-12-07 | A08 | 명동대성당(`buildMyeongdongCathedral`: 청크 c_1_0 #138 건축물 외곽 71.9m×31m(공개 제원 69×28m 정합) 중심 = 큐 좌표 · 정면 NNW ry −2.6245(OSM #210335697·종탑 #1139745172), 적벽돌 신랑 고창 17.5m·용마루 23m(OSM)+측랑 외쪽지붕·버트레스 소첨탑+수랑 박공·양단 장미창+내진/주보랑, 종탑 종루 루버·팔각 첨탑 45m+십자가 47m(OSM), 랜싯·장미창 스테인드글라스 heritage 정점색 × gateTimberMaterial 공유로 야간 채색 발광(신규 재질 0)) 추가, 5버킷(Near 1.1km)·TOD glow 투광·dispose 공유 경로, 신규 공용 헬퍼 0(localFrame·orientedQuad 재사용), exclusionOutline(#138 내측 → 인접 실측 #147 보존)·`LM_TREE_CLEAR` 등록 후 `audit-conflicts --fix`로 #138 1동 제거 · 외부 에셋 0 · build/audit/perf PASS (drawCalls 100, heroLM 27, totalJS 347.0/360KB; preempt inFlight 단언은 부하 시 간헐 실패 → 동일 코드 재실행 2회 PASS) · `__game.shot` 시각 대조 미실시
- 2026-12-07 | A09 | 덕수궁 대한문(`buildDaehanmun`: OSM #377289797 면적 중심 37.565032,126.976549 · 동향 ry 1.3766, 정면 3칸×측면 2칸 주홍 원기둥 12본+판문 3쌍 개방+홍살·단청 창방+무문자 현판+A01 `koreanRoof` 공유, HDEM 경사 대응 2.0m 장대석 기단·앞뒤 계단, 통로 개방 기둥 충돌) · 석조전·분수 정원(`buildSeokjojeon`: OSM relation #19357693 3D 부재 높이 태그 그대로 — 지층부 0~3m·이오니아 거대 열주 44본 3.25~13m·2층 외부복도·엔타블러처 13~15m·정면 페디먼트/후면 우진각 15~17.5m, 대계단, OSM #377289796 분수 수면(WATER_UV)+화강석 호안+2단 수반, 축선 박석·잔디 화단 4면, 병합 오기 청크 #211로 소실되는 덕수궁미술관 서관 41점 외곽 복원) 추가, 4/5버킷(Near 1.0/1.1km)·TOD glow·dispose 공유 경로, exclusionOutline(석조전 북서 모서리 절결로 실측 건물 보존)·`LM_TREE_CLEAR` 등록 후 `audit-conflicts --fix`로 4동 제거(#211·#217 잔여·대한문 양단 8.5m 박스 2) · 외부 에셋 0 · build/audit/perf PASS (drawCalls 102, heroLM 25, totalJS 343.1/360KB) · `__game.shot` 시각 대조 미실시
- 2026-12-07 | A10 | 서울어린이대공원 정문 아치(`buildCgpGate`: OSM #416764452 정문 외곽 중심 37.549394,127.076324 — 큐 좌표는 공원 내부로 205m 이격되어 OSM 우선 · 장축 능동로 평행, 쌍 포물선 강관 아치 24.4m·크라운 13m+현수 막 캐노피+무문자 이름판+개찰구·키오스크·화단·가로등, HDEM 경사 로컬 지반 격자 추종, 통로 개방 회전 폴리곤 충돌) · 서울숲 거울연못·보행교(`buildSeoulForest`: OSM #154806809 호수 정지 수면 11.3m(glass 버킷 소등 텍셀 고정 UV, 신규 재질 0)+화강석 호안, OSM 보행교 #1079985295 지반 추종 데크 93m · #1079985291 보우스트링 아치교 39m) 추가, 각 6버킷(Near 1.0km)·dispose 공유 경로, `SEOUL_HERO_LANDMARKS` exclusionOutline(+exclusionScale)·`LM_TREE_CLEAR` 등록 후 `audit-conflicts --fix`로 정문 내부 0.4m 잔여 건물 1동 제거(서울숲 수변 실측 건물은 회랑 축소로 보존) · 외부 에셋 0 · origin/main 병합 후 build/audit/perf PASS (drawCalls 101, heroLM 23, totalJS 333.9/360KB) · `__game.shot` 시각 대조 미실시
- 2026-12-07 | A05 | 서울식물원 온실 히어로 추가(`src/landmarks/index.js` `buildBotanicGreenhouse`). 청크 c_-26_-1 #7 원형 외곽(반경 45.6m)의 면적 중심(37.569385, 126.835026)을 사용했고, 공식 안내 자료의 지름 100m·최고 25m·오목 접시 지붕을 따랐다. 구성: 화강석 기단 원판(−2.6m 스커트), 외향 경사 유리벽(48×6 패널, 백색 멀리언·트랜섬), 지름 100m 백색 페시아·LED 테·소핏, 오목 접시 지붕(테 25m→중앙 18.2m, 2톤 꽃잎 레이스), 중앙 압축링·집수 천창, 방사형 와렌 리브 트러스 24개, 링보 3단. 패널 UV를 기존 커튼월 아틀라스의 난색 발광 셀에 매핑해 야간 내부광을 추가 텍스처·Draw Call 없이 TOD에 연동했다. 5버킷 공유(Near 1.2km), HDEM 7.91m+heightAt 동기화, 48각 기단 폴리곤 충돌, dispose로 회수한다. `SEOUL_HERO_LANDMARKS` 배제 48m·`LM_TREE_CLEAR` 54m 등록 후 `audit-conflicts --fix`로 자기 청크 외곽 1동만 제거했다(북측 식물문화센터 동은 보존). 외부 에셋 0. build/audit/perf PASS (drawCalls 99, heroLM 22). 주·야간 `audit-streetview --only=botanic-greenhouse,botanic-greenhouse-roof` 오류 0 (DC 85~98)
- 2026-12-07 | A04 | 올림픽공원 세계평화의문 히어로 추가(`src/landmarks/index.js` `buildPeaceGate`). 청크 c_24_10 #17 외곽(62.0×37.5m, OSM building_passage 2개와 정합)을 중심(37.518302, 127.115351)·장축(ry −1.2235, 평화의광장 축과 0.4° 이내)으로 사용했다. 구성: 화강석 기단(−4.8m 스커트), 1층 후퇴 유리 로비·열주, 4층 노출콘크리트 본체 2동(오목 날개 끝), 중앙 보행 통과 통로(청룡·백호 단청 천장·현판), 외향 상승 양날개 경사 지붕(처마 반곡, 총고 24.1m, 밑면 주작·현무 단청, 백색 페시아), 받침 기둥 24개, 서측 진입축 평화의 성화대(청동 성화반·등황 외염·백열 코어). 처마·코니스·통로·성화 야간 발광은 TOD에 연동된다. 5버킷 공유(Near 1.2km), HDEM 19.05m+heightAt 동기화, 오목 본체 폴리곤 충돌로 통로를 개방했고 dispose로 회수한다. `SEOUL_HERO_LANDMARKS` 배제 40m·`LM_TREE_CLEAR` 42m 등록 후 `audit-conflicts --fix`로 자기 청크 외곽 1동을 제거했다. 외부 에셋 0. build/audit/perf PASS (drawCalls 107, heroLM 21, peace-gate 89 calls, 통로 보행 통과). 주·야간 `audit-streetview --only=peace-gate,peace-gate-flame` 오류 0 (DC 103~112)
- 2026-12-07 | A03 | 고척스카이돔 히어로 추가(`src/landmarks/index.js` `buildGocheokDome`: OSM #258637347 외곽 34점 `polyPrism` 기단(-9m 스커트)+저층 유리 커튼월+은회색 외벽+수직 루버 핀(~3m, metal 병합)+LED 띠 2단+처마 페시아+OSM #842076947 지붕 중심 편심 비대칭 `polyDome`(총고 67.5m)+방사 리브 17개+크라운 LED 링), 5버킷 공유(Near 1.8km) + Far 1-call 스카이라인 실루엣, HDEM 12.0m+heightAt 동기화, OSM 외곽 폴리곤 충돌·dispose 회수, `SEOUL_HERO_LANDMARKS` 타원 배제 [82,115]·`LM_TREE_CLEAR` 120m 등록 후 `audit-conflicts --fix`로 중첩 건물 11동 제거 · 외부 에셋 0 · build/audit/perf PASS (drawCalls 101, heroLM 20) · 주간/야간 `audit-streetview --only=gocheok-dome` 오류 0 (DC 102/103)
- 2026-12-07 | A02 | 독립문 히어로 개선문 추가(`src/landmarks/index.js` `buildDokripmun`: 화강석 기단+단일 보행 홍예문·이맛돌+모서리 우석+2단 코니스·치형+아틱 현판(전·후면)·좌우 태극 문양+난간 갓돌+영은문 주초 2기+독립공원 박석 광장+야간 투광·홍예 조명), OSM #330 외곽 기준 중심·방위(ry 0.691) 정합, 4버킷 공유(stone/accent/dark/glow, Near 1.0km), HDEM 53.7m+heightAt 동기화, 회전 폴리곤 충돌(`rotPolyFootprint`)로 통로 개방·dispose 회수, 배제반경 22m 등록 후 `audit-conflicts --fix`로 OSM 박스 3동·고아 간판 2건 제거 · 외부 에셋 0 · build/audit/perf PASS (drawCalls 99, dokripmun portal walkable)
- 2026-12-07 | A01 | 숭례문·흥인지문 히어로 문루 추가(`src/landmarks/index.js` `buildHanyangGate`: 석축+보행 홍예문+여장+2층 문루·세로 현판+2단 우진각 곡선 지붕+복원 성곽/반원 옹성+야간 투광·처마·홍예 조명), 5버킷 공유(문루당 +5 calls, Near 1.2km), HDEM 지반 46.0/28.5m+heightAt 동기화, 통로 개방 충돌·dispose 회수, 배제반경 등록 후 `audit-conflicts --fix`로 중첩 OSM 박스 6동 제거 · 외부 에셋 0 · build/audit/perf PASS (drawCalls 107)
- 2026-12-06 | INIT | 3D 에셋·랜드마크 전용 자율 확장 큐 생성 (`A01`~`A14`)
