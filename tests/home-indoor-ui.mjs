// 집 안 화면 규칙 (정적 검사): public/home/home.js 가 숨기는 바깥 전용 버튼 id가 실제로 있고,
// 바깥 전용 키(변신 G, 차 F, 차고 V, 경주 Y, 지하철 U, 버스 B, 큰 지도 M, 자동 비행 Z, 낙하산 P)를 막는지 본다.
// 브라우저 검사: 집에 들어간 뒤 __game.home.critic() 이 빈 배열이어야 한다.
import fs from 'node:fs';
const src = fs.readFileSync('public/home/home.js', 'utf8');
const ids = JSON.parse(src.match(/const OUT_IDS = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const keys = JSON.parse(src.match(/const OUT_KEYS = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const pool = ['index.html', 'public/mobile/mobile.js', 'src/main.js', 'src/map.js'].map(f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '').join('\n');
const fails = [];
for (const id of ids) if (!pool.includes(id)) fails.push(`hidden id "${id}" no longer exists (renamed?)`);
for (const k of ['KeyG', 'KeyF', 'KeyV', 'KeyY', 'KeyU', 'KeyB', 'KeyM', 'KeyZ', 'KeyP']) if (!keys.includes(k)) fails.push(`outdoor key ${k} not blocked indoors`);
for (const id of ['mb-btn-car', 'mb-btn-fly', 'fleet-btn']) if (!ids.includes(id)) fails.push(`outdoor button ${id} not hidden indoors`);
if (!/T\.ui\.out/.test(src)) fails.push('indoor bar has no go-outside button');
if (fails.length) { console.error('[FAIL] home indoor UI\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`[PASS] home indoor UI: ${ids.length} outdoor buttons hidden, ${keys.length} keys blocked, exit button present`);
