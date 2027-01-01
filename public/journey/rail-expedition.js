import { button, element, navigation, tr } from './directory-controls.js';
import { atRailStation } from './rail-core.js';
import { displayStation } from './rail-transfer-picker.js';
import { planTransfer, duration } from './rail-transfer-core.js';
import { expeditions } from './rail-expedition-routes.js';
import { question } from './rail-expedition-quiz.js';
import { progress, recordVisit, resumeJourney, selectJourney } from './rail-expedition-state.js';
import { destinationChoice, inspectObservation, observation, observationBadge, observationState, recordObservationVisit } from './rail-expedition-observation.js';
import { routeCopy } from './rail-observation-data.js';
import { catalogStateLabel, catalogTitle, catalogTotals, observationCatalog } from './rail-observation-catalog.js';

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
    const entries = routes.map(route => ({ route, ...progress(localStorage, route), observationBadge: observationBadge(localStorage, route) }));
    const badges = entries.filter(entry => entry.badge).length;
    const fieldBadges = entries.filter(entry => entry.observationBadge).length;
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
    element('small', card, t('현장 관찰 배지 ', 'Field-observation badges ') + fieldBadges + ' / ' + routes.length);
    action(card, catalogTitle(english), showCatalog);
    for (const { route, completed, badge, observationBadge: fieldBadge } of entries) {
      const row = element('article', root);
      element('strong', row, t(route.ko, route.en));
      element('small', row, t(route.introKo, route.introEn));
      element('small', row, routeCopy(route.id, english));
      if (fieldBadge) element('small', row, fieldBadge.icon + ' ' + t(fieldBadge.ko, fieldBadge.en));
      element('div', row, route.stops.map(s => displayStation(s)).join(' → '));
      const label = badge ? t('배지와 기록 보기', 'View badge and log')
        : completed ? t('이어가기', 'Resume') : t('시작하기', 'Start');
      action(row, label + '  ' + completed + ' / ' + route.stops.length, () => {
        selectJourney(localStorage, route);
        show(route);
      });
    }
  }

  function showCatalog() {
    header(catalogTitle(english), true);
    const entries = observationCatalog(routes, localStorage, english);
    const totals = catalogTotals(entries);
    const card = element('div', root, null, 'ledger-ticket');
    element('strong', card, t('역 현장에서 발견한 단서', 'Clues discovered at stations'));
    element('small', card, catalogStateLabel({ found: totals.found, total: totals.total }, english) + ' · ' +
      t('여정 배지 ', 'Journey badges ') + totals.badges + ' / ' + entries.length);
    if (totals.found === totals.total && totals.total > 0) {
      element('small', card, t('도감 완성! 모든 역의 현장 단서를 기록했습니다.', 'Atlas complete! Every station clue is recorded.'));
    }
    for (const entry of entries) {
      const row = element('article', root);
      element('strong', row, t(entry.route.ko, entry.route.en) + ' · ' + catalogStateLabel(entry, english));
      if (entry.badge) element('small', row, entry.badge.icon + ' ' + t(entry.badge.ko, entry.badge.en));
      const list = element('ul', row, null, 'observation-catalog-list');
      for (const item of entry.stops) {
        const li = element('li', list);
        li.textContent = (item.found ? '✓ ' : '○ ') + displayStation(item.station);
        if (item.found) li.setAttribute('title', item.prompt);
        else if (item.misses) li.setAttribute('title', t('놓친 횟수 ', 'Misses: ') + item.misses);
        action(li, item.found ? t('다시 관찰', 'Re-observe') : item.misses ? t('놓친 단서 다시 찾기', 'Search missed clue') : t('역 관찰', 'Observe station'), () => {
          selectJourney(localStorage, entry.route);
          showObservation(entry.route, item.index);
        });
      }
    }
    action(root, t('여행 목록으로', 'Back to journeys'), showRoutes);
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

  function showObservation(route, index) {
    const station = route.stops[index];
    header(t(route.ko, route.en));
    const card = element('div', root, null, 'ledger-ticket');
    element('strong', card, displayStation(station));
    if (atRailStation(station, options.position)) {
      observationCard(route, index);
    } else {
      element('small', card, t('해당 역에 도착한 뒤 단서를 다시 관찰할 수 있습니다.',
        'Arrive at this station before searching the clue again.'));
      navigation(dialog, root, station, displayStation(station), options);
      directions(route.stops[Math.max(0, index - 1)], station);
    }
    action(root, t('도감으로 돌아가기', 'Back to atlas'), showCatalog);
  }

  function show(route) {
    const { completed, badge } = progress(localStorage, route);
    const fieldBadge = observationBadge(localStorage, route);
    const { stops } = route;
    header(t(route.ko, route.en));
    const card = element('div', root, null, 'ledger-ticket');
    element('small', card, t('완료한 역 ', 'Stops completed ') + completed + ' / ' + stops.length);
    const station = stops[completed];
    if (badge) {
      element('strong', card, t(route.ko, route.en) + t(' 배지', ' badge'), 'expedition-badge');
      element('small', card, t('획득일 ', 'Earned ') + new Date(badge).toLocaleDateString(english ? 'en' : 'ko'));
      if (fieldBadge) element('strong', card, fieldBadge.icon + ' ' + t(fieldBadge.ko, fieldBadge.en), 'expedition-badge');
      action(card, t('완료한 역 다시 관찰', 'Re-observe a completed station'), () => showObservation(route, 0));
      action(root, shelf, showRoutes);
    } else {
      element('strong', card, displayStation(station));
      if (atRailStation(station, options.position)) {
        observationCard(route, completed);
        quiz(route, completed);
      } else {
        element('small', card, t('역에 도착한 뒤 수첩에서 역 탐방 여행을 다시 여세요.',
          'Reopen Station expeditions in the station book after you arrive.'));
        navigation(dialog, root, station, displayStation(station), options);
        directions(stops[completed - 1], station);
        action(root, t('도착 확인', 'Check location'), () => show(route));
      }
    }
    const log = element('article', root);
    element('strong', log, t('여행 기록', 'Travel log'));
    const timeline = element('ol', log, null, 'expedition-log');
    stops.forEach((stop, i) => {
      const row = element('li', timeline);
      if (i < completed) {
        const detail = element('details', row);
        element('summary', detail, '✓ ' + displayStation(stop));
        element('small', detail, question(route, i, profiles, english).explanation);
      } else {
        row.textContent = displayStation(stop);
        if (i === completed) row.setAttribute('aria-current', 'step');
      }
    });
  }

  function observationCard(route, index) {
    const q = observation(route, index, english);
    if (!q) return;
    recordObservationVisit(localStorage, route, index);
    const state = observationState(localStorage, route);
    const panel = element('article', root, null, 'observation-card');
    element('strong', panel, t('현장 관찰 단서', 'Field observation clue'));
    element('small', panel, t('발견한 단서 ', 'Clues found ') + state.found + ' / ' + state.total);
    element('p', panel, q.prompt);
    const feedback = element('div', panel);
    feedback.setAttribute('role', 'status');
    const solved = !!state.value.found[q.id];
    if (solved) {
      element('small', panel, t('이 단서는 발견했습니다. 다시 살펴보고 목적지를 바꿀 수 있습니다.',
        'This clue is discovered. Revisit it to change your next destination.'));
    }
    q.choices.forEach((choice, i) => {
      const control = action(panel, choice, () => {
        const result = inspectObservation(localStorage, route, index, i);
        if (!result.ok) {
          feedback.textContent = t('아직 단서를 놓쳤습니다. ', 'The clue is still missed. ') + q.clue;
          return;
        }
        panel.replaceChildren();
        element('strong', panel, t('단서 기록 완료', 'Clue recorded'));
        element('p', panel, t('다음 목적지를 선택하세요. 다른 역을 고른 뒤 이 단서로 돌아올 수 있습니다.',
          'Choose the next destination. You can return to this clue from another station.'));
        q.destinations.forEach(destination => {
          const target = route.stops[destination];
          action(panel, displayStation(target), () => {
            if (!destinationChoice(localStorage, route, index, destination)) return show(route);
            navigation(dialog, root, target, displayStation(target), options);
          });
        });
      });
      if (solved) control.setAttribute('aria-pressed', 'true');
    });
  }

  function quiz(route, index) {
    const station = route.stops[index];
    const q = question(route, index, profiles, english);
    const panel = element('article', root);
    element('strong', panel, q.prompt);
    action(panel, t('수첩에서 역 정보 보기', 'View station record'), () => back(station));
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
        const last = index + 1 === route.stops.length;
        action(panel, last ? t('획득한 배지 보기', 'View earned badge') : t('다음 역', 'Next stop'),
          () => show(route)).focus();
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
