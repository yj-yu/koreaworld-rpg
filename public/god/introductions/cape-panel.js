import { places, lanes, walkingOptions, walk, photoOptions, photoGuide, walkBook,
  filmSize, capacity, outingMinutes } from './cape-walk.js';
import { landscape, contactSheet } from './cape-print.js';
import { clock } from './south-card.js';

const lighting = {
  early: ['오전 10시까지', 'Until 10 am'], noon: ['10시 30분부터 14시 15분까지', '10:30 to 14:15'],
  late: ['오후 2시부터', 'After 2 pm'], ebb: ['물이 빠질 때', 'Low water'], flood: ['물이 찰 때', 'High water'],
};
export function fieldTrip(depart, mode, code = '') {
  const history = walkBook(depart, code);
  return history && { history, index: mode === 'review' ? history.length - 1 : 0, mode, goal: 0 };
}

function map(el, s, tr, add) {
  const surface = add(el, 'div');
  surface.style.cssText = 'position:relative;max-width:410px;margin:auto;aspect-ratio:1/1.32;background:#0c1c25';
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:100%;height:100%';
  surface.append(svg);
  const visit = 'A' + s.code.replace(/[pw]/g, '');
  for (const [id, next] of Object.entries(lanes)) {
    const [ko, en, x, y] = places[id];
    for (const [to, , , tidal] of next) {
      const l = document.createElementNS(ns, 'line');
      l.setAttribute('x1', x);
      l.setAttribute('y1', y);
      l.setAttribute('x2', places[to][2]);
      l.setAttribute('y2', places[to][3]);
      const used = visit.includes(id + to);
      l.setAttribute('stroke', used ? '#92efc7' : tidal ? '#78ccee' : '#547884');
      l.setAttribute('stroke-width', used ? '1.5' : '.7');
      if (tidal) l.setAttribute('stroke-dasharray', '2 1');
      svg.append(l);
    }
    const label = add(surface, 'span', tr(ko, en) + (places[id][7] ? ' +' : ''));
    label.style.cssText = 'position:absolute;transform:translate(-50%,-50%);width:31%;font-size:12px;text-align:center;' +
      'line-height:1.25;padding:5px 0;border-radius:5px;left:' + x + '%;top:' + y + '%;background:' +
      (id === s.place ? '#ffd891;color:#132127' : visit.includes(id) ? '#296457' : '#25424b');
  }
}

