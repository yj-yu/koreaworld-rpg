import { button, element, select } from '../../directory-controls.js';
import { seats } from './match.js';
import { exhibits } from './rules.js';
import { league, restore, teams } from './league.js';
import { reviewFixture } from './season.js';
import { forecast, ranking, scout } from './stand.js';

function vocabulary(t, labels) {
  const team = id => t(...teams[id]);
  function stage(entry) {
    if (entry.stage === 'league') return t('예선 경기일 ', 'Matchday ') + (entry.day + 1);
    const name = entry.stage === 'semi' ? t('준결승 ', 'Semifinal ') + (entry.series + 1) : t('결승', 'Final');
    return name + ' / ' + (entry.leg + 1) + t('차전', ' of 2');
  }
  function duel(entry) {
    const [a, b] = entry.pair;
    return team(a) + ' ' + (entry.scores ? entry.scores.join(' : ') : 'vs') + ' ' + team(b);
  }
  return { ...labels, team, stage, duel, t };
}

function tree(root, snapshot, words, watch) {
  const { t, team, duel } = words;
  const bracket = element('section', root, null, 'kc-cup-tree');
  for (const tie of snapshot.series) {
    const card = element('article', bracket);
    element('strong', card, tie.stage === 'semi' ? t('준결승 ', 'Semifinal ') + (tie.index + 1) : t('결승', 'Final'));
    const track = element('div', card, null, 'kc-cup-pair');
    tie.pair.forEach((id, i) => {
      const line = element('div', track);
      element('span', line, (id === tie.winner ? '★ ' : '') + team(id));
      element('strong', line, tie.legs ? String(tie.totals[i]) : '-');
      if (id === tie.winner) line.className = 'kc-cup-winner';
    });
    for (const row of snapshot.played) {
      if (row.stage !== tie.stage || row.series !== tie.index) continue;
      button(card, (row.leg + 1) + ' / ' + duel(row), () => watch(row));
    }
  }
}

function schedule(root, snapshot, words, watch) {
  const { t, duel, team } = words;
  const panel = element('details', root, null, 'kc-cup-days');
  element('summary', panel, t('경기일별 대진과 복기', 'Fixtures and replays by day'));
  const day = select(panel, snapshot.days.map((_, i) => [String(i), t('예선 경기일 ', 'Matchday ') + (i + 1)]));
  day.selectedIndex = Math.min(snapshot.next?.day ?? Infinity, snapshot.days.length - 1);
  const fixtures = element('div', panel, null, 'kc-cup-list');
  day.onchange = () => {
    fixtures.replaceChildren();
    const index = day.selectedIndex;
    snapshot.days[index].forEach((pair, i) => {
      const game = snapshot.played[index * snapshot.roster.length / 2 + i];
      if (game) button(fixtures, duel(game), () => watch(game));
      else element('p', fixtures, pair.map(team).join(' vs '));
    });
  };
  day.onchange();
}

