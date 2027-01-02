import { nextStops, aheadStop, rideCard, busTitle, dropState, nextCallState } from './bus-ride-core.js';
import { createBusAlightReservation } from './bus-alight.js';
import { createBusJourneyState } from './bus-journey-state.js';
import { createBusJourneyRecovery } from './bus-journey-recovery.js';
import { sayAt, facing } from '../npc/speech-bubble.js';
import { keyIs } from './guide-core.js';
import { readLevel } from './toast-level.js';
import { lineIcons } from '../ui/line-icons.js';

const panels = new WeakMap();
const fmtD = d => (d < 1e3 ? `${Math.round(d)}m` : `${(d / 1e3).toFixed(1)}km`);
const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

// A first ride in Seoul shouldn't load the nationwide travel journal.
// If the player later opens it, hand the same card to its existing poll.
export function ridePanel(G, toast) {
  if (panels.has(G)) return panels.get(G);
  const D = document;
  const trafficNow = () => { const t = G?.traffic; return typeof t === 'function' ? t() : t; };
  let journey, timer, muted;
  function stop() {
    if (timer != null) clearInterval(timer);
    timer = null;
  }
  function poll() {
    const pos = G.st?.pos;
    checkBus(pos?.x,pos?.z);
    if (!trafficNow()?.busTrip) stop();
  }
  const panel = {
    attach(context) { stop(); journey = context; return panel; },
    start() {
      if (journey || timer != null || !trafficNow()?.busTrip) return;
      muted = readLevel() === 'off';
      const saved = loadJourney();
      if (saved) {
        const resumed = panel.restore(saved);
        if (!resumed.ok) clearPersistedJourney();
      }
      timer = setInterval(poll,500);
      poll();
    },
    cancelDrop() { clearDrop(trafficNow()?.busTrip); persistJourney(); },
    snapshot() { return journeyState.snapshot(); },
    restore(saved) {
      const traffic = trafficNow(), trip = traffic?.busTrip, riding = traffic?.riding;
      if (!trip || !riding?.seq) return { ok: false, action: 'no-trip' };
      journeyState.board(trip);
      const stops = nextStops(riding, 99, true);
      const result = journeyState.restore(trip, stops, saved);
      if (result.ok && saved.recovery) recovery.restore(trip, saved.recovery);
      if (result.ok && result.reserved) {
        const key = journeyState.current();
        drop = alight.restore(trip, stops, key);
        if (!drop) { journeyState.cancel(trip); return { ok: false, action: 'reservation-missing' }; }
      }
      if (result.ok) persistJourney();
      return result;
    },
    journeyState,
    checkBus
  };
  const busBox = D.createElement('div');
  busBox.id = 'journey-bus';
  busBox.setAttribute?.('role', 'status'); busBox.setAttribute?.('aria-live', 'polite');
  const bcss = D.createElement('style');
  bcss.textContent = '#journey-bus{position:fixed;left:16px;bottom:220px;z-index:39;max-width:min(300px,78vw);padding:8px 12px;border-radius:10px;background:rgba(20,24,32,.84);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-bus.on{opacity:1;transform:none}#journey-bus small{opacity:.75}#journey-bus .st{display:inline-block;margin-top:4px;padding:1px 7px;border:2px solid #f6c344;border-radius:6px;color:#f6c344;font-weight:700;font-size:12px;transform:rotate(-3deg)}';
  bcss.textContent += `
    #journey-bus button{display:flex;gap:8px;align-items:center;margin-top:7px;padding:7px 10px;min-height:40px;border:0;border-radius:8px;background:#a7f3d0;color:#073b38;font:inherit;cursor:pointer}
    #journey-bus.on button{pointer-events:auto}
    #journey-bus button.stop{width:100%;margin-top:3px;padding:4px 7px;min-height:36px;color:white;background:#394954}
    #journey-bus button.stop small{margin-left:auto}
    #journey-bus button.stop kbd{background:#fff2}
    #journey-bus button.stop:hover{background:#256657}
    #journey-bus .soon{color:#ffe591;font-weight:700}
    @media(max-height:630px){body.mb-touch #journey-bus button.stop{min-height:30px;padding:2px 5px}}
    #journey-bus button:active{background:#6ee7b7}
    #journey-bus .thanks{margin-top:6px;color:#a7f3d0}
    #journey-bus kbd{font:600 11px system-ui;padding:2px 4px;border-radius:4px;background:#fff9}
    body.mb-touch #journey-bus kbd{display:none}
    body.mb-port #journey-bus{left:8px;bottom:min(382px,100dvh - 286px);max-width:calc(100vw - 104px);line-height:1.3}
    @media(max-height:700px){
      body.mb-port #journey-bus{top:calc(106px + var(--mb-t,0px));bottom:auto;padding:5px 8px;font-size:12px;line-height:1.2}
      body.mb-port #journey-bus button{margin-top:4px}
      body.mb-port #journey-bus .thanks{margin-top:3px}
      body.mb-port #journey-bus button.stop{margin-top:2px}
    }
    @media(max-width:1100px) and (max-height:700px){
      body:has(#journey-bus.on) #ui-coach.open{visibility:hidden}
    }
    @media(max-height:540px){#journey-bus{bottom:clamp(12px,100dvh - 306px,220px)}}
    @media(max-height:420px){#journey-bus{left:30%;top:26%;bottom:auto;font-size:12px;line-height:1.3;padding:6px 10px}}
    body.mb-port #journey-bus.route-line {top:auto; bottom:clamp(164px,36dvh,340px); left:var(--edge-x,12px)}
    body.mb-land #journey-bus.route-line {left:calc(var(--edge-x,12px) + 30vw + 6px); max-width:calc(70vw - 186px); top:calc(var(--edge-y,12px) + 48px); bottom:auto}
  `;
  D.head?.appendChild?.(bcss); D.body?.appendChild?.(busBox);
  let busView, busSeat, drop, picks = 0, changing = false;
  const alight = createBusAlightReservation();
  const journeyState = createBusJourneyState();
  const recovery = createBusJourneyRecovery();
  const journeyStorageKey = 'seoulworld-rpg.bus-journey.v2';
  const persistJourney = () => { try { localStorage.setItem(journeyStorageKey, JSON.stringify({ ...journeyState.snapshot(), recovery: recovery.snapshot() })); } catch {} };
  const loadJourney = () => { try { return JSON.parse(localStorage.getItem(journeyStorageKey) || 'null'); } catch { return null; } };
  const clearPersistedJourney = () => { try { localStorage.removeItem(journeyStorageKey); } catch {} };
  const clearDrop = trip => { alight.cancel(trip); journeyState.cancel(trip); drop = null; changing = false; };
  const reserveDrop = (trip, stop) => {
    drop = alight.reserve(trip, stop);
    journeyState.reserve(trip, stop);
    recovery.reserve(trip, stop);
    changing = false;
    persistJourney();
    return drop;
  };
  const replaceDrop = (trip, stop, stops) => {
    const changed = journeyState.change(trip, stop, stops);
    if (!changed.ok) return null;
    alight.cancel(trip);
    recovery.change(trip, stop);
    drop = alight.reserve(trip, stop);
    changing = false;
    persistJourney();
    return drop;
  };
  const pickKey = e => picks && e.shiftKey && !(e.altKey || e.metaKey || e.ctrlKey) &&
    /^Digit[123]$/.test(e.code) && +e.code[5] <= picks ? +e.code[5] : 0;
  // Keep B for alighting. While the ride card is up, a late Shift+B
  // must not drop the player into traffic after the doors have closed.
  const seatKey = { code:'KeyB', shift:true };
  const seatClaim = e => e.type !== 'keyup' && (keyIs(seatKey,e) || !!pickKey(e));
  function seatKeyDown(e) {
    if (!seatClaim(e) || /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName) ||
        D.activeElement?.isContentEditable || D.body.classList.contains('ui-modal')) return;
    e.preventDefault();
    if (e.repeat) return;
    const pick = pickKey(e);
    if (pick) busBox.querySelectorAll('button.stop')[pick-1]?.click();
    else if (busSeat?.offer || drop) busBox.querySelector('button')?.click();
    else toast?.('지금은 자리를 양보할 수 없어요.');
  }
  let lineOn = 0, lineHtml = '';
  function rideLine(rd, tr) {
    const no = rd.showNo ?? rd.lineNo, seq = rd.seq ? nextStops(rd, 99) : null, nx = seq ? seq[0] : aheadStop(rd, tr), passed = tr?.busTrip?.stops | 0;
    const html = `🚌 <b>${no ? esc(no) : '<span>' + esc(rd.showName ?? rd.lineName ?? '시내버스 (노선 추정)') + '</span>'}</b> → `
      + (nx ? `<span>다음</span>: <span data-pl>${esc(nx.name)}</span> <small>${fmtD(nx.d)}</small>` : '<span>다음 정류장 찾는 중</span>')
      + (seq ? `, <span>남은 정류장</span> ${seq.length}` : passed ? `, <span>지나온 정류장</span> ${passed}` : '');
    if (html !== lineHtml) { lineHtml = html; busBox.innerHTML = html; lineIcons(busBox); }
    busBox.classList.add('on');
  }
  function checkBus(x, z, now = Date.now()) {
    let traffic, rd = null; try { traffic = trafficNow(); rd = traffic?.riding || null; } catch {}
    if (traffic?.busTrip) {
      if (journeyState.phase() === 'off') journeyState.board(traffic.busTrip);
      else if (journeyState.phase() === 'alighted' && traffic.riding?.seq) { journeyState.reboard(traffic.busTrip); persistJourney(); }
    }
    const regional = journey?.step(rd,x,z,now,traffic?.busTrip);
    const passenger = rd && G?.npc?.busSeat;
    if (recovery.phase() === 'awaiting-reboard' && traffic?.busTrip && traffic?.riding) {
      const resumed = recovery.reboard(traffic.busTrip, null);
      if (resumed.ok) {
        journeyState.reboard(traffic.busTrip);
        const resumedStops = nextStops(traffic.riding, 99, true);
        const resumedTarget = recovery.target();
        const resumedDrop = resumedTarget && alight.restore(traffic.busTrip, resumedStops, resumedTarget);
        if (resumedDrop) {
          drop = resumedDrop;
          journeyState.reserve(traffic.busTrip, resumedTarget);
        }
        persistJourney();
      }
    }
    if (drop && traffic?.busTrip) drop = alight.current(traffic.busTrip) || drop;
    // Once the helper has left, only an already chosen stop can survive.
    const seat = passenger?.left && (!drop || passenger !== busSeat) ? null : passenger;
    const reminder = !!seat?.left;
    // Without a regional fare card, only show a real passenger's action.
    // Keep the same ride object until the door event or a transfer.
    const local = !regional && rd?.e && !rd.e.kr && !rd.seq && seat?.ride &&
      seat.ride === traffic?.busTrip && !!(seat.offer || seat.atStop === seat.ride.stops || (seat === busSeat && drop?.next));
    const ride = regional || (local && seat.ride);
    // 20차 비평: 서울 버스를 타는 동안 노선, 다음 정류장, 남은 정류장 줄이 없었다. 카드가 없는 탄 동안은 한 줄로
    const hidden = journey ? journey.hidden() : muted;
    if (!ride || hidden) {
      if (!ride && drop && recovery.phase() === 'reserved') {
        recovery.interrupted(traffic?.busTrip || null, rd?.e ? { name: rd.e.sn, raw: rd.e.sn, at: rd.e.stopS } : null, 'route-ended');
        persistJourney(); drop = null;
      }
      if (!ride && !hidden && ['recovery','walking','awaiting-reboard'].includes(recovery.phase())) {
        const statusText = recovery.phase() === 'recovery' ? '노선이 끝나 목적지에 도착하지 못했어요.' : recovery.phase() === 'walking' ? '도보로 목적지에 복귀하는 중이에요.' : '반대편 버스를 기다리는 중이에요.';
        busBox.innerHTML = '<b>🚌 여행 복구</b><div>' + esc(statusText) + '</div>' + (recovery.phase() === 'recovery' ? '<button class="recover-walk" type="button">도보로 복귀</button><button class="recover-reboard" type="button">반대편 버스 재승차</button>' : '');
        busBox.classList.add('on');
        busBox.querySelector('.recover-walk')?.addEventListener('click', () => { recovery.choose('walk'); persistJourney(); checkBus(x,z,now); });
        busBox.querySelector('.recover-reboard')?.addEventListener('click', () => { recovery.choose('reboard'); persistJourney(); checkBus(x,z,now); });
        return null;
      }
      if (busView) {
        journey?.onPanel?.(false);
        globalThis.__keyClaims?.delete(seatClaim);
        globalThis.removeEventListener?.('keydown',seatKeyDown,true);
        busView = busSeat = null; clearDrop(traffic?.busTrip); picks = 0; busBox.classList.remove('on'); busBox.innerHTML = '';
      }
      // Release seat shortcuts before switching to the passive route line.
      if (rd && !hidden) { if (!lineOn) busBox.classList.add('route-line'); lineOn = 1; rideLine(rd, traffic); return null; }
    }
    if (lineOn) { busBox.classList.remove('route-line'); lineOn = 0; lineHtml = ''; busBox.classList.remove('on'); busBox.innerHTML = ''; }
    if (!ride || hidden) return null;
    if (!busView) {
      (globalThis.__keyClaims ||= new Set()).add(seatClaim);
      globalThis.addEventListener?.('keydown',seatKeyDown,true);
    }
    // Only the passenger we actually gave the seat to can help. A transfer,
    // a different body or turning off the card quietly withdraws consent.
    const help = seat?.guided && seat.ride === traffic?.busTrip && traffic.toggleBusRide;
    const stops = nextStops(rd, undefined, !!help);
    if (drop && traffic?.busTrip && rd?.seq && !journeyState.replan(traffic.busTrip, nextStops(rd, 99, true))) {
      clearDrop(traffic.busTrip);
      toast?.('노선이 바뀌어 예약한 정류장을 찾지 못했어요. 다시 선택해 주세요.');
      return checkBus(x, z, now);
    }
    const c = local ? { title:busTitle(rd.showNo ?? rd.lineNo), stops:[] } :
      rideCard(ride, stops, ride.city);
    if (!help || seat !== busSeat) clearDrop(traffic?.busTrip);
    const status = drop && (drop.next ? nextCallState(seat,rd,traffic.busTrip) : dropState(drop, rd, seat.ride, stops));
    // A stop is recorded as the doors start moving. Earlier than the
    // half-open threshold in boarding.press(), a press rings for the next stop.
    if (status === 'lost') {
      clearDrop(seat?.ride);
      toast?.('정류장이 바뀌어 자동 하차를 취소했어요.');
      if (local || reminder) return checkBus(x,z,now);
    } else if (status === 'open' && (!traffic.boarding || traffic.busDoor(seat.ride.bus) >= .5)) {
      const name = drop.name, away = seat.away;
      const arrived = alight.consume(traffic.busTrip, drop);
      const journeyArrival = journeyState.arrive(traffic.busTrip, drop);
      recovery.arrive(traffic.busTrip, drop);
      drop = null;
      if (journeyArrival.ok) persistJourney();
      traffic.toggleBusRide();
      if (!traffic.busTrip && away) toast?.(`${name}에 도착했어요.`);
      else if (!traffic.busTrip) {
        seat.guided();
        sayAt(local ? `${seat.name} “내릴 때예요! 조심히 가세요.”` : `${seat.name} “${name} 다 왔어요! 잘 가요.”`, facing, toast, 'info', seat);
      }
      return checkBus(x,z,now);
    }
    picks = help && !reminder && (!drop || changing) ? (local ? 1 : stops.length) : 0;
    // Keep focus and a touch already in progress across distance updates.
    // The route can change underneath identical stop names.
    if (busView?.ride === ride && busSeat === seat && busView.drop === drop &&
        busView.status === status && busView.reminder === reminder && busView.picks === picks && busView.stops.length === stops.length &&
        stops.every((s,i) => {
          const old = busView.stops[i];
          return old.name === s.name && old.edge === s.edge && old.at === s.at && old.raw === s.raw;
        })) {
      for (let i = 0; i < stops.length; i++) {
        const el = busView.distances?.[i], text = fmtD(stops[i].d);
        if (el && el.textContent !== text) el.textContent = text;
      }
      return c;
    }
    const refresh = () => checkBus(G.st?.pos?.x ?? x,G.st?.pos?.z ?? z);
    const prompt = picks ? '<small>자동 하차할 곳을 고르세요</small>' : '<small>다음 정류장</small>';
    const rows = c.stops.map((t,i) => {
      const label = `<span>${esc(t.name)}</span> <small>${fmtD(t.d)}</small>`;
      return picks ? `<button class="stop" type="button">${label}<kbd>Shift+${i+1}</kbd></button>` :
        `<div>${t.icon} ${label}</div>`;
    }).join('');
    const extra = !seat ? '' : seat.offer
      ? `<button type="button"><b>${esc(seat.name)}</b><span>자리 양보하기</span><kbd>Shift+B</kbd></button>`
      : drop ? `<div class="thanks">${reminder
            ? '<b>하차 알림</b> ' + (status === 'near' ? '<span class="soon">곧 내릴 곳이에요.</span>' : '<span>승객이 먼저 내렸어요.</span>')
            : '<b>' + esc(seat.name) + '</b> ' + (status === 'near' ? '<span class="soon">곧 내려요. 짐 챙기세요!</span>' : '<span>도착하면 알려 드릴게요.</span>')}</div>
          <button type="button"><b>${esc(drop.name)}</b><span>자동 하차 취소</span><kbd>Shift+B</kbd></button>
          <button class="change-stop" type="button">다른 정류장으로 변경</button>`
      : `<div class="thanks"><b>${esc(seat.name)}</b> ${picks ? '<span>고마워요. 내릴 곳 챙겨 드릴게요.</span>' : '<span>고마워요. 잠깐 눈 좀 붙일게요.</span>'}</div>`;
    const localPick = local && picks ? '<button class="stop" type="button"><span>다음 정류장에서 자동 하차</span><kbd>Shift+1</kbd></button>' : '';
    const html = local ? `<b>${esc(c.title)}</b>` + extra + localPick :
      `<b>${esc(c.title)}</b>` + (c.sub ? ` <small>${esc(c.sub)}</small>` : '')
      + (rows ? `<div>${prompt}</div>` + `<div class="destinations">${rows}</div>` : '<div><small>노선 정류장 정보 없음</small></div>')
      + `<div class="st">${esc(c.stamp)}</div>` + extra;
    busSeat = seat;
    busBox.innerHTML = html; lineIcons(busBox);
    busView = { ride, drop, status, reminder, picks, stops, distances:busBox.querySelectorAll?.('.destinations small') };
    if (seat?.offer) busBox.querySelector('button').onclick = () => {
      if (seat !== busSeat || !seat.offer()) toast?.('지금은 자리를 양보할 수 없어요.');
      refresh();
    };
    else if (drop) {
      busBox.querySelector('button:not(.change-stop)').onclick = () => {
        if (seat === busSeat) { clearDrop(seat.ride); persistJourney(); }
        refresh();
      };
      busBox.querySelector('.change-stop').onclick = () => {
        if (seat === busSeat) { changing = true; picks = stops.length; refresh(); }
        else toast?.('지금은 하차 예약을 변경할 수 없어요.');
      };
    }
    else if (local && picks) busBox.querySelector('button.stop').onclick = () => {
      if (!seat.left && seat === G.npc?.busSeat && !drop && picks && seat === busSeat &&
          nextCallState(seat,traffic.riding,traffic.busTrip) === 'waiting')
        reserveDrop(traffic.busTrip, { next:true, name:'다음 정류장' });
      else toast?.('정류장이 바뀌어 자동 하차를 취소했어요.');
      refresh();
    };
    else if (picks) busBox.querySelectorAll('button.stop').forEach((btn,i) => {
      btn.onclick = () => {
        const r = traffic.riding;
        // A stale tap must never select a new stop in the same row.
        const state = dropState(stops[i],r,traffic.busTrip,nextStops(r,undefined,true));
        if (!seat.left && seat === G.npc?.busSeat && seat.ride === traffic.busTrip && picks &&
            (state === 'waiting' || state === 'near')) {
          if (changing && drop) replaceDrop(traffic.busTrip, stops[i], stops);
          else if (!drop) reserveDrop(traffic.busTrip, stops[i]);
          else toast?.('하차 예약을 변경할 수 없는 정류장이에요.');
        }
        else toast?.('정류장이 바뀌어 자동 하차를 취소했어요.');
        refresh();
      };
    });
    busBox.classList.add('on');
    journey?.onPanel?.(true);
    return c;
  }

  if (G) panels.set(G,panel);
  return panel;
}
