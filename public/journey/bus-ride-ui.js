import { nextStops, aheadStop, rideCard, busTitle, dropState, nextCallState, busArrivalEvent } from './bus-ride-core.js';
import { createBusAlightReservation } from './bus-alight.js';
import { createBusTripStateStore, persistBusTripCheckpoint } from './bus-trip-state.js';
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
      timer = setInterval(poll,500);
      poll();
    },
    cancelDrop() { clearDrop(trafficNow()?.busTrip); },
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
  let busView, busSeat, drop, picks = 0;
  const alight = createBusAlightReservation();
  const rideState = createBusTripStateStore();
  let observedTrip = null;
  const clearDrop = trip => {
    const t = trip || trafficNow()?.busTrip;
    alight.cancel(t);
    drop = null;
    persistBusTripCheckpoint(rideState, t, trafficNow()?.riding, null);
  };
  const reserveDrop = (trip, stop) => {
    drop = alight.replace(trip, stop);
    if (drop) rideState.write(rideState.capture(trip,trafficNow()?.riding,drop));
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
    // A disappeared trip is a real alight/reboard boundary. Do not carry a
    // passenger's old destination into the next bus; only a page reload may
    // restore the durable record below.
    if (!traffic?.busTrip && observedTrip) {
      // Keep the durable reboard checkpoint across an intentional alight.
      // The next bus is still gated by route number/name/direction/loop.
      observedTrip = null;
    }
    if (traffic?.busTrip && traffic.busTrip !== observedTrip) {
      observedTrip = traffic.busTrip;
      const saved = rideState.read();
      const routeStops = rd?.seq ? nextStops(rd, 99, true) : [];
      const restored = saved && rideState.restore(saved, traffic.busTrip, rd, routeStops, alight);
      if (restored) {
        traffic.busTrip.stops = restored.stops;
        if (restored.arrival) traffic.busTrip.lastArrival = restored.arrival;
        drop = restored.reservation;
        if (restored.resumed && !restored.reservation) toast?.('같은 방향 버스로 여행을 이어가요.');
      } else if (saved) {
        rideState.clear();
      }
    }
    const regional = journey?.step(rd,x,z,now,traffic?.busTrip);
    const arrival = busArrivalEvent(rd, traffic?.busTrip);
    if (arrival && traffic.busTrip.lastArrivalKey !== arrival.key) {
      traffic.busTrip.lastArrivalKey = arrival.key;
      traffic.busTrip.lastArrival = arrival;
      journey?.onBusArrival?.(arrival, traffic.busTrip);
      rideState.write(rideState.capture(traffic.busTrip, rd, drop));
      // Arrival is the authoritative game event. Consume only the same
      // physical visit, then let the normal boarding toggle perform the
      // actual exit. A repeated name on a later loop cannot consume this.
      if (drop) {
        const arrived = alight.consume(traffic.busTrip, arrival);
        if (arrived) {
          const name = arrived.name;
          drop = null;
          // Preserve the last physical stop so an accidental exit can be
          // resumed by the next same-direction bus, including after reload.
          rideState.write(rideState.capture(traffic.busTrip, rd, null));
          traffic.toggleBusRide?.();
          observedTrip = null;
          toast?.(`${name}에 도착했어요.`);
          return checkBus(x,z,now);
        }
      }
    }
    const passenger = rd && G?.npc?.busSeat;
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
      drop = null;
      // Keep a reboard checkpoint before the bus object disappears.
      rideState.write(rideState.capture(traffic.busTrip, rd, null));
      traffic.toggleBusRide();
      observedTrip = null;
      if (!traffic.busTrip && away) toast?.(`${name}에 도착했어요.`);
      else if (!traffic.busTrip) {
        seat.guided();
        sayAt(local ? `${seat.name} “내릴 때예요! 조심히 가세요.”` : `${seat.name} “${name} 다 왔어요! 잘 가요.”`, facing, toast, 'info', seat);
      }
      return checkBus(x,z,now);
    }
    picks = help && !reminder && !drop ? (local ? 1 : stops.length) : 0;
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
          <button type="button" data-drop-action="cancel"><b>${esc(drop.name)}</b><span>자동 하차 취소</span><kbd>Shift+B</kbd></button>
          <button class="stop change-drop" type="button" data-drop-action="change"><span>다른 정류장으로 변경</span></button>`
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
      busBox.querySelector('[data-drop-action="cancel"]').onclick = () => {
        if (seat === busSeat) clearDrop(seat.ride);
        refresh();
      };
      busBox.querySelector('[data-drop-action="change"]').onclick = () => {
        if (seat === busSeat && drop) {
          // Change to the next physical visit without clearing the durable
          // reservation first. Same-name loop stops remain distinct by index.
          const current = drop;
          const candidates = stops.filter(stop =>
            stop !== current &&
            (stop.index !== current.index || stop.at !== current.at || stop.raw !== current.raw));
          const next = candidates[0];
          if (next && dropState(next, traffic.riding, traffic.busTrip, stops) !== 'lost') {
            reserveDrop(traffic.busTrip, next);
            toast?.(`하차 예약을 ${next.name}(으)로 변경했어요.`);
          } else {
            toast?.('변경할 다음 정류장이 없어요.');
          }
        }
        refresh();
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
        if (!seat.left && seat === G.npc?.busSeat && seat.ride === traffic.busTrip && !drop && picks &&
            (state === 'waiting' || state === 'near')) reserveDrop(traffic.busTrip, stops[i]);
        else toast?.('정류장이 바뀌어 자동 하차를 취소했어요.');
        refresh();
      };
    });
    busBox.classList.add('on');
    journey?.onPanel?.(true);
    if (traffic?.busTrip) rideState.write(rideState.capture(traffic.busTrip, rd, drop));
    return c;
  }

  if (G) panels.set(G,panel);
  return panel;
}
