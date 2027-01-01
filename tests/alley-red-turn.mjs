// 골목 들머리(public/traffic-ext/alleys.js, 큰길에서 갈라지는 길)에서 적색에 우회전하는 차. node tests/alley-red-turn.mjs
// 들머리(큰길에서 갈라지는 길)의 끝에는 큰길 교차로의 자리가 없다. 거기서 적색에 우회전하려는 차가 오류를 내면 그 프레임의 교통이 통째로 멈춘다(헬기, 구급차까지)
// 자리: 여의도 37.5265, 126.9340. 게임에서 이 오류가 났던 곳
import assert from 'node:assert/strict';
import { realTraffic } from './helpers/real-traffic.mjs';
let clock = 1e6; performance.now = () => clock += .02;
const X = -4103.5, Z = 4469;
const { traffic: T, st, run, tick } = await realTraffic([[X, Z]], 4, true);
document.getElementById = undefined;
st.pos.set(X, 0, Z); T.onTeleport(st.pos); run(30);
for (let k = 0; k < 400 && !(T.alleys?.stats.builds && !T.alleys.busy); k++) { await tick(5); run(4); }
const A = T.alleys;
{
  const stems = A.list.filter(e => e.ly.k === 1 && e.ly.of.el >= 0); assert.ok(stems.length, 'stems on roads with a light'); let red = 0;
  for (const e of stems) { e.el = e.ly.of.el; e.ea = e.ly.of.ea; e.sr = 2; } // 정지선을 지나 어귀가 나오는 곳처럼: 게임에서는 정밀도로지도의 정지선이 물러나 있는 교차로가 그렇다
  const a = T.agents.find(a => a.active && a.edge && !a.isBus && !a.sr && !a.pursuit && !a.em);
  for (const e of stems.slice(0, 12)) for (let i = 0; i < 100; i++) { a.active = true; a.edge = e; a.nf = a.nx = a.n2 = a.n2e = a.rc = null; a.respawn = 0; a.bx = -1; a.lane = 0; a.motion[0] = Math.max(0, e.L - 6); a.motion[1] = a.motion[2] = 0; a.turn = 2; a.nf = e; a.nx = A.list.find(n => n.u === e.v && !n.ly.k) || null; a.rtW = 2; run(1); red++; }
  a.respawn = 1; run(30); console.log(`[PASS] right turns on red at ${Math.min(12, stems.length)} mouths past a stop line, ${red} frames`);
}
process.exit(0);
