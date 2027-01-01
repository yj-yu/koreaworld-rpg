# 공공 API 키 안내

게임은 키 없이 돌아갑니다. 데이터를 다시 내려받아 청크를 새로 구울 때만 아래 키가 필요합니다. 키는 로컬 `.env`에만 두고 커밋하지 않습니다 (`.env`는 `.gitignore`에 있음).

| 키 | 발급 | 쓰는 곳 |
|---|---|---|
| `VWORLD_API_KEY` | https://www.vworld.kr/dev/v4api.do | GIS건물통합정보 (건물 바닥, 층수), `npm run fetch-vworld` |
| `DATA_GO_KR_API_KEY` | https://www.data.go.kr/ (건축HUB 건축물대장, 소상공인 상가정보, 서울특별시 노선정보조회 활용신청) | 층수, 주용도, 1층 상호, 서울 버스 노선과 정류소 차례(`scripts/fetch-seoul-transit.mjs`) |
| `SEOUL_OPEN_API_KEY` | https://data.seoul.go.kr/ | 가로수, 따릉이, 버스, 지하철 같은 서울 공공데이터. 지하철,버스 시간대별 승하차와 지하철 시간표는 `scripts/fetch-seoul-transit.mjs` 다음 `scripts/build-seoul-transit-real.mjs` |

건물 준공연도,구조(연대별 외벽)는 키 없이 브이월드 공간정보 다운로드의 "GIS건물통합정보 서울특별시"(AL_D010_11_*.zip) SHP를 `raw/vworld/`에 풀고 `node scripts/bake-building-eras.mjs`로 `public/data/bldg-era.bin`을 굽습니다. 청크를 다시 구우면 이 파일과 `node scripts/recolor-hlod.mjs`도 다시 돌립니다.

V-World는 해외 IP에서 느릴 수 있어 한국 안의 PC에서 받는 편이 낫습니다. 국토정보플랫폼(https://map.ngii.go.kr/)의 수치지형도와 DEM은 파일로 받습니다.

일반 연결은 `node scripts/check-apis.mjs`, 도로 자료는 `node scripts/check-apis.mjs --roads`로 확인합니다. 후자는 A2, 전국 횡단보도, 서울 버스 승하차에 각 1건을 요청합니다. 연결 실패 시 종료 코드 1을 반환합니다. 기관별 활용 신청과 허용 도메인은 따로 확인합니다. [3D 도로 API 안내](ROAD-SOURCES.md#한국어)

Run `node scripts/check-apis.mjs --roads` for one A2, national crossing and Seoul bus ridership request each. Missing keys or failed responses exit with code 1. Check provider approval, the registered origin and connectivity separately. See [3D road sources](ROAD-SOURCES.md#english).

버스와 지하철 수집기는 HTTPS만 사용하며 다른 주소로 연결되는 요청을 거부합니다. 원본 자료를 받지 못하면 게임에서는 OSM 정류장 노선과 지하철 배차 간격에 따른 추정치를 사용합니다.

The transit collector requires HTTPS and rejects redirects. Keep the two keys in a local `.env` and run `node scripts/fetch-seoul-transit.mjs`, then `node scripts/build-seoul-transit-real.mjs`. Without the feeds, the game uses OSM bus route labels and estimated subway intervals.

For facade styles, unpack the Seoul V-World AL_D010 shapefile in `raw/vworld/` and run `node scripts/bake-building-eras.mjs` before building. Repeat this and `node scripts/recolor-hlod.mjs` after rebuilding chunks. If no era data is available, the game keeps its building-use palettes.
