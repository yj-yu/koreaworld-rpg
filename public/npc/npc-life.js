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
  const btn = box.firstChild, th = box.lastChild, countyBtn = D.createElement('button'), countyRole = D.createElement('select'), countyJob = D.createElement('select'), countyJobBtn = D.createElement('button'), countyHandoff = D.createElement('button');
  countyBtn.type = 'button';
  countyHandoff.type = 'button';
  countyHandoff.textContent = '부재 시 인계 / Handoff';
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
  box.append(countyRole, countyJob, countyJobBtn, countyBtn, countyHandoff, th);
  // 자동 생활 버튼은 왼쪽 아래 구석, 기분 표시(#life-pill) 위에 작게 둔다 (가운데 말풍선과 따로). z 7: 큰 지도(#bigmap z 8) 위로 비치지 않게
  btn.id = 'npc-life-btn';
  countyBtn.id = 'npc-county-life-btn';
  countyHandoff.id = 'npc-county-handoff-btn';
  countyJob.id = 'npc-county-job-path';
  countyJobBtn.id = 'npc-county-job-apply-btn';
  countyBtn.style.cssText = 'position:fixed;left:12px;bottom:208px;z-index:7;pointer-events:auto;padding:4px 10px;border-radius:99px;border:0;cursor:pointer;color:#fff;background:#0f766eb3;font:700 11px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  countyRole.style.cssText = 'position:fixed;left:12px;bottom:252px;z-index:7;pointer-events:auto;min-height:44px;max-width:calc(100vw - 24px);padding:6px 28px 6px 10px;border-radius:10px;border:1px solid #0f766e;color:#123;background:#fff;font:700 14px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  countyHandoff.style.cssText = 'position:fixed;left:12px;bottom:140px;z-index:7;pointer-events:auto;min-height:40px;padding:6px 10px;border-radius:99px;border:0;cursor:pointer;color:#fff;background:#92400eb3;font:700 11px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  countyJob.style.cssText = 'position:fixed;left:12px;bottom:348px;z-index:7;pointer-events:auto;min-height:44px;max-width:calc(100vw - 24px);padding:6px 28px 6px 10px;border-radius:10px;border:1px solid #1d4ed8;color:#123;background:#fff;font:700 14px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  countyJobBtn.style.cssText = 'position:fixed;left:12px;bottom:304px;z-index:7;pointer-events:auto;min-height:40px;padding:6px 10px;border-radius:99px;border:0;cursor:pointer;color:#fff;background:#1d4ed8cc;font:700 11px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  btn.style.cssText = 'position:fixed;left:12px;bottom:176px;z-index:7;pointer-events:auto;padding:4px 10px;border-radius:99px;border:0;cursor:pointer;color:#fff;background:#6d28d9b3;font:700 11px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  th.style.cssText = 'max-width:min(420px,86vw);padding:8px 14px;border-radius:18px;color:#1f2937;background:#fffffff0;box-shadow:0 4px 14px #0003;opacity:0;transition:opacity .4s';
  D.body.append(box);
  (D.getElementById('explore-plan') || D.body).append(btn);
  const bs = D.createElement('style'); bs.textContent = 'body.mb-touch #npc-life-btn{left:8px!important;bottom:calc(env(safe-area-inset-bottom,0px) + 244px)!important}body.mb-touch.mb-land #npc-life-btn{bottom:calc(env(safe-area-inset-bottom,0px) + 194px)!important}body.photo-mode #npc-life-btn{display:none}#npc-life-btn .nlb-t{display:inline-block;max-width:26vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}body.mb-touch.mb-land #npc-life-btn .nlb-t{display:none}body:has(#toast[style*="opacity: 1"]) #npc-life,body.mb-touch:has(#hud.xp) #npc-life,body.mb-touch:has(:is(#god-vg,#god-q,#god-wake,#god-me-peek,#city-quiz,#koop-me)) #npc-life{visibility:hidden}'; D.head.append(bs);
  // Let the translator own the text node between quest state changes.
  const county = createCountyLife({ g, data: J, toast, onLabel: text => { countyBtn.textContent = text; } });
  const refreshCountyPathChoices = () => {
    countyJob.replaceChildren();
    for (const path of countyLifePaths(countyRole.value)) {
      const option = D.createElement('option'); option.value = path.id; option.textContent = path.label; countyJob.append(option);
    }
    countyJob.value = '';
    countyJobBtn.textContent = countyRole.value === 'job' ? '직업 방식 적용 / Apply work path' : '후속 의뢰 적용 / Apply follow-up';
  };
  const syncJobControls = () => {
    const visible = ['family', 'job', 'meal'].includes(countyRole.value);
    countyJob.hidden = !visible; countyJobBtn.hidden = !visible;
    refreshCountyPathChoices();
  };
  let countySchedule;
  const paintCountySchedule = text => {
    countyBtn.textContent = text;
    const role = countySchedule?.current?.().window?.role;
    if (role) countyRole.value = role;
    syncJobControls();
  };
  countySchedule = createCountyLifeSchedule({ life: county, data: J, g, toast, onLabel: paintCountySchedule });
  county.restore();
  countySchedule.restore();
  countyRole.value = countySchedule.current().window?.role || countyRole.value;
  countyRole.onchange = syncJobControls;
  syncJobControls();
  countyBtn.onclick = () => countySchedule.start({ role: countyRole.value });
  countyJobBtn.onclick = () => county.interact(countyJob.value);
  countyHandoff.onclick = () => countySchedule.handoff({ assignee: 'neighbor' });
  let on = false, last = null, hT = 0, tT = 0, tk = '', pick = 0;
  const U = p => new URL(p, D.baseURI).href;
  let waitS = 0, WL = null, wlP = null, task = null, decT = 0, wallet = null, stn = null;
  const clearThought = () => {
    th.style.opacity = 0; hT = 0;
    const line = D.getElementById('hud-th');
    if (line) line.textContent = '';
  };
  const clearTask = () => {
    if (task?.meeting) clearThought();
    if (task?.ph === 'home') g.home?.stopAuto?.();
    W.stop(); task?.chat?.release(); cancelOrder(task); st.lifeChat = false;
    task = null; decT = waitS = 0;
    if (WL) WL.cur = null;
  };
  // 33차 비평: 차와 비행에서는 장소 카드가 접혀 'Follow' 단추만 남아 무엇을 따라가는지 몰랐다. 걷기가 아닐 때는 따라갈 일과 이름을 짧게 붙인다
  let btnT = '';
  const paintBtn = () => {
    const b0 = D.body.classList.contains('explore') ? L(on ? '따라가기 중지' : '따라가기') : A.btn[+on];
    btn.textContent = b0; // 가로 폰은 자리가 좁아 대상 이름(.nlb-t)을 숨긴다 (작은 가로 폰에서 'Nearby activities'와 겹침). 쌍점도 이름과 함께 숨도록 span 안에 둔다
    if (btnT && !on) { const t = D.createElement('span'); t.className = 'nlb-t'; const n = D.createElement('span'); n.textContent = btnT; t.append(': ', n); btn.append(t); }
  };
  const go = v => {
    on = v;
    paintBtn();
    btn.title = L(A.btn[+on]);
    btn.setAttribute('aria-pressed', String(!!v));
    if (!on) { paidHere = null; clearTask(); }
  };
  // 의지(will.js)는 처음 켤 때 한 번 준비한다: 가게 분류, 성격
  const ensureWill = n => wlP ||= Promise.all([
    import(U('npc/will.js')),
    fetch(U('data/city-interact.json')).then(r => r.json()).catch(() => null),
    import(U('npc/psyche.js')).then(m => m.load(D.baseURI)).then(P => P.state(n)?.p?.b5).catch(() => null),
    Promise.resolve(g.ensureQuests?.()).then(q => { wallet = q; }, () => {}),
  ]).then(([m, cj, b5]) => m.createWill({ g, n, affinity,
    active: () => (contacts?.nearby() ?? active()).filter(a => canTalk(a, st.pos, null, coll)),
    secondsPerHour: SECONDS_PER_HOUR, b5: b5 || void 0,
    ci: cj && { ...cj, openDay: cj.openDay || null, re: cj.shop.map(([k, re, icon]) => [k, re && new RegExp(re, 'i'), icon]) }
  })).then(w => {
    const prior = last?.orders;
    if (prior && prior.h <= last.h && typeof prior.item === 'string') w.seen(prior.key, prior.h, prior.k, [prior.item]);
    return WL = w;
  });
  btn.onclick = () => {
    if (!on) g.mobile?.clearVirtualInputs?.();
    go(!on && !MV.some(k => keys.has(k)));
    toast?.(on ? fill(tch() ? A.touch : A.on, { 0: last?.n.displayName || '' }) : A.off);
  };
  // 사용자가 직접 움직이면 자동 생활을 끈다 (가상 W와 구분: isTrusted 키 입력만)
  const kd = e => {
    if (on && e.isTrusted && MV.includes(e.code) && !e.isComposing && !e.target?.isContentEditable &&
        !e.target?.closest?.('input,textarea,select,[role="textbox"]')) { go(false); toast?.(A.off); }
  };
  // 폰: 조이스틱은 키 입력을 만들지 않으므로 왼쪽 조이스틱을 잡는 순간 끈다
  const pd = e => { if (on && e.target?.closest?.('#mb-stickzone,#mb-stick,#mb-btn-boost,#mb-btn-jump')) { go(false); toast?.(A.off); } };
  const blur = () => { if (on) go(false); };
  // A meal can arrive before the bill. Only the successful charge
  // or an actual completed conversation can take over a scheduled task.
  let pendingFx = null, paidHere;
  const hide = () => { if (D.hidden) blur(); };
  D.addEventListener('visibilitychange', hide);
  addEventListener('pagehide', blur);
  addEventListener('blur', blur);
  addEventListener('keydown', kd, true); addEventListener('pointerdown', pd, true);
  go(false);

  let lateK = null;
  const think = c => {
    // 33차 비평: 14:20에 'Home, resting at 0:00', 'Gangdong-gu Amsa-dong 3-story row house, ...'. 다음 활동은 오늘 남은 다른 일과만 (없으면 그 문구를 빼고),
    //   집은 동 이름만 (한국 주소 순서가 영어 문장에 그대로 들어가지 않게)
    const { n, b, an, h, d, done, rain } = c, nx = n.plan.find(r => r[0] >= b[1] && r[0] > h && r[2] !== b[2]), rel = n.rel?.find(r => r[1] !== 'n');
    const v = { h: dongOf(n.anchors.home.label), p: an === n.anchors.home ? dongOf(an.label) : an.label, o: n.occupation, g: n.districtShort, t: clk(h), a: nx ? ui.ak[meal(nx[2], nx[0])] || nx[2] : '', nt: nx ? clk(nx[0]) : '', r: max(1, round(b[1] - h)), f: rel && find(rel[0])?.displayName || '이웃' };
    const C = J.c, pool = [];
    if (task?.say) return task.say;
    // 10차 비평: '늦었다, 서둘러야지'는 정해진 시각에 가야 하는 일(일, 일터로 가는 출근길)에만. 산책, 카페, 이웃 만나기, 퇴근길, 그날 일 대신 알바를 한 날은 아님
    const duty = b[2] === 'work_focus' || (b[2] === 'commute_transit' && b[3] !== 'home' && !n.plan.some(r => r[2] === 'work_focus' && r[1] <= b[0]));
    if (!done && duty && !c.pt && d > 300 && h - b[0] > (b[1] - b[0]) * .4) {
      // 11차 비평: 오후에 늦은 직장인도 늦었다는 생각이 먼저 (이 일과에서 처음 한 번은 바로, 그다음은 돌아가며)
      if (lateK !== b[0] + b[2]) { lateK = b[0] + b[2]; return fill(C.late, v); }
      pool.push(C.late, C.late);
    }
    if (rain) pool.push(...C.rain);
    if ((h >= 22 || h < 5) && b[2] !== 'work_focus') pool.push(...C.night); // 12차: 밤 근무 중에 '들어가야겠다'는 생각은 하지 않는다
    const fm = C.fam.find(([k]) => (n.family_type || '').includes(k)); if (fm) pool.push(fm[1]);
    pool.push(...(J.th[c.sleeping ? (h >= 7 && h < 19 && J.th.daySleep ? 'daySleep' : 'sleep') : meal(b[2], b[0])] || J.th[b[2]] || J.th.home_rest)); // 밤 근무 뒤 낮잠은 하루 끝 생각이 아니다 (12차)
    const ok = nx ? pool : pool.filter(t => !/\{(?:nt|a)\}/.test(t)), list = ok.length ? ok : pool; // 다음 일과가 없으면 '{nt}에는 {a}' 문구는 빼고
    return fill(list[(pick++ + dayOff()) % list.length], v); // 같은 시각이라도 날마다 다른 생각 (게임 날짜)
  };

  // 8차: 생각 말풍선은 버튼, 조이스틱, 알약, 카드를 덮지 않는 자리에만 띄운다. 폰은 왼쪽 아래 알약 줄 바로 위, PC는 가운데 아래.
  //   빈자리가 없으면 띄우지 않고, 마지막 생각은 늘 장소 카드(#hud) 안 줄(#hud-th)에 남긴다 (폰은 카드를 눌러 펼치면 보인다)
  //   폰에서 옆 카드(깃든 하루 장면, 성격 문항, 권능 카드, 소개 카드)나 알림이 떠 있는 동안은 CSS로 바로 숨긴다 (위 bs)
  const tch = () => D.body.classList.contains('mb-touch');
  const paints = (e, cs) => { const m = cs.backgroundColor.match(/[\d.]+/g); return (m && (m.length > 3 ? +m[3] : 1) > .05) || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0 || /^(IMG|svg|VIDEO)$/.test(e.tagName); };
  const obst = () => { // 화면에 떠 있는 상자들 (스스로 칠하지 않는 틀은 칠해진 자식들)
    const out = [], vw = innerWidth, vh = innerHeight;
    const walk = (e, d, fx) => {
      if (e === box || /^(CANVAS|SCRIPT|STYLE|LINK)$/.test(e.tagName) || d > 9) return;
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05) return;
      const f = fx || cs.position === 'fixed' || cs.position === 'absolute';
      if (f) { const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh) { if (!fx) return; } else if (paints(e, cs) && !(r.width >= vw * .9 && r.height >= vh * .9)) { out.push(r); return; } }
      for (const c of e.children) walk(c, d + 1, f);
    };
    for (const c of D.body.children) walk(c, 0, false);
    return out;
  };
  const free = () => { const a = th.getBoundingClientRect(); if (a.top < 4 || a.left < 0 || a.right > innerWidth || a.bottom > innerHeight) return false; return !obst().some(b => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2); };
  const place = () => {
    const bs = box.style;
    if (tch()) {
      // On a phone the expanded wish already hides the bubble. Reserve the
      // closed chip position, so closing it cannot leave a thought above the
      // panel in the guide's row while the guide fades back in.
      const docked = D.body.classList.contains('explore');
      const tops = (docked ? ['god-wish', 'quest-hud', 'mb-stick'] : ['god-wish', 'npc-life-btn', 'life-pill', 'mb-stick']).map(i => D.getElementById(i))
        .filter(e => e?.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) &&
          (e.id !== 'god-wish' || e.classList.contains('min')))
        .map(e => e.getBoundingClientRect().top).filter(t => t > 0);
      // 32차: 세로 폰 왼쪽 칸은 장소 카드, 접힌 일 줄, 소원 칩 차례라 일 줄이 있으면 그 위에 둔다 (자리가 없으면 장소 카드 줄 #hud-th에만)
      // 소원 알약은 늦게 뜨거나 비었다가 자라므로, 없어도 그 자리(자동 생활 단추 위 30 px 띄운 한 줄)를 비워 둔다
      const bt = btn.getBoundingClientRect().top; if (!docked && bt > 0) tops.push(bt - 42);
      const top = tops.length ? Math.min(...tops) : innerHeight - 200;
      Object.assign(bs, { left: '8px', transform: 'none', alignItems: 'flex-start', bottom: Math.round(innerHeight - top + 8) + 'px' });
      th.style.maxWidth = Math.round(Math.min(260, innerWidth * .62)) + 'px';
    } else { Object.assign(bs, { left: '50%', transform: 'translateX(-50%)', alignItems: 'center', bottom: '164px' }); th.style.maxWidth = 'min(420px,86vw)'; }
    return free();
  };
  const hudTh = t => { const hud = D.getElementById('hud'); let e = D.getElementById('hud-th'); if (!e && hud) { e = D.createElement('div'); e.id = 'hud-th'; e.className = 'sub'; hud.append(e); } if (e) e.textContent = t; };
  let chkT = 0;
  const show = t => { th.textContent = t; hudTh(t.replace(/^💭\s*/, '')); th.style.opacity = place() ? 1 : 0; chkT = .2; };
  box.say = t => say(t); // 검사용 (scripts/ui-overlap-check.mjs)
  const say = t => { show('💭 ' + t); hT = 4; tT = 30; };
  const W2 = J.will, O0 = () => g.manifest?.origin, xz = a => { const O = O0(); return a && O ? { x: (+a.lon - O.lon) * O.kx, z: -(+a.lat - O.lat) * O.kz } : null; };
  function cancelOrder(me) {
    if (!me?.order) return;
    me.order.release();
    th.style.opacity = 0; hT = 0;
    const line = D.getElementById('hud-th');
    if (line?.textContent === '💭 ' + me.say) line.textContent = '';
  }
  // 길을 못 찾은 목적지는 잠시 제외한다. 실패한 횟수만으로 건너편으로 순간 이동하지 않는다.
  function abandon(me) {
    if (task !== me) return;
    me.chat?.release(); cancelOrder(me); st.lifeChat = false; WL.failed(me.q); task = null; decT = 1;
  }
  const fire = (fx, d = {}) => fx && dispatchEvent(new CustomEvent('koop:act', { detail: { fx, ...d, routine:true } }));
  // 걷기 산책 점: 지금 자리에서 r1..r2 m, 앞쪽으로 치우치게 (같은 곳을 맴돌지 않게)
  const strollPt = (cx, cz, r1, r2) => { const a = (task?.ya ?? random() * PI * 2) + (random() - .5) * 1.4, r = r1 + random() * (r2 - r1); if (task) task.ya = a; return { x: cx + sin(a) * r, z: cz + cos(a) * r }; };
  // 지하철: 가까운 역 출구 (subway-stations.json exits)
  const exits = async () => stn ||= fetch(U('data/subway-stations.json')).then(r => r.json()).then(j => j.stations.flatMap(s => (s.exits?.length ? s.exits : [[s.lat, s.lon]]).map(e => ({ ...xz({ lat: e[0], lon: e[1] }), s: s.name })))).catch(() => []);
  const nearExit = (L, x, z, R) => { let b = null, bd = R; for (const e of L) { const d = hypot(e.x - x, e.z - z); if (d < bd) { bd = d; b = e; } } return b; };

  // 하나의 할 일 시작: 길 찾아 걷기 -> 도착하면 doIt
  async function start(q, c) {
    const p = st.pos, me = task = { q, ph: 'go', t: 0, say: null };
    const label = q.do?.shop?.name || q.do?.talk?.npc?.displayName || c.an.label;
    me.say = fill(L((q.why === 'plan' && c.b[2] === 'social_chat' && !q.do?.talk && !q.do?.meet && c.an.shop && W2.why.planMeet) || W2.why[q.why] || W2.why.plan), { s: q.do?.talk || c.an.talk && !q.do?.shop ? L(label) : q.do?.shop || c.an.shop ? SH(label) : PL(label), a: L(ui.ak[meal(c.b[2], c.b[0])] || c.b[2]), p: PL(c.an.label), v: round(g.life?.state?.n?.[q.k] ?? 0) });
    say(me.say);
    if (q.do?.talk) return doIt(me, c);
    if (!q.t) return strollStart(me, q.do?.far ? 60 : 30, q.do?.far ? 160 : 80);
    const d = hypot(q.t.x - p.x, q.t.z - p.z);
    // 1.2 km 안은 걷는다(서울 시민 도보 통행 대부분이 이 안). 운동, 산책, 반려견 산책 칸은 걷는 것이 그 일이라 타지 않는다
    const late = /commute|work/.test(c.b[2]) && d > 400 && walkLate(d, c.b[1] - c.h); // 걷는 동안 시계는 걸은 거리로 흐른다 (daily-life.js)
    // 빨리 감기: 먼 길도 역까지 걷고 타고 내리는 단계를 나누지 않고, 지하철(또는 버스) 시간이 지나면 목적지 문 앞으로 (ride와 같은 분 셈)
    if (c.ff > 1 && (d > A.walkR || late) && !/exercise_run|park_leisure|dog_walk/.test(c.b[2])) { me.ffMin = round(A.wait + d / 1000 * (d >= 1500 ? A.subM : A.busM) * 60 / 25); return lastLeg(me, c); }
    if ((d > A.walkR || late) && !/exercise_run|park_leisure|dog_walk/.test(c.b[2])) return ride(me, q, c, d);
    lastLeg(me,c);
  }
  function lastLeg(me,c) {
    const q = me.q, door = shopApproach(g,q.do?.shop);
    if (door === null) return abandon(me);
    const t = door || q.t;
    walkTo(me, t.x, t.z, t.r, () => doIt(me, c), door && shopWalk(g, q.do.shop));
  }
  function walkTo(me, x, z, r, then, stop) {
    me.ph = 'go';
    // 18차 비평: 빨리 감기(10배, 60배)에서는 걸음이 게임 시계를 못 따라가 8시간에 10 m만 움직이고 일과를 다 놓쳤다.
    //   빨리 감는 동안 걷는 길은 시간으로 푼다: 걸어서 걸릴 시간(80 m에 1분)이 게임 시계로 지나면 그 자리(가게 문 앞, 역 출구)로 옮긴다
    if (last?.ff > 1) { const h0 = me.ffGo?.h0 ?? last.h; me.ffGo = { x, z, then, stop, h0, need: me.ffMin ? me.ffMin / 60 : walkHours(hypot(x - st.pos.x, z - st.pos.z)) }; return; } // 같은 일에서 목표만 옮기면(움직이는 수다 상대) 시작 시각은 그대로
    me.ffGo = null;
    W.go(x, z, stop || { r }).then(res => {
      if (task !== me) return;
      if (res === 'arrived' || res === 'failed' && !stop && hypot(x - st.pos.x, z - st.pos.z) <= r) return then();
      if (res === 'failed' || res === 'blocked') abandon(me);
      else { task = null; WL.cur = null; }
    });
  }
  async function ride(me, q, c, d) {
    me.ph = 'ride';
    const EX = await exits(), p = st.pos, a = nearExit(EX, p.x, p.z, 700), b = nearExit(EX, q.t.x, q.t.z, 900);
    if (task !== me) return;
    const arrive = (x, z, sub) => {
      const mins = round(A.wait + d / 1000 * (sub ? A.subM : A.busM) * 60 / 25);
      c.adv(mins); const tx = fill(L(fill(sub ? A.sub : A.bus, { 0: '{0}', 1: mins })), { 0: q.do?.shop?.name ? SH(q.do.shop.name) : PL(c.an.label) });
      if (!(c.ff > 1 && c.note?.({}))) toast?.(tx);
      void Promise.resolve(g.teleport?.(x, z)).then(() => { if (task === me) setTimeout(() => task === me && lastLeg(me,c), 600); });
    };
    if (d >= 1500 && a && b && a.s !== b.s) { // 역까지 걸어가서 탄다
      me.say = fill(L(W2.toStn), { s: PL(a.s) }); say(me.say);
      me.via = { label: a.s, x: a.x, z: a.z }; // HUD가 '경유: 역'을 보인다 (15차 비평: 역으로 먼저 걸어가 목표에서 멀어지는 까닭)
      walkTo(me, a.x, a.z, 6, () => { me.via = null; arrive(b.x, b.z, 1); });
    } else { const r = g.streamer?.nearestRoad?.(q.t.x, q.t.z, 60); arrive(r?.x ?? q.t.x, r?.z ?? q.t.z, 0); }
  }
  async function nextPavement(me,options) {
    const active = () => task === me && on && st.mode === 'walk' && !st.seat && !g.traffic?.riding;
    const t = await pavementStep(g,{...options,active});
    if (task === me && (t === null || !active())) {
      task = null; WL.cur = null; decT = 0;
    }
    return t;
  }
  // 바깥에서 거니는 일과. 나머지(집, 일터, 카페, 약속)는 가서 머무는 곳이다
  const OUTING = /exercise_run|hike|park_leisure|dog_walk|night_fountain/;
  function strollStart(me, r1, r2) {
    me.ph = 'stroll'; me.left = 35 + random() * 30;
    if (last?.ff > 1) { me.ph = 'pause'; me.t = 0; me.next = () => { me.ph = 'stroll'; strollStart(me, r1, r2); }; return; } // 빨리 감기: 걷지 않고 시간만
    const next = async () => {
      if (task !== me) return;
      const p = st.pos, x0 = p.x, z0 = p.z, home = me.q.do?.stay && me.q.t;
      // 몸이 향한 쪽으로 이어 걷는다. 머물 곳에서 70 m 넘게 멀어졌으면 그쪽으로 돌아선다
      me.ya = home && hypot(home.x - x0, home.z - z0) > 70 ? atan2(home.x - x0, home.z - z0) : Number.isFinite(st.yaw) ? st.yaw : me.ya;
      let result;
      for (const t of strollAhead(g, me.ya + (random() - .5) * .4)) {
        result = await W.go(t.x, t.z, { r: 2, goalR: 1.5, detour: 1.6 });
        if (task !== me) return;
        if (result === 'arrived' || hypot(p.x - x0, p.z - z0) > 3) break;
      }
      if (!result || result !== 'arrived' && hypot(p.x - x0, p.z - z0) <= 3) {
        const target = strollPt(x0, z0, r1, r2);
        const curb = me.q.k === 'explore' && await nextPavement(me, { heading: me.ya });
        if (task !== me) return;
        const t = curb || target;
        result = await W.go(t.x, t.z, curb ? { r: 1.5, goalR: 1 } : { r: 3 });
        if (task !== me) return;
      }
      if (me.left <= 0) return done(me);
      // 길을 못 찾았으면 잠시 서 있고, 잘 걷고 있으면 가끔만 멈춘다
      me.ph = 'pause'; me.t = result !== 'arrived' ? 3 + random() * 3 : random() < .3 ? 2 + random() * 3 : 0; me.next = next;
    };
    next();
  }
  // 도착: 그 일을 한다 (가게: 값 치르고 먹기, 이야기, 산책, 머무르기, 집에서 씻고 쉬기)
  function doIt(me, c) {
    const D0 = me.q.do || {}, sh = D0.shop;
    me.ph = 'do';
    if (sh) {
      me.t = min(18 + random() * 10, WL.visitSeconds(sh.k));
      if (me.t > (last.b[1] - last.h) * hourSeconds()) return abandon(me);
      me.order = beginOrder(g, wallet, WL, sh, last, !!(D0.fin || me.q.plan), fire, c.ff > 1);
      if (!me.order) return abandon(me);
      const [item, price] = me.order.item;
      me.say = fill(L(fill(W2.at.shop, { i: '{i}', s: '{s}', m: '{m}', w: price.toLocaleString() })), { i: /^[가-힣A-Za-z0-9]/.test(item) ? sh.icon : '', s: SH(sh.name), m: L(item) }).trim(); say(me.say); // 18차: 값(원) 칸은 먼저 채워야 영어 틀이 맞는다 ('Taco Ro에서 ..')
      return;
    }
    if (D0.talk) {
      const a = D0.talk;
      me.t = 20 + random() * 10;
      const [opening, reply] = contacts?.exchange(a, c) || [W2.hi[3]];
      me.chat = beginTalk(a, st.pos, me.t, L(opening), (peer, line) => {
        WL.talked(peer.uuid);
        remember?.(c.n, peer, line);
        fire('talk', { u: peer.uuid, n: peer.displayName, icon: '💬' });
      }, reply && L(reply), g.avatar?.profile);
      if (!me.chat) return abandon(me);
      st.lifeChat = me.chat.focus;
      me.say = fill(L(W2.at.talk), { s: L(a.npc.displayName) }); say(me.say);
      me.fin = () => { if (me.q.plan) c.fin?.(a.npc.displayName); };
      return;
    }
    const door = homeward(me, c);
    if (door) return void goInside(me, c, door);
    outsideHome(me, c);
  }
  // 집에 왔으면 문 앞에 서 있지 않고 들어간다. 집이 30 m 안이 아니거나 문을 열 수 없으면 예전처럼 문 앞에 머문다
  const ldPhone = () => { try { return JSON.parse(localStorage.getItem('seoulworld-rpg.phone.v1') || '{}'); } catch { return null; } };
  let stayOut = '', roomJob = null, homeFx = null, doorT = 0;
  // 지금 하는 일이 집에서 하는 일이면 집 문을 돌려준다. homeFx: 다른 일과 중에 씻거나 쉬려고 잠깐 들렀다
  const homeward = (me, c) => {
    const D0 = me.q?.do || {}, fx = D0.home && D0.fx;
    if (!(fx || D0.stay && c.b[3] === 'home') || c.ff > 1 || stayOut === tk || !g.enterHome) return null;
    return homeDoor(st.pos, xz(c.n.anchors?.home), ldPhone());
  };
  async function goInside(me, c, door) {
    me.ph = 'enter'; me.say = null;
    if (!door.near) {
      await W.go(door.x, door.z, { r: 20 });
      if (task !== me) return;
      door = homeDoor(st.pos, xz(c.n.anchors?.home), ldPhone());
    }
    const ok = door?.near && await Promise.resolve(g.enterHome()).catch(() => false);
    if (task !== me) return;
    if (!ok) { stayOut = tk; return outsideHome(me, last); }
    homeFx = me.q.do.home && me.q.do.fx || null;
    task = null; WL.cur = null; // 집 안의 일은 stepHome이 이어 간다
  }
  // 집 안: 한 가지 일을 마칠 때마다 집에 더 있을지, 나갈지, 무엇을 할지 다시 고른다
  function stepHome(dt, c) {
    const H = g.home;
    if (!task || task.ph !== 'home') { if (task) { if (task.ph === 'enter') return; clearTask(); } task = { ph: 'home', q: { do: { stay: 1, home: 1 } }, left: 0, slp: c.sleeping }; }
    const me = task;
    if (c.meeting) { homeFx = null; clearTask(); H.exit(); return; }
    if (me.slp !== c.sleeping) { me.slp = c.sleeping; me.left = 0; me.fin = null; }
    if (me.busy) return;
    const visit = !!me.fin; // 다른 일과 중에 씻거나 쉬러 들렀으면 그 일은 마치고 나간다
    if ((visit || c.b[3] === 'home') && (me.left -= dt) > 0) return;
    me.fin?.(); me.fin = null;
    const q = c.sleeping ? null : WL.choose(c, { need: g.life?.state?.n, won: wallet?.state?.won ?? 0, home: xz(c.n.anchors?.home), p: st.pos });
    if (c.b[3] !== 'home') homeFx ||= q?.do.home && q.do.fx !== me.did && q.do.fx || null; // 씻고 나서 쉬고도 싶으면 나갔다 다시 들어오지 않는다
    if (c.b[3] !== 'home' && !homeFx) { clearTask(); H.exit(); return; }
    if (!homeFx && q && !q.do.home && !q.do.stay) { clearTask(); H.exit(); return; } // 배고픔, 약속처럼 나갈 일이 생겼다
    const can = H.uses(), fx = homeFx || q?.do.home && q.do.fx, bath = fx === 'wash' && ['shower', 'bath', 'wash'].find(k => can.has(k));
    const memory = !fx && !H.room?.visit && g.life?.state?.afterWish;
    const day = memory?.[7] === 3 && gameDay();
    const habit = day && me.tried !== day && familiarAtHome(memory,day,c,can,me.k);
    if (habit) me.tried = day; // one attempt per stay, even if someone else is using that spot
    const next = bath ? { k: bath, s: 15 } : habit || nextAtHome({ sleeping: c.sleeping, b: c.b, h: c.h, age: c.n.age }, can, me.k) || { k: 'rest', s: 60 };
    homeFx = null; me.did = fx;
    const job = roomJob = {}; me.busy = 1;
    if (fx) say(me.say = L(W2.at[fx] || W2.at.heal));
    H.settle(next.k).then(ok => {
      if (roomJob !== job || task !== me) return;
      me.busy = 0; me.k = next.k; me.left = ok ? next.s : 4;
      if (ok && fx) me.fin = () => fire(fx, { icon: fx === 'wash' ? '🫧' : '🛋️' });
    });
  }
  function outsideHome(me, c) {
    const D0 = me.q.do || {};
    if (D0.home && D0.fx) { me.ph = 'do'; me.t = 15; me.say = L(W2.at[D0.fx] || W2.at.heal); say(me.say); me.fin = () => fire(D0.fx, { icon: D0.fx === 'wash' ? '🫧' : '🛋️' }); return; }
    if (D0.stroll) { if (D0.fx) me.fin = () => { fire(D0.fx, { icon: '🏃' }); if (me.q.plan) c.fin?.(); }; return strollStart(me, 25, 70); }
    // 잠들거나 일하는 동안은 집이나 일터 주변을 무작위로 맴돌지 않는다.
    if (c.sleeping || c.b[2] === 'work_focus') {
      me.ph = 'stay'; me.left = max(1, (c.b[1] - c.h) * hourSeconds());
      me.t = Infinity; me.say = null;
      return;
    }
    // 공원, 산책, 운동 시간이 남으면 그 둘레를 계속 걷는다.
    if (OUTING.test(c.b[2])) return strollStart(me, 25, 70);
    // 집, 카페, 약속 자리에 왔으면 거기 있는다. 예전에는 몇 초마다 12~25 m 안의 아무 점으로 걸어 문 앞을 맴돌았다.
    //   걸음을 옮기는 까닭은 둘뿐: 계산하고 나와 가게 문 앞을 비켜 줄 때, 이웃이 알려 준 곳에 가 볼 때
    me.ph = 'stay'; me.left = 25 + random() * 20; me.say = c.an === c.n.anchors?.home ? L(ui.ak[meal(c.b[2], c.b[0])] || c.b[2]) + '.' : fill(L(W2.at.stay), { p: PL(c.an.label), a: L(ui.ak[meal(c.b[2], c.b[0])] || c.b[2]) }); // 33차: 집이면 주소 없이 하는 일만 say(me.say);
    me.t = 2 + random() * 2;
    me.next = async () => {
      if (task !== me) return;
      me.t = SETTLED;
      const room = last.b[2] === 'home_rest' ? 12 : A.wanR || 25; // 16차 비평: 쉬는 칸에 집에서 26 m까지 걸어 나갔다. 집에서는 집 둘레만
      const cx = me.q.t?.x ?? st.pos.x, cz = me.q.t?.z ?? st.pos.z;
      const step = me.left >= 18 && (last.b[1]-last.h)*hourSeconds() >= 18 &&
        hypot(cx-st.pos.x,cz-st.pos.z) <= room-16 && contacts?.retrace?.(last);
      if (!step && !paidHere) return;
      me.ph = 'stay-go';
      const t = step || await nextPavement(me,{shop:paidHere});
      if (task !== me) return;
      paidHere = null;
      if (!t) { me.ph = 'stay'; return; }
      if (step) say(fill(L('{n} 씨가 알려 준 {p} 쪽으로 조금 걸어 볼까?'),{n:L(step.name),p:PL(step.pin.label)}));
      W.go(t.x, t.z, { r: 2.5 }).then(result => {
        if (task !== me) return;
        if (step && result === 'arrived') step.finish();
        me.ph = 'stay'; me.face = undefined;
      });
    };
  }
  // 머무는 동안에는 문이나 벽이 아니라 길 쪽을 보고 선다. 카메라는 그대로 둔다
  function faceStreet(me, dt) {
    if (me.face === undefined) {
      const { x, z } = st.pos, r = g.streamer?.nearestRoad?.(x, z, 40);
      me.face = r && hypot(r.x - x, r.z - z) > 1 ? atan2(r.x - x, r.z - z) : null;
    }
    if (me.face === null || !(dt > 0) || !Number.isFinite(st.yaw)) return;
    const d = me.face - st.yaw, gap = d - 2 * PI * round(d / (2 * PI)), most = 1.8 * min(dt, .08);
    if (Math.abs(gap) > .02) st.yaw += max(-most, min(most, gap * min(1, dt * 4)));
  }
  function done(me) {
    if (task !== me) return;
    if (me.chat && !me.chat.finish(contacts ?? active())) return abandon(me);
    if (me.order && !me.order.finish(last)) return abandon(me);
    if (me.order) paidHere = me.q.do.shop;
    st.lifeChat = false; me.fin?.(); WL.cur = null; task = null; decT = 0;
  }

  // Walk up to the person on the same pedestrian network. Leave the
  // conversation, and the decision to resume the day, to the player.
  function approach(meeting) {
    const me = task = { meeting };
    // A 2.6 m circle around a friend can include a live lane. Let the
    // walker reach the pavement before returning control to the player.
    const settle = () => meeting.near() && (!coll?.kindAt || !coll.push || clearFooting(coll,st.pos));
    let late = false;
    const canCross = remaining => {
      late = meeting.secondsLeft() <= 3 + remaining/(1.4*(st.walkMul || 1));
      return !late;
    };
    W.go(meeting.x, meeting.z, { r: 2.6, goalR: 1, settle, canCross }).then(result => {
      if (task !== me) return;
      go(false);
      if (result !== 'stopped' && meeting.here() && !meeting.near())
        toast?.(L(late ? '약속 시간이 빠듯해요. 서두르지 말고 신호를 기다려요.' : '여기서부터 직접 길을 찾아가 주세요.'));
    });
  }

  return {
    // Revoke previous work synchronously, including a pending transit lookup.
    prioritize() { if (on) clearTask(); county.stop(); clearThought(); },
    stop() { if (on) { go(false); toast?.(L(A.off)); } county.stop(); }, // 18차: 생활권 밖으로 나가면 일정 따라가기를 끈다
    away(v) { const x = v ? 'hidden' : ''; if (btn.style.visibility !== x) btn.style.visibility = x; }, // 19차 비평: 일정이 멈춘 동안(생활권 밖) 따라가기 단추를 숨긴다 (카드가 그 위에 내려앉았다)
    endMeeting() { if (task?.meeting) go(false); },
    // 자동 생활이 지금 걸어가는 곳 (경유 역이 있으면 via). 켜져 있을 때만
    get on() { return on; },
    // Use the walker's actual endpoint (entrance, station, meeting or stroll).
    // Keep dest() for the planned location shown in the expanded schedule.
    get waypoint() {
      const job = on && W.job;
      if (!job || !task) return null;
      waypoint.x = job.x;
      waypoint.z = job.z;
      waypoint.kind = task.via ? 'train' : task.meeting ? 'people' :
        task.ph === 'go' && task.q?.plan ? 'plan' : 'pin';
      return waypoint;
    },
    dest() { const t = on && task; return t ? { via: t.via || null, x: t.via?.x ?? t.q?.t?.x ?? t.meeting?.x, z: t.via?.z ?? t.q?.t?.z ?? t.meeting?.z, ph: t.ph, ff: t.ffGo ? +t.ffGo.need.toFixed(2) : 0 } : null; },
    manual(kind,matched) { if (matched || task?.q?.do.shop?.k === kind) go(false); },
    owns: act => !!pendingFx && last?.b[2] === act || on && /lunch_local|cafe_break|errand_shop|social_chat|exercise_run/.test(act),
    step(dt, c) {
      county.step(dt);
      countySchedule.step({ hour: c?.h });
      { const t = st.mode !== 'walk' && c.b ? L(ui.ak[meal(c.b[2], c.b[0])] || c.b[2]) : ''; if (t !== btnT) { btnT = t; paintBtn(); } }
      // 같은 근무/수면 구간에 접속하거나 나가도 남은 대기 시간의 단위를 다시 맞춘다.
      if (task?.ph === 'stay' && task.t === Infinity && last?.online !== c.online)
        task.left = max(1, (c.b[1] - c.h) * hourSeconds());
      if (task && last?.sleeping !== c.sleeping && !task.meeting && task.ph !== 'do') clearTask();
      if (task?.order && !task.order.present(c)) abandon(task);
      last = c;
      const { n, b } = c, k = b[0] + b[2];
      if (tk !== k) paidHere = null;
      if (tk !== k || c.done) pendingFx = c.done ? null : c.pendingFx || null;
      // 생각 말풍선: 30초마다, 또는 일과가 바뀌면 바로. 3초 뒤 사라진다 (자동 생활 중에는 지금 하는 일의 이유)
      if ((tT -= dt) <= 0 || tk !== k) {
        if (tk !== k) { pick = (n.uuid.charCodeAt(0) + ~~b[0]) % 7; if (tk && task && !task.meeting && task.ph !== 'do') clearTask(); } // 일과가 바뀌면 지난 일과의 일은 내리고 바로 다시 고른다 (새 이유를 말풍선에)
        tk = k; tT = 30;
        if (!c.meeting) { show('💭 ' + think(c)); hT = 3; }
      }
      if (hT > 0 && (hT -= dt) <= 0) th.style.opacity = 0;
      else if (hT > 0 && +th.style.opacity && (chkT -= dt) <= 0) { chkT = .2; if (!free()) th.style.opacity = 0; } // 떠 있는 동안 창이나 카드가 열리면 바로 숨긴다
      if (task?.chat && MV.some(k => keys.has(k))) return go(false);
      if (task?.chat && (st.mode !== 'walk' || st.seat || g.traffic?.riding || !task.chat.present(contacts ?? active()))) {
        abandon(task); th.style.opacity = 0; hT = 0;
      }
      if (on && g.home?.active) return WL ? stepHome(dt, c) : void ensureWill(n);
      if (task?.ph === 'home') { stayOut = tk; task = null; WL.cur = null; } // 사람이 직접 나갔다. 이 일과 동안은 다시 들어가지 않는다
      if (!on || st.mode !== 'walk' || st.seat || g.traffic?.riding) {
        if (task?.meeting) go(false);
        else if (W.on) clearTask();
        return;
      }
      if (c.meeting) {
        if (c.inDrawer || !c.meeting.here()) return go(false);
        if (task?.meeting !== c.meeting) {
          if (task) clearTask();
          approach(c.meeting);
        }
      } else if (task?.meeting) return go(false);
      else if (!WL) { void ensureWill(n); return; }
      const ff = c.ff > 1, dtt = ff ? dt * c.ff : dt, f0 = task?.ffGo;
      if (ff) {
        if (W.on) W.stop();
        if (f0 && !task.ffBusy && (c.h - f0.h0 + 24) % 24 >= f0.need) {
          const me = task; me.ffBusy = 1; me.ffGo = null;
          void Promise.resolve(g.teleport?.(f0.x, f0.z)).then(() => { me.ffBusy = 0; if (task === me) f0.then(); }, () => { me.ffBusy = 0; if (task === me) abandon(me); });
        }
      } else if (f0 && !task.ffBusy) { task.ffGo = null; walkTo(task, f0.x, f0.z, 3, f0.then, f0.stop); } // 배속을 끄면 남은 길은 다시 걷는다
      W.step(dt);
      W.run(!c.meeting && WL.pace(dt, c, task, W.job, active()));
      { const ws = W.waiting ? 1 : W.yielding ? 2 : 0; if (ws !== waitS) { waitS = ws; if (ws === 1) say(L(W2.sig)); else if (ws === 2 && W2.car) say(L(W2.car)); } } // 보행 신호, 다가오는 차 기다리기
      if (c.meeting) return;
      // 집 문 앞까지 왔으면 들어간다. 지도에 찍힌 집은 건물 안이라, 그 점에 닿으려고 건물을 빙빙 돌았다
      if (task?.ph === 'go' && !W.waiting && !W.yielding && (doorT -= dt) <= 0) {
        doorT = .5;
        const door = homeward(task, c);
        if (door?.near) { const inside = task = { ...task }; W.stop(); void goInside(inside, c, door); return; }
      }
      const me = task;
      if (me) {
        if (me.ph === 'do' && (me.t -= dtt) <= 0) return done(me);
        me.chat?.update(me.t, st, dt);
        // 빨리 감기: 산책, 머무르기는 걷지 않고 게임 시간만 센다
        if (ff && /^(?:stroll|pause|stay|stay-go)$/.test(me.ph)) { if ((me.left -= dtt) <= 0) { W.stop(); return done(me); } }
        else {
          if (me.ph === 'pause' && (me.t -= dt) <= 0) { me.ph = 'stroll'; me.next?.(); }
          if (me.ph === 'stroll' || me.ph === 'pause') me.left -= dt;
          if (me.ph === 'stay') { faceStreet(me, dt); if ((me.t -= dt) <= 0) me.next?.(); }
          if (me.ph === 'stay' || me.ph === 'stay-go') { if ((me.left -= dt) <= 0) { W.stop(); return done(me); } }
        }
      }
      // 걷는 중에는 8초 간격으로 다시 평가한다. 신호를 기다리는 도중에는 길을 끊지 않는다.
      // 모든 후보가 마감에 걸리거나 막힌 경우에는 잠시 기다린 뒤 다시 살핀다.
      if ((!task || task.ph === 'go' || task.ph === 'stroll' || task.ph === 'stay') && (decT -= dt) <= 0 && !W.waiting && !W.yielding) {
        const q = WL.choose(c, { need: g.life?.state?.n, won: wallet?.state?.won ?? 0, home: xz(n.anchors?.home), p: st.pos });
        decT = q ? 8 : 3;
        if (!q) { W.stop(); task = null; WL.cur = null; return; }
        if (q.plan && q.do.shop && !c.done && pendingFx !== q.do.shop.item[2]) {
          pendingFx = q.do.shop.item[2];
          c.reserve?.(pendingFx);
        }
        if (task && WL.same(q, task.q)) {
          // 걸어가는 수다 상대가 5 m 넘게 움직였으면 그 사람 자리로 다시 걷는다 (말풍선은 다시 띄우지 않는다)
          if (q.do.meet && task.ph === 'go' && hypot(q.t.x - task.q.t.x, q.t.z - task.q.t.z) > 5) { task.q.t = q.t; W.stop(); walkTo(task, q.t.x, q.t.z, q.t.r, () => doIt(task, c)); }
          if (q.do.shop) task.q.do.shop = q.do.shop; // 걷던 중 잔액과 메뉴가 바뀌어도 목적지는 그대로
          if (q.plan) task.q.plan = 1;
          return;
        }
        WL.cur = q; W.stop(); void start(q, c);
      }
    },
    countyLife: county,
    countySchedule,
    end() { county.end(); go(false); D.removeEventListener('visibilitychange', hide); removeEventListener('pagehide', blur); removeEventListener('blur', blur); removeEventListener('keydown', kd, true); removeEventListener('pointerdown', pd, true); box.remove(); btn.remove(); bs.remove(); countyRole.remove(); countyJob.remove(); countyJobBtn.remove(); countyHandoff.remove(); D.getElementById('hud-th')?.remove(); },
  };
}


