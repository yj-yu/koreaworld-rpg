// Labour units, quality grades and costs are game abstractions. The
// practice budget is separate from the wallet and does not award money.
export const jobs = {
  open:{ name:'가지 사이로 빛 들이기', cost:1,
    effect:'햇빛이 잘 들어 고운 과일이 하나 늘어요.' },
  renew:{ name:'묵은 가지 갱신', cost:1,
    effect:'올해는 하나 덜 열리고 이듬해 나무 힘이 한 칸 늘어요.' },
  inspect:{ name:'나무 살피기', cost:0,
    effect:'비용을 아껴요.' },
  frost:{ name:'서리 대비', cost:2,
    effect:'늦서리로 잃을 열매 두 개를 지켜요.' },
  pollinate:{ name:'꽃가루받이 돕기', cost:1,
    effect:'비 오는 봄에 열매 두 개를 지켜요.' },
  thin:{ name:'어린 열매 솎기', cost:1,
    effect:'열매 하나를 덜어 고운 과일을 두 개 늘리고 다음 해를 준비해요.' },
  irrigate:{ name:'물 공급 늘리기', cost:2,
    effect:'가뭄에 잃을 열매 두 개를 지켜요.' },
  shade:{ name:'햇볕 가리기', cost:1,
    effect:'강한 햇볕에 과일 두 개가 상하는 걸 막아요.' },
  bag:{ name:'과일 봉지 씌우기', cost:2,
    effect:'껍질이 상해 등급이 떨어질 과일 세 개를 지켜요.' },
  support:{ name:'가지 받치기', cost:2,
    effect:'바람에 떨어질 과일 세 개를 지켜요.' },
  net:{ name:'새 그물 치기', cost:1,
    effect:'새에게 잃을 과일 두 개를 지켜요.' },
  sort:{ name:'빗물 털고 선별하기', cost:1,
    effect:'비에 등급이 떨어질 과일 두 개를 지켜요.' },
};

export const stages = [
  '겨울 가지 관리',
  '봄꽃 돌보기',
  '여름 열매 관리',
  '수확 준비',
];

export function choices(plan,step) {
  switch (step) {
    case 0: return ['open','renew','inspect'];
    case 1: return [
      ...(plan.spring === 'chill' ? ['frost'] : []),
      ...(plan.spring === 'rain' ? ['pollinate'] : []),
      'thin','inspect',
    ];
    case 2: return [{ dry:'irrigate', sun:'shade', marks:'bag' }[plan.summer],'inspect'];
    case 3: return [{ gust:'support', birds:'net', rainy:'sort' }[plan.autumn],'inspect'];
    default: return [];
  }
}

export function initial(vigour=2, budget=6) {
  return { count:9+vigour, grade:4, vigour, budget, work:[] };
}

export function tend(plan,state,key) {
  const step = state.work.length;
  if (!choices(plan,step).includes(key)) return null;
  const price = jobs[key].cost;
  if (price > state.budget) return null;
  let { count, grade } = state;
  if (key === 'open') grade++;
  if (key === 'renew') count--;
  if (step === 1) {
    if (plan.spring === 'chill' && key !== 'frost') count -= 2;
    if (plan.spring === 'rain' && key !== 'pollinate') count -= 2;
    if (key === 'thin') {
      count--;
      grade += 2;
    }
  }
  if (step === 2) {
    if (plan.summer === 'dry' && key !== 'irrigate') count -= 2;
    if (plan.summer === 'marks' && key !== 'bag') grade -= 3;
    if (plan.summer === 'sun' && key !== 'shade') grade -= 2;
  }
  if (step === 3) {
    if (plan.autumn === 'gust' && key !== 'support') count -= 3;
    if (plan.autumn === 'birds' && key !== 'net') count -= 2;
    if (plan.autumn === 'rainy' && key !== 'sort') grade -= 2;
  }
  count = Math.max(0,count);
  grade = Math.max(0,Math.min(count,grade));
  return { ...state, count, grade, budget:state.budget-price, work:[...state.work,key] };
}

// Pruning renews fruiting wood. Relative to a balanced crop, retaining a
// heavy load can lower the next year's yield. Weather losses close to
// harvest do not undo that investment in fruit earlier in the season.
export function nextVigour(state) {
  const renewal = Number(state.work.includes('renew'));
  const careful = state.work.includes('thin');
  const change = careful ? 1 : state.vigour >= 2 ? -1 : 0;
  return Math.min(4,state.vigour + renewal + change);
}