export function capePanel(ui, run, leave, settle) {
  const { main, add, tr, action, select } = ui;
  const { mode, history, index } = run;
  const s = history[index];
  const view = mode === 'review', demo = mode === 'practice';
  const when = t => clock(t, tr);
  const name = id => tr(...places[id].slice(0, 2));
  const title = id => tr(...places[id].slice(4, 6));
  const duration = n => n + tr('분', ' min');
  const left = s.depart + outingMinutes - s.time;
  const heading = add(main, 'nav');
  action(heading, 'southLeaveCape', tr('여행으로', 'Back to trip'), leave);
  add(heading, 'strong', view ? tr('촬영 기록', 'Photo log') : demo ? tr('연습', 'Practice') : tr('땅끝 도보', 'Cape walk'));
  const status = add(main, 'p', name(s.place) + ' / ' + when(s.time) + ' / ' + duration(left));
  status.dataset.key = 'capeStatus';
  status.setAttribute('role', 'status');
  const picture = add(main, 'canvas');
  picture.dataset.key = 'capeScene';
  picture.width = 720;
  picture.height = 400;
  picture.setAttribute('aria-label', name(s.place) + ' / ' + when(s.time));
  picture.style.cssText = 'display:block;width:100%;max-width:540px;margin:4px auto;border-radius:10px';
  landscape(picture.getContext('2d'), s);
  add(main, 'strong', tr('물 ', 'Water ') + s.water + '/' + capacity +
    tr(' / 촬영 ', ' / Shots ') + s.shots.length + '/' + filmSize + ' / ★ ' + s.score);
  const undo = add(main, 'nav');
  action(undo, 'southWalkBack', view ? tr('이전', 'Previous') : tr('되돌리기', 'Undo'), () => run.index--, index === 0);
  action(undo, 'southWalkNext', view ? tr('다음', 'Next') : tr('다시', 'Redo'),
    () => run.index++, index + 1 === history.length);
  function take(key) {
    if (view) return;
    const next = walk(s, key);
    if (!next) return;
    history.splice(index + 1, Infinity, next);
    run.index++;
  }
  const guide = photoGuide(s, run.goal ? 'time' : 'album');
  if (s.place === 'O') {
    const complete = add(main, 'article');
    complete.dataset.key = 'capeDone';
    add(complete, 'strong', tr('땅끝에 도착했습니다!', 'Reached the cape!'));
    if (!demo && !view) {
      add(complete, 'small', tr('남은 시간은 전망대에서 보냅니다. 도보 종료 ', 'Stay at the lookout until ') + when(s.depart + outingMinutes));
      action(complete, 'southWalkFinish', tr('기록하고 여행 마치기', 'Record and finish trip'), () => settle(s.code)).className = 'go';
    }
    if (demo) action(complete, 'southWalkAgain', tr('같은 시각 다시 걷기', 'Walk again'), () => {
      history.splice(1);
      run.index = 0;
    });
  }
  if (!view && guide?.code) {
    const key = guide.code[0];
    const hint = key === 'p' ? tr('지금 촬영', 'Shoot now') : key === 'w' ? tr('기다려 촬영', 'Wait for light') : name(key);
    const advice = add(main, 'nav');
    select(advice, 'southWalkGoal', tr('안내 기준', 'Guide by'),
      [tr('사진 우선', 'Best photos'), tr('시간 우선', 'Quickest')], run.goal, i => { run.goal = i; });
    action(advice, 'southWalkHint', tr('추천 / ', 'Next / ') + hint, () => take(key));
    add(main, 'small', tr('예상 도착 ', 'Projected arrival ') + when(guide.finish) + ' / ★ ' + (s.score + guide.points));
  } else if (!view && !guide) {
    add(main, 'p', tr('여기서는 완주할 수 없습니다. 한 수 되돌리세요.', 'No route left. Undo a move.'), 'warn');
  }
  const guidebook = add(main, 'details');
  add(guidebook, 'summary', tr('길 안내와 물때 지도', 'Trail guide and tide map'));
  add(guidebook, 'p', tr('가상 물때입니다. 파란 점선은 건너는 내내 물이 빠져 있어야 합니다. 늦으면 다음 물때까지 자동으로 기다립니다. + 표시에서 물을 채웁니다.',
    'Fictional tides. Dashed crossings require low water all the way. You wait for the next opening if needed. Refill at + signs.'));
  add(guidebook, 'small', tr('사진 한 장은 10분입니다. 빛과 물때가 맞으면 별 세 개를 얻습니다. 연습은 여행에 영향을 주지 않습니다.',
    'Each shot costs 10 minutes. Get three stars in the right light or tide. Practice leaves your trip unchanged.'));
  for (const offset of [0, 360]) {
    const low = s.depart - s.depart % 1440 + s.low + offset;
    add(guidebook, 'small', tr('썰물 ', 'Low water ') + when(low - 90) + ' → ' + when(low + 90));
  }
  map(guidebook, s, tr, add);
  if (!view && s.place !== 'A') {
    const shoot = photoOptions(s);
    const done = s.shots.find(p => p.place === s.place);
    const frame = add(main, 'article');
    add(frame, 'strong', title(s.place));
    add(frame, 'small', tr(...lighting[places[s.place][6]]));
    if (done) add(frame, 'p', when(done.time) + ' ' + '★'.repeat(done.points));
    else if (!shoot.length) add(frame, 'small', s.shots.length === filmSize ?
      tr('필름을 다 썼습니다.', 'Film is full.') : tr('촬영 시간 부족', 'No time for a shot'));
    for (const photo of shoot) {
      const label = photo.key === 'p' ? tr('지금 촬영', 'Shoot now') : tr('대기 후 촬영 ', 'Wait and shoot ') + when(photo.start);
      action(frame, 'southPhoto-' + photo.key, label + ' / ' + '★'.repeat(photo.points), () => take(photo.key));
    }
  }
  if (!view) for (const a of walkingOptions(s)) {
    const box = add(main, 'article');
    action(box, 'southPath-' + a.to, '→ ' + name(a.to) + (places[a.to][7] ? ' +' : ''), () => take(a.to), !!a.reason);
    add(box, 'small', duration(a.duration) + tr(' / 물 ', ' / Water ') + a.water +
      (a.start > s.time ? tr(' / 물때 대기 ', ' / Tide wait ') + duration(a.start - s.time) : ''));
    if (a.reason) add(box, 'small', a.reason === 'dry' ? tr('물 부족', 'Not enough water') : tr('시간 부족', 'Too late'), 'warn');
  }
  if (!s.shots.length) return;
  const album = add(main, 'details');
  album.dataset.key = 'capeAlbum';
  album.open = s.place === 'O';
  add(album, 'summary', tr('내 사진첩', 'My prints'));
  const page = add(album, 'canvas');
  let painted = false;
  const print = () => {
    if (painted) return;
    contactSheet(page, s, tr, when);
    painted = true;
  };
  album.ontoggle = () => { if (album.open) print(); };
  if (album.open) print();
  const save = add(album, 'a', tr('사진첩 저장 (PNG)', 'Save prints (PNG)'));
  save.style.color = '#acedd6';
  save.download = 'cape-prints.png';
  save.href = '#';
  save.onclick = () => { print(); save.href = page.toDataURL('image/png'); };
}
