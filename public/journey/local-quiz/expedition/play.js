import {fieldNotes, bindNotes, showTimeline} from './timeline.js';
import {townName} from '../towns.js';

// A review visits just the missed steps. Retain the route, distractor
// positions, explanations and score from the first pass.
export function playTrip({screen, session, log, meta, ui, indexPage, overview, subject, reminder, now}) {
  const {note, el, en, button} = ui;
  const t = (ko, english) => en ? english : ko;
  const back = t('‹ 탐방 수첩', '‹ Expedition journal');
  const stopName = stop => stop.row ? stop.row[en ? 3 : 2] : subject(stop.kind);

  function ask() {
    const item = session.current();
    if (!item) return results();
    const {stop, card, phase, selected, index, total} = item;
    const heading = (phase === 'review' ? t('오답 복습', 'Review') + ' / ' + townName(stop.cityId, en) : townName(stop.cityId, en)) +
      ' / ' + (index + 1) + ' / ' + total;
    const {act} = screen(heading);
    el('strong', stopName(stop), 'display:block;color:#a2edc8;font-size:16px');
    el('p', card.question, 'font-size:17px;white-space:pre-line;margin:10px 0');
    if (stop.row) {
      const source = el('details', '', 'margin:8px 0');
      el('summary', t('지역 자료 보기', 'View local record'), 'line-height:44px;cursor:pointer', source);
      el('p', stop.row[en ? 5 : 4], '', source);
    }
    if (selected === undefined) {
      card.options.forEach((text, i) => act(text, () => {
        if (!session.answer(i)) return;
        if (phase === 'trip') log.resume(meta, session);
        ask();
      }));
    } else {
      const correct = selected === card.answer;
      el('strong', (correct ? '✓ ' : t('정답은 ', 'Answer: ')) + card.options[card.answer],
        'display:block;font-size:18px;color:#a2edc8');
      if (!correct) note(t('내 답', 'Your answer') + ' / ' + card.options[selected]);
      note(card.why);
      const last = index === total - 1;
      act(last ? t('결과 보기', 'Results') : t('다음 과제', 'Next task'), () => {
        if (!session.advance()) return;
        if (phase === 'trip') {
          if (last) log.finish(meta.region, session, now());
          else log.resume(meta, session);
        }
        ask();
      }, true);
    }
    reminder();
    act(phase === 'trip' && log.persistent ? t('멈추고 나중에 계속', 'Pause and resume later') : back, indexPage);
  }

  let game, roundNumber = 0;
  function results() {
    const score = session.summary();
    const {act, active} = screen(t('탐방 결과', 'Trip results'));
    const caption = score.phase === 'review' ? t('첫 시도', 'First attempt') : t('맞힌 문제', 'Correct');
    note(caption + '  ' + score.correct + ' / ' + score.total);
    for (const item of score.visits) {
      note(townName(item.stop.cityId, en) + ' / ' + stopName(item.stop) + '  ' + item.correct + ' / ' + item.stop.cards.length);
    }
    reminder();
    if (score.missed) {
      act(t('오답 복습', 'Review') + ' / ' + score.missed, () => {
        if (session.review()) ask();
      }, true);
    } else note(t('모든 과제를 해결했어요.', 'All tasks solved.'));
    const notes = fieldNotes(score.visits, session.snapshot().answers,
      stop => townName(stop.cityId, en) + ' / ' + stopName(stop));
    if (notes.length >= 3) {
      function openNotes() {
        game ??= bindNotes(notes, meta.seed + '/' + roundNumber);
        showTimeline({game, screen, ui, results, retry() {
          roundNumber++;
          game = null;
          openNotes();
        }});
      }
      act(t('흩어진 탐방 일지', 'Scattered field notes'), openNotes);
    }
    const round = score.visits.map(v => v.stop).filter(p => p.row);
    if (round.length) {
      act(t('탐방한 장소', 'Visited places'), async () => {
        if (!active()) return;
        const view = screen(t('탐방한 장소', 'Visited places'));
        view.act(t('‹ 탐방 결과', '‹ Trip results'), results);
        const status = note(t('위치를 확인하는 중', 'Checking locations'));
        status.setAttribute('role', 'status');
        try {
          const {showPlaces} = await import('../places.js');
          if (view.active()) await showPlaces({
            id: meta.region, round, en, signal: view.signal, active: view.active, status, button,
          });
        } catch {
          if (view.active()) status.textContent = t('지도 위치를 불러오지 못했어요.', 'Could not load map locations.');
        }
      });
    }
    act(t('같은 권역에서 새 탐방', 'Another trip in this region'), overview);
    act(back, indexPage);
  }
  ask();
}
