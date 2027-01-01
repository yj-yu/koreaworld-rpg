import { createHampyeongMarketDay } from '../traffic-ext/hampyeong-market-day.js';

const DAY = 1440;
const MARKET_DAYS = [2, 7, 12, 17, 22, 27];
const STORAGE_KEY = 'koop.kw02.hampyeong-market.v1';
const CENTER = { lat: 35.065, lon: 126.516 };
const RANGE_M = 12000;

const q = () => new URLSearchParams(location.search);
const num = (name, fallback) => {
  const raw = q().get(name);
  if (!raw?.trim()) return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
};
const localClock = () => {
  const forced = q().get('kw02-date');
  const date = forced && /^\d{4}-\d{2}-\d{2}$/.test(forced) ? new Date(forced + 'T12:00:00+09:00') : new Date();
  const korea = new Date(date.getTime() + 9 * 3600000);
  const minute = num('kw02-minute', korea.getUTCHours() * 60 + korea.getUTCMinutes());
  return { date, day: korea.getUTCDate(), minute: ((minute % DAY) + DAY) % DAY };
};
const fmtTime = minute => {
  const m = ((Math.round(minute) % DAY) + DAY) % DAY;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

function distanceM(a, b) {
  return Math.hypot((a.lat - b.lat) * 111000, (a.lon - b.lon) * 91000);
}

function playerLL(game) {
  const p = game?.st?.pos, o = game?.manifest?.origin;
  if (!p || !o || !Number.isFinite(p.x + p.z + o.lat + o.lon)) return null;
  return { lat: o.lat - p.z / o.kz, lon: o.lon + p.x / o.kx };
}

function stopLL(stop) {
  return { lat: CENTER.lat - (stop?.z || 0) / 111000, lon: CENTER.lon + (stop?.x || 0) / 91000 };
}

function distanceToStop(game, stop) {
  const here = playerLL(game);
  return here && stop ? distanceM(here, stopLL(stop)) : Infinity;
}

export function marketClock(now = localClock()) {
  const market = MARKET_DAYS.includes(now.day);
  const minute = now.minute;
  const active = market && minute >= 300 && minute < 900;
  return { ...now, market, active, label: active ? '장날 우회 운행' : market ? '장날(정상 운행 시간)' : '정상 노선' };
}

export function makeMarketSummary(service, clock) {
  const state = service.state;
  const stops = service.replacements();
  const selected = stops.find(stop => stop.id === state.selectedReplacement);
  const transfer = selected ? service.walkingTransfer(selected.id, selected.id) : null;
  const connection = selected ? service.lastBusConnection({
    now: clock.minute,
    arrivalMinute: clock.minute,
    from: selected.id
  }) : null;
  return {
    phase: state.phase,
    label: clock.label,
    selected: selected?.id || null,
    walkMinutes: transfer?.minutes || 0,
    walk: state.walk,
    connection,
    replacements: stops.map(stop => ({ id: stop.id, name: stop.name, walkMinutes: stop.walkMinutes, walkM: stop.walkM }))
  };
}

export function mountHampyeongMarketDay({ game, documentRef = document } = {}) {
  const doc = documentRef;
  if (!game || !doc || doc.getElementById('kw02-market-day')) return null;
  const clock = marketClock();
  const service = createHampyeongMarketDay({ day: clock.day, minute: clock.minute });
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) service.restore(saved);
  } catch {}
  service.tick({ day: clock.day, minute: clock.minute });

  const root = doc.createElement('section');
  root.id = 'kw02-market-day';
  root.setAttribute('aria-label', '함평 장날 임시 정류장');
  root.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:1200;width:min(360px,calc(100vw - 28px));max-height:min(72vh,520px);overflow:auto;padding:14px;border:1px solid #f2b84b;border-radius:16px;background:rgba(20,24,31,.96);color:#f7f7f2;box-shadow:0 12px 40px #0008;font:14px/1.45 system-ui,sans-serif;display:none';
  doc.body.append(root);

  const nearby = () => {
    if (q().get('kw02') === '1') return true;
    const ll = playerLL(game);
    return !!ll && distanceM(ll, CENTER) <= RANGE_M;
  };
  const persist = () => { try { localStorage.setItem(STORAGE_KEY, service.save()); } catch {} };
  const render = () => {
    const c = marketClock();
    service.tick({ day: c.day, minute: c.minute });
    const summary = makeMarketSummary(service, c);
    const rows = summary.replacements.map(stop => {
      const selected = stop.id === summary.selected;
      return '<button type="button" data-stop="' + esc(stop.id) + '" style="display:block;width:100%;margin:7px 0;padding:10px;text-align:left;border:1px solid ' + (selected ? '#ffd166' : '#526070') + ';border-radius:10px;background:' + (selected ? '#513d12' : '#1f2937') + ';color:#fff">' + esc(stop.name) + '<br><small>' + stop.walkM + 'm · 약 ' + stop.walkMinutes + '분 보행</small></button>';
    }).join('');
    const connection = summary.connection;
    const walk = summary.walk || { status: 'idle', stopId: null };
    const walkAction = walk.status === 'walking'
      ? '<button type="button" data-walk-cancel style="margin-top:7px;padding:8px 10px;border:0;border-radius:8px;background:#fca5a5;color:#450a0a">보행 취소</button><br><small>임시 정류장까지 직접 걸어가세요. 가까이 도착하면 자동 완료됩니다.</small>'
      : walk.status === 'completed'
        ? '<small style="display:block;margin-top:7px;color:#86efac">보행 완료 · 임시 정류장 도착 처리됨</small>'
        : '<button type="button" data-walk-start style="margin-top:7px;padding:8px 10px;border:0;border-radius:8px;background:#60a5fa;color:#082f49">보행 시작</button>';
    root.innerHTML = '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><strong>함평 오일장 버스</strong><button type="button" data-close aria-label="닫기" style="border:0;background:transparent;color:#cbd5e1;font-size:20px">×</button></div>' +
      '<p style="margin:8px 0;color:#ffd166">' + esc(c.date.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })) + ' · ' + esc(summary.label) + ' · ' + fmtTime(c.minute) + '</p>' +
      (c.active ? '<p style="margin:8px 0">함평시장·터미널 승강장이 닫혔습니다. 아래 임시 정류장을 고르고 걸어가세요.</p><div>' + rows + '</div>' :
        '<p style="margin:8px 0">' + (c.market ? '장날이지만 현재 시간에는 정상 노선입니다.' : '오늘은 장날이 아니므로 평소 노선으로 운행합니다.') + '</p>') +
      (summary.selected ? '<div style="padding:9px;border-radius:10px;background:#172554">선택 완료 · 보행 약 ' + summary.walkMinutes + '분<br>' + walkAction +
        '<button type="button" data-walk style="margin-top:7px;padding:8px 10px;border:0;border-radius:8px;background:#334155;color:#e2e8f0">보행 안내</button>' +
        (connection ? '<br><small style="display:inline-block;margin-top:7px">' + (connection.connected ? '막차 연결 가능 · ' + fmtTime(connection.lastBusMinute) : '막차를 놓칩니다 · 다음 장날 운행을 이용하세요') + '</small>' : '') + '</div>' : '') +
      '<small style="display:block;margin-top:10px;color:#94a3b8">장날 종료 후 자동으로 정상 노선으로 복귀합니다. 선택과 보상은 하루 한 번만 저장됩니다.</small>';
    root.querySelector('[data-close]')?.addEventListener('click', close);
    root.querySelectorAll('[data-stop]').forEach(button => button.addEventListener('click', () => {
      service.selectReplacement(button.dataset.stop);
      persist();
      render();
    }));
    root.querySelector('[data-walk-start]')?.addEventListener('click', () => {
      const selected = service.state.selectedReplacement;
      const started = service.beginWalking(selected, marketClock().minute);
      if (started.started) {
        persist();
        game.hampyeongMarketDay.walkTarget = started.stop;
        game.toast?.('🚶 ' + started.stop.name + ' 보행을 시작했습니다. 가까이 이동하면 도착 처리됩니다.', 'tip');
        render();
      }
    });
    root.querySelector('[data-walk-cancel]')?.addEventListener('click', () => {
      if (service.cancelWalking()) {
        persist();
        delete game.hampyeongMarketDay.walkTarget;
        game.toast?.('보행을 취소했습니다.', 'tip');
        render();
      }
    });
    root.querySelector('[data-walk]')?.addEventListener('click', () => {
      const selected = service.state.selectedReplacement;
      const stop = service.replacements().find(row => row.id === selected);
      if (stop) game.toast?.('🚶 ' + stop.name + '까지 ' + stop.walkMinutes + '분 보행: 시장 가장자리 보행로를 따라 이동하세요.', 'tip');
    });
  };
  let dismissed = false, lastMinute = '';
  const close = () => { dismissed = true; root.style.display = 'none'; };
  const open = () => {
    dismissed = false;
    render();
    root.style.display = 'block';
  };
  const update = () => {
    if (!nearby()) {
      root.style.display = 'none';
      lastMinute = '';
      dismissed = false;
      return;
    }
    const clock = marketClock();
    const walkingStop = service.state.walk.status === 'walking' && service.replacements().find(stop => stop.id === service.state.walk.stopId);
    if (walkingStop && distanceToStop(game, walkingStop) <= 35) {
      const arrived = service.arriveWalking({ distanceM: distanceToStop(game, walkingStop), minute: clock.minute });
      if (arrived.completed) {
        persist();
        delete game.hampyeongMarketDay.walkTarget;
        game.toast?.('✅ ' + walkingStop.name + ' 도착 · 보행 보상을 지급했습니다.', 'success');
      }
    }
    const key = clock.day + '/' + clock.minute;
    if (key === lastMinute) return;
    lastMinute = key;
    service.tick(clock);
    if (!clock.active) {
      root.style.display = 'none';
      dismissed = false;
      persist();
    } else if (!dismissed) open();
  };
  game.hampyeongMarketDay = { service, open, close, snapshot: service.snapshot, startWalk: id => service.beginWalking(id, marketClock().minute), cancelWalk: service.cancelWalking, arriveWalk: options => service.arriveWalking(options) };
  update();
  const timer = setInterval(update, 2000);
  return { service, open, dispose() { clearInterval(timer); root.remove(); delete game.hampyeongMarketDay; } };
}
