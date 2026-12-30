import { createNeighbors } from './neighbors.js';
import { regionFor } from './regions.js';

// A listening quest lasts until midnight or a change of world. No extra
// polling, global population index or player position in persistent data.
export function streetStories(o) {
  const memory = createNeighbors();
  let task, finished, dirty = false, raw;
  const key = 'koop.neighbor-stories.v1';
  let loaded = false;
  function restore() {
    loaded = true;
    try {
      raw = localStorage.getItem(key);
      if (raw && raw.length <= 160000) memory.load(JSON.parse(raw));
    } catch { /* storage unavailable or malformed */ }
  }
  function flush() {
    if (!dirty || raw === undefined) return;
    try {
      if (localStorage.getItem(key) !== raw) return;
      const next = JSON.stringify(memory.save());
      localStorage.setItem(key, next);
      raw = next;
      dirty = false;
    } catch { /* keep the session in memory */ }
  }
  function prepare(a,b,day) {
    const p = o.cam?.position;
    if (!p || !o.toLL || (p.x-a.x)**2 + (p.z-a.z)**2 > 576 ||
      (p.x-b.x)**2 + (p.z-b.z)**2 > 576) return;
    const region = regionFor(...o.toLL(a.x,a.z,5));
    if (!region) return;
    if (!loaded) restore();
    const source = a.npc.uuid, other = b.npc.uuid;
    // Different pairs overhear different topics on the same street.
    const topic = (Math.abs(a.hs0 ^ b.hs0 ^ day) % 4);
    const economy = topic ? globalThis.__game?.econ?.streetChange?.(a.x,a.z) : null;
    const signal = topic === 1 ? {price:economy?.price} :
      topic === 2 ? {jobs:economy?.jobs} : {sales:economy?.sales};
    const job = a.npc.occupation || '';
    const story = memory.meet(source,other,day,region,signal,true);
    if (!story) return;
    if (story.lines[0] === region.opening && job && a.npc.age >= 20) {
      const shift = /운전|기사|배달/.test(job) ? ['오늘 길이 막혀서 한참 돌아왔어요.', '고생했네요. 다음 운행 전까지 좀 쉬어요.']
        : /간호|의사|의료/.test(job) ? ['교대하고 나오니 벌써 이 시간이네요.', '오늘은 끼니 거르지 말아요.']
        : /상인|판매|점원|사장/.test(job) ? [region.name + '에서 장사하면 단골이 참 반가워요.', '다음에 가게에 들를게요.']
        : null;
      if (shift) story.lines = shift;
    }
    function complete() {
      if (!memory.meet(source,other,day,region,signal)) return;
      dirty = true;
      if (![a,b].every(q => (p.x-q.x)**2 + (p.z-q.z)**2 <= 12**2)) return;
      if (task && task.day === day && task.region === region.id) {
        if (![source,other].some(id => id === task.source || id === task.other)) {
          finished = day;
          task = null;
          o.ts?.(region.name + ' 동네 소식 듣기 완료. 두 번째 이야기를 들었어요.');
        }
      } else if (story.quest && finished !== day) {
        task = {day,source,other,region:region.id};
        o.ts?.(region.name + ' 동네 소식 듣기 1/2. 오늘 이 동네에서 다른 두 사람의 대화도 들어 보세요.');
      }
    }
    return {...story, complete};
  }
  return {prepare, flush, reset() { task = null; }};
}
