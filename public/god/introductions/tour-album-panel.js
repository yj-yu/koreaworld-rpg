import { albumStats, pairAlbums, reviewQueue, tourTrack } from './tour-album.js';
import { listeningRoom } from './tour-listen.js';
import { feedback, practice } from './band-practice.js';
import { transferControls } from './transfer-controls.js';

export function albumPanel(root, ui, helpers, run, others, leave) {
  const { tr, add } = ui;
  const { button, select, heading, title, label, day, parseCode } = helpers;
  const tracks = run.shows.map(tourTrack);
  const tools = transferControls(add, 'SET1 / FIX1');
  const name = t => day(t.day) + ' / ' + label(t.index);
  const grade = t => t.stats.points + '/32' + tr(' / 관객 ', ' / Audience ') + t.stats.listeners;
  const diff = n => (n > 0 ? '+' : '') + n;
  const duration = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  let width = 4;
  function summary(parent, list) {
    const data = albumStats(list);
    add(parent, 'strong', list.length + tr('곡 / ', ' tracks / ') + duration(data.duration) + ' / ' +
      data.points + '/' + list.length * 32);
    add(parent, 'p', tr('누적 관객 ', 'Total listeners ') + data.listeners + tr(' / 앙코르 ', ' / Encores ') + data.encores +
      tr(' / 최고 연속 ', ' / Best streak ') + data.best);
    add(parent, 'p', tr('정확 ', 'Perfect ') + data.perfect + tr(' / 근접 ', ' / Close ') + data.near +
      tr(' / 놓침 ', ' / Missed ') + data.missed);
    if (data.absolute !== null) {
      add(parent, 'p', tr('성공한 박수의 평균 절대 오차 ', 'Mean absolute error on hits ') + data.absolute + ' ms' +
        tr(' / 평균 방향 ', ' / Average bias ') + feedback(tr, data.bias));
    }
  }
  function listen(track) {
    listeningRoom(root, ui, helpers, tracks, tracks.indexOf(track), home, inspect);
  }
  function home() {
    heading(title(run.index));
    button(root, 'AlbumExit', tr('순회표로', 'Itinerary'), leave);
    button(root, 'AlbumPlay', tr('이어 듣기', 'Play album'), () => listen(tracks[0]));
    button(root, 'AlbumCompare', tr('다른 녹음과 비교', 'Compare albums'), chooseRival);
    button(root, 'AlbumStudy', tr('연습할 구간', 'Practice list'), study);
    summary(add(root, 'article'), tracks);
    for (const track of tracks) {
      const row = add(root, 'article');
      add(row, 'strong', name(track));
      add(row, 'p', grade(track) + ' / ' + track.score.bpm + ' BPM');
      button(row, 'AlbumHear' + track.day, tr('이 곡부터', 'Play from here'), () => listen(track));
      button(row, 'AlbumDetail' + track.day, tr('마디별 보기', 'Bar details'), () => inspect(track));
    }
  }
  function rehearse(track, range, back) {
    heading(name(track));
    practice(root, { ...ui, button: tools.button }, track, back, range);
  }
  function study(page = 0) {
    heading(tr('연습할 구간', 'Practice list'));
    button(root, 'AlbumHome', tr('앨범으로', 'Album'), home);
    select(root, 'AlbumWidth', tr('구간 길이', 'Section length'), [1, 2, 4].map(n =>
      [n, n + tr('마디', n === 1 ? ' bar' : ' bars')]), width, n => { width = Number(n); study(); });
    const list = reviewQueue(tracks, width);
    add(root, 'p', list.length ? tr('잃은 점수가 큰 구간부터 표시합니다. 동점이면 놓친 박수가 많은 구간을 먼저 보여줍니다.',
      'Most points lost first. Missed claps break ties.') : tr('모든 마디에서 만점입니다.', 'Every bar is perfect.'));
    const content = add(root, 'section');
    function render() {
      content.replaceChildren();
      const pages = Math.ceil(list.length / 6);
      if (pages > 1) {
        const nav = add(content, 'nav');
        button(nav, 'AlbumPrev', tr('이전', 'Previous'), () => { page--; render(); }, page === 0);
        add(nav, 'span', (page + 1) + '/' + pages);
        button(nav, 'AlbumNext', tr('다음', 'Next'), () => { page++; render(); }, page + 1 >= pages);
      }
      for (const [i, item] of list.slice(page * 6, page * 6 + 6).entries()) {
        const row = add(content, 'article');
        add(row, 'strong', name(item.track));
        add(row, 'p', tr('마디 ', 'Bars ') + (item.first + 1) + ' ~ ' + (item.first + width) +
          tr(' / 놓침 ', ' / Missed ') + item.misses + ' / ' + (width * 2 - item.lost) + '/' + width * 2);
        button(row, 'AlbumTrain' + i, tr('연습', 'Practice'), () => rehearse(item.track, item, () => study(page)));
      }
    }
    render();
  }
  function inspect(track) {
    heading(name(track));
    button(root, 'AlbumHome', tr('앨범으로', 'Album'), home);
    button(root, 'AlbumReplay', tr('듣기', 'Listen'), () => listen(track));
    summary(add(root, 'article'), [track]);
    add(root, 'p', tr('마디를 눌러 해당 구간을 연습하세요. 관객 수는 마디가 끝나는 시점 기준입니다.',
      'Choose a bar to practise it. Audience counts are measured at the end of each bar.'));
    const grid = add(root, 'div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(124px,100%),1fr));gap:6px';
    for (const [i, bar] of track.bars.entries()) {
      const control = button(grid, 'AlbumBar' + i, (i + 1) + '. ' + feedback(tr, bar.ms) + ' / ' + bar.value +
        tr('점 / 관객 ', ' pts / Audience ') + bar.listeners, () =>
        rehearse(track, { first: i, width: 1 }, () => inspect(track)));
      control.style.borderColor = ['#ff9492', '#ffda88', '#88dbb5'][bar.value];
    }
  }
  function chooseRival() {
    heading(tr('다른 녹음과 비교', 'Compare albums'));
    button(root, 'AlbumHome', tr('앨범으로', 'Album'), home);
    add(root, 'p', tr('공연 순서가 달라도 같은 공연끼리 비교합니다. 일반 순회와 복구 기록 모두 사용할 수 있습니다.',
      'Match the same shows in any order. Use a regular or recovered tour.'));
    const input = tools.area(root, 'albumIn', tr('비교할 녹음 코드', 'Recording code to compare'));
    const note = add(root, 'p');
    note.setAttribute('role', 'status');
    note.dataset.key = 'albumNotice';
    button(root, 'AlbumRead', tr('비교하기', 'Compare'), () => {
      const next = parseCode(input.value);
      if (!next?.shows.length) {
        note.textContent = tr('마친 공연이 있는 녹음 코드를 확인하세요.', 'Check the code and include a completed show.');
      } else compare(next);
    });
    for (const [i, other] of others.entries()) {
      button(root, 'AlbumLocal' + i, title(other.index) + (other.repair ? tr(' / 복구', ' / Recovered') : '') +
        ' / ' + other.shows.length + tr('곡 / ', ' tracks / ') + other.total.points, () => compare(other));
    }
  }
  function compare(other) {
    const rivals = other.shows.map(tourTrack);
    const result = pairAlbums(tracks, rivals);
    heading(tr('공통 공연 ', 'Shared shows ') + result.common.length);
    button(root, 'AlbumAgain', tr('다른 녹음', 'Change album'), chooseRival);
    button(root, 'AlbumHome', tr('앨범으로', 'Album'), home);
    if (result.common.length) {
      const total = add(root, 'article');
      total.dataset.key = 'albumDelta';
      add(total, 'strong', tr('현재 앨범에서 비교 앨범을 뺀 값', 'Current album minus comparison'));
      add(total, 'p', tr('점수 ', 'Points ') + diff(result.left.points - result.right.points) +
        tr(' / 누적 관객 ', ' / Total audience ') + diff(result.left.listeners - result.right.listeners));
      add(total, 'small', tr('관객 수에는 공연 전 연습 보너스도 반영됩니다.',
        'The pre-show rehearsal bonus also affects audience size.'));
    }
    for (const { track, rival, bars } of result.common) {
      const row = add(root, 'article');
      add(row, 'strong', label(track.index));
      for (const [t, side] of [[track, tr('현재', 'Current')], [rival, tr('비교', 'Other')]]) {
        add(row, 'p', side + ' / ' + day(t.day) + ' / ' + grade(t) +
          (t.state.practiced ? tr(' / 연습 보너스', ' / Rehearsed') : ''));
      }
      const details = add(row, 'details');
      add(details, 'summary', tr('마디별 박수와 점수 차이', 'Clap timing and point differences'));
      for (const [i, bar] of bars.entries()) {
        add(details, 'p', (i + 1) + '. ' + feedback(tr, track.bars[i].ms) + ' / ' + feedback(tr, rival.bars[i].ms) +
          tr(' / 점수 차이 ', ' / Points ') + diff(bar.value) + tr(' / 관객 차이 ', ' / Audience ') + diff(bar.listeners));
      }
      button(row, 'AlbumLeft' + track.day, tr('현재 녹음', 'Play current'), () =>
        listeningRoom(root, ui, helpers, [track], 0, () => compare(other), inspect));
      button(row, 'AlbumRight' + track.day, tr('비교 녹음', 'Play other'), () =>
        listeningRoom(root, ui, helpers, [rival], 0, () => compare(other), null));
    }
    for (const [list, side] of [[result.solo, tr('현재만', 'Current only')], [result.unmatched, tr('비교만', 'Other only')]]) {
      if (list.length) add(root, 'p', side + ' / ' + list.map(t => label(t.index)).join(', '));
    }
  }
  home();
}
