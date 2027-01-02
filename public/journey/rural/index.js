import { methodOf, methods, cargoName, permitted, crateKg } from './packing.js';
import { packingPanel, shippingTerms } from './pack-view.js';
import { apcs } from './jeju.js';
import { regions, distance, nearest, source, route, routeEnd, isFair, islandRuns } from './places.js';
import { goods } from './products.js';
import { crew, hours } from './crew.js';
import { clock, daily, dailyRange, iso, marketHours } from './daily.js';
import { nearestCentre, quote } from './planner.js';
import { board, forecast, holding } from './compare-view.js';
import { piers } from '../islands/piers.js';
import { available, radius, supportsFarm } from './ledger.js';
import { handoffPoint } from './fair-handoff.js';
import { KEY, load, transact } from './store.js';
import { view, won, km, calendar } from './view.js';
import { receiptList, weeklyView } from './receipt-view.js';
import { planView, reminder } from './week-plan.js';

const messages = {
  processing: '가공이 끝나면 인계할 수 있어요.',
  stale: '화면 정보가 바뀌었어요. 다시 확인해 주세요.',
  storage: '저장할 수 없어 거래를 취소했어요.',
  invalid: '물량이나 저장 기록을 확인해 주세요.',
  away: '거점에 더 가까이 가세요.',
  mode: '지상에서 인계해 주세요.',
  late: '기한 안에 거래할 수 없어요.',
  closed: '지금은 장이 닫혀 있어요.',
  empty: '맡은 화물이 없어요.',
  busy: '먼저 맡은 화물을 정리해 주세요.',
  clock: '저장한 날짜보다 이른 날에는 거래할 수 없어요.',
  capacity: '운반 수단이나 남은 물량을 확인해 주세요.',
};

// The host closes the phone after travel. Keep the next pickup selection
// across that close, without reserving any goods or adding another save key.
const pending = new WeakMap();

// A failed import is cached for this document. Change the panel URL only
// on a manual retry, keeping the import map's content key at the end.
let radioAttempt = 0;
async function loadRadio() {
  const attempt = radioAttempt;
  try {
    if (!attempt) return await import('./radio/panel.js');
    const url = new URL(import.meta.resolve?.('./radio/panel.js') ?? './radio/panel.js', import.meta.url);
    url.search = '?retry=' + attempt + (url.search && '&' + url.search.slice(1));
    return await import(url.href);
  } catch (error) {
    if (radioAttempt === attempt) radioAttempt++;
    throw error;
  }
}

