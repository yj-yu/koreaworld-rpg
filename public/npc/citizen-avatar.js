// 거리 인스턴스, 근접 아바타, 깃든 몸이 공유하는 외모. 키는 core.js의 나이별 추정값이다.
import { archAvatar, archLook, packLin, WIDTH } from '../avatar/look.js';
import { hashString, pickCitizenArchetype, realHs } from './core.js';
import { stepGait } from './gait.js';
import { breakNow, isRestDay } from '../lib/kr-holidays.js';

// _held of a citizen without a body on the screen: every bit of DRAWN (people/habits.js), so nothing they carry is drawn, and 32: no breath or smoke.
export const NOBODY = 63;

// 거리 군중(멀리 버전) GLB의 신발 색. 가까이 가도 신발 색이 바뀌지 않게 한다. 아바타 재질은 천을 밝게 그려 어두운 색은 더 낮춰 적는다
const SHOES = { 'kr-office-m': '#0f0e10', 'kr-office-f': '#121113', 'kr-senior-f': '#1a1819', 'kr-senior-m': '#17140f', 'kr-youth-m': '#e3e6ea', 'kr-youth-f': '#e6e8eb', 'kr-child-boy': '#2f6fb8', 'kr-child-girl': '#e8eaee' };

// 거리에 있는 아이가 책가방을 멜 비율 (추정). 학교 가는 날 7시 반~17시 반 90%, 저녁 학원길(~21시) 50%. 방학인 평일은 학원 가는 10~21시만 50%.
//   쉬는 날(토, 일, 공휴일)과 밤은 15%
export const packShare = (h, rest, vac) => rest || h >= 21 || h < (vac ? 10 : 7.5) ? .15 : !vac && h < 17.5 ? .9 : .5;

export function citizenAvatar(n, arch = pickCitizenArchetype(n), seed = hashString(n?.uuid), heightM, look = archLook(n, arch, seed)) {
  if (n?.local && n.profile) return n.profile;
  const height = heightM ?? realHs(n, seed, 1.68) * 1.68;
  const avatar = archAvatar(n, arch, { heightM: height }, look, seed);
  if (SHOES[arch]) avatar.colors.shoes ??= SHOES[arch];
  if (arch === 'kr-worker') {
    avatar.trim = 'work';
    // The vertex-coloured accessory has no cloth light wrap.
    avatar.acc.hat = ['cap','#436488'];
    avatar.colors.shoes = '#2c2826';
  }
  // These three crowd meshes already contain the commuter or school pack.
  if (arch === 'kr-youth-m') avatar.acc.back = ['backpack', '#242830'];
  if (arch === 'kr-child-boy' || arch === 'kr-child-girl') avatar.acc.back = ['backpack', '#f4c422'];
  return avatar;
}

// Match the Wrist.R props in build_korean_citizens.py. Dimensions in
// rig metres are fitted to the new hand and seat. Keep these ambient
// props off local profiles, inventory and the transferable outfit.
const hands = {
  'kr-office-m': { w:.082, d:.35, h:.223, body:0x40332b, trim:0x2a211c, brass:true, rigid:true },
  'kr-office-f': { w:.082, d:.24, h:.23, body:0x7d5643, trim:0x573a2c, brass:true },
  'kr-youth-f': { w:.088, d:.26, h:.29, body:0xebe3d2, trim:0xcfc4ae },
  'kr-senior-f': { w:.115, d:.27, h:.25, body:0x8d6080, trim:0x69475e },
  'kr-senior-m': { h:.959, body:0x593822, trim:0x1e1c1c },
};

const CARRY_P = { 'kr-office-m': .5, 'kr-office-f': .8, 'kr-youth-f': .65, 'kr-senior-f': .6 };
// 같은 프로필에서 색 세 채널을 뽑는다 (PC판과 옷 비율이 읽는다). 안경 여부는 아래옷 색의 부호로 담는다.
export function lookFor(n, arch, seed, heightM) {
  const look = archLook(n, arch, seed), avatar = citizenAvatar(n, arch, seed, heightM, look);
  // 꾸미기에서 부품 원색을 쓰면 colors에 없는 채널이 있다. 원거리 군중용 팔레트만 보충한다.
  const { bw, acc } = avatar;
  const colors = n?.local ? { ...archAvatar(n, arch, {}, look, seed).colors, ...avatar.colors } : avatar.colors;
  // 손가방은 모두가 들지 않는다: 빈손이거나 등에 가방을 멘 사람도 많다 (비율은 추정). 숨기면 피부 채널을 음수로 둔다
  // 지팡이 (추정): 65세 이상 남자 모두가 아니라 65~74세 5%, 75~84세 18%, 85세 이상 40%만 짚는다 (노인실태조사의 보행보조기 사용이 열에 한 명 남짓인 것에 맞춘 연령별 추정)
  const caneP = a => a < 75 ? .05 : a < 85 ? .18 : .4;
  const bag = n?.local ? undefined : hands[arch], noBag = !!bag && (arch === 'kr-senior-m' ? ((seed >>> 11) % 100) >= caneP(+n?.age || 72) * 100 : !!acc?.back || ((seed >>> 11) % 100) >= (CARRY_P[arch] ?? 1) * 100);
  // 아이 책가방(packShare): 안 메면 근경과 원경(가슴 본 소품) 모두 숨긴다
  let packOff = false;
  if ((arch === 'kr-child-boy' || arch === 'kr-child-girl') && acc?.back && !n?.local) {
    const now = new Date(Date.now() + 324e5), h = +(globalThis.__game?.hour ?? now.getUTCHours() + now.getUTCMinutes() / 60);
    if (((seed >>> 7) % 100) >= packShare(h, isRestDay(), breakNow()) * 100) { packOff = true; avatar.acc = { ...acc }; delete avatar.acc.back; }
  }
  const skin = packLin(colors.skin);
  return { avatar, look, carry: noBag ? undefined : bag, bagHand: noBag || undefined, wf: WIDTH[bw + 2] || 1, c: parseInt(colors.top.slice(1), 16),
    // Hair sign selects the ivory sleeve on the instanced jacket. _lk takes abs.
    lk: [noBag || packOff ? -Math.abs(skin) : skin, packLin(colors.hair) * (avatar.trim === 'varsity' ? -1 : 1), packLin(colors.bottom) * (acc?.glasses ? -1 : 1)] };
}

