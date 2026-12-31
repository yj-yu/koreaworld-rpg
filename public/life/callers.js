// 신고할 시민 고르기 (번들 밖 모듈, npc/npc.js가 부른다): witness.js가 부르면 사고를 볼 수 있는 가까운 어른 하나를 골라 전화를 걸게 한다.
// 사고를 본 시민의 몸짓(달아나기, 구경, 촬영)은 npc/street-reacts.js와 npc/ambient-events.js가 맡고, 이 파일은 그 가운데 누가 정말로 신고하는지만 정한다.
// 고르는 거리와 순서는 추정이다.
const { hypot, abs } = Math;
const LINES = {
  road: '112죠? 여기 교통사고 났어요.',
  fire: '여보세요, 119죠? 여기 불이 났어요!', fallen: '여보세요, 119죠? 사람이 쓰러졌어요!', hitrun: '여보세요, 112죠? 차가 사람을 치고 달아났어요!', assault: '여보세요, 112죠? 사람을 때리고 있어요! 빨리 와 주세요!', theft: '여보세요, 112죠? 방금 누가 운전자를 끌어내리고 차를 뺏어 갔어요!', brawl: '여보세요, 112죠? 두 사람이 치고받고 싸워요!', drunk: '여보세요, 112죠? 취한 사람이 길에서 자고 있어요!', other: '여보세요, 여기 사고가 났어요!',
};
const line = c => LINES[c.kind] || LINES.other;

/** open(x, z): 건물이 없는 자리. reacts: street-reacts.js. player(): 플레이어 자리. walkers(): 이름 없는 보행자들(npc/ambient-callers.js) 또는 null */
export function createCallers({ witness, reacts, open = () => true, player = () => null, walkers = () => null }) {
  let people = [];
  const far = (a, p) => hypot(a.x - p.x, a.z - p.z), age = a => +a.npc?.age || 35;
  // 벽 너머는 못 본다. 불은 벽에 붙어 있기도 하므로 끝 2.5 m는 보지 않는다
  function sees(a, p) {
    const d = far(a, p); if (abs((a.y ?? p.y ?? 0) - (p.y ?? a.y ?? 0)) > 6) return false;
    for (let s = 1.5; s < d - 2.5; s += 1.5) if (!open(a.x + (p.x - a.x) * s / d, a.z + (p.z - a.z) * s / d)) return false;
    return true;
  }
  // 장사하는 사람, 줄 선 승객, 길을 건너는 사람, 앉은 사람, 일행을 따라가는 사람, 플레이어와 얘기하는 사람은 전화하지 않는다
  const able = a => !(a.ab || a.kdT > 0 || a.xg || a._crossWalk || a.stall || a.st || a.sit || a.wt > 99 || a._rd || a.hl || a.cmp || a.npc?.guardianUuid || a.talkT > 0 && a.w && a.w === player() || a.ch?.sky);
  function find(p, see, c) {
    // Match the height used by witness and road-patrol before taking the
    // eight nearest candidates. A crowd under a bridge must not hide a
    // witness on it. Other incidents keep the usual line-of-sight test.
    const height = p.y;
    const otherDeck = height != null && (c.kind === 'road' || c.kind === 'fallen') ?
      y => y != null && abs(y - height) >= 2.5 : null;
    const list = [];
    for (const a of people) {
      if (otherDeck?.(a.y) || !able(a) || age(a) < 13 || a.npc?.uuid === p.key || c.tried?.has(a) || !reacts.canCall(a)) continue;
      const d = far(a, p); if (d <= see) list.push([d + reacts.busyness(a), a]);
    }
    const strangers = new Set(); for (const q of walkers()?.near(p, see, c.tried, otherDeck) || []) if (q[1].key !== p.key) { list.push(q); strangers.add(q[1]); }
    list.sort((x, y) => x[0] - y[0]);
    const a = list.slice(0, 8).find(q => sees(q[1], p))?.[1]; if (!a) return null; let job = null;
    if (strangers.has(a)) { (c.tried ||= new Set()).add(a.key); return { key: a.key, name: '', a, ok: () => !!job?.on(), ready: () => !!job?.ready(), phone(on) { if (on) job = a.phone(p, line(c)); else { job?.stop(); job = null; } } }; }
    (c.tried ||= new Set()).add(a);
    return {
      key: a.npc?.uuid, name: a.npc?.displayName || a.npc?.name || '', a,
      ok: () => !!job && people.includes(a) && !a.ab && !(a.kdT > 0) && job.on(), ready: () => !!job?.ready(),
      phone(on) { if (on) job = reacts.phone(a, p, line(c), otherDeck); else { job?.stop(); job = null; } },
    };
  }
  return { sees, find, frame(all) { people = all; witness.watch(find); } };
}
