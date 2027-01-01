// Source: the game's baked MOIS 3045247 district menu estimates. Keep
// these names available in English even before the UI dictionary loads.
// Receipt, tickets, service times and coupons are invented for this shift.
import {MENUS, BROTH} from '../../../fivedays/meals-data.js';
import {townName} from '../towns.js';
import {fmt, int, pick, step} from './kit.js';
import {supplier} from './provisions.js';

const names = {
  김치찌개: 'Kimchi stew', 칼국수: 'Knife-cut noodle soup', 된장찌개: 'Soybean paste stew',
  잔치국수: 'Banquet noodles', 청국장: 'Fermented soybean stew', 갈비탕: 'Short rib soup',
  추어탕: 'Loach soup', 순대국밥: 'Sundae gukbap', 순두부찌개: 'Soft tofu stew',
  우동: 'Udon', 돼지국밥: 'Pork and rice soup', 수제비: 'Hand-torn noodle soup',
  콩나물국밥: 'Bean sprout soup with rice', 삼계탕: 'Ginseng chicken soup',
  손칼국수: 'Hand-cut noodle soup', 바지락칼국수: 'Clam noodle soup', 만둣국: 'Dumpling soup',
  동태찌개: 'Spicy pollock stew', 국수: 'Noodles', 선지해장국: 'Ox blood soup',
  뼈해장국: 'Pork backbone soup', 설렁탕: 'Seolleongtang', 곰탕: 'Beef broth soup',
  팥칼국수: 'Red bean noodle soup', 멸치국수: 'Anchovy broth noodles', 동태탕: 'Pollock soup',
  장어탕: 'Eel soup', 들깨칼국수: 'Perilla noodle soup', 콩나물해장국: 'Bean sprout soup',
  고기국수: 'Pork noodles', 전복죽: 'Abalone porridge', 황태국: 'Dried pollock soup',
};

function pairings(id) {
  const menu = MENUS[id] || [];
  const pairs = [];
  for (let i = 0; i < menu.length; i += 2) {
    const a = menu[i];
    if (!names[a] || !BROTH[a]) continue;
    for (let j = i + 2; j < menu.length; j += 2) {
      const b = menu[j];
      if (!names[b] || !BROTH[b] || BROTH[a] === BROTH[b]) continue;
      const x = menu[i + 1], y = menu[j + 1];
      if (x !== y) pairs.push(x < y ? [a, x, b, y] : [b, y, a, x]);
    }
  }
  return pairs;
}