// A room controls the route. Only the visible pose and clothing belong here.
// The same citizen can be seen outdoors later, so never edit a saved profile.
export function stepGuest(q, kinds, dt) {
  if (q.y === -1e4 || !Number.isFinite(q.y)) return; // waiting outside the door
  let a = q.lk;
  if (!a) {
    const npc = q.npc || { uuid: String(q.uid || q.id), age: q.age || (q.kid ? 9 : 40), sex: q.sex || '여자' };
    const arch = q.streetLook?.arch ?? pickCitizenArchetype(npc), kind = kinds.get(arch);
    if (!kind) return;
    // Match mkA. A passer-by's clothes use the walking seed, height uses the citizen's ID.
    const id = hashString(npc.uuid), hs0 = q.streetLook?.hs0 ?? id, h = kind.h, hs = realHs(npc, id, h), hM = h * hs;
    a = q.lk = { npc, arch, hs0, hs, hM, ...lookFor(npc, arch, hs0, hM), x:q.x, z:q.z, p:q.p || 0, _av:0, _held:NOBODY,
      guestScene:q.guestScene, guestLayer:q.guestLayer };
    if (q.duty || q.free) { // free: empty hands and no bag, as on a ride
      if (arch !== 'kr-senior-m') { // keep a walking cane
        a.lk[0] = -Math.abs(a.lk[0]); // no bag at work
        a.carry = undefined; a.bagHand = true;
      }
      const acc = { ...a.avatar.acc };
      delete acc.back;
      a.avatar = { ...a.avatar, acc };
    }
    if (Number.isInteger(q.col)) {
      a.c = q.col;
      a.avatar = { ...a.avatar, colors:{ ...a.avatar.colors, top:'#' + q.col.toString(16).padStart(6,'0') } };
    }
  }
  const walking = q.mode === 'walk', sit = q.mode === 'sit' || !!q.transfer?.sitting;
  // went: metres walked inside something that moves itself (a bus)
  const d = !walking ? 0 : q.an === 2 ? dt * 3 : Math.min(2.2 * dt, q.went ?? Math.hypot(q.x - (a._qx ?? q.x), q.z - (a._qz ?? q.z)));
  a.x = a._qx = q.x; a.z = a._qz = q.z; // room-reacts.js may draw them a little beside it
   a.yaw = q.yaw || 0; a._gy = q.y;
  a.sit = sit; a.wt = +sit; a.spoon = sit && q.spoon;
  if (sit) { (a.st ||= {}).seatHeight = q.seatHeight || .45; a.st.tableYaw = q.tableYaw; } else a.st = null;
  a.transfer = q.transfer; a.tip = q.tip; if (q.tip !== undefined) a.act = q.act; // rides: turned with a seat that leans, hands on the bars
  a.meetTurn = sit ? null : q.transfer;
  a.hdY = q.hdY;
  a.chat = !!(a.spoon && q.chat); // Lift the eyes from the bowl for a seated reply.
  a.nodWeight = q.nod || 0;
  a.lean = q.lean || 0; a.smile = q.smile ?? .3;
  a.pq = q.lean ? .5 + q.lean / .44 : 0;
  a.gesture = q.an === -1 ? 'phone' : 'none';
  a.cup = sit ? q.cup : null; a.task = q.task; a.taskY = q.taskY; a.handAt = q.handAt; a.scanAt = q.scanAt; a.goods = q.goods; a.murmur = q.murmur; a.duty = q.duty; a.inside = q.inside; a.sport = q.sport; a.deep = sit && q.deep || 0; // read by people/street.js
  a.phase = stepGait(a, d, dt, walking, sit ? -2 : q.an ?? 0);
  return a;
}
