import { observeCountyLife } from './county-life-events.js';

// One compact itinerary per district. Keep completed stamps even when an
// unfinished pair has left the crowd. No stored positions or display names.
const valid = s => typeof s === 'string' && s.length > 0 && s.length <= 128;
export function neighborhoodQuests(notify) {
  const rows = new Map();
  function advance(region,day,a,b,event) {
    if (!valid(region?.id) || !Number.isSafeInteger(day) || !valid(a) || !valid(b) || a === b) return;
    const id = region.id, name = region.name;
    const old = rows.get(id);
    if (old && day < old.day) return;
    // The original stamp remains a prerequisite, not a second payout.
    // Only subsequent witnessed events feed the optional revisit journal.
    if (old?.stage === 4) { observeCountyLife(region,day,a,b,event); return; }
    function record(stage,message) {
      if (!old && rows.size >= 256) return;
      const row = stage === 1 ? {stage,day,a,b} : {stage,day};
      rows.set(id,row);
      notify?.(message);
      return stage;
    }
    if (!old || (old.stage === 1 && old.day !== day)) {
      if (event === 'lead')
        return record(1, `${name} 동네 소식 듣기 1/2. 오늘 이 동네에서 다른 두 사람의 대화도 들어 보세요.`);
    } else if (old.stage === 1) {
      if ((event === 'talk' || event === 'lead') && a !== old.a && b !== old.a && a !== old.b && b !== old.b)
        return record(2, `${name} 동네 소식 듣기 완료. 다음에는 두 이웃이 함께 먹는 모습을 끝까지 지켜보세요.`);
    } else if (old.stage === 2 && event === 'meal') {
      return record(3, `${name} 한 끼 나누기 완료. 함께 걷는 두 이웃이 5미터를 갈 때까지 지켜보세요.`);
    } else if (old.stage === 3 && event === 'walk') {
      return record(4, `${name} 이웃 산책 완료! 동네 생활 도장을 받았어요.`);
    }
  }
  function load(data) {
    rows.clear();
    if (!Array.isArray(data)) return;
    for (const item of data.slice(0,256)) {
      if (!Array.isArray(item)) continue;
      const [id,q] = item;
      if (!valid(id) || !Number.isSafeInteger(q?.day) || ![1,2,3,4].includes(q.stage)) continue;
      const {stage,day,a,b} = q;
      if (stage === 1 && (!valid(a) || !valid(b) || a === b)) continue;
      rows.set(id,stage === 1 ? {stage,day,a,b} : {stage,day});
    }
  }
  return {advance,load,save:()=>Array.from(rows,([id,q])=>[id,{...q}]),
    stage: id => rows.get(id)?.stage || 0};
}