export function build(context) {
  const {en, random} = context;
  const id = supplier(context, pairings);
  if (!id) return [];
  const [low, x, high, y] = pick(pairings(id), random);
  const town = townName(id, en);
  const host = townName(context.cityId, en);
  const say = (ko, english) => en ? english : ko;
  const a = say(low, names[low]), b = say(high, names[high]);
  const money = n => say(`${fmt(n)}원`, `₩${fmt(n)}`);
  const qtyA = int(4, 10, random), qtyB = int(4, 10, random);
  const bowls = qtyA + qtyB, total = qtyA * x + qtyB * y;
  const receipt = step(
    say(`모의 식당은 ${host}에서 열어요. ${town} 장터의 추정 메뉴를 써요.\nA ${a} ${money(x)} / B ${b} ${money(y)}\n${bowls}그릇이 ${money(total)}이면 B는 몇 그릇일까요?`,
        `Host ${host} / Estimated market menu from ${town}.\nA ${a} ${money(x)} / B ${b} ${money(y)}\nFor ${bowls} bowls totaling ${money(total)}, how many are B?`),
    String(qtyB), [String(qtyB - 1), String(qtyB + 1)],
    say(`모두 A라면 ${money(bowls * x)}이에요. 차액 ${money(total - bowls * x)}을 한 그릇당 차이 ${money(y - x)}으로 나눠요.`,
        `All A would cost ${money(bowls * x)}. Divide the extra ${money(total - bowls * x)} by ${money(y - x)} per swap.`));

  const labels = {
    clear: say('맑은 국물', 'clear broth'), red: say('붉은 국물', 'red broth'),
    white: say('흰 국물', 'white broth'), brown: say('갈색 국물', 'brown broth'),
    porridge: say('죽', 'porridge'),
  };
  const left = labels[BROTH[low]], right = labels[BROTH[high]];
  const trays = int(2, Math.min(qtyA, Math.floor(qtyB / 2)), random);
  const restA = qtyA - trays, restB = qtyB - 2 * trays;
  const labelsFor = (m, n) => `${left} × ${m} / ${right} × ${n}`;
  const kitchen = step(
    say(`조리표는 A ${a}(${left}) ${qtyA}개, B ${b}(${right}) ${qtyB}개예요. A 하나와 B 둘씩 담은 쟁반 ${trays}개를 보냈어요. 남은 표는?`,
        `Kitchen tickets for A ${a} (${left}) × ${qtyA}, B ${b} (${right}) × ${qtyB}. Each tray takes one A and two B. Which tickets remain after ${trays} trays?`),
    labelsFor(restA, restB), [labelsFor(restA, restB + trays), labelsFor(restA + trays, restB)],
    say(`A 표 ${trays}개와 B 표 ${2 * trays}개를 빼고 메뉴 분류별로 모아요.`,
        `Remove ${trays} A tickets and ${2 * trays} B tickets, then sort by menu category.`));

  const timeA = int(2, 5, random), timeB = int(2, 5, random);
  const large = int(3, 5, random), small = 2;
  const finish = (capA, capB) => Math.max(timeA * Math.ceil(qtyA / capA), timeB * Math.ceil(qtyB / capB));
  const assignA = finish(large, small), assignB = finish(small, large);
  const options = [say('A에 큰 솥', 'Large pot for A'), say('B에 큰 솥', 'Large pot for B'), say('둘 다 같음', 'Same finish time')];
  const best = assignA === assignB ? 2 : assignA < assignB ? 0 : 1;
  const next = step(
    say(`다음 주문도 A ${qtyA}개, B ${qtyB}개예요. 솥을 덜 채워도 한 번에 A는 ${timeA}분, B는 ${timeB}분이 걸려요. ${large}인분 솥과 2인분 솥을 하나씩 맡아 동시에 시작해요. 어느 배정이 먼저 끝날까요?`,
        `Repeat A × ${qtyA} and B × ${qtyB}. Even a partial batch takes ${timeA} min for A or ${timeB} for B. Start together with one fixed pot each, capacities ${large} and 2. Which assignment finishes sooner?`),
    options[best], options.filter((_, i) => i !== best),
    say(`나머지도 한 번 끓여야 해요. 늦게 끝나는 쪽을 보면 큰 솥이 A일 때 ${assignA}분, B일 때 ${assignB}분이에요.`,
        `Even a partial batch takes a full cycle. The slower pot finishes in ${assignA} min with A in the large pot or ${assignB} min with B in it.`));

  const coupons = int(2, Math.min(qtyA, qtyB), random);
  const credit = Math.floor((x + y) / 2);
  const saving = coupons * credit;
  const till = step(
    say(`A ${money(x)} × ${qtyA}, B ${money(y)} × ${qtyB}, 총 ${money(total)}이에요. ${money(credit)} 식권 ${coupons}장을 그릇당 한 장씩 쓰고 잔액은 사라져요. 최소 현금 결제액은?`,
        `A ${money(x)} × ${qtyA}, B ${money(y)} × ${qtyB}, total ${money(total)}. Use ${money(credit)} vouchers, ${coupons} in all, one per bowl. Unused credit expires. Least cash needed?`),
    money(total - saving), [money(total - coupons * x), money(total - (coupons - 1) * credit - x)],
    say(`식권보다 비싼 B에 모두 써야 ${money(saving)}을 온전히 아껴요.`,
        `Spend all vouchers on B, which costs more than a voucher, to use the full ${money(saving)}.`));
  return [receipt, kitchen, next, till];
}
