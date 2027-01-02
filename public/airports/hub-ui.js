// Panels of the big terminals: the check-in screen, the boarding pass, and one line that says where to go next.
import { card } from '../life/carried.js';
import { cabinSafetyBriefing, transferNotice } from './transfer-safety.js';
import { baggageLocationLabel } from './baggage-recovery-flow.js';
const tr = s => globalThis.__i18n?.tr?.(s) ?? s, en = () => document.documentElement?.lang === 'en';
const CSS = `.hub-desk{box-sizing:border-box;margin:auto;padding:0;width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 24px);border:1px solid #d1e6ff42;border-radius:18px;background:#0b1a2bf7;color:#f6f9fd;box-shadow:0 18px 60px #000a;font:500 15px/1.4 "Pretendard Variable",system-ui,sans-serif;overflow:hidden}
.hub-desk[open]{display:flex;flex-direction:column}.hub-desk::backdrop{background:#07142470}
.hub-desk header{display:flex;align-items:center;gap:8px;padding:10px 8px 4px 18px}.hub-desk h2{flex:1;margin:0;font-weight:700;font-size:18px;line-height:1.3;font-family:inherit}
.hub-desk .x{width:44px;height:44px;border:0;border-radius:10px;background:none;color:inherit;font:400 26px/1 system-ui;cursor:pointer}.hub-desk .x:hover{background:#ffffff20}
.hub-desk .body{overflow:auto;padding:4px 18px 8px;overscroll-behavior:contain}.hub-desk h3{margin:12px 0 6px;font-weight:600;font-size:14px;line-height:1.3;font-family:inherit;color:#bfcee1}
.hub-desk .rows{display:grid;gap:6px;max-height:268px;overflow:auto;overscroll-behavior:contain;padding:2px;margin:-2px}.hub-desk .row{display:grid;grid-template-columns:52px 1fr auto;gap:2px 10px;align-items:center;width:100%;min-height:52px;padding:7px 12px;border:1px solid #ffffff24;border-radius:12px;background:#ffffff0d;color:inherit;font:inherit;text-align:left;cursor:pointer}
.hub-desk .row:hover{background:#ffffff1c}.hub-desk .row b{font-weight:700;font-size:16px;font-variant-numeric:tabular-nums}.hub-desk .row small{color:#bfcee1;font-size:13px}.hub-desk .row span:last-child{text-align:right}
.hub-desk .two{display:grid;grid-template-columns:1fr 1fr;gap:6px}.hub-desk .two button{min-height:48px;padding:8px 10px;border:1px solid #ffffff24;border-radius:12px;background:#ffffff0d;color:inherit;font:inherit;cursor:pointer}.hub-desk .two button:hover{background:#ffffff1c}
.hub-desk .row[aria-pressed=true],.hub-desk .two button[aria-pressed=true]{border-color:#ffd23c;background:#ffd23c26}
.hub-desk footer{padding:10px 18px 16px}.hub-desk .go{width:100%;min-height:50px;border:0;border-radius:12px;background:#ffd23c;color:#14181c;font-weight:700;font-size:16px;line-height:1.2;font-family:inherit;cursor:pointer}.hub-desk .go:hover{background:#ffdf70}.hub-desk .go:active{background:#e8bd2c}
.hub-desk button:focus-visible{outline:2px solid #8fdafa;outline-offset:2px}.hub-desk p{margin:8px 0 0;color:#bfcee1;font-size:13px}
.hub-pass{width:min(430px,calc(100vw - 24px));background:#f7f8f8;color:#14181c;border:0}.hub-pass header{background:#123553;color:#fff;padding:8px 8px 8px 18px}.hub-pass .top{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:14px 0 6px}.hub-pass .top b{font-size:30px;line-height:1.15}
.hub-pass dl{display:grid;grid-template-columns:repeat(3,1fr);gap:12px 10px;margin:8px 0 12px}.hub-pass dt{color:#5c6770;font-size:12px}.hub-pass dd{margin:0;font-weight:700;font-size:20px;font-variant-numeric:tabular-nums}.hub-pass .gate dd{font-size:34px;line-height:1.1}
.hub-pass svg{display:block;width:100%;height:46px;margin:2px 0 6px}.hub-pass p{color:#47525b}.hub-pass footer{padding-top:4px}`;
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
export const placeName = (d, english = en()) => english ? d.en : (d.name || '').replace('국제공항', '').replace('공항', '');

const stripe = ['', ' 0h1v46h-1Z', ' 0h2v46h-2Z', ' 0h3v46h-3Z', ' 0h4v46h-4Z'];

