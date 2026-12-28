// 실황 날씨 소식(public/news/news.js weatherEvent): 기온 글은 서울이 아니라 지금 있는 시도 이름, 실황 풍속 14 m/s 이상이면 강풍 글
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../public/news/news.js', import.meta.url), 'utf8');
const ev = JSON.parse(fs.readFileSync(new URL('../public/data/news/events.json', import.meta.url), 'utf8'));
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
const find = k => { let r = null; JSON.stringify(ev, (key, v) => { if (key === k && Array.isArray(v)) r = v; return v; }); return r; };
// 1. 실황 기온 글: 부산에 있으면 부산 (전에는 어디서나 '지금 서울 기온')
for (const k of ['wxHeat', 'wxHeatX', 'wxCold', 'wxWind']) { const t = find(k); assert.ok(t, k); assert.match(t[1], /지금 \{s\}/, k); assert.ok(en[t[1]], `${k} en`); assert.ok(en[t[2]], `${k} body en`); }
assert.doesNotMatch(JSON.stringify(ev), /지금 서울 기온/);
assert.match(src, /s: R0\[0\], w: live \? round\(L\.windSpeedMs\) : ''/);
// 2. 강풍: 실황일 때만, 기상청 강풍주의보 기준 14 m/s (놀이 바람 모드만으로는 없음)
assert.match(src, /WIND_WARN = 14/); assert.match(src, /else if \(live && L\.windSpeedMs >= WIND_WARN\) k = 'wxWind';/);
assert.match(find('wxWind')[2], /14 m/);
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
assert.equal(fmt(find('wxWind')[1], { s: '제주', w: 17 }), '강풍 주의, 지금 제주 바람 초속 17 m');
// 3. 무더위는 체감온도(실황 apparent_temperature)로: 기상청 폭염특보 기준이 체감온도 33도
assert.match(src, /\(live \? \(L\.feelsLive \?\? c\) >= 33 :/);
const wx = fs.readFileSync(new URL('../public/app-ext/weather.js', import.meta.url), 'utf8');
assert.match(wx, /current=[^&]*apparent_temperature/); assert.match(wx, /const num = \(v, d = null\) => Number\.isFinite\(v\) \? v : d/);
assert.match(wx, /liveData\.feelsLive = num\(cur\.apparent_temperature\)/);
// 4. 실황 미세먼지 나쁨, 매우 나쁨(lib/air-grade.js, 환경부 등급)이면 실제 수치 글, 놀이 뿌연 날은 예전 글
assert.match(src, /import \{ aqGrade(, pollenLevel)? \} from '\.\.\/lib\/air-grade\.js';/);
assert.match(src, /k = !live && !W\.climOn \? 'wxHaze' : W\.dustY \? 'wxYellow' : aqGrade\(L\.pm25, L\.pm10\) >= 3 \? 'wxDustV' : aqGrade\(L\.pm25, L\.pm10\) >= 2 \? 'wxDust' : 'wxHaze';/);
for (const k of ['wxDust', 'wxDustV']) { const t = find(k); assert.ok(t, k); assert.match(t[1], /지금 \{s\} PM2\.5 \{a\}, PM10 \{m\}/); assert.ok(en[t[1]] && en[t[2]], k + ' en'); assert.match(t[2], /에어코리아/); }
assert.equal(fmt(find('wxDustV')[1], { s: '대구', a: 40, m: 210 }), '미세먼지 매우 나쁨, 지금 대구 PM2.5 40, PM10 210');
// 5. 전국에 뜨는 날씨 글에는 서울 한 곳(한강) 이야기를 넣지 않음
for (const k of ['wxHaze', 'wxHeat', 'wxHeatX', 'wxHeatG', 'wxDust', 'wxDustV', 'wxYellow', 'wxWind', 'wxCold', 'wxColdG']) assert.doesNotMatch(find(k).join(' '), /한강/, k);
// 6. 소식이 없을 때 글도 지금 있는 시도
assert.equal(ev.t.none, '지금은 조용한 {s}입니다.'); assert.ok(en[ev.t.none]);
assert.equal((src.match(/ui\.note\(fmt\(T\.none, \{ s: readerSido\(\) \|\| '서울' \}\)\)/g) || []).length, 3);
// 7. 무더위 글의 숫자도 체감온도
assert.match(find('wxHeat')[1], /체감 \{c\}도/); assert.match(src, /c: c != null \? round\(k === 'wxHeat' \|\| k === 'wxHeatX' \? L\.feelsLive \?\? c : c\)/);
assert.match(src, /k = live && \(L\.feelsLive \?\? c\) >= 38 \? 'wxHeatX' : 'wxHeat'/, '체감 38 이상 폭염중대경보 글');
// 8. 열대야: 실황 6~9월 밤 25도 이상
assert.match(src, /else if \(\(live \? c : W\?\.climOn \? L\.tempC : null\) >= 25 && K\.m >= 6 && K\.m <= 9 && \(h >= 21 \|\| h < 6\)\) k = 'wxTrop';/);
for (const k of ['wxTropG', 'wxIcyG', 'wxDryG', 'wxDustG', 'wxDustVG', 'wxYellowG']) { const t = find(k); assert.ok(t && en[t[1]] && en[t[2]], k + ' en'); assert.match(t[2], /추정/); assert.doesNotMatch(t.join(' '), /\{[a-z]\}/, k + ': 평년 글에는 실황 숫자 자리 없음'); }
{ const t = find('wxTrop'); assert.ok(t && en[t[1]] && en[t[2]]); assert.match(t[1], /지금 \{s\}/); assert.doesNotMatch(t.join(' '), /한강/); }
// 9. 실황 강한 비, 많은 눈: 실제 값 글, 놀이 비, 눈은 예전 글. 같은 줄의 뿌연 날 분기가 살아 있어야 함
assert.match(src, /k = live && L\.precipMm >= 15 \? 'wxRainL' : 'wxRain'; else if \(mode === 'snow'\) k = live && L\.snowCm >= 1 \? 'wxSnowL' : 'wxSnow'; \/\*[^*]*\*\/ else if \(mode === 'haze'[ )]/);
for (const k of ['wxRainL', 'wxSnowL']) { const t = find(k); assert.ok(t && en[t[1]] && en[t[2]], k); assert.match(t[1], /지금 \{s\}/); }
// 10. 황사(weather.dustY: 실황 PM10 나쁨 이상, PM2.5/PM10 0.35 아래)면 황사 글이 먼저
{ const t = find('wxYellow'); assert.ok(t && en[t[1]] && en[t[2]], 'wxYellow en'); assert.match(t[1], /지금 \{s\} PM10 \{m\}/); assert.match(t[2], /추정/);
  assert.equal(fmt(t[1], { s: '인천', m: 320, a: 60 }), '황사, 지금 인천 PM10 320, PM2.5 60');
  assert.match(src, /k === 'wxDustV' \|\| k === 'wxYellow' \? \.8/); }
// 11. 오존주의보(실황 오존 236 ㎍/㎥, 11~18시): ppm 값 글, 강풍 다음 차례
{ const t = find('wxOzone'); assert.ok(t && en[t[1]] && en[t[2]], 'wxOzone en'); assert.doesNotMatch(t.join(' '), /한강/);
  assert.equal(fmt(t[1], { s: '대구', o: '0.131' }), '오존주의보 수준, 지금 대구 오존 0.131 ppm');
  assert.match(src, /else if \(live && L\.o3 >= 236 && h >= 11 && h < 18\) k = 'wxOzone';/);
  assert.match(src, /o: live \? \(\(L\.o3 \?\? 0\) \/ 1963\)\.toFixed\(3\) : ''/); }
// 12. 도로 살얼음(weather.icy, 실황, 5~10시)
{ const t = find('wxIcy'); assert.ok(t && en[t[1]] && en[t[2]], 'wxIcy en'); assert.doesNotMatch(t.join(' '), /한강/);
  assert.equal(fmt(t[1], { s: '강원', c: -3 }), '출근길 살얼음 주의, 지금 강원 기온 -3도');
  assert.match(src, /else if \(\(live \|\| W\?\.climOn\) && W\.icy && h >= 5 && h < 10\) k = 'wxIcy';/); }
// 13. 메마른 낮(실황 습도 30% 이하, 10~5월, 10~18시): 습도 값 글, 살얼음 다음 차례
{ const t = find('wxDry'); assert.ok(t && en[t[1]] && en[t[2]], 'wxDry en'); assert.doesNotMatch(t.join(' '), /한강/); assert.match(t[2], /실효습도/);
  assert.equal(fmt(t[1], { s: '경북', h: 22 }), '공기가 메말랐어요, 지금 경북 습도 22%');
  assert.match(src, /else if \(\(live \? L\.rhLive : W\?\.climOn \? W\.rh : null\) <= DRY_RH && \(live \? L\.rhLive != null : W\?\.climOn\) && \(K\.m <= 5 \|\| K\.m >= 10\) && h >= 10 && h < 18 && T\.wxDry\) k = 'wxDry';/);
  assert.ok(src.indexOf("k = 'wxDry'") > src.indexOf("k = 'wxIcy'")); assert.match(src, /h: live \? round\(L\.rhLive \?\? 0\) : ''/); }
console.log('news-live-wind OK');
// 10. 첫눈: 실황 눈이 그 겨울 그 시도에서 처음 온 날만 (sv.fs), 많은 눈은 그대로
{ const t = find('wxFirst'); assert.ok(t && en[t[1]] && en[t[2]], 'wxFirst en'); assert.match(t[1], /지금 \{s\}/);
  assert.ok(src.includes("if (k === 'wxSnow' && (live || W?.climOn) && T.wxFirst) { const sk = (K.m >= 7 ? K.y : K.y - 1) + ':' + region()[0];"));
  assert.ok(src.includes("if (sv.fs[sk] === K.key) k = 'wxFirst';")); assert.ok(src.includes('!/^wx(Rain|Snow|First)/.test(k)'));
  console.log('news first snow ok'); }
// 11. 첫 영하: 다른 날씨 글이 없는 실황 아침에 그 겨울 그 시도 처음 0도 아래
{ const t = find('wxFirstIce'); assert.ok(t && en[t[1]] && en[t[2]]); assert.match(t[1], /지금 \{s\}/); assert.match(t[2], /\{c\}도/);
  assert.ok(src.includes("if (!k && (live ? c != null && c < 0 : W?.climOn && L.tempC < 0) && h >= 5 && h < 10 && T.wxFirstIce) {"));
  /* 평년 날씨(climOn)에서도 첫 영하, 첫눈: 첫 영하는 숫자 없는 G 글 */ const g = find('wxFirstIceG'); assert.ok(g && en[g[1]] && en[g[2]]); assert.doesNotMatch(g.join(' '), /\{c\}/); assert.match(g[2], /추정/);
  assert.ok(src.includes("if (k === 'wxSnow' && (live || W?.climOn) && T.wxFirst) {")); console.log('news first ice ok'); }
// 풍랑(실황 파고 3 m 넘음): 강풍 다음 차례
{ const t = find('wxSea'); assert.ok(t && en[t[1]] && en[t[2]], 'wxSea en'); assert.doesNotMatch(t.join(' '), /한강/);
  assert.equal(fmt(t[1], { s: '제주', g: '3.6' }), '풍랑 주의, 지금 제주 앞바다 물결 3.6 m');
  assert.match(src, /else if \(live && L\.waveM > 3\) k = 'wxSea';/); assert.match(src, /g: live && typeof L\.waveM === 'number' \? L\.waveM\.toFixed\(1\) : ''/); console.log('wxSea OK'); }
// 평년보다 7도 넘게 다름(weather.anomC): wxAnomUp, wxAnomDn
{ for (const k of ['wxAnomUp', 'wxAnomDn']) { const t = find(k); assert.ok(t && en[t[1]] && en[t[2]], k); assert.match(t[1], /지금 \{s\} 평년보다 \{d\}도/); assert.doesNotMatch(t.join(' '), /한강/); }
  assert.match(src, /Math\.abs\(W\.anomC\) >= 7 && h >= 9 && h < 21 && T\.wxAnomUp\) k = W\.anomC > 0 \? 'wxAnomUp' : 'wxAnomDn';/); console.log('wxAnom OK'); }
// 짙은 안개(W.foggy: 실황 코드 45, 48 또는 평년 새벽 안개): 뿌연 공기(wxHaze) 대신 안개 글, 평년이면 G 글(추정 표시)
{ for (const k of ['wxFog', 'wxFogG']) { const t = find(k); assert.ok(t && en[t[1]] && en[t[2]], k + ' en'); } assert.match(find('wxFogG')[2], /추정/);
  assert.match(src, /else if \(mode === 'haze' && W\.foggy && T\.wxFog\) k = 'wxFog';/); assert.ok(src.indexOf("k = 'wxFog'") < src.indexOf("k = !live && !W.climOn ? 'wxHaze'")); console.log('fog news OK'); }
// 평년 날씨(climOn)의 미세먼지 나쁨, 황사 날도 등급 소식(G 글, 숫자 없음)
assert.ok(src.includes("else if (mode === 'haze') k = !live && !W.climOn ? 'wxHaze' :")); console.log('news clim dust ok');
