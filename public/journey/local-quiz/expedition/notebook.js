import {load, provinces} from '../load.js';
import {townName} from '../towns.js';
import {chapters} from './chapters.js';
import {dayInKorea, indexPlaces, plan, prepare, restoreStops, subjects} from './itinerary.js';
import {startSession} from './session.js';
import {journal, stats} from './journal.js';
import {missions, progress, assignment, retryRoute} from './campaign.js';
import {createPlanner, editTrip} from './planner.js';
import {playTrip} from './play.js';
import {createThreePath, rewardSummary, reviewEntry, endingStats, threePathJournal, sectionTitle, SECTION_COUNT} from './three-path.js';
import {trailAccessNotes, trailTitle, trailsForRegion} from './three-trails.js';

function deviceStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

// Only read a province after the player chooses it. If a second pack is
// unavailable, its absence must not change a previously started route.
export async function loadRegion(id, signal, extra = true, fetchRows = load) {
  const primary = fetchRows(id, {signal});
  const supplement = extra ? fetchRows(id, {signal, extra: true}).catch(() => null) : null;
  const [base, more] = await Promise.all([primary, supplement]);
  signal.throwIfAborted();
  const rows = more ? base.concat(more) : base;
  return {rows, index: indexPlaces(rows), extra: !!more};
}

