import { piers } from './piers.js';
import { hold, itineraries, leg, minute, nearest } from './network.js';
import { islandAtlas } from './atlas.js';
import { activity, cargo, completed, openBook, rescue, rescueFrom } from './log.js';
import { controls, liveBoard } from './view.js';
import { prepare, remaining, nearby, displayTime, dayReturn, fromHere, follows } from './connections.js';
import { lastVisitStart, localPier } from './return-window.js';
import { returnView } from './return-view.js';
import { boardView } from './port-board.js';

const errors = {
  stale: '배편 기록이 바뀌어 최신 기록을 불러왔어요.',
  away: '선착장 반경 180m 안에서 다시 시도하세요.',
  walk: '탈것에서 내려 선착장까지 걸어오세요.',
  wind: '높은 파도나 강풍으로 출항을 멈췄어요.',
  fog: '안개가 걷힐 때까지 출항을 멈췄어요.',
  parcel: '맡은 짐의 목적지와 배송 상태를 확인하세요.',
  aboard: '먼저 하선하거나 승선을 취소하세요.',
  clock: '게임 시각을 확인하세요.',
  route: '다른 항구를 선택하세요.',
};
const shifts = {
  rest: '주민 휴식, 보관함 이용', load: '선원 물품 적재', market: '주민 장보기',
  sort: '부두 직원 화물 분류', break: '점심시간, 보관함 이용', deliver: '주민 마을 배송',
  dispatch: '부두 직원 배차', unload: '선원 화물 정리',
};
const product = {
  goods: '생활용품 꾸러미', fish: '건어물 상자', kelp: '해조류 상자',
  fruit: '과일 상자', mail: '섬 우편 가방',
};
const vessel = {
  car: '차도선 또는 카페리 등록', foot: '여객 전용선 등록',
  mixed: '차량선과 여객 전용선 혼재', unknown: '차량 선적 미확인',
  restricted: '차량 반입 제한',
};

// Opening a direct connection only needs a link check. Leave route building
// to the planner, which uses the traveller's actual departure time.
function connected(from, to) {
  return to && (leg(from, to) || itineraries(from, 0, { target: to }).length);
}

