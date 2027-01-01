// Route-specific field-notebook copy for the nine regional railway journeys.
export const OBSERVATION_ROUTE_COPY={
inland:{ko:'산 능선과 온천 마을을 관찰하는 중부내륙선 기록',en:'Inland line notes: ridges and hot-spring villages'},
janghang:{ko:'서해안 역 앞 광장과 항구 방향을 관찰하는 장항선 기록',en:'Janghang notes: west-coast forecourts and port directions'},
honam:{ko:'평야와 강을 따라 남쪽으로 이어지는 호남선 기록',en:'Honam notes: plains and rivers toward the south'},
jeolla:{ko:'전라선 마을길과 대합실 연혁을 비교하는 기록',en:'Jeolla notes: village walks and station histories'},
southwest:{ko:'경전선 서부의 산자락과 플랫폼 표지를 관찰하는 기록',en:'Western Gyeongjeon notes: foothills and platform signs'},
southeast:{ko:'남강·들판·해안 방향을 선택하는 경전선 기록',en:'Gyeongjeon notes: river, fields, and coastward choices'},
donghae:{ko:'동해안 지형과 북쪽 방향 표지를 관찰하는 기록',en:'Donghae notes: coastlines and northbound signs'},
mountains:{ko:'태백 산악지대의 연혁과 환승 표지를 관찰하는 기록',en:'Mountain notes: history and transfer signs in Taebaek'},
gyeongbuk:{ko:'경북선의 낮은 지붕과 마을 연결 동선을 관찰하는 기록',en:'Gyeongbuk notes: low roofs and village connections'}};
export const routeCopy=(id,english=false)=>{const row=OBSERVATION_ROUTE_COPY[id];return row?(english?row.en:row.ko):'';};