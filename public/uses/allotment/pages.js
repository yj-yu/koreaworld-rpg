import { element, select, tr } from '../../journey/directory-controls.js';
import { crops, weather } from './seasons.js';
import { actions, available, full, capacity, report } from './harvest.js';

export function date(day) {
  // The field calendar is a non-leap year with 1 January at zero.
  const d = new Date(Date.UTC(2025, 0, 1 + day % 365));
  return (d.getUTCMonth() + 1) + '/' + d.getUTCDate();
}

const names = {
  each:'수확별 최소량', total:'전체 꾸러미', perfect:'온전한 수확 횟수',
  reserve:'남길 물', spare:'남길 자재',
};

function forecast(event) {
  const amount = weather[event].water;
  return tr(weather[event].name) + ' (' + (amount > 0 ? '+' : '') + amount + ')';
}

function supplies(water, kit) {
  return tr('물통') + ' ' + water + '/' + capacity + ' / ' + tr('자재') + ' ' + kit;
}

export function bedLabel(day, i) {
  return (i + 1) + '. ' + tr(crops[day.crops[i]].name);
}

function details(parent, title) {
  const item = element('details', parent);
  element('summary', item, title);
  return item;
}

function protections(parent, name) {
  const plant = crops[name];
  const flags = [];
  if (plant.hardy) flags.push(tr('가뭄에 강해요.'));
  if (plant.root) flags.push(tr('물이 넘치면 두 꾸러미를 잃어요.'));
  if (plant.tender) flags.push(tr('벌레 피해로 두 꾸러미를 잃어요.'));
  if (plant.tall) flags.push(tr('강풍에 쓰러지면 두 꾸러미를 잃어요.'));
  element('small', parent, flags.join(' '));
}

export function guide(parent, game) {
  const help = details(parent, tr('작업 방법과 날씨표'));
  element('p', help, tr('각 줄에 할 일을 하나씩 정해요. 날짜 옆 숫자는 날씨로 변하는 흙의 물이에요.'));
  element('p', help, tr('물 주기는 물통 한 칸을 써서 흙의 물을 두 칸 채워요. 물 빼기는 두 칸을 덜어 내요.'));
  element('p', help, tr('작업 뒤 날씨가 바뀌어요. 흙의 물이 한 칸 미만이거나 네 칸을 넘으면 수확이 줄어요.'));
  element('p', help, tr('가랑비는 물통 한 칸, 소나기는 두 칸을 채워요. 새로 받은 물은 다음 차례부터 써요.'));
  element('p', help, tr('벌레 잡기, 바람 막기, 보온하기는 그날만 효과가 있어요.'));
  element('p', help, tr('자재 하나로 만든 시설은 다음 철까지 남아요.'));
  for (const [key, line] of [
    ['drain','물이 세 칸을 넘지 않아요.'],
    ['mulch','건조한 날 물을 한 칸 덜 잃어요.'],
    ['pole','강풍에 쓰러지지 않아요.'],
    ['cover','벌레와 추위를 막아요.'],
  ]) element('small', help, tr(actions[key].name) + ' / ' + tr(line));
  for (const [i, day] of game.days.entries()) {
    const row = element('div', help, null, 'md-bar');
    element(i === game.turn ? 'strong' : 'span', row, date(day.day) + (day.harvest ? ' ' + tr('수확') : ''));
    element('span', row, forecast(day.event));
  }
}

function lossText(losses) {
  return losses.map(l => tr(l.reason) + ' -' + l.count).join(', ');
}

export function bedControl(parent, game, i, update) {
  const bed = game.beds[i];
  const day = game.days[game.turn];
  const card = element('article', parent);
  const head = element('div', card, null, 'md-bar');
  element('strong', head, bedLabel(day, i));
  element('span', head, tr('흙의 물') + ' ' + bed.moisture + '/4');
  protections(card, day.crops[i]);
  if (bed.gear.length) element('small', card, tr('설치 완료') + ' / ' + bed.gear.map(k => tr(actions[k].name)).join(', '));
  const keys = available(bed, day.crops[i], day.event);
  const field = select(card, keys.map(k => {
    const cost = actions[k].kit ? tr('자재') : actions[k].water ? tr('물통') : '';
    return [k, tr(actions[k].name) + (cost ? ' (' + cost + ' -1)' : '')];
  }));
  field.className = 'md-search md-switch';
  field.setAttribute('aria-label', bedLabel(day, i));
  field.onchange = update;
  const next = element('small', card);
  function show(result) {
    if (!result || result.error) {
      next.textContent = '';
      return;
    }
    const after = result.beds[i];
    const amount = tr('꾸러미') + ' ' + after.remaining + '/' + full;
    const soil = tr('흙의 물') + ' ' + after.moisture + '/4';
    const damage = lossText(result.losses[i]);
    next.textContent = [tr('예상'), soil, amount, damage].filter(Boolean).join(' / ');
  }
  return { field, show };
}

export function turnLine(game) {
  const day = game.days[game.turn];
  return [date(day.day), forecast(day.event), supplies(game.water, game.kit),
    day.harvest ? tr('오늘 수확') : ''].filter(Boolean).join(' / ');
}

export function afterLine(result) {
  return result?.error || (result ? tr('작업 뒤') + ' / ' + supplies(result.water, result.kit) : '');
}

export function journal(parent, game) {
  if (!game.history.length) return;
  const log = details(parent, tr('밭일 일지'));
  for (const [turn, item] of game.history.entries()) {
    const day = game.days[turn];
    const card = element('article', log);
    element('strong', card, date(day.day) + ' / ' + forecast(day.event));
    for (const [i, key] of item.choices.entries()) {
      element('div', card, [bedLabel(day,i), tr(actions[key].name), lossText(item.losses[i])].filter(Boolean).join(' / '));
    }
    element('small', card, supplies(item.water, item.kit));
  }
}

export function totals(parent, game) {
  const { done, criteria } = report(game);
  const goals = element('article', parent);
  element('strong', goals, tr('부탁받은 수량'));
  for (const { key, need, have, met } of criteria) {
    const row = element('div', goals, null, 'md-bar');
    element('span', row, tr(names[key]));
    const count = have + ' / ' + need;
    element('b', row, done ? count + ' ' + (met ? tr('충족') : tr('부족')) : count);
  }
  if (game.produce.length) {
    const basket = element('article', parent);
    element('strong', basket, tr('수확 바구니'));
    for (const { crop, count } of game.produce) {
      const row = element('div', basket, null, 'md-bar');
      element('span', row, tr(crops[crop].name));
      element('b', row, count + ' / ' + full);
    }
  }
}
