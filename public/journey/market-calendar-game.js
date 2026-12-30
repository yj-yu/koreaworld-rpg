import { button, element, select, tr } from './directory-controls.js';
import { calendarQuiz, canPlay, MARKET_DAY, passportKeys, REACH, stampLevel } from './market-passport.js';

const levelName = level => level === MARKET_DAY ? tr('장날 특별 도장') :
  level ? tr('달력 도장') : tr('장날 퀴즈');
const approach = () => tr('도보 모드로 시장 반경 안에서 참여하세요.') + ' (' + REACH + ' m)';

// This stays in the directory. No gameplay tick, listeners or retained data
// once the dialog closes. Read the live player again on every answer.
export function calendarGame(filters, rows, cd, province, refresh) {
  if (!cd?.market?.markets?.length || !cd?.core?.saved || !cd.stampMarketCalendar) return;
  const keys = passportKeys(rows, cd.market.markets);
  const level = row => stampLevel(cd.core.saved, keys.get(row));
  const mode = select(filters, [
    ['', tr('전체 시장')], ['quiz', tr('장날 퀴즈')], ['new', tr('도장 없는 시장')],
    ['today', tr('오늘 특별 도장 가능')], ['done', tr('도장 모은 시장')],
  ]);
  mode.setAttribute('aria-label', tr('장날 퀴즈 필터'));
  const total = element('small', filters);
  const help = element('small', filters);
  help.setAttribute('style', 'grid-column:1 / -1');
  help.textContent = approach() + ' ' + tr('다음 장날을 맞히면 달력 도장, 장날에 맞히면 특별 도장을 받아요. 노점이나 주간 과제와는 별개예요.');

  function updateCount() {
    let count = 0, special = 0, all = 0;
    for (const row of keys.keys()) {
      if (province.value && row.province !== province.value) continue;
      all++;
      const value = level(row);
      if (value) count++;
      if (value === MARKET_DAY) special++;
    }
    total.textContent = tr('달력 도장') + ' ' + count + '/' + all + ' (' + tr('특별') + ' ' + special + ')';
  }
  function filter(matches, calendar) {
    updateCount();
    help.style.display = mode.value ? '' : 'none';
    if (!mode.value) return matches;
    return matches.filter(row => {
      if (!keys.has(row)) return false;
      if (mode.value === 'today') return calendar.dates[0].digit === row.digit && level(row) !== MARKET_DAY;
      if (mode.value === 'new') return !level(row);
      if (mode.value === 'done') return !!level(row);
      return true;
    });
  }

  function play(item, row, title, calendar) {
    const quiz = calendarQuiz(row, calendar);
    const id = keys.get(row);
    item.replaceChildren();
    element('strong', item, title);
    element('div', item, tr('오늘 이후 첫 장날은 언제일까요?') + ' (' + tr('오늘') + ' ' + quiz.today + ' KST)');
    element('small', item, tr('장날 끝자리') + ' ' + row.digit + ', ' + ((row.digit + 5) % 10));
    const choices = element('div', item, null, 'md-actions');
    const result = element('p', item);
    result.setAttribute('role', 'status');
    const back = button(item, tr('목록으로'), () => {
      refresh();
      mode.focus();
    });
    function finish(message) {
      choices.remove();
      result.textContent = message;
      back.focus();
    }
    for (const label of quiz.choices) {
      const answer = button(choices, label, () => {
        if (!item.isConnected || !item.closest('dialog')?.open || !choices.isConnected) return;
        const now = Date.now();
        if (now >= quiz.midnight || now < quiz.midnight - 864e5) return finish(tr('날짜가 바뀌었어요. 목록에서 다시 시작하세요.'));
        if (!canPlay(row, window.__game)) return finish(approach());
        if (label !== quiz.answer) {
          result.textContent = tr('날짜 끝자리를 보고 오늘 다음부터 순서대로 골라 보세요.');
          answer.disabled = true;
          choices.querySelector('button:enabled')?.focus();
          return;
        }
        if (level(row) >= quiz.level) return finish(tr('이미 모은 도장이에요.'));
        const saved = cd.stampMarketCalendar(id, quiz.level);
        finish(saved ? quiz.answer + ' / ' + levelName(quiz.level) + ' ✓' : tr('저장하지 못했어요. 저장 공간과 권한을 확인하세요.'));
        if (saved) updateCount();
      });
    }
    choices.firstElementChild.focus();
  }

  function action(item, row, title, calendar) {
    if (!keys.has(row)) return;
    const today = calendar.dates[0].digit === row.digit;
    const current = level(row);
    if (current === MARKET_DAY || (current && !today)) return;
    if (!canPlay(row, window.__game)) {
      if (mode.value) element('small', item, tr('이동 후 장날 찾기를 다시 여세요.'));
      return;
    }
    const label = today ? tr('특별 도장 퀴즈') : tr('장날 퀴즈 풀기');
    button(item, label, () => play(item, row, title, calendar))
      .setAttribute('aria-label', label + ' ' + title);
  }

  function tag(row) {
    if (!keys.has(row)) return;
    const value = level(row);
    return value ? levelName(value) : tr('장날 퀴즈') + ' (' + REACH + ' m)';
  }
  return { filter, action, tag };
}
