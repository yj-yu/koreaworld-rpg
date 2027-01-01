import { tourPanel } from './band-tour.js';
import { nights, players, streets, clock, roster } from './band-walk.js';
import { arrange, cues } from './band-score.js';
import { album, readRecording, recording, split, timing, codeLimit } from './band-record.js';
import { feedback, practice } from './band-practice.js';
import { show } from './band-show.js';
import { screen, stage } from './band-scene.js';
import { transferControls } from './transfer-controls.js';

const book = album();
export function archive(root, ui, heading, walk) {
  const { add, tr, button } = ui;
  const { area } = transferControls(add, tr('BAND1 코드', 'BAND1 code'));
  const title = record => tr(...nights[record.index].title);
  const summary = record => record.stats.points + '/32' + tr(' / 관객 ', ' / Audience ') + record.stats.listeners;
  function send(parent, record) {
    const out = area(parent, 'bandOut', tr('공연 코드', 'Show code'));
    out.value = record.code;
    out.readOnly = true;
    button(parent, 'bandCopy', tr('코드 전체 선택', 'Select code'), () => {
      out.focus();
      out.select();
    });
    add(parent, 'small', tr('골목 경로와 성공한 박수 시점이 들어 있습니다. 새로 고침 후에도 보려면 복사해 두세요.',
      'Includes the route and accepted clap times. Keep a copy to revisit after reloading.'));
  }
  function library() {
    heading(tr('공연 보관함', 'Concert archive'));
    button(root, 'bandHome', tr('골목으로', 'Back to the streets'), walk);
    add(root, 'p', tr('받은 공연 코드로 같은 멤버와 연습하거나 원래 점수에 도전하세요. 골목에서 걷던 위치는 유지됩니다.',
      'Rehearse or challenge the same line-up with a shared code. Your walk stays where you left it.'));
    tourPanel(root, ui);
    const input = area(root, 'bandIn', tr('받은 공연 코드', 'Received concert code'));
    input.maxLength = codeLimit;
    const note = add(root, 'p');
    note.setAttribute('role', 'status');
    button(root, 'bandLoad', tr('기록 열기', 'Open recording'), () => {
      const record = readRecording(input.value);
      if (record) inspect(record);
      else note.textContent = tr('경로와 박수 기록을 확인할 수 없습니다.', 'Could not replay this route and clap sequence.');
    });
    add(root, 'small', tr('새로 고치기 전까지 내 공연만 보관합니다. 박자 점수, 연속 박수, 관객 수, 짧은 도보 순으로 비교합니다.',
      'Your shows are kept until reload. Bests compare timing, streak, audience, then shorter walks.'));
    for (const [key, label, list] of [
      ['Best', tr('무대별 최고 기록', 'Best on each stage'), book.leaders()],
      ['Recent', tr('최근 공연 8개', 'Last eight distinct shows'), book.latest()],
    ]) {
      const group = add(root, 'article');
      add(group, 'strong', label);
      if (!list.length) add(group, 'small', tr('아직 공연 기록이 없습니다.', 'No performances yet.'));
      for (const [i, item] of list.entries()) {
        button(group, 'band' + key + i, title(item) + ' / ' + summary(item), () => inspect(item));
      }
    }
  }
  function inspect(record) {
    heading(title(record));
    const night = nights[record.index];
    const score = arrange(record.index, record.state);
    const nav = add(root, 'nav');
    button(nav, 'bandList', tr('보관함', 'Archive'), library);
    button(nav, 'bandDuel', tr('같은 조건으로 도전', 'Challenge this run'), () => {
      perform(record.index, record.ids, record.state, record);
    }).className = 'go';
    button(nav, 'bandPracticeBars', tr('구간 연습', 'Practice bars'), () => {
      heading(tr('박수 연습', 'Clap practice'));
      practice(root, ui, record, () => inspect(record));
    });
    add(root, 'p', roster(record.state).map(i => tr(...players[i].part)).join(' + '));
    add(root, 'strong', summary(record) + tr(' / 연속 ', ' / Streak ') + record.stats.streak);
    const g = screen(root, add, tr('마디별 관객', 'Audience by bar'));
    const slider = add(root, 'input');
    slider.type = 'range';
    slider.min = 1;
    slider.max = cues.length;
    slider.value = cues.length;
    slider.style.cssText = 'width:100%;height:36px;margin:0;accent-color:#ffdd90';
    slider.dataset.key = 'bandScrub';
    slider.setAttribute('aria-label', tr('마디 선택', 'Inspect bar'));
    const status = add(root, 'p');
    status.setAttribute('role', 'status');
    status.dataset.key = 'bandSplit';
    const chart = add(root, 'div');
    chart.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:4px';
    const bars = cues.map((_, i) => {
      const row = split(record, i);
      const b = button(chart, 'bandBar' + i, (i + 1) + ' / ' + row.value, () => paint(i));
      b.style.cssText = 'padding:5px 2px;min-width:0;font-size:14px';
      b.setAttribute('aria-label', tr('마디 ', 'Bar ') + (i + 1) + ' / ' + row.value + '/2');
      return b;
    });
    function paint(i) {
      const row = split(record, i);
      stage(g, record.state, (i + 1) * 4, row.listeners, true);
      slider.value = i + 1;
      status.textContent = tr('마디 ', 'Bar ') + (i + 1) + ' / ' + feedback(tr, timing(row.offset, score.seconds)) +
        tr(' / 누적 점수 ', ' / Points ') + row.points + tr(' / 관객 ', ' / Audience ') + row.listeners;
      for (const [j, b] of bars.entries()) {
        b.setAttribute('aria-pressed', String(i === j));
        b.style.borderColor = i === j ? '#ffdd90' : '#46656a';
      }
    }
    slider.oninput = () => paint(Number(slider.value) - 1);
    paint(cues.length - 1);
    add(root, 'small', tr('마디 번호 / 해당 마디의 박자 점수', 'Bar number / points on that bar'));
    const path = add(root, 'details');
    add(path, 'summary', tr('연주자를 만난 경로', 'Route to the stage'));
    for (const [i, step] of record.path.entries()) {
      const id = record.ids[i - 1];
      let label = tr(...streets[step.at].slice(0, 2));
      if (id === 'practice') label += tr(' / 연습', ' / Rehearsal');
      if (id === 'invite') label += ' / ' + tr(...players.find(p => p.at === step.at).name);
      add(path, 'p', clock(step.minute) + ' / ' + label);
    }
    add(path, 'strong', clock(night.doors) + tr(' / 공연 시작', ' / Showtime'));
    send(root, record);
  }
  function perform(index, ids, state, rival = null, onFinish) {
    heading(tr(...nights[index].title));
    show(root, ui, state, index, (stats, taps, result) => {
      const record = recording(index, ids, taps);
      if (!record) return;
      onFinish?.(stats);
      if (book.keep(record)) add(result, 'strong', tr('이 무대의 새 최고 기록', 'New stage best'), 'ok');
      if (rival) {
        const delta = stats.points - rival.stats.points;
        add(result, 'p', tr('상대와 박자 점수 차이 ', 'Timing difference ') + (delta > 0 ? '+' : '') + delta);
      }
      button(result, 'bandReview', tr('마디별 분석', 'Review each bar'), () => inspect(record));
      tourPanel(result, ui, record.state);
      send(result, record);
    }, rival ? () => inspect(rival) : walk, rival);
  }
  return { library, perform };
}
