import { blockLink, blockToken, filmToken, radioToken, connectBlock } from './block-room.js';
import {seatPeer,standPeer,fold} from './seated.js';
import { here as inside, watch, lend, FAR, pack, unpack, packBody, packGear, STILL, isHome } from './place.js';
import { ease, held } from './gear.js';
import { nearest, beside, HIGH } from './ride-along.js';
import { createOfficers, createWatch, TOKEN as LOOK_N, turn as crewTurn } from './officers.js';
const LOOK_R = /^r[0-9a-z]{15}$/;                                                    // a police riot bus is after them: riot-share.js
import {aircrew,flightPose,attitude} from './aircrew.js';
// 함께하기(멀티플레이) 본체. Vite 번들 밖 모듈이라 온라인 버튼을 처음 누를 때 한 번 받습니다(400KB JS 가드에 안 셈).
// 움직임은 gwanak-rpg net.js(MIT, 같은 저자) 방식을 옮겼습니다: 받은 자리 사이 속도를 추정해 다음 소식까지 앞을 내다보고(데드 레코닝, 최대 0.22초),
// 화면 위치는 지수 감쇠로 그 자리를 따라갑니다. 멈추면 마지막 자리로 부드럽게 돌아가고, 순간이동(150m 넘게)은 바로 옮깁니다.
// 서버는 univ-rpg-template server/room.js(univ-world, 방 접두사 seoulworld-rpg-)를 그대로 씁니다. 그 서버는 x,z를 ±6000m, y를 -200~1000m로
// 자르기 때문에, 서울/전국 좌표는 10km 칸 번호와 800m 높이 칸을 꾸미기 토큰(look: c{cx+100}x{cz+100}y{yb})으로 함께 보내고 받는 쪽이 다시 더합니다.
// 걷기, 운전(차종), 비행 수트 상태도 look 토큰(m{w|d|a|f}{차종})으로 나눕니다. 채팅은 같은 서버의 전체 채팅(?chat=1)을 학교 id와 방으로 걸러 씁니다.
import { createCrew } from './crew.js';
import { EXTRA, RACE as LOOK_Q, turnOf, withExtra, packExtra } from './look-extra.js';

// What the realistic people do for each of the eight emotes (public/people/gestures.js), in the order of EMOTES
export const EMOTE_GESTURES = ['wave', 'thumb_up', 'laugh', 'big_heart', 'cheer', 'surprise', 'bow', 'dance'];

