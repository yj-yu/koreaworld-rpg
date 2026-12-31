import {manifest, travel, restore, advise, stars} from './transit-core.js';
import {drawMap} from './transit-map.js';

const code = id => 'HABCDE'[id];
const sequence = run => [0, ...run.log.map(entry => entry.id)].map(code).join(' → ');

export function mount(ui) {
  const {root, en, t, el, button, save, saved, done, signal, items} = ui;
  if (signal.aborted) return;
  const job = manifest(ui);
  if (!job) {
    el('p', root, t('수거 지점이 부족해요. 다른 지역을 선택해 주세요.',
      'Too few collection sites. Choose a different region.'));
    return;
  }
  const {stops, loads, links, caseId, art, release, fragile, deadline, limit, ready} = job;
  const state = restore(job, saved);
  const {order} = state;
  const name = id => en ? stops[id].en : stops[id].name;
  const min = n => n + t('분', ' min');
  const road = link => link.metres.toLocaleString('en-US') + ' m / ' + min(link.minutes);
  const line = (parent, text) => el('div', parent, text);
  const heading = text => el('strong', root, text);
  const snapshot = () => save({key: job.key, order: [...order], hints: state.hints});
  const extras = stops.map((_, id) => id).filter(id => id && ![caseId, art, release].includes(id));
  const title = id => {
    if (id === caseId) return t('포장 상자', 'Packing case') + (extras.length ? '' : ' + ' + items[2]);
    if (id === art) return items[0];
    if (id === release) return items[1];
    if (!caseId) return items[id - 1];
    return id === extras[0] ? items[2] : t('전시용 받침대', 'Display stand');
  };
  let revision = 0;
  let tip = '';
  function draw(focus = false) {
    const frame = ++revision;
    const run = travel(job, order);
    const last = order.at(-1) ?? 0;
    const act = (parent, label, callback) => button(parent, label, () => {
      if (frame !== revision || signal.aborted) return;
      callback();
    });
    root.replaceChildren();
    heading(t(`각 지점을 한 번씩 들러 ${deadline}분 내에 H로 돌아오세요.`,
      `Collect once at each stop and return to H within ${deadline} minutes.`));
    line(root, 'H / ' + name(0));
    const progress = line(root, sequence(run) + ' / ' + min(run.minutes) + ' / ' + run.metres.toLocaleString('en-US') + ' m');
    progress.tabIndex = -1;
    progress.setAttribute('role', 'status');
    progress.style.cssText = 'color:#ffdc95;font-weight:bold';
    if (caseId) {
      line(root, t(`${code(caseId)}에서 상자를 먼저 받아야 ${code(art)}에서 작품을 실을 수 있어요.`,
        `Pick up the case at ${code(caseId)} before loading the artwork at ${code(art)}.`));
      line(root, t(`${code(release)}에서는 출발 후 ${ready}분부터 적재해요. 일찍 오면 기다려요.`,
        `Loading at ${code(release)} starts at minute ${ready}. Early arrivals wait.`));
    }
    if (fragile) line(root, t(`${code(fragile)} 적재 완료 후 ${limit}분 안에 복귀하세요. 다른 곳에서 보낸 시간도 포함해요.`,
      `Return within ${limit} minutes after loading at ${code(fragile)}. Time at later stops counts.`));
    if (tip) line(root, tip).setAttribute('role', 'status');
    if (run.locked) line(root, t('상자보다 작품을 먼저 받았어요.', 'The artwork came before the case.'));
    if (run.spoiled) line(root, t(`민감한 작품의 운송 시간이 ${run.age - limit}분 초과됐어요.`,
      `The sensitive object exceeded its allowance by ${run.age - limit} minutes.`));
    if (run.late) line(root, t(`마감보다 ${run.minutes - deadline}분 늦어요.`,
      `Over the deadline by ${run.minutes - deadline} minutes.`));
    if (run.delivered) {
      const score = stars(job, run, state.hints);
      heading('★'.repeat(score) + ' / ' + t('운송 성공', 'Delivery complete'));
      line(root, t(`내 기록 ${run.minutes}분, 최단 기록 ${job.best.minutes}분, 힌트 ${state.hints}회`,
        `Your time ${run.minutes} min, best possible ${job.best.minutes} min, hints ${state.hints}`));
      act(root, t('전시품 인계', 'Hand over exhibits'), () => {
        revision++;
        done({stars: score});
      }).classList.add('ex-primary');
    }
    if (root.ownerDocument?.createElementNS) drawMap(root, job, run, code);
    el('p', root, t('게임 지도 직선거리로 분당 500 m 이동해요. 구간별로 분 단위 올림하며 마지막 수거 후 자동 복귀해요.',
      'Game map straight lines at 500 m/min. Round each leg up to minutes. Return automatically after the final pickup.'), 'ex-note');
    const actions = el('div', root, '', 'ex-row');
    const update = () => {
      tip = '';
      snapshot();
      draw(true);
    };
    if (order.length) act(actions, t('한 곳 취소', 'Undo last stop'), () => {
      order.pop();
      update();
    });
    if (order.length > 1) act(actions, t('처음부터', 'Clear route'), () => {
      order.length = 0;
      update();
    });
    if (!run.delivered) act(actions, t('힌트 사용 (최대 별 2개)', 'Hint (max 2 stars)'), () => {
      const hint = advise(job, order);
      state.hints = Math.min(99, state.hints + 1);
      tip = hint.undo ? t(`마지막 ${hint.undo}곳을 취소하고 ${code(hint.next)}로 이동해 보세요.`,
        `Undo the last ${hint.undo} stops and try ${code(hint.next)}.`) :
        t(`다음은 ${code(hint.next)}로 가 보세요. 총 ${hint.minutes}분 코스가 있어요.`,
          `Try ${code(hint.next)} next. A ${hint.minutes} min route is possible.`);
      snapshot();
      draw(true);
    });
    if (!run.complete) {
      heading(t('다음 수거 지점', 'Next pickup'));
      const choices = el('div', root, '', 'ex-stack');
      for (let id = 1; id < stops.length; id++) {
        if (order.includes(id)) continue;
        const next = travel(job, [...order, id]);
        const entry = next.log[order.length];
        const wait = entry.wait ? ' + ' + t('대기', 'Wait') + ' ' + min(entry.wait) : '';
        const label = code(id) + ' / ' + name(id) + '\n' + title(id) + '\n' +
          road(entry.road) + wait + ' + ' + t('적재', 'Load') + ' ' + min(entry.loading);
        const pick = act(choices, label, () => {
          order.push(id);
          update();
        });
        pick.style.cssText = 'white-space:pre-line;text-align:left;overflow-wrap:anywhere';
      }
    }
    el('p', root, t('기한 내 성공하면 별 하나, 가장 빠르면 하나, 힌트 없이 성공하면 하나를 더 받아요.',
      'Earn one star for delivery, one for the fastest time and one for using no hints.'), 'ex-note');
    if (run.log.length) {
      heading(t('운송 일지', 'Delivery log'));
      for (const entry of run.log) {
        const {from, id, wait, loading, finish} = entry;
        line(root, code(from) + ' → ' + code(id) + ' / ' + name(id) + ' / ' + road(entry.road));
        if (id) line(root, title(id) + ' / ' + t(`대기 ${wait}분, 적재 ${loading}분, 누적 ${finish}분`,
          `Wait ${wait} min, load ${loading} min, elapsed ${finish} min`));
      }
    }
    const details = el('details', root);
    el('summary', details, t('전체 구간별 거리와 시간', 'Distances and times for all legs')).style.minHeight = '44px';
    stops.forEach((_, id) => {
      line(details, code(id) + ' / ' + name(id) + ' / ' + min(loads[id]));
      for (let i = id + 1; i < stops.length; i++) {
        line(details, code(id) + ' ↔ ' + code(i) + ' / ' + road(links[id][i]));
      }
    });
    if (focus) progress.focus();
  }
  draw();
}
