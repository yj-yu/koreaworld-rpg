# 공공 API 키 안내

게임은 키 없이 돌아갑니다. 데이터를 다시 내려받아 청크를 새로 구울 때만 아래 키가 필요합니다. 키는 로컬 `.env`에만 두고 커밋하지 않습니다 (`.env`는 `.gitignore`에 있음).

| 키 | 발급 | 쓰는 곳 |
|---|---|---|
| `VWORLD_API_KEY` | https://www.vworld.kr/dev/v4api.do | GIS건물통합정보 (건물 바닥, 층수), `npm run fetch-vworld` |
| `DATA_GO_KR_API_KEY` | https://www.data.go.kr/ (건축HUB 건축물대장, 소상공인 상가정보 활용신청) | 층수, 주용도, 1층 상호 |
| `SEOUL_OPEN_API_KEY` | https://data.seoul.go.kr/ | 가로수, 따릉이, 버스, 지하철 같은 서울 공공데이터 |

건물 준공연도,구조(연대별 외벽)는 키 없이 브이월드 공간정보 다운로드의 "GIS건물통합정보 서울특별시"(AL_D010_11_*.zip) SHP를 `raw/vworld/`에 풀고 `node scripts/bake-building-eras.mjs`로 `public/data/bldg-era.bin`을 굽습니다. 청크를 다시 구우면 이 파일과 `node scripts/recolor-hlod.mjs`도 다시 돌립니다.

V-World는 해외 IP에서 느릴 수 있어 한국 안의 PC에서 받는 편이 낫습니다. 국토정보플랫폼(https://map.ngii.go.kr/)의 수치지형도와 DEM은 파일로 받습니다.

연결 확인: `node scripts/check-apis.mjs`
