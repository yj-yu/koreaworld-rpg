import { plan, priorities, shortlist, targets } from './planner.js';
import { clock } from './nights.js';
import { labels } from './copy.js';

const strings = {
  heading: ['길 비교하기', 'Compare routes'],
  how: ['목적지를 고르세요. 최대 네 구간을 비교하고 한 번에 한 수만 진행해요.',
    'Choose a destination. Compare up to four legs and play one move at a time.'],
  pause: ['출발 전 휴식이나 준비 포함', 'Allow one break or purchase before leaving'],
  noTaxi: ['택시 제외', 'Exclude taxis'],
  noWalk: ['도보 제외', 'Exclude walking'],
  noSpending: ['무료 이동만', 'Free trips only'],
  quick: ['빠른 도착', 'Earliest arrival'],
  cheap: ['적은 비용', 'Lowest cost'],
  easy: ['짧은 걷기', 'Least walking'],
  fresh: ['체력 보존', 'Most energy left'],
  searching: ['가는 길을 찾고 있어요.', 'Looking for routes.'],
  empty: ['조건에 맞는 짧은 길이 없어요. 조건을 바꾸거나 다른 곳에 들러 보세요.',
    'No short route fits. Change a filter or try an intermediate stop.'],
  found: ['과제를 마치고 집에 도착할 수 있어요.', 'These trips also meet the challenge.'],
  partial: ['귀가는 가능하지만 과제가 남아요. 이웃 부탁은 직접 맡으세요.',
    'You can get home but the challenge stays unfinished. Accept errands yourself.'],
  preview: ['선택한 곳까지 예상한 결과예요.', 'Projected results at the chosen stop.'],
  different: ['조건 바꾸기', 'Change filters'],
  inspect: ['구간 확인', 'Inspect legs'],
  list: ['다른 길 보기', 'Other routes'],
  first: ['첫 수 진행', 'Play first move'],
  count: ['구간 수', 'Legs'],
  caution: ['같은 곳을 두 번 지나지 않아요. 각 정류장에서 다음 차만 비교해요.',
    'Routes avoid repeat visits and use the next service at each stop.'],
  failed: ['비교를 다시 시도해 주세요.', 'Please retry the comparison.']
};

export function compareRoutes({ english, state, draw, board, play, active }) {
  const { tr, w, place, title, details, duration, money } = labels(english);
  const t = key => tr(strings[key]);
  const filters = { noTaxi: false, noWalk: false, noSpending: false, pause: false };
  let order = 'quick', destination = 'home', results, serial = 0;
  const join = parts => parts.join(' / ');

  function menu() {
    draw(card => {
      card(false, t('heading'), t('how'), [[w('continue'), board]]);
      card(false, t('different'), t('caution'), Object.keys(filters).map(key =>
        [(filters[key] ? '✓ ' : '') + t(key), () => {
          filters[key] = !filters[key];
          menu();
        }]));
      const choices = targets(state).map(id => [place(id), () => find(id)]);
      card(false, place(state.at), clock(state.minute), choices);
    });
  }

  async function find(id) {
    destination = id;
    const request = ++serial;
    const stop = callback => () => { ++serial; callback(); };
    draw(card => {
      card(false, place(id), t('searching'), [
        [w('continue'), stop(board)], [t('different'), stop(menu)]
      ]);
    });
    const current = () => request === serial && active();
    try {
      const matches = await plan(state, id, filters, { active: current });
      if (!current() || !matches) return;
      results = matches;
      list();
    } catch {
      if (current()) draw(card => {
        card(false, t('failed'), place(id), [[t('different'), menu], [w('continue'), board]]);
      });
    }
  }

  function summary(path) {
    const end = path.state;
    return join([
      clock(end.minute), money(state.cash - end.cash),
      w('energy') + ' ' + end.energy,
      w('walk') + ' ' + duration(end.walked - state.walked),
      t('count') + ' ' + path.legs
    ]);
  }

  function list() {
    draw(card => {
      const paths = shortlist(results, order);
      const ok = results.success.length > 0;
      const note = !paths.length ? 'empty' : destination !== 'home' ? 'preview' : ok ? 'found' : 'partial';
      card(false, place(state.at) + ' → ' + place(destination), t(note), [
        [t('different'), menu], [w('continue'), board]
      ]);
      if (!paths.length) return;
      card(false, t(order), t('caution'), Object.keys(priorities)
        .filter(k => k !== order).map(key => [t(key), () => { order = key; list(); }]));
      for (const path of paths) {
        card(ok, title(path.actions[0]), summary(path), [[t('inspect'), () => inspect(path)]]);
      }
    });
  }

  function inspect(path) {
    draw(card => {
      card(false, path.visited.map(place).join(' → '), summary(path), [
        [t('list'), list], [w('continue'), board]
      ]);
      let minute = state.minute;
      for (const [index, action] of path.actions.entries()) {
        const controls = index ? [] : [[t('first'), () => play(action.key)]];
        card(false, clock(minute) + ' ' + title(action), details({ minute }, action), controls);
        minute += action.minutes;
      }
    });
  }
  menu();
}
