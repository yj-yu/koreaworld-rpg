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

## 거점의 크기 / Strength of each base

굽는 스크립트가 행마다 숫자 넷을 덧붙입니다(`scripts/lib/base-strength.mjs`). 원본 행에는 적지 않습니다. 구운 행은 `[이름, x, z, 등급, 차, 구급차, 지금 근무하는 사람, 추정]`입니다. 차는 소방서면 펌프차, 경찰서와 지구대면 순찰차입니다. 추정은 1(차) + 2(구급차) + 4(사람)의 합이고, 0이면 모두 공식 목록에서 온 값입니다.

| 값 | 공식 목록 | 목록에 없을 때(추정) |
|---|---|---|
| 구급차 | 소방청, 소방서와 119안전센터별(2026-07, 예비차 제외) | 소방서와 안전센터 1대, 지역대 0대 |
| 펌프차 | 대구, 부산, 경남, 충북, 울산, 전북, 광주 일부는 소방서별, 제주는 안전센터별 | 시도 평균(소방청 2019)을 안전센터에 나눔. 소방서별 대수도 센터에 나누는 몫은 추정 |
| 순찰차 | 서울, 충남, 경기북부, 광주, 대구는 경찰서별 112순찰차 | 경찰서 정원과 지구대 수로 맞춘 식(아는 75곳, R² 0.92). 지구대마다 나누는 몫은 모두 추정. 경찰서 행에는 교통순찰차만 넣음(서울, 대구, 광주는 공식, 나머지는 정원으로 추정) |
| 사람 | 부산, 창녕, 밀양 소방의 인원을 3교대로 나눔 | 펌프차 한 대에 5명(지역대 3명), 구급차 한 대에 3명, 순찰차 한 대에 2명 더하기 2명 |
| 병원 구급차 | 없음 | 등급 1은 3대, 2는 2대, 3과 4는 1대 |

자료는 모두 공공데이터포털에 있고 이용허락범위 제한이 없습니다. 번호와 기준일은 `data/bases/strength/official.json`의 `sources`에 있습니다. 게임에서 한 대가 나가면 `public/traffic-ext/strength.js`가 세고, 비면 다음으로 가까운 곳에서 보냅니다. 돌아와 다시 나갈 때까지의 시간은 줄인 추정입니다.

The bake scripts append `[cars, ambulances, people on duty, estimated]` to every row (`scripts/lib/base-strength.mjs`); do not write them in the source rows. Cars are pumpers for fire and patrol cars for police and boxes. `estimated` adds 1 (cars), 2 (ambulances) and 4 (people); 0 means every number comes from an official list. The table above says which list and which rule is used. All lists come from data.go.kr without usage restrictions; ids and dates are in `data/bases/strength/official.json`. `public/traffic-ext/strength.js` counts what is out, and the next nearest base with a spare unit answers when one is empty. `node tests/station-strength.mjs` checks it.

## 응급헬기 / Air ambulances

`data/bases/heli/korea.json`은 쓰러진 플레이어에게 헬기를 보내는 큰 병원입니다(전국 한 파일). 행은 `[병원 이름, 헬기장 위도, 경도, "doctor" | "119", 자리가 추정이면 1, 24시간이면 1]`입니다. `doctor`는 닥터헬기가 배치된 8곳, `119`는 지도에 헬기장이 있는 권역, 지역응급의료센터로 119 헬기가 환자를 데려가는 곳입니다. 이름은 병원 목록의 이름과 같아야 합니다. 안동병원, 목포한국병원, 제주한라병원의 헬기장은 지도에 없어 병원 자리로 두었습니다.

One nationwide list of hospitals that can send a helicopter to a collapsed player: the eight with a doctor helicopter, and large emergency centres with a mapped helipad.

좌표 찾기: `node scripts/bake-bases.mjs --find 전남대학교병원 조선대학교병원` (저장소 안의 지도 간판, OSM과 Overture)

Region ids: gyeonggi-south, gyeonggi-north (with Incheon), gangwon, chungcheong, jeolla, gyeongbuk (with Daegu), gyeongnam (with Busan and Ulsan), jeju. The split is in `public/traffic-ext/bases.js`.
