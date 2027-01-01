import { element as el, button, select, navigation } from '../directory-controls.js';
import { englishSite } from '../heritage-directory-core.js';
import { libraryFile, libraryAreas } from '../reading-areas.js';
import { libraryRows } from '../reading-catalog.js';
import { dispatch, distance, nearbyStop, pin, REACH, shifts } from './dispatch.js';
import { startRun, counter, handoff, terminal, planner, count, packRun } from './run.js';
import { cityJournal } from './storage.js';
import { requests } from './readers.js';
import { conservationReport, bindery } from './bindery.js';
import { achievements } from './achievements.js';

const names = {
  exchange: ['두 곳 맞교환', 'Two-way exchange'],
  collection: ['동네 순회', 'Neighborhood pickup'],
  circuit: ['분관 연결', 'Branch circuit'],
  festival: ['다섯 곳 책 축제', 'Five-library festival']
};
const metres = n => n < 1000 ? Math.round(n) + ' m' : (n / 1000).toFixed(2) + ' km';

export async function openRelay({ panel, dialog, options, cd, region, signal, back, en }) {
  const lang = en ? 1 : 0;
  const label = row => en ? row.en : row.name;
  const position = () => window.__game?.st?.pos || options.position;
  const live = () => !signal.aborted && dialog.open && dialog.contains(panel);
  const action = (parent, title, handler, style = 'relay-link') => {
    const b = button(parent, title, () => {
      if (live() && panel.contains(b) && !b.disabled) handler();
    });
    b.className = style;
    return b;
  };
  let journal;
  try { journal = cityJournal(cd?.core?.saved, window.localStorage); }
  catch { journal = null; }
  const active = journal?.active();
  let area = active?.region || region;
  const source = libraryAreas.find(([id]) => id === area);
  let route, state, letters, optimal, alert, selected;
  function page(title, displayArea = area) {
    panel.replaceChildren();
    const bar = el('div', panel, null, 'md-bar');
    action(bar, en ? 'Back to directory' : '도서관 목록으로', back);
    const displayName = libraryAreas.find(([id])=>id === displayArea)?.[lang];
    if (displayName) el('small', bar, displayName);
    const heading = el('h2', panel, title);
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    alert = el('div', panel);
    alert.setAttribute('role', 'alert');
    dialog.scrollTop = 0;
  }
  function problem(text) {
    alert.textContent = text;
    dialog.scrollTop = 0;
  }
  function saveFailed() {
    problem(en ? 'Could not save. Check your storage and reopen the directory before continuing.'
      : '저장하지 못했습니다. 저장 공간을 확인하고 도서관 목록을 다시 열어 주세요.');
  }
  function details(title) {
    const box = el('details', panel);
    el('summary', box, title);
    return box;
  }
  function exhibit(parent, region, key, leave) {
    const saved = journal.shelf(region, key);
    const title = saved ? (en ? 'Revisit exhibit' : '전시 다시 보기') : (en ? 'Arrange exhibit' : '전시 배치하기');
    const trigger = action(parent, title, async () => {
      trigger.disabled = true;
      try {
        const { displayBooks } = await import('./display.js');
        if (!live() || !panel.contains(trigger)) return;
        displayBooks({ region, key, journal, panel, en, action, page, leave, saveFailed });
      } catch {
        if (!live()) return;
        trigger.disabled = false;
        problem(en ? 'Could not open the exhibit.' : '전시를 열지 못했습니다.');
      }
    });
  }
  function replayButton(parent, trip, run, leave, region = area, catalogue = rows) {
    const trigger = action(parent,en ? 'Review delivery' : '운송 복기',async()=>{
      trigger.disabled = true;
      try {
        const {review} = await import('./review.js');
        if (!live() || !panel.contains(trigger)) return;
        review({ route:trip, region, run, page, action, panel, leave, label, metres, en,
          retry:plan=>{
            const start = startRun();
            if (!journal.guide(region,trip,start,plan)) return saveFailed();
            area = region;
            rows = catalogue;
            prepare(trip);
            state = start;
            draw();
          } });
      } catch {
        if (!live()) return;
        trigger.disabled = false;
        problem(en ? 'Could not open the route.' : '운송 기록을 열지 못했습니다.');
      }
    });
  }
  function overview() {
    const records = journal.records();
    const goals = achievements(records);
    const won = goals.filter(g => g.progress >= g.target).length;
    const box = details((en ? 'Reading badges ' : '운송 배지 ') + won + ' / ' + goals.length);
    el('small', box, en ? 'Based on the last 64 distinct routes saved on this device.'
      : '이 기기에 저장한 최근 64개 경로의 최고 기록으로 집계합니다.');
    for (const goal of goals) {
      const row = el('article', box);
      el('strong', row, goal.title[lang]);
      el('small', row, goal.description[lang]);
      const gauge = el('progress', row);
      gauge.setAttribute('aria-label', goal.title[lang]);
      gauge.max = goal.target;
      gauge.value = goal.progress;
      el('span', row, goal.progress + ' / ' + goal.target);
    }
    if (!records.length) return;
    const history = details(en ? 'Best routes' : '경로별 최고 기록');
    // Only load remote names on demand. Browsing a record must not switch
    // the current signup or start a trip in another region.
    const groups = new Map();
    for (const record of records) {
      if (!groups.has(record.region)) groups.set(record.region, []);
      groups.get(record.region).push(record);
    }
    for (const [region, trips] of groups) {
      const source = libraryAreas.find(([key])=>key===region);
      if (!source) continue;
      const group = el('section',history);
      el('h3',group,source[lang] + ' (' + trips.length + ')');
      const status = el('div',group);
      status.setAttribute('role','status');
      const list = el('div',group);
      function show(catalogue) {
        list.replaceChildren();
        for (const record of trips) {
          const home = catalogue?.find(r=>pin(r)===record.key.split('/')[1]);
          const entry = el('article',list);
          if (home) el('strong',entry,label(home));
          el('div',entry,names[record.mode][lang] + ' / ' + metres(record.metres));
          if (journal.preserved(region,record.key))
            el('small',entry,en ? 'Protected delivery achieved' : '보호 운송 달성');
          exhibit(entry,region,record.key,signup);
          if (catalogue) {
            const trip = home && dispatch(catalogue,home,record.mode);
            if (trip?.key === record.key)
              replayButton(entry,trip,journal.best(region,trip.key),signup,region,catalogue);
            else el('small',entry,en ? 'The directory changed. Replay unavailable.' :
              '도서관 목록이 바뀌어 복기할 수 없습니다.');
          }
          el('small',entry,en ? record.visits + ' visits' : '인계 ' + record.visits + '회');
        }
      }
      if (region===area) { show(rows); continue; }
      show(null);
      const load = action(group,en ? 'Load ' + source[lang] + ' routes' : region + ' 경로 불러오기',async()=>{
        load.disabled = true;
        status.textContent = en ? 'Loading libraries' : '도서관 불러오는 중';
        try {
          const catalogue = await readRegion(source);
          if (!live() || !panel.contains(load)) return;
          show(catalogue);
          status.textContent = en ? 'Routes loaded' : '경로를 불러왔습니다';
          load.remove();
          list.tabIndex = -1;
          list.focus({preventScroll:true});
        } catch {
          if (!live() || !panel.contains(load)) return;
          load.disabled = false;
          status.textContent = en ? 'Could not load this region. Try again.' :
            '이 권역의 도서관을 불러오지 못했습니다. 다시 시도해 주세요.';
        }
      });
      group.insertBefore(load,list);
    }
  }
  async function readRegion(source) {
    const data = await (await libraryFile(source[2],{signal})).json();
    return libraryRows(data,source[0],position(),s=>englishSite(s,window.__i18n));
  }
  function confirmDiscard(restore) {
    page(en ? 'End this shift?' : '이번 운송을 그만둘까요?');
    el('p', panel, en ? 'Only this unfinished route will be removed. Completed routes will stay.'
      : '진행 중인 운송만 지워집니다. 완주한 경로 기록은 남습니다.');
    action(panel, en ? 'Keep this trip' : '운송 유지', restore, 'relay-main');
    action(panel, en ? 'Remove unfinished trip' : '진행 중인 운송 삭제', () => {
      if (journal.discard()) back();
      else saveFailed();
    });
  }
  function missing() {
    page(en ? 'The library list has changed' : '도서관 목록이 바뀌었습니다');
    el('p', panel, en ? 'This route cannot be restored from the current directory. Your trip is still saved.'
      : '현재 목록으로 경로를 복원할 수 없습니다. 기존 진행 기록은 남아 있습니다.');
    action(panel, en ? 'Review cancellation' : '운송 중단 확인', () => confirmDiscard(missing));
  }
  function prepare(next) {
    route = next;
    optimal = planner(route);
    letters = requests(route, area);
  }
  async function chooseRegion(region,mode,restore) {
    if (journal.active()) return;
    if (region===area) return signup(mode);
    const destination = libraryAreas.find(([key])=>key===region);
    page(en ? 'Loading libraries' : '도서관 불러오는 중',region);
    const cancel = action(panel,en ? 'Go back' : '돌아가기',restore);
    try {
      const found = await readRegion(destination);
      if (!live() || !panel.contains(cancel)) return;
      area = region;
      rows = found;
      signup(mode);
    } catch {
      if (!live() || !panel.contains(cancel)) return;
      problem(en ? 'Could not load this region.' : '이 권역의 도서관을 불러오지 못했습니다.');
      action(panel,en ? 'Retry' : '다시 시도',()=>chooseRegion(region,mode,restore));
    }
  }
  function collection(parent, leave) {
    const mail = action(parent,en ? 'Lost parcel mysteries' : '분실 소포 추리 수첩',async()=>{
      mail.disabled = true;
      try {
        const {mailroom} = await import('./mailroom.js');
        if (!live() || !panel.contains(mail)) return;
        mailroom({panel,journal,en,area,page,action,leave,choose:chooseRegion,names,saveFailed});
      } catch {
        if (!live() || !panel.contains(mail)) return;
        mail.disabled = false;
        problem(en ? 'Could not open the mailroom.' : '우편실을 열지 못했습니다.');
      }
    });
    const press = action(parent,en ? 'Bookbinding studio' : '손제본 공방',async()=>{
      press.disabled = true;
      try {
        const {studio} = await import('./studio.js');
        if (!live() || !panel.contains(press)) return;
        studio({panel,journal,en,area,page,action,leave,choose:chooseRegion,names,saveFailed});
      } catch {
        if (!live()) return;
        press.disabled = false;
        problem(en ? 'Could not open the studio.' : '공방을 열지 못했습니다.');
      }
    });
    const theater = action(parent,en ? 'Traveling paper theater' : '전국 순회 종이극장',async()=>{
      theater.disabled = true;
      try {
        const {tour} = await import('./tour.js');
        if (!live() || !panel.contains(theater)) return;
        tour({panel,journal,en,area,page,action,leave,choose:chooseRegion,names,saveFailed});
      } catch {
        if (!live()) return;
        theater.disabled = false;
        problem(en ? 'Could not open theater.' : '극장을 열지 못했습니다.');
      }
    });
    const launch = action(parent, en ? 'Readers’ anthology' : '독자가 쓴 이야기', async () => {
      launch.disabled = true;
      try {
        const { anthology } = await import('./anthology.js');
        if (!live() || !panel.contains(launch)) return;
        anthology({ journal, panel, en, action, page, leave, saveFailed, area, names, choose:chooseRegion });
      } catch {
        if (!live()) return;
        launch.disabled = false;
        problem(en ? 'Could not open the anthology.' : '작품집을 열지 못했습니다.');
      }
    });
  }
  function night(parent,context) {
    const launch = action(parent,en ? 'Night delivery' : '야간 배송',async()=>{
      launch.disabled = true;
      try {
        const {nightBoard} = await import('./night-board.js');
        if (!live() || !panel.contains(launch)) return;
        nightBoard(context);
      } catch {
        if (!live()) return;
        launch.disabled = false;
        problem(en ? 'Could not open timetable.' : '시간표를 열지 못했습니다.');
      }
    });
  }
  function practice(parent,start,leave) {
    const apply = plan=>{
      if (!journal.guide(area,route,start,plan)) return saveFailed();
      state = start;
      draw();
    };
    const context = { route,start,letters,panel,en,label,metres,action,page,leave,apply };
    night(parent,context);
    const trigger = action(parent,en ? 'Practice route' : '경로 연습',async()=>{
      trigger.disabled = true;
      try {
        const { workshop } = await import('./workbench.js');
        if (!live() || !panel.contains(trigger)) return;
        workshop({ ...context, guided:journal.plan(route) });
      } catch {
        if (!live()) return;
        trigger.disabled = false;
        problem(en ? 'Could not open practice.' : '경로 연습을 열지 못했습니다.');
      }
    });
    action(parent,en ? 'Rare book delivery' : '희귀본 보호 운송',()=>{
      bindery({ ...context, previous:journal.preserved(area,route.key) });
    });
  }
  function signup(preferred,homeIndex) {
    page(en ? 'Carry books between libraries' : '도서관 사이에 책을 배달하세요');
    el('p', panel, en ? 'Choose a starting library. Pick up requests, deliver each book and return to the start.'
      : '출발 도서관을 정하고 책을 수거하세요. 신청한 도서관에 모두 전달한 뒤 출발지로 돌아오면 됩니다.');
    el('small', panel, en ? 'The library pins are real. The books, readers and orders are fictional.'
      : '도서관 위치는 실제 자료입니다. 책과 독자, 주문은 게임 속 설정입니다.');
    el('h3', panel, en ? 'Starting library' : '출발 도서관');
    const home = select(panel, rows.map((row,i) => [String(i), label(row) + ' / ' + metres(row.distance)]));
    if (homeIndex !== undefined) home.value = homeIndex;
    home.setAttribute('aria-label', en ? 'Starting library' : '출발 도서관');
    const mode = select(panel, Object.keys(shifts).map(k => [k, names[k][lang]]));
    mode.setAttribute('aria-label', en ? 'Shift' : '운송 유형');
    if (Object.hasOwn(shifts,preferred)) mode.value = preferred;
    const preview = el('div', panel);
    function update() {
      preview.replaceChildren();
      const next = dispatch(rows, rows[Number(home.value)], mode.value);
      if (!next) {
        el('p', preview, en ? 'Choose another library or a shorter route.' : '다른 도서관이나 짧은 경로를 선택해 주세요.');
        return;
      }
      prepare(next);
      const { capacity, orders, stops } = route;
      el('h3', preview, en ? orders.length + ' books / bag holds ' + capacity
        : '주문 ' + orders.length + '권 / 가방 정원 ' + capacity + '권');
      el('p', preview, stops.map(label).join(' / '));
      const goal = optimal(startRun());
      el('small', preview, (en ? 'Shortest straight-line circuit ' : '최단 직선 순회 거리 ') + metres(goal.metres));
      el('div', preview, letters[0].request[lang], 'relay-note');
      action(preview, en ? 'Start delivery' : '운송 시작', () => {
        const first = startRun();
        if (!journal.save(area, route, first)) return saveFailed();
        state = first;
        draw();
      }, 'relay-main');
      practice(preview,startRun(),()=>signup(mode.value,home.value));
    }
    home.onchange = mode.onchange = update;
    update();
    collection(panel,signup);
    overview();
  }

  function showLetter(parent, index, delivered) {
    const letter = letters[index];
    const message = el('div', parent, null, 'relay-note');
    el('b', message, letter.title[lang]);
    el('div', message, letter[delivered ? 'thanks' : 'request'][lang]);
    el('small', message, letter.reader[lang]);
  }
  function ledger() {
    const list = details(en ? 'Orders and replies' : '신청 목록과 답장');
    for (const { index, from, to } of route.orders) {
      const done = state.delivered & (1 << index);
      const carrying = state.bag & (1 << index);
      const part = el('article', list);
      el('strong', part, done ? (en ? 'Delivered' : '전달 완료') :
        carrying ? (en ? 'In the bag' : '운송 중') : (en ? 'Waiting' : '수거 대기'));
      el('small', part, label(route.stops[from]) + ' → ' + label(route.stops[to]));
      showLetter(part, index, done);
    }
  }
  function record(at, take) {
    const next = handoff(route, state, position(), at, take);
    if (next.error) {
      draw();
      problem(en ? 'Check your position and bag, then try again.' : '위치와 가방을 확인하고 다시 시도하세요.');
      return;
    }
    const following = journal.plan(route);
    if (!journal.save(area, route, next)) return saveFailed();
    const justDelivered = state.delivered ^ next.delivered;
    state = next;
    draw(justDelivered);
    if (following && !terminal(route,next) && !journal.plan(route))
      problem(en ? 'Your pickup changed. Guidance now uses the shortest remaining route.' :
        '인계가 계획과 달라져 남은 최단 경로로 안내합니다.');
  }
  function desk(at, hint) {
    const { arrivals, waiting, free } = counter(route, state, at);
    if (!arrivals && !waiting && !(at === 0 && state.delivered === route.full)) return;
    const box = el('div', panel, null, 'relay-stop');
    el('h3', box, label(route.stops[at]));
    if (arrivals) {
      const titles = letters.filter((_,i) => arrivals & (1 << i)).map(l => l.title[lang]);
      el('div', box, (en ? 'Hand in ' : '전달할 책 ') + titles.join(', '));
    }
    const choices = [];
    selected = hint?.at === at ? hint.take : 0;
    for (const {index, to} of route.orders) {
      const bit = 1 << index;
      if (!(waiting & bit)) continue;
      const line = el('label', box);
      const input = el('input', line);
      input.type = 'checkbox';
      input.checked = !!(selected & bit);
      const text = el('span', line, letters[index].title[lang]);
      el('small', text, '→ ' + label(route.stops[to]));
      choices.push(input);
      input.onchange = () => {
        selected = input.checked ? selected | bit : selected & ~bit;
        sync();
      };
    }
    const summary = el('small', box);
    const finish = at === 0 && (arrivals | state.delivered) === route.full;
    const submit = action(box, finish ? (en ? 'Finish shift' : '운송 마치기') :
      (en ? 'Confirm handoff' : '수거와 전달 확정'), () => record(at, selected), 'relay-main');
    function sync() {
      for (const input of choices) input.disabled = !input.checked && count(selected) >= free;
      submit.disabled = !finish && !arrivals && !selected;
      summary.textContent = waiting ? (en ? 'Pick up ' : '수거 선택 ') + count(selected) + ' / ' + free : '';
    }
    sync();
  }
  function draw(delivered = 0) {
    const done = terminal(route, state);
    page(done ? (en ? 'Back at the library' : '출발 도서관에 돌아왔어요') : names[route.mode][lang]);
    const info = el('div', panel);
    const deliveredCount = count(state.delivered) + ' / ' + letters.length;
    el('strong', info, (en ? 'Delivered ' : '전달 ') + deliveredCount);
    el('span', info, (en ? '    Bag ' : '    가방 ') + count(state.bag) + ' / ' + route.capacity);
    const progress = el('progress', panel);
    progress.max = letters.length;
    progress.value = count(state.delivered);
    progress.setAttribute('aria-label', en ? 'Books delivered' : '전달한 책');
    for (const {index} of route.orders) if (delivered & (1 << index)) showLetter(panel,index,true);
    if (done) {
      const best = optimal(startRun());
      el('h3', panel, (en ? 'Your circuit ' : '이번 순회 거리 ') + metres(state.metres));
      el('p', panel, (en ? 'Shortest straight-line circuit ' : '최단 직선 순회 거리 ') + metres(best.metres));
      if (state.metres <= best.metres + 1e-6)
        el('strong', panel, en ? 'You matched the shortest route.' : '최단 경로로 운송했습니다.');
      replayButton(panel,route,packRun(route,state),()=>draw());
      exhibit(panel, area, route.key, () => draw());
      night(panel,{route,start:state,letters,panel,en,label,metres,action,page,leave:()=>draw()});
      collection(panel, () => draw());
      action(panel, en ? 'Pick another shift' : '다음 운송 고르기', signup, 'relay-main');
      ledger();
      conservationReport(panel,route,state,letters,en,label);
      overview();
      return;
    }
    const at = nearbyStop(route, position());
    const hint = optimal(state);
    const plan = journal.plan(route);
    const step = plan?.log[state.log.length];
    const move = step ? { at:step[0], take:step[1] } : hint.move;
    if (plan) {
      el('p',panel,(en ? 'Your plan, remaining ' : '내 계획의 남은 거리 ') +
        metres(plan.metres-state.metres), 'relay-note');
      action(panel,en ? 'Stop following plan' : '계획 안내 해제',()=>{
        if (!journal.unguided()) return saveFailed();
        draw();
      });
    }
    const starting = !state.log.length;
    if (at !== -1 && (!starting || at === 0)) desk(at, move);
    if (starting && at !== 0)
      el('p', panel, en ? 'Pick up your first book at ' + label(route.stops[0]) :
        '첫 수거 장소는 ' + label(route.stops[0]) + '입니다.', 'relay-note');
    el('p', panel, en ? 'Within ' + REACH + ' m of a stop, reopen the library directory and confirm your handoff.'
      : '도서관 ' + REACH + 'm 안에서 도서관 목록의 책 배달을 다시 열어 인계를 확정하세요.');
    el('small', panel, (en ? 'Remaining by shortest straight-line route ' : '남은 최단 직선 거리 ') + metres(hint.metres));
    const stops = route.stops.map((row, i) => ({ row, i, ...counter(route, state, i) }));
    stops.sort((a,b) => Number(b.i === move.at) - Number(a.i === move.at));
    for (const {row, i, arrivals, waiting} of stops) {
      if (starting && i !== 0) continue;
      if (!arrivals && !waiting && i !== move.at) continue;
      const card = el('article', panel);
      if (plan && i === move.at) el('small',card,en ? 'Next in your plan' : '계획한 다음 도서관');
      else if (starting || i === move.at) el('small', card, en ? 'Suggested next stop' : '다음 추천 도서관');
      el('strong', card, label(row));
      el('div', card, metres(distance(position(),row)) + (en ? ' / Pickups ' : ' / 수거 ') +
          count(waiting) + (en ? ' / Drop-offs ' : ' / 전달 ') + count(arrivals));
      if (i !== at) navigation(dialog, card, row, label(row), options);
    }
    ledger();
    conservationReport(panel,route,state,letters,en,label);
    const footer = el('div', panel, null, 'relay-footer');
    practice(footer,state,()=>draw());
    action(footer, en ? 'Refresh position' : '현재 위치 확인', () => draw());
    action(footer, en ? 'Stop delivery' : '운송 중단', () => confirmDiscard(() => draw()));
  }
  if (!source || !journal) return saveFailedAtStart();
  function saveFailedAtStart() {
    page(en ? 'Storage unavailable' : '저장소를 사용할 수 없습니다');
    saveFailed();
  }
  let rows = await readRegion(source);
  if (!live()) return;
  if (!active) return signup();
  const resumed = dispatch(rows, rows.find(row => pin(row) === active.home), active.mode);
  const restored = resumed && journal.resume(resumed);
  if (!restored) return missing();
  prepare(resumed);
  state = restored;
  draw();
}
