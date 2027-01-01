import {element as el, button, openDirectory, navigation, select} from '../directory-controls.js';
import {themes, sources} from '../museum-directory-core.js';
import {createRun, levels, stages, makeSites, catalogue, nextHosts, searchSites, keyFor, seedFor, total} from './programme.js';
import {notebook} from './ledger.js';
import {artifacts} from './collection-artifacts.js';
import {mount as collection} from './collection.js';
import {mount as transit} from './transit.js';
import {mount as layout} from './layout.js';
import {mount as audience} from './audience.js';

const activities = {collection, transit, layout, audience};

export function openTour({parent, rows, records, options, en, province}) {
  const sites = makeSites(rows,records);
  const view = openDirectory('touring-exhibit','순회 전시 기획단','등록 자료 불러오는 중');
  if (!view) return;
  const {dialog, controller, status} = view;
  const link = el('link', dialog);
  link.rel = 'stylesheet';
  link.href = new URL('./exhibit.css', import.meta.url).href;
  parent.addEventListener('close', () => dialog.close(), {once:true, signal:controller.signal});
  const t = (ko, english) => en ? english : ko;
  const log = notebook(province,sites);
  const venue = run => sites.find(site => site.id === run.venue);
  const title = site => en ? site.en : site.name;
  const district = site => en ? site.districtEn : site.district;
  const topic = id => themes.find(row => row[0] === id)[en ? 2 : 1];
  const region = sources.find(row => row[0] === province)[en ? 1 : 0];
  const labels = [t('작품 선정','Selection'),t('순회 수거','Pickup'),t('전시 배치','Layout'),t('개관 안내','Opening')];
  const difficulty = [t('첫 전시','Debut'), t('기획전','Special show'), t('초청전','Invitational')];
  const root = el('section', dialog);
  const warning = t('이 창을 닫으면 변경 사항이 사라질 수 있어요.', 'New progress may be lost when this window closes.');
  let page;
  function storageStatus() {
    status.hidden = log.persistent;
    status.className = 'ex-alert';
    status.textContent = log.persistent ? '' : warning;
  }
  controller.signal.addEventListener('abort', () => page?.abort(), {once:true});
  function screen() {
    page?.abort();
    page = new AbortController();
    const signal = page.signal;
    const active = () => dialog.open && parent.open && !signal.aborted;
    root.replaceChildren();
    dialog.scrollTop = 0;
    storageStatus();
    const act = (target, text, onClick, primary = false) => {
      const control = button(target, text, (...args) => {
        if (active() && dialog.contains(control)) return onClick(...args);
      });
      if (primary) control.className = 'ex-primary';
      return control;
    };
    return {act, signal, active};
  }
  function heading(text) {
    const h = el('h2', root, text);
    h.tabIndex = -1;
    h.focus({preventScroll:true});
  }
  const note = text => el('p', root, text, 'ex-note');
  const hub = t('‹ 기획실','‹ Studio');
  const back = t('‹ 장소 선택','‹ Choose venue');

  function studio() {
    const {act} = screen();
    heading(region + ' / ' + t('기획실','Studio'));
    note(t('작품 세 점을 골라 전시를 열어 보세요. 실제 등록 장소를 배경으로 만든 가상 작품과 일정입니다.',
      'Choose three works and open a show. The venues are real. The works and schedules are fictional.'));
    const pending = log.active;
    if (pending) {
      const host = venue(pending);
      if (pending.version === log.version) {
        act(root,t('이어서 기획','Continue') + ' / ' + title(host) + ' / ' + labels[pending.scores.length], play, true);
      } else {
        note(t('장소 자료가 바뀌어 이전 기획을 이어갈 수 없어요.', 'The venue register changed. Start a new plan to continue.'));
      }
    }
    const panel = el('div',root,'','ex-stack');
    act(panel,t('새 전시 기획','Plan a show'),choose,!pending);
    const stats = catalogue(log.history);
    if (stats.venues) {
      act(panel,t('전시 도록','Show archive') + ' / ' + log.history.length, archive);
      note(t('개관한 장소','Hosts') + ' ' + stats.venues + '/' + sites.length +
        ' / ' + t('전시 주제','Themes') + ' ' + stats.themes + '/' + themes.length);
    }
    const instructions = el('ol',root);
    for (const line of [
      t('조건을 읽고 어울리는 작품을 찾으세요.', 'Use the clues to choose a set of works.'),
      t('수거 순서를 정해 전시품을 제때 옮기세요.', 'Plan a pickup route and deliver on time.'),
      t('전시대를 배치하고 관람 동선을 연결하세요.', 'Position the displays and connect the visitor path.'),
      t('팀별 방문 시간을 맞춰 해설을 마치세요.', 'Fit guided tours into the visitors’ time windows.'),
    ]) el('li',instructions,line);
    note(t('권역마다 진행 중인 기획 하나와 최근 도록 최대 512건을 이 기기에 보관해요.',
      'This device keeps one ongoing plan and up to 512 recent catalogue entries per region.'));
    act(root,t('‹ 박물관 목록','‹ Museum directory'),() => dialog.close());
  }

  function choose() {
    const {act,active} = screen();
    act(root,hub,studio);
    heading(t('개관할 장소','Host venue'));
    const panel = el('div',root,'','ex-stack ex-index');
    const query = el('input',panel);
    query.type = 'search';
    query.maxLength = 80;
    query.placeholder = t('장소명이나 시군구 검색','Search venues or districts');
    query.setAttribute('aria-label',query.placeholder);
    const seen = new Set(log.history.map(r => r.venue));
    let unvisited = false, offset = 0;
    const filter = act(panel,t('첫 개관 장소만','New hosts only'),() => {
      unvisited = !unvisited;
      offset = 0;
      refresh();
    });
    const count = el('output',panel);
    const results = el('div',panel,'','ex-stack');
    function refresh() {
      if (!active()) return;
      filter.setAttribute('aria-pressed', String(unvisited));
      results.replaceChildren();
      const found = searchSites(sites,query.value,unvisited,log.history);
      const end = Math.min(found.length,offset+6);
      count.textContent = end ? (offset+1) + ' ~ ' + end + ' / ' + found.length : t('일치하는 장소가 없어요.', 'No matching hosts.');
      for (const site of found.slice(offset,end)) {
        act(results,(seen.has(site.id)?'✓ ':'') + title(site) + ' / ' + district(site), () => configure(site, choose));
      }
      const nav = el('div',results,'','ex-row');
      if (offset) act(nav,t('이전','Previous'),() => { offset -= 6; refresh(); });
      if (end < found.length) act(nav,t('다음','Next'),() => { offset += 6; refresh(); });
    }
    query.oninput = () => { offset = 0; refresh(); };
    refresh();
  }

  function configure(site, returnTo, preset) {
    const {act} = screen();
    act(root,returnTo === choose ? back : t('‹ 돌아가기','‹ Back'),returnTo);
    heading(title(site));
    note(t('추천 주제는 장소 이름을 참고했어요. 모든 주제를 고를 수 있어요.',
      'The suggested theme uses the venue name. All themes are available.'));
    const fields = el('div',root,'','ex-stack');
    const chooseField = (caption,choices,initial) => {
      el('strong',fields,caption);
      const field = select(fields,choices);
      field.setAttribute('aria-label',caption);
      field.value = initial;
      return field;
    };
    const genre = chooseField(t('전시 주제','Themes'),themes.map(([id])=>[id,topic(id)]),
      preset?.theme || themes.find((_,i) => site.mask & (1<<i))[0]);
    const level = chooseField(t('난이도','Difficulty'),levels.map(n => [n,difficulty[n-1]]),preset?.level || 1);
    note(t('난이도가 높을수록 고를 작품과 수거 지점, 관람 팀이 늘어납니다.',
      'Higher levels offer more works, pickups and visitor groups.'));
    if (log.active) el('p',root,t('시작하면 이 권역의 미완성 기획을 교체합니다. 개관 기록은 유지됩니다.',
      'Starting replaces the unfinished plan in this region. Completed shows stay in your archive.'),'ex-alert');
    act(root,t('기획 시작','Start planning'),() => {
      const run = createRun(site,genre.value,Number(level.value),Math.floor(Math.random()*4294967296),log.version);
      if (log.begin(run)) play();
    },true);
  }

  function play() {
    const run = log.active;
    if (!run || run.version !== log.version) return studio();
    const {act, active, signal} = screen();
    const step = run.scores.length;
    const host = venue(run);
    const top = el('div',root,'','ex-row');
    act(top,hub,studio);
    el('strong',top,title(host));
    const strip = el('div', root, '', 'ex-strip');
    labels.forEach((label,i) => {
      const part = el('span',strip,label);
      if (i < step) part.className = 'finished';
      if (i === step) part.setAttribute('aria-current','step');
    });
    heading((step+1) + '/4 ' + labels[step] + ' / ' + topic(run.theme));
    const stage = el('div',root);
    activities[stages[step]]({
      root:stage,en,level:run.level,theme:run.theme,host,sites,seed:seedFor(run),
      items:artifacts(run.items,en),saved:run.saved,el,button:act,t,signal,
      save(value) {
        if (active()) {
          log.save(run,value);
          storageStatus();
        }
      },
      done(outcome) {
        if (!active()) return;
        const next = log.finish(run,outcome);
        if (!next) return;
        if (log.active) play();
        else report(next);
      },
    });
  }

  function archive() {
    const {act} = screen();
    act(root,hub,studio);
    heading(t('전시 도록','Show archive'));
    note(t('장소와 주제, 난이도가 같으면 최고 별점을 보관해요.',
      'The best rating is kept for each venue, theme and difficulty.'));
    const list = el('div',root,'','ex-stack ex-index');
    let offset = 0;
    function refresh() {
      list.replaceChildren();
      for (const run of log.history.slice(offset,offset+6)) {
        const caption = title(venue(run)) + ' / ' + topic(run.theme) + ' / ' + difficulty[run.level-1] + ' / ★ ' + total(run);
        act(list,caption,() => report(run,true));
      }
      const controls = el('div',list,'','ex-row');
      if (offset) act(controls,t('이전','Previous'),() => { offset -= 6; refresh(); });
      if (offset+6 < log.history.length) act(controls,t('다음','Next'),() => { offset += 6; refresh(); });
    }
    refresh();
  }

  const workshops = [
    {label:t('분실된 설명표','Lost labels'), load:() => import('./labels.js')},
    {label:t('전시품 포장 공방','Packing workshop'), load:() => import('./packing.js')},
    {label:t('소장품 대여·반납 창구','Collection loan desk'), load:() => import('./loan-relay.js')},
  ];

  async function workshop(game, run, backToShow) {
    const {act, active, signal} = screen();
    act(root,t('‹ 전시로','‹ Back to show'),backToShow);
    heading(game.label);
    const stage = el('div',root);
    const loading = note(t('공방을 여는 중','Opening workshop'));
    loading.setAttribute('role','status');
    try {
      const {mount} = await game.load();
      if (!active()) return;
      loading.hidden = true;
      mount({
        root:stage, en, theme:run.theme, level:run.level, host:venue(run), sites, region:province,
        seed:run.seed, ids:run.items.slice(), items:artifacts(run.items,en),
        el, button:act, t, signal,
        done({stars}) {
          if (!active()) return;
          const result = screen();
          heading(game.label + ' / ' + '★'.repeat(stars));
          note(t('공방은 연습용입니다. 개관 별점은 그대로예요.',
            'This workshop is for practice. Your opening rating stays the same.'));
          result.act(root,t('전시로 돌아가기','Return to show'),backToShow,true);
          result.act(root,t('한 번 더','Play again'),() => workshop(game,run,backToShow));
        },
      });
    } catch {
      if (!active()) return;
      stage.replaceChildren();
      loading.hidden = false;
      loading.textContent = t('공방을 열지 못했어요.', 'Workshop unavailable.');
      act(root,t('다시 시도','Retry'),() => workshop(game,run,backToShow));
    }
  }

  function report(run, archived = false) {
    const {act} = screen();
    const site = venue(run);
    act(root,hub,studio);
    heading(archived ? t('전시 도록','Show archive') : t('개관을 축하합니다','Your show is open'));
    const cover = el('div',root,'','ex-cover');
    el('span',cover,region + ' / ' + district(site));
    el('h2',cover,title(site));
    el('div',cover,topic(run.theme) + ' / ' + difficulty[run.level-1]);
    const works = el('ol',cover);
    for (const item of artifacts(run.items,en)) el('li',works,item);
    const best = log.history.find(r => keyFor(r) === keyFor(run));
    note(t('이번 별점','Rating') + ' ' + total(run) + '/12' + ' / ' + t('최고','Best') + ' ' + total(best) +
      ' / ' + t('개관 횟수','Openings') + ' ' + best.visits);
    for (const [i,stars] of run.scores.entries()) el('div',root,labels[i] + '  ' + '★'.repeat(stars));
    el('h3',root,t('폐관 후 공방','After-hours workshops'));
    note(t('이번 전시품으로 연습해요. 도록에는 저장되지 않아요.',
      'Practise with these works. Workshop scores are not saved.'));
    const panel = el('div',root,'','ex-row');
    for (const game of workshops) {
      act(panel,game.label,() => workshop(game,run,() => report(run,archived)));
    }
    const forward = fn => fn && ((...args) => {
      if (!parent.open) return;
      parent.close();
      fn(...args);
    });
    navigation(dialog,root,site,title(site),{mark:forward(options.mark),travel:forward(options.travel)});
    act(root,t('같은 장소에서 다시 기획','Plan again here'),() => configure(site,() => report(run,archived),run));
    el('h3',root,t('다음 순회 후보','Next hosts'));
    note(t('이름에 주제가 담긴 장소와 다른 시군구를 우선 제안해요. 거리는 게임 속 직선거리예요.',
      'Suggestions favour matching names and other districts. Distances are straight lines in the game.'));
    const list = el('div',root,'','ex-stack');
    for (const next of nextHosts(sites,site,log.history,run.theme)) {
      act(list,title(next.site) + ' / ' + (next.metres/1000).toFixed(1) + ' km',
        () => configure(next.site,() => report(run,archived),run));
    }
    act(root,t('전시 도록','Show archive'),archive);
  }
  studio();
}