export function cup(lobby, t, labels, play, exit) {
  const words = vocabulary(t, labels);
  const { stage, duel, team } = words;
  const panel = element('details', lobby, null, 'kc-cup');
  element('summary', panel, t('팔도 도공 대회', 'Potters’ championship'));
  const intro = element('details', panel);
  element('summary', intro, t('진출과 동점 규칙', 'Qualification and ties'));
  for (const pair of [
    ['예선에서 모든 공방을 한 번씩 만납니다. 승리 3점, 무승부 1점, 패배 0점입니다.',
      'Play every studio once. Three points for a win, one for a draw, none for a loss.'],
    ['승점, 득실 차, 총득점, 참가 명단 순으로 순위를 정합니다. 준결승은 1위 대 4위, 2위 대 3위입니다.',
      'Rank by points, score difference, total scored and then roster order. Semifinals pair 1 with 4 and 2 with 3.'],
    ['본선은 같은 배치로 자리를 바꿔 두 번 둡니다. 합산 점수가 같으면 예선 상위 공방이 이깁니다.',
      'Playoffs use the same deal twice with seats reversed. The higher qualifying seed wins an aggregate tie.'],
    ['진행 중인 대국을 나가면 이 대회에서 이어 둘 수 있습니다. 공방을 닫기 전에 대회 코드를 복사하세요. 완료한 경기만 담깁니다.',
      'Leaving a live match pauses it here. Copy the championship code before closing the studio. Only completed games are included.'],
  ]) element('p', intro, t(...pair));
  let event, active;
  const setup = element('details', panel);
  setup.open = true;
  element('summary', setup, t('참가 명단과 대회 불러오기', 'Roster and restore'));
  const size = select(setup, [4, 6, 8].map(n => [String(n), n + t('개 공방 참가', ' studios')]));
  const roster = teams.map((_, i) => {
    const label = element('label', setup, (i + 1) + ' / ' + team(i));
    const role = select(label, seats.map(key => [key, labels.roles[key]]));
    role.setAttribute('aria-label', team(i));
    role.value = i ? seats[1 + (i - 1) % 3] : 'local';
    return role;
  });
  size.onchange = () => roster.forEach((choice, i) => { choice.parentElement.hidden = i >= Number(size.value); });
  size.onchange();
  const seed = element('input', element('label', setup, t('대회 번호 0~9999', 'Championship number 0 to 9999')));
  seed.type = 'number';
  seed.min = '0';
  seed.max = '9999';
  seed.value = '27';
  const create = button(setup, t('새 대진 만들기', 'Create draw'), () => {
    replace(league({ seed: seed.valueAsNumber, roster: roster.slice(0, Number(size.value)).map(input => input.value) }));
  });
  create.className = 'kc-cup-create';
  const input = element('textarea', setup);
  input.maxLength = 2500;
  input.setAttribute('aria-label', t('대회 코드 입력', 'Enter championship code'));
  button(setup, t('대회 복원', 'Restore championship'), () => replace(restore(input.value.trim())));
  const error = element('output', setup);
  const confirm = element('div', setup, null, 'kc-tools');
  const display = element('div', panel, null, 'kc-cup-view');

  function replace(fresh) {
    confirm.replaceChildren();
    error.textContent = '';
    if (!fresh) {
      error.textContent = t('대회 번호나 완료한 경기 기록을 확인하세요.', 'Check the championship number or completed games.');
      return;
    }
    function accept() {
      confirm.replaceChildren();
      event = fresh;
      active = null;
      error.textContent = '';
      setup.open = false;
      render();
    }
    if (!event) return accept();
    error.textContent = t('진행 중인 대회와 중단한 대국을 교체할까요?', 'Replace the current championship and paused game?');
    button(confirm, t('대회 교체', 'Replace championship'), accept);
    button(confirm, t('기존 대회 유지', 'Keep current event'), () => {
      error.textContent = '';
      confirm.replaceChildren();
    });
  }
  function watch(row) {
    play(reviewFixture(row), { row, back: exit });
  }
  function begin() {
    const entry = event.summary().next;
    if (!entry) return;
    const session = event.start();
    active = session;
    play(session, { row: entry, back: exit, finish: () => {
      if (!event.finish(session)) return;
      active = null;
      render();
      exit();
    } });
  }
  function advance() {
    // Run only the computer fixtures before the next human match,
    // stopping at a new matchday or playoff leg to show the result.
    const current = event.summary().next;
    if (!current || active) return;
    do {
      if (!event.auto()) break;
      const next = event.summary().next;
      if (!next || next.stage !== 'league' || current.day !== next.day) break;
    } while (true);
    render();
  }
  function render() {
    display.replaceChildren();
    if (!event) return;
    const snapshot = event.summary();
    const { played, next, champion } = snapshot;
    const total = snapshot.days.length * snapshot.roster.length / 2 + 6;
    const banner = element('strong', display, t('대회 번호 ', 'Championship ') + snapshot.seed +
      ' / ' + played.length + '/' + total);
    banner.tabIndex = -1;
    if (next) {
      const card = element('article', display, null, 'kc-card kc-cup-next');
      element('small', card, stage(next));
      element('strong', card, duel(next));
      element('small', card, words.theme(exhibits[next.config.theme]));
      element('p', card, next.config.players.map(key => labels.roles[key]).join(' vs '));
      if (next.config.players.includes('local')) {
        button(card, active ? t('중단한 대국 이어 두기', 'Resume fixture') : t('이번 대국 시작', 'Play fixture'), begin);
      } else button(card, t('컴퓨터 대국 진행', 'Resolve computer matches'), advance);
    } else element('strong', display, '★ ' + t('우승 공방 ', 'Champion ') + team(champion), 'kc-cup-winner');
    if (played.length) {
      const last = played.at(-1);
      button(display, t('직전 대국 복기 ', 'Replay last ') + duel(last), () => watch(last));
    }
    if (snapshot.series.length) tree(display, snapshot, words, watch);
    ranking(display, snapshot.table, words);
    schedule(display, snapshot, words, watch);
    scout(display, snapshot, words, watch);
    forecast(display, snapshot, words);
    const save = element('details', display, null, 'kc-cup-save');
    element('summary', save, t('대회 코드 보관', 'Save championship code'));
    const code = element('textarea', save);
    code.readOnly = true;
    code.value = event.checkpoint();
    code.setAttribute('aria-label', t('완료한 대국 모음', 'Completed games'));
    button(save, t('대회 코드 선택', 'Select championship code'), () => { code.focus(); code.select(); });
    if (!lobby.hidden) banner.focus();
  }
  return {
    team,
    identity(row, seat) { return team(row.pair[seat]); },
    description(row) { return stage(row) + ' / ' + duel(row); },
    refresh: render,
  };
}