export function mount(root, ctx) {
  const { t } = ctx;
  const ui = controls(root);
  const { button, title, note, group, select, text } = ui;
  const actor = ctx.active();
  let disposed = false, busy = false, origin, dest, book, atlas = false;
  let revision, itinerary, freight = false;
  let sheet = null, ticket = 0;
  let showBoard = false, direct = false, confirming = false;
  const active = () => !disposed && ctx.current?.() !== false && ctx.active() === actor;
  const name = id => t(piers[id].name);
  const route = ({ from, to }) => name(from) + ' → ' + name(to);
  // Walking on a passenger deck still looks like walking to the phone.
  const onShip = () => ctx.game?.harbours?.ride || ctx.game?.harbours?.jump;
  const env = () => ({
    mode: onShip() ? 'other' : ctx.mode(), weather: ctx.game?.weather, at: ctx.now().getTime(), position: ctx.position(),
  });
  const lost = () => {
    // The fallback offers transport only. Even if storage becomes writable
    // during the jump, the player never confirmed cancelling a contract.
    book = null;
    confirming = false;
    const panel = ++ticket;
    root.replaceChildren();
    note(t('섬 기록을 열거나 저장할 수 없어요. 기존 기록은 그대로 두었습니다.'));
    button(t('다시 읽기'), draw);
    const back = rescue({}, ctx.position());
    if (back) button(t('육지로 긴급 복귀') + ' → ' + name(back), () => {
      if (panel === ticket && rescue({}, ctx.position()) === back) return travel(back, false, true);
    });
  };

  function apply(event) {
    if (!active() || busy) return false;
    let result;
    try {
      result = book.apply({ revision, ...event }, env());
      if (result.error) {
        ctx.notify(t(errors[result.error]));
        if (result.error === 'stale') draw();
        return false;
      }
      revision = result.state.revision;
    } catch {
      lost();
      return false;
    }
    // A failure in the optional journal cannot roll back a saved crossing.
    try {
      if (result.arrived) ctx.arrived?.('islands', result.arrived);
      if (result.stamp) ctx.stamp?.('islands', piers[result.stamp].name, result.stamp);
    } catch {
      ctx.notify(t('여행 기록을 저장하지 못했어요.'));
    }
    return true;
  }

  function act(event, message) {
    if (!apply(event)) return;
    if (message) ctx.notify(t(message));
    draw();
  }

  // Reopening directions midway through a crossing must not turn the
  // remaining legs into a new itinerary. The return button needs the
  // completed prefix too. Re-read the active traveller before skipping
  // the write so a stale panel still follows the normal revision check.
  function rememberDeparture() {
    if (!active() || busy) return false;
    let saved;
    try {
      saved = book.current();
    } catch {
      lost();
      return false;
    }
    const p = saved.plan;
    if (saved.revision === revision && !saved.trip && p && p.index === itinerary.index &&
        !!p.freight === !!itinerary.freight && p.stops.length === itinerary.stops.length &&
        p.stops.every((id, i) => id === itinerary.stops[i])) return true;
    return apply({ type: 'plan', plan: { ...itinerary, index: 0,
      stops: itinerary.stops.slice(itinerary.index) } });
  }

  async function travel(id, boarding = false, emergency = false) {
    if (!active() || busy) return;
    const swimming = emergency && ctx.game?.st?.swimP?.on;
    if (onShip() || (!swimming && ctx.mode() !== 'foot')) {
      ctx.notify(t(errors.walk));
      return;
    }
    const p = piers[id].hall ?? piers[id];
    if (emergency && book) {
      // A different panel may have accepted a parcel since the warning.
      // Recheck before moving as well as at the landing write.
      let saved;
      try { saved = book.current(); }
      catch { lost(); return; }
      if (saved.revision !== revision) {
        ctx.notify(t(errors.stale));
        draw();
        return;
      }
    }
    if (boarding && !apply({ type: 'board', pier: origin, to: id, plan: itinerary })) return;
    if (!boarding && !emergency && !rememberDeparture()) return;
    const request = revision;
    busy = true;
    root.setAttribute('aria-busy', 'true');
    let ok = false;
    try {
      // Landing is a separate, proximity-checked action after the scene
      // loads. Closing the phone or losing a connection never grants a stamp.
      ok = await ctx.go(p.lat, p.lon, name(id));
    } catch {
      if (active()) ctx.notify(t('이동하지 못했어요. 잠시 후 다시 시도해 주세요.'));
    } finally {
      busy = false;
      if (!disposed) root.removeAttribute('aria-busy');
      // The operation may finish after the phone closed or an actor changed.
      // Revert only our own unlanded request. Keep the route for retry.
      // The current position belongs to the active body. It can confirm
      // a rescue after closing the phone, but never for another traveller.
      // Failed boarding only rolls back our revision and needs no position.
      if (book && ((!ok && boarding) || (ok && emergency && ctx.active() === actor))) {
        try {
          book.apply({ type: emergency ? 'rescued' : 'interrupted', revision: request, pier: id },
            { at: Date.now(), position: emergency ? ctx.position() : null });
          if (active()) { origin = dest = null; draw(); }
        } catch {
          if (active()) lost();
        }
      }
    }
  }

  function navigate(id, remember = false) {
    const p = piers[id].hall ?? piers[id];
    if (remember && !rememberDeparture()) return;
    if (active() && !busy) ctx.navigate(p.lat, p.lon, name(id));
  }

  function openSheet(options) {
    if (!active() || busy) return;
    const scroller = root.closest?.('.ph-c') || root.parentElement;
    sheet = { ...options, scroll: scroller?.scrollTop || 0 };
    draw();
    if (scroller) scroller.scrollTop = 0;
  }

  function catalogue(s) {
    islandAtlas(root, ui, ctx, s, {
      name, product, shifts,
      choose(from, to) {
        if (!active() || busy) return;
        direct = freight = atlas = false;
        origin = from;
        dest = to;
        if (root.parentElement) root.parentElement.scrollTop = 0;
        draw();
      },
    });
  }

  function pending(s, here, current) {
    if (s.trip) {
      // The saved crossing survives a reload even without its itinerary.
      const land = leg(s.trip.from, s.trip.to).land;
      const p = group();
      text(route(s.trip), p);
      if (here === s.trip.to) {
        button(t(land ? '현재 선착장 방문 확인' : '하선하고 방문 기록'), () => {
          if (!current()) return;
          direct = false;
          origin = here;
          dest = s.plan?.stops.at(-1);
          if (dest === here) { dest = null; freight = false; }
          act({ type: 'land' }, '도착을 기록했어요.');
        }, p, true);
      } else {
        note(t(land ? '도착 선착장 반경 180m 안에서 방문을 확인하세요.' : '도착 선착장에서 하선을 확인하세요.'), p);
        if (here === s.trip.from) button(t('출발지에서 다시 시도'), () => {
          if (!current()) return;
          origin = here;
          dest = s.plan?.stops.at(-1) || s.trip.to;
          act({ type: 'interrupted' });
        }, p);
        button(t('도착지 길 안내'), () => current() && navigate(s.trip.to), p);
      }
      button(t(land ? '여정 지우기' : '승선 취소'), () => {
        if (!current()) return;
        origin = dest = null;
        direct = freight = false;
        act({ type: 'cancel' }, land ? '여정을 지웠어요.' : '승선을 취소했어요.');
      }, p);
    }
    if (s.parcel) {
      const p = group();
      text(t(product[cargo(s.parcel.from, s.parcel.to)]) + ' / ' + route(s.parcel), p);
      if (here === s.parcel.to && s.parcel.crossed) {
        button(t('짐 전달하기'), () => current() && act({ type: 'deliver' }, '배송 도장을 받았어요.'), p, true);
      } else if (!s.trip && s.parcel.crossed) {
        // Already ashore. Guide to the recipient without replanning the
        // completed crossing over the remaining journey.
        button(t('도착지 길 안내'), () => current() && navigate(s.parcel.to), p);
      } else if (!s.trip) {
        button(t('배송 구간 보기'), () => {
          if (!current()) return;
          // A parcel must take its contracted crossing, even when an
          // indirect trip is faster. Preserve a matching onward itinerary.
          origin = s.parcel.from;
          const resume = follows(s.plan, origin, s.parcel.to);
          dest = resume ? s.plan.stops.at(-1) : s.parcel.to;
          direct = !resume;
          freight = false;
          draw();
        }, p);
      }
      button(t('의뢰 반납'), () => current() && act({ type: 'returnParcel' }, '배송 의뢰를 반납했어요.'), p);
    }
  }

  function planner(s, here, close, current) {
    function selectOrigin(id) {
      origin = id;
      direct = freight = false;
      dest = null;
      draw();
    }
    const now = ctx.now();
    const time = minute(now);
    if (!Number.isFinite(time)) return note(t(errors.clock));
    // A queued mainland shortcut must not follow a selection into an island.
    const from = origin;
    const list = itineraries(origin, time);
    const saved = remaining(s.plan, time);
    const picked = direct && remaining({ stops: [origin, dest], index: 0 }, time);
    // The board may reselect the final leg, or skip an island with a direct sailing.
    const continuing = saved && origin === saved.from && dest === saved.to &&
      (!picked || saved.legs.length === 1);
    const trip = picked || (continuing ? saved : list.find(q => q.to === dest) || list[0]);
    dest = trip.to;
    itinerary = continuing ? s.plan : prepare(trip);
    if (freight || (continuing && s.plan.freight)) itinerary.freight = true;
    const line = trip.legs[0];
    if (itinerary.freight) note(t('산지 화물 운송 중'));
    if (saved && !s.trip) {
      const panel = group();
      text(t('이어 가는 여정') + ' / ' + (s.plan.index + 1) + ' / ' + (s.plan.stops.length - 1), panel);
      note(s.plan.stops.map((id, i) => (i < s.plan.index ? '✓ ' : '') + name(id)).join(' → '), panel);
      if (!continuing) button(t('저장한 여정 보기'), () => {
        if (!current()) return;
        origin = saved.from;
        direct = false;
        dest = saved.to;
        freight = !!s.plan.freight;
        draw();
      }, panel);
      button(t('여정 지우기'), () => {
        if (!current()) return;
        origin = dest = null;
        freight = false;
        act({ type: 'cancel' }, '여정을 지웠어요.');
      }, panel);
    }
    title(t('출발 선착장'));
    const choices = close.length
      ? close.map(({ id }) => [id, name(id)])
      : Object.keys(piers).map(id => [id, name(id)]);
    select(choices, origin, t('출발 선착장'), id => {
      if (!current()) return;
      selectOrigin(id);
    });
    const away = close.find(q => q.id === origin);
    if (away) note(t('선착장까지 직선거리') + ' ' + (away.metres < 1000
      ? Math.round(away.metres) + ' m' : (away.metres / 1000).toFixed(1) + ' km'));
    if (here !== origin) {
      button(t('출발지 길 안내'), () => current() && navigate(from, true));
      if (!piers[from].island && !s.trip) button(t('출발 항구로 빠른 이동'), () => current() && travel(from));
      if (here) button(t('현재 선착장 선택'), () => current() && selectOrigin(here));
    } else if (!s.trip && (!s.visits[origin] || ctx.isNext?.('islands', origin))) {
      button(t(s.visits[origin] ? '현재 선착장 방문 확인' : '방문 도장 찍기'),
        () => current() && act({ type: 'visit', pier: origin }, '도착을 기록했어요.'));
    }
    note(t('현재 항구 일과 추정') + ' / ' + t(shifts[activity(origin, now)]));
    liveBoard(ctx, origin, note, button, current);
    button(t('항구 출발과 도착 보기'), () => { showBoard = true; draw(); });
    const reverse = fromHere(here, s.back);
    if (reverse && !s.plan && !s.parcel) {
      const last = reverse.stops.at(-1);
      button(t('온 길로 돌아가기') + ' → ' + name(last), () => {
        if (!current()) return;
        origin = here;
        dest = last;
        direct = freight = false;
        act({ type: 'plan', plan: reverse }, '여정을 저장했어요.');
      });
    }
    title(t('목적지와 환승'));
    select(list.map(q => {
      const shown = q.to === trip.to ? trip : q;
      return [q.to, name(q.to) + (shown.legs.length > 1 ? ' / ' + t('환승') : '')];
    }),
      dest, t('목적지와 환승'), id => {
        if (!current()) return;
        dest = id; direct = freight = false; draw();
      });
    const show = displayTime;
    if (!continuing) button(t('이 여정 저장'), () => current() && act({ type: 'plan', plan: itinerary }, '여정을 저장했어요.'));
    if (trip.legs.length > 1) note(t('환승마다 최소 15분의 여유를 두었어요.'));
    for (const e of trip.legs) {
      const p = group();
      text(route(e), p);
      note(show(e.start) + ' → ' + show(e.end) + ' / ' + t(e.land ? '섬 안 이동' : '추정 운항'), p);
      if (!e.land) note(t(vessel[e.vessel]), p);
    }
    if (trip.legs.length === 1 && itinerary.index > 0) {
      const home = itinerary.stops[0];
      const last = lastVisitStart(trip, home);
      note(last != null ? t('오늘 복귀할 수 있는 마지막 출발') + ' ' + show(last) + ' → ' + name(home)
        : t('도착 후 오늘 안에 출발지로 돌아갈 연결편이 없어요.'));
    } else if (trip.legs.length === 1 && !line.land) {
      const back = dayReturn(line);
      note(back ? t('오늘 돌아오는 마지막 배 추정') + ' ' + show(back.last.start)
        : t('오늘 안에 돌아오는 배가 없을 수 있어요.'));
    }
    if (trip.legs.some(e => !e.land)) button(t('당일치기 계산'), () => {
      openSheet({ kind: 'stay', plan: itinerary, stay: 60 });
    });
    const blocked = !line.land && hold(ctx.game?.weather);
    if (blocked) note(t(errors[blocked]));
    if (here === origin && !s.trip) {
      if (!blocked && !line.land && !itinerary.freight && !s.parcel && !completed(s, origin, line.to)) {
        button(t('배송 맡기') + ' / ' + t(product[cargo(origin, line.to)]), () =>
          current() && act({ type: 'collect', pier: origin, to: line.to, plan: itinerary }, '짐을 맡았어요. 배를 타고 건너가세요.'));
      }
      if (!blocked) {
        const label = line.land ? '섬 안 빠른 이동' : '승선 후 빠른 이동';
        button(t(label) + ' → ' + name(line.to), () => current() && travel(line.to, true), root, true);
        note(t(line.land ? '이동 후 섬과 항구를 다시 열어 도착을 확인하세요.' : '이동 후 섬과 항구를 다시 열어 하선하세요.'));
      }
    }
    note(t('모든 시각은 게임용 추정입니다. 실제 운항은 미확인입니다.'));
    note(t(line.land ? '섬 안 빠른 이동은 도보 전용입니다. 게임 시각은 그대로입니다.'
      : '빠른 이동은 도보 전용입니다. 대기와 항해를 생략하며 게임 시각은 그대로입니다.'));
    note(t('자료: 해양수산부 바다내비, 한국해양교통안전공단 여객선 항해정보, 비짓제주'));
  }

  function draw() {
    if (!active() || busy) return;
    let s;
    try {
      book ||= openBook(actor, globalThis.localStorage);
      s = book.current();
    } catch {
      lost();
      return;
    }
    root.replaceChildren();
    const pos = ctx.position(), meeting = nearest(pos), here = meeting?.id;
    const shore = localPier(pos, meeting);
    if (revision == null) {
      const intent = ctx.intent;
      if (!s.trip && !s.plan && intent?.via && here !== intent.from &&
          Object.hasOwn(piers, intent.via) && connected(intent.via, intent.from)) {
        origin = intent.via;
        dest = intent.from;
      } else if (!s.trip && intent && Object.hasOwn(piers, intent.from) &&
          (intent.to ? connected(intent.from, intent.to) : !s.plan)) {
        origin = intent.from;
        dest = intent.to;
        freight = !!intent.cargo;
      }
    } else if (revision !== s.revision) {
      // A different transfer can replace a direct sailing while the
      // phone is open. Never carry a rescue confirmation across revisions.
      origin = dest = sheet = null;
      direct = freight = confirming = showBoard = false;
    }
    revision = s.revision;
    if (!origin && s.plan) {
      origin = s.plan.stops[s.plan.index];
      dest = s.plan.stops.at(-1);
      freight = !!s.plan.freight;
      direct = false;
    } else if (!origin) {
      // A rescue or a stale write can clear the plan in another panel.
      direct = freight = false;
    }
    // Reuse the sorted distances when it also determines the default pier.
    let close;
    origin ||= here || s.trip?.to || (s.parcel?.crossed ? s.parcel.to : s.parcel?.from) ||
      shore?.id || (close = nearby(pos))[0]?.id || 'wando';
    const panel = ++ticket;
    if (sheet && !s.trip) return returnView(sheet, ctx, ui, s, {
      name, errors, navigate, draw, active: () => active() && !busy && panel === ticket,
      close() {
        if (!active() || busy || panel !== ticket) return;
        const scroll = sheet.scroll, scroller = root.closest?.('.ph-c') || root.parentElement;
        sheet = null;
        draw();
        if (scroller) scroller.scrollTop = scroll;
      },
      save(plan) {
        if (!active() || busy) return;
        sheet = null;
        if (!apply({ type: 'plan', plan })) return;
        direct = freight = false;
        origin = plan.stops[0];
        dest = plan.stops.at(-1);
        ctx.notify(t('여정을 저장했어요.'));
        draw();
      },
    });
    if (showBoard && !s.trip) return boardView({
      origin, ctx, name, controls: ui, errors, refresh: draw,
      close: () => { showBoard = false; draw(); },
      choose(id) {
        showBoard = false;
        // Confirming the next sailing, including the first one home, keeps
        // the destination. A changed destination or a direct shortcut still wins.
        if (!direct && follows(s.plan, origin, id) && dest === s.plan.stops.at(-1)) {
          return draw();
        }
        direct = true;
        freight = false;
        dest = id;
        draw();
      },
    });
    button(t(atlas ? '배편으로 돌아가기' : '섬 도감'), () => { atlas = !atlas; draw(); });
    if (atlas) return catalogue(s);
    // A retired button must not use the revision of a newer trip. Reject
    // it before changing the selection or writing to the traveller's book.
    const current = () => panel === ticket && active() && !busy;
    pending(s, here, current);
    if (!s.trip && here && ctx.openSection) {
      button(t('산지 장터에서 배송 확인'), () => { if (active() && !busy) ctx.openSection('rural'); });
    }
    const back = rescueFrom(s, shore);
    if (back && !s.trip && !confirming) button(t('육지로 가는 길'), () => {
      openSheet({ kind: 'home' });
    });
    if (confirming && back) {
      note(t('복귀하면 배편과 섬 배송 의뢰가 취소됩니다. 방문 도장은 유지됩니다.'));
      button(t('복귀 확정') + ' → ' + name(back), () => {
        if (panel !== ticket) return;
        confirming = false;
        if (rescue(s, ctx.position()) !== back) return draw();
        return travel(back, false, true);
      });
      button(t('여행 계속하기'), () => { confirming = false; draw(); });
      return;
    }
    if (back) button(t('육지로 긴급 복귀') + ' → ' + name(back), () => {
      if (panel !== ticket) return;
      if (rescue(s, ctx.position()) !== back) return draw();
      if (s.plan || s.parcel || s.trip) { confirming = true; return draw(); }
      return travel(back, false, true);
    });
    if (!s.trip) planner(s, here, close ?? nearby(pos), current);
    button(t('위치와 시간 새로고침'), draw);
  }

  draw();
  return () => {
    disposed = true;
    if (busy) root.removeAttribute('aria-busy');
    root.replaceChildren();
  };
}