export function createOnline(g) {
  const { THREE, scene, st, toast, PP, WORLD_ID, SERVER, COLORS, OKEY, cleanRoom, btn, makePerson, makeSuit, camera, keys, teleport, vehicleModel, isAircraft, getPerson, setMode: setGameMode, map, nearestRoad } = g;
  // 채널: 서버 방은 16명까지라 가득 차면 다음 채널로 저절로 넘어간다(방 이름은 기존 seoulworld-rpg-seoul 유지)
  const CHANNELS = ['seoul', 'seoul2', 'seoul3', 'seoul4', 'seoul5', 'seoul6', 'seoul7', 'seoul8', 'seoul9'];
  const D = document, CELL = 10000, KEEP = 5800, YB = 800, PI = Math.PI;
  const el = (tag, cls, txt, par) => { const e = D.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; par?.appendChild(e); return e; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100;
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const MODE_TXT = { w: '걷는 중', d: '운전 중', a: '비행기', f: '수트 비행', p: '같이 타는 중', b: '버스 타는 중', t: '차로 이동 중' }, MODE_ICO = { w: '🚶', d: '🚗', a: '✈️', f: '🦾', p: '🧑‍🤝‍🧑', b: '🚌' };
  // 감정표현: 서버 social emote(0~15번, 0.7초에 한 번). 숫자 1~8 키
  const EMOTES = [['👋', '손 흔들기'], ['👍', '좋아요'], ['😂', '웃음'], ['❤️', '하트'], ['🎉', '축하'], ['😮', '놀람'], ['🙏', '고마워요'], ['💃', '춤']];
  const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(OKEY) || '{}') || {}; } catch {}
  const remember = o => { saved = { ...saved, ...o }; try { localStorage.setItem(OKEY, JSON.stringify(saved)); } catch {} };

  D.head.appendChild(Object.assign(D.createElement('style'), { textContent: `
#mp-panel{position:fixed;top:54px;right:12px;z-index:60;width:min(330px,calc(100vw - 24px));max-height:calc(100vh - 140px);overflow:auto;background:rgba(15,23,42,.92);color:#e2e8f0;border:1px solid rgba(148,163,184,.3);border-radius:14px;padding:12px 14px;font:13px/1.45 Pretendard Variable,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35);backdrop-filter:blur(8px)}
#mp-panel[hidden]{display:none}#mp-panel h3{margin:0 0 6px;font-size:15px;display:flex;justify-content:space-between;align-items:center}
#mp-panel .x{background:none;border:0;color:#94a3b8;font-size:18px;cursor:pointer}#mp-panel .row{display:flex;gap:6px;margin:6px 0;align-items:center}
#mp-panel input{flex:1;min-width:0;background:#0b1220;border:1px solid #334155;color:#e2e8f0;border-radius:8px;padding:5px 8px;font:inherit}
#mp-panel button.b{background:#1e293b;border:1px solid #334155;color:#e2e8f0;border-radius:8px;padding:5px 9px;cursor:pointer;font:inherit;white-space:nowrap}
#mp-panel button.b:hover{background:#334155}#mp-panel button.go{background:#2563eb;border-color:#2563eb}#mp-panel button.out{color:#fca5a5}
#mp-panel .who{margin:8px 0;padding:0;list-style:none}#mp-panel .who li{display:flex;gap:8px;align-items:center;padding:5px 0;border-top:1px solid rgba(148,163,184,.15)}
#mp-panel .dot{width:10px;height:10px;border-radius:50%;flex:none}#mp-panel .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mp-panel .sub{color:#94a3b8;font-size:12px}
#mp-chat{position:fixed;left:12px;bottom:150px;z-index:55;width:min(360px,calc(100vw - 24px));font:13px/1.4 Pretendard Variable,system-ui,sans-serif;pointer-events:none}
#mp-chat .log div{background:rgba(15,23,42,.62);color:#f1f5f9;border-radius:8px;padding:3px 8px;margin-top:3px;width:fit-content;max-width:100%;word-break:break-all;transition:opacity .6s}
#mp-chat .log div.old{opacity:0}#mp-chat.open .log div.old{opacity:1}#mp-chat .log b{margin-right:6px}#mp-chat .log .sys{color:#fde68a}
#mp-chat form{display:none;margin-top:6px;pointer-events:auto}#mp-chat.open form{display:flex;gap:6px}
#mp-chat input{flex:1;background:rgba(2,6,23,.9);border:1px solid #475569;color:#fff;border-radius:8px;padding:6px 9px;font:inherit}
#mp-chat button{background:#2563eb;border:0;color:#fff;border-radius:8px;padding:6px 10px;font:inherit}
#mp-panel .emo{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}#mp-panel .emo button{font-size:18px;padding:3px 7px}
#mp-race{position:fixed;top:56px;left:50%;transform:translateX(-50%);z-index:58;background:rgba(124,45,18,.9);color:#fff;border-radius:12px;padding:6px 14px;font:700 14px/1.4 Pretendard Variable,system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.3);pointer-events:none}#mp-race[hidden]{display:none}
@media (max-width:700px){#mp-chat{bottom:200px}}` }));

  // ───────── 패널, 채팅 UI ─────────
  const panel = el('div', null, null, D.body); panel.id = 'mp-panel'; panel.hidden = true;
  const h3 = el('h3', null, null, panel), title = el('span', null, '🌐 함께하기', h3), xBtn = el('button', 'x', '✕', h3);
  xBtn.ariaLabel = '닫기';
  const info = el('div', 'sub', '', panel);
  const nameRow = el('div', 'row', null, panel); el('span', 'sub', '내 이름', nameRow);
  const nameIn = el('input', null, null, nameRow); nameIn.ariaLabel = '내 이름'; nameIn.maxLength = 12; nameIn.placeholder = '서울여행자';
  const nameOk = el('button', 'b', '바꾸기', nameRow);
  const who = el('ul', 'who', null, panel);
  const actRow = el('div', 'row actions', null, panel);
  const inviteB = el('button', 'b go', '친구 초대', actRow), chatB = el('button', 'b', '채팅', actRow), outB = el('button', 'b out', '나가기', actRow);
  inviteB.title = '초대 링크를 보내면 친구가 열자마자 같은 채널로 들어옵니다';
  chatB.title = 'Enter';
  const invRow = el('div', 'inv', null, panel), invIn = el('input', null, null, invRow); invRow.hidden = true; invIn.readOnly = true;
  invIn.ariaLabel = '초대 링크';
  invIn.onkeydown = e => e.stopPropagation(); invIn.onfocus = () => invIn.select();
  const emoRow = el('div', 'emo', null, panel);
  EMOTES.forEach(([ico, t], i) => { const b = el('button', 'b', ico, emoRow); b.title = `${t} (${i + 1})`; b.onclick = () => emote(i); });
  const funRow = el('div', 'row', null, panel), raceB = el('button', 'b', '같이 달리기', funRow), rideOff = el('button', 'b', '내리기', funRow);
  raceB.title = '지도에서 정한 목적지(없으면 앞쪽 900m 도로)까지 2분 경주. 같은 방 모두에게 결승점이 보입니다.'; rideOff.hidden = true;
  raceB.onclick = () => startRace(); rideOff.onclick = () => stopRide(true);
  const raceBar = el('div', null, null, D.body); raceBar.id = 'mp-race'; raceBar.hidden = true;

  const chatBox = el('div', null, null, D.body); chatBox.id = 'mp-chat'; chatBox.hidden = true;
  const chatHeader = el('div', 'chat-title', '채널 대화', chatBox);
  const log = el('div', 'log', null, chatBox), form = el('form', null, null, chatBox), chatIn = el('input', null, null, form), sendB = el('button', null, '보내기', form);
  chatIn.maxLength = 200; chatIn.placeholder = '메시지 (Enter 보내기, Esc 닫기)'; sendB.type = 'submit';
  const logLine = (name, text, color, sys) => {
    const d = el('div', null, null, log);
    if (sys) { d.className = 'sys'; d.textContent = text; } else { const b = el('b', null, name, d); b.style.color = color || '#93c5fd'; d.append(text); }
    while (log.children.length > 8) log.firstChild.remove();
    setTimeout(() => d.classList.add('old'), 9000);
  };
  const chatClose = el('button', 'x', '닫기', chatHeader);
  chatClose.onclick = () => closeChat();
  const openChat = () => { if (state !== 'online') return; panel.hidden = true; chatBox.classList.add('open'); for (const k of [...(keys || [])]) keys.delete(k); chatIn.focus(); };
  const closeChat = () => { chatBox.classList.remove('open'); chatIn.blur(); };
  form.onsubmit = e => { e.preventDefault(); const t = chatIn.value.trim(); if (t) say(t); chatIn.value = ''; closeChat(); };
  chatIn.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') closeChat(); };
  addEventListener('keydown', e => {
    if (e.repeat || state !== 'online' || chatBox.classList.contains('open')) return;
    if (D.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName)) return;
    const dg = /^Digit([1-8])$/.exec(e.code);
    if (dg && !e.ctrlKey && !e.metaKey && !e.altKey) { emote(+dg[1] - 1); return; }
    if (e.key === 'Enter' && !e.target.closest?.('button')) { e.preventDefault(); openChat(); }
  });
  xBtn.onclick = () => { panel.hidden = true; };
  chatB.onclick = () => { panel.hidden = true; openChat(); };
  // 친구 초대: 폰은 공유 시트, PC는 클립보드에 복사. 둘 다 안 되면 패널 안에 링크를 펼쳐 직접 복사하게 한다
  inviteB.onclick = async () => {
    if (state !== 'online') return;
    const url = inviteUrl(), touch = D.body.classList.contains('mb-touch');
    invRow.hidden = true;
    if (touch && navigator.share) { try { await navigator.share({ title: 'KO-OP', text: window.__i18n?.on ? 'Join my channel in KO-OP!' : 'KO-OP에서 같은 채널로 만나요!', url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast?.('초대 링크를 복사했어요.'); invRow.hidden = true; return; } catch {}
    if (state !== 'online' || url !== inviteUrl()) return;
    invIn.value = url; invRow.hidden = false; invIn.focus(); toast?.('초대 링크를 선택해 복사해 주세요.');
  };
  nameOk.onclick = () => { const n = nameIn.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!n) return; PP().set?.({ name: n }); if (n !== myName) join(roomKey, n); };
  nameIn.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') nameOk.click(); };

  // ───────── 연결 상태 ─────────
  let joined = false, failT = 0, attempt = 0, socket = null, chat = null, state = 'offline', myId = null, token = null, roomKey = CHANNELS[0], myName = '', retry = 0, retryT = null, chatRetryT = null, panelT = 0, heard = 0;
  const peers = new Map(), group = new THREE.Group(); group.name = 'mp-peers'; scene.add(group);
  // Friends in the same room (place.js) stand in the room's own scene. Before a room is thrown away they go back to the street's group.
  const seen = o => o.traverse(x => x.layers.enable(5));          // rooms of shops and halls are drawn on layer 5
  const roomed = (e, p = inside()) => !!p && e.room === p.id && Math.hypot(e.tx - p.at.x, e.tz - p.at.z) < FAR;
  watch(p => { for (const e of peers.values()) { const to = p && roomed(e, p) ? p.scene : group; if (e.root.parent !== to) to.add(e.root); e.root.visible = false; officers.off(e); } if (myBub) (p?.scene || group).add(myBub); if (state === 'online') poseT = 1; });
  lend(p => { const list = []; for (const e of peers.values()) if (e.has && roomed(e, p)) list.push({ id: e.id, name: e.name, x: e.tx - p.at.x, y: e.ty, z: e.tz - p.at.z, sit: e.act?.sit || 0, lie: e.act?.lie ?? null, dish: e.act?.dish || 0, first: e.id < String(myId) }); return list; });
  const updateBtn = () => {
    chatBox.hidden = state !== 'online';
    if (chatBox.hidden && chatBox.classList.contains?.('open')) closeChat();
    if (!btn) return;
    const on = state === 'online', conn = state === 'connecting';
    const status = on ? 'on' : conn ? 'conn' : 'off';
    const label = on ? '함께하기 접속자, 초대, 나가기' : conn ? '연결 취소' : '함께하기 켜기: 누르면 바로 채널에 들어갑니다';
    for (const b of [btn, D.getElementById('mb-net')]) {
      if (!b) continue;
      if (b.dataset.st !== status) {
        b.dataset.st = status;
        b.title = label;
        b.setAttribute('aria-label', label);
      }
      if (on) {
        const count = String(peers.size + 1);
        if (b.dataset.n !== count) b.dataset.n = count;
      } else delete b.dataset.n;
    }
  };
  const send = o => { if (socket?.readyState === 1) { try { socket.send(JSON.stringify(o)); return true; } catch {} } return false; };

  // ───────── 아바타 ─────────
  const labelTex = (text, bg) => {
    const c = D.createElement('canvas'), x = c.getContext('2d'), f = 'bold 28px Pretendard Variable,sans-serif';
    x.font = f; c.width = Math.ceil(x.measureText(text).width) + 24; c.height = 42; x.font = f;
    x.fillStyle = bg; x.beginPath(); x.roundRect ? x.roundRect(0, 0, c.width, 42, 10) : x.rect(0, 0, c.width, 42); x.fill();
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(text, 12, 22);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return [t, c.width];
  };
  const sprite = (text, bg, s = .0011) => {
    const [t, w] = labelTex(text, bg), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, fog: false, alphaTest: .5 }));   // 지명 라벨(zero-hitch)과 같은 설정: depthTest를 끄면 이 렌더 경로에서 안 보인다
    sp.scale.set(w * s, 42 * s, 1); sp.renderOrder = 5; sp.raycast = () => {}; return sp;
  };
  const dropSprite = sp => { if (!sp) return; sp.removeFromParent(); sp.material.map.dispose(); sp.material.dispose(); };
  const dispose = o => o?.traverse(m => { m.geometry?.dispose?.(); for (const mt of [].concat(m.material || [])) { mt.map?.dispose(); mt.dispose(); } });
  function makePeer(o) {
    const color = COLORS[hash(o.id) % COLORS.length], root = new THREE.Group();
    const person = makePerson(); person.traverse(m => { if (m.isMesh) m.castShadow = false; });
    const shirt = person.children.find(m => m.isMesh && m.material?.color && Math.abs(m.position.y - 1.15) < .2)?.material;
    shirt?.color.set(color);
    root.add(person); group.add(root); seen(root);
    const e = { id: o.id, color, root, person, legs: person.userData, suit: null, car: null, carId: '', carLoading: '', label: null, labelKey: '', bub: null, bubT: 0,
      av: null, avTok: '', avExtra: '', avSeen: 0, line: '', lineT: 0, has: false, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, vx: 0, vy: 0, vz: 0, pAt: 0, yaw: 0, tyaw: 0, mode: 'w', cellKey: '', phase: 0, name: '', dist: 0 };
    peers.set(o.id, e); return e;
  }
  let decks = null, gears = null, gearsAsked = false, pedals = null, pedalsAsked = false;
  function shipDeck(e, x, y, z) {
    decks ||= import('../traffic-ext/moving-solids.js').then(m => { decks = m; }, () => {}); const S = decks.solidsOf?.(); if (!S) return;
    if (!e.car || e.mode !== 'd' || e.carId !== 'fishingboat') { S.remove(e.deck); e.deck = null; return; }
    S.move(e.deck ||= S.add(decks.SHAPES.fishingBoat), x, y, z, Math.sin(e.yaw), Math.cos(e.yaw));
  }
  function dropPeer(e) { officers.off(e); riots?.off(e); pedals?.off(e); gears?.off(e); if (e.deck) decks.solidsOf()?.remove(e.deck); e.avTok = ''; e.av?.dispose(); e.av = null; e.root.removeFromParent(); dropSprite(e.label); dropSprite(e.bub); dispose(e.person); dispose(e.suit); peers.delete(e.id); }   // 차 모형은 차고 캐시와 지오메트리를 같이 써서 버리지 않는다
  function setLabel(e) {
    const key = e.name + '|' + e.mode;
    if (key === e.labelKey) return;
    e.labelKey = key; dropSprite(e.label);
    e.label = sprite(`${MODE_ICO[e.mode] || ''} ${e.name}`.trim(), 'rgba(15,23,42,.82)'); e.root.add(e.label); seen(e.label);
  }
  function bubble(e, text) {
    dropSprite(e.bub); e.bub = sprite(text.length > 26 ? text.slice(0, 25) + '…' : text, 'rgba(37,99,235,.92)', .001); e.root.add(e.bub); seen(e.bub); e.bubT = 6;
    e.line = text; e.lineT = Math.min(5, .8 + text.length * .13);          // the realistic people move their mouths about as long as saying it takes
  }
  // 보낼 때 밑줄을 뺀 차종(suvmid)을 차고의 이름(suv_mid)으로 되돌린다
  const plainId = id => String(id || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14);
  async function carModel(id) {
    const specs = (globalThis.__game?.fleet || await globalThis.__game?.ensureFleet?.())?.specs || {};
    return vehicleModel?.(Object.keys(specs).find(k => plainId(k) === id) || id);
  }
  function setMode(e, mode, carId) {
    e.mode = mode;
    const inCar = mode === 'd' || mode === 'a';
    e.person.visible = mode === 'w';
    if (mode === 'f') { if (!e.suit) { e.suit = makeSuit(); e.suit.traverse(m => { if (m.isMesh) m.castShadow = false; }); e.root.add(e.suit); } e.suit.visible = true; } else if (e.suit) e.suit.visible = false;
    if (inCar && carId && carId !== e.carId && carId !== e.carLoading) {
      e.carLoading = carId;
      carModel(carId).then(m => {
        if (!m || e.carLoading !== carId || !peers.has(e.id)) return;
        if (e.car) e.root.remove(e.car);
        const w = new THREE.Group(); m.rotation.y = PI; w.add(m); m.traverse(o => { if (o.isMesh) o.castShadow = false; });
        e.car = w; e.carId = carId; e.root.add(w); w.visible = e.mode === 'd' || e.mode === 'a'; e.person.visible = e.mode === 'w';
      }).catch(() => {});
    }
    if (e.car) e.car.visible = inCar;
    if (inCar && !e.car) e.person.visible = true;   // 차 모형을 받기 전에는 사람으로라도 보인다
  }

  // ───────── 받기: 서버 state(10Hz) → 자리 풀기, 속도 추정 ─────────
  const LOOK_C = /^c(\d{1,3})x(\d{1,3})y(\d{1,2})$/, LOOK_M = /^m([wdafpbt])([a-z0-9]{0,14})$/, LOOK_V = /^[vw][0-9a-z]{15}$/;
  // 다른 플레이어의 꾸민 외형(v, w 토큰, public/avatar/avatar.js onlineToken)을 내 아바타와 같은 시스템으로 짓는다. 가까운 8명까지, 한 번에 하나씩
  const avMgr = () => { const G = globalThis.__game; return G?.avatar?.makeDouble ? Promise.resolve(G.avatar) : Promise.resolve(G?.ensureAvatar?.()); };
  const realPeople = () => !!globalThis.__game?.avatar?.realistic, wantOf = e => (realPeople() ? e.avTok + e.avExtra : e.avTok);
  let avBusy = false;
  function requestAv(e, now) {
    if (avBusy || !e.avTok || e.avOk === wantOf(e) || now < e.avRetryAt) return;
    // the second half of a look comes within seconds: better to wait a moment than to dress somebody twice
    if (!e.av && realPeople() && !e.avExtra && e.avTok[0] === 'v' && now - e.avSeen < 2000) return;
    if (!e.av) {
      let count = 0;
      for (const peer of peers.values()) if (peer.av && ++count >= 8) return;
    }
    void buildAv(e);
  }
  async function buildAv(e) {
    avBusy = true; const t = wantOf(e), first = e.avTok, extra = e.avExtra;
    const current = () => peers.get(e.id) === e && wantOf(e) === t;
    const retry = () => {
      if (!current()) return;
      e.avDelay = Math.min(30000, e.avDelay ? e.avDelay * 2 : 1500);
      e.avRetryAt = performance.now() + e.avDelay;
    };
    try {
      // On mobile, loading the module can precede loading its part IDs by 8 s.
      // A missing manifest is temporary. Only reject a code after it is ready.
      const m = await avMgr();
      if (!current()) return;
      if (!m || !await m.ensureReady()) return retry();
      if (!current()) return;
      let p = m.untok(first);
      if (!p) { e.avRetryAt = Infinity; return; }
      if (m.realistic && extra) p = withExtra(p, extra);
      const d = await m.makeDouble(p, { seed: e.id });
      if (!d) return retry();
      if (!current()) { d.dispose(); return; }
      pedals?.off(e); e.av?.dispose(); e.av?.obj.removeFromParent(); e.av = d; e.air = ''; e.avOk = t; e.did = e.bodily = ''; e.root.add(d.obj); seen(d.obj);
      e.person.traverse(o => { if (o.isMesh) o.visible = false; });   // 캡슐은 자리 잡기와 몸짓 기준으로만 남긴다
    } catch { retry(); } finally { avBusy = false; }
  }
  function onState(list) {
    const now = performance.now(), alive = new Set();
    for (const o of list || []) {
      if (!o || o.id === myId || !Number.isFinite(o.x)) continue;
      alive.add(o.id);
      const e = peers.get(o.id) || makePeer(o); e.heardAt = now;
      let cx = 0, cz = 0, yb = 0, mode = 'w', car = '';
      let vt = '', xt = '', nt = '', qt = '', rt = ''; for (const t of o.look || []) { let m; if ((m = LOOK_C.exec(t))) { cx = +m[1] - 100; cz = +m[2] - 100; yb = +m[3]; } else if ((m = LOOK_M.exec(t))) { mode = m[1]; car = m[2]; } else if (LOOK_V.test(t)) vt = t; else if (EXTRA.test(t)) xt = t; else if (LOOK_N.test(t)) nt = t; else if (LOOK_R.test(t)) rt = t; else if (LOOK_Q.test(t)) qt = t; }
      // The 16 character extra slot carries one full pitch, never chat or pose.
      e.diamond = o.look?.find(t => /^k[0-9a-z]{15}$/.test(t)) || '';
      e.blockGame = o.look?.find(t => blockToken.test(t) || filmToken.test(t) || radioToken.test(t)) || '';
      if (e.diamond) { vt = e.avTok; e.fieldAction = o.speed; }
      if (e.blockGame) vt = e.avTok;
      if (qt) vt = e.avTok; e.race = qt;                                       // in a race together: racing/meet.js
      if (nt) { vt = e.avTok; e.crewTok = nt; e.crewAt = now; }             // officers stand round them: officers.js
      if (rt) { vt = e.avTok; e.riotTok = rt; e.riotNew = true; }
      if (xt) { vt = e.avTok; if (xt !== e.avExtra) { e.avExtra = xt; e.avDelay = e.avRetryAt = 0; } }          // the two halves of a look take turns
      // Walking pose suffixes identify a shared station, carriage or scheduled flight.
      // 'mwdown': 쓰러져 구급대원을 기다린다 (life/casualties.js). 장소가 아니므로 같은 거리에 그대로 보인다
      e.down = mode === 'w' && car === 'down'; if (e.down) car = '';
      // 'mwdt...': 근무 중이다 (jobs/roles.js packDuty). 이것도 장소가 아니다
      e.duty = mode === 'w' && /^dt[a-z][012]/.test(car) ? car : ''; if (e.duty) car = '';
      e.led = mode === 't'; if (e.led) mode = 'd';                       // somebody else drives them: a called taxi, a police car, an ambulance
      e.with = mode === 'p' ? car : ''; if (e.with) car = '';          // whose car: tagOf() of the driver
      if (mode === 'b') { e.busIs = car; e.spotIn = o.speed; car = ''; }          // on a bus: which one, and where in it (traffic-ext/shared-bus.js)
      // 'mwml...': in the MILES exercise (visit/reserve/miles-rules.js pack). Not a place either
      e.miles = mode === 'w' && /^ml[0-9a-j][0-7]/.test(car) ? car : ''; if (e.miles) car = '';
      const room = mode === 'w' ? car : '';
      e.flight = mode === 'a' && car.startsWith('jet') ? car : '';
      if (e.flight) car = 'airliner';
      if (room !== e.room) { e.room = room; e.has = false; e.vx = e.vy = e.vz = 0; }
      if (vt !== e.avTok) { if (vt[0] === 'w') e.avExtra = ''; e.avTok = vt; e.avSeen = now; e.avDelay = e.avRetryAt = 0; }
      requestAv(e, now);
      const nm = String(o.name || '서울여행자').slice(0, 14);
      if (nm !== e.name) e.name = nm;
      if (mode === 'p' && e.mode !== 'p' && e.has && st.mode === 'drive' && (e.with ? e.with === tagOf(myId) : Math.hypot(e.x - st.pos.x, e.z - st.pos.z) < 20)) toast?.(`🧑‍🤝‍🧑 ${nm}님이 같이 탔어요`);
      if (mode !== e.mode || (mode !== 'w' && car && car !== e.carId)) setMode(e, mode, mode === 'w' ? '' : car);
      setLabel(e);
      const ck = cx + ',' + cz + ',' + yb, cellMoved = e.has && ck !== e.cellKey; e.cellKey = ck;
      if (cellMoved) continue;   // 칸 번호(look)가 먼저 오고 새 자리(pose)는 다음 틱에 온다: 이번 것은 옛 자리라 건너뜀
      const x = o.x + cx * CELL, z = o.z + cz * CELL, y = o.y + yb * YB;
      e.tyaw = o.yaw || 0;
      if (e.flight) {
        e.attitude = attitude(o.speed);
        e.received = now;
      }
      e.act = mode === 'w' && !e.down ? unpack(o.speed) : null; if (e.gear && !e.act?.gear) gears.off(e);       // sitting, lying, eating: place.js
      if (!e.has) { e.has = true; e.x = e.tx = x; e.y = e.ty = y; e.z = e.tz = z; e.yaw = e.tyaw; e.pAt = now; continue; }
      if (x === e.tx && y === e.ty && z === e.tz) continue;
      const jump = Math.hypot(x - e.tx, z - e.tz), dtp = (now - e.pAt) / 1000;
      if (jump > 150) { e.x = e.tx = x; e.y = e.ty = y; e.z = e.tz = z; e.vx = e.vy = e.vz = 0; e.pAt = now; continue; }
      if (dtp > .04 && dtp < 1.2) {
        const k = dtp < .3 ? .6 : 1;   // 쉬었다 다시 움직이면 새 속도를 그대로
        e.vx += (clamp((x - e.tx) / dtp, -90, 90) - e.vx) * k; e.vz += (clamp((z - e.tz) / dtp, -90, 90) - e.vz) * k; e.vy += (clamp((y - e.ty) / dtp, -60, 60) - e.vy) * k;
      } else if (dtp >= 1.2) { e.vx = e.vy = e.vz = 0; }
      e.tx = x; e.ty = y; e.tz = z; e.pAt = now;
    }
    for (const e of [...peers.values()]) if (!alive.has(e.id)) { if (state === 'online' && e.name) logLine('', `👋 ${e.name}님이 나갔어요`, '', true); dropPeer(e); }
    cabin()?.refresh();
    for (const e of peers.values()) if (!e.greeted) { e.greeted = true; if (e.name && !e.quiet) logLine('', `🙌 ${e.name}님이 함께하고 있어요`, '', true); }
    updateBtn();
  }

  // ───────── 보내기: 10Hz, 바뀔 때만. 큰 좌표는 칸 번호(look) + 칸 안 좌표(pose) ─────────
  let cx = 0, cz = 0, yb = 0, lookSent = '', lookAt = -1e9, poseT = 0, lastPose = '', prevX = NaN, prevZ = NaN, mySpeed = 0;
  // City buses and coaches: the bus of whoever is on it drives the same way for everybody (traffic-ext/shared-bus.js)
  let aboard = null, busKit = null, busLines = null, busAsked = false;
  function lines() {
    const B = globalThis.__game?.traffic?.boarding; if (busLines || busAsked || !B?.share || !globalThis.__game.traffic.dispatch?.draw) return busLines;
    busAsked = true; import('../traffic-ext/shared-bus.js').then(m => { busKit = m; busLines = B.share(m); }, () => { busAsked = false; }); return null;
  }
  // Carried in somebody else's car (life/carried.js): the others see that car, with me on its back seat
  const led = { net: { x: 0, y: 0, z: 0, yaw: 0 }, id: '' };
  function taken() {
    const c = st.mode === 'walk' && !ride && st.stay, ag = c?.ag, m = c?.free && !c.over && ag?.active && !st.seat?.air && ag.motion; if (!m || !ag.kind || ag.isBus) return null;
    const F = globalThis.__game?.fleet?.specs || {}; led.id = F[ag.kind] ? ag.kind : F[ag.model] ? ag.model : 'sedan_c';
    led.net.x = m[4]; led.net.y = m[5]; led.net.z = m[6]; led.net.yaw = m[9] + PI; return led;
  }
  const cabin = () => st.airRide?.seats || st.airCabin || st.airPilot?.seats;
  // Indoors: metres in the room, laid around a spot of the map that every device knows. So friends meet inside although each device
  // has the room elsewhere, and the distance from the street still leads to the right door.
  const roomNet = {};
  function roomPose() { const p = inside(); if (!p || st.mode !== 'walk') return null; return Object.assign(roomNet, { room: p.id, x: p.at.x + st.pos.x - p.o.x, y: (st.seat?.netPose?.()?.y ?? st.pos.y) - p.o.y, z: p.at.z + st.pos.z - p.o.z, yaw: st.yaw }); }
  const netPose = () => aboard?.pose || taken()?.net || st.airRide?.net || (st.airCabin?.mine && st.airCabin.net) || st.metro?.net || roomPose() || st.pos;
  const doing = () => aboard || taken() || st.mode !== 'walk' || ride || flight() || st.airCabin ? null : st.metro ? st.metro.net.sit ? { sit: st.metro.net.sit } : null : st.seat?.netPose ? st.seat.netPose() : st.seat?.doing;
  // Everything else the body is doing right now (swimming, jumping, fighting, a phone, a cup in the hand, a bicycle): read from the body itself
  const own = { name: '', t: 0, turn: 0 };
  function body() {
    if (aboard || taken() || st.mode !== 'walk' || ride || flight() || st.airCabin) return null;
    if (st.bike && !st.swimP?.on) return { do: 'bike' };
    const a = globalThis.__game?.avatar?.acting?.().filter(x => !x.ending && packBody({ do: x.name }) && !EMOTE_GESTURES.includes(x.name)).at(-1);
    if (!a) { own.name = ''; return null; }
    if (a.name !== own.name || a.t < own.t) own.turn = (own.turn + 1) % 32;        // the same blow once more
    own.name = a.name; own.t = a.t;
    return { do: a.name, side: a.side, need: a.need, turn: own.turn };
  }
  const flight = () => st.airRide || st.airPilot;
  const inFlight = e => e.flight || e.room?.startsWith('jet');
  let extraOf = '', extraIs = '', extraT = 0;
  const myExtra = av => { const now = performance.now(); if (now - extraT > 2000) { extraT = now; const p = av.profile, k = JSON.stringify(p); if (k !== extraOf) { extraOf = k; extraIs = packExtra(p); } } return extraIs; };
  // Officers and guards round me, in the axes my own place is sent in
  const around = createWatch(); let guards = '', guardsT = 0;
  // The riot bus sent for me and its officers. The module comes with the first bus, mine or another player's
  let riotKit = null, riots = null, riotP = null, riotTok = '', riotT = 0;
  const riotLoad = () => riotP ||= import('./riot-share.js').then(m => { riotKit = m; riots = m.createRiotShare({ THREE, scene, seen }); }, () => { riotP = null; });
  function myRiot(now) {
    if (now - riotT < 250) return riotTok; riotT = now; riotTok = '';
    const B = (st.mode === 'walk' || st.mode === 'drive') && !inside() && !ride && !flight() && !taken() ? globalThis.__game?.traffic?.dispatch?.custody?.pursuit?.riotBus : null, q = B?.share?.(); if (!q) return '';
    if (riotKit) riotTok = riotKit.write(q); else riotLoad();
    return riotTok;
  }
  function riotFrame(dt, now) {
    for (const e of peers.values()) if (e.riotNew) { if (!riots) { riotLoad(); break; } e.riotNew = false; if (e.has && !e.room) riots.hear(e, e.riotTok, now); }
    riots?.frame(dt, now);
  }
  function myGuards(p, now) {
    if (now - guardsT > 200) { guardsT = now; guards = ride || flight() || st.airCabin || taken() || st.mode !== 'walk' ? '' : around(st.pos, aboard ? -aboard.pose.yaw : (p.yaw ?? st.yaw) - st.yaw); }
    return guards;
  }
  function myLook() {
    const p = netPose();
    if (Math.abs(p.x - cx * CELL) > KEEP) cx = Math.round(p.x / CELL);
    if (Math.abs(p.z - cz * CELL) > KEEP) cz = Math.round(p.z / CELL);
    const ry = p.y - yb * YB; if (ry > 950 || ry < -150) yb = clamp(Math.floor((p.y + 100) / YB), 0, 40);
    const m = aboard ? 'b' : taken() ? 't' : ride ? 'p' : st.mode === 'drive' ? (isAircraft?.() ? 'a' : 'd') : st.mode === 'fly' ? 'f' : 'w';
    const now = performance.now(), dash = meetKit?.token || st.diamondRoom?.token || blockLink()?.token || '', crowd = dash ? '' : myGuards(p, now), riot = dash ? '' : myRiot(now), slot = crowd || riot ? crewTurn(now) : '';
    const av = globalThis.__game?.avatar, vt = av?.status === 'ready' && (av.onlineToken?.() || av.tok?.()) || '', more = av?.realistic && vt[0] === 'v' && (slot ? slot === 'x' : turnOf(now)) ? myExtra(av) : '';   // 세 번째 토큰: 내 꾸민 외형
    return ['c' + (cx + 100) + 'x' + (cz + 100) + 'y' + yb, 'm' + m + (aboard ? aboard.token : m === 't' ? plainId(taken().id) : m === 'd' || m === 'a' ? plainId(st.airPilot?.net.room || st.car?.id) : ride ? tagOf(ride.id) : st.seat?.jamsilPlayer ? 'jfplayer' : p.room || (m === 'w' && globalThis.__koopCasualties?.of('player') ? 'down' : m === 'w' && (globalThis.__koopMiles?.token || globalThis.__koopDuty?.token) || '')), ...(dash ? [dash] : slot === 'n' ? [riot && (!crowd || riotKit.turn(now)) ? riot : crowd] : more ? [more] : vt ? [vt] : [])];
  }
  function publish(dt, force) {
    if (state !== 'online') return;
    aboard = st.mode === 'walk' && !ride && globalThis.__game?.traffic?.busTrip && lines()?.token(tagOf(myId)) || null;
    const look = myLook(), lk = look.join(','), now = performance.now();
    if (lk !== lookSent) {
      if (now - lookAt < 520) return;   // 서버는 look을 0.5초에 한 번만 받는다: 칸이 바뀐 자리는 look이 간 뒤에 보낸다
      if (send({ t: 'look', look })) { lookSent = lk; lookAt = now; }
    }
    const p = netPose();
    if (dt > 0 && Number.isFinite(prevX)) mySpeed += (Math.hypot(p.x - prevX, p.z - prevZ) / dt - mySpeed) * .5;
    prevX = p.x; prevZ = p.z;
    const msg = { t: 'pose', x: r2(p.x - cx * CELL), y: r2(clamp(p.y - yb * YB, -199, 999)), z: r2(p.z - cz * CELL), yaw: r2(Math.atan2(Math.sin(p.yaw ?? st.yaw), Math.cos(p.yaw ?? st.yaw))), speed: Math.round(clamp(mySpeed, 0, 99) * 10) / 10 };
    const act = doing(); if (act && (act.sit || act.lie != null || mySpeed < .3)) msg.speed = pack(act) || msg.speed; if (act?.gear) msg.speed = packGear(act) || msg.speed;
    if (aboard) msg.speed = aboard.speed; else if (!(msg.speed < 0)) msg.speed = packBody(body()) || msg.speed;
    if (st.airPilot) {
      msg.speed = flightPose(st.car, st.airPilot.gear, st.airPilot.seats?.net.x);
      msg.yaw = Math.atan2(Math.sin(st.yaw), Math.cos(st.yaw));
    }
    if (st.diamondRoom?.action && look[2] === st.diamondRoom.token) msg.speed = st.diamondRoom.action;
    const s = JSON.stringify(msg);
    if (force || s !== lastPose) { if (send(msg)) lastPose = s; }
  }

  // ───────── 채팅(전체 채팅 서버를 학교 id + 방으로 거름) ─────────
  const seenChat = new Set();   // 다시 붙으면 서버가 지난 대화(history)를 또 보내므로 id로 한 번만
  function connectChat() {
    clearTimeout(chatRetryT);
    if (chat) { chat.onclose = null; try { chat.close(); } catch {} chat = null; }
    if (state === 'offline') return;
    const pp = PP().get(), u = new URL(SERVER, location.href);
    u.searchParams.set('chat', '1'); u.searchParams.set('school', WORLD_ID); u.searchParams.set('room', roomKey); u.searchParams.set('name', myName);
    if (/^#[0-9a-f]{6}$/i.test(pp.color || '')) u.searchParams.set('color', pp.color);
    if (/^[a-z0-9]{6,24}$/.test(pp.id || '')) u.searchParams.set('pid', pp.id);
    let c; try { c = chat = new WebSocket(u); } catch { return; }
    c.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      const mine = x => x && x.school === WORLD_ID && String(x.room || '') === roomKey && (!x.id || (!seenChat.has(x.id + '@' + x.at) && !!seenChat.add(x.id + '@' + x.at)));   // the server counts ids from 1 again after a restart
      if (m.t === 'history') { for (const x of (m.list || []).filter(mine).slice(-4)) logLine(x.name, x.text, x.color); }
      else if (m.t === 'chat' && mine(m)) {
        logLine(m.name, m.text, m.color);
        for (const e of peers.values()) if (e.name === m.name) bubble(e, m.text);
      } else if (m.t === 'slow') logLine('', '⏳ 조금 천천히 보내 주세요', '', true);
      else if (m.t === 'muted') logLine('', '🔇 신고가 쌓여 잠시 채팅을 쉬어요', '', true);
    };
    c.onclose = () => { if (chat === c) { chat = null; if (state !== 'offline') chatRetryT = setTimeout(connectChat, 4000); } };
  }
  function say(text) {
    if (chat?.readyState !== 1) { logLine('', '💬 채팅 서버에 다시 붙는 중이에요', '', true); connectChat(); return; }
    chat.send(JSON.stringify({ t: 'say', text: text.slice(0, 200) }));
  }

  // ───────── 입장, 퇴장 ─────────
  function closeDeck() {
    st.diamondRoom = null;
    connectBlock(null);
    st.airCrew?.close();
    st.airCrew = null;
    cabin()?.refresh();
    st.airPilot = null;
  }
  function leave(keepPeers) {
    closeDeck();
    clearTimeout(retryT); clearTimeout(chatRetryT);
    if (socket) { socket.onclose = socket.onopen = socket.onmessage = socket.onerror = null; if (socket.readyState < 2) socket.close(); }
    if (chat) { chat.onclose = null; try { chat.close(); } catch {} }
    socket = chat = myId = null; lastPose = lookSent = ''; state = 'offline'; if (!keepPeers) stopRide(); endRace();   // a passenger stays in the car while the line comes back
    if (!keepPeers) { joined = false; clearTimeout(failT); failT = 0; }
    invRow.hidden = true; invIn.value = '';
    showPassengers(null);
    if (!keepPeers) for (const e of [...peers.values()]) dropPeer(e);
    updateBtn(); renderPanel();
  }
  function join(room = roomKey, name) {
    const pp = PP().get();
    name = String(name || pp.name || saved.name || '').trim().slice(0, 12);
    if (!name) { name = (window.__i18n?.on ? 'Traveler' : '서울여행자') + (hash(pp.id) % 9000 + 1000); }
    if (name !== pp.name) PP().set?.({ name });
    const sameRoom = cleanRoom(room) === roomKey && token;
    leave(retry > 0); roomKey = cleanRoom(room); myName = name; remember({ on: true, room: roomKey, name });
    const u = new URL(SERVER, location.href); u.searchParams.set('room', WORLD_ID + '-' + roomKey); u.searchParams.set('name', name);
    if (sameRoom) u.searchParams.set('resume', token);
    state = 'connecting'; updateBtn(); renderPanel();
    // 27차 비평: 서버가 막혀 있으면 'Cancel connection'만 40초 넘게 남았다. 8초 안에 방에 못 들어가면 한 번 알린다 (혼자 하기는 그대로, 재시도는 계속)
    // 30차: 세션에 한 번이 아니라 누를 때마다 한 번 (fresh()가 새 시도를 연다). 누른 일의 답이라 첫 안내 카드가 떠 있어도 보인다. 몇 번째인지 적어 같은 말 20초 거르기에도 걸리지 않게
    if (!joined && !failT) { const n = attempt || 1; failT = setTimeout(() => { failT = -1; if (!joined && state === 'connecting') toast?.(`⚠️ 함께하기 서버에 연결하지 못했어요 (${n}번째 시도). 혼자 계속하며 다시 시도해요`, true); }, 8e3); }
    heard = performance.now(); let s; try { s = socket = new WebSocket(u); } catch { state = 'offline'; updateBtn(); toast?.('⚠️ 함께하기 서버에 연결할 수 없어요'); return; }
    s.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.t === 'welcome' || state === 'online') heard = performance.now();
      if (m.t === 'welcome') {
        const first = retry === 0;
        connectBlock({
          id: m.id, token: '',
          read: () => [...peers.values()].filter(e => e.blockGame).map(e => ({ id: e.id, token: e.blockGame })),
        });
        st.diamondRoom = {
          id: m.id, token: '',
          read: () => [...peers.values()].filter(e => e.diamond).map(e => ({ id: e.id, token: e.diamond, action: e.fieldAction })),
        };
        st.airCrew = aircrew(send, peers, m.id);
        st.airCrew.update(m.claims);
        myId = m.id; token = m.token; retry = 0; state = 'online'; joined = true; clearTimeout(failT); failT = 0;
        for (const o of m.players || []) { const e = peers.get(o.id); if (!e && o.id !== myId) (makePeer(o)).quiet = !first; }
        onState(m.players); publish(0, true); connectChat(); send({ t: 'visible', value: !D.hidden });
        if (first) {
          toast?.(peers.size ? `🌐 함께하기 연결! 방 ${roomKey}, ${peers.size + 1}명` : '🌐 함께하기 연결! 아직 혼자예요. 친구 초대로 링크를 보내 보세요');
          logLine('', `🌐 방 ${roomKey}에 들어왔어요. Enter로 채팅`, '', true);
          if (!saved.seen) { remember({ seen: 1 }); panel.hidden = false; }   // 처음 한 번은 접속자와 초대 단추가 있는 창을 열어 다음 할 일을 보여 준다
        }
        updateBtn(); renderPanel();
      } else if (m.t === 'state' && state === 'online') {
        st.airCrew.update(m.claims);
        onState(m.players);
      } else if (m.t === 'claims') st.airCrew?.update(m.claims);
      else if (m.t === 'claim') st.airCrew?.reply(m);
      else if (m.t === 'social') onSocial(m);
    };
    s.onclose = ev => {
      if (socket !== s) return;
      closeDeck();
      const was = state === 'online'; socket = null;
      if (ev.code === 4004) {
        const next = CHANNELS[CHANNELS.indexOf(roomKey) + 1] || (CHANNELS.includes(roomKey) ? null : CHANNELS[0]);
        if (next) { join(next, myName); return; }
        state = 'offline'; updateBtn(); toast?.('😥 모든 채널이 가득 찼어요. 잠시 뒤에 다시 눌러 주세요'); return;
      }
      if (retry >= 6) { leave(); toast?.('🔌 함께하기 연결이 끊겼어요. 버튼을 다시 눌러 주세요', true); return; }
      state = 'connecting'; updateBtn();
      if (was) logLine('', '🔄 연결이 끊겨 다시 붙는 중', '', true);
      retryT = setTimeout(() => join(roomKey, myName), Math.min(8000, 800 * 2 ** retry++));
    };
  }
  D.addEventListener('visibilitychange', () => send({ t: 'visible', value: !D.hidden }));
  let away = false;   // the browser may keep the whole page and show it again (Back after a link): return to the same room then
  addEventListener('pagehide', () => { if (away = state !== 'offline') { const on = saved.on; leave(); remember({ on }); } });
  addEventListener('pageshow', e => { if (e.persisted && away && state === 'offline') { retry = 1; join(roomKey, myName); } away = false; });

  const inviteUrl = () => { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('room', roomKey); u.searchParams.set('autojoin', '1'); return u.toString(); };
  function renderPanel() {
    if (panel.hidden) return;
    const on = state === 'online';
    title.textContent = on ? (CHANNELS.includes(roomKey) ? `함께하기, 채널 ${CHANNELS.indexOf(roomKey) + 1}` : '함께하기, 친구 채널') : state === 'connecting' ? '🌐 연결 중' : '🌐 함께하기 (꺼짐)';
    info.textContent = on ? `지금 ${peers.size + 1}명이 같은 서울에 있어요.` : state === 'connecting' ? '서버에 붙는 중이에요.' : '버튼을 누르면 바로 다시 들어갑니다.';
    if (D.activeElement !== nameIn) nameIn.value = myName || PP().get().name || '';
    chatB.disabled = inviteB.disabled = !on;
    if (!on) invRow.hidden = true;
    outB.textContent = on || state === 'connecting' ? '나가기' : '접속하기';
    outB.onclick = on || state === 'connecting' ? () => { leave(); remember({ on: false }); panel.hidden = true; toast?.('🔌 혼자 하기로 돌아왔어요', true); } : () => { fresh(); join(CHANNELS[0], nameIn.value); };
    who.textContent = '';
    const me = el('li', null, null, who); el('span', 'dot', null, me).style.background = PP().get().color || '#3b82f6';
    el('span', 'nm', `${myName || '나'} (나)`, me); el('span', 'sub', flight() ? '✈️ '+flight().run.number : MODE_TXT[myLook()[1][1]] || '', me);
    const list = [...peers.values()].sort((a, b) => a.dist - b.dist);
    for (const e of list) {
      const li = el('li', null, null, who); el('span', 'dot', null, li).style.background = e.color;
      el('span', 'nm', e.name, li);
      if (inFlight(e) || flight()) {
        const same = flight()?.net.room === (e.flight || e.room);
        el('span', 'sub', same ? '✈️ '+flight().run.number : inFlight(e) ? MODE_TXT.a : MODE_TXT[e.mode], li);
        continue;
      }
      // Stations and trains count their metres from their own platform: no distance and no way there from the map
      if (/^[sr]/.test(e.room || '')) { el('span', 'sub', st.metro && e.room === st.metro.net.room ? Math.round(e.dist) + 'm' : e.room[0] === 's' ? '지하철역 안' : '지하철 안', li); continue; }
      const house = isHome(e.room), same = !!inside() && roomed(e);
      const far = e.dist < 1000 ? Math.round(e.dist) + 'm' : (e.dist / 1000).toFixed(1) + 'km';
      el('span', 'sub', e.room ? `실내, ${far}` : `${MODE_ICO[e.mode] || ''} ${far}`, li);
      if ((e.mode === 'd' || e.mode === 'a') && !ride) { const rb = el('button', 'b go', '같이 타기', li); rb.onclick = () => rideWith(e); }
      if (same) continue;
      if (house && globalThis.__game?.visitHome) { const b = el('button', 'b go', '집에 놀러 가기', li); b.onclick = () => { if (flight() || !peers.has(e.id)) return; stopRide(); panel.hidden = true; globalThis.__game.visitHome({ id: e.room, name: e.name, x: e.tx, z: e.tz }); }; continue; }
      const go = el('button', 'b', '만나러 가기', li);
      go.onclick = () => { if (flight() || inFlight(e)) return; stopRide(); const a = st.yaw + PI; teleport?.(e.x + Math.sin(a) * 3, e.z + Math.cos(a) * 3); toast?.(e.room ? `${e.name}님이 있는 건물 앞이에요. 문으로 들어가면 만날 수 있어요` : `🚀 ${e.name}님 곁으로 이동!`); };
    }

    rideOff.hidden = !ride; raceB.disabled = !on || !list.length;
  }

  // ───────── 매 프레임: 앞을 내다본 자리로 부드럽게 따라가기 ─────────
  // The flight camera follows the outside of one aircraft. Share a nameplate
  // for fellow passengers instead of rendering people in mid-air.
  let manifest, manifestKey = '';
  function showPassengers(flight) {
    const names = [];
    if (flight) for (const e of peers.values()) {
      if (!e.has) continue;
      if (e.flight === flight.net.room) names.unshift('🧑‍✈️ '+e.name);
      else if (e.room === flight.net.room) names.push(e.name);
    }
    const text = names.length ? '✈ '+flight.run.number+', '+names.slice(0,2).join(', ')+
      (names.length>2 ? ' +'+(names.length-2) : '') : '';
    if (manifestKey !== text) {
      dropSprite(manifest);
      manifestKey = text;
      manifest = text && sprite(text,'rgba(15,35,57,.88)',Math.min(.001,.023/text.length));
      if (manifest) group.add(manifest);
    }
    if (manifest) manifest.position.set(st.pos.x,st.pos.y+14,st.pos.z);
  }
  // A friend who sits, lies or works at something on the spot (e.act). Their seat, bed or table is the same one in this room.
  function settle(e, dt) {
    const b = e.mode === 'w' && e.act?.over ? e.act : null, tag = b && b.do !== 'bike' ? b.do + b.turn + b.side + (b.gear || '') : '';
    // Release the seat first. Both rides can use the same gesture name.
    if (b && e.did) { e.av?.acts?.stop(e.did); e.did = ''; e.doing = null; }
    if (tag !== (e.bodily || '')) {
      const A = e.av?.acts, was = e.moving;
      if (A) { if (was && was !== b?.do) A.stop(was); e.moving = tag && b.do; if (tag) { const a = A.start(b.do, { side: b.side, need: b.need, arg: b.do === 'climb_out' ? { k: .5 } : b.gear ? e.gearArg : undefined }); if (a) a.t = 0; } e.bodily = tag; }
      const shade = e.av?.obj.getObjectByName?.('ground'); if (shade) shade.visible = !(b && (b.gear || STILL.has(b.do)));
    }
    if (b) { if (e.low) { e.low = e.root.userData.sit = false; fold(e, false); } return false; }
    const a = e.mode === 'w' || e.mode === 'b' ? e.act : null, low = !!a && (a.sit > 0 || a.lie != null), key = a ? a.do : '';
    const arg = a?.gear ? e.gearArg : undefined;
    if (e.did !== key || e.doing?.arg !== arg) {
      const A = e.av?.acts;
      if (A) { if (e.did) A.stop(e.did); e.doing = key ? A.start(key, { seconds: 1e9, out: .15, arg }) : null; e.did = key; }
    }
    if (e.low !== low) { e.low = e.root.userData.sit = low; fold(e, low && a.sit > 0); if (e.av) e.av.obj.position.set(0, 0, 0); }
    if (!a) return false;
    const flat = a.lie != null, turned = flat && a.do !== 'on_stretcher';        // that movement lies down by itself
    if (e.lineT > 0) e.lineT -= dt;
    if (e.anim && (e.anim.t -= dt) <= 0) e.anim = null;
    if (e.anim && !e.anim.shown) { e.anim.shown = true; if (!flat) e.av?.acts.start(EMOTE_GESTURES[e.anim.k] || 'wave'); }
    const raised = flat ? a.lie : 0;
    if (e.av) {
      const o = e.av.obj; o.visible = true; o.position.set(0, raised, 0); o.rotation.set(turned ? -PI / 2 : 0, e.yaw, 0, 'YXZ');
      const pose = a.sit ? e.sitting ||= { sit: true, gaitMode: -2, yaw: 0, _gy: 0, st: { seatHeight: .45 } } : undefined; if (pose) { pose.st.seatHeight = a.sit; pose.st.table = a.dish || /^(eat|type|table)$/.test(key) ? .75 : undefined; }
      e.av.step(dt, 0, undefined, pose, e.lineT > 0 ? e.line : '');
      const g = e.doing; if (g?.g.seconds && g.t > g.g.seconds) g.t -= g.g.seconds;       // over and over, as for the player (people/player.js)
    }
    e.person.rotation.set(flat ? -PI / 2 : 0, e.yaw, 0, 'YXZ'); e.person.position.y = flat ? raised : a.sit ? a.sit - .79 : 0;
    const top = flat ? raised + .75 : a.sit ? a.sit + 1.2 : 2.25;
    if (e.label) e.label.position.y = top; if (e.bub) { e.bub.position.y = top + .42; if ((e.bubT -= dt) <= 0) { dropSprite(e.bub); e.bub = null; } }
    return true;
  }
  function glide(e, now, dt) {
    const k = 1 - Math.exp(-dt * 12), ky = 1 - Math.exp(-dt * 8), kr = 1 - Math.exp(-dt * 10);
    const age = (now - e.pAt) / 1000, lead = age < .22 ? age : Math.max(0, .22 - (age - .22) * .9);   // 소식이 끊기면 내다본 만큼 되돌아온다(멈춤)
    const gx = e.tx + e.vx * lead, gz = e.tz + e.vz * lead, gy = e.ty + e.vy * lead;
    if (Math.abs(gx - e.x) + Math.abs(gz - e.z) > 80) { e.x = gx; e.z = gz; e.y = gy; }
    e.x += (gx - e.x) * k; e.z += (gz - e.z) * k; e.y += (gy - e.y) * ky;
    let dy = e.tyaw - e.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.yaw += dy * kr;
  }
  // Somebody on a bus: seated or standing in the cabin round me when it is my bus, behind its windows when it passes by
  const STEP_UP = .46, SEATED = { sit: .46, lie: null, do: '', dish: 0 };
  function onBus(e, dt, now, here, hidden) {
    const L = lines(); glide(e, now, dt); e.dist = Math.hypot(e.x - here.x, e.z - here.z);
    if (L && e.busWas !== e.busIs) { e.busWas = e.busIs; e.bus = busKit.read(e.busIs); }
    if (L && e.spotWas !== e.spotIn) { e.spotWas = e.spotIn; e.spot = busKit.unpackSpot(e.spotIn) || e.spot; }
    const s = e.spot, at = e.bus && s && L.place(e.bus.tag, s), parent = at?.room || group; if (e.root.parent !== parent) parent.add(e.root);
    e.root.visible = !hidden && (!!at || e.dist < 500); if (!e.root.visible) { company(e, dt, now, { base: e, shown: false }); return; }
    const close = !!at && (!!at.room || Math.hypot(at.x - camP.x, at.z - camP.z) < 45), same = e.inside === at?.room, k = 1 - Math.exp(-dt * 9); e.inside = at?.room;
    // steps along the aisle arrive ten times a second: walk between them
    const was = e.at3 ||= { x: 0, z: 0 }, gx = s ? s.x : 0, gz = s ? s.z : 0, far = !same || Math.hypot(gx - was.x, gz - was.z) > 2, bx = was.x, bz = was.z;
    if (far) { was.x = gx; was.z = gz; } else { was.x += (gx - was.x) * k; was.z += (gz - was.z) * k; }
    const p = at && L.place(e.bus.tag, { ...s, x: was.x, z: was.z }) || e, walk = far || !(dt > 0) ? 0 : Math.hypot(was.x - bx, was.z - bz) / dt;
    e.root.rotation.y = 0; e.root.position.set(p.x, p.y, p.z);
    if (s && at) company(e, dt, now, { base: was, news: s, turned: p.yaw - s.turn, shown: close, floor: x => (x < -1.3 ? STEP_UP : 0) });      // still on the pavement beside the door
    e.act = s?.seated ? SEATED : null; const yaw = e.yaw; e.yaw = p.yaw;
    if (!settle(e, dt)) {
      e.person.rotation.set(0, e.yaw, 0); e.person.position.y = 0;
      if (e.av) { const o = e.av.obj; o.position.set(0, 0, 0); o.rotation.set(0, e.yaw, 0); if (close) e.av.step(dt, walk > .15 ? Math.min(walk, 3) : 0, undefined, undefined, ''); }
      if (e.bub && (e.bubT -= dt) <= 0) { dropSprite(e.bub); e.bub = null; }
    }
    e.yaw = yaw; e.person.visible = close; if (e.av) e.av.obj.visible = close; if (close) requestAv(e, now);
    const top = !at?.room ? 3.4 : s.seated ? 1.66 : 2.25; if (e.label) e.label.position.y = top; if (e.bub) e.bub.position.y = top + .42;
  }
  const riders = [], onFoot = [];
  function drive(dt) {                                     // after everybody has moved: the buses follow, and mine waits for whoever comes to its door
    riders.length = onFoot.length = 0;
    for (const e of peers.values()) if (e.has) { if (e.mode === 'b' && e.bus) { e.key ||= tagOf(e.id); e.v = Math.hypot(e.vx, e.vz); riders.push(e); } else if (e.mode === 'w' && !e.room && e.dist < 60) onFoot.push(e); }
    const B = busLines, trip = globalThis.__game?.traffic?.busTrip; if (!B) return;
    B.update(dt, riders, tagOf(myId), onFoot);
    if (trip?.share) { const mine = B.of(trip.bus)?.tag, L = riders.filter(e => e.bus.tag === mine && e.spot); if (L.length || trip.shared) trip.share(L.map(e => e.spot)); trip.shared = L.length; }
  }
  const officers = createOfficers({ THREE, seen }), company = (e, dt, now, o) => { if (e.crewTok || e.officers) officers.step(e, dt, now, o); };
  const camP = new THREE.Vector3(), crew = createCrew({ THREE, st, peers, getPerson, myId: () => myId, riding: () => ride?.id, tagOf: id => tagOf(id) });
  // On skis, on a lift, under a wing (gear.js). true: the sight draws the chair or the swing itself, and they sit on that one
  const holding = { id: '', first: false, gear: '', arg: null, at: null };
  function alongWith(e, dt) {
    if (!gearsAsked) { gearsAsked = true; import('./gear-shapes.js').then(m => { gears = m.createGear({ THREE, seen, heightAt: (x, z) => globalThis.__game.heightAt(x, z) }); }, () => { gearsAsked = false; }); }
    const p = e.root.position, at = holding.at ||= { x: 0, y: 0, z: 0, yaw: 0 }; at.x = p.x; at.y = p.y; at.z = p.z; at.yaw = e.yaw; holding.id = e.id; holding.first = e.id < String(myId); holding.gear = e.act.gear; holding.arg = e.gearArg;
    const own = held(holding); holding.arg = null;
    if (own) { p.set(at.x, at.y, at.z); e.yaw = at.yaw; return true; }
    // skis stay on the snow although the news of the height comes ten times a second
    if ((e.act.gear === 'ski' || e.act.gear === 'snowboard') && !e.act.arg.air) { const h = globalThis.__game.heightAt?.(p.x, p.z); if (Math.abs(h - p.y) < 4) p.y = h; }
    return false;
  }
  // 함께하는 레이스 (racing/meet.js): 누가 레이스를 모으거나 내가 모으려고 할 때 한 번 받는다
  let meetKit = null, meetP = null, meetT = 0;
  const meet = () => meetP ||= import('../racing/meet.js').then(m => meetKit = m.createMeet({ me: () => tagOf(myId), online: () => state === 'online', toast, hide: () => { panel.hidden = true; },
    peers: () => [...peers.values()].filter(e => e.race && e.has).map(e => ({ tag: tagOf(e.id), name: e.name, token: e.race, root: e.root, v: Math.hypot(e.vx, e.vz) })) })).catch(e => { meetP = null; throw e; });
  function update(dt) {
    if (st.airPilot && (st.mode !== 'drive' || st.airPilot.ticket !== st.tpFrom || st.car.id !== 'airliner')) st.airPilot = null;
    if (state === 'online' && (poseT += dt) >= .1) { publish(poseT); poseT = 0; }
    const here=st.metro?.net || st.pos, room = inside();
    if (myBub) { myBub.position.set(here.x, here.y + (st.mode === 'drive' ? 2.9 : 2.5), here.z); if ((myBubT -= dt) <= 0) { dropSprite(myBub); myBub = null; } }
    if (race) raceTick();
    if ((meetT -= dt) <= 0) { meetT = .2; if (meetKit) meetKit.tick(); else for (const e of peers.values()) if (e.race) { meet().catch(() => {}); break; } }
    if (peers.size) offers();
    if (!panel.hidden && (panelT += dt) > 1) { panelT = 0; renderPanel(); }   // before the return below, or the last friend to leave stays in the list
    // The room talks ten times a second while a friend is in it. Silence means a dead line that has not closed yet (a phone that changed networks)
    if (socket && (state === 'connecting' || peers.size) && performance.now() - heard > 12000) { const s = socket; s?.close(); s?.onclose?.({}); }
    if ((flight() && peers.size) || manifest) showPassengers(flight());
    if (!peers.size) { crew.step(dt); drive(dt); return; }
    const now = performance.now(); riotFrame(dt, now);
    camera?.getWorldPosition?.(camP);
    const seats=cabin();
    let passengers=0;
    for (const e of peers.values()) {
      const place=seats?.peer(e);
      if(place && (st.airCabin || st.airView?.cabin)){
        seatPeer(e,place,st.airView,dt);
        requestAv(e,now);
        continue;
      }
      if(e.seated)standPeer(e);
      if (e.mode === 'b' && e.has) { onBus(e, dt, now, here, !!room || !!st.metro || !!st.airRide); continue; }
      if (e.inside) { e.inside = null; e.at3 = null; }
      const adjacent=st.metro?.adjacent;
      const across=adjacent && e.room===adjacent.room;
      const same = !st.metro && e.has && roomed(e, room), window = !!room && !!st.window && !e.room;       // window: the street is drawn behind the glass of this shop
      const parent = same ? room.scene : group; if (e.root.parent !== parent) parent.add(e.root);
      if (e.av?.body) e.av.body.outside = window;
      if (!same && e.has && !across) e.dist = room ? Math.hypot(e.tx - room.at.x, e.tz - room.at.z) : Math.hypot(e.tx - here.x, e.tz - here.z);
      if (st.airRide || !e.has || (!across && !same && !window && (!!room || (e.room || '') !== (st.metro?.net.room || '')))) { e.root.visible = false; company(e, dt, now, { base: e, shown: false }); continue; }
      const ox = e.x, oz = e.z; glide(e, now, dt);
      let x=e.x,y=e.y,z=e.z,rotation=0;
      if (same) { x += room.o.x - room.at.x; y += room.o.y; z += room.o.z - room.at.z; }
      if (across) {
        // The shared parent is the train for riders, the station for walkers.
        const p=adjacent.pose;
        rotation=adjacent.inside ? -p.yaw : p.yaw;
        const c=Math.cos(rotation),s=Math.sin(rotation);
        if (adjacent.inside) { x-=p.x; y-=p.y; z-=p.z; }
        [x,z]=[c*x+s*z,c*z-s*x];
        if (!adjacent.inside) { x+=p.x; y+=p.y; z+=p.z; }
      }
      e.root.rotation.y=rotation;
      e.dist = Math.hypot(x - here.x, z - here.z);
      const far = same ? false : across ? e.dist>46 || Math.abs(y-here.y)>4 : !st.metro && Math.hypot(e.x - camP.x, e.z - camP.z) > 700;
      // In the narrow aisle, two people can occupy the same doorway.
      e.root.visible = !far && !((st.hallEye || same && globalThis.__game?.cj?.fp) && e.dist < .55 && Math.abs(y-here.y)<1.9);
      if (!e.root.visible && (far || !e.crewTok)) { company(e, dt, now, { base: e, shown: false }); continue; }
      // A pair walking straight through the same door would otherwise put
      // the other passenger inside the local first-person camera.
      const sharedDoor=!across && st.metro?.ride && Math.abs(e.x-here.x)<.75 && Math.abs(e.z-here.z)<.65;
      const offset=sharedDoor ? (here.x<=-9 ? 1 : -1)*(1.75+.85*passengers++) : 0;
      e.root.position.set(x+offset, y, z);
      company(e, dt, now, { base: e, news: e.newsAt ||= { get x() { return e.tx; }, get z() { return e.tz; } }, turned: rotation });
      if (!e.root.visible) continue;
      const geared = e.mode === 'w' && !e.room && e.act?.gear;
      if (geared) {
        // An outgoing stroke still eases out with its own arguments while the boarder stands.
        if (e.gearArg?.is !== geared || e.gearArg.do !== e.act.do) e.gearArg = { is: geared, do: e.act.do, ...e.act.arg };
        ease(e.gearArg, e.act.arg, dt);
        const own = alongWith(e, dt); gears?.step(e, dt, own, now);
      } else if (e.gearArg) { gears?.off(e); e.gearArg = null; }
      const sp = dt > 0 ? Math.hypot(e.x - ox, e.z - oz) / dt : 0;
      if (settle(e, dt)) { if (geared) gears?.draw(e); if (e.dist < 120) requestAv(e, now); continue; }
      if (e.mode === 'w') {
        e.person.rotation.set(e.down ? -PI / 2 : 0, e.yaw, 0, 'YXZ');
        e.phase += dt * clamp(sp, 0, 12) * 2.1;
        const amp = geared ? 0 : clamp(sp / 4, 0, 1) * .65, s = Math.sin(e.phase) * amp, L = e.legs;
        if (L.ll) L.ll.rotation.x = s; if (L.rl) L.rl.rotation.x = -s; if (L.la) L.la.rotation.x = -s * .8; if (L.ra) L.ra.rotation.x = s * .8;
        e.person.position.y = Math.abs(Math.sin(e.phase)) * .05 * amp;
      } else if (e.mode === 'f' && e.suit) {
        e.suit.rotation.set(0, 0, 0); e.suit.rotateY(e.yaw); e.suit.rotateX(Math.min(1.3, sp / 30));
      }
      if (e.car) {
        const a=e.flight && e.attitude;
        e.car.rotation.set(a?.pitch || 0,e.yaw-PI,-(a?.roll || 0),'YXZ');
      }
      if (e.mode !== 'w' && e.person.visible) e.person.rotation.set(0, e.yaw, 0);
      const top = e.mode === 'd' || e.mode === 'a' ? 2.6 : e.mode === 'p' ? 3.1 : 2.25;
      if (e.anim && (e.anim.t -= dt) > 0) {   // 감정표현 몸짓: 0 손 흔들기, 7 춤, 나머지 깡충
        const L = e.legs, k = e.anim.k, w = Math.sin(e.anim.t * 14);
        if (k === 0 && L.ra) { L.ra.rotation.x = 0; L.ra.rotation.z = 2.6 + w * .35; }
        else if (k === 7) { e.person.rotation.y = e.yaw + e.anim.t * 6; e.person.position.y = Math.abs(w) * .25; if (L.la) L.la.rotation.z = -2.4; if (L.ra) L.ra.rotation.z = 2.4; }
        else e.person.position.y = Math.max(0, Math.sin(e.anim.t * 9)) * .3;
      } else if (e.anim) { e.anim = null; if (e.legs.ra) e.legs.ra.rotation.z = 0; if (e.legs.la) e.legs.la.rotation.z = 0; }
      if (e.lineT > 0) e.lineT -= dt;
      if (e.av) {   // recorded walking, and gestures instead of hopping about
        const o = e.av.obj, A = e.av.acts, fly = e.mode === 'f', fast = fly && sp > 4; if (e.suit) e.suit.visible = false; o.visible = fly || e.person.visible; o.position.set(0, 0, 0); o.rotation.set(0, e.yaw, 0);
        const flight = fast ? 'fly' : fly ? 'hover' : ''; if (flight !== (e.air || '')) { if (e.air) A.stop(e.air); e.air = flight; } if (e.down !== !!e.lies) { e.lies = e.down; if (!e.down) A.stop('knocked_down'); } if (e.down) { A.start('knocked_down'); o.position.set(-Math.sin(e.yaw) * .9, 0, -Math.cos(e.yaw) * .9); }
        if (flight) A.start(flight, { arg: { pitch: Math.min(1.35, sp / 14) } });
        if (e.anim && !e.anim.shown) { e.anim.shown = true; if (o.visible) A.start(EMOTE_GESTURES[e.anim.k] || 'wave'); }
        const still = e.mode === 'w' && e.act?.over && (e.act.gear || STILL.has(e.act.do));
        if (o.visible) e.av.step(dt, e.mode === 'w' && sp > .15 && !still ? Math.min(sp, 9) : 0, undefined, undefined, e.lineT > 0 ? e.line : '');
      }
      if (e.mode === 'w' && e.act?.do === 'bike') { if (pedals) pedals.step(e, sp * dt); else if (!pedalsAsked) { pedalsAsked = true; import('./pedal.js').then(m => { pedals = m.createPedals({ THREE, scene }); }, () => { pedalsAsked = false; }); } }
      else if (e.bike) pedals.off(e);
      if (geared) gears?.draw(e);
      // 다른 플레이어가 모는 어선의 갑판에도 올라서서 함께 다닌다
      if (e.car && e.carId === 'fishingboat' || e.deck) shipDeck(e, x, y, z);
      if (e.dist < 120) requestAv(e, now);
      if (e.label) e.label.position.y = top;
      if (e.bub) { e.bub.position.y = top + .42; if ((e.bubT -= dt) <= 0) { dropSprite(e.bub); e.bub = null; } }
    }
    crew.step(dt, camP); drive(dt);
  }

  // ───────── 감정표현 ─────────
  let myBub = null, myBubT = 0, emoAt = 0;
  function emote(i) {
    if (state !== 'online' || !EMOTES[i]) return;
    const now = performance.now(); if (now - emoAt < 750) return; emoAt = now;
    send({ t: 'social', kind: 'emote', e: i }); if (st.mode === 'walk') { globalThis.__game?.avatar?.gesture?.(EMOTE_GESTURES[i]); globalThis.__koopHello?.tell(i); } // 시민도 답한다(life/greet.js)
    dropSprite(myBub); myBub = sprite(EMOTES[i][0] + ' ' + EMOTES[i][1], 'rgba(37,99,235,.92)', .001); (inside()?.scene || group).add(myBub); seen(myBub); myBubT = 2.6;
  }
  function onSocial(m) {
    if (m.kind === 'emote') { const e = peers.get(m.id), em = EMOTES[m.e]; if (!e || !em) return; bubble(e, em[0] + ' ' + em[1]); e.lineT = 0; e.bubT = 2.6; e.anim = { k: m.e, t: 2.4 }; }
    else if (m.kind === 'dash') onDash(m);
    else if (m.kind === 'dashRank') {
      const sec = Math.round((m.ms || 0) / 100) / 10, medal = ['🥇', '🥈', '🥉'][m.n - 1] || '🏁';
      logLine('', `${medal} ${m.name}님 ${m.n}등 도착 (${sec}초)`, '', true);
      if (m.id === myId) toast?.(`${medal} ${m.n}등으로 결승점 도착! ${sec}초`);
    }
  }

  // ───────── 같이 타기: 같은 채널 누구의 차든 빈자리에. 걷기 모드의 st.seat 고리로 내 자리를 그 차에 붙인다(움직이면 내림) ─────────
  let ride = null, asked = false;
  const tagOf = id => id ? hash(id).toString(36) : '';
  const specOf = e => { const F = globalThis.__game?.fleet, id = e.car?.children[0]?.userData.fleetId; return F?.specs?.[id] || null; };
  const spots = e => e.led && /^(police|swat|ambulance|firetruck)/.test(e.carId) ? 0 : crew.free(e, specOf(e));       // a taxi takes another player along, a police car does not
  async function rideWith(e) {
    if (st.metro || flight() || ride) return false;
    if (!e || e.mode !== 'd' && e.mode !== 'a' || e.flight) return false;
    if (spots(e) < 1) { toast?.('빈자리가 없어요'); return false; }
    const high = e.mode === 'a' && above(e) > HIGH; if (high) { toast?.('땅에 내려온 뒤에 탈 수 있어요'); return false; }
    if (st.mode !== 'walk') setGameMode?.('walk');
    if (Math.hypot(e.x - st.pos.x, e.z - st.pos.z) > 40) await teleport?.(e.x + 2, e.z + 2);
    if (!peers.has(e.id)) return false;
    ride = { id: e.id, held: MOVE.some(k => keys?.has(k)) }; st.seat = rideCtl;
    const me = getPerson?.(); if (me) me.visible = false;
    toast?.(`🚗 ${e.name}님 차에 같이 탔어요. 움직이면 내립니다`); publish(0, true); renderPanel(); return true;
  }
  const above = e => { const y = globalThis.__game?.heightAt?.(e.x, e.z); return Number.isFinite(y) ? e.y - y : 0; };
  function rideCtl() {
    const e = ride && peers.get(ride.id), moving = MOVE.some(k => keys?.has(k)); if (ride && !moving) ride.held = ride.warned = false;
    if (!e || e.mode !== 'd' && e.mode !== 'a' || st.mode !== 'walk') { stopRide(true); return false; }
    if (moving && !ride.held) {
      if (e.mode === 'a' && above(e) > HIGH) { if (!ride.warned) toast?.('하늘에서는 내릴 수 없어요. 땅에 내려오면 내려요'); ride.warned = true; }
      else { stopRide(true); return false; }
    }
    st.pos.set(e.x, e.y + .3, e.z); st.yaw = e.yaw; st.vy = 0; st.onGround = true; return true;
  }
  function stopRide(say) {
    if (!ride) return;
    const e = peers.get(ride.id); ride = null;
    if (st.seat === rideCtl) st.seat = null;
    const me = getPerson?.(); if (me) me.visible = st.mode !== 'drive';
    if (e) { const p = beside(e, specOf(e)), up = above(e); st.pos.set(p.x, e.mode === 'a' && up > HIGH ? e.y - up : e.y, p.z); }   // 차 옆으로 내림. 하늘에서 조종사가 나가 버리면 땅에 내려놓는다
    if (say) toast?.('🚪 차에서 내렸어요');
    renderPanel();
  }
  // Beside a car that stands still: the same E prompt as for everything else in the street
  const offer = { near(x, z, out) {
    if (state !== 'online' || !peers.size || ride || st.mode !== 'walk' || st.metro || st.seat || st.bike || inside()) return;
    const n = nearest(peers.values(), st.pos, { specOf, room: spots }); if (!n) return;
    out.push({ kind: 'ride', x: n.e.x, z: n.e.z, d: n.d, r: 3, icon: '🚗', label: tell('{n}님과 같이 타기', { n: n.e.name }), run: () => rideWith(n.e) });
  } };
  const tell = (text, v) => (globalThis.__i18n?.tr?.(text) ?? text).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  function offers() { const it = globalThis.__game?.interact; if (!asked && it?.register) { asked = true; it.register(offer); } }

  // ───────── 같이 달리기: 서버 깃발 경주(social dash, 2분, 도착은 서버가 자리로 확인) ─────────
  let race = null, beam = null;
  function cellOf(id) {
    if (id === myId || !peers.get(id)) return [cx, cz];
    const [a, b] = peers.get(id).cellKey.split(',').map(Number); return [a || 0, b || 0];
  }
  function startRace() {
    if (state !== 'online' || !peers.size) return toast?.('🏁 같은 채널에 다른 플레이어가 있어야 경주를 열 수 있어요');
    let t = map?.dest, label = t?.label || '';
    if (!t) {
      const fx = -Math.sin(st.camYaw ?? st.yaw), fz = -Math.cos(st.camYaw ?? st.yaw);
      const x = st.pos.x + fx * 900, z = st.pos.z + fz * 900, r = nearestRoad?.(x, z, 250);
      t = r ? { x: r.x, z: r.z } : { x, z };
    }
    myLook();
    const wx = t.x - cx * CELL, wz = t.z - cz * CELL;
    if (Math.abs(wx) > 5990 || Math.abs(wz) > 5990) return toast?.('🏁 결승점이 너무 멀어요. 5km 안에서 정해 주세요');
    publish(0, true);
    send({ t: 'social', kind: 'dash', x: wx, z: wz, label: (label || '결승점').slice(0, 30) });
    panel.hidden = true;
  }
  function onDash(m) {
    const [ax, az] = m.id ? cellOf(m.id) : [cx, cz];
    endRace();
    race = { x: m.x + ax * CELL, z: m.z + az * CELL, label: m.label || '결승점', until: performance.now() + (m.left || 120000), done: false };
    const gm = new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: .38, depthWrite: false, fog: false });
    beam = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 600, 16, 1, true), gm); beam.renderOrder = 4;
    beam.position.set(race.x, (g.heightAt?.(race.x, race.z) ?? st.pos.y) + 300, race.z); scene.add(beam);
    if (map && !map.dest) { map.dest = { x: race.x, z: race.z, label: race.label }; race.setDest = true; }
    raceBar.hidden = false;
    const who = m.name || '누군가';
    logLine('', `🏁 ${who}님이 경주를 열었어요: ${race.label}까지 먼저 가기 (2분)`, '', true);
    toast?.(`🏁 ${who}님의 경주 시작! 하늘의 노란 기둥까지 먼저 가세요`);
  }
  function raceTick() {
    const now = performance.now(), left = race.until - now;
    if (left <= 0) { logLine('', '🏁 경주가 끝났어요', '', true); endRace(); return; }
    const d = Math.hypot(race.x - st.pos.x, race.z - st.pos.z), s = Math.ceil(left / 1000), mm = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    raceBar.textContent = race.done ? `🏁 도착! 남은 시간 ${mm}` : `🏁 ${race.label}까지 ${d < 1000 ? Math.round(d) + 'm' : (d / 1000).toFixed(2) + 'km'}, 남은 시간 ${mm}`;
    if (beam) beam.material.opacity = .28 + .12 * Math.sin(now / 250);
    if (!race.done && d < 7) { race.done = true; publish(0, true); send({ t: 'social', kind: 'dashDone' }); }
  }
  function endRace() {
    if (beam) { scene.remove(beam); beam.geometry.dispose(); beam.material.dispose(); beam = null; }
    if (race?.setDest && map?.dest && map.dest.x === race.x) map.dest = null;
    race = null; raceBar.hidden = true;
  }

  // 함께하기 버튼은 켜고 끄기만 한다: 꺼져 있으면 채널 1(가득 차면 다음 채널)에 바로 들어가고, 켜져 있으면 나간다.
  // 접속자, 감정표현, 같이 타기, 같이 달리기는 옆의 👥 버튼(켜져 있을 때만 보임)으로 연다.
  // 사람이 새로 누른 연결 시도: 실패 알림을 다시 한 번 할 수 있게
  const fresh = () => { if (failT > 0) clearTimeout(failT); failT = 0; attempt++; };
  function button() {
    if (state === 'offline') { fresh(); join(CHANNELS[0]); return; }
    if (state === 'online') {
      if (chatBox.classList.contains('open')) closeChat();
      panel.hidden = !panel.hidden;
      renderPanel();
      return;
    }
    leave(); remember({ on: false }); panel.hidden = true; toast?.('🔌 함께하기를 껐어요. 혼자 하기', true);
  }
  updateBtn();
  return {
    join, leave, button, inviteUrl, say, openChat, emote, rideWith: id => rideWith(peers.get(id)), stopRide, startRace, meet,
    update,
    peers: () => [...peers.values()].map(e => ({ id: e.id, room: e.room, act: e.act, at: e.root.position.toArray(), name: e.name, mode: e.mode, aboard: !!flight() && (e.flight || e.room) === flight().net.room, car: !!e.car, carId: e.carId, shown: e.root.visible, seat:e.seated, x: e.x, y: e.y, z: e.z, tx: e.tx, tz: e.tz, vx: e.vx, vz: e.vz, av: !!e.av, avTok: e.avTok })),
    // 27차 비평: 연결 중(conn)에 벌써 시계가 실제 시각으로 바뀌어 깃든 시민의 하루가 건너뛰어졌다. 실제로 방에 들어간 뒤부터 나갈 때까지만 (다시 붙는 중은 포함)
    atHome: () => { const list = []; for (const e of peers.values()) if (e.has && isHome(e.room)) list.push({ id: e.room, name: e.name, x: e.tx, z: e.tz }); return list; },
    duties: () => [...peers.values()].filter(e => e.duty).map(e => ({ name: e.name, text: e.duty })),
    miles: () => [...peers.values()].filter(e => e.miles && e.has).map(e => ({ id: e.id, name: e.name, text: e.miles, x: e.x, y: e.y, z: e.z, yaw: e.yaw, speed: Math.hypot(e.vx, e.vz), acts: e.av?.acts, at: e.root })),
    get inSession() { return joined && state !== 'offline'; },
    status: () => ({ state, room: roomKey, count: state === 'online' ? peers.size + 1 : 0, endpoint: SERVER, id: myId, name: myName }),
    _onState: onState, _encode: () => ({ look: myLook(), cx, cz, yb }),
  };
}
