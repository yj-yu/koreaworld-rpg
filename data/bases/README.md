# 지역별 출동 거점 / Emergency bases by region

병원, 소방서, 경찰서, 지구대가 있는 자리입니다. 행을 적으면 그 지역에서 구급차가 실제 병원에서 나오고, 쓰러진 플레이어가 응급실로 실려 갑니다. 코드는 고치지 않습니다. 서울은 `public/data/seoul-bases.json`(`scripts/bake-seoul-bases.mjs`)이 따로 있습니다.

Rows here make ambulances leave from real hospitals in that region and take a collapsed player to the emergency room. No code change is needed.

## 적는 법 / How to add rows

1. `data/bases/hospital/<region>.json`에 한 줄에 하나씩 적습니다. 다른 종류는 `fire`, `police`, `box`(지구대, 파출소) 폴더에 같은 형식으로 둡니다.

```json
{
  "sources": [
    { "name": "출처 이름", "license": "라이선스", "url": "https://...", "date": "2026-12-24", "for": "이름과 등급" }
  ],
  "rows": [
    ["제주대학교병원", 33.467, 126.546, 1]
  ]
}
```

- 행은 `[이름, 위도, 경도, 등급]`입니다. 등급은 병원만 씁니다: 1 권역응급의료센터, 2 지역응급의료센터, 3 지역응급의료기관, 4 응급의료시설(지정은 아니지만 신고된 응급실). 다른 종류는 0이거나 생략합니다.
- `fire`는 소방서, 119안전센터, 119지역대입니다(의용소방대와 소방학교는 뺍니다). `police`는 경찰서, `box`는 지금 운영하는 지구대와 파출소입니다(치안센터, 해양경찰, 자율방범대는 뺍니다). 이름은 정식 이름만 적고(`풍기119안전센터`, `중앙지구대`), 다른 시군에 같은 이름이 있어도 그대로 둡니다. 소방서 건물에 119안전센터가 함께 있으면 소방서 한 줄만 적습니다.
- 출처는 행이 아니라 `sources`에 적습니다. 저장소에 넣을 수 있는 라이선스만 씁니다(`CLAUDE.md` 2장). 공식 목록에 있는 응급의료기관과 응급의료시설만 넣습니다.
- 자리는 응급실 입구 쪽 길가에 가깝게 잡습니다. 차가 다니는 길에서 250 m를 넘으면 시험이 실패하므로 정문이나 응급실 입구로 옮깁니다.
- 다리로 이어지지 않은 섬은 `data/bases/islands/<region>.json`에 `[["우도", 남, 서, 북, 동], ...]`(위도, 경도 상자)로 적습니다. 섬과 뭍 사이로는 구급차가 가지 않고, 섬 안에 병원이 없으면 예전처럼 그 자리에서 치료합니다. 다리가 있는 섬은 적지 않습니다.

2. `node scripts/bake-bases.mjs <region>` : `public/data/bases/<region>.json`을 만듭니다. 원본과 함께 커밋합니다.
3. `node tests/regional-bases.mjs <region>` : 칸, 지역, 겹침, 가까운 길을 검사합니다.

좌표 찾기: `node scripts/bake-bases.mjs --find 전남대학교병원 조선대학교병원` (저장소 안의 지도 간판, OSM과 Overture)

Region ids: gyeonggi-south, gyeonggi-north (with Incheon), gangwon, chungcheong, jeolla, gyeongbuk (with Daegu), gyeongnam (with Busan and Ulsan), jeju. The split is in `public/traffic-ext/bases.js`.
