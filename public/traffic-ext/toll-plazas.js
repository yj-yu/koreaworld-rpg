// 플레이어 차 통행료(땅 위 차로 요금소 지붕 아래를 지날 때): 한 요금소를 지나면 들어온 곳으로 적고, 다른 요금소(TOLL.minM m 넘게 떨어진)를 지나면
//   나간 것으로 보아 두 곳 곧은 거리 x TOLL.detour 를 달린 km로 통행료 = 기본 900원 + 1종 km당 44.3원(한국도로공사 4차로 기준, 2015년부터 동결;
//   6차로 할증과 민자 고속도로 요금은 따지지 않음, 단순화), 100원 단위. 한 번 내는 다리와 터널은 toll-flat.js. 들어온 기록은 TOLL.ttl ms 뒤 지움(추정).
//   지갑(__game.ensureQuests() addWon)에서 빼고 모자라면 알림에 미납(나중에 고지서, 단순화)
import { lunarPhase, isRestDay } from '../lib/kr-holidays.js';
import { gameNow } from '../lib/game-day.js';
import { logSpend } from '../lib/spend-log.js';
import { TOLL_FLAT, FLAT_MSG, flatToll, flatPaid } from './toll-flat.js';
import { keyOf, mergeTolls } from './toll-gates/merge.js';
import { createGateModels } from './toll-gates/model.js';
// 설, 추석 연휴(kr-holidays lunarPhase 1, 2: 연휴 사흘과 대체공휴일)에 나가면 통행료 면제(유료도로법 시행령, 해마다 명절 연휴 면제). 요일 고정 점검에선 아님
export const tollFree = (t = Date.now()) => lunarPhase(t) > 0;
export const TOLL = { base: 900, perKm: 44.3, detour: 1.2, minM: 500, ttl: 3 * 3600e3, msg: { in: '🛣️ {n} 요금소를 지났어요. 나갈 때 통행료를 내요', out: '🛣️ {n} 요금소: 약 {km} km, 통행료 {w}원', short: ' (지갑이 모자라 미납, 나중에 고지서)', free: '🛣️ {n} 요금소: 약 {km} km, 명절 연휴라 통행료 면제', exempt: '🛣️ {n} 요금소: 약 {km} km, 통행료 면제 차량', cw: ' (출퇴근 할인 {p} %)', we: ' (주말 할증 {p} %)' } };
// 감면(유료도로법 시행령): 경차 50 %, 전기, 수소차는 2026년 30 %, 2027년 20 %(2024-12 3년 연장, 해마다 10 %p 줄임), 긴급차는 면제.
//   차 id는 app-ext/fleet.js가 __game.st.car.vid에 적음. 차종 구분은 fleet 차 목록 기준(추정: 콘셉트 차도 전기차로 봄)
export const TOLL_EV = new Set(['police_ev', 'roadster', 'roadster_open', 'shuttle', 'suv_ev', 'pickup_ev', 'cab_2s']), TOLL_EV_Y = { 2026: .3, 2027: .2 }, TOLL_FREE_V = new Set(['ambulance', 'firetruck', 'police_ev', 'swat']);
// 이륜차(125cc 스쿠터): 고속도로 통행 금지(도로교통법 63조, 어기면 154조 30만 원 이하 벌금이나 구류). 요금소에서 들어가는 차를 돌려보내는
//   대신 경고만 하고 통행료는 받지 않음(벌금은 법원이 정해 놀이에서 물리지 않음, 단순화)
export const TOLL_NO_V = new Set(['scooter_125']);
export const TOLL_NO_MSG = '🛵 이륜차는 고속도로에 들어갈 수 없어요(도로교통법 63조, 어기면 30만 원 이하 벌금). 가까운 나들목에서 일반 도로로 나가세요';
export const tollDisc = (id, t = Date.now()) => TOLL_FREE_V.has(id) ? 1 : id === 'kcar_box' ? .5 : TOLL_EV.has(id) ? TOLL_EV_Y[new Date(t + 9 * 36e5).getUTCFullYear()] ?? 0 : 0;
// 출퇴근 시간 할인(유료도로법 시행령, 한국도로공사): 평일(토, 일, 공휴일 빼고) 들고 나는 요금소 사이 20 km 미만, 전자 결제로 나갈 때
//   5~7시, 20~22시 50 %, 7~9시, 18~20시 20 %. 플레이어 차는 하이패스나 카드로 낸다고 봄(단순화). 다른 감면과는 큰 쪽 하나만(추정)
export const TOLL_CW = { km: 20, h: [[5, 7, .5], [7, 9, .2], [18, 20, .2], [20, 22, .5]] };
export const tollCommute = (h, rest, km) => rest || !(km < TOLL_CW.km) ? 0 : TOLL_CW.h.find(([a, b]) => h >= a && h < b)?.[2] ?? 0;
// 주말 할증(2011-11부터): 토, 일, 공휴일 7~21시에 나가면 1종 5 %. 100원 단위로 50원까지 버리고 넘으면 올림(국토해양부 2012-03: 1,050원은 1,000원).
//   게임의 차는 모두 1종 요금으로 셈. 경차, 전기차 할인은 할증한 요금에서 뺌(추정). 한 번 내는 다리와 터널(toll-flat.js)은 할증하지 않음(단순화)
export const TOLL_WE = { h: [7, 21], p: .05 };
export const tollWeekend = (h, rest) => rest && h >= TOLL_WE.h[0] && h < TOLL_WE.h[1] ? TOLL_WE.p : 0;
export const weekendFee = (w, p) => p ? Math.ceil((Math.round(w * (1 + p)) - 50) / 100) * 100 : w;
export const tollFee = m => Math.round((TOLL.base + TOLL.perKm * m * TOLL.detour / 1000) / 100) * 100;
// 요금소 t의 길 방향 거리(부호), 가로 위치
const tollUV = (t, x, z) => { const dx = x - t.x, dz = z - t.z; return [dx * t.sin + dz * t.cos, -dx * t.cos + dz * t.sin]; };
/** (x0,z0) -> (x1,z1) 사이에 요금소 지붕 아래를 가로질렀는지 */
export function tollCrossed(t, x0, z0, x1, z1) {
  const [a0, s0] = tollUV(t, x0, z0), [a1, s1] = tollUV(t, x1, z1);
  if ((a0 < 0) === (a1 < 0) || Math.abs(a0) > 60 || Math.abs(a1) > 60) return false;
  const f = a0 / (a0 - a1), s = s0 + (s1 - s0) * f; return s > t.lo - 2 && s < t.hi + 2;
}
// Plazas with their own landmark model (Dongseoul, Incheon, Seoseoul, Seoul, Jeonju, Busan, Ulsan, Gyeongju): fees and approach speeds stay, the estimated canopy is not drawn.
export const TOLL_OWN = new Set(['21452.2,5466.4', '-20260.4,4709.6', '-10128.5,23364.8', '11074.6,22327.3', '7208.9,187349.1', '187801.5,253796.7', '200430.2,222842.4', '195216.6,194866.4']);
// Estimated toll canopies and approach speeds from mapped OSM booth clusters.
// Where the NGII survey has the plaza (gates, toll-gates/codec.js), its lanes, islands and position are measured instead.
// One instanced draw per nearby plaza. Distant sites have no scene objects.
export function createTollPlazas({ THREE, scene, heightAt, coll, lowSpec }, data, gates) {
  const grid = new Map(), rendered = new Map(), cells = v => Math.floor(v / 1200);
  for (const t of mergeTolls(data.tolls, gates, TOLL_OWN)) {
    const key = cells(t.x) + ',' + cells(t.z);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(t);
  }
  const surveyed = gates?.length && scene?.add ? createGateModels({ THREE, scene, heightAt, coll, lowSpec }) : null;
  // Apply only the local deviation. Retain the newer day, holiday and night curves.
  const cities = data.cities.filter(c => c[3]?.length === 24 && c[3].every(Number.isFinite));
  const mean = Array.from({length:24}, (_, h) => cities.reduce((n, c) => n + c[3][h], 0) / cities.length);
  function model(t) {
    const {name, x, z, angle, lo, hi, posts} = t;
    const width = hi - lo + 2.4, mid = (lo + hi) / 2;
    const group = new THREE.Group(), m = new THREE.Matrix4();
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), 3 + posts.length * 4);
    let i = 0;
    function box(w,h,d,color,u,y,v) {
      mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(u,y,v));
      mesh.setColorAt(i++,new THREE.Color(color));
    }
    box(width,1.1,16,0xe9ecef,mid,6.6,0);
    for (const side of [-1,1]) box(width,.6,.3,0x1f6fb2,mid,6.3,8.1*side);
    for (const p of posts) {
      for (const side of [-1,1]) box(.7,6.1,.7,0xc9cdd2,p,3.05,5*side);
      box(1.4,.35,14,0xd8c34a,p,.18,0);
      box(1.1,2.4,2.2,0xf1f3f5,p,1.55,0);
    }
    group.add(mesh);
    if (name && !lowSpec && typeof document !== 'undefined') {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64;
      const ctx = cv.getContext?.('2d');
      if (ctx) {
        ctx.fillStyle='#1f6fb2';ctx.fillRect(0,0,512,64);
        ctx.fillStyle='#fff';ctx.font='bold 40px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,256,32,500);
        const map = new THREE.CanvasTexture(cv); map.colorSpace=THREE.SRGBColorSpace;
        const material = new THREE.MeshBasicMaterial({map});
        const geometry = new THREE.PlaneGeometry(Math.min(width-2,14),1.75);
        for (const side of [-1,1]) {
          const sign = new THREE.Mesh(geometry,material);
          sign.position.set(mid,6.6,8.16*side);
          if (side<0) sign.rotation.y=Math.PI;
          group.add(sign);
        }
      }
    }
    group.name = name || 'toll-plaza';
    group.position.set(x,0,z);group.rotation.y=angle+Math.PI;
    scene.add(group);
    return group;
  }
  function remove(t,group) {
    if (t.gate) { surveyed.free(group); rendered.delete(t); return; }
    group.removeFromParent();
    const [mesh,sign]=group.children;
    mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
    if (sign) {sign.geometry.dispose();sign.material.map.dispose();sign.material.dispose();}
    rendered.delete(t);
  }
  let near=[], city, last=-Infinity, lx=0, lz=0, mx=NaN, mz=NaN, entry=null, flat=null;
  const tollStats={crossed:0,paid:0,won:0};
  // now는 실제 시각(들어온 기록, 다시 받지 않는 시간), day는 게임 날짜(쉬는 날, 명절, 전기차 할인율의 해)
  // 지갑에서 빼고 알림(모자라면 미납)
  const charge=(G,tr,nm,w,msg)=>Promise.resolve().then(()=>G?.ensureQuests?.()).then(q=>{const ok=q?.addWon&&(q.stats?.().won??0)>=w&&q.addWon(-w)!==false;if(ok)logSpend('🛣️',nm,w);G?.toast?.(msg+(q?.addWon&&!ok?tr(TOLL.msg.short):''));},()=>G?.toast?.(msg));
  const clock=(G,now)=>{const ch=+G?.clockH?.();return {h:ch>=0?ch%24:(now/36e5+9)%24,rest:Number.isInteger(G?.weekday)?G.weekday===0||G.weekday===6:isRestDay(gameNow(now))};};
  // 한 번 내는 다리, 터널: 고속도로에 들어온 기록(entry)은 그대로 둔다
  function payFlat(r, t, G, now, tr) {
    const id=G?.st?.car?.vid;
    if (!r.won) return;
    if (TOLL_NO_V.has(id)) { if (r.hw) { tollStats.bike=(tollStats.bike||0)+1; G?.toast?.(tr(TOLL_NO_MSG)); } return; }
    if (flatPaid(flat,r,t,now)) { if (flat.t!==t) flat=null; return; }
    flat={r,t,at:now};
    const day=gameNow(now), vd=TOLL_EV.has(id)&&!TOLL_FREE_V.has(id)&&!r.hw?0:tollDisc(id,day), f=flatToll(r,{car:vd,...clock(G,now),holiday:tollFree(day)}), say=m=>tr(m).replace('{n}',tr(r.n));
    if (!f.won) { tollStats.free=(tollStats.free||0)+1; G?.toast?.(say(FLAT_MSG[f.why])); return; }
    tollStats.paid++; tollStats.won+=f.won;
    charge(G,tr,r.n,f.won,say(FLAT_MSG.paid).replace('{w}',f.won.toLocaleString())+(f.why?tr(f.why==='cut'?TOLL.msg.cw:FLAT_MSG.rest).replace('{p}',Math.round(f.p*100)):''));
  }
  function payToll(t, x, z) {
    const G=globalThis.__game, now=Date.now(), day=gameNow(now), tr=m=>globalThis.__i18n?.tr?.(m)??m, nm=t.name||'';
    tollStats.crossed++;
    const fr=TOLL_FLAT[keyOf(t)]; if (fr) return payFlat(fr,t,G,now,tr);
    if (t.free) return;
    if (TOLL_NO_V.has(G?.st?.car?.vid)) { entry=null; tollStats.bike=(tollStats.bike||0)+1; G?.toast?.(tr(TOLL_NO_MSG)); return; }
    if (!entry || now-entry.t>TOLL.ttl || Math.hypot(t.x-entry.x,t.z-entry.z)<TOLL.minM) { entry={x:t.x,z:t.z,t:now}; G?.toast?.(tr(TOLL.msg.in).replace('{n}',nm)); return; }
    const m=Math.hypot(t.x-entry.x,t.z-entry.z), km=m*TOLL.detour/1000, {h,rest}=clock(G,now);
    const vd=tollDisc(G?.st?.car?.vid,day), cw=tollCommute(h,rest,km), base=tollFee(m), full=weekendFee(base,tollWeekend(h,rest)), w=Math.round(full*(1-Math.max(vd,cw))/100)*100; entry=null;
    if (tollFree(day) || w <= 0) { tollStats.free=(tollStats.free||0)+1; G?.toast?.(tr(tollFree(day)?TOLL.msg.free:TOLL.msg.exempt).replace('{n}',nm).replace('{km}',Math.round(km))); return; }
    if (full > base) tollStats.we=(tollStats.we||0)+1;
    if (cw > vd) tollStats.cw=(tollStats.cw||0)+1;
    tollStats.paid++; tollStats.won+=w;
    const msg=tr(TOLL.msg.out).replace('{n}',nm).replace('{km}',Math.round(km)).replace('{w}',w.toLocaleString())+(cw>vd?tr(TOLL.msg.cw).replace('{p}',Math.round(cw*100)):full>base?tr(TOLL.msg.we).replace('{p}',Math.round(TOLL_WE.p*100)):'');
    charge(G,tr,nm,w,msg);
  }
  function update(active, x, z, time) {
    // 플레이어 차가 요금소를 지남(near는 지난 갱신의 1.2 km 안 요금소)
    if (active && globalThis.__game?.st?.mode==='drive' && Number.isFinite(mx) && Math.hypot(x-mx,z-mz)<60) for (const t of near) if (tollCrossed(t,mx,mz,x,z)) payToll(t,x,z);
    mx=x; mz=z;
    if (!active) {
      if (near.length) {near=[];for (const [t,g] of rendered) remove(t,g);}
      city=null;last=-Infinity;return;
    }
    if (time-last<.5 && Math.abs(x-lx)+Math.abs(z-lz)<90) return;
    last=time;lx=x;lz=z;
    let best=35000**2;city=null;
    for (const c of cities) {
      const d=(c[1]-x)**2+(c[2]-z)**2;
      if (d<best) {best=d;city=c;}
    }
    const a=cells(x), b=cells(z);
    near=[];
    for (let i=a-1;i<=a+1;i++) for (let j=b-1;j<=b+1;j++) {
      const bucket=grid.get(i+','+j);
      if (bucket) for (const t of bucket) {
        t.d=(t.x-x)**2+(t.z-z)**2;
        if (t.d<1200**2) near.push(t);
      }
    }
    near.sort((p,q)=>p.d-q.d);
    const visible=near.filter(t=>t.d<(lowSpec?450:900)**2&&!t.gate?.own&&!TOLL_OWN.has(keyOf(t))).slice(0,lowSpec?1:3);
    for (const [t,g] of rendered) if (!visible.includes(t)) remove(t,g);
    if (!scene?.add) return;
    for (const t of visible) {
      const y=heightAt(t.x,t.z);
      if (!Number.isFinite(y) || y < -1e8) continue;
      if (t.gate) { const g=surveyed.keep(t,rendered.get(t)); if (g) rendered.set(t,g); continue; }
      const surface=coll?.roadAt?.(t.x,t.z,y+1.5);
      if (!rendered.has(t)) rendered.set(t,model(t));
      rendered.get(t).position.y=Number.isFinite(surface)&&surface > -1e8 ? surface : y;
    }
  }
  function adjustDensity(density,hour,wd) {
    if (!city || wd===0 || wd===6 || !Number.isFinite(hour)) return density;
    const hour0=Math.floor(hour),i=((hour0%24)+24)%24,j=(i+1)%24,f=hour-hour0;
    const delta=(city[3][i]-mean[i])*(1-f)+(city[3][j]-mean[j])*f;
    return Math.max(0,Math.min(1,density+delta));
  }
  // Slow only traffic aligned with the plaza, never a perpendicular crossing.
  function limit(speed,m) {
    for (const t of near) {
      if (Math.abs(m[7]*t.sin+m[8]*t.cos)<.85) continue;
      const dx=m[4]-t.x,dz=m[6]-t.z,along=Math.abs(dx*t.sin+dz*t.cos),side=-dx*t.cos+dz*t.sin;
      if (along<150 && side>t.lo-1 && side<t.hi+1)
        speed=Math.min(speed,Math.sqrt(69+3.2*Math.max(0,along-12)));
    }
    return speed;
  }
  return { update, limit, adjustDensity, tollStats, get entry(){return entry;}, get active(){return near.length>0;} };
}
