// Local story households. They never change census membership, home coordinates
// or the server timetable. Only a completed meal can create an acquaintance here.
const candidates = 64, couples = 48;
const plans = [
  ['market', '저녁 장은 내가 봐 올게요. 집에 뭐가 모자라요?', '두부 한 모만 부탁해요. 밥은 내가 지을게요.'],
  ['kitchen', '오늘은 내가 저녁을 차릴게요. 같이 먹어요.', '좋아요. 설거지는 내 차례예요.'],
  ['walk', '저녁 먹고 둘이 동네 한 바퀴 돌까요?', '좋아요. 빨래만 걷고 같이 나가요.']
];
const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 128;
const knownDay = d => Number.isSafeInteger(d) && Math.abs(d) <= 1e8;
const keyFor = (a,b) => JSON.stringify(a < b ? [a,b] : [b,a]);
const available = n => validId(n?.uuid) && Number.isInteger(n.age) && n.age >= 20 &&
  !n.syntheticChildCompanion && !n.sim?.nsim && !n.sim?.spouse_id && !n.spouse_id &&
  n.family_type !== '부부 가구' &&
  (!n.marital_status || ['미혼','사별','이혼'].includes(n.marital_status));

function eligible(a,b,k) {
  if ((k !== 'nb' && k !== 'cow') || !available(a) || !available(b) || a.uuid === b.uuid) return false;
  const x = a.sim || {}, y = b.sim || {};
  if ((x.pop || '') !== (y.pop || '')) return false;
  if (x.household_id > 0 && x.household_id === y.household_id) return false;
  // Sample households use consecutive pairs of replicas of the same agent.
  if (x.agent != null && x.agent === y.agent && (x.replica >> 1) === (y.replica >> 1)) return false;
  const lineage = n => [n.npc_id ?? (n.sim?.pop === 'census' ? n.sim.agent : null),n.sim?.mother_id,n.sim?.father_id];
  const theirs = lineage(b);
  return !lineage(a).some(id => id != null && id !== 0 && theirs.includes(id));
}

// A shared meal on two days opens a conversation about dating. Marriage
// requires another two meal days together and a week as a couple. These are
// game pacing choices, not a population model or an estimate of marriage rates.
export function createHouseholds() {
  const friends = new Map(), pairs = new Map(), partner = new Map();
  function link(key,row) {
    pairs.set(key,row);
    partner.set(row.a,key);
    partner.set(row.b,key);
  }
  function lookup(a,b,k,day) {
    if (!knownDay(day) || !eligible(a,b,k)) return null;
    const key = keyFor(a.uuid,b.uuid);
    const x = partner.get(a.uuid), y = partner.get(b.uuid);
    if ((x && x !== key) || (y && y !== key)) return null;
    return {key, row:pairs.get(key) || friends.get(key)};
  }
  function preview(a,b,k,day) {
    const row = lookup(a,b,k,day)?.row;
    if (!row || day <= row.last) return null;
    if (row.formed != null) {
      if (row.planDay === row.last) return null;
      const [,ask,answer] = plans[(row.plan+1) % plans.length];
      return {stage:'family', lines:[ask,answer]};
    }
    if (row.meals < 2) return null;
    if (row.since == null) {
      if (pairs.size >= couples) return null;
      return {stage:'dating', lines:['같이 밥 먹는 시간이 자꾸 기다려져요. 우리 사귀어 볼까요?',
        '나도 같은 마음이에요. 다음엔 데이트해요.']};
    }
    if (day-row.since < 7) return null;
    return {stage:'family', lines:['당신과 가족이 되고 싶어요. 우리 결혼할까요?',
      '나도 그러고 싶어요. 우리 집에 필요한 것부터 같이 장 보러 가요.']};
  }
  function complete(a,b,k,day,ateTogether = false,allowDialogue = true) {
    const match = lookup(a,b,k,day);
    if (!match || (match.row && day < match.row.last)) return null;
    const {key} = match;
    let row = match.row;
    if (!row) {
      if (ateTogether !== true) return null;
      const [left,right] = JSON.parse(key);
      row = {a:left,b:right,last:day,meals:0};
    }
    // The caller can retain a scheduled conversation or a meal invitation.
    // In that case never accept a proposal the pair did not actually discuss.
    const decision = allowDialogue && preview(a,b,k,day);
    if (decision?.stage === 'dating') {
      row.since = day;
      row.meals = 0;
      delete row.ate;
      link(key,row);
      for (const [id,prior] of friends) {
        if (partner.has(prior.a) || partner.has(prior.b)) friends.delete(id);
      }
    } else if (decision?.stage === 'family') {
      if (row.formed == null) {
        row.formed = day;
        row.plan = 0;
      } else row.plan = (row.plan+1) % plans.length;
      row.planDay = day;
    }
    row.last = day;
    // A conversation and the meal it led to may finish in separate callbacks.
    if (ateTogether === true && row.ate !== day && row.since !== day && row.formed == null) {
      row.ate = day;
      row.meals = Math.min(2,row.meals+1);
    }
    if (row.since == null) {
      friends.delete(key);
      friends.set(key,row);
      if (friends.size > candidates) friends.delete(friends.keys().next().value);
    }
    return row.formed != null ? 'family' : row.since != null ? 'dating' : 'friends';
  }
  function household(uuid) {
    const row = pairs.get(partner.get(uuid));
    if (row?.formed == null) return null;
    return {members:[row.a,row.b], formed:row.formed, plan:plans[row.plan][0]};
  }
  function save() {
    const copy = map => Array.from(map.values(), row => ({...row}));
    return {version:1, friends:copy(friends), couples:copy(pairs)};
  }
  function load(snapshot) {
    friends.clear(); pairs.clear(); partner.clear();
    if (snapshot?.version !== 1) return;
    function read(list,limit,committed) {
      if (!Array.isArray(list)) return;
      for (const saved of list.slice(-limit)) {
        if (!saved) continue;
        const {a,b,last,meals,ate,since,formed,plan,planDay} = saved;
        if (!validId(a) || !validId(b) || a >= b || partner.has(a) || partner.has(b) ||
            !knownDay(last) || !Number.isInteger(meals) || meals < 0 || meals > 2 ||
            (meals ? !knownDay(ate) || ate > last : ate != null)) continue;
        const key = keyFor(a,b), row = {a,b,last,meals};
        if (meals) row.ate = ate;
        if (!committed) {
          if (meals && since == null && formed == null) friends.set(key,row);
          continue;
        }
        if (!knownDay(since) || since > last || (meals && ate <= since)) continue;
        row.since = since;
        if (formed != null) {
          if (!knownDay(formed) || formed-since < 7 || meals !== 2 || ate >= formed ||
              !knownDay(planDay) || planDay < formed || planDay > last ||
              !Number.isInteger(plan) || plan < 0 || plan >= plans.length) continue;
          Object.assign(row,{formed,plan,planDay});
        }
        link(key,row);
      }
    }
    read(snapshot.couples,couples,true);
    read(snapshot.friends,candidates,false);
  }
  return {preview,complete,household,save,load};
}