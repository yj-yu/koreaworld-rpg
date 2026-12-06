# Seoul World RPG 누적 학습 기록 (LEARNINGS)

- **초기 로드 최적화 핵심**: `korea3dworld.com`도 69만 동을 데이터 기반으로 압축했지만 초기 ~60MB 일괄 로드로 저사양/소프트웨어 WebGL에서 병목이 발생함. 500m×500m 바이너리 청크(`c_{tx}_{tz}.bin`) + Web Worker 제로카피 빌드 + 3-Tier LOD(Near/Mid/Far HLOD)로 초기 전송량을 < 8MB로 유지해야 함.
- **S-Map 활용 경계**: `smap.seoul.go.kr`는 전용 GPU(2GB+ VRAM, Windows 전용)가 필요한 중량 포토그래메트리 GIS임. 메쉬 직수입 대신 **실내 Cutaway 투명화, 정밀 일조권/야경, 실시간 바람·날씨, 한양도성 타임머신 퀘스트, 2025 경관 시각 대조**를 RPG 코어로 흡수하는 하이브리드 전략이 최적.
- **관악구 거리뷰 1~3차 교훈**: AWS Terrain Tiles(SRTM 계열)에는 큰 건물 덩어리 때문에 큰길에 3~5m 혹이 생김 → 보조도로 이상 띠 반경 80m 가우시안 평탄화 유지 필수. Overture만으로는 녹두거리 같은 밀집 빌라촌 바닥이 모자람 → V-World GIS건물통합정보 연동이 최우선.
- **특화 구역 GLB 병합**: `src/snu.js`의 `mergeByMaterial`(150m 칸별 병합)이 3,200여 개 캠퍼스 메쉬를 수백 draw call로 줄이는 핵심 최적화임. `seoultech-rpg`, `UOS-rpg`, `knsu-rpg` 합류 시 동일 파이프라인(`src/zones.js`) 재사용.
- **Cloudflare R2 + Pages 분리**: 서울 25개 구 전체 바이너리 청크와 랜드마크 GLB는 GitHub Pages 제한을 초과하므로 정적 앱은 Cloudflare Pages, 대용량 청크/GLB는 R2(`VITE_ASSET_BASE_URL`)로 서빙하고 `immutable` 캐시 헤더 적용.
- **공공데이터포털 상가정보 대량 수집**: `storeListInRadius`를 8-way 병렬로 치면 20건 만에 HTTP 429 발생. 대신 `storeListInDong?divId=signguCd&key=11620`(시군구별 1,000건 페이징, 320ms 간격)을 쓰면 관악구 20,112개 상가를 21회 호출로 무에러 수집 가능.
- **V-World API 해외 IP 제약**: `api.vworld.kr`은 해외 클라우드 VM에서 타임아웃/차단됨. 한국 로컬에서 `npm run fetch-vworld` 또는 브이월드 `dsId=5` 서울 SHP(66MB+24MB) 일괄 다운로드 → `npm run import-vworld-shp` 사용.
- **한글 간판 3D 최적화**: 500m 청크당 최대 32개 실제 상가를 `1024×512` `CanvasTexture` 아틀라스 1장으로 묶으면 **청크당 1 Draw Call**로 실제 한글 상호와 야간 네온 점등까지 구현 가능 (`src/signs.js`).
- **Zero-Hitch 프레임 안정화 및 스트리밍 레이스 방지**: `src/suit.js` 갑옷/발광 메쉬 정점컬러 병합 + `zeroHitch.updateLabels`(프러스텀 상위 8개 제한) + 520m 간판 컬링으로 Draw Call을 `193 → 116(shot 93)`으로 축소; `streamer.js`의 `runJob` 취소(`AbortController`)는 `inFlightAbort.get(key)?.ac === ac` 소유권을 확인해야 `ensureInitial`과 `teleport` 중첩 시 `inFlight` 손실을 막고 GPU 지오메트리·텍스처 누수 0건 달성.
- **gwanak-rpg 플릿 ES 모듈 통합 (T22 동적 청크 분리)**: `src/fleet/*` 15종 차량(원본 코 `+Z` → 엔진 `-Z` 보정 `rotation.y = Math.PI`)과 세스나/수리온/낙하산 17종을 `await import('./fleet/index.js')` 지연 청크(`30.27 KB gzip`)로 분리하고 템플릿 메쉬에 `userData.sharedGeo = true`를 부여해 초기 앱 번들(`29.21 KB gzip`) < 60KB 유지 및 차량 전환 GPU 누수 0건 확보.
- **Quaternius 모듈러 아바타 이식 (T21 동적 청크 & 1-DC 얼굴 병합)**: `univ-rpg-template/avatar-assets/`(84종 GLB 파츠, 9.9MB)를 `await import('./avatar/index.js')` 지연 청크(`11.84 KB gzip`)로 분리해 초기 부팅(88.3KB) 영향을 0으로 유지. 눈·눈썹·입·볼 파츠를 단일 정점컬러 `BufferGeometry`(1 Draw Call)로 병합하고 볼터치/입은 `faceDepth()` 광선 깊이에 맞춰 피부 클리핑 방지, 스왑 시 `Skeleton.dispose()`로 `boneTexture` GPU 누수 0건(`DrawCalls 110/220`) 달성.
