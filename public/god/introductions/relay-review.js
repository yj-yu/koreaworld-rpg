import { recordRelay, readRelay, reviewRelay, idleReason } from './relay-film.js';
import { drawShuttles } from './relay-map.js';
import { relays } from './relay-stages.js';

const letter = i => String.fromCharCode(65 + i);

export function challengeTools(ui, index, session, visit) {
  const { main, tr, add, action } = ui;
  const saved = session.board.save();
  const box = add(main, 'article');
  const bar = add(box, 'section');
  action(bar, 'film', tr('인계 다시 보기', 'Replay handoffs'), () => {
    session.review = { t: 0, parcel: 0, opponent: !!session.guest };
  }, !saved?.[1] && !session.guest && !saved?.[3]);
  if (session.guest) {
    const guest = readRelay(session.guest);
    add(box, 'small', tr('비교할 팀 ', 'Visiting team ') + guest.code + ' / ' + guest.rows.length * 3 + tr('분', ' min'));
    action(bar, 'dropGuest', tr('비교 해제', 'Remove comparison'), () => { session.guest = null; });
  }
  const details = add(box, 'details');
  add(details, 'summary', tr('팀 기록 주고받기', 'Exchange team runs')).dataset.key = 'exchangeRun';
  const field = (key, label) => {
    add(details, 'small', label);
    const input = add(details, 'input');
    input.setAttribute('aria-label', label);
    input.dataset.key = key;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.style.cssText = 'box-sizing:border-box;width:100%;padding:10px;font:14px monospace;border-radius:7px';
    return input;
  };
  if (saved?.[3]) {
    const output = field('runOutput', tr('최고 기록 코드', 'Best run code'));
    output.readOnly = true;
    output.value = recordRelay(index, saved[3]);
    output.onclick = () => output.select();
    const copy = add(details, 'button', tr('복사', 'Copy'));
    copy.type = 'button';
    const notice = add(details, 'small');
    notice.setAttribute('role', 'status');
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(output.value);
        notice.textContent = tr('복사했습니다.', 'Copied.');
      } catch {
        if (!output.isConnected) return;
        output.focus();
        output.select();
        notice.textContent = tr('선택된 코드를 직접 복사하세요.', 'Copy the selected code.');
      }
    };
  }
  add(details, 'small', tr('완주한 팀의 코드를 넣으면 해당 작전으로 이동합니다. 비교 경로는 내 기록에 저장되지 않습니다.',
    'Enter a finished run to open its shift. A visiting team never changes your record.'));
  const input = field('runInput', tr('다른 팀 코드', 'Visiting team code'));
  input.placeholder = 'RUN1-';
  input.maxLength = 64;
  const message = add(details, 'small');
  message.setAttribute('role', 'status');
  const verify = action(details, 'checkRun', tr('검증 후 비교', 'Verify and compare'), () => {
    const guest = readRelay(input.value);
    if (guest) visit(guest);
  });
  // Keep the field and the message mounted for corrections.
  const submit = verify.onclick;
  verify.onclick = () => {
    if (!readRelay(input.value)) {
      message.textContent = tr('코드가 잘못되었거나 마감을 지키지 못했습니다.', 'Invalid code or a missed deadline.');
      input.focus();
      return;
    }
    submit();
  };
  input.onkeydown = e => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      verify.click();
    }
  };
}