export function openExpedition(ui, storage = deviceStorage()) {
  const {button, note, body, el, en, reset, valid, home, current, signal} = ui;
  const log = journal(storage);
  const pathLog = threePathJournal(storage);
  const t = (ko, english) => en ? english : ko;
  const subject = kind => subjects[kind][en ? 1 : 0];
  const regionName = id => {
    const p = provinces.find(p => p.id === id);
    return p && (en ? p.en : p.ko);
  };
  const now = () => Date.now();
  let serial = 0;
  // The notebook can outlive many region and map views. Keep one close
  // listener and cancel work owned by the screen being replaced.
  let currentView;
  signal.addEventListener('abort', () => currentView?.abort(), {once:true});
  function screen(title) {
    currentView?.abort();
    currentView = new AbortController();
    if (signal.aborted) currentView.abort();
    const viewSignal = currentView.signal;
    const token = reset();
    const heading = el('h2', title, 'margin:12px 0;font-size:20px;line-height:1.4');
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    const active = () => valid(token) && !viewSignal.aborted;
    const act = (label, fn, primary = false, parent = body) =>
      button(label, () => { if (active()) return fn(); }, parent, primary);
    return {active, act, signal: viewSignal};
  }
  const back = t('‹ 탐방 수첩', '‹ Expedition journal');
  const offline = t('이 창을 닫으면 새 기록이 사라질 수 있어요.', 'New progress may be lost when this window closes.');
  function reminder() {
    if (!log.persistent) note(offline);
  }

  function indexPage() {
    const {act} = screen(t('전국 탐방 수첩', 'Field expeditions'));
    note(t('실제 지역 자료를 읽고 가상의 현장 과제를 해결해 보세요.',
      'Use local records to solve simulated field assignments.'));
    reminder();
    const overall = stats(log.stamps);
    if (pathLog.active) {
      const pathRegion = provinces.find(p => p.id === pathLog.active.region);
      act(t('이어서 세 길 답사기', 'Resume three-path fieldwork') + ' / ' +
        (pathRegion ? (en ? pathRegion.en : pathRegion.ko) : pathLog.active.region),
        () => visit(pathLog.active.region, null, null, null, true), true);
    }

    if (log.active) {
      const city = JSON.parse(log.active.keys[0])[0];
      act(t('이어서 탐방', 'Resume trip') + ' / ' + townName(city, en),
        () => visit(log.active.region, null, log.active), true);
    }
    if (overall.visits) act(t('나의 기록', 'My record') + ' / ' +
      overall.cities + t('개 시군', ' districts'), records);
    if (pathLog.completed.length) act(t('세 길 결말 수집', 'Three-path endings') + ' / ' + pathLog.completed.length,
      () => pathCollection(indexPage));
    const nearby = current && provinces.find(p => current.startsWith(p.ko + ' '));
    if (nearby) act(t('여기서 시작', 'Start here') + ' / ' + townName(current, en),
      () => visit(nearby.id, current), !log.active);
    const grid = el('div', '', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:8px');
    for (const p of provinces) {
      const done = stats(log.stamps.filter(s => s.region === p.id)).cities;
      act(regionName(p.id) + (done ? '  ✓ ' + done : ''), () => visit(p.id), false, grid);
    }
    act(t('‹ 우리 고장 퀴즈', '‹ Local quiz'), home);
  }

  function pathCollection(backPage = indexPage) {
    const {act} = screen(t('세 길 결말 수집', 'Three-path endings'));
    act(t('‹ 탐방 수첩', '‹ Expedition journal'), backPage);
    const summary = rewardSummary(pathLog, en), counts = endingStats(pathLog);
    note(t('완주한 답사 ' + pathLog.completed.length + '개 · 결말 ' + summary.filter(row => row.unlocked).length + '/' + summary.length,
      pathLog.completed.length + ' completed routes · ' + summary.filter(row => row.unlocked).length + '/' + summary.length + ' endings'));
    for (const item of summary) act((item.unlocked ? '✓ ' : '○ ') + item.label + ' · ' + counts[item.id],
      () => showPathEntry(item.id, backPage), false);
    if (!pathLog.completed.length) note(t('아직 완주한 답사가 없어요.', 'No completed fieldwork yet.'));
  }

  function showPathEntry(endingId, backPage) {
    const entries = pathLog.completed.filter(item => item.ending === endingId).slice().reverse();
    const {act} = screen(t('답사 돌아보기', 'Review fieldwork'));
    act(t('‹ 결말 수집', '‹ Ending collection'), () => pathCollection(backPage));
    const replayRegion = entries[0]?.region;
    if (replayRegion) act(t('같은 지역에서 다른 선택으로 재답사', 'Revisit this region with new choices'), () =>
      visit(replayRegion, null, null, null, false), true);
    for (const [index, entry] of entries.entries()) {
      const review = reviewEntry(entry, en);
      const details = el('details', '', 'margin:10px 0;padding:8px;border:1px solid #44716f;border-radius:10px');
      const region = provinces.find(p => p.id === entry.region);
      const regionLabel = region ? (en ? region.en : region.ko) : entry.region;
      el('summary', (index + 1) + '. ' + review.trail + ' · ' + review.title + ' / ' + regionLabel, 'cursor:pointer;line-height:40px', details);
      el('p', review.description + '\\n' +
        t('경로 서명: ', 'Route signature: ') + review.signature, 'white-space:pre-line;margin:8px 0', details);
      for (const row of review.rows) el('p', (row.section + 1) + '. ' + row.title + ' · ' + row.choice +
        (row.siteName ? ' · ' + row.siteName : (row.siteKey ? ' · ' + row.siteKey : '')),
        'margin:4px 0;font-size:14px', details);
    }
  }


  function records() {
    const {act, active, signal: recordSignal} = screen(t('나의 기록', 'My record'));
    const summary = stats(log.stamps);
    note(t('완주한 과제', 'Completed activities') + ' ' + summary.visits +
      ' / ' + t('만점', 'Perfect') + ' ' + summary.perfect);
    note(t('이 기기에서 장소별 최고 기록과 마지막 탐방일을 보관해요.',
      'Best scores and last visit dates are kept on this device.'));
    act(back, indexPage);
    for (const p of provinces) {
      const done = log.stamps.filter(s => s.region === p.id);
      if (!done.length) continue;
      const heading = el('details', '', 'margin:10px 0;padding:8px;border:1px solid #44716f;border-radius:10px');
      const label = regionName(p.id) + ' / ' + done.length;
      el('summary', label, 'cursor:pointer;line-height:44px', heading);
      heading.addEventListener('toggle', () => {
        if (!heading.open || heading.childElementCount > 1) return;
        const locations = new Map();
        for (const item of done.sort((a,b) => b.day.localeCompare(a.day))) {
          const name = townName(item.cityId, en);
          const caption = title => name + ' / ' + title + '  ' + item.correct + '/' + item.total + '  ' + item.day;
          const row = act(caption(subject(item.kind)), () => visit(p.id, item.cityId, null, item.key), false, heading);
          if (JSON.parse(item.key).length === 3) locations.set(item.key, {caption, row});
        }
        // Titles are translated from the current source pack, never a
        // string from untrusted storage. Offline records remain readable.
        if (!locations.size || !active()) return;
        loadRegion(p.id, recordSignal).then(({index}) => {
          if (!active()) return;
          for (const places of index.values()) {
            for (const place of places) {
              const match = locations.get(place.key);
              if (match && place.row) match.row.textContent = match.caption(place.row[en ? 3 : 2]);
            }
          }
        }).catch(() => {});
      });
    }
  }

  async function visit(region, selected, saved = null, replay = null, threePathResume = false) {
    const {active, act, signal: viewSignal} = screen(regionName(region));
    act(back, indexPage);
    const status = note(t('탐방 자료를 불러오는 중', 'Loading field notes'));
    status.setAttribute('role', 'status');
    let data;
    try {
      data = await loadRegion(region, viewSignal, saved?.extra ?? true);
      if (!active()) return;
      if (saved?.extra && !data.extra) throw Error('Supplement missing');
    } catch {
      if (!active()) return;
      status.textContent = t('자료를 불러오지 못했어요.', 'Field notes unavailable.');
      act(t('다시 시도', 'Retry'), () => visit(region, selected, saved, replay, threePathResume), true);
      return;
    }
    const {index, rows, extra} = data;
    const attempted = new Set(log.stamps.map(s => s.key));
    const cities = [...index.keys()].sort((a,b) => townName(a,en).localeCompare(townName(b,en), en?'en':'ko'));
    const regionTitle = regionName(region);
    const overview = () => {
      for (const entry of log.stamps) attempted.add(entry.key);
      const {act} = screen(regionTitle);
      act(back, indexPage);
      if (!extra) note(t('기본 자료로만 탐방해요.', 'Only the core records are available.'));
      act(t('오늘의 세 곳', 'Three stops today'), () => choose({daily:true}), true);
      act(t('지역 도전장', 'Regional challenges'), challenges);
      act(t('세 길 답사기 / 9구간', 'Three paths / 9 sections'), () => threePath(false));
      act(t('직접 코스 짜기', 'Build a trip'), () => {
        const seed = seedFor();
        const planner = createPlanner({index, builders: chapters, rows, seed, en, attempted});
        editTrip({screen, ui, overview, planner, preview, seed});
      });
      const retrySeed = seedFor();
      const route = retryRoute(index, chapters, rows, retrySeed, en, log.stamps);
      if (route.length) act(t('아쉬웠던 장소 다시 도전', 'Retry difficult stops'),
        () => preview(route, retrySeed, overview));
      act(t('주제로 탐방', 'Browse by theme'), themes);
      note(t('시군을 골라 한 곳부터 시작하세요.', 'Pick a district for a single stop.'));
      const grid = el('div', '', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:8px');
      for (const city of cities) {
        const visited = index.get(city).some(p => attempted.has(p.key));
        act((visited ? '✓ ' : '') + townName(city,en), () => district(city), false, grid);
      }
    };
    const seedFor = () => region + '/' + now() + '/' + (++serial);
    function district(cityId) {
      const {act} = screen(townName(cityId,en));
      act('‹ ' + regionTitle, overview);
      const seed = seedFor();
      const choices = [];
      for (const p of index.get(cityId)) {
        const stop = prepare(p, chapters, rows, seed, en);
        if (stop) choices.push(stop);
      }
      if (choices.length >= 2)
        act(t('동네 한 바퀴', 'District circuit'), () => choose({cityId}), true);
      if (!choices.length) note(t('이곳에서 가능한 과제가 없어요.', 'No assignments available here.'));
      for (const stop of choices) {
        const label = stop.row ? stop.row[en?3:2] : subject(stop.kind);
        act((attempted.has(stop.key) ? '✓ ' : '') + label + ' / ' + stop.cards.length,
          () => preview([stop], seed, () => district(cityId)));
      }
    }
    function challenges() {
      const {act} = screen(t('지역 도전장', 'Regional challenges'));
      act('‹ ' + regionTitle, overview);
      note(t('이 권역의 주제마다 한 곳에서 3분의 2 이상 맞히세요. 이전 최고 기록도 인정해요.',
        'Score at least two thirds at one stop per theme in this region. Personal bests count.'));
      let available = 0;
      for (const mission of missions) {
        const {done, missing} = progress(mission, log.stamps, region);
        const seed = seedFor();
        const route = assignment(missing.length ? missing : mission.kinds, index, chapters, rows, seed, en, log.stamps);
        if (!route.length) continue;
        available++;
        const title = mission.title[en ? 1 : 0];
        act((missing.length ? '' : '✓ ') + title + '  ' + done + '/' + mission.kinds.length, () => {
          const {act} = screen(title);
          act(t('‹ 지역 도전장', '‹ Regional challenges'), challenges);
          note(mission.story[en ? 1 : 0]);
          for (const kind of mission.kinds) {
            note((missing.includes(kind) ? '○ ' : '✓ ') + subject(kind));
          }
          const start = missing.length ? t('남은 과제 풀기', 'Play remaining tasks') : t('완주 코스 다시 하기', 'Replay completed route');
          act(start, () => preview(route, seed, challenges), true);
        });
      }
      if (!available) note(t('이곳에서 가능한 과제가 없어요.', 'No assignments available here.'));
    }
    function threePath(resume, trailId = null) {
      const places = [...index.values()].flat();
      const siteKeys = places.map(place => place.key).filter(Boolean);
      const sites = places.filter(place => place.key).map(place => ({
        key: place.key, ko: place.row?.[2] || place.key, en: place.row?.[3] || place.key,
      }));
      const savedPath = pathLog.active;
      if (!resume && !savedPath && !trailId) {
        const {act} = screen(t('세 길 선택', 'Choose a regional trail'));
        act(t('‹ 지역 탐방', '‹ Regional fieldwork'), overview);
        note(t('현장 접근 조건에 따라 다음 구간과 답사 결말이 달라집니다.',
          'Access conditions change the next section and the ending.'));
        const availableTrails = trailsForRegion(region);
        for (const trail of availableTrails) act(trail.ko + ' / ' + trail.en,
          () => threePath(false, trail.id), true);
        if (!availableTrails.length) note(t('이 권역에는 세 길 전용 자료가 없어 공통 답사로 진행합니다.',
          'This region has no named trail pack; shared fieldwork is available.'));
        act(t('세 길 공통 답사', 'Shared fieldwork'), () => threePath(false, 'generic'), !availableTrails.length);
        return;
      }
      if (savedPath && savedPath.en !== en) {
        const {act} = screen(t('언어를 바꾸면 이어할 수 있어요', 'Switch language to resume'));
        act(t('‹ 지역 탐방', '‹ Regional fieldwork'), overview);
        note(t('시작할 때 사용한 언어로 바꾸면 진행 중인 9구간을 이어할 수 있어요.',
          'Switch to the language used at start to resume the nine-section fieldwork.'));
        return;
      }
      if (savedPath && savedPath.region !== region) {
        const other = provinces.find(p => p.id === savedPath.region);
        note(t('다른 권역에서 진행 중인 세 길 답사기가 있어요: ' + (other?.ko ?? savedPath.region),
          'A three-path trip is active in ' + (other?.en ?? savedPath.region) + '. Resume or discard it there.'));
        act(t('진행 중인 답사로 이동', 'Go to active fieldwork'), () =>
          visit(savedPath.region, null, null, null, true), true);
        return;
      }
      if (savedPath && savedPath.region === region && !resume) {
        const {act} = screen(t('세 길 답사기 이어하기', 'Resume three-path fieldwork'));
        act(t('‹ 지역 탐방', '‹ Regional fieldwork'), overview);
        note(t('진행 중인 9구간 답사가 있습니다. 새로 시작하면 현재 진행을 버립니다.',
          'A nine-section fieldwork is already in progress. Starting over will discard it.'));
        act(t('이어서 답사', 'Resume fieldwork'), () => threePath(true), true);
        act(t('새 선택으로 다시 시작', 'Start with new choices'), () => {
          pathLog.discard();
          threePath(false);
        });
        return;
      }
      let run;
      if (resume && savedPath) {
        try {
          run = createThreePath({region, seed:savedPath.seed, en, trailId:savedPath.trailId ?? 'generic'}, savedPath);
        } catch {
          pathLog.discard();
          run = null;
        }
      }
      if (!run) {
        const seed = seedFor() + '/three-path';
        const initial = pathLog.begin({region, seed, en, trailId: trailId ?? 'generic', siteKeys, sites});
        run = createThreePath({region, seed, en, trailId: trailId ?? 'generic', sites}, initial);
      }
      const draw = () => {
        if (run.complete) {
          const result = pathLog.finish(run.state);
          const ending = result.ok ? run.ending : null;
          const title = ending ? (en ? 'Fieldwork ending' : '답사 결말') : t('답사 기록', 'Fieldwork record');
          const {act} = screen(title);
          act(t('‹ 지역 탐방', '‹ Regional fieldwork'), overview);
          if (ending) {
            const labels = rewardSummary(pathLog, en).find(row => row.id === ending);
            note((labels?.rewardClaimed ? '✓ ' : '★ ') + labels.label);
            note(t('[' + trailTitle(run.state.trailId, false) + '] 9구간의 관찰을 하나의 결말로 묶었습니다. 새 결말은 한 번만 보상으로 기록돼요.',
              'The nine observations formed one ending. Each ending reward is recorded only once.'));
            note((result.rewards.length ? '🎁 ' + t('새 결말 보상 획득', 'New ending reward claimed') :
              '✓ ' + t('이미 수집한 결말 보상', 'Ending reward already collected')));
          }
          const summary = rewardSummary(pathLog, en);
          note(summary.map(row => (row.unlocked ? '✓ ' : '○ ') + row.label +
            (row.rewardClaimed ? ' · ' + t('보상 수령', 'reward claimed') : '')).join('\n'));
          act(t('이번 답사 돌아보기', 'Review this fieldwork'), () => showPathEntry(ending, overview));
          act(t('결말 수집 보기', 'View ending collection'), () => pathCollection(overview));
          act(t('다른 선택으로 재답사', 'Revisit with different choices'), () => threePath(false, run.state.trailId), true);
          return;
        }
        const sectionId = run.state.path?.[run.state.section] ?? run.state.section;
        const {act} = screen(trailTitle(run.state.trailId, en) + ' · ' + sectionTitle(sectionId, en));
        act(t('‹ 지역 탐방', '‹ Regional fieldwork'), overview);
        note(trailAccessNotes(run.state.trailId, en));
        note((run.state.section + 1) + ' / ' + SECTION_COUNT + '  ·  ' +
          t('현장 선택에 따라 다음 구간 자체가 달라집니다.', 'Your field choice changes the next section itself.'));
        const choices = run.choices();
        const blocked = choices.filter(option => !option.available);
        for (const option of choices.filter(option => option.available)) {
          const place = option.siteKey && index.values().flatMap(items => items).find(p => p.key === option.siteKey);
          const label = place?.row ? place.row[en ? 3 : 2] : townName(place?.cityId ?? current, en);
          act(option.label + ' · ' + label, () => {
            run.observe(option.id, option.siteKey);
            pathLog.save(run.state);
            draw();
          }, false);
        }
        if (blocked.length) note(blocked.map(option => '🔒 ' + option.label + ' · ' + option.blockedReason).join('\\n'));
        note(t('관찰 기록은 기기 안에만 저장됩니다. 중간에 닫아도 이 구간부터 이어집니다.',
          'Observations stay on this device. If you close the view, you can resume from this section.'));
        act(t('진행 중인 답사 중단', 'Discard active fieldwork'), () => {
          pathLog.discard();
          overview();
        });
        if (run.state.observations.length) {
          note(run.state.observations.map(row => '• ' + row.choice + (row.siteKey ? ' / ' + row.siteKey : '')).join('\n'));
        }
      };
      draw();
    }


    function themes() {
      const {act} = screen(t('주제로 탐방', 'Browse by theme'));
      act('‹ ' + regionTitle, overview);
      for (const kind of Object.keys(subjects)) {
        const seed = seedFor();
        const route = plan(index, chapters, rows, {seed, en, kind, avoid: attempted});
        if (route.length) act(subject(kind) + ' / ' + route.length, () => preview(route, seed, themes));
      }
    }
    function choose({cityId, daily}) {
      const seed = daily ? region + '/' + dayInKorea() : seedFor();
      const stops = plan(index, chapters, rows, {seed, en, cityId, avoid: daily ? new Set() : attempted});
      preview(stops, seed, cityId ? () => district(cityId) : overview);
    }
    function preview(stops, seed, change) {
      const {act} = screen(t('탐방 계획', 'Itinerary'));
      act(t('‹ 다시 고르기', '‹ Change trip'), change);
      if (!stops.length) {
        note(t('이곳에서 가능한 과제가 없어요.', 'No assignments available here.'));
        return;
      }
      for (const [i, stop] of stops.entries()) {
        const label = stop.row ? stop.row[en?3:2] : subject(stop.kind);
        note((i+1) + '. ' + townName(stop.cityId,en) + ' / ' + label);
      }
      note(t('일정과 인원은 연습용 설정입니다. 실제 이용 조건은 현장에서 확인하세요.',
        'Schedules and group sizes are simulated. Check actual conditions with the venue.'));
      if (log.active) note(t('시작하면 진행 중인 탐방을 교체합니다. 완료한 기록은 남아요.',
        'Starting replaces the unfinished trip. Completed records stay.'));
      reminder();
      const count = stops.reduce((n, stop) => n + stop.cards.length, 0);
      act(t('탐방 시작', 'Start trip') + ' / ' + count, () => launch(stops, seed), true);
    }
    function launch(stops, seed, state = null) {
      // Guard against changed source numbers as well as changed card counts.
      const revision = signature(stops);
      if (state && state.revision !== revision) throw Error('Updated trip');
      const session = startSession(stops, state);
      const meta = {seed, region, en, extra, revision, time: state?.time ?? now()};
      if (!state) log.resume(meta, session);
      playTrip({screen, session, log, meta, ui, indexPage, overview, subject, reminder, now});
    }

    if (threePathResume) {
      threePath(true);
      return;
    }
    if (replay) {
      const seed = seedFor();
      const stops = restoreStops([replay], index, chapters, rows, seed, en);
      if (stops) preview(stops, seed, records);
      else {
        status.textContent = t('이 장소의 자료가 지금은 없어요.', 'This record is currently unavailable.');
        act(t('‹ 나의 기록', '‹ My record'), records);
      }
      return;
    }
    if (saved) {
      const stops = restoreStops(saved.keys, index, chapters, rows, saved.seed, en);
      if (stops && saved.en === en) {
        try { launch(stops, saved.seed, saved); return; }
        catch { /* Preserve the old bookmark until the player decides. */ }
      }
      status.textContent = saved.en === en
        ? t('자료가 바뀌어 이어갈 수 없어요.', 'The source records changed. This trip cannot resume.')
        : t('시작할 때 사용한 언어로 바꾸면 이어갈 수 있어요.', 'Switch back to the original language to resume.');
      act(t('진행 중인 탐방 지우기', 'Discard unfinished trip'), () => { log.discard(); indexPage(); });
    } else if (selected && index.has(selected)) district(selected);
    else overview();
  }
  indexPage();
}

// A short content change detector. Stored answers can only resume against
// the same prompts, values and choice order. It confers no game rewards.
export function signature(stops) {
  let result = 0;
  for (const ch of JSON.stringify(stops.map(s => s.cards)))
    result = (Math.imul(result, 31) + ch.codePointAt(0)) >>> 0;
  return 'v1-' + result.toString(36);
}
