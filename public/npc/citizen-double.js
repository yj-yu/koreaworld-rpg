// 거리 시민과 같은 아바타 한 벌 (번들 밖 모듈). 차에서 내려 뛰어 쫓는 경찰관(traffic-ext/police-foot.js), 끌려 나온 운전자와
//   검문 경찰관(carjack/carjack.js), 버스킹 연주자와 동네 영웅, 신호수(npc/role-people.js)가 쓴다.
// 이름(uuid)으로 얼굴, 눈, 머리, 안경, 체형을 고르고 근무복이면 옷만 바꾼다. 모양과 재질은 아바타 관리자가 거리 시민과
//   함께 쓰므로 dispose()는 이 사람 몫만 놓는다.
import { enlist } from './anybody.js';
export const POLICE_TOP = '#283e60', POLICE_BOTTOM = '#222c3d', SWAT_TOP = '#17181b';

/** 경찰 근무복: 남색 셔츠와 바지, 형광 조끼와 반사 띠, 근무모, 가슴 표장, 등판 글자. 색과 모양은 추정이고 실제 문양은 넣지 않는다 */
export function policeWear(profile, look) {
  const m = profile.body === 'm', shirt = m ? 'LightBrown' : 'White';
  delete profile.trim; // 사복 무늬(체크, 핀 줄무늬, 누빔)가 근무복에 남지 않게
  if (m) profile.hair = 'm-crop'; // 근무모 아래로 들어가는 짧은 머리
  Object.assign(profile, m ? { top: 'm-worker-top', legs: 'm-suit-legs', feet: 'm-suit-feet' } : { top: 'f-worker-top', legs: 'f-suit-legs', feet: 'f-suit-feet' });
  Object.assign(profile.colors, { top: POLICE_TOP, bottom: POLICE_BOTTOM, shoes: '#17181b' });
  // 아바타 재질은 밝게 그려지므로 천은 이름표 색보다 어두운 값으로 물들인다
  const cloth = '#17233c', slacks = '#141a28', winter = look.seasonOf(new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1) !== 's';
  return { gear: { hat: ['duty', '#1a2338'], chest: ['badge', 'name', 'radio', 'police', ['belt', '#141518']], sleeve: winter && cloth,
    dye: { top: { [shirt]: cloth, Worker_Vest: '#b4d61e', Worker_Yellow: '#dfe5e8' }, legs: { Suit: slacks, Black: slacks }, feet: { Skin: '#17181b' } } } };
}

/** 쫓던 경찰관(id 'police-foot-...')과 같은 사람, 같은 근무복: 경찰서 안이나 순찰차 곁에 새로 세울 때 */
export function officerWear(look, id) {
  const seed = look.hashOf(id), age = 21 + seed % 42, profile = look.archAvatar({ uuid: id, age }, 'kr-office' + (seed & 256 ? '-f' : '-m'), { ht: (seed >>> 10) % 3 - 1 });
  return { profile, opts: { ...policeWear(profile, look), id, age } };
}

/** 경찰특공대 전투복: 위아래와 장갑 조끼, 방탄 헬멧, 얼굴 가리개까지 검은색이고 앞뒤에 흰 POLICE 글자를 단다. 멘 소총은 겉모습이다.
 *  공개된 출동 사진을 보고 그린 일반형이고 부대 표장은 넣지 않는다(추정) */
export function swatWear(profile, look) {
  const kit = profile.body === 'm' ? 'm-swat-' : 'f-soldier-', cloth = SWAT_TOP, plate = '#101114';
  delete profile.trim; delete profile.outer;
  if (profile.body === 'm') profile.hair = 'm-crop';
  Object.assign(profile, { top: kit + 'top', legs: kit + 'legs', feet: kit + 'feet' });
  Object.assign(profile.colors, { top: plate, bottom: cloth, shoes: '#0f1012' });
  profile.acc = {};
  return { gear: { hat: ['tactical', '#121316'], chest: ['swat', 'carbine', ['mask', '#111214'], ['belt', '#0f1012']], sleeve: cloth, gloves: '#0f1012',
    dye: { top: { Swat_Black: plate, Swat: cloth, Black: plate }, legs: { Swat: cloth, Swat_Black: plate, Black: cloth, Grey: plate }, feet: { Swat_Black: '#0f1012', Black: '#0f1012', Grey: '#0f1012' } } } };
}

/** 경찰 기동대 진압복: 검은 남색 기동복과 보호대 조끼, 투명 얼굴 가리개를 내린 헬멧, 장갑, 앞뒤의 흰 POLICE. 공개된 사진을 보고 그린 일반형이고 부대 표장은 넣지 않는다(색과 모양은 추정) */
export function riotWear(look, id) {
  const seed = look.hashOf(id), age = 20 + seed % 14, profile = look.archAvatar({ uuid: id, age }, 'kr-office' + (seed % 9 ? '-m' : '-f'), { ht: (seed >>> 10) % 3 - 1 }), kit = swatWear(profile, look), cloth = '#161c2c', plate = '#0f1218';
  Object.assign(profile.colors, { top: plate, bottom: cloth });
  const dye = k => Object.fromEntries(Object.keys(kit.gear.dye[k]).map(n => [n, /Black|Grey/.test(n) && !(k === 'legs' && n === 'Black') ? plate : cloth]));
  return { profile, opts: { gear: { hat: ['riot', '#141a2a'], chest: ['swat', ['belt', '#0f1012']], sleeve: cloth, gloves: '#0f1012', dye: { ...kit.gear.dye, top: dye('top'), legs: dye('legs') } }, id, age } };
}

