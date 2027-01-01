// 안전안내문자(재난문자 가운데 가장 낮은 단계, 시도와 시군구가 보냄): 실황 날씨(liveOn)일 때만, 하루 한 번씩.
// 기준(기상청, 환경부 특보 기준을 지금 값으로 어림, 지속 시간 조건은 뺌, 단순화):
//  heatX 체감 35 이상(폭염경보), heat 체감 33 이상(폭염주의보): 10~18시
//  cold 기온 -12 이하(한파주의보 아침 최저 기준), snow 시간당 눈 1 cm 이상(대설, 추정), dust PM2.5 75 이상(초미세먼지 주의보), dust10 PM10 150 이상(미세먼지 주의보, 황사 때 주로),
//  icy 길이 젖었거나 눈이 쌓였는데 실황 기온 0도 이하(weather.icy, 도로 살얼음): 출근 시간 5~10시,
//  bridgeIce 3시간 안에 비가 왔고 실황 기온 0~2도(땅 위 길은 아직 안 얼어도 다리가 먼저 어는 때, traffic-ext/regional.js bridgeSpeed와 같은 기준, 추정): 5~10시, icy 보낸 날은 안 보냄
//  coldX 기온 -15 이하(한파경보 아침 최저 기준), dry 실황 상대습도 30% 이하(건조주의보 실효습도 35% 이하를 지금 습도로 어림, 10~5월, 10~18시, 추정)
//  fog 실황 가시거리 200 m 미만(기상청 발표에서 200 m 이하를 짙은 안개라 부름, 뉴시스 2021-03-08; 오전 11시쯤 걷힘), 0~11시
//  ozone 오존 236 ㎍/㎥ 이상(오존주의보 1시간 0.12 ppm을 25도 기준으로 바꾼 값, 오후 11~18시),
//  rain 시간당 비 20 mm 이상(호우주의보 3시간 60 mm를 한 시간 몫으로, 추정), wind 풍속 14 m/s 이상(강풍주의보 육상 기준)
//  dustPlan 내일 미세먼지 비상저감조치(환경부 발령 요건: 내일 초미세먼지 하루 평균 75 초과 예보, 또는 내일 50 초과 예보에 오늘 0~16시 평균 50 초과나 오늘 주의보 수준): 전날 17~21시
//  sea 바다 유의 파고 3 m 넘음(풍랑주의보 기준, Open-Meteo Marine 격자 값, 내륙은 값 없음): 해안가, 방파제
export const ALERTS = [
  ['heatX', W => W.feelsC >= 35, [10, 18]],
  ['heat', W => W.feelsC >= 33, [10, 18]],
  ['coldX', W => W.liveData?.tempC <= -15, [6, 22]],
  ['cold', W => W.liveData?.tempC <= -12, [6, 22]],
  ['dry', W => W.liveData?.rhLive <= 30 && ![6, 7, 8, 9].includes(new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1), [10, 18]],
  ['snow', W => W.liveData?.snowCm >= 1, [0, 24]],
  ['dust', W => W.liveData?.pm25 >= 75, [7, 21]],
  ['dust10', W => W.liveData?.pm10 >= 150, [7, 21]],
  ['ozone', W => W.liveData?.o3 >= 236, [11, 18]],
  ['icy', W => W.icy === true, [5, 10]],
  ['bridgeIce', W => W.icy !== true && W.liveData?.dryH != null && W.liveData.dryH >= 0 && W.liveData.dryH < 3 && W.liveData.tempLive > 0 && W.liveData.tempLive <= 2, [5, 10]],
  ['fog', W => W.liveData?.visM < 200, [0, 11]],
  ['rain', W => W.liveData?.precipMm >= 20, [0, 24]],
  ['wind', W => W.liveData?.windSpeedMs >= 14, [0, 24]],
  ['sea', W => W.liveData?.waveM > 3, [0, 24]],
  ['dustPlan', W => W.liveData?.pm25Tmr > 75 || (W.liveData?.pm25Tmr > 50 && (W.liveData?.pm25Am > 50 || W.liveData?.pm25 >= 75)), [17, 21]],
];
// 지금 보낼 문자 종류 (sent: 오늘 이미 보낸 종류들). 폭염경보를 보냈으면 주의보는 안 보냄
export function pickAlerts(W, h, sent = []) {
  if (!W?.liveOn) return [];
  const out = [];
  for (const [k, ok, [a, b]] of ALERTS) {
    if (sent.includes(k) || out.includes(k) || !(h >= a && h < b)) continue;
    if (k === 'heat' && (sent.includes('heatX') || out.includes('heatX'))) continue;
    if (k === 'cold' && (sent.includes('coldX') || out.includes('coldX'))) continue; // 한파경보를 보낸 날 주의보는 안 보냄
    if (k === 'bridgeIce' && (sent.includes('icy') || out.includes('icy'))) continue; // 길 전체 살얼음 문자를 보냈으면 다리 문자는 안 보냄
    if (k === 'dust10' && (sent.includes('dust') || out.includes('dust'))) continue; // 초미세먼지 문자를 보냈으면 같은 날 미세먼지 문자는 안 보냄
    try { if (ok(W)) out.push(k); } catch { /* 값 없음 */ }
  }
  return out;
}