export function mount(root, ctx) {
  const t = key => ctx.t(key);
  const ui = view(root, t);
  const { line, box, row, select, button } = ui;
  const position = ctx.position();
  const plan = pending.get(ctx.game);
  pending.delete(ctx.game);
  const requested = ctx.intent?.region;
  const validPlan = plan && plan.actor === ctx.active() && plan.day === clock(ctx.now()).day &&
    distance(position, source(plan.region, plan.centre)) <= radius;
  const selected = validPlan && !requested ? plan : null;
  let region = Object.prototype.hasOwnProperty.call(regions, requested) ? requested : selected?.region ?? nearest(position);
  let crop = selected?.crop ?? (regions[region].crops.includes(ctx.intent?.crop) ?
    ctx.intent.crop : regions[region].crops[0]);
  let farmOpen = false, drawFarm;
  let centre = selected?.centre || (region === 'jeju' ? nearestCentre(position) : 21);
  let channel = selected?.channel ?? 'wholesale', quantity = selected?.quantity ?? 1, busy = false, alive = true;
  const ports = ctx.intent?.ports;
  if (requested === region && ctx.intent?.channel === 'island' && Object.prototype.hasOwnProperty.call(islandRuns, region) &&
      (ports === undefined || Array.isArray(ports) && ports.length === 2 &&
       islandRuns[region].every((stop, i) => stop === piers[ports[i]]))) channel = 'island';
  let pack = selected?.pack ?? 'plain';
  let confirming = false, notice = '', stats = false;
  let comparing = false;
  let receipts = false;
  let filters = { sort: 'near', openOnly: true, page: 0 };

  function sample() {
    if (!alive || ctx.current?.() === false) return null;
    return { ...clock(ctx.now()), actor: ctx.active(), mode: ctx.mode(), position: ctx.position(), game: ctx.game };
  }

  async function commit(cmd) {
    if (busy || !alive) return;
    busy = true;
    const result = await transact(cmd, sample);
    busy = false;
    if (!alive || ctx.current?.() === false || ctx.active() !== cmd.actor) return;
    confirming = false;
    if (result.error) notice = t(messages[result.error]);
    else if (cmd.type === 'farm') notice = t('농장 작업을 마쳤어요.');
    else if (cmd.type === 'pin') notice = t('출하 계획을 저장했어요.');
    else if (cmd.type === 'unpin') notice = t('출하 계획을 지웠어요.');
    else if (result.earned) {
      notice = t('배송 완료') + ' +' + result.earned + ' P';
      ctx.stamp?.('rural', regions[cmd.region].name, cmd.region);
    } else notice = t(cmd.type === 'take' ? '출하 접수 완료' : cmd.type === 'return' ? '반납 완료' : '항구 인계 완료');
    if (!result.error && cmd.type === 'take') ctx.arrived?.('rural', cmd.region);
    ctx.notify(notice);
    render();
  }

  function location(parent, point, env, pickup = false) {
    const d = distance(env.position, point);
    line(parent, t(point.name) + ' / ' + km(d) + ' / ' + t('판정 거리') + ' ' + radius + ' m');
    if (d <= radius) return true;
    const controls = row(parent);
    function remember() {
      if (pickup && ctx.game) pending.set(ctx.game, { actor: env.actor, day: env.day,
        region, crop, centre, channel, quantity, pack });
    }
    button(controls, t('길 안내'), () => {
      remember();
      ctx.navigate(point.lat, point.lon, t(point.name));
    });
    button(controls, t('빠른 이동'), async () => {
      remember();
      if (!await ctx.go(point.lat, point.lon, t(point.name)) && alive) {
        pending.delete(ctx.game);
        refresh();
      }
    });
    return false;
  }

  function market(parent, stop, env) {
    if (!stop.digits) return;
    const { open, next, start, end } = marketHours(stop, env.day, env.hour);
    line(parent, t(open ? '장 열림' : '다음 장날') + ' ' + iso(next) + ' / ' + start + ':00 ~ ' + end + ':00');
  }

  function shipping(parent, state, env, action) {
    const lot = state.lot;
    const stops = route(lot.region, lot.channel);
    const stop = stops[lot.stage];
    const bill = quote(lot, env, state);
    const product = daily(lot.region, lot.crop, lot.day);
    const pane = box(parent, t('배송 중') + ' / ' + t(cargoName(lot, product.fresh)) + ' × ' + lot.quantity);
    line(pane, t(regions[lot.region].name) + ' → ' + stops.map(s => t(s.name)).join(' → '));
    if (!bill) { line(pane, t(messages.clock)); return; }
    line(pane, t('납품 기한') + ' ' + iso(bill.due));
    if (lot.pack) shippingTerms(ui, pane, t, lot, bill, env);
    if (bill.eligible) {
      line(pane, t('예상 정산일') + ' ' + iso(bill.settlement) + ' / ' + won(bill.sale) + ' / +' + bill.points + ' P');
      if (bill.repeated) line(pane, t('오늘 이 경로의 거리 보상은 이미 받았어요.'));
      holding(ui, pane, t, env, lot, state, bill);
      const final = lot.stage === stops.length - 1;
      line(pane, t('다음 목적지') + ' ' + (lot.stage + 1) + '/' + stops.length, true);
      if (lot.stage === 1 && ctx.openSection) {
        const key = point => Object.keys(piers).find(id => piers[id] === point);
        const from = key(stops[0]), to = key(stop);
        if (from && to && distance(env.position, stop) > radius) {
          button(row(pane), t('여객선 연결'), () => ctx.openSection('islands', { from, to, cargo: true }), true);
        }
      }
      const near = location(pane, handoffPoint(stop, env, radius), env);
      market(pane, stops[stops.length - 1], env);
      if (!final) line(pane, t('항구마다 도착을 확인하세요. 선박 탑승은 별도예요.'));
      if (final && !bill.open && env.day >= bill.ready) line(pane, t(messages.closed));
      button(row(pane), t(final ? '납품하고 정산' : '항구 도착 확인'), () => action('handoff'), true, !near || env.day < bill.ready || (final && !bill.open));
    } else line(pane, t(messages.late));
    if (confirming) line(pane, t('반납해도 오늘 배정량은 돌아오지 않아요.'));
    button(row(pane), t(confirming ? '반납 확정' : '화물 반납'), () => {
      if (confirming) action('return');
      else { confirming = true; render(); }
    });
  }

  function choose(parent, env) {
    const choices = row(parent);
    select(choices, '산지', Object.entries(regions).map(([id, r]) => [id, t(r.name)]), region, id => {
      region = id; pack = 'plain';
      crop = regions[region].crops[0];
      if (isFair(channel)) channel = 'fair';
      if (!islandRuns[id] && channel === 'island') channel = 'wholesale';
      quantity = 1;
      refresh();
    });
    select(choices, '품목', regions[region].crops.map(id => [id, t(goods[id].name)]), crop, id => {
      crop = id; pack = 'plain';
      quantity = 1;
      refresh();
    });
    if (region !== 'jeju') return;
    const points = Object.entries(apcs).map(([id, [lat, lon]]) => ({ id, d: distance(env.position, { lat, lon }) }));
    points.sort((a, b) => a.d - b.d);
    select(parent, '제주 산지유통센터', points.map(({ id, d }) => [id, 'APC #' + id + ' / ' + km(d)]),
      centre, id => { centre = Number(id); refresh(); });
    line(parent, t('제주특별자치도 자료') + ' 2022-11-03 / ' + t('감귤 취급은 게임 설정'));
  }

  function order(parent, state, env, action) {
    choose(parent, env);
    const product = goods[crop];
    const output = daily(region, crop, env.day);
    if (!permitted(crop, env.month, pack)) pack = 'plain';
    const { max, remaining } = available(state, region, crop, env, pack);
    const producer = box(parent, t(output.name) + ' / ' + t(output.fresh ? '생산철' : '저장 출하'));
    const near = location(producer, source(region, centre), env, true);
    if (regions[region].locality) line(producer, t('읍면동 대표점 기준 가상 집하장'));
    line(producer, t('오늘 공급') + ' ' + output.output + ' / ' + t('재고') + ' ' + output.stock +
      ' / ' + t('남은 배정량') + ' ' + remaining);
    const duty = crew(region, product, env);
    const roster = ui.add(producer, 'details');
    ui.add(roster, 'summary', t(duty.role) + ' / ' + t(duty.task), 'cursor:pointer;padding:8px 0');
    line(roster, t(duty.role) + ' ' + hours(duty.periods, t('휴무')));
    line(roster, t('출하 담당자') + ' ' + hours(duty.clerk, t('휴무')));
    line(producer, t(duty.loading ? '직원 상차' : '간이 인수대') + ' / ' + t('상차 한도') + ' ' + duty.limit);
    const panel = box(parent, t('운송 의뢰'));
    if (!route(region, channel).length) channel = 'wholesale';
    const fair = routeEnd(region, 'fair');
    const destination = routeEnd(region, 'wholesale');
    const buyers = [
      ['wholesale', t(destination.name) + ' / ' + t('도매 거래')],
      ['fair', t(fair.name) + ' / ' + t('오일장')],
    ];
    if (isFair(channel) && channel !== 'fair') {
      buyers.push([channel, t(routeEnd(region, channel).name) + ' / ' + t('오일장')]);
    }
    const island = islandRuns[region];
    if (island) buyers.push(['island', t(island[1].name) + ' / ' + t('섬 배송')]);
    select(panel, '판매처', buyers, channel, id => { channel = id; refresh(); });
    const choice = { region, crop, channel, centre: region === 'jeju' ? centre : 0, pack };
    planView(ui, panel, t, state, env, choice, action);
    if (isFair(channel)) market(panel, routeEnd(region, channel), env);
    quantity = Math.max(1, Math.min(max, quantity));
    if (max) {
      select(panel, '화물 수량', Array.from({ length: max }, (_, i) =>
        [i + 1, (i + 1) + ' × ' + crateKg(crop, pack) + ' kg']), quantity, n => { quantity = Number(n); refresh(); });
    }
    const lot = max ? { ...choice, day: env.day, quantity, harvest: duty.harvest } : null;
    const bill = lot && quote(lot, env, state);
    if (supportsFarm(region, crop)) {
      button(row(producer), t(farmOpen ? '내 농장 닫기' : '내 농장 열기'), () => {
        farmOpen = !farmOpen;
        refresh();
      });
      if (farmOpen) {
        const host = ui.add(producer, 'div');
        const show = () => drawFarm(ui, host, t, state, env, choice, near, bill?.eligible ? lot : null, action);
        if (drawFarm) show();
        else {
          const current = () => alive && root.contains(host) && ctx.current?.() !== false && ctx.active() === env.actor;
          line(host, t('불러오는 중'));
          import('./farm/panel.js').then(({ showFarm }) => {
            if (!current()) return;
            drawFarm = showFarm;
            host.replaceChildren();
            show();
          }).catch(() => {
            if (current()) host.textContent = t('여행 정보를 불러오지 못했어요.');
          });
        }
      }
    }
    const picker = ui.add(panel, 'details');
    ui.add(picker, 'summary', t('주변 오일장 비교'), 'padding:12px 0;cursor:pointer;font-weight:700');
    const body = ui.add(picker, 'div');
    let ticket = 0;
    picker.ontoggle = async () => {
      const id = ++ticket;
      body.replaceChildren();
      if (!picker.open) return;
      const current = () => id === ticket && picker.open && alive && root.contains(picker) &&
        ctx.current?.() !== false && ctx.active() === env.actor;
      line(body, t('불러오는 중'));
      try {
        const { showFairs } = await import('./fair-view.js');
        if (!current()) return;
        body.replaceChildren();
        showFairs(ui, body, t, state, env, { ...choice, quantity }, next => {
          if (!current()) return;
          channel = next;
          refresh();
        });
      } catch {
        if (current()) body.textContent = t('여행 정보를 불러오지 못했어요.');
      }
    };
    packingPanel(ui, panel, t, state, env, choice, quantity, duty, method => {
      pack = method; refresh();
    });
    if (lot) {
      const late = !bill.eligible;
      if (!late) {
        line(panel, t('예상 정산일') + ' ' + iso(bill.settlement) + ' / ' + t('단가') + ' ' + won(bill.unit));
        line(panel, t('예상 판매액') + ' ' + won(bill.sale) + ' / +' + bill.points + ' P');
        if (bill.repeated) line(panel, t('오늘 이 경로의 거리 보상은 이미 받았어요.'));
        holding(ui, panel, t, env, lot, state, bill);
      }
      line(panel, t('직선 거리 합계') + ' ' + km(bill.metres) + ' / ' + t('납품 기한') + ' ' + iso(bill.due));
      if (channel === 'island') line(panel, island.map(p => t(p.name)).join(' → '));
      else if (route(region, channel).length > 1) {
        line(panel, route(region, channel).map(p => t(p.name)).join(' → '));
      }
      if (late) line(panel, t(messages.late));
      if (!late && duty.harvest) line(panel, t('수확 일손 보상 포함') + ' +' + (2 * quantity) + ' P');
      button(row(panel), t(duty.harvest ? '수확하고 출하' : '상차하고 출하'),
        () => action('take', lot), true, !near || late);
    } else line(panel, t(remaining ? messages.capacity : '오늘 배정량을 모두 썼어요.'));
    line(panel, t('판매액은 생산자 몫이며 운송 보상은 조합 포인트로 쌓여요.'));
  }

  function report(parent, state, env) {
    const country = ui.add(parent, 'details');
    ui.add(country, 'summary', t('전국 생산과 장날 전망'), 'cursor:pointer;padding:12px 0;font-weight:700');
    const body = ui.add(country, 'div');
    let ticket = 0;
    country.ontoggle = async () => {
      const id = ++ticket;
      body.replaceChildren();
      if (!country.open) return;
      const current = () => alive && id === ticket && country.open && root.contains(country) &&
        ctx.current?.() !== false && ctx.active() === env.actor;
      line(body, t('불러오는 중'));
      try {
        const { showOutlook } = await import('./outlook-view.js');
        if (!current()) return;
        body.replaceChildren();
        showOutlook(ui, body, t, state, env, (area, key, site) => {
          if (!current()) return;
          region = area; crop = key; centre = site || 21;
          channel = 'wholesale'; pack = 'plain'; quantity = 1;
          refresh();
        });
      } catch {
        if (current()) body.textContent = t('여행 정보를 불러오지 못했어요.');
      }
    };
    choose(parent, env);
    const product = goods[crop];
    const pane = box(parent, t(product.name) + ' / ' + t('생산 달력'));
    calendar(ui, pane, product, env.month, t);
    const now = daily(region, crop, env.day);
    line(pane, t('가상 기상 영향') + ' / ' + t(now.event.name) + ' / ' + t('감소량') + ' ' + now.loss);
    line(pane, t('이월 재고') + ' ' + now.carry + ' / ' + t('오늘 공급') + ' ' + now.output);
    weeklyView(ui, parent, t, state, region, crop, env.day);
    forecast(ui, parent, t, state, env, region, crop);
    const week = box(parent, t('지난 7일 단가') + ' / ' + product.kg + ' kg');
    const prices = dailyRange(region, crop, env.day - 6, 7);
    for (const [offset, data] of prices.entries()) {
      const day = env.day - 6 + offset;
      line(week, iso(day).slice(5) + ' / ' + t(data.name) + ' / ' + won(data.price));
    }
    const summary = box(parent, t('지역별 배송 실적'));
    for (const [id, data] of Object.entries(state.stats)) {
      line(summary, t(regions[id].name) + ' × ' + data.loads + ' / ' + data.kg + ' kg / ' + data.points + ' P');
    }
    if (!Object.keys(state.stats).length) line(summary, t('첫 배송을 기다리고 있어요.'));
  }

  function refresh() { notice = ''; confirming = false; render(); }

  let guide, opening = false;
  async function browseGuide(radio = false) {
    if (!alive || opening || guide || busy || ctx.current?.() === false) return;
    const owner = ctx.active();
    opening = true;
    try {
      const module = radio ? await loadRadio() : await import('./villages/view.js');
      if (!alive || ctx.current?.() === false || owner !== ctx.active() || busy) return;
      guide = module.mount(root, ui, ctx, () => {
        guide?.();
        guide = null;
        refresh();
      });
    } catch {
      if (alive && ctx.current?.() !== false && owner === ctx.active()) {
        notice = t(radio ? '방송국을 열지 못했습니다. 다시 시도해 주세요.' : '체험마을 목록을 불러오지 못했어요.');
        render();
      }
    } finally { opening = false; }
  }

  function render() {
    if (!alive || guide) return;
    const env = sample();
    if (!env) return;
    const state = load(env.actor);
    if (!state) {
      root.replaceChildren();
      line(root, t('기존 기록을 읽을 수 없어 거래를 잠갔어요.'));
      return;
    }
    const scroll = root.scrollTop;
    const body = root.ownerDocument.createDocumentFragment();
    if (state.lot) comparing = false;
    if (!stats && state.lot) { region = state.lot.region; crop = state.lot.crop; }
    const controls = row(body);
    if (!state.lot) button(controls, t(comparing ? '출하 화면' : '산지 비교'), () => {
      comparing = !comparing; stats = false; receipts = false; refresh();
    });
    button(controls, t(stats ? '출하 화면' : '지역 통계'), () => {
      stats = !stats; comparing = false; receipts = false; refresh();
    });
    if (state.receipts?.length) button(controls, t(receipts ? '출하 화면' : '영수증'), () => {
      receipts = !receipts; comparing = false; stats = false; refresh();
    });
    else receipts = false;
    button(controls, t('새로고침'), refresh);
    button(controls, t('체험마을 찾기'), () => browseGuide());
    button(controls, t('우리 고장 방송국'), () => browseGuide(true));
    line(body, iso(env.day) + ' ' + env.hour + ':' + String(env.minute).padStart(2, '0') + ' KST / ' + state.points + ' P');
    line(body, t('모의 거래입니다. 생산량, 시세, 일정과 거점은 추정치입니다.'));
    if (notice) line(body, notice, true).setAttribute('role', 'status');
    const action = (type, fields) => commit({ ...fields, type, region: state.lot?.region || region,
      actor: env.actor, rev: state.rev, day: env.day, expectedLot: state.lot });
    if (state.plan && !state.lot && !receipts && !comparing && !stats) {
      reminder(ui, body, t, state.plan, env, action, plan => {
        region = plan.region; crop = plan.crop; centre = plan.centre || 21;
        channel = plan.channel; pack = methodOf(plan); quantity = 1;
        refresh();
      });
    }
    if (receipts) {
      receiptList(ui, body, t, state, row => {
        region = row.region; crop = row.crop; centre = row.centre || 21;
        quantity = row.quantity; channel = row.channel; pack = methodOf(row);
        receipts = false;
        refresh();
      });
    } else if (comparing) {
      board(ui, body, t, state, env, filters, changes => {
        filters = { ...filters, page: 0, ...changes }; refresh();
      }, lot => {
        region = lot.region; crop = lot.crop; channel = lot.channel; pack = methodOf(lot);
        centre = lot.centre || 21; quantity = lot.quantity;
        comparing = false;
        refresh();
      });
    } else if (stats) report(body, state, env);
    else if (state.lot) shipping(body, state, env, action);
    else order(body, state, env, action);
    root.replaceChildren(body);
    // Assigning even zero forces layout of the newly built controls.
    if (scroll) root.scrollTop = scroll;
  }

  const storage = event => { if (event.key === KEY || !event.key) refresh(); };
  render();
  globalThis.addEventListener?.('storage', storage);
  globalThis.addEventListener?.('koop:gameday', refresh);
  return () => {
    alive = false;
    guide?.();
    guide = null;
    globalThis.removeEventListener?.('storage', storage);
    globalThis.removeEventListener?.('koop:gameday', refresh);
    root.replaceChildren();
  };
}