export function relayReview(ui, index, session, name, command) {
  const { main, add, tr, action, select, minute, signal } = ui;
  const stage = relays[index];
  const memory = session.review;
  const [rows, cursor, , best] = session.board.save() ?? [[], 0, [], null];
  const guest = memory.opponent && readRelay(session.guest);
  const other = guest ? guest.rows : best;
  const comparison = reviewRelay(index, rows.slice(0, cursor), other);
  const time = t => minute(t * 3);
  const duration = t => (t * 3) + tr('분', ' min');
  const own = tr('내 진행', 'My run');
  const versus = guest ? tr('다른 팀', 'Visiting team') : tr('최고 기록', 'Personal best');
  const title = add(main, 'nav');
  action(title, 'leaveFilm', tr('작전으로 돌아가기', 'Back to shift'), () => { session.review = null; });
  add(title, 'strong', tr(...stage.title));
  if (best && session.guest) {
    action(title, 'swapFilm', guest ? tr('내 최고 기록과 비교', 'Compare with best') :
      tr('다른 팀과 비교', 'Compare with visitor'), () => {
      memory.opponent = !memory.opponent;
      memory.t = 0;
    });
  }
  const panel = add(main, 'article');
  const tools = add(panel, 'section');
  const clock = add(tools, 'output');
  clock.dataset.key = 'filmClock';
  const slider = add(panel, 'input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(comparison.length);
  slider.step = '1';
  slider.dataset.key = 'filmTime';
  slider.style.cssText = 'width:100%;min-height:32px';
  slider.setAttribute('aria-label', tr('재생 시각', 'Replay time'));
  let timer;
  function control(root, key, text, fn) {
    const b = add(root, 'button', text);
    b.type = 'button';
    b.dataset.key = key;
    b.onclick = fn;
    return b;
  }
  const prev = control(tools, 'filmPrev', tr('이전', 'Previous'), () => jump(memory.t - 1));
  const play = control(tools, 'filmPlay', '', () => {
    if (timer) return stop();
    if (memory.t === comparison.length) paint(0);
    play.textContent = tr('일시 정지', 'Pause');
    timer = setInterval(() => paint(memory.t + 1), 1200);
  });
  const next = control(tools, 'filmNext', tr('다음', 'Next'), () => jump(memory.t + 1));
  const revise = action(panel, 'editFilm', tr('이 시각부터 내 작전 수정', 'Revise my run from here'), () => {
    if (memory.t < cursor) session.board.seek(memory.t);
    session.review = null;
  });
  const cards = add(main, 'div');
  cards.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,264px),1fr));gap:6px';
  const focus = add(main, 'article');
  select(focus, 'trackParcel', tr('물품 추적', 'Track parcel'),
    stage.cargo.map((p, i) => '#' + (i + 1) + ' ' + tr(...p.item)), memory.parcel, i => { memory.parcel = i; });
  const parcel = comparison.parcels[memory.parcel];
  const signed = delta => (delta > 0 ? '+' : '') + duration(delta);
  if (parcel.delay !== null) {
    add(focus, 'strong', tr('내 배송 시각 차이 ', 'My arrival difference ') + signed(parcel.delay));
  }
  if (parcel.later) {
    const { visit } = parcel.later;
    control(focus, 'filmDelay', tr('처음 늦어진 구간 ', 'First late block ') + letter(visit.block),
      () => jump(Math.min(visit.depart, parcel.later.ref.depart)));
  }
  const changes = add(focus, 'section');
  for (const { t, blocks } of comparison.changes) {
    control(changes, 'filmChange' + t, time(t) + ' ' + blocks.map(letter).join('/'), () => jump(t));
  }
  if (other && !comparison.changes.length) add(focus, 'small', tr('모든 팀의 행동이 같습니다.', 'All team actions match.'));
  else if (other) add(focus, 'small', tr('행동이 다른 차례와 팀을 눌러 이동하세요.', 'Jump to a round where team actions differ.'));
  const reasons = {
    walking: tr('도보 이동 중', 'Finishing a walk'),
    away: tr('맞은편에 있음', 'At opposite stop'),
    carrying: tr('다른 물품 운반', 'Moving another parcel'),
    empty: tr('빈손 이동', 'Travelling empty'),
    waiting: tr('팀 대기', 'Team waiting'),
  };
  function trace(track, label, film) {
    const card = add(main, 'article');
    add(card, 'strong', label + tr(' / 물품 대기 ', ' / Parcel idle ') + duration(track.idle));
    for (const w of track.waits) {
      for (let t = w.start; t < w.end; t++) {
        const why = idleReason(film.frame(t), w);
        control(card, label + 'wait' + t, time(t) + ' / ' + letter(w.block) + ' ' + reasons[why], () => jump(t));
      }
    }
    for (const leg of track.visits) {
      const line = add(card, 'section');
      control(line, label + 'leg' + leg.block, time(leg.depart) + ' → ' + time(leg.arrival), () => jump(leg.depart));
      add(line, 'small', letter(leg.block) + ' / ' + name(leg.to) + (leg.ride ? tr(' 자전거', ' Bike') : tr(' 도보', ' Walk')));
    }
    if (track.walkingSince !== null) add(card, 'small', time(track.walkingSince) + tr('부터 운반 중', ' in transit'));
  }
  trace(parcel.track, own, comparison.own);
  if (other) trace(parcel.ahead, versus, comparison.rival);
  function stop() {
    clearInterval(timer);
    timer = undefined;
    play.textContent = tr('재생', 'Play');
  }
  function jump(t) {
    stop();
    paint(t);
  }
  function paint(t) {
    const frame = comparison.at(t);
    if (!frame || signal.aborted) return stop();
    memory.t = t;
    slider.value = String(t);
    slider.setAttribute('aria-valuetext', time(t));
    clock.textContent = time(t);
    prev.disabled = t === 0;
    next.disabled = t === comparison.length;
    revise.disabled = t >= cursor;
    if (next.disabled) stop();
    cards.replaceChildren();
    function render(label, side) {
      const card = add(cards, 'article');
      const mark = side.status === 'done' ? ' ✓' : side.status === 'late' ? tr(' 마감 초과', ' Late') : '';
      add(card, 'strong', label + ' ' + time(side.state.round) + mark);
      drawShuttles(card, stage, side, tr, name);
      if (side.held) add(card, 'small', tr('기록 끝', 'End of run'));
      side.preview?.moves.forEach((move, i) => add(card, 'div', letter(i) + ' / ' + command(move),
        comparison.changes.some(c => c.t === t && c.blocks.includes(i)) ? 'warn' : ''));
    }
    render(own, frame.own);
    if (frame.rival) render(versus, frame.rival);
  }
  slider.oninput = () => jump(Number(slider.value));
  signal.addEventListener('abort', stop, { once: true });
  jump(memory.t);
}
