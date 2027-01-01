import { button, element, navigation, tr } from './directory-controls.js';
import { atRailStation } from './rail-core.js';
import { displayStation } from './rail-transfer-picker.js';
import { planTransfer, duration } from './rail-transfer-core.js';
import { expeditions } from './rail-expedition-routes.js';
import { question } from './rail-expedition-quiz.js';
import { progress, recordVisit, resumeJourney, selectJourney } from './rail-expedition-state.js';
import { observation, inspectObservation, observationProgress, destinationChoices, chooseDestination, badgeSet, collection } from './rail-expedition-observations.js';

export function openExpedition(dialog, root, options, rail, profiles, back) {
  const english = !!window.__i18n?.on;
  const t = (ko, en) => english ? en : ko;
  const routes = expeditions(rail, profiles);
  const shelf = t('탐방 배지함', 'Badge collection');
  const list = t('여행 목록', 'Journeys');
  const failure = t('진행을 저장할 수 없습니다. 브라우저 저장 공간을 확인하고 다시 시도하세요.',
    'Unable to save progress. Check browser storage and try again.');

  function action(parent, label, run) {
    const control = button(parent, label, () => {
      if (!dialog.open || !root.contains(control)) return;
      try { run(); } catch (error) {
        if (error.name !== 'QuotaExceededError' && error.name !== 'SecurityError') throw error;
        storageError();
      }
    });
    return control;
  }

  function header(label, home = false) {
    root.replaceChildren();
    const bar = element('div', root, null, 'md-bar expedition-header');
    element('strong', bar, label);
    if (home) action(bar, t('수첩으로', 'Station book'), () => back());
    else action(bar, list, showRoutes);
    dialog.scrollTop = 0;
    root.focus({ preventScroll: true });
  }

  function storageError() {
    header(list, true);
    element('p', root, failure).setAttribute('role', 'alert');
    action(root, t('다시 시도', 'Try again'), resume);
  }

  function showRoutes() {
    header(shelf, true);
    const entries = routes.map(route => ({ route, ...progress(localStorage, route) }));
    const badges = entries.filter(entry => entry.badge).length;
    const card = element('div', root, null, 'ledger-ticket');
    element('strong', card, t('역 탐방 여행', 'Station expeditions') + '  ' + badges + ' / ' + routes.length);
    if (!routes.length) {
      element('p', card, t('현재 이용 가능한 여행이 없습니다.', 'No journeys available.'));
      return;
    }
    element('small', card, badges === entries.length
      ? t('모든 배지 획득! 명예 차장 칭호를 얻었습니다.', 'All badges earned! Title unlocked: Honorary Conductor.')
      : t('역을 순서대로 찾아가 퀴즈를 풀고 배지를 모으세요. 모두 모으면 명예 차장이 됩니다.',
        'Visit the stations in order and solve each quiz. Collect every badge to become an Honorary Conductor.'));
    element('small', card, t('진행 기록은 이 브라우저에 저장됩니다.', 'Progress is saved in this browser.'));
    for (const { route, completed, badge } of entries) {
      const row = element('article', root);
      element('strong', row, t(route.ko, route.en));
      element('small', row, t(route.introKo, route.introEn));
      element('div', row, route.stops.map(s => displayStation(s)).join(' → '));
      const label = badge ? t('배지와 기록 보기', 'View badge and log')
        : completed ? t('이어가기', 'Resume') : t('시작하기', 'Start');
      action(row, label + '  ' + completed + ' / ' + route.stops.length, () => {
        selectJourney(localStorage, route);
        show(route);
      });
    }
  }

  function directions(from, to) {
    if (!from) return;
    const path = planTransfer(rail, from, to);
    if (!path) return;
    const card = element('div', root, null, 'ledger-ticket');
    element('b', card, t('이전 역에서 출발', 'From the previous stop'));
    for (const leg of path.legs) {
      element('div', card, tr(leg.line.name) + ' / ' + displayStation(leg.from) + ' → ' + displayStation(leg.to));
    }
    element('small', card, t('게임 내 예상 소요 시간 ', 'Estimated game time ') + duration(path.seconds, english));
  }

  function show(route) {
    const { completed, badge } = progress(localStorage, route);
    const { stops } = route;
    const english = !!window.__i18n?.on;
    header(t(route.ko, route.en));
    const card = element('div', root, null, 'ledger-ticket');
    const obs = observationProgress(localStorage, route);
    const badges = badgeSet(localStorage, route);
    element('small', card, t('완료한 역 ', 'Stops completed ') + completed + ' / ' + stops.length + ' · ' + t('현장 단서 ', 'Field clues ') + obs.found + ' / ' + obs.total);
    element('small', card, badges.length ? t('획득 배지: ', 'Badges: ') + badges.join(' · ') : t('아직 획득한 배지가 없습니다.', 'No badges yet.'));
    const stationIndex = stops.length > completed ? destinationChoices(localStorage, route, completed)[0].index : undefined;
    const station = stationIndex === undefined ? undefined : stops[stationIndex];
    if (badge) {
      element('strong', card, t(route.ko, route.en) + t(' 배지', ' badge'), 'expedition-badge');
      element('small', card, t('현장 관찰 도감까지 완성하면 생활 철도 기록이 남습니다.', 'Complete the field atlas to preserve the living rail record.'));
      const book = collection(localStorage, routes);
      element('small', card, t('도감 ', 'Atlas ') + book.filter(x => x.found === x.total).length + ' / ' + book.length);

      element('small', card, t('획득일 ', 'Earned ') + new Date(badge).toLocaleDateString(english ? 'en' : 'ko'));
      action(root, shelf, showRoutes);
    } else {
      element('strong', card, displayStation(station));
      const choices = destinationChoices(localStorage, route, completed);
      if (choices.length > 1) {
        element('small', card, t('다음 목적지를 선택하세요. 선택한 역이 먼저 열리고, 다른 역은 이후에 다시 방문합니다.', 'Choose the next destination. The selected station opens first; the other returns later.'));
        choices.forEach(choice => action(card, displayStation(choice.station) + (choice.detour ? t(' · 우회', ' · detour') : t(' · 기본', ' · main')), () => {
          chooseDestination(localStorage, route, completed, choice.index);
          show(route);
        }));
      }
      const currentIndex = destinationChoices(localStorage, route, completed)[0]?.index;
      if (atRailStation(station, options.position)) {
        quiz(route, currentIndex);
      } else {
        element('small', card, t('역에 도착한 뒤 수첩에서 역 탐방 여행을 다시 여세요.',
          'Reopen Station expeditions in the station book after you arrive.'));
        navigation(dialog, root, station, displayStation(station), options);
        const order = destinationChoices(localStorage, route, completed - 1)[0]?.index;
        directions(order === undefined ? undefined : stops[order], station);
        action(root, t('도착 확인', 'Check location'), () => show(route));
      }
    }
    const log = element('article', root);
    element('strong', log, t('여행 기록', 'Travel log'));
    const timeline = element('ol', log, null, 'expedition-log');
    const order = route.stops.map((_, i) => i);
    stops.forEach((stop, i) => {
      const row = element('li', timeline);
      if (i < completed) {
        const detail = element('details', row);
        element('summary', detail, '✓ ' + displayStation(stop));
        element('small', detail, question(route, i, profiles, english).explanation);
        const clue = observation(route, i, english);
        action(detail, t('현장 단서 재탐색', 'Revisit field clue'), () => revisitObservation(route, i));
        if (observationProgress(localStorage, route).found > i) {
          element('small', detail, t('단서 기록됨', 'Clue recorded'));
        } else {
          element('small', detail, clue.revisit);
        }
      } else {
        row.textContent = displayStation(stop);
        if (i === completed) row.setAttribute('aria-current', 'step');
      }
    });
  }

  function revisitObservation(route, index) {
    const clue = observation(route, index, !!window.__i18n?.on);
    header(t('현장 단서 재탐색', 'Revisit field clue'), true);
    const panel = element('article', root, null, 'ledger-ticket');
    element('strong', panel, displayStation(route.stops[index]));
    element('p', panel, clue.prompt);
    const feedback = element('div', panel);
    feedback.setAttribute('role', 'status');
    clue.choices.forEach((choice, choiceIndex) => action(panel, choice, () => {
      const result = inspectObservation(localStorage, route, index, choiceIndex);
      feedback.textContent = result.correct
        ? t('단서를 도감에 기록했습니다.', 'Clue added to the atlas.') + ' ' + result.clue.detail
        : t('아직 단서를 찾지 못했습니다. 현장을 다시 살펴보세요.', 'The clue is still missing. Look around the scene again.');
    }));
    action(root, t('여행 기록으로 돌아가기', 'Back to travel log'), () => show(route));
  }

  function quiz(route, index) {
    const station = route.stops[index];
    const q = question(route, index, profiles, english);
    const clue = observation(route, index, english);
    const panel = element('article', root);
    element('strong', panel, q.prompt);
    action(panel, t('수첩에서 역 정보 보기', 'View station record'), () => back(station));
    const cluePanel = element('article', root, null, 'ledger-ticket');
    element('strong', cluePanel, t('현장 관찰 단서', 'Field observation clue'));
    element('p', cluePanel, clue.prompt);
    const clueFeedback = element('div', cluePanel);
    clueFeedback.setAttribute('role', 'status');
    clue.choices.forEach((choice, choiceIndex) => action(cluePanel, choice, () => {
      const result = inspectObservation(localStorage, route, index, choiceIndex);
      if (result.correct) {
        clueFeedback.textContent = t('단서를 기록했습니다. 다시 와도 도감에 남아 있습니다.', 'Clue recorded. It remains in the atlas when you return.') + ' ' + result.clue.detail;
      } else clueFeedback.textContent = t('현장에서 다시 살펴보세요.', 'Look around the scene again.');
    }));
    const feedback = element('div', panel);
    feedback.setAttribute('role', 'status');
    q.choices.forEach((choice, i) => {
      const answer = action(panel, choice, () => {
        if (!atRailStation(station, options.position)) return show(route);
        if (i !== q.answer) {
          answer.disabled = true;
          feedback.textContent = t('다시 생각해 보세요. ', 'Try again. ') + q.hint;
          return;
        }
        if (!recordVisit(localStorage, route, index)) return show(route);
        panel.replaceChildren();
        element('strong', panel, t('정답입니다!', 'Correct!'));
        element('p', panel, q.explanation);
        const last = progress(localStorage, route).completed === route.stops.length;
        if (last) action(panel, t('획득한 배지 보기', 'View earned badge'), () => show(route)).focus();
        else {
          const next = destinationChoices(localStorage, route, progress(localStorage, route).completed);
          next.forEach(choice => action(panel, displayStation(choice.station) + (choice.detour ? t('로 이동', ' next') : t('으로 이동', ' next')),
            () => { chooseDestination(localStorage, route, progress(localStorage, route).completed, choice.index); show(route); })).focus();
        }
      });
    });
    action(panel, t('단서 보기', 'Show clue'), () => { feedback.textContent = q.hint; });
  }

  function resume() {
    let route;
    try { route = resumeJourney(localStorage, routes); } catch { return storageError(); }
    if (route) show(route);
    else showRoutes();
  }
  resume();
}
