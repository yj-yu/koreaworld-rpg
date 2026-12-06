# Seoul World RPG 누적 학습 기록 (LEARNINGS)

- **초기 로드 최적화 핵심**: `korea3dworld.com`도 69만 동을 데이터 기반으로 압축했지만 초기 ~60MB 일괄 로드로 저사양/소프트웨어 WebGL에서 병목이 발생함. 500m×500m 바이너리 청크(`c_{tx}_{tz}.bin`) + Web Worker 제로카피 빌드 + 3-Tier LOD(Near/Mid/Far HLOD)로 초기 전송량을 < 8MB로 유지해야 함.
- **S-Map 활용 경계**: `smap.seoul.go.kr`는 전용 GPU(2GB+ VRAM, Windows 전용)가 필요한 중량 포토그래메트리 GIS임. 메쉬 직수입 대신 **실내 Cutaway 투명화, 정밀 일조권/야경, 실시간 바람·날씨, 한양도성 타임머신 퀘스트, 2025 경관 시각 대조**를 RPG 코어로 흡수하는 하이브리드 전략이 최적.
- **관악구 거리뷰 1~3차 교훈**: AWS Terrain Tiles(SRTM 계열)에는 큰 건물 덩어리 때문에 큰길에 3~5m 혹이 생김 → 보조도로 이상 띠 반경 80m 가우시안 평탄화 유지 필수. Overture만으로는 녹두거리 같은 밀집 빌라촌 바닥이 모자람 → V-World GIS건물통합정보 연동이 최우선.
- **특화 구역 GLB 병합**: `src/snu.js`의 `mergeByMaterial`(150m 칸별 병합)이 3,200여 개 캠퍼스 메쉬를 수백 draw call로 줄이는 핵심 최적화임. `seoultech-rpg`, `UOS-rpg`, `knsu-rpg` 합류 시 동일 파이프라인(`src/zones.js`) 재사용.
- **Cloudflare R2 + Pages 분리**: 서울 25개 구 전체 바이너리 청크와 랜드마크 GLB는 GitHub Pages 제한을 초과하므로 정적 앱은 Cloudflare Pages, 대용량 청크/GLB는 R2(`VITE_ASSET_BASE_URL`)로 서빙하고 `immutable` 캐시 헤더 적용.
- **공공데이터포털 상가정보 대량 수집**: `storeListInRadius`를 8-way 병렬로 치면 20건 만에 HTTP 429 발생. 대신 `storeListInDong?divId=signguCd&key=11620`(시군구별 1,000건 페이징, 320ms 간격)을 쓰면 관악구 20,112개 상가를 21회 호출로 무에러 수집 가능.
- **V-World API 해외 IP 제약**: `api.vworld.kr`은 해외 클라우드 VM에서 타임아웃/차단됨. 한국 로컬에서 `npm run fetch-vworld` 또는 브이월드 `dsId=5` 서울 SHP(66MB+24MB) 일괄 다운로드 → `npm run import-vworld-shp` 사용.
- **한글 간판 3D 최적화**: 500m 청크당 최대 32개 실제 상가를 `1024×512` `CanvasTexture` 아틀라스 1장으로 묶으면 **청크당 1 Draw Call**로 실제 한글 상호와 야간 네온 점등까지 구현 가능 (`src/signs.js`).
