import { compare } from './blend-view.js';
import { button, element, select } from '../../directory-controls.js';
import { runner } from './probes.js';
import { campaign, parseTour, prepare, routes } from './circuit.js';
import { routeBoard } from './tour-board.js';

const key = 'moonware.sponsors.v1';

export function archive(storage) {
  const slots = new Map();
  let saved = true;
  try {
    const source = storage?.getItem(key);
    if (source && source.length < 2048) {
      const data = JSON.parse(source);
      if (Array.isArray(data)) for (const row of data) {
        const plan = parseTour(row?.current);
        if (!plan) continue;
        const name = plan.index + '/' + plan.level;
        const best = parseTour(row.best);
        const valid = best && best.index === plan.index && best.level === plan.level;
        slots.set(name, { current: row.current, best: valid ? row.best : null });
      }
    }
  } catch { /* Continue locally. */ }
  function persist() {
    saved = false;
    if (!storage) return;
    try {
      storage.setItem(key, JSON.stringify([...slots.values()]));
      saved = true;
    } catch { /* The export box is still usable. */ }
  }
  function retrieve(series, level, best = false) {
    const row = slots.get(series.index + '/' + level);
    if (!row) return null;
    const game = campaign(series, level);
    if (!game.load(best ? row.best : row.current)) return null;
    if (best && !game.status().complete) return null;
    return game;
  }
  function keep(game) {
    const name = game.series.index + '/' + game.level;
    const previous = slots.get(name);
    if (previous?.current === game.code()) return;
    const prior = retrieve(game.series, game.level, true);
    const best = prior?.status();
    const now = game.status();
    const better = now.complete && (!best || now.lead > best.lead ||
      (now.lead === best.lead && now.spend < best.spend));
    slots.set(name, { current: game.code(), best: better ? game.code() : prior?.code() ?? null });
    persist();
  }
  return { retrieve, keep, get saved() { return saved; } };
}

export function sponsors(parent, words, storage, signal) {
  const { t } = words;
  const book = archive(storage);
  const box = element('details', parent, null, 'kc-sponsors');
  element('summary', box, t('세 전시장 후원전', 'Sponsor three galleries'));
  element('p', box, t('각 전시장에서 한 금액을 고쳐 세 번 모두 역전하세요. 새로 쓴 세 금액의 합은 후원금 한도 안이어야 합니다.',
    'Revise one bid in each gallery and win all three. The three new offers together must fit the sponsorship limit.'));
  element('p', box, t('완주하면 별 하나, 선두 상대와의 점수 차 합계를 최대로 만들면 둘, 최소 비용으로 달성하면 셋입니다. 개별 경매의 별과 따로 계산합니다.',
    'Earn a star for completion, two for the greatest combined lead and three for doing it at minimum cost. Individual sale stars are separate.'));
  const route = select(box, routes.map((item, i) => [i, t(...item.title)]));
  route.setAttribute('aria-label', t('후원 코스', 'Sponsorship route'));
  const theme = element('p', box);
  const level = select(box, [
    [0, t('넉넉한 후원 / 여유 6', 'Generous / 6 spare')],
    [1, t('소액 후원 / 여유 2', 'Modest / 2 spare')],
    [2, t('최소 후원 / 여유 없음', 'Minimum / none spare')],
  ]);
  level.setAttribute('aria-label', t('후원금 난이도', 'Sponsorship difficulty'));
  const launch = button(box, t('후원전 시작 또는 이어 하기', 'Start or resume sponsorship'), () => {
    request({ index: route.selectedIndex, level: level.selectedIndex });
  });
  const share = element('details', box, null, 'kc-shipping kc-sponsor-share');
  element('summary', share, t('후원안 교환', 'Exchange sponsorships'));
  const code = element('textarea', share);
  code.readOnly = true;
  code.setAttribute('aria-label', t('현재 후원안', 'Current sponsorship'));
  const input = element('textarea', share);
  input.maxLength = 30;
  input.setAttribute('aria-label', t('받은 후원안', 'Incoming sponsorship'));
  button(share, t('받은 후원안 열기', 'Open sponsorship'), () => {
    const text = input.value.trim();
    const parsed = parseTour(text);
    if (parsed) request({ ...parsed, text });
    else invalid();
  });
  const status = element('output', box);
  const current = element('div', box, null, 'kc-sponsor-live');
  const job = runner(box, signal);
  let pending, cached;
  route.onchange = () => { theme.textContent = t(...routes[route.selectedIndex].theme); };
  route.onchange();
  function invalid() {
    pending = null;
    job.cancel();
    launch.disabled = false;
    status.textContent = t('후원 코스와 입찰 금액을 확인하세요.', 'Check the route and offers.');
  }
  function request(data) {
    job.cancel();
    pending = data;
    if (cached?.index === data.index) return enter(cached);
    launch.disabled = true;
    status.textContent = t('세 전시장 준비 중', 'Preparing three galleries');
    job.start(prepare(data.index), count => {
      status.textContent = t('전시장 검토 ', 'Galleries checked ') + count + ' / 3';
    }, enter);
  }
  function enter(series) {
    if (!series) return invalid();
    const { index, level: difficulty, text } = pending;
    const game = book.retrieve(series, difficulty) ?? campaign(series, difficulty);
    if (text && !game.load(text)) return invalid();
    pending = null;
    cached = series;
    route.selectedIndex = index;
    level.selectedIndex = difficulty;
    route.onchange();
    launch.disabled = false;
    if (text) input.value = '';
    current.replaceChildren();
    status.textContent = '';
    element('strong', current, t(...routes[index].title) + ' / ' + level.selectedOptions[0].textContent);
    const best = button(current, t('최고 후원안 복원', 'Restore best sponsorship'), () => {
      const prior = book.retrieve(series, difficulty, true);
      if (prior && game.load(prior.code())) render();
    });
    const record = element('small', current);
    const stage = element('div', current);
    const updateComparison = compare(current, words, game, book, render);
    function render() {
      stage.replaceChildren();
      routeBoard(stage, words, game, () => {
        book.keep(game);
        updateComparison();
        code.value = game.code();
        const prior = book.retrieve(series, difficulty, true)?.status();
        best.disabled = !prior;
        record.textContent = (prior ? '★'.repeat(prior.stars) + t(' / 최고 합계 ', ' / Best combined lead ') +
          prior.lead + t(' / 비용 ', ' / Cost ') + prior.spend : '') +
          (book.saved ? '' : t(' / 후원 코드를 보관하세요.', ' / Keep your sponsorship code.'));
      });
    }
    render();
    current.scrollIntoView({ block: 'start' });
  }
  function resume() {
    if (box.open && pending) request(pending);
  }
  box.ontoggle = () => {
    if (!box.open) job.cancel();
    else resume();
  };
  return resume;
}
