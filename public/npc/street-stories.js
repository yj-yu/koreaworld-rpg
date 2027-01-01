import { createNeighbors } from './neighbors.js';
import { regionFor } from './regions.js';
import { districtStory } from './district-stories.js';
import { createHouseholds } from './households.js';
import { neighborhoodQuests } from './neighborhood-quests.js';

// Only the local world persists. Both old relationship maps and the new
// milestones share one atomic write and the existing stale-tab guard.
export function streetStories(o,population,dongOf) {
  const memory = createNeighbors(), homes = createHouseholds();
  const quests = neighborhoodQuests(s=>o.ts?.(s));
  let dirty = false, raw, loaded = false;
  const key = 'koop.neighbor-stories.v1';
  function restore() {
    loaded = true;
    try {
      raw = localStorage.getItem(key);
      if (raw && raw.length <= 320000) {
        const data = JSON.parse(raw);
        memory.load(data);
        homes.load(data.homes);
        quests.load(data.quests);
      }
    } catch { /* storage unavailable or malformed */ }
  }
  function flush() {
    if (!dirty || raw === undefined) return;
    try {
      if (localStorage.getItem(key) !== raw) return;
      const next = JSON.stringify({...memory.save(), homes:homes.save(), quests:quests.save()});
      if (next.length > 320000) return;
      localStorage.setItem(key, next);
      raw = next;
      dirty = false;
    } catch { /* keep the session in memory */ }
  }
  function observe(a,b,day) {
    const p = o.cam?.position;
    if (!p || !o.toLL || (p.x-a.x)**2 + (p.z-a.z)**2 > 576 ||
      (p.x-b.x)**2 + (p.z-b.z)**2 > 576) return;
    const ll = o.toLL(a.x,a.z,5);
    const region = districtStory(population?.(),a.x,a.z,day,a.hs0 ^ b.hs0,regionFor(...ll),dongOf,ll);
    if (!region) return;
    if (!loaded) restore();
    const left = a.npc, right = b.npc;
    const source = left.uuid, other = right.uuid;
    const present = () => a.npc === left && b.npc === right && left.uuid === source && right.uuid === other;
    function witness(event) {
      const eye = o.cam?.position;
      if (eye && (eye.x-a.x)**2 + (eye.z-a.z)**2 <= 144 && (eye.x-b.x)**2 + (eye.z-b.z)**2 <= 144 &&
        quests.advance(region,day,source,other,event)) dirty = true;
    }
    return {region,present,witness};
  }
  // An activity reply or a quiet reunion can lead to the same verified
  // walk. Observe it without inventing a conversation or changing affinity.
  function watchWalk(a,b,day) {
    const scene = observe(a,b,day);
    if (scene && quests.stage(scene.region.id) === 3)
      return () => { if (scene.present()) scene.witness('walk'); };
  }
  function prepare(a,b,day,k,canEat=true) {
    const scene = observe(a,b,day);
    if (!scene) return;
    const {region,present,witness} = scene;
    const left = a.npc, right = b.npc;
    const source = left.uuid, other = right.uuid;
    const topic = Math.abs(a.hs0 ^ b.hs0 ^ day) % 4;
    const economy = topic ? globalThis.__game?.econ?.streetChange?.(a.x,a.z) : null;
    const signal = topic === 1 ? {price:economy?.price} :
      topic === 2 ? {jobs:economy?.jobs} : {sales:economy?.sales};
    const job = left.occupation || '';
    const story = memory.meet(source,other,day,region,signal,true);
    if (!story) return;
    if (story.lines[0] === region.opening && job && left.age >= 20) {
      const shift = /운전|기사|배달/.test(job) ? ['오늘 길이 막혀서 한참 돌아왔어요.', '고생했네요. 다음 운행 전까지 좀 쉬어요.']
        : /간호|의사|의료/.test(job) ? ['교대하고 나오니 벌써 이 시간이네요.', '오늘은 끼니 거르지 말아요.']
        : /상인|판매|점원|사장/.test(job) ? [region.name + '에서 장사하면 단골이 참 반가워요.', '다음에 가게에 들를게요.']
        : null;
      if (shift) story.lines = shift;
    }
    // Never turn a quarrel, an apology or a rumour into a proposal.
    const decision = story.action === 'walk' && !story.reconciling && !story.recalledNews &&
      homes.preview(left,right,k,day);
    if (decision) {
      story.lines = decision.lines;
      story.action = null;
    } else if (story.action === 'meal') {
      if (canEat) story.lines = ['싸 온 간식이 있는데 여기서 나눠 먹을래요?', '좋아요. 잠깐 쉬면서 같이 먹어요.'];
      else story.action = null;
    }
    let completed = false, served = false;
    function complete() {
      if (completed || !present() || !memory.meet(source,other,day,region,signal)) return;
      completed = dirty = true;
      homes.complete(left,right,k,day,false,!!decision);
      witness(story.quest ? 'lead' : 'talk');
    }
    function mealDone() {
      if (!completed || served || story.action !== 'meal' || !present()) return;
      served = dirty = true;
      homes.complete(left,right,k,day,true,false);
      witness('meal');
    }
    function walked() {
      if (completed && present()) witness('walk');
    }
    return {...story,complete,mealDone,walked};
  }
  function friendship(a,b,day) {
    if (!loaded) restore();
    return memory.friendship(a,b,day);
  }
  return {prepare,watchWalk,flush,reset:flush,friendship};
}