export function hubUi() {
  let dialog = null, styled = false, lineKey = '', act = null;
  const usable = () => typeof document !== 'undefined' && !!document.body?.append && !!document.head;
  // A queued close event may belong to the previous boarding pass.
  // Share the handlers but always act on the dialog that sent the event.
  function dismiss(e) { e.currentTarget.closest('dialog')?.close(); }
  function closed(e) {
    const d = e.currentTarget;
    d.remove();
    if (dialog === d) dialog = null;
  }
  function backdrop(e) {
    if (e.target === e.currentTarget) e.currentTarget.close();
  }
  function keydown(e) {
    e.stopPropagation();
    if (e.code === 'Escape') { e.preventDefault(); e.currentTarget.close(); }
  }
  function open(cls, title, defer = false) {
    close(); if (!styled) { styled = true; const s = make('style'); s.id = 'hub-css'; s.textContent = CSS; if (!document.getElementById('hub-css')) document.head.append(s); }
    const d = dialog = make('dialog', 'hub-desk ' + cls), head = make('header'), x = make('button', 'x', '×'), body = make('div', 'body'), foot = make('footer');
    d.setAttribute('aria-label', tr(title)); x.setAttribute('aria-label', tr('닫기')); x.onclick = dismiss; head.append(make('h2', '', tr(title)), x); d.append(head, body, foot); document.body.append(d);
    d.onclose = closed;
    d.onclick = backdrop;
    d.onkeydown = keydown;
    document.exitPointerLock?.(); globalThis.__game?.keys?.clear?.(); card.hide(); act = null; lineKey = ''; if (!defer) d.showModal();
    return { d, body, foot };
  }
  function close() { const d = dialog; dialog = null; if (d) { try { d.close(); } catch { /* already shut */ } d.remove(); } }
  /** rows: departures to choose from. done({ ...row, bag: 'drop' | 'hand', seat }) is called once. */
  function checkIn({ plan, rows, now, staffed, done }) {
    if (!usable()) return; let row = rows.find(r => !r.dest.abroad) || rows[0], bag = 'drop', side = 'A'; if (!row) return;
    const { d, body, foot } = open('', staffed ? '체크인 카운터' : '셀프 체크인');
    body.append(make('h3', '', tr('항공편'))); const list = make('div', 'rows'); body.append(list);
    const marks = []; const mark = () => marks.forEach(f => f());
    for (const r of rows) {
      const b = make('button', 'row'), t = make('span'), to = make('span'), g = make('span'), wait = Math.max(1, Math.round((r.at - now()) / 60)); t.append(make('b', '', r.time)); to.append(make('b', '', placeName(r.dest)), document.createElement('br'), make('small', '', `${r.number}, ${tr(r.dest.abroad ? '국제선' : '국내선')}`));
      g.append(make('b', '', en() ? `Gate ${r.gate}` : `${r.gate}번`), document.createElement('br'), make('small', '', en() ? `leaves in ${wait} min` : `${wait}분 뒤 출발`)); b.append(t, to, g); b.onclick = () => { row = r; mark(); }; marks.push(() => b.setAttribute('aria-pressed', row === r)); list.append(b);
    }
    const pair = (title, options, set, get) => { body.append(make('h3', '', tr(title))); const w = make('div', 'two'); for (const [v, text] of options) { const b = make('button', '', tr(text)); b.onclick = () => { set(v); mark(); }; marks.push(() => b.setAttribute('aria-pressed', get() === v)); w.append(b); } body.append(w); };
    pair('수하물', [['drop', '큰 가방 부치기'], ['hand', '들고 타기']], v => { bag = v; }, () => bag);
    pair('좌석', [['A', '창가'], ['C', '통로']], v => { side = v; }, () => side);
    if (rows.some(r => r.dest.abroad)) body.append(make('p', '', tr('이 게임의 지도는 한국까지입니다. 국제선은 바다 위를 한 바퀴 돌고 같은 공항으로 돌아옵니다.')));
    const go = make('button', 'go', tr(staffed ? '체크인하고 탑승권 받기' : '탑승권 받기')); go.onclick = () => { d.close(); done({ ...row, bag, seat: (9 + row.slot % 14) + side }); }; foot.append(go); mark(); go.focus(); { const b = list.children[rows.indexOf(row)]; list.scrollTop = b.offsetTop - list.offsetTop - 30; } void plan;
  }
  function pass(J, plan, now) {
    if (!usable() || !J.flight) return; const f = J.flight, { d, body, foot } = open('hub-pass', '탑승권', true);
    const top = make('div', 'top'); top.append(make('b', '', placeName(f)), make('span', '', f.code)); body.append(top);
    const dl = make('dl'), put = (k, v, c) => { const w = make('div', c); w.append(make('dt', '', tr(k)), make('dd', '', v)); dl.append(w); };
    put('탑승구', String(f.gate), 'gate'); put('좌석', J.seat || '-', 'gate'); put('편명', f.number, ''); put('출발 시각', f.time); const wait = Math.ceil((f.at - 150 - now) / 60); put('탑승 시작', wait > 0 ? en() ? `in ${wait} min` : `${wait}분 뒤` : tr('지금')); put('수하물', J.bag === 'sent' ? tr('부침') : J.bag === 'with' ? en() ? `Counter ${f.letter}` : `${f.letter} 카운터` : tr('들고 탐')); body.append(dl);
    // Draw the same bars in one path instead of creating a DOM node per stripe.
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    const stripes = document.createElementNS(ns, 'path');
    let bars = '', seed = f.slot + f.gate * 31;
    for (let x = 0; x < 400;) {
      seed = seed * 16807 % 2147483647;
      const w = 1 + seed % 4;
      bars += 'M' + x + stripe[w];
      x += w + 1 + (seed >> 5) % 4;
    }
    svg.setAttribute('viewBox', '0 0 400 46');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    stripes.setAttribute('d', bars);
    svg.append(stripes);
    body.append(svg);
    body.append(make('p', '', tr(J.bag === 'with' ? '바닥의 화살표를 따라 수하물을 부친 뒤 출국장으로 가세요.' : J.stage >= 3 ? '바닥의 화살표를 따라 탑승구로 가세요.' : plan.passports && f.abroad ? '바닥의 화살표를 따라 보안검색과 출국심사를 지나 탑승구로 가세요.' : '바닥의 화살표를 따라 보안검색을 지나 탑승구로 가세요.')));
    const transferText=transferNotice(J.transfer||f.transfer, en(), now);
    if(transferText) body.append(make('p', '', tr(transferText)));
    body.append(make('p', '', cabinSafetyBriefing('boarding', en()).join(' ')));
    const go = make('button', 'go', tr('닫기')); go.onclick = dismiss; foot.append(go); go.autofocus = true; d.showModal(); go.focus();
  }
  /** Render the real baggage handoff form at the terminal belt/desk. */
  function recovery({ screen, tag, done }) {
    if (!usable() || !screen?.record) return;
    const { d, body, foot } = open('', '수하물 인수 / Baggage recovery');
    const record = screen.record;
    if (screen.step === 'complete' || screen.step === 'cancelled') {
      const complete = screen.step === 'complete';
      body.append(make('p', '', en()
        ? (complete ? 'This bag has already been collected.' : 'Collection was cancelled.')
        : (complete ? '이미 인수한 수하물입니다.' : '수하물 인수가 취소되었습니다.')));
      const finish = make('button', 'go', en() ? 'Close' : '닫기');
      finish.onclick = dismiss;
      foot.append(finish);
      finish.focus();
      return;
    }
    body.append(make('p', '', tr(
      screen.step === 'waiting'
        ? '지연 안내를 확인했습니다. 아래에서 재방문 또는 인수 장소 변경을 선택하세요.'
        : screen.step === 'cancelled'
          ? '이 수하물 인수는 취소되었습니다.'
          : '수하물표와 신원을 확인한 뒤 인수 방법을 선택하세요.'
    )));
    const meta = make('p', '', `${tr('수하물표')}: ${tag} · ${tr('현재 장소')}: ${baggageLocationLabel(record.location, en())}`);
    body.append(meta);
    if (Array.isArray(record.handoffAt) && record.handoffAt.length >= 2) {
      body.append(make('p', '', en()
        ? 'The saved physical handoff point is restored; follow the route to this desk.'
        : '저장된 실제 인수 지점을 복원했습니다. 이 데스크까지 안내를 따라오세요.'));
    }
    const stateLabel = {
      accepted: en() ? 'Ready for collection' : '인수 가능',
      delayed: en() ? 'Delayed' : '지연 중',
      claimed: en() ? 'Collected' : '인수 완료',
      cancelled: en() ? 'Cancelled' : '인수 취소',
    }[record.state] || record.state;
    body.append(make('p', '', `${tr('상태')}: ${stateLabel}`));
    if (record.ownerId || record.delegateCode) {
      const identity = [];
      if (record.ownerId) identity.push(en() ? 'owner ID required' : '소유자 ID 확인 필요');
      if (record.delegateCode) {
        const expires = record.delegateExpiresAt == null
          ? ''
          : en() ? ` · delegate valid until ${record.delegateExpiresAt}` : ` · 대리 수령 만료 ${record.delegateExpiresAt}`;
        identity.push((en() ? 'delegate code available' : '대리 수령 코드 사용 가능') + expires);
      }
      body.append(make('p', '', identity.join(' · ')));
    }
    if (screen.revision != null) {
      body.append(make('p', '', en()
        ? `Recovery record revision ${screen.revision}; reopen this desk after a location change.`
        : `인수 기록 ${screen.revision}차 상태입니다. 장소 변경 뒤에는 이 데스크를 다시 여세요.`));
    }
    if (screen.notice?.reason) {
      const reason = screen.notice.reason;
      const noticeText = en()
        ? `Notice: ${reason}${screen.notice.until != null ? ` · available after ${screen.notice.until}` : ''}`
        : `지연 사유: ${reason}${screen.notice.until != null ? ` · ${screen.notice.until} 이후 인수 가능` : ''}`;
      body.append(make('p', '', noticeText));
    }
    // The latest notice is useful for the immediate decision, but the
    // timeline is what makes a later re-entry understandable after a save.
    // Render only the bounded history supplied by the pure flow view.
    if (Array.isArray(screen.notifications) && screen.notifications.length) {
      body.append(make('h3', '', tr('수하물 처리 기록')));
      const history = make('div', 'rows');
      const labels = {
        delay: en() ? 'Delay reported' : '지연 신고',
        'location-change': en() ? 'Handoff location changed' : '인수 장소 변경',
        cancelled: en() ? 'Recovery cancelled' : '인수 취소',
      };
      for (const item of screen.notifications.slice().reverse()) {
        const row = make('div', 'row');
        row.style.cursor = 'default';
        const when = make('span', '', String(item.at ?? '-'));
        const kind = make('span', '', labels[item.kind] || item.kind || (en() ? 'Update' : '상태 변경'));
        const where = make('small', '', baggageLocationLabel(item.location || record.location, en()));
        row.append(when, kind, where);
        history.append(row);
      }
      body.append(history);
    }
    const owner = make('input'); owner.type = 'text'; owner.placeholder = tr('소유자 ID'); owner.autocomplete = 'off'; owner.value = 'player'; owner.setAttribute('aria-label', tr('소유자 ID'));
    const delegate = make('input'); delegate.type = 'text'; delegate.placeholder = tr('대리 수령 코드'); delegate.autocomplete = 'one-time-code'; delegate.setAttribute('aria-label', tr('대리 수령 코드'));
    const location = make('select'); location.setAttribute('aria-label', tr('인수 장소'));
    for (const [value, label] of [['arrival-belt', '도착 수하물 벨트'], ['baggage-desk', '수하물 인수 데스크'], ['alternate-terminal', '대체 터미널']]) { const o = make('option', '', tr(label)); o.value = value; o.selected = value === record.location; location.append(o); }
    for (const input of [owner, delegate, location]) { input.style.cssText = 'box-sizing:border-box;width:100%;min-height:44px;margin:6px 0;padding:8px 10px;border:1px solid #ffffff30;border-radius:10px;background:#ffffff10;color:inherit;font:inherit'; body.append(input); }
    const actions = screen.options?.filter(item => item.enabled !== false) || [];
    const run = (action) => { if (d !== dialog || !d.open) return; d.close(); done?.({ action, ownerId: owner.value.trim(), delegateCode: delegate.value.trim(), newLocation: location.value, location: location.value }); };
    const buttons = make('div', 'two');
    for (const item of actions) { const b = make('button', '', item.label?.[en() ? 'en' : 'ko'] || item.id); b.title = item.label?.en || item.id; b.onclick = () => run(item.id); buttons.append(b); }
    body.append(buttons);
    const cancel = make('button', 'go', tr('닫기')); cancel.onclick = dismiss; foot.append(cancel); cancel.focus();
  }
  /** One quiet line under the minimap, or a card with a button when something can be done here. */
  function line({ title, far, wait, act: offer }) {
    if (!usable() || dialog) return; const m = far == null ? '' : en() ? `${Math.max(1, Math.round(far / 5) * 5)} m` : `${Math.max(1, Math.round(far / 5) * 5)}m`;
    act = offer; const text = [m, tr(wait || '')].filter(Boolean).join(', '), key = [title, text, offer?.text, offer?.line].join('|'); if (key === lineKey) return; lineKey = key;
    if (offer?.text) card.show({ title: offer.text, line: offer.line || '', button: '시작', onPress: () => { const f = act; act = null; lineKey = ''; card.hide(); f?.run?.(); }, fold: false });
    else card.show({ title, line: offer?.line || text, fold: true });
  }
  return { checkIn, pass, recovery, line, close, get open() { return !!dialog; }, hide() { act = null; if (lineKey) { lineKey = ''; card.hide(); } }, dispose() { close(); this.hide(); } };
}
