// 차량 충돌, 오픈월드식 차량 탈취, 1인칭 시점, 차 지붕 타기, 뛰어내리기, 차 라디오
// Vite 번들 밖 모듈(public/interact와 같은 방식): 시작 버튼 뒤 한 번 받으므로 400KB JS 예산에 들어가지 않습니다.
// 탈취 동작 단계(접근, 문 열기, 손 뻗기, 끌어내기, 타기, 문 닫기)와 끌려 나온 운전자가 넘어지는 흐름은
// yj-yu/kaist-rpg vehicles.js beginEntry/animateEntry, combat.js ejectDriver (@de93cb56) 를 옮겨
// 이 게임의 교통 인스턴스 차량(src/traffic agents)과 플레이어 차(src/fleet)에 맞게 다시 썼습니다.
import { createStanding, ledge, local as localOn, spot as spotOn, topOf } from './car-climb.js';
import { createStreetTops } from './street-tops.js';
import { createStreetDecks, streetCovers } from './street-decks.js';
import { TOP, BOLLARD, CANOPY, DOCKS, DOCK_TOP, meetPosts } from './street-posts.js';
import { sayAt, aboard } from '../npc/speech-bubble.js';
import { createStreetBikes, lightBox } from './street-bikes.js';
import { CABS, along, busGate, climb, createGate, modelDoor, places, streetDoor } from './door-spot.js';

