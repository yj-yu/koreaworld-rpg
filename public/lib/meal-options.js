// 같은 업종 안에서도 간판에 쓰인 음식이 다르다. 영업시간과 출입 규칙은 업종 그대로 두고,
// 주문과 벽 메뉴판, 자동생활이 같은 대표 메뉴를 쓴다. 실제 점포의 메뉴와 가격은 미확인.
const menuRules = new WeakMap();
export function mealBoard(J, k, name) {
  const base = J?.board?.[k], choices = J?.specialties?.[k];
  if (!base || !name || !Array.isArray(choices)) return base;
  let rules = menuRules.get(choices);
  if (!rules) {
    // 음식이 하나도 적혀 있지 않은 간판은 한 번만 살피면 된다.
    rules = {
      any: new RegExp(choices.map(r => r.match).join('|')),
      list: choices.map(r => ({ re: new RegExp(r.match), board: r.items })),
    };
    menuRules.set(choices, rules);
  }
  const sign = name.replace(/\s+/g, '');
  if (rules.any.test(sign)) for (const r of rules.list) if (r.re.test(sign)) return r.board;
  return base;
}
export const mealPrice = (n, ratio = 1) => ratio === 1 || !(n > 0) ? n : Math.max(500, Math.round(n * ratio / 100) * 100);

// Manual receipts and autonomous orders should agree on what counts as a
// meal. A side dish cannot stand in for its main course on a tight budget.
export function isMeal(kind, name) {
  if (!name) return false;
  switch (kind) {
    case 'ramen': return name === '즉석 라면';
    case 'street': return name === '떡볶이';
    case 'pc': return name === '컵라면과 음료';
    case 'conv': return /김밥|컵라면|도시락|샌드위치/.test(name);
    case 'bakery': return /소보로빵|단팥빵|샌드위치/.test(name);
    case 'food': case 'chicken': case 'noodle': case 'meat': case 'burger': case 'snack':
      return !(kind === 'meat' && name === '된장찌개') && !/^(공깃밥|콜라|감자튀김|소주|생맥주)/.test(name);
    default: return false;
  }
}