// n.o(THREE.Group)에 아바타를 붙인다. dress(look)은 { profile, opts }를 돌려준다.
// 다 되면 n.d(step, dispose), n.foot, n.height, n.head가 생기고, 못 받으면 n.failed.
// n.keep: 못 받아도 치울 때까지 뒤에서 다시 받는다(구급대원, 경찰처럼 꼭 있어야 하는 사람). 그때는 n.failed 없이 약속만 먼저 풀린다.
const AGAIN = [1500, 3000, 6000]; // ms
export function loadPerson(n, dress, game = globalThis.__game || {}) {
  async function load() {
    const [mgr, look] = await Promise.all([game.avatar?.makeDouble ? game.avatar : game.ensureAvatar?.(), import('../avatar/look.js')]);
    if (n.closed) return;
    if (!mgr?.makeDouble) { n.failed = true; return; }
    const { profile, opts } = dress(look);
    const d = await mgr.makeDouble(profile, { ...opts, stillNeeded: () => !n.closed && (!opts?.stillNeeded || opts.stillNeeded()) });
    if (n.closed) { d?.dispose(); return; }
    if (!d) { n.failed = true; return; }
    n.d = d; n.failed = false;
    n.foot = d.obj.position.y;
    n.height = look.baseHeight(profile.body) * look.heightScale(profile);
    n.head = d.obj.getObjectByName('Head');
    n.o.add(d.obj);
    n.unlistBody = enlist(n, opts, look); // everybody can be bumped into and hit, unless n.own says that they answer for themselves
  }
  function later(k) {
    n.retryBody = setTimeout(() => {
      n.retryBody = null;
      if (!n.closed) load().catch(() => {}).then(() => { if (!n.closed && !n.d) later(k + 1); });
    }, AGAIN[Math.min(k, AGAIN.length - 1)]);
    n.retryBody?.unref?.();
  }
  return load().catch(() => {
    // 부품 하나를 못 받아도 한 번 더 받아 보고, 그래도 안 되면 부르는 쪽이 대신할 몸을 쓴다.
    if (!n.closed) return load().catch(() => { n.failed = true; });
  }).then(() => { if (n.keep && !n.d && !n.closed) { n.failed = false; later(0); } });
}

// uniform: 없으면 사복, POLICE_TOP이면 경찰 근무복, SWAT_TOP이면 경찰특공대 전투복, 그 밖의 색(버스 기사)이면 그 색 윗옷
export function loadCitizen(n, uuid, uniform, game) { return loadPerson(n, citizenWear(uuid, uniform), game); }
/** 그 사람의 얼굴과 옷: loadPerson에 넘기는 dress(look) */
export function citizenWear(uuid, uniform) {
  return look => {
    if (uniform === POLICE_TOP) return officerWear(look, uuid);
    const seed = look.hashOf(uuid), age = 21 + seed % 42;
    const arch = 'kr-' + (uniform || age >= 34 ? 'office' : 'youth') + (seed & 256 ? '-f' : '-m');
    const profile = look.archAvatar({ uuid, age }, arch, { ht: (seed >>> 10) % 3 - 1 });
    if (uniform === SWAT_TOP) return { profile, opts: { ...swatWear(profile, look), id: uuid, age } };
    if (uniform) { delete profile.trim; Object.assign(profile.colors, { top: uniform, bottom: POLICE_BOTTOM }); }
    return { profile, opts: { id: uuid, age, job: uniform ? undefined : arch.split('-')[1] } };
  };
}

// What somebody goes on doing: one gesture of people/gestures.js, or null to stop. True when this body can do it
// (the realistic people); the earlier avatars answer false and keep to pose.knock and a turned group.
export function keepDoing(n, name, options = {}) {
  const acts = n?.d?.acts, a = n?.doing;
  if (a && (a.g.name !== name || a.ending || n.doer !== acts)) { a.ending = true; n.doing = null; }
  if (!acts) return false;
  if (!name) return true;
  if (n.doing) Object.assign(n.doing, options); else { n.doing = acts.start(name, { side: 'R', ...options }); n.doer = acts; }
  return !!n.doing;
}

export function releaseCitizen(n) {
  if (!n || n.closed) return;
  n.closed = true;
  if (n.retryBody != null) { clearTimeout(n.retryBody); n.retryBody = null; }
  n.unlistBody?.(); n.unlistBody = null;
  n.o?.removeFromParent();
  n.d?.dispose();
  n.d = null;
}