export function createCarjack(g) {
  const { THREE, st, keys, camera, velVec, toast } = g, P = st.pos, C = st.car, D = document;
  const { sin, cos, atan2, hypot, abs, min, max, random, PI, exp } = Math;
  const G = () => window.__game || {}, tr = () => G().traffic, fl = () => G().fleet;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, f) => a + (b - a) * f, ease = f => f * f * (3 - 2 * f);
  const wrap = a => atan2(sin(a), cos(a)), face = (a, b, f) => a + wrap(b - a) * f;
  const LS = 'seoulworld-rpg.carjack.v1';
  let save = {}; try { save = JSON.parse(localStorage.getItem(LS) || '{}'); } catch {}
  const store = () => { try { localStorage.setItem(LS, JSON.stringify(save)); } catch {} };
  const pick = a => a[(random() * a.length) | 0];
  // 교통 차 부품(parts.js: 순찰차 무늬, 운전석 문 삼각형): 따로 받아 둔다. 못 받으면 무늬 없이, 문은 예전 판으로 동작
  let prints = null;
  import(new URL('./parts.js', import.meta.url).href).then(m => { prints = m.createParts(THREE); }).catch(() => {});
  // 차와 사람이 닿는 계산(traffic-ext/street-contact.js): 거리 보행자, 경찰관과 같은 식으로 내린 사람도 치인다. 못 받으면 치이지 않을 뿐
  let sc = null;
  import(new URL('../traffic-ext/street-contact.js', import.meta.url).href).then(m => { sc = m; }).catch(() => {});
  // 횡단보도 위에 있는가(traffic-ext/manners.js). 못 받으면 어디서나 무단횡단으로 볼 뿐
  let atZebra = () => 0;
  import(new URL('../traffic-ext/manners.js', import.meta.url).href).then(m => { atZebra = m.atZebra; }).catch(() => {});
  // 차 안의 사람과 유리(occupants.js). 못 받으면 예전처럼 빈 차로 보일 뿐
  let oc = null, panes = null;
  import(new URL('./occupants.js', import.meta.url).href).then(m => { panes = m.createPanes(THREE); oc = m; }).catch(() => {});
  // 체력과 쓰러진 사람 목록(life/casualties.js), 내 체력 표시(life/health-hud.js). 못 받으면 예전처럼 넘어졌다 일어난다
  let CA = null, harmOf = () => 0, feetOf = null, STREET = 6, RIDER = 12, CABIN = 18, BLAST = 130, healthHud = null;
  import(new URL('../life/casualties.js', import.meta.url).href).then(m => { ({ harmOf, feetOf, STREET, RIDER, CABIN, BLAST } = m); CA = m.casualties;
    // 아무도 구하러 오지 못했다: 정신을 잃은 사이 병원으로 옮겨진다. 교통이 켜져 있으면 ambulance.js가 먼저 맡는다
    CA.on((k, e) => { if (k === 'unrescued') setTimeout(() => { if (e.state === 'down') import(new URL('../life/blackout.js', import.meta.url).href).then(b => b.faint(e, { toast })).catch(() => {}); }, 0); });
  }).catch(() => {});
  // 주먹 싸움(life/fight.js): 시민, 뛰어온 경찰관, 끌려 나온 운전자, 검문 경찰관을 칠 수 있다. 못 받으면 주먹이 없을 뿐
  let fight = null;
  import(new URL('../life/fight.js', import.meta.url).href).then(m => {
    fight = m.createFight({ st, velVec, coll: g.coll, toast, casualties: () => CA, people: strikables, shake: v => { shake = max(shake, v); },
      free: () => !jack && !exitA && !knock && !fling && !me && !G().hands?.busy && !G().loose?.load && !tr()?.dispatch?.custody?.pursuit?.subdue?.phase });
    G().ensureUi?.()?.then?.(u => u?.addHelp?.('주먹 싸움', m.HELP));
  }).catch(() => {});
  // 먼저 인사하기(life/greet.js): 숫자 1~8 몸짓에 앞에 있는 시민이 답한다. 못 받으면 인사가 없을 뿐
  let hello = null;
  import(new URL('../life/greet.js', import.meta.url).href).then(m => {
    hello = m.createGreet({ st, free: () => !jack && !exitA && !knock && !fling && !me && !fight?.busy && !st.doing && !G().hands?.busy && !G().loose?.load && !(tr()?.wanted?.level > 0),
      people: () => { const N = G().npc, L = []; for (const list of [N?.active, N?.crowd]) for (const a of list || []) if (a.npc && !a.ab && !(a.kdT > 0) && abs(a.x - P.x) < 7 && abs(a.z - P.z) < 7) L.push(a);
        const S = N?.ambient?.sim; if (S) for (let i = 0; i < S.N; i++) if (S.ch[i] && abs(S.x[i] - P.x) < 7 && abs(S.z[i] - P.z) < 7) L.push({ x: S.x[i], y: S.y[i], z: S.z[i] }); return L; } }); // 이름 없는 행인도 답한다(npc/ambient-events.js)
    G().ensureUi?.()?.then?.(u => u?.addHelp?.('인사와 몸짓', m.HELP));
  }).catch(() => {});
  let others = null; import(new URL('../life/blow.js', import.meta.url).href).then(m => { others = m.within; }).catch(() => {});
  function strikables() {
    const L = [], N = G().npc, PU = tr()?.dispatch?.custody?.pursuit; if (N?.room?.fists()) return N.room.strikables(); // 실내: 벽 너머 거리 사람은 닿지 않는다
    if (N?.strike) for (const list of [N.active, N.crowd]) for (const a of list || []) if (abs(a.x - P.x) < 4 && abs(a.z - P.z) < 4 && N.strikable(a)) L.push({ ref: a, kind: 'citizen', x: a.x, y: a.y, z: a.z, hit: (h, x, z) => N.strike(a, h, x, z) });
    for (const o of PU?.officers || []) if (!o.down && (o.n.d || o.lim.length) && abs(o.x - P.x) < 4 && abs(o.z - P.z) < 4) L.push({ ref: o, kind: 'officer', x: o.x, y: o.y, z: o.z, hit: (h, x, z) => PU.strike(o, h, x, z) });
    for (const n of [npc, officer]) if (n?.d && !n.fl && !n.ca && !/approach|pulled|down/.test(n.ph || '')) { const p = n.o.position; L.push({ ref: n, kind: n === officer || n.cop ? 'officer' : 'driver', x: p.x, y: p.y, z: p.z, hit: (h, x, z) => punched(n, h, x, z) }); }
    if (others) L.push(...others(P)); return L; // 이름 없는 행인, 가게 앞 상인, 구급대원, 사고 운전자, 버스킹 연주자(life/blow.js)
  }
  // 차에서 내린 사람이 주먹에 맞았다: 비틀거리다 맞서거나 달아나고, 체력이 바닥나면 차에 치였을 때처럼 쓰러져 구급차를 기다린다
  function punched(n, harm, nx, nz) {
    const cop = n === officer || n.cop, p = n.o.position; n.key ??= 'cj' + ++laidN;
    if (cop && !n.hitOnce) { n.hitOnce = true; tr()?.wanted?.add?.(1, LT('rObstruct')); }
    if (CA.hurt(n.key, cop ? harm * .8 : harm) <= 0) { if (cop) tr()?.wanted?.add?.(1, LT('rCopFight')); lay(n, { vx: nx * 1.6, vy: .8, vz: nz * 1.6, spin: .5 }, true, cop); return 'down'; }
    n.d.acts?.start('hit'); p.x += nx * .15; p.z += nz * .15; g.coll?.push?.(p, .3, p.y + .5); n.hitT = max(n.hitT || 0, .6);
    if (n === npc && !cop) { if (n.brave ??= random() < .5 || n.kind === 'chase') { if (n.ph !== 'chase') say(pick(ANGRY), 2); n.ph = 'chase'; } else { if (n.ph !== 'flee') say(pick(FLEE), 2); n.ph = 'flee'; } n.t = 0; }
    return 'hit';
  }
  import(new URL('../life/health-hud.js', import.meta.url).href).then(m => { healthHud = m.createHealthHud(D); }).catch(() => {});
  const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

  // ---- 문구 ----
  const T = {
    take: '빼앗기', takeCop: '순찰차 빼앗기', takeParked: '세워 둔 차 훔치기', takeBike: '세워 둔 오토바이 훔치기', alarm: '🚨 도난 경보가 울립니다', parkedTheft: '주차 차량 도난', jacked: '🚗 차량 탈취! ({n}대째)', bail: '🤸 달리는 차에서 뛰어내렸습니다',
    fpOn: '👁 1인칭 시점 (C 키로 되돌리기)', suitOn: '👁 AI 보조 화면 (V 키로 되돌리기)', fpOff: '🎥 3인칭 시점', hit: '😵 차에 치였습니다!', healed: '🚑 치료를 받고 일어났어요', cash: '💰 글러브박스에서 {w}원을 찾았습니다',
    radioOff: '📻 라디오 끔', theft: '차량 탈취', copTheft: '순찰차 탈취', witness: '목격자 신고', punch: '👊 퍽! 운전자가 반격했습니다', bang: '✊ 쾅쾅! 운전자가 창문을 두드립니다',
    helpT: '차량 탈취, 시점',
    help: [['가까운 차 빼앗기 (세워 둔 차 포함), 내리기 (달리는 중이면 뛰어내리기)', 'F'], ['1인칭, 3인칭 시점 바꾸기 (걷기, 운전)', 'C'], ['1인칭 AI 보조 화면 (슈트 비행)', 'V'], ['끝까지 확대하면 1인칭, 축소하면 3인칭', '휠'], ['운전 중 라디오 채널 바꾸기', 'R'], ['운전 중 높이 뛰어 0.7초 넘게 날면 스턴트 보너스', ''], ['운전 중 도색 (3,000원, 경찰 없으면 수배 해제)', 'P'], ['택시를 몰면 손님이 노란 기둥에서 기다림', ''], ['차고(V)에서 구급차, 소방차를 고르면 119 출동 임무', ''], ['운전 중 네온 언더글로우 (2,000원, 색 바꾸기)', 'Shift+P'], ['차 지붕에 뛰어올라 타고 가기', 'Space']],
  };
  const FLEE = ['으악! 내 차!', '경찰 불러요!!', '할부도 안 끝났는데!', '보험 처리 되나...', '거기 서!', '오늘 세차했단 말이야!', '블랙박스 다 찍혔어!'];
  const ANGRY = ['너 거기 안 서?!', '내 차 내놔!', '내려! 당장 내려!', '번호판 외웠어!'];
  const COP = ['공무집행 방해야!', '정지! 순찰차 돌려놔!', '본부, 순찰차 탈취 발생!'];
  const ITEMS = ['🧾 주차 위반 딱지 세 장이 나왔습니다', '🍬 글러브박스에 사탕 한 봉지', '🗺️ 2009년판 서울 지도가 있습니다', '🕶️ 선글라스를 찾았습니다', '📼 트로트 메들리 카세트테이프'];
  const fmt = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k] ?? '');

  // ---- 화면 요소: 탈취 안내 버튼(모바일은 눌러서 실행), 말풍선 ----
  const css = 'position:fixed;z-index:45;font:600 14px/1.3 system-ui,sans-serif;color:#fff;';
  const prompt = Object.assign(D.createElement('button'), { type: 'button', id: 'cj-prompt' }); // 창이 열리면 숨김 (ui.css body.ui-modal)
  prompt.style.cssText = css + 'left:50%;bottom:168px;transform:translateX(-50%);display:none;padding:8px 14px;border-radius:18px;border:1px solid #ffd23f;background:rgba(20,22,28,.82);cursor:pointer';
  prompt.onclick = () => { f(); prompt.blur(); };
  const bubble = D.createElement('div');
  bubble.style.cssText = css + 'display:none;pointer-events:none;padding:5px 10px;border-radius:12px;background:#fff;color:#111;transform:translate(-50%,-100%);white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.35)';
  D.body.append(prompt, bubble);

  // ---- 차 크기 ----
  // 사양에 길이,폭,높이가 빠진 차(기본 차, 로딩 전 대체 객체)도 승용차 크기로 채운다. 빠지면 위치가 NaN이 되어 화면이 검게 된다.
  const curSpec = () => { const s0 = fl()?.currentSpec; return s0 ? { ...s0, length: +s0.length || 4.6, width: +s0.width || 1.85, height: +s0.height || 1.5, kind: s0.kind || 'car' } : null; };
  const specOf = id => fl()?.specs?.[id];
  const agDims = ag => { const s = specOf(ag.model); return [(+ag.len || 4.6) * 0.5, (+ag.wid || 1.85) * 0.5, ag.im?.winter ? 3.18 : ag.isBus ? 3.1 : +s?.height || 1.5]; };
  const agents = () => tr()?.agents || [];

  // ---- 1. 차는 통과할 수 없음 + 지붕 위에 서서 타고 가기 + 빠른 차에 치이면 날아감 ----
  // 차의 실제 겉모양(보닛, 앞유리, 지붕, 트렁크)은 car-climb.js 가 안다. 표에 없는 차종은 평평한 상자로 본다.
  let lastDt = 1 / 60, fling = null;
  const tops = createStanding({ P, st }), near8 = []; let nearN = 0, surfed = null;
  // 벤치, 화분, 탁자, 분수 턱처럼 사람이 올라설 수 있는 거리 물건(street-tops.js). 차와 같은 방법으로 딛고 선다
  const things = createStreetTops({ P, st, coll: () => G().streamer?.collider, tops, dt: () => lastDt, ground: (x, z) => G().surfaceAt(x, z), moving: velVec });
  // 치이는 것은 차가 제 속도(vx, vz)로 플레이어 쪽으로 HIT(시속 8 km, 추정) 넘게 다가와 부딪힐 때만이다.
  // 서 있거나 슬금슬금 구르는 차, 지나가는 차의 옆면은 플레이어가 뛰어가 부딪혀도 막기만 한다.
  const HIT = 2.2;
  function solidBox(cx, cy, cz, yaw, hl, hw, h, vx, vz, who, model, pitch = 0) {
    const fx = sin(yaw), fz = cos(yaw), dx = P.x - cx, dz = P.z - cz;
    if (abs(dx) > hl + hw + 4 || abs(dz) > hl + hw + 4) return;
    const c = near8[nearN] ||= {}; nearN++; c.who = who; c.x = cx; c.y = cy; c.z = cz; c.yaw = yaw; c.hl = hl; c.hw = hw; c.h = h; c.vx = vx; c.vz = vz; c.model = model; c.pitch = pitch;
    const a = dx * fx + dz * fz, s = dx * -fz + dz * fx, R = 0.36, pa = hl + R - abs(a), ps = hw + R - abs(s);
    if (tops.was !== who && !(pa > 0 && ps > 0)) return;
    const at = tops.step(c, lastDt); if (at !== 'beside' || !(pa > 0 && ps > 0)) return;
    let nx, nz, pen;
    // 닿은 면: 이번 프레임에 나중에 넘어 들어온 면(street-contact.js touch와 같은 계산). 이미 겹쳐 있었으면 얕은 쪽.
    // 얕은 쪽만 보면 앞 모서리 옆에서 스친 것이 앞 범퍼에 받힌 것으로 잡힌다.
    const rx = vx - velVec.x, rz = vz - velVec.z, ra = rx * fx + rz * fz, rs = rx * -fz + rz * fx;
    const ta = ra * a > 0 ? pa / abs(ra) : Infinity, ts = rs * s > 0 ? ps / abs(rs) : Infinity, tm = lastDt * 2;
    if (min(ta, ts) <= tm ? ta < ts : pa < ps) { const sg = a >= 0 ? 1 : -1; nx = fx * sg; nz = fz * sg; pen = pa; }
    else { const sg = s >= 0 ? 1 : -1; nx = -fz * sg; nz = fx * sg; pen = ps; }
    if (!st.onGround && st.vy < 0 && !(hypot(vx, vz) > 1)) pen = min(pen, 3 * lastDt); // 보닛에서 내려서는 몸을 한 번에 밀어내지 않는다
    P.x += nx * pen; P.z += nz * pen;
    const riding = st.bike && st.mode === 'walk';
    const closing = rx*nx + rz*nz, struckBy = vx*nx + vz*nz > HIT && closing > HIT;
    if (riding && !fling && struckBy && !jack) {
      const mass = specOf(who?.model)?.mass || 1.5;
      const dv = 1.08*closing*mass/(mass+.09);
      st.dropBike?.(velVec.x+nx*dv, velVec.z+nz*dv, min(5,1+dv*.24));
      fling = { vx: velVec.x*.72+nx*dv*.62+nz, vz: velVec.z*.72+nz*dv*.62-nx, t: 0, spin: 1 };
      st.vy = min(6,2+dv*.22); st.onGround = false; shake = .3;
      CA?.hurt('player', harmOf(closing));
      if (who?.motion && !who.parked) {
        who.motion[1] = max(0,who.motion[1]-dv*.09/mass);
        who.motion[2] = max(who.motion[2],1.2);
      }
    } else if (struckBy && !riding && !fling && !jack && !knock) {
      knockDown(nx, nz, closing, (who?.isBus ? 11 : specOf(who?.model)?.mass) || 1.5, who);
    }
  }
  // ---- 1a. 차에 치인 플레이어: 범퍼에서 거리 보행자와 같은 식(street-contact.js strikePerson)으로 받은 속도로 날아가 구르고,
  //   쓰러져 있다가(크게 다치면 더 오래) 일어난다. 그동안 걷기 조작은 멈춘다(st.seat). 사람 몸무게 73 kg, 버스 11 t는 추정.
  //   보통 운전자는 치고 나서 선다(아래 brakeAfterHit). 주의를 놓친 운전자(RECK)는 그대로 지나간다(뺑소니).
  let knock = null;
  function knockDown(nx, nz, closing, M, who) {
    const nrm = min(19, 1.08 * closing * M / (M + 0.073)), tg = (random() - 0.5) * min(4, nrm * 0.25);
    knock = { vx: nx * nrm + nz * tg, vz: nz * nrm - nx * tg, vy: min(7, 1.5 + nrm * 0.28), spin: min(7, 2 + nrm * 0.29), roll: random() < 0.5 ? -1 : 1,
      t: 0, land: 0, ang: 0, yaw: st.yaw, hurt: closing > 14 };
    P.y += 0.15; st.vy = 0; st.onGround = false; velVec.set(0, 0, 0); shake = 0.35; toast(T.hit); CA?.hurt('player', harmOf(closing));
    globalThis.__koopSfx?.impact?.('person', closing, P.x, P.z);
    if (who?.motion && !who.parked && reckSeen.get(who) >= RECK) braking.set(who, who.spawnN);
    st.seat = knockCtl;
  }
  // 터진 차에서 내린 운전자: 폭발에 밀려 차 반대쪽으로 넘어졌다가 일어난다(속도는 추정)
  let inWreck = false;
  function stepBlast() {
    const was = inWreck; inWreck = !!C.wrecked && st.mode === 'drive';
    if (!was || inWreck || st.mode !== 'walk' || knock || jack || exitA || C.boat || P.y > ground(P) + 1) return;
    const dx = P.x - C.pos.x, dz = P.z - C.pos.z, d = hypot(dx, dz) || 1;
    knock = { vx: dx / d * 4.2, vz: dz / d * 4.2, vy: 2.6, spin: 3, roll: random() < .5 ? -1 : 1, t: 0, land: 0, ang: 0, yaw: st.yaw, hurt: false };
    P.y += .15; st.vy = 0; st.onGround = false; velVec.set(0, 0, 0); shake = .4; st.seat = knockCtl; CA?.hurt('player', BLAST); // 터진 차 안에 있던 사람은 크게 다친다
  }
  // ---- 1a-2. 내 체력: 바닥나면 쓰러진 채 구급대원을 기다린다 (life/casualties.js). 혼자 일어나지는 않는다.
  //   세게 부딪힌 차 안에서는 다치기만 하고, 튕겨 나온 뒤에 쓰러진다(에어백과 안전띠, 단순화). 한 번에 잃은 속도의 제곱만큼 깎이고(casualties.js RIDER, CABIN), 0이 될 때만 쓰러진다. 권능으로 날거나 순간이동하면 겨우 추스른 것으로 친다.
  let me = null, meX = 0, meZ = 0, carHp = 100, carId = null, blastN = 0;
  const ME = 'player';
  function stepHealth(dt) {
    globalThis.__koopWitness?.step(dt); // 누가 보고 신고하는가 (life/witness.js)
    if (!CA) return;
    CA.step(dt);
    if (st.mode === 'drive' && !C.raceMode && !C.raceLock) {
      const now = C.hp ?? 100, imp = (carHp - now) / 2.4 + 3; // fleet-damage.js hit()의 역산: 부딪힌 세기 m/s
      if (carId === C.id && !C.wrecked && imp > 7 && !/car|bus|truck|moto/.test(curSpec()?.kind) /* 차와 오토바이는 부딪힌 세기를 바로 안다: throwMe, ejectRider */) CA.setHp(ME, max(5, CA.hp(ME) - 100 * (imp / 17) ** 2));
      carHp = now; carId = C.id;
    } else carId = null;
    for (const b of CA.blasts) if (b.n > blastN) { blastN = b.n; if (st.mode === 'walk' && !me && !st.stay) { const h = CA.blastHarm(b, P); if (h > 0 && !knock && !fling && !jack && !exitA) { const d = hypot(P.x - b.x, P.z - b.z) || 1; knockDown((P.x - b.x) / d, (P.z - b.z) / d, min(6, h / 12), 1.5); } CA.hurt(ME, h); } }
    if (me && (st.mode !== 'walk' || hypot(P.x - meX, P.z - meZ) > 25)) { me = null; CA.drop(ME); CA.setHp(ME, CA.ALONE); }
    meX = P.x; meZ = P.z;
    if (!me && CA.hp(ME) <= 0 && st.mode === 'walk' && !fling && !jack && !exitA && !st.bike && (!st.seat || st.seat === knockCtl)) {
      if (!knock) knock = { vx: 0, vz: 0, vy: 0, spin: 2, roll: 1, t: 0, land: 0, ang: 0, yaw: st.yaw, hurt: true };
      st.seat = knockCtl;
      me = CA.collapse({ who: 'player', key: ME, feet: true, pos: () => ({ x: P.x, y: P.y, z: P.z, yaw: knock?.yaw ?? st.yaw }),
        onUp: () => { me = null; toast(T.healed); if (knock) { knock.hurt = false; knock.land = knock.t - 2.2; } }, onAway: () => { me = knock = null; if (st.seat === knockCtl) st.seat = null; g.getPerson()?.rotation.set(0, st.yaw, 0); } }); // 구급차가 태우고 떠난다: 이어서 life/carried.js가 몸을 맡는다
    }
  }
  function knockCtl(dt) {
    const k = knock, person = g.getPerson();
    if (!k || st.mode !== 'walk' || jack || exitA) { if (k) { knock = null; person?.rotation.set(0, st.yaw, 0); } if (st.seat === knockCtl) st.seat = null; return false; }
    k.t += dt;
    const flat = !!me?.bed && !!G().avatar?.realistic, bed = me?.bed && (flat ? me.bed : feetOf(me.bed)); // 들것에 실려 있다. 실제 비율 몸은 허리를 축으로 스스로 눕는다
    if (!bed && k.bed) { const p = feetOf(k.bed); k.bed = null; P.x = p.x; P.z = p.z; k.ang = -PI / 2; }
    if (bed) { P.set(bed.x, bed.y, bed.z); k.yaw = bed.yaw; k.vx = k.vz = k.vy = 0; k.land ||= k.t; k.ang = flat ? 0 : -PI / 2; k.bed = flat ? { ...me.bed } : null; }
    else if (!k.land) {
      P.x += k.vx * dt; P.z += k.vz * dt; k.vy -= 9.8 * dt; P.y += k.vy * dt;
      g.coll?.push?.(P, 0.35, P.y + 0.5);
      k.ang -= k.spin * dt; k.yaw += k.roll * k.spin * 0.15 * dt;
      const gy = ground(P);
      if (P.y <= gy && k.vy <= 0) { P.y = gy; k.land = k.t; k.vy = 0; k.vx *= 0.4; k.vz *= 0.4; k.ang = wrap(k.ang); shake = max(shake, 0.2); }
    } else {
      const d = exp(-5 * dt); k.vx *= d; k.vz *= d; P.x += k.vx * dt; P.z += k.vz * dt;
      g.coll?.push?.(P, 0.35, P.y + 0.5); P.y = ground(P);
      k.ang += wrap(-PI / 2 - k.ang) * min(1, dt * 10);
    }
    // 쓰러져 있는 시간: 2.2초, 크게 다치면(14 m/s 넘게) 6초 (추정)
    const up = k.land && !me ? clamp((k.t - k.land - (k.hurt ? 6 : 2.2)) / 0.7, 0, 1) : 0, a = k.ang * (1 - ease(up));
    velVec.set(0, 0, 0); st.vy = 0; st.onGround = !!k.land; if (me) st.yaw = k.yaw; // 함께하기 친구에게도 같은 방향으로 누워 보인다
    if (person) {
      person.position.set(P.x, P.y + 0.12 * abs(sin(a)), P.z); person.rotation.set(a, k.yaw, 0, 'YXZ');
      const fl = k.land ? 0 : sin(k.t * 13) * 0.9; limbs(person, -1.6 + fl, -1.4 - fl, 0.4 - fl * 0.5, -0.3 + fl * 0.5);
    }
    if (up >= 1) { knock = null; st.seat = null; st.yaw = k.yaw; person?.rotation.set(0, k.yaw, 0); if (person) limbs(person, 0, 0, 0, 0); }
    return true;
  }
  Object.defineProperty(knockCtl, 'doing', { get() {
    const k = knock; if (!k) return null; if (k.bed) return { do: 'on_stretcher', still: true, lie: true }; if (!k.land) return { do: 'thrown', still: true, off: true };
    const up = me ? 0 : clamp((k.t - k.land - (k.hurt ? 6 : 2.2)) / .7, 0, 1); return up ? { do: 'duck', arg: { k: 1 - up }, still: true } : { do: 'sprawl', arg: { hurt: k.hurt }, still: true, lie: true };
  } });
  // ---- 1b. 길에 선 플레이어 앞에서 서지 않는 차: 60 m 안에 처음 들어올 때 차마다 한 번 정하고 80 m 넘게 멀어지면 잊는다.
  //   ag.reck인 차는 플레이어 앞에서 줄이지 않는다(src/traffic/index.js 장애물 kind 2를 건너뜀, manners.js foot).
  //   횡단보도 밖이나 빨간불에 차도에 있으면 열에 하나만 선다(GO, 게임 규칙으로 정한 값). 제대로 건너는 사람, 자전거, 붙들려 있거나
  //   쓰러진 사람은 주의를 놓친 운전(RECK, 추정)만 못 본다. 경광등을 켠 차, 추격 중인 순찰차, 부른 택시(ag.em)는 늘 선다.
  const GO = 0.9, RECK = 0.12, GRACE = 12, reckSeen = new Map(), braking = new Map();
  let lawT = 0, lawful = false, onBar = null, redT = 0;
  // 신호 없는 횡단보도, 보행 신호가 켜진 횡단보도, 켜져 있을 때 들어선 횡단보도(GRACE초 안에 마저 건넌다)
  function crossing(dt) {
    let bar = null, at = 0;
    const fx = sin(st.yaw), fz = cos(st.yaw), v = hypot(velVec.x, velVec.z), ux = v > .5 ? velVec.x / v : fx, uz = v > .5 ? velVec.z / v : fz;
    for (const n of G().npc?.walkNets || []) for (const p of n?.bars || []) {
      if (abs(p.x - P.x) > 40 || abs(p.z - P.z) > 40) continue;
      const k = atZebra(p, P.x, P.z, ux, uz); if (k > at) { at = k; bar = p; }
    }
    if (!bar) { onBar = null; return false; }
    const t = tr();
    if (!t?.pedLight?.(bar.x, bar.z) || t.pedGo(bar.x, bar.z, bar.ux, bar.uz)) { onBar = bar; redT = 0; return true; }
    return onBar === bar && (redT += dt) < GRACE;
  }
  function rollReck() {
    if (st.mode !== 'walk' || me /* 쓰러진 사람은 모두 보고 선다 */) { for (const ag of reckSeen.keys()) ag.reck = false; reckSeen.clear(); return; }
    if ((lawT += lastDt) > .2) { lawful = crossing(lawT); lawT = 0; }
    for (const ag of reckSeen.keys()) if (!ag.active || abs(P.x - ag.motion[4]) > 80 || abs(P.z - ag.motion[6]) > 80) { ag.reck = false; reckSeen.delete(ag); }
    const share = lawful || st.bike || st.seat ? RECK : GO;
    for (const ag of agents()) {
      if (!ag.active || !ag.edge) continue;
      let u = reckSeen.get(ag);
      if (u === undefined) {
        const m = ag.motion; if (abs(P.x - m[4]) > 60 || abs(P.z - m[6]) > 60) continue;
        reckSeen.set(ag, u = random());
      }
      ag.reck = u < share && !ag.sr && !ag.pursuit && !ag.em;
    }
  }
  // 사람을 친 운전자는 힘껏 밟아(7 m/s², 추정) 그 앞에 서서 3 ~ 7초 머문다. 주의를 놓친 비율만큼은 그대로 달아난다(knockDown).
  function brakeAfterHit() {
    for (const [ag, n] of braking) {
      const m = ag.motion, gone = !ag.active || ag.spawnN !== n || ag.skid;
      if (!gone && m[1] >= .4) { ag.reck = true; ag.ease = max(0, m[1] - 7 / 12); continue; } // 교통은 속도 차의 12배로 줄인다(manners.js soft). 날아간 사람 앞에서 제자리에 멎지 않게 reck를 켜 둔다
      if (!gone) { m[1] = 0; m[2] = max(m[2], 3 + random() * 4); }
      ag.ease = 999; ag.reck = false; if (reckSeen.has(ag)) reckSeen.set(ag, 1); braking.delete(ag); // 이제 앞을 보고 있다
    }
  }
  function solid(person, fromY, fall) {
    tops.begin(fromY, fall); nearN = 0; rollReck();
    const stepping = tr()?.boarding?.stepping; // 문으로 오르내리는 버스는 밀어내지 않는다
    for (const ag of agents()) {
      if (!ag.active || !ag.edge || ag === stepping) continue;
      const m = ag.motion;
      if (abs(P.x - m[4]) > 20 || abs(P.z - m[6]) > 20) continue; // 먼 차는 크기 배열을 만들기 전에 거른다(solidBox도 hl + hw + 1 밖은 무시)
      const [hl, hw, h] = agDims(ag);
      // 들이받혀 미끄러지는 차는 미끄러지는 속도, 멈춰 기다리는 차(m[2])는 0, 나머지는 달리는 속도
      const k = ag.skid, v = m[2] > 0 ? 0 : m[1];
      solidBox(m[4], m[5], m[6], m[9], hl, hw, h, k ? k.vx || 0 : sin(m[9]) * v, k ? k.vz || 0 : cos(m[9]) * v, ag, ag.model, m[10]);
    }
    // 골목에 세워 둔 차(traffic.parked)도 통과할 수 없고 지붕에 올라설 수 있다.
    for (const q of tr()?.parked || []) { const m = q.motion, k = q.skid; solidBox(m[4], m[5], m[6], m[9], q.len * 0.5, q.wid * 0.5, 1.5, k?.vx || 0, k?.vz || 0, q, abs(P.x - m[4]) + abs(P.z - m[6]) < 12 && q.im ? imKind(q.im)?.model : null, m[10]); }
    const sp = curSpec();
    if (sp && sp.kind !== 'boat' /* 배는 갑판을 걷는다: moving-solids.js */ && st.mode === 'walk' && !(jack && jack.swapped)) {
      solidBox(C.pos.x, C.pos.y - 0.1, C.pos.z, C.yaw + PI, sp.length * 0.5, (sp.body || sp.width) * 0.5, sp.height || 1.5, coast ? -sin(C.yaw) * coast.v : 0, coast ? -cos(C.yaw) * coast.v : 0, 'me', fl()?.currentId); // 사양에 길이,폭이 없는 차(기본 차 등)는 승용차 크기로: 없으면 위치가 NaN이 되어 화면이 검게 됨
    }
    if (st.mode === 'walk') things.step();
    onCar();
    if (!G().hands?.within) pushProps(P, 0.36, P.y); if (!G().hands?.busy) G().loose?.block?.(P, .26, true);
    if (fling) {
      const k = lastDt; fling.t += k;
      P.x += fling.vx * k; P.z += fling.vz * k; const d = exp(-2.2 * k); fling.vx *= d; fling.vz *= d;
      person.rotation.set(fling.spin * min(1.4, fling.t * 4), st.yaw, 0, 'YXZ');
      if (fling.t > 0.25 && st.onGround) { const { harm, spin } = fling; fling = null; person.rotation.set(0, st.yaw, 0);
        if (harm > 30) { knock = { vx: 0, vz: 0, vy: 0, spin, roll: 1, t: 0, land: 0, ang: -PI / 2, yaw: st.yaw, hurt: harm > 60 }; st.seat = knockCtl; } } // 꽤 다쳤으면 바로 서지 못하고 누웠다가 일어난다
    }
    person.position.copy(P);
  }
  // 차 위에 올라섰을 때와 달리는 차에서 떨어졌을 때. 철판 소리, 세워 둔 차의 경보, 운전자의 항의. 비율과 문턱은 추정.
  const MIND = ['운전자: "내려와요! 차 찌그러져요!"', '운전자: "거기서 뭐 하는 거예요?!"', '운전자: "빨리 안 내려와요?"'];
  const minded = new WeakSet();
  // v: how hard the feet came down on the metal
  function tread(who, v) {
    if (who?.flat) { if (v > .5) globalThis.__koopSfx?.cue?.('step_land', min(.5, .12 + v * .08), P.x, P.z); return; }
    if (v > 1) globalThis.__koopSfx?.impact?.('prop', v * .6, P.x, P.z);
    if (v > 1.5 && typeof who === 'object' && !who.maxSpeed && !minded.has(who) && random() < .35) { minded.add(who); alarmAt(who); }
  }
  // 달리는 지붕 위에서는 무릎을 굽히고 팔을 벌려 균형을 잡는다. 차가 서거나 도는 힘을 몸을 기울여 받는다
  const RIDE = { do: 'balance', over: true, still: false, arg: { k: 0, ahead: 0, left: 0, walk: false } }; let rideX = 0, rideZ = 0;
  function balance() {
    const v = tops.on ? hypot(tops.vx, tops.vz) : 0, a = RIDE.arg, pace = hypot(velVec.x, velVec.z), wall = !!tops.on?.who.thin, go = wall || v > 2 && pace < .3, e = min(1, lastDt * 6), ax = (tops.vx - rideX) / lastDt, az = (tops.vz - rideZ) / lastDt; rideX = tops.vx; rideZ = tops.vz;
    if (!go) { if (st.doing === RIDE) st.doing = null; a.k = a.ahead = a.left = 0; return; } if (!st.doing) { st.doing = RIDE; RIDE.fresh = true; }
    const s = sin(st.yaw), c = cos(st.yaw); a.walk = wall; a.k += ((wall ? .45 + .5 * min(1, pace) : min(1, .35 + v / 14)) - a.k) * e; if (hypot(ax, az) < 15) { a.ahead += (ax * s + az * c - a.ahead) * e; a.left += (ax * c - az * s - a.left) * e; }
  }
  function onCar() {
    const o = tops.on, who = o?.who; if (lastDt > 0) balance();
    if (!o) {
      const v = tops.end(lastDt); if (!v) return;
      if (v > 4.5 && !fling && !knock && !jack) { fling = { vx: tops.vx, vz: tops.vz, t: 0, spin: 1 }; st.vy = 1.5; st.onGround = false; shake = .2; CA?.hurt('player', harmOf(v * .5)); globalThis.__koopSfx?.impact?.('person', v, P.x, P.z); }
      tops.land(); return;
    }
    if (o.fresh) tread(who, o.fall);
    if (typeof who !== 'object' || !who.maxSpeed) return;
    const m = who.motion, v = m[2] > 0 ? 0 : m[1];
    if (v > 1 && surfed !== who) { surfed = who; toast('🏄 차 지붕 서핑!'); }
    if (v > 1.5 || o.a < o.hl * .1) return;
    // 보닛이나 앞유리에 사람이 있으면 앞이 안 보인다: 서서 기다리며 항의한다
    m[2] = max(m[2], .4);
    if (!minded.has(who)) { minded.add(who); globalThis.__koopHorn?.(m[4], m[6], { style: 'double', kind: who }); sayAt(pick(MIND), () => ({ x: m[4], y: m[5] + 1.9, z: m[6] }), toast, 'tip', who); }
  }
  function alarmAt(q) { const m = q.motion, kind = q.im && imKind(q.im)?.kind; toast(T.alarm); for (let i = 0; i < 9; i++) setTimeout(() => globalThis.__koopHorn?.(m[4], m[6], { style: 'tap', kind }), 250 + i * 850); }
  // 걸어서 다가가 손으로 짚고 올라갈 수 있는 차(interact/vault.js). 서 있는 차만. now(): 차가 움직이면 자리도 따라간다
  function ledgeAt(dx, dz, reach, foot = P.y) {     // foot: height of the ground the jump began on
    let best = null, B = null; const at = { x: P.x, y: foot, z: P.z };
    for (let i = 0; i < nearN; i++) { const c = near8[i]; if (hypot(c.vx, c.vz) > .6 || abs(c.y - P.y) > 1.2) continue; const l = ledge(c, P, dx, dz, reach); if (l && !(best?.edge <= l.edge)) { best = l; B = { ...c }; } }
    // 등받이 뒤에서는 못 올라가고, 누가 앉아 있거나 서 있는 자리도 비켜 둔다
    for (const c of things.look(foot).concat(decks.grips(P))) {
      if (!c.solid && abs(c.y - P.y) > 1.2 || c.back && localOn(c, P.x, P.z).s < -c.hw) continue; const l = ledge(c, at, dx, dz, reach); if (!l || best?.edge <= l.edge) continue;
      const q = spotOn(c, l.a, l.s), y = foot + l.rise;
      if (decks.ceil(q.x, q.z, y, y + 1.7) < Infinity) continue;
      if (!(G().npc?.active || []).some(p => hypot(p.x - q.x, p.z - q.z) < .5)) { best = l; B = c; }
    }
    const lip = decks.lip(at, dx, dz, reach, best?.edge);
    if (lip) {
      const q = lip.now();
      if (!(G().npc?.active || []).some(p => hypot(p.x - q.x, p.z - q.z) < .5)) return lip;
    }
    if (!best) return null; const who = B.who, m = typeof who === 'object' ? who.motion : null;
    return { ...best, now(o = {}) { if (m) { B.x = m[4]; B.y = m[5]; B.z = m[6]; B.yaw = m[9]; m[2] = who.maxSpeed ? max(m[2], .3) : m[2]; } spotOn(B, best.a, best.s, o); o.y = topOf(B, best.a, best.s); return o; }, stand() { tops.put(B, best.a, best.s); tread(who, 2); } };
  }
  // ---- 1b. 길거리 물체 충돌: 가로수 줄기, 가로등, 신호등, 전신주 기둥, 버스 정류장 벽, 지하철 출입구 벽 ----
  // 옥상,보도 소품(rooftop-props)과 건물은 이미 coll.push가 막는다. 나머지 InstancedMesh는 0.4초마다 플레이어 주변 50m만
  // 인스턴스 행렬을 읽어 원기둥(c)과 선분 벽(s)으로 4m 칸 색인에 넣고, 매 프레임 플레이어와 NPC를 밀어낸다.
  const SHELTER = [[-3.68, 0.68, 3.55, 0.68, 0.1], [3.55, -0.42, 3.55, 0.68, 0.08], [-3.68, -0.6, -3.68, 0.7, 0.12], [4.65, -0.45, 4.65, -0.45, 0.15]];
  function classify(o) {
    const n = o.name, pn = o.parent?.name || '';
    if (n === 'streetlights' || n === 'streetlights-tee' || n === 'traffic-light-poles') return 1;
    if (n === 'bus-stops') return 2;
    if (n === 'regional-metro-entrances') return 4;
    if (n === 'crossing-bollards') return 6;
    if (n === 'ddareungi-station') return 7;
    // A trunk pool is told by its slot (src/streamer.js treeSlot, as traffic-ext/road-impacts.js tells it). Its shape no longer says
    // it: once the detailed tree has taken the pool's place (props-ext/street-trees.js) a bare zelkova is 0.903 m, a pine 0.907 m
    // and a cherry 0.76 m across, past the limits below. A pool first looked at after that was never a trunk: whoever walked or
    // flew went through every tree of that kind.
    if (o.treeSlot) return o.treeSlot.endsWith('T') ? 3 : 0;
    // Ignore unrelated instances before reading their vertices back from the GPU.
    const tree = !n && pn === 'chunk-streamer', metro = pn === 'seoul-metro-network';
    // Not a mesh that changes its shape (morph targets): the numbers on apartment end walls (src/apt-numbers.js) passed for
    // utility poles, as three.js adds the box of every glyph to the model's, and stood as unseen posts beside the wall.
    const pole = !n && !pn && o.material?.type === 'MeshLambertMaterial' && !o.geometry?.morphAttributes?.position;
    if (!tree && !metro && !pole) return 0;
    // Several street instances can share the same shape after its vertices have left RAM.
    // Use an existing local box only while the position buffer is still the original.
    const g = o.geometry;
    if (!g.boundingBox || g.attributes?.position?.version) g.computeBoundingBox?.();
    const b = g.boundingBox;
    if (!b) return 0;
    if (tree && b.min.y < 0 && b.max.y < 0.9 && b.max.x < 0.36 && b.max.x - b.min.x < 0.7) return 3; // 가로수 줄기
    if (metro && b.max.x - b.min.x > 3.5 && b.max.z - b.min.z > 5 && b.min.y < 0) return 4; // 출입구 캐노피
    if (metro && b.max.y > 3.5 && b.max.x - b.min.x < 1) return 5; // 출입구 기둥 안내판
    if (pole && b.max.y > 8 && b.max.z - b.min.z < 1.4 && b.min.y < 0) return 1; // 전신주
    return 0;
  }
  const kindOf = o => o.userData.cjK ??= classify(o);
  const CELL = 4, grid = new Map(), obs = [];
  let obsT = 0, obsX = 1e9, obsZ = 1e9;
  const cellK = (x, z) => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096;
  function addOb(o) {
    obs.push(o);
    // Include the walker's radius even across a cell boundary.
    const r = o.r + (o.pk === 1 ? .55 : .45);
    const x0 = Math.floor((min(o.ax, o.bx) - r) / CELL), x1 = Math.floor((max(o.ax, o.bx) + r) / CELL);
    const z0 = Math.floor((min(o.az, o.bz) - r) / CELL), z1 = Math.floor((max(o.az, o.bz) + r) / CELL);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = (x + 4096) * 8192 + z + 4096; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(o); }
  }
  function rebuildObs() {
    grid.clear(); decks.clear(); obs.length = 0; obsX = P.x; obsZ = P.z;
    const R = 55, sc = G().scene; if (!sc) return;
    // Utility poles are told by the layer they belong to. Their shape no longer says it: the box of the model now takes in the
    // unfolded transformer and line fittings (morph targets), so classify() let every pole through and people walked through them.
    const poles = G().streetPoles?.mesh;
    sc.traverse(o => {
      if (!o.isInstancedMesh || !o.count) return;
      const sheet = (o.visible || o.streetBatch?.visible) && streetCovers.get(o.name);
      if (!sheet && !o.visible && o.name !== 'bus-stops' && o.name !== 'traffic-light-poles' && o.name !== 'crossing-bollards' && o.name !== 'ddareungi-station') return;
      const k = sheet ? 8 : o === poles ? 1 : kindOf(o); if (!k) return;
      // how high the post stands for whoever flies (street-posts.js). A trunk: its model, as tall as the tree was drawn
      const up = o === poles ? TOP.pole : k === 1 ? TOP[o.name] : k === 5 ? TOP.sign : k === 3 ? o.geometry.boundingBox?.max.y || .9 : 0;
      const a = o.instanceMatrix.array, segs = k === 2 ? SHELTER : k === 4 ? CANOPY : k === 7 ? DOCKS : null, high = k === 7 ? DOCK_TOP : 2.6;
      for (let i = 0; i < o.count; i++) {
        const j = i * 16, x = a[j + 12], y = a[j + 13], z = a[j + 14];
        if (abs(x - P.x) > R || abs(z - P.z) > R || !(a[j] || a[j + 2])) continue;
        if ((k === 1 || k === 3 || k === 6) && a[j + 5] < .3) continue;
        // A bollard at a crossing and the bicycles in a bike station were air: people, the player and the sky suit went through them.
        if (k === 6) { addOb({ ax: x, az: z, bx: x, bz: z, r: BOLLARD.r, cap: true, y0: y - 0.5, y1: y + BOLLARD.top, t: y + BOLLARD.top }); continue; }
        if (sheet) {
          decks.cover(a, j, false, null, sheet);
          // The two steel columns support the glass away from the shop wall.
          if (o.name === 'building-glass-canopy') for (const u of [-2.86, 2.86]) {
            const ax = x + a[j] * u + a[j+8] * 2.3, az = z + a[j+2] * u + a[j+10] * 2.3, top = y + a[j+5] * 3.62;
            addOb({ ax, az, bx:ax, bz:az, r:.085, y0:y-.25, y1:top, t:top });
          }
          if (o.name === 'apt-gate') for (const u of [-2.7, 2.7]) {
            const ax = x + a[j] * u, az = z + a[j+2] * u, top = y + a[j+5] * 3.5;
            addOb({ ax, az, bx:ax, bz:az, r:.61 * hypot(a[j], a[j+2]), y0:y-.55, y1:top, t:top });
          }
          continue;
        }
        if (!segs) { addOb({ ax: x, az: z, bx: x, bz: z, r: k === 3 ? 0.32 : k === 5 ? 0.3 : 0.2, y0: y - 0.5, y1: y + (k === 3 ? 3.2 : 4), t: up ? y + (k === 3 ? up * hypot(a[j + 4], a[j + 5], a[j + 6]) : up) : undefined }); continue; }
        // 인스턴스 회전(크기 제거)으로 지역 좌표 벽을 월드로
        const sx = hypot(a[j], a[j + 2]) || 1, c0 = a[j] / sx, s0 = a[j + 2] / sx, sz = hypot(a[j + 8], a[j + 10]) || 1, c2 = a[j + 8] / sz, s2 = a[j + 10] / sz;
        const W = (u, v) => [x + c0 * u * sx + c2 * v * sz, z + s0 * u * sx + s2 * v * sz];
        if (k === 2 || k === 4) {
          decks.cover(a, j, k === 2, o.geometry.attributes?.aRoof?.array[i]);
          if (k === 2) {
            // The seat in traffic-meta.shelterSpecs is 3.4 m wide. Round
            // the ends like the other fixtures without closing the aisle.
            const [ax, az] = W(-1.21, .37), [bx, bz] = W(1.81, .37);
            addOb({ ax, az, bx, bz, r: .19, cap: true, y0: y - .5, y1: y + .493, t: y + .493 });
          }
        }
        for (const [u0, v0, u1, v1, r] of segs) { const [ax, az] = W(u0, v0), [bx, bz] = W(u1, v1); addOb({ ax, az, bx, bz, r, cap: k === 7, y0: y - 0.5, y1: y + high, t: y + high }); }
      }
    });
    // 주차된 차: 행인(근거리 시민, 플레이어 45 m 안 원경 군중)이 차 몸을 뚫고 걷지 않고 돌아간다. 차 길이 방향 선분 + 반 폭 (캡슐, 단순화).
    // pk 표시: 플레이어 밀어내기(pushProps 기본)는 건너뛴다(차 충돌과 타기는 따로 처리)
    for (const q of G().traffic?.parked || []) {
      const m = q.motion, x = m?.[4], z = m?.[6]; if (!(abs(x - P.x) < R && abs(z - P.z) < R)) continue;
      const w = (q.wid || 1.85) / 2, h = max(0, (q.len || 4.7) / 2 - w), s = Math.sin(m[9]), c = Math.cos(m[9]);
      addOb({ ax: x - s * h, az: z - c * h, bx: x + s * h, bz: z + c * h, r: w, y0: m[5] - 0.5, y1: m[5] + 1.8, pk: 1 });
    }
    G().knock?.bodies?.(R, addOb); // 가게 앞 간판과 상자: 행인은 돌아가고, 플레이어는 부딪혀 넘어뜨린다 (interact/knock.js)
  }
  // The sky suit met walls only and flew through trunks, lamp and signal posts, utility poles and bus shelters. src/autofly.js asks
  // coll.slideFlight for what stands between two frames, so the posts on that way are added to its answer: what follows is what a
  // wall does there (autofly.js strike: thrown back, grip lost, turned along). The list is made anew every 0.4 s for 55 m round the
  // flyer, so up to about 135 m/s; above that a post can be missed.
  const slide0 = g.coll?.slideFlight, cellAt = (x, z) => grid.get(cellK(x, z));
  const decks = createStreetDecks(cellAt, obs);
  if (g.coll) g.coll.streetDecks = decks;
  if (slide0) g.coll.slideFlight = function (q, target, v, dt) {
    const x0 = q.x, z0 = q.z, wall = slide0.call(this, q, target, v, dt);
    return meetPosts(cellAt, x0, z0, target, v) || wall;
  };
  // 한 점(원 반지름 rr)을 물체 밖으로 밀어낸다. 밀었으면 [nx, nz] 반환. cars: 주차된 차(pk)도 포함
  const _n = [0, 0]; let _pkHit = 0; // _pkHit: 이번 avoid에서 주차된 차를 피했다 (a._pk: 원경 군중이 보도 폭 한계를 차 폭만큼 넓힌다)
  function pushProps(p, rr, y, cars, test = false) {
    const list = grid.get(cellK(p.x, p.z)); if (!list) return null;
    let hit = null;
    for (const o of list) {
      if (y < o.y0 - 1.6 || y > o.y1 || o.cap && y >= o.y1 - 1e-6 || o.pk && !cars) continue;
      const ex = o.bx - o.ax, ez = o.bz - o.az, L2 = ex * ex + ez * ez, t = L2 ? clamp(((p.x - o.ax) * ex + (p.z - o.az) * ez) / L2, 0, 1) : 0;
      const qx = o.ax + ex * t, qz = o.az + ez * t; let dx = p.x - qx, dz = p.z - qz; const need = o.r + rr, d2 = dx * dx + dz * dz;
      if (d2 >= need * need) continue;
      if (test) return true;
      const d = Math.sqrt(d2);
      if (d < 1e-4) { dx = -ez || 1; dz = ex; } const k = (need - d) / (hypot(dx, dz) || 1);
      p.x += dx * k; p.z += dz * k; _n[0] = dx; _n[1] = dz; hit = _n; if (o.pk === 1) _pkHit = 1;
    }
    return hit;
  }
  // NPC 길 비켜 가기: 가는 방향 1.4m 앞에 물체가 있으면 옆으로 미리 돌아가고(멈추지 않음), 닿으면 밀어낸다.
  function steerNpcs(dt) {
    const npcM = G().npc; if (!npcM) return;
    for (const list of [npcM.active, npcM.crowd]) if (list) for (let i = 0; i < list.length; i++) avoid(list[i], dt);
  }
  function avoid(a, dt) {
    {
      _pkHit = 0;
      if (!a || a.ab || a.sit || a.kdT > 0 || !(abs(a.x - P.x) < 70 && abs(a.z - P.z) < 70)) { if (a) { a._cx = a.x; a._cz = a.z; } return; }
      const vx = a.x - (a._cx ?? a.x), vz = a.z - (a._cz ?? a.z), sp = Math.sqrt(vx * vx + vz * vz);
      if ((sp > 1e-3 || a.alongX != null) && sp < 0.5) {
        const fx = a.alongX ?? vx / sp, fz = a.alongZ ?? vz / sp, ay = a.y ?? P.y;
        let side = 0, best = 9;
        const look = (list2) => { if (list2) for (const o of list2) {
          if (ay < o.y0 - 1.6 || ay > o.y1) continue;
          if (o.pk === 1 && a.alongX != null) {
            const ax = o.ax - a.x, az = o.az - a.z, bx = o.bx - a.x, bz = o.bz - a.z;
            const fa = ax * fx + az * fz, fb = bx * fx + bz * fz, along = min(fa, fb);
            // Project the whole parked vehicle on the pavement axes.
            // Keep following it until the back of the capsule is clear.
            const following = a.route?.ax === o.ax && a.route?.az === o.az;
            if (along < 4.3 && max(fa, fb) > (following ? -o.r - .25 : -.3) && (!a.vehicle || along < a.near)) {
              const la = az * fx - ax * fz, lb = bz * fx - bx * fz;
              const left = min(la, lb) - o.r - .41, right = max(la, lb) + o.r + .41;
              if (left < .14 && right > -.14) {
                a.vehicle = o; a.near = along; a.far = max(fa, fb); a.left = left; a.right = right;
              }
            }
            continue;
          }
          const ex = o.bx - o.ax, ez = o.bz - o.az, L2 = ex * ex + ez * ez, px = a.x + fx * 0.9, pz = a.z + fz * 0.9;
          const t = L2 ? clamp(((px - o.ax) * ex + (pz - o.az) * ez) / L2, 0, 1) : 0, qx = o.ax + ex * t - a.x, qz = o.az + ez * t - a.z;
          const ahead = qx * fx + qz * fz, lat = qx * -fz + qz * fx;
          if (ahead > 0 && ahead < 1.6 && abs(lat) < o.r + 0.45 && ahead < best) { best = ahead; side = lat >= 0 ? -1 : 1; if (o.pk === 1) _pkHit = 1; }
        } };
        const l0 = grid.get(cellK(a.x, a.z)), l1 = grid.get(cellK(a.x + fx * 1.6, a.z + fz * 1.6));
        look(l0);
        if (l1 !== l0) look(l1);
        if (a.alongX != null) {
          const l2 = grid.get(cellK(a.x + fx * 3.7, a.z + fz * 3.7));
          if (l2 !== l1) look(l2);
        }
        // 플레이어도 비켜 간다
        const qx = P.x - a.x, qz = P.z - a.z, ah = qx * fx + qz * fz, lt = qx * -fz + qz * fx;
        if (st.mode === 'walk' && !a.givingWay && ah > 0 && ah < 1.8 && abs(lt) < 0.8 && ah < best) { best = ah; side = lt >= 0 ? -1 : 1; }
        // 고른 쪽을 잠시 기억해 좌우로 흔들리지 않게 한다
        if (side) { if (a._sdT > 0) side = a._sd; else { a._sd = side; } a._sdT = 1.2; }
        else a._sdT = (a._sdT || 0) - dt;
        if (side && !(a._esc > 0)) { const k = min(1.3, (1.6 - best) * 2.6 + 0.6) * dt; a.x += -fz * side * k; a.z += fx * side * k; }
        // 막힘 탈출: 1초 동안 0.35m도 못 나가면 1.5초 동안 옆으로 크게 돌아간다. 필드 이름은 npc.js의 것(_st, _sx, _sz)과 겹치면 안 된다: 겹치면 잘 걷던 시민이 막힌 줄 알고 돌아선다
        // Only with a thing in the way (_sdT). Behind other people they wait: escaping there slid them sideways and back.
        if ((a._avT = (a._avT || 0) + dt) > 1) { if (!a._esc && !a.givingWay && a._sdT > 0 && hypot(a.x - (a._avX ?? a.x + 9), a.z - (a._avZ ?? 0)) < 0.35) { a._esc = 1.5; a._ed = a._sd || (random() < 0.5 ? 1 : -1); a._ex = -fz; a._ez = fx; } a._avT = 0; a._avX = a.x; a._avZ = a.z; }
        if (a._esc > 0) { a._esc -= dt; const k = 1.3 * dt; a.x += a._ex * a._ed * k - fx * 0.4 * k; a.z += a._ez * a._ed * k - fz * 0.4 * k; if (a._esc <= 0) a._esc = 0; }
      }
      pushProps(a, 0.3, a.y ?? P.y, 1); a._pk = _pkHit; G().loose?.block?.(a);
      const body = G().contact;
      if (body && st.mode === 'walk' && !jack && !knock) { const w = dt > 0 ? 1 / dt : 0, hard = abs(a.x - P.x) < 1 && abs(a.z - P.z) < 1 ? body.meet(a, dt, sp < 0.5 ? vx * w : 0, sp < 0.5 ? vz * w : 0) : 0; if (hard) shake = max(shake, 0.16 * hard); }
      else if (st.mode === 'walk') { const dx = a.x - P.x, dz = a.z - P.z, r2 = dx * dx + dz * dz; if (r2 < 0.62 * 0.62 && r2 > 1e-6 && abs((a.y ?? P.y) - P.y) < 1.5) { const d = Math.sqrt(r2); a.x += dx / d * (0.62 - d); a.z += dz / d * (0.62 - d); } }
      a._cx = a.x; a._cz = a.z;
    }
  }

  // The crowd reads the same direction and speed for the whole step.
  const walker = {};
  avoid.walking = () => {
    if (st.mode !== 'walk' || st.seat || st.inCar || st.bike || !st.onGround) return null;
    const speed = hypot(velVec.x, velVec.z);
    if (speed < .4 || speed > 2.2) return null;
    walker.ux = velVec.x / speed; walker.uz = velVec.z / speed;
    walker.speed = speed; walker.y = P.y;
    return walker;
  };

  // At walking speed a person about to cross our path can shorten a
  // step and pass behind us. A sidestep around our *current* position
  // would instead keep them in front of us as we move. Return Infinity
  // to use ordinary avoidance. Distances in metres, speeds in m/s.
  // The approach angle, walking speeds and lookahead are estimates.
  avoid.passBehind = (x, y, z, fx, fz, pace, clearance, yielding, player = avoid.walking()) => {
    if (!player || abs(y - player.y) > 1.5) return Infinity;
    const { ux, uz, speed } = player;
    const across = fx * uz - fz * ux;
    if (abs(across) < .5) return Infinity; // nearly parallel or head-on
    const dx = x - P.x, dz = z - P.z;
    const side = dx * uz - dz * ux, distance = -side / across;
    if (distance <= 0 || distance > 2.2) return Infinity;
    // A walker already committed to the crossing must carry on or
    // dodge. Use the crowd's 3 m/s² braking limit to check room to stop.
    if (!yielding && abs(side) < clearance + abs(across) * pace * pace / 6) return Infinity;
    // Distances along the two paths to their intersection. If the
    // player is already clear or the walker will clear first, go on.
    const ahead = (dx + distance * fx) * ux + (dz + distance * fz) * uz;
    if (ahead < -clearance || ahead > speed * 1.5 || pace * ahead > speed * distance + clearance * (speed + pace)) return Infinity;
    // Allow up to half a second to ease off before the player's lane.
    return max(0, abs(side) - clearance) / (abs(across) * .5);
  };

  // Test proposed positions without pushing anyone or changing contact state.
  const stance = { x: 0, z: 0 };
  avoid.clear = (x, z, y) => {
    stance.x = x; stance.z = z;
    return !pushProps(stance, .36, y, 1, true);
  };

  // st.onWalk는 휴대폰 따릉이도 쓰므로, 덮어써도 함께 불리게 감쌉니다.
  let otherWalk = st.onWalk || null;
  Object.defineProperty(st, 'onWalk', {
    configurable: true, get: () => onWalk, set: fn => { otherWalk = fn === onWalk ? otherWalk : fn; },
  });
  // NaN 방지: 위치가 유한하지 않게 되면 마지막 정상 위치로 되돌린다
  const goodP = P.clone(), goodC = C.pos.clone();
  const finite3 = v => Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
  function guardNaN() {
    if (finite3(P)) goodP.copy(P); else { P.copy(goodP); st.vy = 0; fling = null; g.getPerson()?.position.copy(P); console.warn('[carjack] player position was NaN, restored'); }
    if (finite3(C.pos)) goodC.copy(C.pos); else { C.pos.copy(goodC); C.speed = 0; coast = null; }
  }
  // dt: the time of the step that has just moved the player. lastDt is the frame before (update runs later in the frame), and
  //   distance of this step over the time of the last one read as half speed after every long frame: the run fell back to a walk
  function onWalk(person, mv, dt, fromY, fall) { const step = dt > 0 ? min(dt, .05) : lastDt; st.bikeDt = step; otherWalk?.(person, mv, step); solid(person, fromY, fall); if (!jack && !knock && !fling) { G().contact?.walked(step); fight?.walked(step, person); person.position.copy(P); if (st.sink) person.position.y -= st.sink; } guardNaN(); }

  // ---- 2. 탈취할 차 찾기 ----
  function nearest(r = 3.4) {
    let best = null, bd = r;
    if (st.mode !== 'walk' || jack || G().traffic?.riding) return null;
    // 내 차가 더 가까우면 F는 원래대로 내 차에 탄다
    const sp = curSpec();
    if (sp && abs(C.pos.y - P.y) < 5) { const fx = -sin(C.yaw), fz = -cos(C.yaw), dx = P.x - C.pos.x, dz = P.z - C.pos.z, a = dx * fx + dz * fz, s = dx * -fz + dz * fx; bd = min(bd, hypot(max(0, abs(a) - sp.length / 2), max(0, abs(s) - sp.width / 2))); }
    for (const ag of agents()) {
      if (!ag.active || !ag.edge || !ag.model || ag.skid || ag.condition === 0) continue;
      const m = ag.motion; if (abs(m[5] - P.y) > 2.2) continue;
      const [hl, hw] = agDims(ag), fx = sin(m[9]), fz = cos(m[9]), dx = P.x - m[4], dz = P.z - m[6];
      if (abs(dx) > 9 || abs(dz) > 9) continue;
      const a = dx * fx + dz * fz, s = dx * -fz + dz * fx, d = hypot(max(0, abs(a) - hl), max(0, abs(s) - hw));
      if (d < bd) { bd = d; best = ag; }
    }
    // 세워 둔 차(traffic.parked): 운전자 없이 문을 따고 탄다. 휴게소와 주차장 출입 차(고정 주차 칸 없음)는 스스로 움직이므로 빼고,
    // 차량 사양이 없는 차종(크레인 등)은 같은 모양으로 몰 수 없으므로 뺀다.
    for (const q of tr()?.parked || []) {
      if (!q.im || q.i == null || q.skid || q.condition === 0 || !specOf(imKind(q.im)?.model)) continue;
      const m = q.motion; if (abs(m[5] - P.y) > 2.2) continue;
      const dx = P.x - m[4], dz = P.z - m[6];
      if (abs(dx) > 9 || abs(dz) > 9) continue;
      const fx = sin(m[9]), fz = cos(m[9]), a = dx * fx + dz * fz, s = dx * -fz + dz * fx, d = hypot(max(0, abs(a) - q.len * 0.5), max(0, abs(s) - q.wid * 0.5));
      if (d < bd) { bd = d; best = parkedAg(q); }
    }
    const b = bikes.near(P, bd); // 보도와 가게 앞에 세운 오토바이
    return b ? parkedAg(b.bike) : best;
  }
  // 세워 둔 차를 교통 차와 같은 모양으로 감싼다(begin, swapIn, dressAs가 그대로 쓴다). 탈 때 traffic.takeParked가 자리를 비운다.
  // 훔친 세운 차: 교통 칸을 숨기고 그 자리를 traffic.parked.gone(0.25 m 단위 키)에 적는다. 교통은 칸을 다시 고를 때(30 m마다)
  // 이 자리를 건너뛰므로 세션 동안 빈자리로 남는다(400곳 넘으면 오래된 것부터 지움). 고르는 사이에 항목이 바뀌었으면 같은 자리로 다시 찾는다.
  const bikes = createStreetBikes({ THREE, game: G });
  function takeParked(q) {
    if (q.take) return q.take();
    const list = tr()?.parked; if (!list) return false;
    const key = p => p.bayKey ?? (Math.round(p.motion[4] * 4) + ',' + Math.round(p.motion[6] * 4)), k = key(q), gone = list.gone ||= new Set();
    gone.add(k); if (gone.size > 400) gone.delete(gone.values().next().value);
    const r = list.find(p => p.i != null && key(p) === k); if (!r) return false;
    list.splice(list.indexOf(r), 1);
    r.im.setMatrixAt(r.i, new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -9999, 0)); r.im.instanceMatrix.needsUpdate = true;
    return true;
  }
  // 차종(모델, 버스 여부)은 같은 인스턴스 메시를 쓰는 달리는 교통 차에서 읽는다.
  const pkAg = new WeakMap(), pkKind = new WeakMap();
  const imKind = im => pkKind.get(im) || pkKind.set(im, agents().find(a => a.im === im)).get(im);
  const parkedAg = q => pkAg.get(q) || pkAg.set(q, { parked: q, active: true, edge: q.edge, motion: q.motion, len: q.len, wid: q.wid,
    model: imKind(q.im).model, kind: imKind(q.im).kind, isBus: imKind(q.im).isBus, police: false, im: q.im, paint: q.paint, get slot() { return q.i; } }).get(q);

  // ---- 운전자 (거리 시민과 같은 아바타, 좌석에서 내릴 때도 한 몸을 유지) ----
  const mats = {};
  const mat = c => (mats[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  const box = (w, h, d, c, x, y, z, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
  let npc = null;
  const headPoint = new THREE.Vector3();
  // 운전자(순찰차면 근무복 경찰관)는 빼앗기 안내가 뜬 차에 대해 미리 받아 둔다(warmDriver). 처음 받는 아바타가 늦으면
  //   끌어내는 순간 빈 좌석에서 아무도 나오지 않았다(순찰차 탈취). 받는 동안은 손잡이를 당기며 잠깐 기다린다(stepJack reach).
  const driverId = ag => 'driver-' + ag.model + '-' + ag.slot + '-' + ag.edge?.id;
  const uniformOf = ag => ag.kind === 'swat' ? '#17181b' : ag.police || ag.kind === 'policecoach' ? '#283e60' : ag.isBus || ag.hw ? '#597996' : null;
  // 구급차, 소방차, 견인차, 청소차, 단속차, 배달 오토바이에서는 그 일을 하는 사람이 나온다(driver-wear.js). null: 사복이나 uniformOf
  const WORKS = /^(ambulance|firetruck|garbage|sweeper|tow|enforce)$/, works = ag => WORKS.test(ag.kind) || !!(ag.isBus || ag.hw || ag.im?.riderSlots);
  let wearing = null, lines = null; const wardrobe = () => wearing ||= import('./driver-wear.js').then(m => { lines = m.linesOf; return m; }).catch(e => { wearing = null; throw e; });
  let pre = null;
  function warmDriver(ag) {
    if (pre && pre.ag === ag && pre.id === driverId(ag)) return;
    if (pre) releaseCitizen(pre.n);
    pre = null;
    if (!ag || ag.parked || !ag.edge) return;
    const n = { o: new THREE.Group(), own: true };
    pre = { ag, id: driverId(ag), n };
    loadCitizen(n, pre.id, uniformOf(ag), ag);
  }
  function prepareDriver(j) {
    // Snapshot identity before the traffic slot is reused. No extra model on boot.
    const uuid = j.u = driverId(j.ag), hot = pre && pre.ag === j.ag && pre.id === uuid && !pre.n.closed ? pre.n : null;
    if (pre && !hot) releaseCitizen(pre.n);
    pre = null;
    const o = hot?.o || new THREE.Group();
    o.name = 'carjack-driver';
    const n = npc = Object.assign(hot || { o }, { ph: 'approach', t: 0, j, job: j.ag.kind, cop: j.cop, kind: j.cop || random() < .3 ? 'chase' : 'flee',
      say: '', sayT: 0, seat: 1, speed: 0, pose: { gesture: 'none', yaw: j.yaw } });
    if (!hot) loadCitizen(n, uuid, uniformOf(j.ag), j.ag);
  }
  let keep = () => {}, releaseBody; // keepDoing 은 모듈을 받은 뒤에 쓴다
  // 얼굴과 옷은 뛰어 쫓는 경찰관과 같은 모듈이 정한다(npc/citizen-double.js).
  function loadCitizen(n, uuid, uniform, ag = null) {
    if (!G().avatar?.makeDouble && !G().ensureAvatar) { n.failed = true; return; } // 아바타 관리자가 없는 판: 기다리지 않는다
    // A failed module fetch must neither lock the controls nor leave an invisible pursuer.
    import('../npc/citizen-double.js').then(async m => {
      keep = m.keepDoing; releaseBody = m.releaseCitizen;
      const dress = ag && works(ag) && await wardrobe().then(w => w.wearOf(ag), () => null);
      if (!n.closed) return dress ? m.loadPerson(n, look => dress(look, uuid), G()) : m.loadCitizen(n, uuid, uniform, G());
    }).catch(() => { n.failed = true; });
  }
  function releaseCitizen(n) {
    if (releaseBody) return releaseBody(n);
    // A driver can be gone before the avatar module arrives.
    if (!n || n.closed) return;
    n.closed = true;
    n.o.removeFromParent();
    n.d?.dispose(); // The avatar manager owns the shared geometry and materials.
    n.d = null;
  }
  function dropNpc() {
    releaseCitizen(npc);
    npc = null; bubble.style.display = 'none';
  }
  function passenger(role, x, z) {
    const o = new THREE.Group();
    o.name = role;
    G().scene?.add(o);
    const n = { o, own: true };
    loadCitizen(n, role + '-' + Math.round(x) + '-' + Math.round(z));
    o.userData.release = () => releaseCitizen(n);
    o.userData.body = n;
    o.userData.wave = dt => n.d?.step(dt, 0, 'Wave');
    return o;
  }
  function say(text, t = 2.2) { if (npc) { npc.say = text; npc.sayT = t; npc.width = null; } }

  // ---- 3. 탈취 연출 ----
  let jack = null, door = null, coast = null, shake = 0;
  let copR = null, copT = 0;
  function doorLeaf() {
    if (door?.hinge) return door;
    const hinge = new THREE.Group(), leaf = new THREE.Group(); hinge.add(leaf);
    door = { hinge, low: box(0.06, 0.55, 1, 0x888888, 0, 0.42, 0.5, leaf), win: box(0.04, 0.42, 0.9, 0x1d232b, 0, 0.92, 0.48, leaf) };
    door.win.material = new THREE.MeshStandardMaterial({ color: 0x1d232b, roughness: 0.15, metalness: 0.4, transparent: true, opacity: 0.75 });
    return door;
  }
  // 도장색: 교통 차 무늬(skin)의 인스턴스 색, 없으면 차 모델에서 가장 넓은 몸체 재질색
  function paintOf(F) {
    let col = null, big = 0;
    if (skin) {
      col = new THREE.Color();
      skin.m.getColorAt(0, col);
      // 지역 차량의 도색은 한 채널에 본체와 띠가 함께 들어 있다.
      if (col.r > 1.5) col.setRGB(...col.toArray().map(v => Math.floor(v - 2) % 256 / 255));
    } else {
      F.root.traverse(o => { if (o.isMesh && o.material?.color && o.geometry && o !== door?.low && o !== door?.win) { o.geometry.computeBoundingBox?.(); const b = o.geometry.boundingBox, v = b ? (b.max.x - b.min.x) * (b.max.z - b.min.z) : 0; if (v > big) { big = v; col = o.material.color; } } });
    }
    return col;
  }
  // 운전석 앞문(door-N, userData.side 1)을 연다. 교통 무늬(skin)를 입은 차는 길거리에서 보이던 그 형상 그대로다:
  // 차종(변형 포함)마다 구워 둔 문 삼각형 범위(traffic-parts.json)만 따로 그려 경첩을 따라 돌린다.
  // 내 차에서 내릴 때는 플레이어 모델의 문 부품을 돌린다. 문이 없는 차(소방차, 화물 트럭 등)만 예전 판.
  const driverDoor = model => { let src = null; model.traverse(o => { if (!src && o.isMesh && /^door-\d+$/.test(o.name) && o.userData.side === 1) src = o; }); return src; };
  function realDoor(F) {
    const model = F.root.children.find(seatModel);
    if (!model) return null;
    if (door?.model === model && door.src?.parent) return door;
    hideDoor();
    const src = driverDoor(model);
    if (!src) return null;
    return (door = { model, src, leaf: src, id: model.userData.fleetId, mode: src.userData.mode || 'swing', base: src.rotation.clone(), at: src.position.clone() });
  }
  function skinDoor() {
    if (door?.skin === skin.m && door.geo === skin.m.geometry) return door;
    hideDoor();
    const geo = skin.m.geometry, idx = geo.index, n = idx ? idx.count : geo.attributes.position.count;
    const { from, tris = n / 3 } = geo.userData, info = prints?.door(skin.base, tris); // 찌그러진 외장은 삼각형이 나뉘어 있다(app-ext/car-dents.js)
    if (!info) return null;
    const [t0, tn] = info.door, at = j => (idx ? idx.getX(j) : j), body = [], leaf = [];
    for (let j = 0; j < n; j++) { const t = j / 3 | 0, k = from ? from[t] : t; (k >= t0 && k < t0 + tn ? leaf : body).push(at(j)); }
    // 문짝 형상은 무늬 형상의 정점 자료를 같이 쓰고 삼각형 목록만 따로 갖는다(셰이더 분류, 신호, 색 모두 같음)
    const big = geo.attributes.position.count > 65535, I = a => new THREE.BufferAttribute(big ? new Uint32Array(a) : new Uint16Array(a), 1);
    const lg = new THREE.BufferGeometry();
    for (const k in geo.attributes) lg.setAttribute(k, geo.attributes[k]);
    lg.setIndex(I(leaf));
    const mesh = new THREE.InstancedMesh(lg, skin.m.material, 1), col = new THREE.Color();
    mesh.name = 'carjack-door'; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
    mesh.setMatrixAt(0, new THREE.Matrix4());
    if (skin.m.instanceColor) { skin.m.getColorAt(0, col); mesh.setColorAt(0, col); }
    skin.m.add(mesh);
    const d = { skin: skin.m, geo, mesh, idx0: idx, leaf: new THREE.Object3D(), id: skin.base, mode: info.mode, base: new THREE.Euler(...info.rot), at: new THREE.Vector3(...info.at),
      parent: new THREE.Matrix4(), print: skin.prints?.[info.name] };
    d.leaf.position.copy(d.at); d.leaf.rotation.copy(d.base); d.leaf.updateMatrix();
    d.restInv = d.leaf.matrix.clone().invert();
    geo.setIndex(I(body));
    if (d.print) mesh.add(d.print);
    return (door = d);
  }
  // 문 동작은 굽는 모델 라이브러리(scripts/lib/fleet-bake/models.js door())와 같다: 여닫이는 바깥으로 1.12 rad,
  // 걸윙은 A필러 밑의 기울어진 축으로 들리고, 미닫이는 바깥으로 7.7 cm 나온 뒤 뒤로 0.83 m 밀린다
  const WING = { cab_2s: [new THREE.Vector3(.71, -.58, .13).normalize(), 1.30], roadster: [new THREE.Vector3(.91, -.46, .15).normalize(), 1.36] };
  const _q = new THREE.Quaternion(), _q0 = new THREE.Quaternion();
  // 문짝: 차 왼쪽(운전석) 앞문. 열린 각도(라디안)만큼 경첩을 돈다. 여닫이는 바깥으로, 걸윙(butterfly)은 위로 들린다.
  function showDoor(spec, ang) {
    const F = fl(); if (!F?.root) return;
    const d = skin ? skinDoor() : realDoor(F);
    if (!d) return showSlab(spec, ang);
    const f = clamp(ang / 1.15, 0, 1), p = d.leaf;
    if (d.mode === 'slide') { p.rotation.copy(d.base); p.position.set(d.at.x + min(1, f * 5) * .077, d.at.y, d.at.z - .83 * f); }
    else if (d.mode === 'butterfly' && WING[d.id]) { const [ax, max0] = WING[d.id]; p.quaternion.copy(_q.setFromAxisAngle(ax, f * max0)).multiply(_q0.setFromEuler(d.base)); }
    else p.rotation.set(d.base.x, d.base.y - f * 1.12, d.base.z);
    // 무늬 형상의 문짝: 모델 좌표에서 (열린 자세) x (닫힌 자세)^-1
    if (d.mesh) { p.updateMatrix(); d.mesh.matrix.multiplyMatrices(d.parent, p.matrix).multiply(d.restInv); d.mesh.matrixWorldNeedsUpdate = true; }
  }
  // 문 부품이 없는 차: 몸체색 판
  function showSlab(spec, ang) {
    const F = fl(), d = doorLeaf();
    if (d.hinge.parent !== F.root) {
      F.root.add(d.hinge);
      const col = paintOf(F);
      if (col) { if (!d.own) { d.low.material = d.low.material.clone(); d.own = true; } d.low.material.color.copy(col); }
    }
    // 문짝 자료가 없는 형상(저화질의 줄인 모델 등)도 판은 그 차의 진짜 문 자리에 단다
    const w = spec.width, h = spec.height || 1.5, at = jack?.at || exitA?.at, tall = at?.top ? (at.top - at.low) / 1.03 : clamp(h / 1.5, 0.8, 1.25), dl = at?.leaf || min(1.15, spec.length * 0.24);
    d.hinge.position.set(-w * 0.5 - 0.01, at?.top ? at.low - .145 * tall : max(0.05, h * 0.12), at?.hinge != null ? -at.hinge : -spec.length * 0.12);
    d.hinge.scale.set(1, tall, dl);
    d.hinge.rotation.y = -ang; d.hinge.visible = ang > 0.02;
  }
  function hideDoor() {
    gateway.shut();
    if (!door) return;
    if (door.hinge) { door.hinge.visible = false; door.hinge.removeFromParent(); }
    if (door.src) {
      door.leaf.rotation.copy(door.base); door.leaf.position.copy(door.at);
      door = null;
    } else if (door.mesh) {
      // 무늬 형상의 삼각형 목록을 되돌린다. 문짝 형상은 정점 자료를 같이 쓰므로 목록만 지운다.
      const { mesh, skin: m, geo, idx0, print } = door, lg = mesh.geometry;
      if (print) m.add(print);
      mesh.removeFromParent(); geo.setIndex(idx0);
      for (const k in lg.attributes) lg.deleteAttribute(k);
      lg.dispose(); mesh.dispose();
      door = null;
    }
  }


  // ---- 문 자리 (door-spot.js) ----
  const gateway = createGate(THREE), isGated = ag => !!(ag.isBus || ag.hw || ag.model === 'shuttle');
  const openGate = f => { const F = fl(); if (F?.root) gateway.set((jack || exitA).gate, f, { root: F.root, skin: skin?.m, fine: skin?.fine, model: F.root.children.find(seatModel) }); };
  const cabTable = () => skin?.cab || null; // 사양을 빌린 거리 차(견인차, 큰 트럭, 고속버스)의 제 좌석표
  const trisOf = geo => geo.userData?.tris || (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
  /** 그 차의 문과 좌석을 재서 서는 자리를 정한다. ag: 거리 차나 세워 둔 차, 없으면 내 차 */
  function spotFor(ag, model, hl, hw, moto) {
    if (moto) return places({ moto, hl, hw });
    const F = fl(), mine = !ag, gate = isGated(ag || { model }) ? (mine ? skin?.gate : null) || busGate(ag) : null;
    const own = mine && F.root.children.find(seatModel), geo = mine ? skin?.m.geometry : ag.im?.rIM?.geometry || ag.im?.geometry;
    if (ag?.im?.winter || mine && skin?.winter) {
      return Object.assign(places({door:{hinge:2.26,rear:.47,y0:1.05,y1:2.73}, hl, hw:1.15, seat:[.62,1.5,1.39]}), {high:1.5});
    }
    const info = !gate && geo?.attributes?.position && prints?.door(mine ? skin.base : model, trisOf(geo)), src = !gate && !info && own && driverDoor(own);
    const door = info ? streetDoor(geo, info) : src ? modelDoor(src) : null;
    const cab = (mine ? skin?.cab : CABS[gate ? gate.cab : info?.key]) || oc?.CABIN[model], seat = cab?.seats?.[0] || own?.userData?.seats?.[0];
    return Object.assign(places({ door, gate, hl, hw, seat: seat && [abs(seat[0]), seat[1], seat[2]] }), { gate, high: seat ? seat[1] : null });
  }

  // 차 좌표계: along = 앞(+), lat = 왼쪽(+) (운전석)
  const W = (j, along, lat) => ({ x: j.cx + j.fx * along + j.fz * lat, z: j.cz + j.fz * along - j.fx * lat });
  const ground = p => g.surfaceAt(p.x, p.z, P.y + 1);

  // 내 차: 걸어가 문을 열고 앉아 문을 닫는다 (app-ext/fleet.js board()가 부른다). 문 앞이 막혔거나 움직이는 차, 큰 차, 하늘과 물의 탈것은
  // false를 돌려주고 예전처럼 바로 탄다. 타는 도중 움직이면 그만두고, 차 단추를 한 번 더 누르면 바로 앉는다.
  const BESIDE = new THREE.Vector3();
  function board() {
    const sp = curSpec(); if (!sp || !/^(car|moto|bus)$/.test(sp.kind) || st.mode !== 'walk' || jack || exitA || knock || fling || st.seat || st.bike || !st.onGround || C.wrecked || C.tipped || C.raceLock || C.raceMode || abs(C.speed) > .5 || coast || abs(P.y - C.pos.y) > 1.2) return false;
    const yaw = C.yaw + PI, w = ((sp.body || sp.width) * .5);
    begin({ own: true, model: fl().currentId, len: sp.length, wid: w * 2, motion: [0, 0, 0, 0, C.pos.x, C.pos.y, C.pos.z, 0, 0, yaw] });
    const at = jack.stance; BESIDE.set(at.x, ground(at), at.z); g.coll?.push?.(BESIDE, .3, BESIDE.y + .5);
    if (hypot(BESIDE.x - at.x, BESIDE.z - at.z) > .3 || abs(ground(at) - C.pos.y) > .7) { calloff(); return false; }
    return true;
  }
  function calloff() { hideDoor(); jack = null; control.reach = 0; if (st.seat === control) st.seat = null; const p = g.getPerson(); if (p) { p.visible = true; p.rotation.set(0, st.yaw, 0); limbs(p, 0, 0, 0, 0); } }

  function begin(ag) {
    panes?.hide();
    const m = ag.motion, [hl, hw, h] = agDims(ag), moto = specOf(ag.model)?.kind === 'moto';
    m[2] = 30; m[1] = 0;
    const empty = !ag.parked && globalThis.__koopAfterCrash?.take(ag); // its driver is already standing outside (traffic-ext/after-crash.js)
    const j = { ag, own: !!ag.own, cx: m[4], cy: m[5], cz: m[6], yaw: m[9], fx: sin(m[9]), fz: cos(m[9]), hl, hw, h, moto, cop: ag.police, ph: 'approach', t: 0, swapped: false };
    // 문은 차마다 다른 자리에 있다. 여닫이는 열리는 문짝 뒤에 서서 문턱으로 다가서고, 버스는 오른쪽 앞문으로 올라간다
    const at = j.at = spotFor(j.own ? null : ag, ag.model, hl, hw, moto), V = p => W(j, ...p);
    j.gate = at.gate || null; j.side = at.side;
    for (const k of ['stance', 'reach', 'sill', 'retreat', 'drop', 'seat', 'aisle']) if (at[k]) j[k] = V(at[k]);
    j.seatY = j.cy + (moto ? .55 : at.high != null ? at.high - .47 : 0); // 앉은 몸은 발밑에서 .47 m 위에 엉덩이가 닿는다(people/gestures.js car_seat)
    // 문이 없는 쪽에 있으면 가까운 범퍼를 돌아 문 쪽으로 간다
    const dx = P.x - j.cx, dz = P.z - j.cz, a = dx * j.fx + dz * j.fz, s = (dx * j.fz - dz * j.fx) * j.side;
    const pts = [{ x: P.x, z: P.z }];
    if (s < 0 && !moto) { const e = a >= (j.gate ? -hl * .3 : 0) ? hl + 0.8 : -(hl + 0.8); pts.push(W(j, e, j.side * (s - 0.2 < -(hw + 0.6) ? s : -(hw + 0.7))), W(j, e, j.side * (hw + 0.7))); }
    pts.push(j.stance);
    let L = 0; for (let i = 1; i < pts.length; i++) L += hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    j.path = pts; j.L = L; j.pace = j.own ? clamp(1.8 + L * .25, 2, 3.6) : 4.6; j.dur = clamp(L / j.pace * (j.own ? 1.1 : 1), 0.12, j.own ? 4 : j.gate ? 3.4 : 2.2); j.yaw0 = st.yaw;
    j.inside = atan2(j.cx - j.stance.x, j.cz - j.stance.z);
    // 세워 둔 차: 끌어낼 운전자가 없다. 문 앞에서 잠금을 따고(open을 길게) 바로 탄다.
    const crew = globalThis.__koopStranded; // 함께 탄 대원과 밖에서 일하는 대원(traffic-ext/stranded.js)
    j.parked = !!ag.parked; j.out = empty || !!ag.vacant || !ag.parked && !j.own && crew?.inside(ag) === 0; // out: its driver got out after a crash (after-crash.js, traffic-ext/accident.js)
    jack = j; prompt.style.display = 'none'; dropNpc(); j.empty = j.parked || j.own || j.out; if (j.empty) j.retreat = j.stance; else { prepareDriver(j); crew?.board(j); } coast = null;
    control.reach = 0; st.seat = control; velVec.set(0, 0, 0);
    if (C.ai && !j.own) C.ai = null;
  }
  // walking.js가 매 프레임 부름: 연출 중에는 기본 걷기를 건너뜀
  Object.defineProperty(control, 'doing', { get: bodyWork });
  function control() {
    if (!jack && !exitA) { st.seat = null; return false; }
    st.vy = 0; st.onGround = true; return true;
  }
  function swapIn(j) {
    // 교통 인스턴스 차를 지우고(다음 프레임에 먼 곳에 다시 생김) 같은 자리에 플레이어 차를 같은 모델로 놓는다
    if (j.own) { j.swapped = true; j.spec = curSpec(); return; }
    const F = fl(), k = j.ag.kind, id = (k === 'ambulance' || k === 'firetruck') && specOf(k) ? k : specOf(j.ag.model) ? j.ag.model : 'sedan_c';
    if (!j.parked) globalThis.__koopStranded?.steal(j);
    C.pos.set(j.cx, j.cy, j.cz); C.yaw = j.yaw + PI; C.speed = 0; C.pitch = C.roll = 0;
    undress();
    F.selectVehicle(id, true); dressAs(j.ag);
    const worn = j.parked ? j.ag.parked : j.ag; // 상한 차를 빼앗으면 상한 그대로다(traffic-ext/vehicle-wear.js)
    C.hp = worn.condition ?? 100; C.dents = globalThis.__koopStreetDents?.of(worn) || null; C.redent?.(); globalThis.__koopWear?.drop(worn);
    if (j.parked) takeParked(j.ag.parked);
    else { j.ag.respawn = 3; j.ag.motion[2] = 0; }
    j.swapped = true; j.spec = curSpec();
    if (!npc) return;
    npc.ph = 'pulled';
    if (!j.moto) { const c = innerSeat(g.getPerson()); if (c) j.seatY = c.y - .26; } // 천장이 낮은 차에서는 나처럼 좌석에 더 깊이 앉아 있다
    npc.o.position.set(j.seat.x, j.seatY, j.seat.z); npc.o.rotation.y = j.yaw;
    G().scene?.add(npc.o);
  }
  // 고정 슬롯 im은 원본 색, rIM과 hiIM은 화면에 보이는 차만 모은 배치다.
  // 탈취 직전 실제로 그리던 배치와 모델, 무늬를 보관한다. 슬롯은 곧 다른 차가 쓴다.
  let skin = null;
  function undress() {
    if (!skin) return;
    panes?.hide();
    if (door?.skin === skin.m) hideDoor();
    const { m, hid, visible } = skin;
    m.removeFromParent(); m.geometry.dispose(); m.dispose();
    if (hid) hid.visible = visible;
    skin = null;
  }
  function cover(model) {
    skin.hid = model;
    skin.visible = model.visible;
    model.visible = false;
  }
  function dressAs(ag) {
    const im = ag.im, F = fl(), i = ag.slot ?? 0;
    if (!im || !F?.root) return;
    const hid = F.root.children.find(seatModel) || F.root.children.at(-1);
    if (!hid) return;
    const row = geo => ag.bi >= 0 && geo.busRows ? ag.bi - geo.busRows[0] : i;
    let source = im.rIM || im;
    // 고정밀 슬롯은 제한되며 저사양 버스는 두 노선이 같은 배치를 쓴다.
    for (const hi of [im.hiIM, im.fi?.hiIM]) if (hi?.visible && hi.sigA && hi.material.wR) {
      const slot = row(hi.geometry);
      for (let j = 0; j < hi.count; j++) {
        if (Math.floor(hi.sigA[j] / 32) === slot) { source = hi; break; }
      }
    }
    const form = im.form?.[i]?.made?.[0]; if (form) source = form; // 광역, 2층, 마을버스는 제 모델이 따로 있다(traffic-ext/bus-forms.js)
    if (im.winter) source = im.winter.fleet.body();
    if (!source.geometry || !source.material) return;
    const geo = source.geometry.clone(), sa = geo.attributes.aSig;
    if (sa) geo.setAttribute('aSig', new sa.constructor(new Float32Array(1), 1));
    geo.deleteAttribute('aHid'); if (ag.paint) lightBox(geo);
    const m = new THREE.InstancedMesh(geo, source.material, 1);
    m.name = 'carjack-' + source.name; m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
    m.setMatrixAt(0, new THREE.Matrix4()); m.rotation.y = PI;
    const color = new THREE.Color();
    if (ag.paint) color.copy(ag.paint); else if (im.instanceColor) im.getColorAt(i, color);
    m.setColorAt(0, im.winter ? color.setHex(0xffffff) : color);
    skin = { m, base: ag.model, fine: source === im.hiIM || source === im.fi?.hiIM, gate: isGated(ag) ? busGate(ag) : null, cab: null, prints: ag.police && ag.kind !== 'swat' ? prints?.dress(m) : null, sa: geo.attributes.aSig, id: F.currentId, slot: row(source.geometry),
      x: C.pos.x, z: C.pos.z, phase: ag.wp || 0, flash: 0, signal: im.sigA?.[i] };
    skin.key = skin.gate ? skin.gate.cab : prints?.door(ag.model, trisOf(source.geometry))?.key; skin.cab = CABS[skin.key] || null;
    if (im.winter) {
      skin.winter = { ...im.winter.slots[i] };
      skin.cab = { ...CABS['truck_1t:dump'], wheel:[1.86,1.89], seats:[[.62,1.5,1.39],[-.62,1.5,1.39]] };
    }
    cover(hid);
    F.root.add(m);
  }
  const EMPTY = 2048; // 이보다 큰 칸 번호는 빈 좌석으로 그린다(traffic-ext/car-door.js)
  function stepSkin() {
    if (!skin) return;
    const F = fl();
    if (F?.currentId !== skin.id || skin.m.parent !== F?.root) { undress(); return; }
    // 대체 모델이 로딩되거나 수리되어도 탈취 시점의 외장을 그대로 쓴다.
    if (skin.hid?.parent !== F.root) {
      if (skin.hid) skin.hid.visible = skin.visible;
      skin.hid = null;
      const next = F.root.children.find(seatModel);
      if (next) cover(next);
    }
    if (skin.winter) {
      const v=skin.winter, a=skin.m.geometry.attributes.plowState;
      const speed=st.mode === 'drive' ? C.speed : 0;
      v.tyre += speed*lastDt/.49; v.clock += lastDt;
      if (speed>.3) v.rotor += lastDt*17;
      a.setXYZW(0,v.tyre,v.rotor,v.clock,speed>.3?0:-.15);
      a.needsUpdate=true;
      return;
    }
    const a = skin.sa;
    if (!a) return;
    // 실제 진행 방향에 투영해 후진과 하차 후 관성도 반영한다. 순간 이동은 제외한다.
    const dx = C.pos.x - skin.x, dz = C.pos.z - skin.z;
    skin.x = C.pos.x; skin.z = C.pos.z;
    if (dx * dx + dz * dz < 64) {
      const distance = -dx * sin(C.yaw) - dz * cos(C.yaw);
      skin.phase = (skin.phase + distance / (2 * PI * (skin.m.material.wR || .33))) % 1;
      if (skin.phase < 0) skin.phase += 1;
    }
    const brake = st.mode === 'drive' && C.speed > .5 && (keys.has('KeyS') || keys.has('ArrowDown') || (st.padDrive || st.touchDrive)?.brake);
    const steer = Math.round(30 * clamp(C.steer || 0, -.5, .5));
    const siren = F.sirenOn;
    if (siren) skin.flash = (skin.flash + lastDt * 7) % 2;
    const lights = siren ? (skin.flash < 1 ? 8 : 16) : 0;
    const signal = jack?.swapped && skin.signal != null ? skin.signal :
      lights + (brake ? 4 : 0) + (Math.floor(skin.phase * 64) + (steer + 16) / 32) / 64;
    const v = 32 * (skin.slot + (st.mode === 'drive' || skin.gate ? 0 : EMPTY)) + signal; // 내가 몰기 전과 내린 뒤에는 그려 넣은 운전자가 보이지 않는다
    if (a.array[0] !== v) { a.array[0] = v; a.needsUpdate = true; }
  }
  function limbs(person, la, ra, ll, rl) {
    const u = person.userData; if (!u?.la) return;
    u.la.rotation.x = la; u.ra.rotation.x = ra; u.ll.rotation.x = ll; u.rl.rotation.x = rl;
  }
  function poseAt(person, p, y, yaw, lean = 0) {
    P.set(p.x, y, p.z); st.yaw = yaw; person.position.copy(P); person.rotation.set(lean, yaw, 0, 'YXZ'); person.visible = true;
  }
  // 실제 비율 몸이 앉을 자리(세계 좌표). 문턱에서 이 자리까지 몸을 낮추며 들어가므로 머리가 지붕을 뚫지 않는다
  function innerSeat(person) {
    const F = fl(), root = F?.root, sp = curSpec(), model = root?.children.find(seatModel); let s = seatOf(person); if (!s || !root) return null;
    const cabin = oc && model && !model.userData.ph && oc.cabinOf(F.currentId, model, sp, cabTable()); // 몰 때 앉을 바로 그 자리(sitAtWheel)
    if (cabin?.seats[0]) { const q = oc.seatSpot(cabin, 0, true); s = { x: -q.x, y: q.y, z: -q.z, sit: q.sit }; }
    root.updateWorldMatrix(true, false); const v = root.localToWorld(new THREE.Vector3(s.x, s.y, s.z)); return { x: v.x, y: v.y, z: v.z, sit: s.sit };
  }
  const SILL = .36;              // 타기: 문턱까지 걷는 몫, 나머지는 몸을 낮춰 앉는 몫
  // 지금 몸이 하는 일. 실제 비율 몸(public/people/player.js)만 읽는다: 통째로 기울이는 대신 허리와 손이 움직인다
  function bodyWork() {
    if (jack) {
      const j = jack, f = clamp(j.t / j.dur, 0, 1), e = ease(f);
      if (j.gate && /open|reach/.test(j.ph)) return j.ph === 'reach' ? null : { do: 'handle', arg: { k: 0, jig: 0 }, upright: true, still: true };
      if (j.ph === 'open') return { do: 'handle', arg: { k: j.parked ? clamp((f - .7) / .3, 0, 1) : e, jig: j.parked && f < .7 ? sin(j.t * 18) : 0 }, upright: true, still: true };
      if (j.ph === 'reach' || j.ph === 'pull') return { do: 'grab', arg: { k: j.ph === 'pull' ? e : 0 }, upright: true, still: j.ph === 'reach' };
      if (j.cs && j.ph === 'close') return { do: 'drive', sit: j.cs.sit, still: true, off: true };
      if (j.gate && j.ph === 'enter') return f > .8 && j.cs ? { do: 'drive', sit: j.cs.sit * ease((f - .8) / .2), still: true, off: true } : null;
      if (j.cs && j.ph === 'enter') return f > SILL + .1 ? { do: 'duck', arg: { k: 1 - f }, sit: j.cs.sit, upright: true, still: true, off: true } : { do: 'duck', arg: { k: clamp(f / SILL, 0, 1) }, upright: true };
      if (j.ph === 'enter' && !j.moto) return { do: 'duck', arg: { k: sin(f * PI) }, upright: true };
      return null;
    }
    if (exitA?.gate) { const f = exitA.t / exitA.dur; return f < .2 ? { do: 'drive', sit: exitA.sit * (1 - ease(f / .2)), still: true, off: true } : null; }
    if (exitA?.cs) { const f = clamp(exitA.t / exitA.dur, 0, 1); return f < .36 ? { do: f < .2 ? 'drive' : 'duck', arg: { k: f }, sit: exitA.cs.sit, upright: true, still: true, off: true } : { do: 'duck', arg: { k: 1 - ease((f - .36) / .5) }, upright: true, still: true }; }
    if (exitA) return exitA.dive ? { do: 'tuck', still: true, off: true } : exitA.door ? { do: 'duck', arg: { k: 1 - ease(clamp(exitA.t / exitA.dur, 0, 1)) }, upright: true } : null;
    return null;
  }
  const seg = (a, b, f) => ({ x: mix(a.x, b.x, f), z: mix(a.z, b.z, f) });

  function stepJack(dt) {
    const j = jack, person = g.getPerson(); if (!person) return;
    j.t += dt; const f = clamp(j.t / j.dur, 0, 1), e = ease(f);
    const swing = k => { if (j.gate) openGate(k); else if (!j.moto) showDoor(j.spec, 1.15 * k); };
    const deck = (p, out) => mix(ground(p), j.cy + j.gate.floor, climb(out)), outOf = p => -((p.x - j.cx) * j.fz - (p.z - j.cz) * j.fx) - j.hw; // 버스: 옆면에서 나온 만큼 발판을 내려선다
    const next = (ph, dur) => { j.ph = ph; j.t = 0; j.dur = dur; if (!j.moto && (ph === 'open' || ph === 'close')) globalThis.__koopSfx?.cue?.(ph === 'open' ? 'door_open' : 'door_close', .55); }; // 차 문 소리(public/sfx)
    switch (j.ph) {
      case 'approach': {
        // 경로를 따라 달려가 마지막에 차 쪽으로 돈다
        let d = j.L * f, p = j.path[j.path.length - 1], hd = j.yaw0;
        for (let i = 1; i < j.path.length; i++) {
          const a = j.path[i - 1], b = j.path[i], l = hypot(b.x - a.x, b.z - a.z);
          if (d <= l || i === j.path.length - 1) { p = seg(a, b, l ? clamp(d / l, 0, 1) : 1); if (l > 0.05) hd = atan2(b.x - a.x, b.z - a.z); break; }
          d -= l;
        }
        poseAt(person, p, ground(p), face(hd, j.inside, ease(clamp((f - 0.7) / 0.3, 0, 1))));
        const sw = sin(j.t * 11) * 0.8 * (1 - f); limbs(person, sw, -sw, -sw, sw);
        velVec.set(sin(hd) * j.pace * (1 - f * f), 0, cos(hd) * j.pace * (1 - f * f));
        // 잠긴 차는 문을 따는 데 시간이 더 든다(추정 1.6초, 오토바이는 시동선만 0.8초)
        if (f >= 1) { velVec.set(0, 0, 0); swapIn(j); next('open', j.parked ? (j.moto ? 0.8 : 1.6) : j.moto ? 0.15 : j.gate ? .8 : 0.42); }
        break;
      }
      case 'open': {
        // 세워 둔 차: 손잡이 쪽에서 손을 놀리다가(앞 70%) 마지막에 문이 열린다
        const fo = j.parked ? clamp((f - 0.7) / 0.3, 0, 1) : clamp((f - 0.2) / 0.8, 0, 1);
        swing(j.gate ? fo : ease(fo));
        const jig = j.parked && f < 0.7 ? sin(j.t * 18) * 0.25 : 0;
        poseAt(person, j.stance, ground(j.stance), j.inside, 0.12 * e); limbs(person, -1.2 * e + jig, -0.5 * e - jig, 0, 0);
        if (f >= 1) {
          if (j.empty) next('enter', j.moto ? 0.45 : j.gate ? 1.7 : 0.75);
          else { say(pick(j.cop ? COP : lines?.(j.ag.kind) || FLEE.slice(0, 3)), 1.6); next('reach', j.gate ? .7 : 0.3); }
        }
        break;
      }
      case 'reach': {
        control.reach = e;
        const p = seg(j.stance, j.reach, j.gate ? f : e);
        if (j.gate) { const w = sin(j.t * 9) * .5 * (1 - f); poseAt(person, p, deck(p, outOf(p)), face(j.inside, atan2(j.seat.x - j.reach.x, j.seat.z - j.reach.z), e)); limbs(person, w, -w, -w, w); }
        else poseAt(person, p, ground(j.stance), j.inside, 0.12 + 0.4 * e); if (!j.gate) limbs(person, -1.2 - 0.4 * e, -1.2 - 0.4 * e, 0, 0);
        // 운전자 아바타를 아직 받는 중이면 손잡이를 당기며 기다린다(최대 2.5초, 못 받으면 빈 좌석으로)
        if (f >= 1 && (!npc || npc.d || npc.failed || j.t > j.dur + 2.5)) { globalThis.__koopStreetEvents?.post('theft', j.stance.x, j.stance.z, { y: P.y, who: j }); next('pull', j.gate ? 1.5 : .72); } // 둘레 시민이 놀란다(npc/street-events.js)
        break;
      }
      case 'pull': {
        // 운전자의 멱살을 잡고 뒤로 물러나며 끌어내린다
        control.reach = 1 - e;
        // 문턱을 지나 나온다. 버스에서는 내가 먼저 문을 내려서며 기사를 끌고 나온다
        const p = j.gate ? along([j.reach, j.stance, j.retreat], ease(clamp(f * 1.12, 0, 1))) : seg(j.reach, j.retreat, e);
        const dp = along(j.gate ? [j.seat, j.aisle, j.sill, j.drop] : j.moto ? [j.seat, j.drop] : [j.seat, j.sill, j.drop], e), dyaw = atan2(dp.x - p.x, dp.z - p.z);
        poseAt(person, p, j.gate ? deck(p, outOf(p)) : ground(p), face(j.inside, dyaw, ease(clamp(f / 0.3, 0, 1))), j.gate ? 0 : 0.52 - 0.7 * e); limbs(person, -1.6 + 0.6 * e, -1.6 + 0.6 * e, 0.3 * e, -0.2 * e);
        if (npc) {
          const o = npc.o, gy = ground(dp);
          // Fall alongside the door. A quarter turn at the feet used to put the head inside the car.
          const fall = ease(clamp(j.gate ? (f - .68) / .32 : (f - .5) * 2, 0, 1)), up = j.gate ? ease(clamp(f / .3, 0, 1)) : e; // 버스 기사는 일어서서 문까지 끌려온다
          o.position.set(dp.x, j.gate ? mix(j.seatY, deck(dp, outOf(dp)) + .11 * fall, up) : mix(j.seatY, gy + .11, e) + sin(f * PI) * .1, dp.z);
          o.rotation.set(-1.5 * fall, j.gate ? face(j.yaw, atan2(p.x - dp.x, p.z - dp.z), up) : j.yaw - .28 * sin(f * PI), 0, 'YXZ');
          npc.seat = j.gate ? 1 - up : 1 - ease(clamp((f - .34) / .4, 0, 1)); // 문턱을 지날 때까지는 앉은 채 끌려 나온다. 바로 서면 머리가 지붕을 뚫는다
        }
        if (f >= 1) { if (npc) { npc.ph = 'down'; npc.t = 0; } next('enter', j.moto ? 0.45 : j.gate ? 1.7 : 0.75); }
        break;
      }
      case 'enter': {
        if (j.gate) { // 발판을 올라 요금함 옆을 지나 기사석에 앉는다
          j.cs ??= innerSeat(person) || 0;
          const to = j.cs || { ...j.seat, y: j.seatY - .3 }, w = clamp(f / .78, 0, 1), b = ease(clamp((f - .74) / .26, 0, 1)), q = along([j.retreat, j.stance, j.sill, j.aisle, to], w), sw = sin(j.t * 9) * .5 * (1 - b);
          const n = along([j.retreat, j.stance, j.sill, j.aisle, to], w + .04), hd = w < .95 ? atan2(n.x - q.x, n.z - q.z) : j.yaw; j.hd = face(j.hd ?? j.inside, hd, min(1, dt * 9));
          poseAt(person, q, mix(deck(q, outOf(q)), to.y, b), face(j.hd, j.yaw, b)); limbs(person, sw, -sw, -sw, sw);
          if (f >= 1) { if (!j.cs) person.visible = false; next('close', .6); }
          break;
        }
        if (f <= 0.2 && !j.moto) { j.cs = innerSeat(person); if (j.cs) j.dur = .95; }
        if (j.cs) {
          const a = ease(clamp(f / SILL, 0, 1)), b = ease(clamp((f - SILL) / (1 - SILL), 0, 1)), p = f < SILL ? seg(j.retreat, j.sill, a) : seg(j.sill, j.cs, b);
          poseAt(person, p, mix(ground(p), j.cs.y, b), face(j.inside, j.yaw, ease(clamp((f - .12) / .5, 0, 1))));
          if (f >= 1) next('close', .36);
          break;
        }
        const p = j.moto ? seg(j.retreat, j.seat, e) : f < 0.45 ? seg(j.retreat, j.sill, ease(f / 0.45)) : seg(j.sill, j.seat, ease((f - 0.45) / 0.55));
        const cr = ease(clamp(f / 0.5, 0, 1));
        poseAt(person, p, mix(ground(j.retreat), j.seatY - 0.1, cr), f < 0.35 ? face(j.inside, j.inside, 1) : face(j.inside, j.yaw, ease((f - 0.35) / 0.65)), 0.15 + 0.3 * sin(f * PI));
        limbs(person, 0.6 - 0.4 * e, 0.6 - 0.4 * e, -1.3 * cr, -1.3 * cr);
        if (f >= 1) { person.visible = j.moto; next('close', j.moto ? 0.05 : 0.36); }
        break;
      }
      case 'close':
        swing(1 - e);
        if (f >= 1) finish(j, person);
        break;
    }
  }
  function finish(j, person) {
    hideDoor(); limbs(person, 0, 0, 0, 0); person.rotation.set(0, j.yaw, 0); jack = null; st.seat = null;
    g.setMode('drive'); if (j.own) return;
    save.n = (save.n || 0) + 1; store();
    toast(fmt(T.jacked, { n: save.n })); dispatchEvent(new CustomEvent('koop:log', { detail: { k: 'jack', u: j.parked || uniformOf(j.ag) ? null : j.ag.im?.riderSlots ? j.ag.im.name + '-' + j.ag.slot : works(j.ag) ? null : j.u } })); // 플레이 기록(public/god/playlog.js), 다시 만나 따지는 운전자(public/street/encounters.js)
    // 신고: 순찰차는 바로 ★★, 일반 차는 근처 경찰이 보거나 목격자가 신고하면 ★
    const w = tr()?.wanted;
    if (w) {
      if (j.cop) w.add(2, T.copTheft);
      else if (agents().some(a => a.police && a.active && hypot(a.motion[4] - P.x, a.motion[6] - P.z) < 160)) w.add(1, j.parked ? T.parkedTheft : T.theft);
      // 세워 둔 차: 빼앗긴 운전자는 없지만 도난 경보가 울리면 신고된다(확률 추정)
      // 본 시민이 112에 전화를 마쳐야 오른다(life/witness.js). 아무도 없으면 차를 잃은 사람이나 창가의 누군가가 뒤늦게 신고한다. 시간은 추정
      else if (j.parked) { if (random() < 0.3) { toast(T.alarm); report(j, 'parked', () => w.add(1, T.parkedTheft), 12); } }
      else report(j, 'theft', () => w.add(1, T.witness), 25);
    }
    setTimeout(() => {
      if (st.mode !== 'drive') return;
      const r = random();
      if (r < 0.45) { const won = 1000 * (1 + ((random() * 30) | 0)); G().quests?.addWon?.(won); toast(fmt(T.cash, { w: won.toLocaleString() })); }
      else if (r < 0.7) toast(pick(ITEMS));
    }, 1400);
  }

  let thefts = 0;
  function report(j, kind, done, alone) {
    const w = globalThis.__koopWitness, p = j.stance || P; if (!w) { done(); return; }
    w.call({ id: 'theft:' + ++thefts, kind: 'theft', to: 112, x: p.x, y: P.y, z: p.z, see: kind === 'theft' ? 40 : 25, alone, done: called => { if (called) done(); } });
  }

  // ---- 4. 내리기: 천천히면 문 열고 내림, 빠르면 굴러 뛰어내리고 차는 굴러간다 ----
  let exitA = null;
  function exitCar() {
    const F = fl(), sp = curSpec();
    if (!sp || sp.kind === 'plane' || sp.kind === 'heli' || sp.kind === 'boat' || C.raceLock || C.raceMode) return false;
    const v = C.speed, yaw = C.yaw, root = F.root;
    panes?.hide();
    const seat = root.localToWorld(new THREE.Vector3(-sp.width * 0.21, 0.35, sp.kind === 'bus' ? -sp.length * 0.38 : 0));
    const at = spotFor(null, F.currentId, sp.length / 2, (sp.body || sp.width) / 2, sp.kind === 'moto');
    g.setMode('walk'); radioOn(-1);
    if (at.out) stepOutAt({ x: C.pos.x - sin(yaw) * at.out[0] - cos(yaw) * at.out[1], z: C.pos.z - cos(yaw) * at.out[0] + sin(yaw) * at.out[1] });
    const out = { x: P.x, z: P.z }, person = g.getPerson(), hinged = sp.kind === 'car' || !at.gate && at.top != null;
    if (abs(v) > 9 && sp.kind !== 'bus') {
      coast = { v };
      const lx = -cos(yaw), lz = sin(yaw), fx = -sin(yaw), fz = -cos(yaw);
      exitA = { t: 0, dur: 0.85, dive: true, a: { x: seat.x, z: seat.z }, b: { x: out.x + lx * 1.8 + fx * v * 0.12, z: out.z + lz * 1.8 + fz * v * 0.12 }, y0: seat.y, yaw: yaw + PI, spin: lx };
      toast(T.bail); shake = 0.25;
    } else exitA = { t: 0, dur: sp.kind === 'moto' ? 0.3 : 0.75, cs: null, a: { x: seat.x, z: seat.z }, b: out, y0: seat.y, yaw: yaw + PI / 2 + PI, spec: sp, at, door: hinged };
    person.visible = true;
    if (at.gate && !exitA.dive) { // 버스: 일어나 앞문으로 걸어가 내린다
      const J = { cx: C.pos.x, cz: C.pos.z, fx: -sin(yaw), fz: -cos(yaw) }, V = p => W(J, ...p), cs = innerSeat(person);
      Object.assign(exitA, { gate: at.gate, dur: 1.9, y0: cs ? cs.y : C.pos.y + at.gate.floor, sit: cs?.sit || .42, floor: C.pos.y + at.gate.floor, path: [cs || V(at.seat), V(at.aisle), V(at.sill), out], hd: yaw + PI, out: p => -((p.x - J.cx) * J.fz - (p.z - J.cz) * J.fx) - (sp.body || sp.width) / 2 });
      globalThis.__koopSfx?.cue?.('door_open', .5);
    }
    if (exitA.door && (exitA.cs = innerSeat(person))) { exitA.dur = 1.05; exitA.sill = W({ cx: C.pos.x, cz: C.pos.z, fx: -sin(yaw), fz: -cos(yaw) }, ...at.sill); globalThis.__koopSfx?.cue?.('door_open', .5); }
    st.seat = control;
    return true;
  }
  // 내릴 자리를 문 앞으로 옮긴다. 벽이나 난간에 막히면 원래 자리(app-ext/fleet-boarding.js stepOut)에 그대로 둔다
  function stepOutAt(p) {
    BESIDE.set(p.x, 0, p.z); BESIDE.y = g.surfaceAt(p.x, p.z, C.pos.y + .6);
    if (abs(BESIDE.y - C.pos.y) > .8) return;
    g.coll?.push?.(BESIDE, .35, BESIDE.y + .5);
    if (hypot(BESIDE.x - p.x, BESIDE.z - p.z) < .3) P.copy(BESIDE);
  }
  function stepExit(dt) {
    const x = exitA, person = g.getPerson(); x.t += dt;
    const f = clamp(x.t / x.dur, 0, 1), e = ease(f), p = seg(x.a, x.b, e), gy = ground(p);
    if (x.dive) {
      poseAt(person, p, mix(x.y0, gy, e) + sin(f * PI) * 0.6, x.yaw, 0);
      person.rotation.set(0, x.yaw, f * PI * 2 * (x.spin > 0 ? 1 : -1), 'YXZ');
      limbs(person, -1.2, -1.2, -1.2, -1.2);
    } else {
      if (x.gate) {
        const w = clamp((f - .12) / .68, 0, 1), q = along(x.path, w), n = along(x.path, w + .05), up = ease(clamp(f / .22, 0, 1)), sw = sin(x.t * 9) * .5 * (f < .8 ? up : 0);
        openGate(f < .35 ? ease(f / .35) : f < .82 ? 1 : 1 - ease((f - .82) / .18));
        if (w < .95) x.hd = face(x.hd, atan2(n.x - q.x, n.z - q.z), min(1, dt * 9));
        poseAt(person, q, mix(x.y0, mix(ground(q), x.floor, climb(x.out(q))), up), x.hd); limbs(person, sw, -sw, -sw, sw);
        if (f >= 1) { hideDoor(); exitA = null; person.rotation.set(0, x.hd, 0); limbs(person, 0, 0, 0, 0); st.seat = null; st.yaw = x.hd; }
        return;
      }
      if (x.cs) {          // 문을 열고, 바깥으로 돌아앉았다가 일어서며 나와 문을 닫는다
        const b = ease(clamp((f - .3) / .56, 0, 1)), q = along([x.cs, x.sill, x.b], b); showDoor(x.spec, 1.15 * (f < .3 ? ease(f / .3) : f < .84 ? 1 : 1 - ease((f - .84) / .16)));
        poseAt(person, q, mix(x.cs.y, ground(q), ease(clamp((f - .3) / .3, 0, 1))), face(x.yaw - PI / 2, x.yaw, ease(clamp((f - .12) / .4, 0, 1))));
        if (f >= .84 && !x.shut) { x.shut = true; globalThis.__koopSfx?.cue?.('door_close', .5, undefined, undefined, { delay: .1 }); }
        if (f >= 1) { exitA = null; hideDoor(); person.rotation.set(0, x.yaw, 0); st.seat = null; st.yaw = x.yaw; }
        return;
      }
      if (x.door) showDoor(x.spec, 1.15 * (f < 0.7 ? ease(f / 0.4 > 1 ? 1 : f / 0.4) : 1 - ease((f - 0.7) / 0.3)));
      poseAt(person, p, mix(x.y0, gy, ease(clamp(f * 1.6, 0, 1))), x.yaw);
      const cr = 1 - ease(clamp(f * 1.5, 0, 1)); limbs(person, 0, 0, -1.3 * cr, -1.3 * cr);
    }
    if (f >= 1) { exitA = null; hideDoor(); person.rotation.set(0, x.yaw, 0); limbs(person, 0, 0, 0, 0); st.seat = null; st.yaw = x.yaw; }
  }
  // 차가 부딪히면 충격만큼 체력이 깎인다. 아주 세거나(OUT, 시속 54 km, 추정) 체력이 바닥나면 차 문 쪽으로 튕겨 나온다. 체력이 남았으면 누웠다가 일어난다. 차는 남은 속도로 굴러간다
  const OUT = 15;
  function throwMe({ imp, nx, nz }) {
    const sp = curSpec(); if (st.mode !== 'drive' || !sp || jack || C.raceLock || C.raceMode) return;
    const left = CA ? CA.hurt(ME, harmOf(imp, 40, CABIN)) : 0; if (imp <= OUT && left > 0) return;
    const fx = -sin(C.yaw), fz = -cos(C.yaw), vx = fx*C.speed + (C.kickX || 0) + nx*imp*.5, vz = fz*C.speed + (C.kickZ || 0) + nz*imp*.5, v = C.speed, k = min(1, 12/(hypot(vx, vz) || 1));
    g.setMode('walk'); radioOn(-1); exitA = null; coast = { v };
    // 왼쪽 운전석 문, 벽에 막혔으면 오른쪽
    for (const s of [1, -1]) {
      const w = s*((sp.body || sp.width)/2 + .5); P.set(C.pos.x + fz*w, C.pos.y + .3, C.pos.z - fx*w);
      const x = P.x, z = P.z; g.coll?.push?.(P, .35, P.y + .5);
      if (hypot(P.x - x, P.z - z) > .3 && s > 0) continue;
      knock = { vx: vx*k*.8 + fz*s*2.6, vz: vz*k*.8 - fx*s*2.6, vy: min(4.5, 1.6 + imp*.14), spin: 4, roll: s, t: 0, land: 0, ang: 0, yaw: st.yaw, hurt: true }; break;
    }
    g.getPerson().visible = true; st.vy = 0; st.onGround = false; velVec.set(0, 0, 0); shake = .4; st.seat = knockCtl;
  }
  function ejectRider() {
    const hit = C.eject; C.eject = null;
    if (hit?.out) return throwMe(hit);
    if (!hit || st.mode !== 'drive' || curSpec()?.kind !== 'moto' || jack || exitA || C.raceLock) return;
    const fx = -sin(C.yaw), fz = -cos(C.yaw);
    const vx = fx*C.speed + (C.kickX || 0), vz = fz*C.speed + (C.kickZ || 0);
    const dx = vx + hit.imp*hit.nx, dz = vz + hit.imp*hit.nz;
    const side = Math.sign(hit.nx*fz - hit.nz*fx) || 1, harm = harmOf(hit.imp, 40, RIDER); CA?.hurt(ME, harm);
    g.setMode('walk'); radioOn(-1);
    coast = { id:C.id, vx, vz, v:0, tip:side, t:0, vy:max(0,C.vy||0) };
    C.vy = 0; C.tipped = true;
    P.set(C.pos.x + side*fz, C.pos.y+.7, C.pos.z-side*fx);
    const person = g.getPerson(); person.visible = true; person.position.copy(P);
    fling = { vx: clamp(dx*.7+vx*.3,-20,20), vz: clamp(dz*.7+vz*.3,-20,20), t:0, spin:side, harm };
    st.vy = min(6,2+hit.imp*.23); st.onGround = false; shake = .32;
  }
  function stepCoast(dt) {
    if (!coast || st.mode === 'drive') { coast = null; C.tipped = false; return; }
    const F = fl(), sp = curSpec(); if (!sp) { coast = null; return; }
    if (coast.tip) {
      if (C.id !== coast.id) { coast = null; return; }
      const b = coast; b.t += dt;
      C.pos.x += b.vx*dt; C.pos.z += b.vz*dt;
      if (g.coll?.push?.(C.pos,.41,C.pos.y+.5)) b.vx = b.vz = 0;
      const roll = min(PI*.5,b.t*5);
      const floor = g.surfaceAt(C.pos.x,C.pos.z,C.pos.y,2)+.29*sin(roll);
      b.vy -= 9.81*dt;
      C.pos.y = max(floor,C.pos.y + b.vy*dt);
      if (C.pos.y <= floor) {
        const k = max(0,1-6*dt/(hypot(b.vx,b.vz)||1));
        b.vx *= k; b.vz *= k; b.vy = 0;
        if (b.t > .4 && hypot(b.vx,b.vz) < .1) { coast = null; C.roll = b.tip*PI*.5; }
      }
      F.root.position.copy(C.pos);
      F.root.rotation.set(0,C.yaw,b.tip*roll,'YXZ');
      return;
    }
    const fx = -sin(C.yaw), fz = -cos(C.yaw);
    C.pos.x += fx * coast.v * dt; C.pos.z += fz * coast.v * dt;
    const hit = g.coll?.push?.(C.pos, clamp(sp.width * 0.88, 1.1, 2.6), C.pos.y + 0.6);
    if (hit) { C.onHit?.(abs(coast.v), -hit.nx, -hit.nz); coast.v *= -0.2; shake = 0.15; }
    coast.v = coast.v * exp(-0.5 * dt) - Math.sign(coast.v) * 2.5 * dt;
    const gy = g.surfaceAt(C.pos.x, C.pos.z, C.pos.y + 1, 3.2);
    if (!C.vy && C.pos.y - gy < .5) C.pos.y = gy; // 떠 있는 동안은 fleet.js drop()이 떨어뜨린다
    F.root.position.copy(C.pos);
    if (abs(coast.v) < 0.4) coast = null;
  }

  // ---- 차에서 내린 사람(끌려 나온 운전자, 검문 경찰관)이 플레이어 차에 치임 ----
  // 거리 보행자(npc.js pedestrianHit), 뛰어 쫓는 경찰관(police-foot.js)과 같은 몸 판정과 튕김. 시속 22 km(STREET)부터는 일어나지 못한다.
  // 돌아오는 값: 'up'(다시 일어섬), true(날아가거나 쓰러져 있음), false(치이지 않음)
  // 날아가거나 주저앉는다. hurt: 스스로 일어나지 못한다
  function lay(n, k, hurt, cop) {
    const o = n.o, p = o.position; n.fl = { vx: k.vx, vy: k.vy, vz: k.vz, spin: k.spin, t: 0, hurt, yaw: o.rotation.y };
    if (hurt && CA) n.ca = CA.collapse({ who: cop ? 'officer' : 'driver', key: n.key, feet: true, pos: () => ({ x: p.x, y: p.y, z: p.z, yaw: o.rotation.y }),
      onUp: () => { n.ca = null; if (n.fl) { n.fl.hurt = false; n.fl.t = 4.5; } }, onAway: () => { n.ca = null; n.away = true; } });
    if (n === npc) bubble.style.display = 'none', n.sayT = 0;
  }
  function struck(n, dt, reason) {
    const o = n.o, p = o.position;
    if (!n.fl && n.d && sc && st.mode === 'drive') {
      const sp = curSpec();
      if (sp && /car|bus|moto/.test(sp.kind) && hypot(C.speed, C.kickX || 0, C.kickZ || 0) > 1.2) {
        const body = sc.drivingBody(C, { length: sp.length, width: sp.width, mass: +sp.mass || 1.5 }), hit = sc.touch(body, p, 0.32, dt);
        if (hit && hit.speed > 2.2) {
          const k = sc.strikePerson(C, body, hit);
          n.key ??= 'cj' + ++laidN;
          lay(n, k, CA ? CA.hurt(n.key, harmOf(hit.speed, 40, STREET)) <= 0 : hit.speed > 14, reason === 'rCop');
          tr()?.wanted?.add?.(hit.speed > 9 ? 2 : 1, LT(reason)); shake = max(shake, 0.2);
        }
      }
    }
    const f = n.fl; if (!f) return false;
    f.t += dt; p.y -= f.lift || 0; f.lift = 0; // 누운 몸 두께만큼 올렸던 높이를 되돌린 뒤 계산한다
    const bed = n.ca?.bed && feetOf(n.ca.bed);
    if (bed) { p.set(bed.x, bed.y, bed.z); f.yaw = bed.yaw; f.spin = f.vx = f.vz = f.vy = 0; o.rotation.set(-PI / 2, bed.yaw, 0, 'YXZ'); n.speed = 0; return true; }
    const gy = g.surfaceAt(p.x, p.z, p.y + 1);
    if (f.vy || p.y > gy + 0.02) {
      p.x += f.vx * dt; p.z += f.vz * dt; f.vy -= 9.8 * dt; p.y += f.vy * dt;
      if (p.y <= gy) { p.y = gy; f.vy = 0; f.vx *= 0.4; f.vz *= 0.4; }
    } else { f.vx *= 0.9; f.vz *= 0.9; p.x += f.vx * dt; p.z += f.vz * dt; p.y = gy; }
    g.coll?.push?.(p, 0.3, p.y + 0.5);
    const up = f.hurt ? 0 : clamp((f.t - 4.5) / 0.9, 0, 1), a = -min(1.5, f.t * 4 + 0.6) * (1 - ease(up));
    p.y += f.lift = 0.105 * abs(sin(a)); o.rotation.set(a, f.yaw + f.spin * min(0.6, f.t), 0, 'YXZ');
    n.speed = 0;
    if (up >= 1) { n.fl = null; o.rotation.set(0, o.rotation.y, 0); return 'up'; }
    return true;
  }

  // 크게 다쳐 쓰러진 운전자와 검문 경찰관: 구급대원이 치료하면 일어나 걸어가고, 병원으로 실려 가거나 멀어지면 사라진다.
  //   npc, officer 자리를 비워 두므로 그동안 다른 운전자나 경찰관이 나올 수 있다.
  const laid = []; let laidN = 0;
  function layDown(n) { n.pose.knock = n.pose.talkT = 0; n.walk = 0; laid.push(n); while (laid.length > 6) dropLaid(laid[0]); }
  function dropLaid(n) { laid.splice(laid.indexOf(n), 1); if (n.ca) CA.drop(n.key); releaseCitizen(n); }
  // The realistic people fall with their own body: the group stays upright and the fall drives the pose. Earlier avatars tip over whole.
  function bodyPose(n) {
    const o = n.o, a = -o.rotation.x, bed = n.ca?.bed, low = a > .02, k = min(1, a / 1.5), was = n.lay || 0;
    n.lay = low ? k : 0;
    const real = keep(n, bed ? 'on_stretcher' : low && k >= was ? 'knocked_down' : !low && n.seat > .01 ? 'car_seat' : null, low ? { arg: { k } } : { arg: { k: n.seat }, k: 1 }); // k 1: seated from the first frame, not rising through the roof while the pose fades in. Tipping back up: the pose gets up by itself
    n.d.obj.rotation.x = real && low ? a : 0;
    // The place is the seat of the car, the feet are below it. Lying down has its own height above the road.
    n.d.obj.position.y = n.foot - (low ? 0 : (n.seat || 0) * (n.height * .3 - .15)) - (real && low && !bed ? .105 * abs(sin(a)) : 0);
  }
  function stepLaid(dt) {
    for (const n of [...laid]) {
      const o = n.o, p = o.position, far = hypot(p.x - P.x, p.z - P.z);
      if (n.away || far > 200 || n.walk > 40 || n.walk > 6 && far > 50) { dropLaid(n); continue; }
      if (!struck(n, dt, n.cop ? 'rCop' : 'rPed')) {
        n.walk += dt; n.speed = min(1.3, n.speed + dt); // 치료받은 사람은 천천히 걸어간다
        if (!n.turned) { n.turned = true; o.rotation.set(0, atan2(p.x - P.x, p.z - P.z), 0); }
        p.x += sin(o.rotation.y) * n.speed * dt; p.z += cos(o.rotation.y) * n.speed * dt;
        g.coll?.push?.(p, 0.3, p.y + 0.5); p.y = ground(p);
      }
      if (!n.d) continue;
      bodyPose(n); n.pose.yaw = o.rotation.y; n.d.step(dt, n.speed, undefined, n.pose);
    }
  }

  // ---- 끌려 나온 운전자 ----
  function stepNpc(dt) {
    const n = npc; if (!n || n.ph === 'approach') return;
    n.t += dt; const o = n.o;
    n.pose.knock = 0;
    if (n.sayT > 0) n.sayT -= dt;
    const hit = n.ph !== 'pulled' && n.ph !== 'down' && struck(n, dt, n.cop ? 'rCop' : 'rPed');
    if (hit === 'up') { n.ph = 'flee'; n.t = 0; say(pick(FLEE), 2); }
    else if (hit) { if (n.ca) { npc = null; bubble.style.display = 'none'; layDown(n); return; } if (n.fl.hurt && n.fl.t > 25) { dropNpc(); return; } }
    else if (n.ph === 'pulled') { /* stepJack이 자세를 정함 */ }
    else if (n.ph === 'down') {
      const gy = ground(o.position); o.position.y = gy + .105 * abs(sin(o.rotation.x));
      if (n.t > 1.1) {
        const f = clamp((n.t - 1.1) / 0.9, 0, 1); o.rotation.x = -1.5 * (1 - ease(f));
        if (f >= 1) { n.ph = n.kind; n.t = 0; say(pick(n.cop ? COP : lines?.(n.job) || (n.kind === 'chase' ? ANGRY : FLEE)), 2.4); }
      }
    } else {
      // 도망: 플레이어 반대쪽으로 달리다 사라짐. 추격: 플레이어나 차를 쫓아가 주먹질, 창문 두드리기
      if (!n.d && (n.failed || n.t > 2)) { dropNpc(); return; }
      const driving = st.mode === 'drive', tgt = driving ? C.pos : P;
      const dx = tgt.x - o.position.x, dz = tgt.z - o.position.z, d = hypot(dx, dz) || 1;
      if (n.ph === 'flee' && n.t > 1.2 && n.d && !n.fl && !n.ca && globalThis.__koopStranded?.join(n, n.j)) { npc = null; bubble.style.display = 'none'; return; } // 긴급차 대원은 달아나 사라지지 않고 동료 곁에 남는다
      const away = n.ph === 'flee', yaw = away ? atan2(-dx, -dz) : atan2(dx, dz);
      // Stop outside the actual body even when approaching a bumper or the end of a bus.
      let gap = d - 1.1;
      if (driving) {
        const spec = curSpec(), sn = sin(C.yaw), cs = cos(C.yaw);
        const side = abs(dx * cs - dz * sn) - (spec?.width || 1.8) / 2;
        const end = abs(dx * sn + dz * cs) - (spec?.length || 4.6) / 2;
        gap = hypot(max(0, side), max(0, end)) - .68;
      }
      const target = away ? 5.6 : min(driving ? 6.2 : 5, Math.sqrt(18 * max(0, gap)));
      n.speed = min(n.speed + 8 * dt, target);
      if (!away) {
        if (gap <= .09 && n.d) {
          n.speed = 0; n.hitT = (n.hitT || 0) - dt;
          n.pose.knock = .5 + .5 * sin(n.t * 14);
          if (n.hitT <= 0) {
            n.hitT = 0.9; shake = 0.2; n.d.acts?.start(driving ? 'knock' : 'punch', { side: (n.arm = !n.arm) ? 'R' : 'L' });
            if (st.mode === 'drive') { if (abs(C.speed) < 3) { C.onHit?.(2.5, -dx / d, -dz / d); toast(T.bang); } }
            else if (!jack && !exitA && !me) { if (fight) fight.hurt(8, dx / d, dz / d, { from: n.cop ? 'police' : '' }); else CA?.hurt(ME, 8, n.cop ? 'police' : ''); if (!n.said) { n.said = true; toast(T.punch); } }
          }
        }
        if (n.t > 9 || d > 45) { n.ph = 'flee'; n.t = 0; say(n.cop ? '지원 요청!' : '두고 보자!', 2); }
      }
      const dist = min(n.speed * dt, away ? Infinity : max(0, gap));
      o.position.x += sin(yaw) * dist; o.position.z += cos(yaw) * dist;
      o.position.y = ground(o.position); o.rotation.set(0, face(o.rotation.y, yaw, 1 - exp(-dt * 15)), 0);
      if (away && n.t > 7) { dropNpc(); return; }
    }
    if (hypot(o.position.x - P.x, o.position.z - P.z) > 160) { dropNpc(); return; }
    if (!n.d) return;
    n.pose.yaw = o.rotation.y;
    bodyPose(n);
    o.updateWorldMatrix(true, false);
    n.d.step(dt, n.speed, undefined, n.pose);
    // Follow the animated head even while getting up.
    if (n.sayT > 0 && n.say) {
      if (n.head) { n.head.getWorldPosition(headPoint); headPoint.y += .44; }
      else { headPoint.copy(o.position); headPoint.y += n.height + .25; }
      const v = headPoint.project(camera);
      if (v.z < 1 && abs(v.x) < 1.1 && abs(v.y) < 1.1) {
        bubble.textContent = n.say; bubble.style.display = 'block';
        // 번역 후 말풍선 너비가 변한다. 현재 너비로 화면 가장자리와 하단 조작부를 피한다.
        bubble.style.left = '0';
        bubble.style.transform = 'translate(clamp(6px, calc(' + ((v.x + 1) * 50) + 'vw - 50%), calc(100vw - 100% - 6px)), -100%)';
        bubble.style.top = 'clamp(min(150px, 40vh), ' + ((1 - v.y) * 50) + '%, max(48vh, 100vh - 208px))';
      } else bubble.style.display = 'none';
    } else bubble.style.display = 'none';
  }

  // ---- 5. 1인칭 시점 (C) ----
  let fp = false, hidMe = false, cockpit = null;
  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  // 운전석은 차의 로컬 좌표(-Z 전방)에 고정한다.
  const seatModel = o => o.userData?.fleetId || o.userData?.ph;
  const head = new THREE.Euler(0, 0, 0, 'YXZ'), turnQ = new THREE.Quaternion();
  // 차종마다 다른 실내(driver-cabins.js)는 처음 차를 몰 때 받는다. 받는 동안은 3인칭으로 둔다
  let cabins = null, cabinsAsked = 0, viewT = 0;
  function loadCabins() {
    if (cabinsAsked) return; cabinsAsked = 1;
    import(new URL('./driver-cabins.js', import.meta.url).href).then(m => { cabins = m; }).catch(() => { setTimeout(() => { cabinsAsked = 0; }, 5000); });
  }
  function leaveCabin() {
    if (!cockpit) return;
    const c = cockpit;
    if (c.hidden) c.hidden.visible = c.wasVisible;
    c.hidden = null; c.grp.visible = false; c.id = null; dropView(c);
  }
  // 보닛과 거울은 외장의 정점을 함께 쓴다. 정점은 남기고 고른 면의 목록만 지운다
  function dropView(c) { for (const m of c.view || []) { m.parent?.remove(m); m.geometry.attributes = {}; m.geometry.dispose(); } c.view = null; }
  function driveView(F, sp, dt) {
    if (!cabins) { loadCabins(); return false; }
    const root = F.root, model = root.children.find(seatModel), exterior = skin?.m || model, seat = model?.userData?.seats?.[0], key = F.currentId + (seat ? '' : '?');
    if (cockpit?.key !== key) {
      const old = cockpit; leaveCabin(); old?.dispose();
      cockpit = cabins.createCabin(THREE, D, F.currentId, sp, seat); cockpit.key = key; cockpit.yaw = cockpit.prev = 0; cockpit.grp.visible = false;
    }
    const c = cockpit;
    if (c.hidden !== exterior) {
      if (c.hidden) c.hidden.visible = c.wasVisible;
      c.hidden = exterior; dropView(c);
      if (exterior) { c.wasVisible = exterior.visible; exterior.visible = false; }
    }
    if (!c.grp.visible || c.id !== F.currentId || c.grp.parent !== root) {
      if (c.grp.parent !== root) root.add(c.grp);
      c.id = F.currentId; c.yaw = 0; st.camYaw = c.prev = C.yaw; st.camPitch = .22;
    }
    const [x, y, z] = c.eye;
    // 외장의 단계나 찌그러짐이 바뀌면 보닛도 다시 고른다
    if (exterior && ((viewT -= dt) <= 0 && c.view?.some(m => m.userData.of.geometry !== m.userData.geo) || !c.view)) {
      viewT = .5; dropView(c); root.updateWorldMatrix(true, false); c.view = cabins.outside(THREE, exterior, root, c.design, sp, seat ? seat[2] : 0); for (const m of c.view) root.add(m);
    }
    c.grp.visible = true; c.grp.position.set(x, y, z);
    c.step({ car: C, steer: C.steer || 0, siren: !!F.sirenOn, fare: taxi?.onboard ? taxi.fare : 0, hour: G().hour ?? G().clockH?.() ?? 12, night: max({ night: 1, sunset: .5 }[G().env?.tod] || 0, min(1, +G().env?.dark || 0)), dt });
    if (camera.near > .14) { camera.near = .14; camera.updateProjectionMatrix(); }
    seatEye(c, root, x, y, z, clamp(st.camPitch - .17, -.38, .43), dt);
    return true;
  }
  // 기체, 차체에 고정된 눈. 따라가는 3인칭 카메라의 회전 지연이 좌석에 겹치지 않게 입력 변화만 더한다.
  // 고개를 돌렸다 놓으면 전방으로 복귀한다. 시선을 위아래로 돌려도 차체를 뚫고 나가지 않는다.
  function seatEye(c, root, x, y, z, pit, dt) {
    const manual = performance.now() - st.lastMouse < 1200;
    c.yaw = manual ? clamp(c.yaw + wrap(st.camYaw - c.prev), -1.57, 1.57) : c.yaw * exp(-dt * 5);
    st.camYaw = c.prev = C.yaw + c.yaw;
    root.localToWorld(camera.position.set(x, y, z));
    root.getWorldQuaternion(camera.quaternion);
    camera.quaternion.multiply(turnQ.setFromEuler(head.set(-pit, c.yaw, 0, 'YXZ')));
  }
  // 조종석: 기체 모형 안의 실제 좌석(userData.pilot, 모형 좌표 앞 +Z 왼쪽 +X)에 앉는다. 여객기는 st.airView(airports/flight-view.js)가 맡는다.
  let flying = null;
  function leaveFlightDeck() { flying?.model.userData.inside(false); flying = null; }
  function flyView(F, dt) {
    const model = F.root.children.find(o => o.userData?.pilot);
    if (flying?.model !== model) leaveFlightDeck();
    if (!model) return false;
    if (!flying) { flying = { model, yaw: 0, prev: C.yaw }; st.camYaw = C.yaw; st.camPitch = .22; }
    model.userData.inside(true, C, dt);
    // 가까운 문이 화면 모서리에서 잘리지 않게 최소 거리를 줄인다. 조종석을 나가면 main 이 다음 프레임에 되돌린다.
    const [x, y, z, near] = model.userData.pilot;
    if (camera.near > near) { camera.near = near; camera.updateProjectionMatrix(); }
    seatEye(flying, F.root, -x, y, -z, clamp(st.camPitch - .17, -.6, .6), dt);
    return true;
  }
  function setFp(on, quiet) {
    if(st.airView)return st.airView.next();
    if (jack || st.metro?.swapView()) return;
    fp = on; lent = !!(on && quiet); pinched = 0;
    if (!quiet) toast(!fp ? T.fpOff : D.body.classList.contains('mb-touch') ? '1인칭 시점 (시점 버튼으로 되돌리기)' : st.mode === 'fly' ? T.suitOn : T.fpOn);
    if (!fp) { if (closeUp) st.camDist = max(st.camDist, st.mode === 'drive' ? max(7, (curSpec()?.length || 0) * 1.45) : 7.2); restoreFp(); }
    closeUp = false;
  }
  // 휠과 두 손가락 확대. f: 거리에 곱할 값. 가장 가까운 자리에서 한 칸 더 들어가면 1인칭, 1인칭에서 한 칸 물러나면 3인칭.
  // 처리했으면 true, 아니면 부른 쪽이 거리를 바꾼다. 다른 놀이가 잠시 빌린 1인칭(quiet)과 객실, 승객 시점은 건드리지 않는다
  let pinched = 0, lent = false, closeUp = false;
  function zoom(f) {
    if (!(f > 0) || st.airView || st.airRide || st.metro || st.hallEye || jack || tr()?.riding) return false;
    const sp = st.mode === 'drive' ? curSpec() : null, near = sp ? max(2.5, (sp.length || 0) * .62) : 2.5;
    if (fp) {
      if (lent) return true;
      if ((pinched = max(0, pinched + Math.log(f))) > .1) { closeUp = false; setFp(false); st.camDist = near * 1.08; }
      return true;
    }
    if (f >= 1 || st.camDist * f > near) { pinched = 0; return false; }
    if (sp && /plane|heli|boat/.test(sp.kind) && !fl()?.root?.children.some(o => o.userData?.pilot)) return false;
    st.camDist = near;
    if ((pinched += Math.log(f)) < -.1) { setFp(true); closeUp = true; }
    return true;
  }
  function restoreFp() {
    if (hidMe) { const p = g.getPerson(); if (p) p.visible = st.mode !== 'drive' && !st.hallEye; hidMe = false; }
    leaveCabin(); leaveFlightDeck();
  }
  // 오토바이(스쿠터)를 몰 때는 내 아바타를 안장에 앉힌다. 1인칭이면 숨긴다.
  // 스쿠터 앞쪽은 +Z다. 체형의 가로 세로 배율을 풀어 바인드 자세에서 한 번만 관절을 푼다.
  function fitRider(w) {
    const sk = w.getObjectByProperty('isSkinnedMesh', true)?.skeleton;
    const root = sk?.bones.findIndex(o => o.name === 'Root');
    if (!(root >= 0)) return;
    const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
    const scale = w.scale.clone(), local = (x, y, z) => V(x, y, z).divide(scale);
    const rest = {}, turn = {}, pos = {};
    for (let i = 0; i < sk.bones.length; i++) {
      const mat = sk.boneInverses[i].clone().invert().premultiply(sk.boneInverses[root]);
      const point = V(), q = Q();
      mat.decompose(point, q, V());
      rest[sk.bones[i].name] = { point, q };
    }
    if (!rest.UpperLegL || !rest.WristR || !rest.Middle2L) return;
    const delta = (a, b) => rest[b].point.clone().sub(rest[a].point);
    // 두 뼈의 길이를 보존하며 무릎은 앞으로, 팔꿈치는 바깥쪽으로 굽힌다.
    // 좌우 뼈의 기준축이 달라서 같은 오일러각을 더하면 무릎이 엇갈린다.
    function reach(a, b, c, start, target, pole) {
      const u = delta(a, b), v = delta(b, c), axis = target.clone().sub(start);
      const l = u.length(), r = v.length(), d = clamp(axis.length(), abs(l - r) + 1e-5, l + r - 1e-5);
      const t = (d * d + l * l - r * r) / (2 * d);
      axis.normalize();
      const mid = pole.projectOnPlane(axis).setLength(Math.sqrt(max(0, l * l - t * t))).addScaledVector(axis, t);
      const end = axis.multiplyScalar(d);
      turn[a] = Q().setFromUnitVectors(u.normalize(), mid.clone().normalize());
      turn[b] = Q().setFromUnitVectors(v.normalize(), end.clone().sub(mid).normalize());
      return end.add(start);
    }
    const hips = rest.UpperLegL.point.clone().lerp(rest.UpperLegR.point, .5);
    pos.Root = V();
    pos.Body = local(0, .76 + .1 * scale.y, -.12).sub(hips).add(rest.Body.point);
    const lean = Q().setFromAxisAngle(V(1, 0, 0), .39);
    turn.Hips = turn.Abdomen = turn.Torso = turn.Chest = turn.Neck = lean;
    // 신발 앞코가 전면 패널에 닿지 않게 한다. 손이 작으면 손잡이에 맞춰 덜 움켜쥔다.
    const ankleZ = .30 - .225 * scale.z;
    const small = clamp((.96 - scale.x) * 4, 0, 1);
    const curl = [0, 0, 1.32, 1.95 - .2 * small, 2.68 - .42 * small];
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1, thigh = 'UpperLeg' + side, foot = 'Foot' + side;
      const hip = delta('Body', thigh).add(pos.Body);
      pos[foot] = reach(thigh, 'LowerLeg' + side, foot, hip, local(s * .19, .393, ankleZ), V(.35 * s, 0, 1));
      // 걷기 클립은 쇄골 위치도 바꾼다. 주행 중 손이 움직이지 않도록 가슴에 고정한다.
      pos['Shoulder' + side] = delta('Chest', 'Shoulder' + side).applyQuaternion(rest.Chest.q.clone().invert());
      turn['Shoulder' + side] = lean;
      const arm = 'UpperArm' + side, hand = 'Wrist' + side;
      const shoulder = delta('Hips', arm).applyQuaternion(lean).add(delta('Body', 'Hips')).add(pos.Body);
      const palm = turn[hand] = Q().setFromAxisAngle(V(0, 1, 0), -s * PI / 2);
      const wrist = local(s * .275, 1.066 - .004 * small, .38 + .006 * small).sub(delta(hand, 'Middle2' + side).applyQuaternion(palm));
      reach(arm, 'LowerArm' + side, hand, shoulder, wrist, V(.7 * s, -1, -.5));
      for (const finger of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) {
        for (let j = 1; j <= 4; j++) {
          turn[finger + j + side] = Q().setFromAxisAngle(V(1, 0, 0), finger === 'Thumb' ? .63 : curl[j]).multiply(palm);
        }
      }
    }
    for (const [name, bone] of Object.entries(rest)) if (turn[name]) bone.q.premultiply(turn[name]);
    const joints = sk.bones.map(b => {
      const q = rest[b.name].q.clone(), parent = rest[b.parent.name];
      if (parent) q.premultiply(parent.q.clone().invert());
      return { b, q, p: b.parent.name.startsWith('LowerLeg') ? undefined : pos[b.name], q0: b.quaternion.clone(), p0: b.position.clone() };
    });
    return { w, scale, joints };
  }
  let riding = false, pose;
  const isRider = o => o.visible && o.name === 'seoul-quaternius-avatar';
  const rv = new THREE.Vector3(), rq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), PI);
  function clearRider() {
    if (!pose) return;
    for (const { b, q0, p0 } of pose.joints) { b.quaternion.copy(q0); b.position.copy(p0); }
    pose = null;
  }
  // 실제 비율 몸은 자동차 안에서도 보인다: 유리 너머로 운전석에 앉아 운전대를 잡는다. 눈높이는 1인칭(driveView)과 같은 식이다
  const AT_WHEEL = { do: 'drive', sit: .28, still: true, off: true };
  function seatInCar(p) {
    return st.mode !== 'drive' || jack || exitA || fp ? null : seatOf(p);
  }
  function seatOf(p) {
    const sp = curSpec(); if (!sp || /^(moto|plane|heli|boat)$/.test(sp.kind) || !p.children.some(o => o.visible && o.userData.sits)) return null;
    const bus = sp.kind === 'bus', eye = bus ? 1.78 : sp.height * .78, sit = bus ? .42 : clamp(eye - .98, .2, .42);
    return { x: -.21 * sp.width, y: eye - .74 - sit, z: bus ? -.4 * sp.length : -.02 * sp.length, sit };
  }
  // 모형의 좌석에 앉고 모형의 운전대를 잡는다. hub는 월드 좌표로 주고, 몸이 제 크기에 맞춰 옮긴다 (people/player.js own)
  const hub = new THREE.Vector3(); let spot = null, spotOf = '';
  function sitAtWheel(cabin, model) {
    const now = fl().currentId + (skin?.cab ? skin.key : ''); if (spotOf !== now) { spotOf = now; spot = oc.seatSpot(cabin, 0, true); }
    const { hub: h, ...arg } = spot.arg; Object.assign(AT_WHEEL.arg, arg); AT_WHEEL.sit = spot.sit; model.localToWorld(rv.set(spot.x, spot.y, spot.z));
    if (h) AT_WHEEL.at = { hub: model.localToWorld(hub.set(spot.x, spot.y + h[1], spot.z + h[2])) };
  }
  // 차 안이 보이는 동안의 좌석표. 1인칭이거나, 60 m(여객기는 길이의 2.5배) 밖이거나, 부서졌으면 null
  const CABIN_FAR = 60;
  function cabinNow(F) {
    const sp = curSpec();
    if (!oc || st.mode !== 'drive' || jack || exitA || fp || st.airView?.inside || C.wrecked || !sp || camera.position.distanceTo(C.pos) > max(CABIN_FAR, sp.length * 2.5) * camera.projectionMatrix.elements[5] / 1.732) return null;
    const model = F.root.children.find(seatModel);
    return model && !model.userData.ph ? oc.cabinOf(F.currentId, model, sp, cabTable()) : null; // ph: 아직 받는 중인 차의 임시 상자
  }
  // 나 말고 탄 사람: 택시 손님, 부른 택시의 기사
  let chauffeur = null;
  function ride(n, F, cabin, i, drives, dt) {
    if (cabin && n.d && !n.o.parent) G().scene?.add(n.o);
    n.o.visible = !!cabin && oc.sitIn(THREE, n, F.root.children.find(seatModel), cabin, i, drives, dt);
  }
  function stepCrew(F, cabin, dt) {
    const phone = st.mode === 'drive' && F.phoneTaxi;
    if (phone && !chauffeur) loadCitizen(chauffeur = { o: new THREE.Group(), own: true }, 'phone-taxi-' + Math.round(C.pos.x) + '-' + Math.round(C.pos.z), '#597996');
    else if (!phone && chauffeur) { releaseCitizen(chauffeur); chauffeur = null; }
    if (chauffeur) ride(chauffeur, F, cabin, 0, true, dt);
    if (taxi?.onboard) ride(taxi.pax.userData.body, F, cabin, cabin ? oc.guestSeat(cabin) : -1, false, dt);
  }
  // 옆이 눌려 들어온 만큼 운전자도 안쪽으로 밀린다. 그대로 두면 팔꿈치와 신발이 문을 뚫고 나온다. 운전석은 왼쪽(root 의 -x)
  const shoved = list => { let d = 0; for (const k of list || []) if (abs(k.ox) > .7 && abs(k.z - .2) < k.w + .4) { const q = min(.12, k.d * 1.1) * (k.ox > 0 ? 1 : -.4); if (abs(q) > abs(d)) d = q; } return d; };
  function stepRider() {
    const p = g.getPerson(), F = fl(); if (!p || !F?.root) return;
    const cabin = cabinNow(F);
    if (cabin) panes.show(skin?.m || F.root.children.find(seatModel), F.currentId); else panes?.hide();
    stepCrew(F, cabin, lastDt);
    const on = st.mode === 'drive' && !jack && !exitA && !fp && curSpec()?.kind === 'moto';
    const u = p.userData, car = !on && seatInCar(p);
    if (!car && st.doing === AT_WHEEL) st.doing = null;
    if (car) {
      clearRider(); st.doing = AT_WHEEL; AT_WHEEL.sit = car.sit; AT_WHEEL.at = null; AT_WHEEL.arg = { turn: -(C.steer || 0) * 1.4 };
      if (cabin?.seats[0]) sitAtWheel(cabin, F.root.children.find(seatModel)); else F.root.localToWorld(rv.set(car.x, car.y, car.z));
      p.position.copy(rv); F.root.getWorldQuaternion(p.quaternion);
      const shove = shoved(C.dents); if (shove) p.position.add(rv.set(shove, abs(shove) * .3, 0).applyQuaternion(p.quaternion)); p.quaternion.multiply(rq); p.visible = true; riding = true;
    } else if (on) {
      const w = p.children.find(isRider);
      if (pose && (pose.w !== w || !pose.scale.equals(w.scale))) clearRider();
      if (w && !pose) pose = fitRider(w);
      if (pose) {
        rv.set(w.position.x, -w.position.y, w.position.z);
        for (const { b, q, p } of pose.joints) {
          // 걸을 때 두 발은 Root 아래에서 행렬로 움직인다. 탑승 중에는 계산한 발목 위치를 쓴다.
          if (p) { b.position.copy(p); b.matrixAutoUpdate = true; }
          b.quaternion.copy(q);
        }
        w.userData.settle?.();
      } else {
        rv.set(0, -.07, .1);
        if (u?.la) { u.la.rotation.set(-1.05, 0, 0.12); u.ra.rotation.set(-1.05, 0, -0.12); u.ll.rotation.x = u.rl.rotation.x = -1.25; if (u.body) u.body.position.y = -0.42; }
      }
      F.root.localToWorld(rv);
      p.position.copy(rv); F.root.getWorldQuaternion(p.quaternion).multiply(rq); p.visible = true; riding = true;
    } else if (riding) {
      riding = false;
      clearRider();
      if (u?.la) { u.la.rotation.set(0, 0, 0); u.ra.rotation.set(0, 0, 0); u.ll.rotation.x = u.rl.rotation.x = 0; if (u.body) u.body.position.y = 0; }
      p.rotation.set(0, st.yaw, 0);
      if (st.mode === 'drive') p.visible = false;
    }
  }
  function stepFp(dt) {
    if(st.airView){
      if(fp){fp=false;restoreFp();}
      return;
    }
    // 슈트로 나는 동안의 1인칭은 app-ext/flight-feel.js 가 맡는다
    if (!fp || jack || exitA || st.mode === 'fly' || G().traffic?.riding) { restoreFp(); return; }
    if (st.mode !== 'drive') { leaveCabin(); leaveFlightDeck(); }
    const cp = cos(st.camPitch);
    if (st.mode === 'walk') {
      const p = g.getPerson(); if (p) { p.visible = false; hidMe = true; }
      const bob = velVec.lengthSq() > 1 ? sin(st.walkPhase || 0) * 0.035 : 0;
      look.set(-sin(st.camYaw) * cp, -sin(st.camPitch), -cos(st.camYaw) * cp);
      // 앉으면 그 자리의 눈높이까지 내려간다. 가게와 집에서는 벽과 가구가 코앞이라 최소 거리를 줄인다(main 이 다음 프레임에 되돌린다)
      const drop = min(0, (st.seat?.focusY ?? 1.62) - 1.62) * .8;
      if (D.body.matches?.('.ci-inside,.hm-in') && camera.near > .08) { camera.near = .08; camera.updateProjectionMatrix(); }
      eye.set(P.x, P.y + 1.62 + drop + bob, P.z).addScaledVector(look, 0.18);
    } else if (st.mode === 'drive') {
      const F = fl(), sp = curSpec();
      if (!sp || !F?.root) { restoreFp(); return; }
      if (sp.kind === 'plane' || sp.kind === 'heli' || sp.kind === 'boat') {
        leaveCabin();
        if (!flyView(F, dt)) restoreFp();
        return;
      }
      leaveFlightDeck();
      if (sp.kind !== 'moto') { if (!driveView(F, sp, dt)) restoreFp(); return; }
      leaveCabin();
      eye.set(0, 1.5, .1);
      F.root.localToWorld(eye);
      const pit = st.camPitch - .17;
      look.set(-sin(st.camYaw) * cos(pit), -sin(pit), -cos(st.camYaw) * cos(pit));
    } else return;
    camera.position.copy(eye); camera.lookAt(look.add(eye));
  }

  // ---- 6. 라디오(R). 운전할 때 재생기만 미리 준비하고, 청취를 선택하기 전에는
  // 음원을 받지 않는다. 폰에서 직접 고른 음악은 차에서 내려도 유지한다.
  let station = -1, radio = null, tuning = null, dial = 0, warmed = false;
  function prepareRadio() {
    // An offline import must not retry at the frame rate. The radio button can retry.
    warmed = true;
    if (!tuning) tuning = import(new URL('music/player.js', D.baseURI).href).then(m => {
      const sound = m.soundtrack();
      sound.listen((s, timeOnly) => {
        if (timeOnly) return;
        station = s.owner === 'radio' && s.intent ? s.index : -1;
        if (s.owner === 'radio' && (s.status === 'failed' || s.status === 'resume')) toast('라디오를 다시 눌러 주세요.');
      });
      return radio = { sound, tracks: m.tracks };
    }).catch(() => { tuning = null; });
    return tuning;
  }
  function radioOn(i) {
    if (i === -2) { if (!warmed) prepareRadio(); return; }
    const token = ++dial;
    if (i < 0) {
      if (radio?.sound.state().owner === 'radio') radio.sound.stop();
      return;
    }
    const play = () => {
      if (token !== dial || st.mode !== 'drive') return;
      if (!radio) { toast('라디오를 다시 눌러 주세요.'); return; }
      if (i >= radio.tracks.length) { radio.sound.stop(); toast(T.radioOff); return; }
      radio.sound.start(i, 'radio', true);
      toast('📻 ' + radio.tracks[i][1]);
    };
    if (radio) play(); else prepareRadio().then(play);
  }

  // ---- 모바일 버튼: 1인칭(C), 라디오(R). 탈취(F)는 화면 안내 버튼과 기존 차 버튼이 맡는다 ----
  const mbtn = (txt, bottom, fn, cap) => { const b = Object.assign(D.createElement('button'), { type: 'button' }, cap ? { innerHTML: `<b>${txt}</b><small>${cap}</small>`, className: 'mb-ext mb-cap', ariaLabel: cap } : { textContent: txt, className: 'mb-ext' }); /* 5차 비평: 이름 없는 단추는 작은 글을 단다 */ b.style.cssText = css + `display:none;right:12px;bottom:${bottom}px;width:46px;height:46px;border-radius:23px;border:1px solid rgba(255,255,255,.35);background:rgba(20,22,28,.72);font-size:20px;touch-action:manipulation`; b.onclick = e => { e.stopPropagation(); fn(); b.blur(); }; (D.getElementById?.('mb-ctx') || D.body).appendChild(b); return b; }; // 처음부터 오른쪽 세로 줄에 (나중에 옮겨지며 자리가 뛰지 않게)
  const mbFp = mbtn('👁', 300, () => setFp(!fp), '시점'), mbRadio = mbtn('📻', 352, () => radioOn(station + 1), '라디오');
  mbFp.id = 'mb-btn-view';
  const syncMb = () => {
    const cx = D.getElementById?.('mb-ctx'), t = D.body.classList.contains('mb-touch') && !!cx;
    if (cx && mbFp.parentElement !== cx) cx.append(mbFp, mbRadio); /* 6차: 터치 모듈보다 먼저 오면 body에 붙어 미니맵 위에 보이던 것 (오른쪽 줄이 생기면 옮기고 그 전에는 숨김) */ mbFp.style.display = t && (st.mode === 'walk' || st.mode === 'drive' || st.mode === 'fly') ? 'block' : 'none'; mbRadio.style.display = t && st.mode === 'drive' ? 'block' : 'none'; };

  // ---- 스턴트 점프: 운전 중 0.7초 넘게 공중에 떠 있다 착지하면 보너스 ----
  let air = 0, airMax = 0;
  function stepStunt(dt) {
    const sp = curSpec();
    if (st.mode !== 'drive' || !sp || sp.kind === 'plane' || sp.kind === 'heli') { air = airMax = 0; return; }
    const gy = g.surfaceAt(C.pos.x, C.pos.z, C.pos.y, 3.2), h = C.pos.y - gy;
    if (h > 0.6 && abs(C.vy || 0) > 0.01) { air += dt; airMax = max(airMax, h); return; }
    if (air > 0.7) {
      const won = Math.round(air * 10 + airMax * 4) * 500;
      G().quests?.addWon?.(won); save.stunt = max(save.stunt || 0, +air.toFixed(1)); store();
      toast(`🚀 스턴트 점프! ${air.toFixed(1)}초, 높이 ${airMax.toFixed(1)}m, +${won.toLocaleString()}원` + (air >= save.stunt ? ' (최고 기록)' : ''));
      shake = 0.3;
    }
    air = airMax = 0;
  }

  // 연속, 팁, 등급, 경험치는 퀘스트와 한 셈을 쓴다(public/quests/shift.js). 하는 동안의 한 줄도 퀘스트 칸에 보인다
  const paid = (kind, base, tip, count, o, route) => {
    const q = G().quests, r = q?.finishJob?.(kind, { base, tip, count, drove: true, hurt: o.hp0 > (C.hp ?? 100) + .5, jumped: !!o.hop, route });
    if (!r) q?.addWon?.(base + tip); // 퀘스트 모듈이 아직 없을 때
    return r;
  };
  const workLine = (title, t, d = '') => { const q = G().quests; if (!q?.side) return false; q.side(title ? { title, t, d } : null); return true; };
  // 태우고 가는 동안: 처음 내구도, 한 프레임에 60m 넘게 건너뛰면 순간이동
  const carry = o => { o.hp0 ??= C.hp ?? 100; if (hypot(C.pos.x - (o.px ?? C.pos.x), C.pos.z - (o.pz ?? C.pos.z)) > 60) o.hop = 1; o.px = C.pos.x; o.pz = C.pos.z; };
  const metres = d => d < 1e3 ? `${d | 0}m` : `${(d / 1e3).toFixed(1)}km`;

  // ---- 택시 영업: 택시(중형 택시)를 몰면 근처 길가에 손님이 손을 들고, 태워서 목적지에 내려 주면 요금 ----
  // 요금은 손님이 탄 시도의 중형택시 요금표와 심야 할증(public/quests/shift.js taxiMeter), 빨리 도착하면 팁.
  let taxi = null, taxiT = 3, beacon = null, meter = null, duty = null; // duty: 119 출동의 보수(jobs/pay.js)
  import('../quests/shift.js').then(m => { meter = m.taxiMeter; }).catch(() => {});
  import('../jobs/pay.js').then(m => { duty = m; }).catch(() => {});
  const roadNear = (x, z, r) => G().streamer?.nearestRoad?.(x, z, r);
  function mkBeacon() {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 60, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
    m.renderOrder = 3; G().scene?.add(m); return m;
  }
  function taxiEnd(msg) {
    taxi?.pax?.userData.release(); if (taxi) workLine();
    if (taxi && G().map && G().map.dest === taxi.dest) G().map.dest = taxi.prevDest || null;
    taxi = null; if (beacon) beacon.visible = false; if (msg) toast(msg); taxiT = 6;
  }
  function stepTaxi(dt) {
    const isTaxi = st.mode === 'drive' && fl()?.currentId === 'sedan_mid' && !fl().phoneTaxi && !C.raceMode;
    if (!isTaxi) { if (taxi) taxiEnd(taxi.onboard ? '🚕 손님이 화를 내며 내렸습니다' : ''); return; }
    const spd = abs(C.speed);
    if (!taxi) {
      if ((taxiT -= dt) > 0 || !meter || G().quests?.activeMission?.kind === 'taxi') return; // 부른 손님을 태우러 가는 동안은 예약
      const a = random() * PI * 2, r = roadNear(C.pos.x + sin(a) * 90, C.pos.z + cos(a) * 90, 60);
      if (!r) { taxiT = 3; return; }
      const lx = -r.dz, lz = r.dx, ll = hypot(lx, lz) || 1, side = (r.w || 8) / 2 + 1.4;
      const x = r.x + lx / ll * side, z = r.z + lz / ll * side;
      const pax = passenger('taxi-passenger', x, z);
      pax.position.set(x, g.surfaceAt(x, z, C.pos.y + 3), z);
      taxi = { pax, x, z, onboard: false, t: 0 };
      beacon ||= mkBeacon(); beacon.visible = true; beacon.material.color.setHex(0xffd23f); beacon.position.set(x, pax.position.y + 30, z);
      taxi.prevDest = G().map?.dest || null; if (G().map) G().map.dest = taxi.dest = { x, z, label: '택시 손님' };
      toast('🚕 손님이 택시를 부릅니다 (노란 기둥)');
      return;
    }
    taxi.t += dt;
    if (!taxi.onboard) {
      const d = hypot(C.pos.x - taxi.x, C.pos.z - taxi.z);
      taxi.pax.lookAt(C.pos.x, taxi.pax.position.y, C.pos.z);
      if (d < 55) taxi.pax.userData.wave(dt);
      if (d > 260 || taxi.t > 120) { taxiEnd('🚕 손님이 다른 택시를 탔습니다'); return; }
      if (d < 9 && spd < 1.5) {
        // 목적지: 350~1000m 떨어진 길. 택시 등급이 오르면 더 멀다 (먼 쪽 길을 아직 안 받았으면 뒤 네 번은 가까운 곳)
        let r = null; const far = 1 + (G().quests?.rank?.('street') || 0) * .1;
        for (let k = 0; k < 10 && !r; k++) { const a = random() * PI * 2, L = (350 + random() * 650) * (k < 6 ? far : 1); r = roadNear(C.pos.x + sin(a) * L, C.pos.z + cos(a) * L, 120); }
        if (!r) { taxiEnd('🚕 손님이 갈 곳을 못 정했습니다'); return; }
        taxi.onboard = true; taxi.t = 0; taxi.gx = r.x; taxi.gz = r.z;
        taxi.dist = hypot(r.x - C.pos.x, r.z - C.pos.z); taxi.limit = 25 + taxi.dist / 9; taxi.fare = meter(G(), C.pos.x, C.pos.z, taxi.dist);
        beacon.position.set(r.x, g.surfaceAt(r.x, r.z, C.pos.y + 50) + 30, r.z);
        if (G().map) G().map.dest = taxi.dest = { x: r.x, z: r.z, label: '택시 목적지' };
        sayAt(`🚕 "${pick(['서울대입구역이요, 아니 저기 노란 기둥까지요', '빨리 좀 가 주세요!', '안전운전 부탁해요', '기사님, 라디오 좀 켜 주세요'])}" 목적지 ${(taxi.dist / 1000).toFixed(1)}km, 제한 ${Math.round(taxi.limit)}초`, aboard, toast, undefined, taxi);
      }
      return;
    }
    carry(taxi); const d = hypot(C.pos.x - taxi.gx, C.pos.z - taxi.gz);
    if (d < 14 && spd < 2) {
      const fare = taxi.fare, tip = taxi.t < taxi.limit ? Math.round((taxi.limit - taxi.t) * 40 / 100) * 100 + 1000 : 0;
      save.fares = (save.fares || 0) + 1; store();
      const r = paid('street', fare, tip, save.fares, taxi, taxi.dist); if (r) { taxiEnd(`🚕 운행 완료! ₩${r.won.toLocaleString()} + ${r.xp} XP (누적 ${save.fares}회)`); return; }
      taxiEnd(`🚕 운행 완료! 요금 ${fare.toLocaleString()}원${tip ? ', 팁 ' + tip.toLocaleString() + '원' : ''} (누적 ${save.fares}회)`);
      return;
    }
    workLine('🚕 길거리 손님', taxi.t < taxi.limit ? `${Math.ceil((taxi.limit - taxi.t) / 5) * 5}초 안에 도착하면 팁` : '손님이 기다리다 지쳤어요', metres(d));
    if (taxi.t > taxi.limit * 2.2) taxiEnd('🚕 너무 늦어서 손님이 내렸습니다');
  }

  // ---- 경찰 따돌림 보상: 수배가 단계별로 식어서 풀리면(체포가 아니면) 현금 ----
  // One standard citizen rig per stop. The simulation can finish even when
  // the avatar files are offline, and late loads release their shared rig.
  let officer = null;
  function stepOfficer(w, dt) {
    const ag = w?.patrol, m = ag?.motion;
    if (officer && (officer.ag !== ag || !ag?.active || !m || st.mode === 'fly')) {
      releaseCitizen(officer); officer = null;
    }
    if (!m || !ag.active || st.mode === 'fly') return;
    if (!officer) {
      if (ag.ofc) return; // 이미 내려서 붙잡으러 간다(police-foot.js)
      if (laid.some(n => n.ag === ag)) return; // 내린 경찰관이 쓰러져 있으면 같은 차에서 또 내리지 않는다
      const o = new THREE.Group();
      o.name = 'patrol-officer';
      const dx = P.x - m[4], dz = P.z - m[6];
      const side = dx * m[8] - dz * m[7] < 0 ? -1 : 1;
      const along = (dx * m[7] + dz * m[8] < 0 ? -1 : 1) * (ag.len || 4.6) * .5;
      const across = side * ((ag.wid || 1.9) * .5 + .47);
      o.position.set(m[4] + m[7] * along + m[8] * across, m[5], m[6] + m[8] * along - m[7] * across);
      o.rotation.y = atan2(P.x - o.position.x, P.z - o.position.z);
      officer = { ag, o, own: true, origin:o.position.clone(), pose:{}, speed:0 };
      loadCitizen(officer, (ag.kind === 'swat' ? 'swat-' : 'patrol-') + ag.slot, ag.kind === 'swat' ? '#17181b' : '#283e60');
    }
    const n = officer, o = n.o;
    if (!n.d) return;
    if (!o.parent) G().scene.add(o);
    if (struck(n, dt, 'rCop')) { if (n.ca) { n.cop = true; officer = null; layDown(n); return; } n.pose.yaw = o.rotation.y; n.pose.talkT = 0; bodyPose(n); n.d.step(dt, 0, undefined, n.pose); return; }
    const p = o.position, target = w.held ? n.origin : P;
    const dx = target.x - p.x, dz = target.z - p.z, d = hypot(dx, dz);
    const padding = w.held ? 0 : st.mode === 'drive' ? 3 : 1.45;
    const step = min(max(0, d - padding), 2.15 * dt);
    if (d > .05) o.rotation.y = face(o.rotation.y, atan2(dx, dz), 1 - exp(-12 * dt));
    if (step > 0) {
      const x = p.x, z = p.z;
      p.x += dx * step / d; p.z += dz * step / d;
      const y = ground(p);
      if (!Number.isFinite(y) || abs(y - p.y) > .55 || g.coll?.push?.(p,.29,y+.5) || pushProps(p,.29,y)) {
        p.x = x; p.z = z;
      } else p.y = y;
      n.speed = hypot(x-p.x,z-p.z)/dt;
    } else n.speed = 0;
    n.pose.yaw = o.rotation.y;
    n.pose.talkT = !n.speed && !w.held ? 1 : 0;
    n.d.step(dt, n.speed, undefined, n.pose);
  }
  function stepWanted() {
    const w = tr()?.wanted;
    if (officer || w?.patrol && !tr()?.dispatch?.custody?.busy) stepOfficer(w, lastDt);
    // 세운 차 곁에 선 경찰관은 먼저 내리게 하고, 붙잡고 제압하는 일은 걸어서 쫓을 때와 같다(traffic-ext/subdue.js)
    if (st.mode === 'drive') { pulled = false; stopT = w?.patrol?.motion && !w.held && !exitA ? stopT + lastDt : 0; if (stopT > 2.3) orderOut(w.patrol); } else { stopT = 0; if (!w?.level && !w?.held) pulled = false; }
    const peak = w?.takeEscape?.();
    if (peak) {
      const won = peak * 8000;
      G().quests?.addWon?.(won); save.escapes = (save.escapes || 0) + 1; store();
      toast(`🚨 경찰을 따돌렸습니다! 최고 ★${peak}, +${won.toLocaleString()}원`);
    }
    if (w?.held && st.mode === 'drive' && !exitA) { C.speed = 0; exitCar(); }
    const bust = w?.takeBust?.();
    if (bust && !detain(bust)) payBust(bust);
    if (towing && !exitA && st.mode === 'walk') tow();
  }
  // ---- 체포 뒤 (수배 단계별 벌금, 타던 차 견인: traffic-meta wanted.fine, wanted.tow) ----
  // 가진 돈이 모자라면 있는 만큼만 낸다(고지서와 미납 처리는 단순화). 견인비는 기사가 차를 연결해 출발할 때 낸다
  let towing = false, pulled = false, stopT = 0;
  function orderOut(ag) {
    const PU = tr()?.dispatch?.custody?.pursuit; if (!PU?.room?.(ag)) return;
    C.speed = 0; if (!exitCar()) return;
    const n = officer?.d && officer.ag === ag && !officer.fl ? officer : null; if (officer && !n) releaseCitizen(officer); officer = null;
    pulled = PU.receive(ag, n); toast('👮 경찰관이 차에서 내리게 했습니다');
  }
  const LT = (k, o) => globalThis.__koopLib?.lifeText?.(k, o) || '';
  function pay(won) {
    const q = G().quests, have = q?.stats?.().won ?? 0, p = q?.addWon ? max(0, min(won, have)) : 0;
    if (p && q.addWon(-p) === false) return 0;
    return p;
  }
  const fineOf = lv => (tr()?.wantedSpec || {}).fine?.[lv] ?? lv * 50000;
  // 서울에서는 경찰관이 순찰차에 태워 경찰서로 데려간다(traffic-ext/custody.js). 벌금은 풀려날 때 한 번 낸다. 곁에 섰던 경찰관은 그 몸 그대로 넘긴다
  function detain(lv) {
    const c = tr()?.dispatch?.custody; if (!c?.arrest) return false;
    const n = officer?.d && !officer.fl ? officer : null;
    if (!c.arrest(lv, { officer: n, fine: fineOf(lv), settle: () => payFine(lv, 'freed'), ready: () => st.mode === 'walk' && !exitA })) return false;
    if (n) officer = null; else if (officer && !officer.d) { releaseCitizen(officer); officer = null; }
    towing = st.mode === 'drive' || !!exitA || pulled; save.busted = (save.busted || 0) + 1; store();
    return true;
  }
  function payBust(lv) {
    towing = st.mode === 'drive' || !!exitA || pulled;
    save.busted = (save.busted || 0) + 1; store();
    payFine(lv);
  }
  function payFine(lv, k = 'busted') {
    const fine = fineOf(lv), paid = pay(fine);
    const msg = paid < fine && G().quests?.addWon ? LT(k + 'Short', { w: fine.toLocaleString(), p: paid.toLocaleString() }) : LT(k, { w: fine.toLocaleString() });
    if (msg) toast(msg);
  }
  function tow() {
    towing = false;
    const F = fl(), sp = curSpec(); if (!F || !sp || sp.kind === 'plane' || sp.kind === 'heli') return;
    C.speed = 0;
    const fee = tr()?.wantedSpec?.tow ?? 40000;
    // Charge once the operator has actually taken the vehicle. A failed
    // pickup must not make a parked car disappear in front of the player.
    tr()?.dispatch?.impound?.(C, () => {
      pay(fee);
      const msg = LT('towed', { w: fee.toLocaleString() });
      if (msg) setTimeout(() => toast(msg), 2600);
    });
  }

  // ---- 도색소 (운전 중 P): 3,000원에 차 색을 바꾸고, 근처에 경찰이 없으면 수배를 지운다 ----
  const PAINT = [0xc8102e, 0x0b3d91, 0x111111, 0xf4f4f4, 0xffc20e, 0x2e8b57, 0xff6f00, 0x6a0dad, 0x7fb3d5, 0xb8860b];
  function repaint() {
    const F = fl(), sp = curSpec(); if (st.mode !== 'drive' || !sp || abs(C.speed) > 3) { toast('🎨 차를 세운 뒤 P를 누르세요'); return; }
    const q = G().quests;
    if (q?.addWon && q.addWon(-3000) === false) { toast('🎨 도색비 3,000원이 부족합니다'); return; }
    const col = pick(PAINT);
    if (skin) {
      // 교통 재질을 복제하면 차종별 셰이더와 바퀴가 사라진다. 이 차의 색만 변경한다.
      skin.m.setColorAt(0, new THREE.Color(col));
      skin.m.instanceColor.needsUpdate = true;
    } else {
      let big = 0, body = null;
      F.root.traverse(o => { if (o.isMesh && o.material?.color && o.geometry && o !== door?.low && o !== door?.win && !cockpit?.grp.getObjectById(o.id)) { o.geometry.computeBoundingBox?.(); const b = o.geometry.boundingBox, v = b ? (b.max.x - b.min.x) * (b.max.z - b.min.z) : 0; if (v > big) { big = v; body = o; } } });
      if (!body) return;
      const old = body.material.color.getHex();
      F.root.traverse(o => { if (o.isMesh && !cockpit?.grp.getObjectById(o.id) && o.material?.color?.getHex?.() === old && !Array.isArray(o.material)) { if (!o.material._cjOwn) { o.material = o.material.clone(); o.material._cjOwn = 1; } o.material.color.setHex(col); } });
    }
    const w = tr()?.wanted, cop = agents().some(a => a.police && a.active && hypot(a.motion[4] - P.x, a.motion[6] - P.z) < 150);
    if (w?.level && !cop) { w.clear(); toast('🎨 새 색으로 도색! 경찰이 차를 못 알아봅니다 (-3,000원)'); }
    else toast('🎨 새 색으로 도색했습니다 (-3,000원)');
  }

  // ---- 네온 언더글로우 (운전 중 Shift+P): 2,000원, 색을 차례로 바꾸고 마지막에 끔. 가산 혼합 판 하나(조명 추가 없음) ----
  const NEON = [0xff2bd6, 0x00e5ff, 0x39ff14, 0xffe600, 0xff3b30];
  let neon = null, neonI = -1;
  // 가장자리가 부드럽게 사라지는 둥근 빛 무늬(캔버스 한 장)
  function glowTex() {
    const c = D.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 4, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  }
  function cycleNeon() {
    const F = fl(), sp = curSpec();
    if (st.mode !== 'drive' || !sp || sp.kind === 'plane' || sp.kind === 'heli') return;
    if (neonI + 1 < NEON.length) { const q = G().quests; if (q?.addWon && q.addWon(-2000) === false) { toast('💡 네온 값 2,000원이 부족합니다'); return; } }
    neonI = neonI + 1 >= NEON.length ? -1 : neonI + 1;
    if (!neon) {
      neon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      neon.renderOrder = 2;
    }
    if (neonI < 0) { neon.visible = false; toast('💡 네온 끔'); return; }
    if (neon.parent !== F.root) F.root.add(neon);
    neon.scale.set(sp.width * 1.6, 1, sp.length * 1.25); neon.position.set(0, 0.06, 0); neon.material.color.setHex(NEON[neonI]); neon.visible = true;
    toast('💡 네온 언더글로우 장착 (-2,000원, Shift+P로 색 바꾸기)');
  }

  // ---- 119 출동: 구급차(환자를 가까운 병원으로), 소방차(불난 곳에 물 뿌리기) ----
  // 병원,소방서 위치는 data/seoul-emergency.json (Overture Maps places, scripts/fetch-overture-emergency.py)
  let EM = null; fetch(new URL('data/seoul-emergency.json', D.baseURI)).then(r => r.json()).then(j => { EM = j; }).catch(() => {});
  const toXZ = (lat, lon) => { const O = G().manifest?.origin; return O ? [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz] : [0, 0]; };
  const nearestOf = (list, x, z) => { let b = null, bd = Infinity; for (const [n, la, lo] of list || []) { const [px, pz] = toXZ(la, lo), d = hypot(px - x, pz - z); if (d < bd) { bd = d; b = { n, x: px, z: pz, d }; } } return b; };
  // Outside the reach of that list: the real emergency bases of the province (em-base-core.js, loaded with the first 119 vehicle; until then the list alone)
  let emPick = null, emPickP = null, emRetryAt = 0;
  const emBase = (kind, list, x, z) => { const a = nearestOf(list, x, z); return emPick ? emPick.pick(kind, a, tr()?.dispatch?.nearest?.(kind, x, z, emPick.MAX[kind])) : a; };
  const mhud = D.createElement('div');
  mhud.style.cssText = css + 'display:none;left:12px;top:118px;padding:7px 11px;border-radius:10px;background:rgba(20,22,28,.8);border:1px solid rgba(255,80,80,.6);pointer-events:none';
  D.body.appendChild(mhud);
  const emLine = t => { if (em) em.line = t; const on = t && workLine(em.kind === 'amb' ? '🚑 119 구급' : '🚒 119 화재', t); mhud.style.display = t && !on ? 'block' : 'none'; mhud.textContent = t; };
  let em = null, emT = 4, emBlink = 0, emParts = null, emModel = null;
  let hospitalMisses = 0;
  // 경광등: 켜진 쪽은 스스로 빛나고 꺼진 쪽은 어두운 렌즈로 남는다. 사이렌을 끄면 원래 재질로 돌아온다
  function emLights(dt, on) {
    const F = fl(), m = F?.root?.children?.find?.(o => o.userData?.fleetId || o.name === F.currentId);
    if (m !== emModel) { emModel = m; for (const q of emParts || []) q.lit?.dispose(), q.dim?.dispose(); emParts = m ? ['em-red', 'em-blue'].map(n => m.getObjectByName(n)).filter(Boolean).map(o => ({ o, own: o.material })) : null; }
    if (!emParts?.length) return;
    emBlink += dt * 7; const ph = (emBlink | 0) & 1;
    emParts.forEach((q, i) => {
      if (on && !q.lit) { const c = q.o.geometry.attributes.color; q.lit = q.own.clone(); q.dim = q.own.clone(); q.lit.emissive.setRGB(c.getX(0), c.getY(0), c.getZ(0)); q.lit.emissiveIntensity = 1.6; q.dim.color.setScalar(.3); }
      q.o.material = !on ? q.own : ph === i ? q.lit : q.dim;
    });
  }
  function fireFx(x, y, z) {
    const grp = new THREE.Group(), flames = [];
    const fm = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const fm2 = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    const sm = new THREE.MeshBasicMaterial({ color: 0x3a3a3a, transparent: true, opacity: 0.35, depthWrite: false });
    const cone = new THREE.CylinderGeometry(0, 0.9, 3, 7).translate(0, 1.5, 0), puff = new THREE.SphereGeometry(1.2, 8, 6);
    for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(cone, i % 2 ? fm2 : fm); f.position.set((random() - 0.5) * 4, 0, (random() - 0.5) * 4); f.userData.ph = random() * 9; grp.add(f); flames.push(f); }
    const smoke = []; for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(puff, sm); p.userData.t = i / 8; grp.add(p); smoke.push(p); }
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.8 }), 40); drops.count = 0; drops.frustumCulled = false; G().scene?.add(drops);
    // 불,연기,물줄기는 투명 물(renderOrder 1~2)보다 뒤에 그린다: 깊이를 안 쓰는 효과가 먼저 그려지면 물이 그 위를 덮는다.
    grp.traverse(o => { o.renderOrder = 3; }); drops.renderOrder = 3;
    grp.position.set(x, y, z); G().scene?.add(grp);
    return { grp, flames, smoke, drops, mats: [fm, fm2, sm, drops.material], geos: [cone, puff, drops.geometry] };
  }
  function emEnd(msg) {
    if (em?.fx) { em.fx.grp.removeFromParent(); em.fx.drops.removeFromParent(); em.fx.mats.forEach(m => m.dispose()); em.fx.geos.forEach(g2 => g2.dispose()); }
    em?.pax?.userData.release();
    if (em && G().map && G().map.dest === em.dest) G().map.dest = em.prevDest || null;
    if (em) { workLine(); fl()?.siren?.(false); } em = null; mhud.style.display = 'none'; if (beacon) beacon.visible = false; if (msg) toast(msg); emT = 8;
  }
  const setDest = (x, z, label, color) => {
    beacon ||= mkBeacon(); beacon.visible = true; beacon.material.color.setHex(color); beacon.position.set(x, g.surfaceAt(x, z, C.pos.y + 60) + 30, z);
    if (!em.prevDest) em.prevDest = G().map?.dest || null; if (G().map) G().map.dest = em.dest = { x, z, label };
  };
  // 구급차 뒷문(van-doors.js): 거리의 119 구급차 모습을 빌리므로 교통이 켜져 있을 때만, 차 밖에서 볼 때만 연다
  let rear = null, hidden = null;
  import(new URL('./van-doors.js', import.meta.url).href).then(m => { rear = m.createVanDoors({ THREE, scene: G().scene, root: () => fl()?.root, veil: hideCar, source: () => tr()?.agents?.find(a => a.kind === 'ambulance' && a.im?.rIM)?.im }); }).catch(e => console.warn('[van-doors]', e));
  const rearOpen = o => { if (!fp) rear?.swing(o); };
  function hideCar(on) {
    if (on) { hidden = fl().root.children.filter(o => o.visible && (seatModel(o) || o === skin?.m)); for (const o of hidden) o.visible = false; }
    else { for (const o of hidden || []) o.visible = true; hidden = null; }
  }
  function stepEm(dt) {
    const id = fl()?.currentId, on = st.mode === 'drive' && (id === 'ambulance' || id === 'firetruck') && !C.raceMode;
    emLights(dt, !!fl()?.sirenOn); if (id !== 'ambulance') rear?.stop(); rear?.step(dt, C.speed, fl()?.sirenOn ? (emBlink | 0) & 1 ? 16 : 8 : 0);
    if (!on || id !== 'ambulance') hospitalMisses = 0;
    if (!on) emRetryAt = 0;
    else if (!emPickP && performance.now() >= emRetryAt) {
      emPickP = import(new URL('./em-base-core.js', import.meta.url).href).then(m => { emPick = m; }).catch(() => {
        emPickP = null;
        emRetryAt = performance.now() + 5000;
      });
    }
    if (!on) { if (em) emEnd(em.kind === 'amb' && em.onboard ? '🚑 환자를 두고 내려 이송이 취소됐습니다' : em ? '🚒 출동이 취소됐습니다' : ''); return; }
    if (em && em.kind !== (id === 'ambulance' ? 'amb' : 'fire')) emEnd();
    const spd = abs(C.speed);
    if (!em) {
      if ((emT -= dt) > 0 || taxi || !duty) return;
      const a = random() * PI * 2, R = 130 + random() * 170, r = roadNear(C.pos.x + sin(a) * R, C.pos.z + cos(a) * R, 70);
      if (!r) { emT = 2; return; }
      const lx = -r.dz, lz = r.dx, ll = hypot(lx, lz) || 1, sd = random() < 0.5 ? 1 : -1;
      if (id === 'ambulance') {
        const off = (r.w || 8) / 2 + 1.6, x = r.x + lx / ll * off * sd, z = r.z + lz / ll * off * sd;
        // Do not promise a patient a trip that would be cancelled at pickup.
        // The ambulance can stop on the road within 10 m of the pavement.
        const near = (px, pz) => emBase('hospital', EM?.hospitals, px, pz)?.d <= 6000;
        if (!near(x, z) && !(off < 10 && near(r.x, r.z))) {
          // Allow time for the regional list to arrive. Explain a long wait
          // once, then keep sampling as the player drives into another town.
          if (hospitalMisses < 3 && ++hospitalMisses === 3) toast('🚑 근처에 병원 정보가 없습니다');
          emT = 2;
          return;
        }
        hospitalMisses = 0;
        fl().siren?.(true);
        const y = g.surfaceAt(x, z, C.pos.y + 5);
        const pax = passenger('ambulance-patient', x, z); pax.position.set(x, y + 0.15, z); pax.rotation.set(-1.5, random() * 6, 0, 'YXZ');
        em = { kind: 'amb', x, z, far: hypot(C.pos.x - x, C.pos.z - z), pax, t: 0, hp: 100, onboard: false };
        setDest(x, z, '응급 환자', 0xff3030);
        toast(`🚑 119 출동! ${pick(['길에서 쓰러진 시민', '자전거 사고 부상자', '계단에서 넘어진 어르신', '열사병 환자'])}이 있습니다 (빨간 기둥)`);
      } else {
        fl().siren?.(true);
        const off = (r.w || 8) / 2 + 5, x = r.x + lx / ll * off * sd, z = r.z + lz / ll * off * sd, y = g.surfaceAt(x, z, C.pos.y + 5);
        const st0 = emBase('fire', EM?.fire, x, z);
        em = { kind: 'fire', x, z, y, far: hypot(C.pos.x - x, C.pos.z - z), t: 0, fire: 100, fx: fireFx(x, y, z) };
        setDest(x, z, '화재 현장', 0xff8a1a);
        toast(`🚒 화재 출동!${st0 ? ' ' + st0.n + ' 관할,' : ''} ${pick(['상가 쓰레기 더미', '주차된 오토바이', '음식점 주방 덕트', '가로수 옆 적치물'])}에 불이 났습니다 (주황 기둥)`);
      }
      return;
    }
    em.t += dt;
    if (em.kind === 'amb') {
      if (!em.onboard) {
        em.hp -= dt * 0.6;
        const d = hypot(C.pos.x - em.x, C.pos.z - em.z);
        let line = `🚑 환자 상태 ${Math.max(0, em.hp | 0)}%  현장까지 ${d | 0}m`;
        if (d < 10 && spd < 1.5) {
          if (!em.load) rearOpen();
          em.load = (em.load || 0) + dt; line = `🚑 환자를 싣는 중... ${Math.min(100, em.load / 2 * 100 | 0)}%`;
          if (em.load >= 2) {
            const h = emBase('hospital', EM?.hospitals, C.pos.x, C.pos.z);
            if (!h || h.d > 6000) { emEnd('🚑 근처에 병원 정보가 없습니다'); return; }
            { const o = em.pax, off = () => o.userData.release(); em.pax = null; if (!rear?.lay(o, off)) off(); } em.onboard = true; em.h = h; em.t = 0; em.limit = 30 + h.d / 9;
            setDest(h.x, h.z, h.n, 0xff3030);
            toast(`🚑 환자 탑승! ${h.n}까지 ${(h.d / 1000).toFixed(1)}km, 서둘러요`);
          }
        } else em.load = 0;
        emLine(line);
        if (em.hp <= 0 || d > 600) emEnd('🚑 다른 구급차가 먼저 도착했습니다');
        return;
      }
      carry(em); em.hp -= dt * (em.t > em.limit ? 1.2 : 0.35);
      const d = hypot(C.pos.x - em.h.x, C.pos.z - em.h.z);
      emLine(`🚑 환자 상태 ${Math.max(0, em.hp | 0)}%  ${em.h.n} ${d | 0}m`);
      if (d < 35 && spd < 2) {
        rearOpen({ empty: true });
        const won = Math.round(duty.worth('amb', duty.SEC.amb(em.far, em.h.d)) * (.8 + .5 * Math.max(0, em.hp) / 100) / 100) * 100; // 서둘러 보통으로 도착하면(상태 40 %쯤) 표의 값
        save.rescues = (save.rescues || 0) + 1; store(); const r = paid('amb', won, 0, save.rescues, em); dispatchEvent(new CustomEvent('koop:log', { detail: { k: 'help' } }));
        emEnd(`🏥 ${em.h.n} 도착! 환자를 무사히 이송했습니다 +${(r?.won ?? won).toLocaleString()}원 (누적 ${save.rescues}명)`);
      } else if (em.hp <= 0) emEnd('🚑 이송이 너무 늦었습니다');
      return;
    }
    // 화재: 소방차가 22m 안에 서면 사다리 끝에서 물줄기가 날아가 불을 줄인다
    carry(em); const fx = em.fx, d = hypot(C.pos.x - em.x, C.pos.z - em.z), k = em.fire / 100;
    for (const f of fx.flames) { const s2 = (0.6 + 0.5 * sin(em.t * 9 + f.userData.ph) * 0.4 + 0.4) * (0.2 + 0.8 * k); f.scale.set(s2, s2 * (1 + 0.25 * sin(em.t * 13 + f.userData.ph)), s2); f.visible = k > 0.02; }
    for (const p of fx.smoke) { p.userData.t = (p.userData.t + dt * 0.18) % 1; const t = p.userData.t; p.position.set(sin(t * 7) * 1.5, 2 + t * 14, cos(t * 5) * 1.5); p.scale.setScalar((0.6 + t * 2.2) * (0.3 + 0.7 * k)); }
    let spray = false;
    if (d < 22 && spd < 1.2 && em.fire > 0) {
      spray = true; em.fire -= dt * 100 / 7;
      const F = fl(), top = F.root.localToWorld(new THREE.Vector3(0, 3.1, -2)), M = new THREE.Matrix4(); let n = 0;
      for (let i = 0; i < 40; i++) {
        const t = ((em.t * 1.6 + i / 40) % 1), px = mix(top.x, em.x, t), pz = mix(top.z, em.z, t), py = mix(top.y, em.y + 2, t) + sin(t * PI) * 4;
        M.makeTranslation(px + (random() - 0.5) * 0.3, py, pz + (random() - 0.5) * 0.3); fx.drops.setMatrixAt(n++, M);
      }
      fx.drops.count = n; fx.drops.instanceMatrix.needsUpdate = true;
    } else fx.drops.count = 0;
    emLine(em.fire > 0 ? `🚒 불길 ${em.fire | 0}%  ${spray ? '물 뿌리는 중!' : d < 22 ? '차를 세우면 물을 뿌립니다' : '현장까지 ' + (d | 0) + 'm'}` : '');
    if (em.fire <= 0) {
      const won = Math.round(duty.worth('fire', duty.SEC.fire(em.far)) * (.8 + .4 * Math.max(0, 1 - em.t / 90)) / 100) * 100;
      save.fires = (save.fires || 0) + 1; store(); const r = paid('fire', won, 0, save.fires, em); dispatchEvent(new CustomEvent('koop:log', { detail: { k: 'help' } }));
      emEnd(`🚒 화재 진압 완료! +${(r?.won ?? won).toLocaleString()}원 (누적 ${save.fires}건)`);
    } else if (em.t > 240 || d > 700) emEnd('🚒 다른 소방대가 불을 껐습니다');
  }

  // ---- 키 ----
  addEventListener('keydown', e => {
    if (e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '')) return;
    if (e.code === 'KeyC' && !st.airView && st.mode !== 'fly') setFp(!fp);
    else if (e.code === 'KeyR' && st.mode === 'drive' && !C.raceMode) radioOn(station + 1);
    else if (e.code === 'KeyP' && st.mode === 'drive') { if (e.shiftKey) cycleNeon(); else repaint(); }
  });

  G().ensureUi?.()?.then?.(u => u?.addHelp?.(T.helpT, T.help));

  // F 키, 모바일 차 버튼: 근처 차를 빼앗거나 내리면 true (main.js toggleCar가 먼저 부름)
  function f() {
    if (me) return true;
    if (jack?.own && st.mode === 'walk') { const p = g.getPerson(); if (!jack.swapped) swapIn(jack); finish(jack, p); return true; }
    if (jack || exitA || tr()?.wanted?.held) return true;
    if (st.mode === 'drive') return exitCar();
    if (full()) return true;
    const ag = nearest(); if (!ag || !fl()?.selectVehicle) return false;
    begin(ag); return true;
  }
  // 두 팔에 짐을 들었거나 길에서 만난 사람의 일이 눈앞에 있으면 F는 차가 아니라 그쪽이다
  const full = () => !!st.seat?.reservesKey || !!G().loose?.load, met = () => {
    const city = G().interact;
    // A pending trip is not a prompt. Yield F only to the activity the
    // city has selected, including the frame between two vehicle scans.
    return city?.current?.kind === 'meet' || city?.checkingOffer || G().visit?.settling || G().visit?.reservesKey || st.activityTrip?.preparing?.() || (city?.current?.activity === true &&
      !!st.activityTrip && st.mode === 'walk' && !st.seat && !city.open && !city.inside);
  };
  let scanT = 0, scanT2 = 0, near = null;
  // 거리 교통 생활(택시 승강장, 버스 승차, 배달 오토바이 가게 앞 정차): 같은 폴더의 번들 밖 모듈
  let street = null; import('./street-traffic.js').then(m => { street = m.createStreetTraffic({ THREE }); }).catch(() => {});
  return {
    f, board, shut: hideDoor, // 외장의 형상을 바꾸기 전에 문짝을 되돌린다(app-ext/fleet.js 찌그러짐). 다음 프레임에 다시 열린다
    get busy() { return !!(jack || exitA); }, get pace() { return hypot(velVec.x, velVec.z); }, fitRider, get fp() { return fp; }, setFp, zoom, radio: radioOn, repaint, cycleNeon, get taxi() { return taxi; }, get street() { return street; }, get em() { return em; }, get stats() { return { ...save }; },
    bust: lv => detain(lv) || payBust(lv), // 실내에서 붙잡혀 밖으로 나온 뒤 (npc/room-help.js)
    get nearCar() { return full() || met() ? null : near; }, get down() { return me; },
    nearest, pushProps, ledgeAt, get onCar() { return tops.on; }, avoid, get obstacles() { return obs; },
    // 지하철 안: 거리는 멈춰 있고 주먹, 신고 전화, 체력 표시만 돈다 (metro/metro-walk.js)
    below(dt) { lastDt = min(dt, 0.05); globalThis.__koopWitness?.step(lastDt); fight?.step(lastDt); healthHud?.(CA, me, st.mode); },
    update(dt) {
      lastDt = min(dt, 0.05);
      guardNaN();
      if (st.doing === RIDE && (st.mode !== 'walk' || st.seat)) st.doing = null;
      if (jack) { if (st.mode !== 'walk') { hideDoor(); dropNpc(); jack = null; st.seat = null; } else if (jack.own && /^(approach|open)$/.test(jack.ph) && jack.t + (jack.ph === 'open') > .25 && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some(k => keys.has(k))) calloff(); else stepJack(lastDt); }
      if (exitA) { if (st.mode !== 'walk') { exitA = null; hideDoor(); } else stepExit(lastDt); }
      // 빠르게 날 때(30 m/s 넘게)는 18 m마다가 아니라 0.4 초마다만 다시 모은다: 매 프레임 장면 전체를 훑어 비행 중 끊겼다.
      // 하늘에서는 몸을 밀어낼 일이 없고, 내려와 느려지면 바로 거리 조건으로 다시 모인다
      const fast = st.mode === 'fly' && st.flyVel && st.flyVel.lengthSq() > 900;
      if ((obsT -= dt) <= 0 || !fast && hypot(P.x - obsX, P.z - obsZ) > 18) { obsT = 0.4; rebuildObs(); }
      steerNpcs(lastDt);
      if (C.eject) ejectRider();
      stepBlast(); stepHealth(lastDt); fight?.step(lastDt); hello?.step(lastDt); stepCoast(lastDt); stepNpc(lastDt); stepLaid(lastDt); healthHud?.(CA, me, st.mode);
      if (st.mode === 'drive' && !warmed && D.baseURI) prepareRadio();
      if (st.mode === 'drive') loadCabins();
      if (st.mode !== 'drive' && station >= 0) radioOn(-1);
      if ((scanT -= dt) <= 0) {
        const was = near;
        scanT = 0.15; near = st.mode === 'walk' && !st.seat && !tr()?.wanted?.held && !full() && !met() ? nearest() : null;
        if (near?.parked && !near.parked.take && (globalThis.__game?.npc?.life?.n?.age || 0) >= 75) near = null; // 32차: 깃든 75세 이상 시민에게는 세워 둔 차 훔치기를 권하지 않는다
        if (near && pre) pre.idle = 0;
        if (near && near === was && !jack) warmDriver(near); else if (!near && !jack && pre && (pre.idle = (pre.idle || 0) + 0.15) > 2) warmDriver(null);
        prompt.style.display = near ? 'block' : 'none';
        if (near) prompt.textContent = (D.body.classList.contains('mb-touch') ? '' : 'F  ') + (near.police ? T.takeCop : near.parked ? near.parked.take ? T.takeBike : T.takeParked : T.take); // 터치: 키 글자 없이
      }
      // 길거리 순찰차 무늬: 순찰차 교통 배치를 찾아 둔다(교통을 다시 만들면 새로 찾음)
      if ((copT -= dt) <= 0 || copR && !copR.parent) { copT = 2; copR = agents().find(x => x.police && x.kind !== 'swat' && x.im?.rIM)?.im.rIM || null; }
      prints?.street(copR);
      if (globalThis.__koopStreetDents) globalThis.__koopStreetDents.parts = prints, globalThis.__koopStreetDents.step(lastDt); // 거리 차의 문(traffic-ext/street-dents.js)
      guardNaN(); stepSkin(); stepFp(lastDt); stepRider(); st.bikePose?.(g.getPerson());
      stepTaxi(lastDt); stepEm(lastDt); st.em119 = em; /* 119 근무의 안내(public/jobs/rescue.js) */ stepWanted();
      street?.update(lastDt); if (st.seat) rollReck(); /* 앉거나 누워 있으면 solid()가 돌지 않는다 */ brakeAfterHit(); stepStunt(lastDt); if ((scanT2 -= dt) <= 0) { scanT2 = 0.5; syncMb(); }
      if (shake > 0) { shake = max(0, shake - dt); const k = shake * 0.25; camera.position.x += (random() - 0.5) * k; camera.position.y += (random() - 0.5) * k; }
      // 걷는 동안 실제로 밀어내는 건 onWalk(walking.js 끝)에서, 여기서는 자세 유지만
      if (MOVE.some(k => keys.has(k)) && exitA && !exitA.dive && exitA.t > exitA.dur * 0.6) exitA.t = exitA.dur;
    },
  };
}
