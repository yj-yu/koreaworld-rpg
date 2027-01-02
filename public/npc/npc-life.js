// 시민으로 살아보기 보조 (번들 밖 모듈, 살아보기를 시작할 때 src/npc/index.js가 불러옴)
//   자동 생활: 켜면 빙의한 시민이 스스로 할 일을 고르고(public/npc/will.js: 하루 계획, 욕구, 성격, 지갑, 영업시간)
//     길을 찾아 걷는다(public/nav/nav.js: 건물을 돌아 보도로). 도착하면 그 일을 한다: 가게에서 사 먹고, 사람과 이야기하고,
//     공원을 걷고, 일터와 집에서는 그 둘레에 머문다. 일을 마치면 다시 고른다 (가만히 서 있지 않는다).
//     먼 곳(ap.walkR m 넘게)은 가까운 지하철역 출구까지 걸어가 타고, 도착역 출구에서 다시 걷는다. 역이 멀면 버스를 탄 것으로 친다.
//     이동 시간만큼 시계를 앞당긴다. 사용자가 직접 방향키를 누르거나 폰 조이스틱을 잡으면 꺼진다.
//   생각 말풍선: 지금 활동, 다음 일정, 날씨, 가족, 친구 관계로 시민의 속마음을 30초마다 3초 동안 보여 준다.
// 문구와 수치: public/data/npc/life.json
import { SECONDS_PER_HOUR, hourSeconds, walkLate, walkHours } from './daily-life.js';
import { baseHeight, heightScale } from '../avatar/look.js';
import { logSpend } from '../lib/spend-log.js';
import { gameDay } from '../lib/game-day.js';
import { createCountyLife, countyLifePaths } from './county-life.js';
import { createCountyLifeSchedule } from './county-life-schedule.js';
import { nextAtHome, homeDoor, familiarAtHome } from '../home/homebody.js';
const { atan2, hypot, PI, round, max, min, sin, cos, random } = Math;
const D = globalThis.document, MV = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space'];
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
// 16차: 생각 말풍선의 가게, 장소, 사람 이름도 영어 화면에서 읽는다 ('I'll eat at 만선2', 'Around 용산구 동자동 ...')
const PL = s => globalThis.__i18n?.place?.(s) ?? s, SH = s => globalThis.__i18n?.shop?.(s) ?? s;
// 영어 화면: 틀 글을 먼저 사전으로 바꾼 뒤 채운다 (채운 글은 사전 키와 맞지 않는다. 앞의 💭가 자리 값에 섞이던 문제)
const L = s => globalThis.__i18n?.tr?.(s) ?? s;
const meal = (k, h) => k === 'lunch_local' && h < 10 ? 'breakfast_local' : k === 'lunch_local' && h >= 16 ? 'dinner_local' : k; // 식사 칸 이름은 시각으로 (아침 10시 전, 저녁 16시 뒤)
const SETTLED = 1e9; // 자리를 잡았다: 다시 걷지 않는다 (Infinity는 근무, 수면 칸)
// 주소에서 동(읍, 면) 이름만: '강동구 암사동 연립 3층' > '암사동' (없으면 그대로)
export const dongOf = s => String(s || '').split(/\s+/).filter(w => /[동읍면가리]$/.test(w) && !/^\d+층$/.test(w)).pop() || String(s || '');
const dayOff = () => { const k = gameDay(); let x = 0; for (let i = 0; i < k.length; i++) x = (x * 31 + k.charCodeAt(i)) % 9973; return x; };
const clk = h => { const m = round(h * 60) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

// 지나가는 사람은 지금 말이 닿는 거리에서만 고른다. 신호 대기, 기존 대화, 다른 층은 제외한다.
export function canTalk(a, p, partner, coll) {
  const close = !!a?.npc && !a.ab && !a.xg && !a._crossWalk && !a.kdT && !a.hl && (!a.st || a.st.scene) && !(a.grT > 0 || a.specT > 0)
    && (partner ? a.w === partner : !(a.talkT > 0))
    && hypot(a.x - p.x, a.z - p.z) <= 2.6 && Math.abs((a.y ?? p.y) - p.y) < 1.5;
  if (!close || !coll?.push) return close;
  // 대화 후보를 고를 때만 눈높이 사이를 약 30cm마다 검사한다. 좌표는 충돌 처리에서 바뀌므로 복사한다.
  const steps = Math.ceil(hypot(a.x - p.x, a.z - p.z) / .3);
  for (let i = 1; i < steps; i++) {
    const t = i / steps, y = p.y + ((a.y ?? p.y) - p.y) * t + 1.35;
    if (coll.push({ x: p.x + (a.x - p.x) * t, y, z: p.z + (a.z - p.z) * t }, .16, y)) return false;
  }
  return true;
}

// npc.js의 대화 타이머와 시선 대상을 함께 설정한다. 다른 만남이 시작됐다면 건드리지 않는다.
export function beginTalk(a, p, seconds, line, onFinish, followup, profile) {
  if (!canTalk(a, p)) return null;
  const npc = a.npc, focus = { yaw: 0, nod: 0, arc: 0 };
  // Standing eyes are at ~92% of height and project about 20cm forward per person.
  // Let the eyes cover the last part and leave the body posture and nod intact.
  const height = q => baseHeight(q.body) * heightScale(q);
  const peer = a.avatar ? height(a.avatar) : a.hM;
  const gaze = {};
  if (profile && Number.isFinite(peer)) {
    const dy = .92 * (height(profile) - peer) + ((p.y ?? 0) - (a.y ?? p.y ?? 0));
    const eyeLine = atan2(dy, max(.42, hypot(a.x - p.x, a.z - p.z) - .4));
    const angle = .72 * eyeLine;
    const tilt = x => max(-.36, min(.23, x - .086));
    const q = a.pq || 0;
    focus.pitch = tilt(angle);
    const lean = q < .5 ? -q * .14 : (q - .5) * .44;
    gaze.pitch = tilt(-angle - lean);
    const residual = d => max(-.047, min(.047, .175*d));
    focus.eye = residual(focus.pitch + .086 - eyeLine);
    gaze.eye = residual(gaze.pitch + .086 + lean + eyeLine);
    a.chatGaze = gaze;
  }
  a.w = p; a.talkT = seconds + .25; a.say = line;
  let closed = false, spoken = line, last = line;
  const present = actors => !closed && a.npc === npc && actors.includes(a) && canTalk(a, p, p);
  const release = () => {
    if (closed) return;
    closed = true;
    focus.eye = focus.pitch = focus.yaw = focus.nod = focus.arc = 0;
    if (a.chatGaze === gaze) a.chatGaze = null;
    if (a.w !== p || a.npc !== npc) return;
    a.w = null; a.talkT = 0;
    a.chatNod = false;
    if (a.say === spoken) a.say = '';
  };
  return {
    present, release, focus,
    update(left, st, dt) {
      if (closed || a.w !== p || a.npc !== npc) return;
      const elapsed = seconds - left;
      // Walk faces +Z. Turn through the short arc, leading with the head.
      // The camera stays where the player put it, even after the exchange.
      const x = a.x - p.x, z = a.z - p.z;
      if (st?.lifeChat === focus && dt > 0 && x * x + z * z > .01) {
        const d = atan2(x, z) - st.yaw, gap = d - 2 * PI * round(d / (2 * PI));
        const limit = 3.2 * min(dt, .08) * min(1, max(0, elapsed - (focus.stop || 0)) * 4);
        const turn = max(-limit, min(limit, gap * min(1, dt * 6)));
        st.yaw += turn;
        focus.arc = gap - turn;
        focus.yaw = max(-.54, min(.54, focus.arc * .5));
      } else focus.yaw = focus.arc = 0;
      // The player hears the opening. The peer takes the second beat.
      const beat = (elapsed - 4.5) / .64;
      focus.nod = beat > 0 && beat < 1 && a.say === spoken ? sin(PI * beat) ** 2 : 0;
      if (a.say !== spoken) return;
      const next = elapsed < 4.5 ? line : followup && elapsed >= 9 && elapsed < 15 ? followup : '';
      if (next === spoken) return;
      a.say = spoken = next;
      if (next) last = next;
      else if (followup && elapsed >= 15) a.chatNod = true;
    },
    finish(actors) {
      const completed = present(actors);
      release();
      if (completed) onFinish?.(npc, last);
      return completed;
    },
  };
}

// Use the sign's outward normal to estimate the public side of a bay.
// The data does not record a door. Keep the shop key at the original sign.
// At a door the road mesh also covers shared alleys. When available,
// the lane test distinguishes them from moving traffic at this height.
function doorLane(col,x,z,y) {
  return col.inTrafficLane?.(x,z,y) ?? col.kindAt(x,z,true) === 1;
}
function canStand(col,x,y,z,door) {
  return Number.isFinite(y) && !(door ? doorLane(col,x,z,y) : col.kindAt(x,z,true) === 1 || col.inTrafficLane?.(x,z,y)) &&
    !col.push({x,z},.4,y+.5);
}
function clearFooting(col,p,door) {
  if (!canStand(col,p.x,p.y,p.z,door)) return false;
  for (let i=0; i<16; i++) {
    const a = i * PI / 8, x = p.x + .4*cos(a), z = p.z + .4*sin(a);
    if (door ? doorLane(col,x,z,p.y) : col.kindAt(x,z,true) === 1) return false;
  }
  return true;
}
function byShop(g,shop,p,fast) {
  const f = shop.front, col = g.streamer?.collider;
  if (!col?.push || !col.kindAt) return true;
  // Fast travel can reach a facade before the collision grid arrives.
  // Even then it cannot buy behind the wall or on another floor.
  const cold = col.roadReady?.(p.x,p.z,45) === false;
  if (cold ? !fast : !clearFooting(col,p,true)) return false;
  if (!f) {
    // A raw point can be chosen before the facade streams in.
    for (const group of g.streamer.root?.children || []) for (const o of group.children)
      for (const s of o.userData.signInfo || []) if (s[7]>1 && s[3]===shop.name &&
        (s[0]-shop.x)**2+(s[1]-shop.z)**2<=256) return false;
    return true;
  }
  const dx = p.x-shop.x, dz = p.z-shop.z, above = f.y-p.y;
  if (!(hypot(dx,dz) <= 3.6 && above > .6 && above <= 7 && dx*f.x+dz*f.z > .4 &&
      Math.abs(dx*f.z-dz*f.x) <= 2)) return false;
  if (cold) return true;
  // A snapped route can end by another shop or behind an intervening wall.
  const tx = shop.x + .55*f.x - p.x, tz = shop.z + .55*f.z - p.z;
  const steps = Math.ceil(hypot(tx,tz)/.4);
  for (let i=1; i<=steps; i++)
    if (!canStand(col,p.x+tx*i/steps,p.y,p.z+tz*i/steps,true)) return false;
  return true;
}
function shopCell(g, shop, x, z) {
  const y = max(g.heightAt(x,z), g.streamer.collider.sidewalkAt?.(x,z) ?? -Infinity);
  return byShop(g, shop, { x, y, z });
}
export function shopApproach(g,shop) {
  const f = shop?.front, col = g.streamer?.collider;
  if (!f || !col?.kindAt || !col.push || !g.heightAt) return;
  const ready = col.roadReady?.(shop.x,shop.z,45) !== false;
  for (const d of [1.5,1,.7]) {
    const x = shop.x+d*f.x, z = shop.z+d*f.z;
    // A distant facade can be visible before the collision grid has warmed.
    if (!ready) return {x,z,r:1};
    // Use the same body, door and height checks as the final purchase.
    if (shopCell(g,shop,x,z)) return {x,z,r:1};
  }
  return null;
}

// Use the usual walking radius, but only stop where the order is valid.
// A free cell beside a sign can still leave one foot in a traffic lane.
export function shopWalk(g, shop) {
  return {
    goalR: 1,
    goalOK: (x,z) => shopCell(g, shop, x, z),
    settle: () => byShop(g, shop, g.st.pos),
  };
}

// A shopfront can be several metres back from a pavement. After a meal,
// look outward. While exploring, follow a footway in the chosen direction.
export async function pavementStep(g,{shop,heading,active}) {
  const p = g.st.pos, col = g.streamer?.collider, f = shop?.front;
  if (!col?.sidewalkAt || !col.push || !col.kindAt || !g.heightAt ||
      col.roadReady?.(p.x,p.z,53) === false) return;
  const explore = heading != null;
  if (!explore && (!f || hypot(shop.x-p.x,shop.z-p.z)>3.6)) return;
  const {x:x0,y:y0,z:z0} = p;
  const a = explore ? heading : atan2(f.x,f.z);
  // Split dense collision meshes across frames. Recheck the caller before resuming.
  let deadline = performance.now()+.4, narrow, short, turn;
  for (let k=0; k<(explore ? 32 : 5); k++) {
    // A short turn is preferable to a long stretch back the way we came.
    if (k===19 && turn) return turn;
    const offset = explore ? ((k+1)>>1)*(k%2 ? 1 : -1) : [0,8,-8,4,-4][k];
    const angle = a + offset*PI/16;
    const u = sin(angle), v = cos(angle);
    let last = y0, pavement = 0, wide = true;
    for (let i=1; i<=11; i++) {
      if (performance.now() >= deadline && globalThis.requestAnimationFrame) {
        await new Promise(requestAnimationFrame);
        if (active && !active() || p!==g.st.pos || hypot(p.x-x0,p.z-z0)>.25 ||
            col.roadReady?.(p.x,p.z,53) === false) return null;
        deadline = performance.now()+.4;
      }
      // Prefer a longer stretch of pavement. Keep a shorter way around a corner.
      if (explore && i===1 && !Number.isFinite(col.sidewalkAt(x0+9*u,z0+9*v)) &&
          (turn || !Number.isFinite(col.sidewalkAt(x0+5*u,z0+5*v)))) break;
      const x=x0+i*u, z=z0+i*v, h=col.sidewalkAt(x,z), y=max(h,g.heightAt(x,z));
      if (Math.abs(y-last)>.45 || !canStand(col,x,y,z) ||
          col.kindAt(x+.4*v,z-.4*u,true)===1 || col.kindAt(x-.4*v,z+.4*u,true)===1) break;
      if (explore && i>=5 && wide) wide = col.kindAt(x+.68*v,z-.68*u,true)!==1 && col.kindAt(x-.68*v,z+.68*u,true)!==1;
      pavement = Number.isFinite(h) ? pavement+1 : 0;
      if (explore && i===5 && pavement>=4) {
        if (wide) turn ||= {x,z}; else short ||= {x,z};
      }
      if (i >= (explore ? 9 : 6) && pavement>=4) {
        if (wide) return {x,z};
        narrow ||= {x,z};
        break;
      }
      last = y;
    }
  }
  return turn || narrow || short;
}

// 산책의 다음 목적지 후보: 지금 향한 쪽 앞 20~42 m의 보도. 곧장 앞을 먼저, 꺾는 길을 그다음, 되돌아서는 길은 마지막에 둔다.
//   예전에는 9 m씩 끊어 가며 매번 섰고, 산책마다 방향을 새로 뽑아 같은 보도 몇 m를 오갔다 (거리와 각도는 추정)
const TURNS = [0, .26, .52, .79, 1.05, 1.57, 2.1, 2.62, PI];
export function strollAhead(g, heading, most = 3) {
  const p = g.st.pos, col = g.streamer?.collider, out = [];
  if (!col?.sidewalkAt || !col.push || !col.kindAt || !g.heightAt || col.roadReady?.(p.x, p.z, 45) === false) return out;
  for (const turn of TURNS) for (const side of turn && turn < PI ? [1, -1] : [1]) {
    const a = heading + side * turn, u = sin(a), v = cos(a);
    for (const d of [42, 30, 20]) {
      const x = p.x + d * u, z = p.z + d * v, y = col.sidewalkAt(x, z);
      if (!Number.isFinite(y) || !canStand(col, x, max(y, g.heightAt(x, z)), z)) continue;
      out.push({ x, z });
      if (out.length >= most) return out;
      break;
    }
  }
  return out;
}

// 건물 안에 찍힌 간판은 길 찾기가 닿은 입구에서 주문한다. 중단하면 돈도 효과도 남기지 않는다.
export function beginOrder(g, wallet, will, shop, c, planned, act, ff) {
  // 조조와 문화가 있는 날은 극장에 도착한 시각이 기준이다. 표시한 관람료를 이용이 끝날 때까지 유지한다.
  if (shop.k === 'cinema') {
    const item = will.priceOf(shop.k, 'fade', { h: c.h, won: wallet?.state?.won ?? 0 });
    if (!item) return null;
    shop = { ...shop, item };
  }
  const { x, y, z } = g.st.pos, [, price, fx] = shop.item, { h, n, b } = c;
  // Stop waiting as soon as this visit expires, even in the same slot on another day.
  const day = gameDay();
  let closed = false;
  const present = now => {
    const { pos, mode, seat } = g.st;
    // An explicit world clock also controls an order at the door. Do not
    // move the personal schedule or change predictions for later errands.
    const fixed = globalThis.__game?.hour;
    const at = fixed != null && +fixed >= 0 ? +fixed % 24 : now.h;
    return !closed && mode === 'walk' && !seat && !g.traffic?.riding && !now.sleeping &&
      now.n.uuid === n.uuid && now.b[0] === b[0] && now.b[2] === b[2] && now.h >= h && now.h < b[1] &&
      !(planned && now.done) && hypot(pos.x - x, pos.z - z) <= 2.5 && Math.abs((pos.y ?? 0) - (y ?? 0)) < 1.5 &&
      gameDay() === day && will.open(shop, at);
  };
  const ready = now => present(now) && g.life?.state?.n && price >= 0 &&
    (price === 0 || price <= wallet?.state?.won) && byShop(g,shop,g.st.pos,ff);
  if (!fx || !ready(c)) return null;
  return {
    item: shop.item, present, release() { closed = true; },
    finish(now) {
      if (!ready(now)) return false;
      closed = true;
      if (price && !wallet.addWon?.(-price)) return false;
      will.seen(shop.key, now.h, shop.k, shop.item);
      logSpend(shop.icon, shop.name, price);
      now.paid?.(shop, planned);
      act(fx, { icon: shop.icon, k: shop.k, autoOrder: true });
      if (planned) now.fin?.(shop.name || shop.item[0], price);
      // will.priceOf only offers 'eat' for a main dish.
      if (price > 0 && fx === 'eat') g.nationsim?.observe?.('meal');
      return true;
    },
  };
}

export function create({ g, nav, data: J, ui, coll, toast, find, active, contacts, affinity, remember }) {
  const A = J.ap, st = g.st, keys = g.keys;
  const W = nav.walker(g, { pace: true });
  const waypoint = { x: 0, z: 0, kind: '' };
  const box = D.createElement('div');
  box.id = 'npc-life';
  box.innerHTML = '<button type="button"></button><div class="th"></div>';
  box.style.cssText = 'position:fixed;left:50%;bottom:164px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;z-index:30;pointer-events:none;font:700 12px system-ui,sans-serif';
  const btn = box.firstChild, th = box.lastChild, countyBtn = D.createElement('button'), countyRole = D.createElement('select'), countyJob = D.createElement('select'), countyJobBtn = D.createElement('button'), countyHandoff = D.createElement('button'), countyResident = D.createElement('select');
  countyBtn.type = 'button';
  countyHandoff.type = 'button';
  countyHandoff.textContent = '부재 시 인계 / Handoff';
  countyResident.setAttribute('aria-label', '이전 인계 주민 / Previous handoff resident');
  countyJobBtn.type = 'button';
  countyJobBtn.textContent = '직업 방식 적용 / Apply work path';
  countyJob.setAttribute('aria-label', '후속 의뢰 방식 / Follow-up path');
  countyRole.setAttribute('aria-label', '생활 일정 종류 / Life schedule');
  for (const [value, label] of [['family', '가족 식사 · Family meal'], ['job', '직업 의뢰 · Work errand'], ['meal', '이웃 식사 · Neighbor meal']]) {
    const option = D.createElement('option');
    option.value = value;
    option.textContent = label;
    countyRole.append(option);
  }
  countyRole.value = 'family';
  countyJob.hidden = true;
  countyJobBtn.hidden = true;
  box.append(countyRole, countyResident, countyJob, countyJobBtn, countyBtn, countyHandoff, th);
  // 자동 생활 버튼은 왼쪽 아래 구석, 기분 표시(#life-pill) 위에 작게 둔다 (가운데 말풍선과 따로). z 7: 큰 지도(#bigmap z 8) 위로 비치지 않게
  btn.id = 'npc-life-btn';
  countyBtn.id = 'npc-county-life-btn';
  countyHandoff.id = 'npc-county-handoff-btn';
  countyResident.id = 'npc-county-resident';
  countyJob.id = 'npc-county-job-path';
  countyJobBtn.id = 'npc-county-job-apply-btn';
  countyBtn.style.cssText = 'position:fixed;left:12px;bottom:208px;z-index:7;pointer-events:auto;padding:4px 10px;border-radius:99px;border:0;cursor:pointer;color:#fff;background:#0f766eb3;font:700 11px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  countyRole.style.cssText = 'position:fixed;left:12px;bottom:252px;z-index:7;pointer-events:auto;min-height:44px;max-width:calc(100vw - 24px);padding:6px 28px 6px 10px;border-radius:10px;border:1px solid #0f766e;color:#123;background:#fff;font:700 14px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  countyHandoff.style.cssText = 'position:fixed;left:12px;bottom:140px;z-index:7;pointer-events:auto;min-height:40px;padding:6px 10px;border-radius:99px;border:0;cursor:pointer;color:#fff;background:#92400eb3;font:700 11px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  countyResident.style.cssText = 'position:fixed;left:12px;bottom:392px;z-index:7;pointer-events:auto;min-height:40px;max-width:calc(100vw - 24px);padding:6px 28px 6px 10px;border-radius:10px;border:1px solid #92400e;color:#123;background:#fff;font:700 13px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  countyJob.style.cssText = 'position:fixed;left:12px;bottom:348px;z-index:7;pointer-events:auto;min-height:44px;max-width:calc(100vw - 24px);padding:6px 28px 6px 10px;border-radius:10px;border:1px solid #1d4ed8;color:#123;background:#fff;font:700 14px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  countyJobBtn.style.cssText = 'position:fixed;left:12px;bottom:304px;z-index:7;pointer-events:auto;min-height:40px;padding:6px 10px;border-radius:99px;border:0;cursor:pointer;color:#fff;background:#1d4ed8cc;font:700 11px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  btn.style.cssText = 'position:fixed;left:12px;bottom:176px;z-index:7;pointer-events:auto;padding:4px 10px;border-radius:99px;border:0;cursor:pointer;color:#fff;background:#6d28d9b3;font:700 11px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  th.style.cssText = 'max-width:min(420px,86vw);padding:8px 14px;border-radius:18px;color:#1f2937;background:#fffffff0;box-shadow:0 4px 14px #0003;opacity:0;transition:opacity .4s';
