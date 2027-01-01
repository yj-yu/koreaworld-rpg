import { goals, captions, replies, albumGuide, memento } from './dawn-album.js';
import { friends, event, trail, time, rise, take, retrace, advice, restricted } from './dawn-trail.js';
import { maxWish, memories, readLetter, seal } from './dawn-letter.js';
import { bellPicture, landscape, bellSound } from './dawn-scene.js';
import { transferControls } from './transfer-controls.js';

let session = null;
const album = new Map();
let kept = '';
let draft = '';
const number = i => String(i + 1);

export function dawnPanel({ main, add, tr, signal, introduced }) {
  const root = add(main, 'div');
  const { button: makeButton, area } = transferControls(add, tr('개인 보관 코드', 'Personal keepsake code'));
  function button(parent, key, label, run, disabled = false) {
    const b = makeButton(parent, key, label, run);
    b.disabled = disabled;
    return b;
  }
  const t = line => tr(...line);
  const friendName = i => t(friends[i].name);
  const voice = bellSound(signal);
  let timer = 0, enabled = false;
  function stop() {
    cancelAnimationFrame(timer);
    timer = 0;
    voice.close();
    enabled = false;
  }
  signal.addEventListener('abort', stop, { once: true });
  function page(title) {
    stop();
    root.replaceChildren();
    const heading = add(root, 'h2', title);
    heading.tabIndex = -1;
    heading.style.scrollMarginTop = '72px';
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'nearest' });
  }
  function picture(label) {
    const c = add(root, 'canvas');
    c.width = 1200;
    c.height = 540;
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', label);
    c.style.cssText = 'display:block;width:100%;height:auto;border-radius:12px;margin:8px 0';
    return c;
  }
  function archive() {
    page(tr('한 해 뒤의 편지', 'A letter one year later'));
    add(root, 'p', tr('보관한 DAWN1 코드를 넣으세요. 한국 시각으로 이듬해 같은 날짜부터 읽을 수 있습니다.',
      'Paste your DAWN1 code. It opens on the same date next year in Korea.'));
    add(root, 'small', tr('이 기기에서만 확인합니다. 코드는 암호화되지 않으므로 공개하지 마세요.',
      'Read locally. The code is not encrypted. Keep it private.'));
    const input = area(root, 'dawnRead', tr('편지 코드', 'Letter code'));
    input.maxLength = 1024;
    input.value = kept;
    const info = add(root, 'article');
    info.setAttribute('role', 'status');
    button(root, 'dawnUnlock', tr('개봉일 확인', 'Check date'), () => {
      const letter = readLetter(input.value.trim());
      info.replaceChildren();
      if (!letter) {
        add(info, 'p', tr('코드를 읽을 수 없습니다. 원본과 기기 날짜를 확인하세요.',
          'Could not read this code. Check the original and your device date.'), 'warn');
        return;
      }
      add(info, 'strong', friendName(letter.friend) + ' / ' + letter.date + ' → ' + letter.opens);
      if (!letter.note) {
        add(info, 'p', tr('아직 봉인된 소원입니다.', 'Your wish is still sealed.'));
        return;
      }
      add(info, 'p', letter.note, 'ok').dataset.key = 'dawnOpened';
      const { log } = retrace(letter.friend, letter.choices);
      for (const row of log) add(info, 'small', time(row.after.minutes) + ' / ' +
        t(trail[row.before.step].actions[row.move % 3].label));
    });
    button(root, 'dawnReturn', tr('돌아가기', 'Return'), home);
  }
  function home() {
    page(tr('종소리에서 첫 해까지', 'From the bell to sunrise'));
    bellPicture(picture(tr('밤의 보신각', 'Bosingak at night')), 0, 0);
    add(root, 'strong', '2026.12.31 ' + time(event.start) + ' → 2027.01.01 ' + time(event.end) + ' KST');
    add(root, 'p', tr('보신각에서 33번의 종소리를 듣고 한 사람과 남산으로 걸어갑니다. 일출 예상 시각 ',
      'Hear 33 strokes at Bosingak and walk to Namsan with a companion. Estimated sunrise ') + time(rise));
    const source = add(root, 'details');
    add(source, 'summary', tr('그날의 도로 통제와 자료', 'Road restrictions and sources'));
    add(source, 'p', t(event.roads[0]) + ', ' + t(event.roads[1]) + ', ' + t(event.roads[2]) +
      tr(' 일부 구간 차량 통제 예정 ', ' had scheduled vehicle restrictions on selected sections ') +
      time(event.closure[0]) + ' → ' + time(event.closure[1]));
    const a = add(source, 'a', tr('서울시 행사 안내', 'Seoul event notice'));
    a.href = event.source;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.color = '#a6efd0';
    add(root, 'small', tr('2026년 행사 재현입니다. 일출은 계산값이고 이동 시간, 쉼터와 대화는 가상 설정입니다. 실제 길 안내가 아닙니다.',
      'A replay of the 2026 event. Sunrise is calculated. Travel times, shelters and dialogue are fictional, not navigation advice.'));
    if (session) button(root, 'dawnResume', tr('이어서 걷기', 'Continue'), resume).className = 'go';
    button(root, 'dawnArchive', tr('보관한 편지 읽기', 'Read a keepsake'), archive);
    if (album.size) {
      const shelf = add(root, 'details');
      add(shelf, 'summary', tr('동행 앨범 ', 'Companion album ') + album.size + '/3');
      for (const [id, path] of album) {
        const card = add(shelf, 'article');
        add(card, 'strong', t(captions[id]));
        add(card, 'p', t(replies[id]));
        for (const row of retrace(id, path).log) {
          add(card, 'small', time(row.after.minutes) + ' / ' + t(trail[row.before.step].actions[row.move % 3].label));
        }
      }
    }
    add(root, 'p', session ? tr('새 동행을 고르면 현재 여정을 교체합니다.', 'Choosing a new companion replaces your walk.') :
      tr('동행할 시민을 골라 주세요.', 'Choose a companion.'));
    friends.forEach((f, i) => {
      const card = add(root, 'article');
      add(card, 'strong', t(f.name));
      add(card, 'p', t(f.offer));
      add(card, 'small', (album.has(i) ? '✓ ' : '') + tr('선택 목표  ', 'Optional goal  ') + t(goals[i]));
      add(card, 'small', tr('온기 ', 'Warmth ') + f.warmth + tr(' / 차 ', ' / Tea ') + f.tea);
      button(card, 'dawnFriend' + i, tr('함께 가기', 'Walk together'), () => {
        session = { friend: i, moves: [], strokes: 0, hint: false, cup: false,
          memory: memories(globalThis.__god?.s, introduced?.(), i) };
        ceremony();
      });
    });
  }
  function ceremony() {
    page(tr('자정의 보신각', 'Midnight at Bosingak'));
    const canvas = picture(tr('타종과 남은 횟수', 'Bell and stroke counter'));
    const count = add(root, 'p');
    count.dataset.key = 'dawnCount';
    const row = add(root, 'nav');
    const sound = button(row, 'dawnAudio', tr('종소리 켜기', 'Enable bell'), async () => {
      if (enabled) { voice.close(); enabled = false; }
      else {
        enabled = await voice.enable();
        if (signal.aborted || !sound.isConnected) return voice.close();
        if (!enabled) {
          sound.textContent = tr('소리 사용 불가', 'Audio unavailable');
          sound.disabled = true;
          return;
        }
      }
      sound.textContent = enabled ? tr('소리 끄기', 'Mute bell') : tr('종소리 켜기', 'Enable bell');
      sound.setAttribute('aria-pressed', String(enabled));
    });
    let last = -1, pulse = 0;
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    function draw(now) {
      count.textContent = session.strokes + ' / ' + event.strokes;
      bellPicture(canvas, session.strokes, reduced ? 0 : Math.max(0, 1 - (now - pulse) / 600));
    }
    function animate(now) {
      if (signal.aborted) return;
      if ((last < 0 || now - last >= 740) && session.strokes < event.strokes) {
        last = pulse = now;
        session.strokes++;
        voice.strike();
      }
      draw(now);
      if (session.strokes === event.strokes && now - last > 650) {
        timer = 0;
        play.disabled = true;
        next.textContent = tr('남산으로 출발', 'Leave for Namsan');
        return;
      }
      timer = requestAnimationFrame(animate);
    }
    const play = button(row, 'dawnRing', tr('타종 시작', 'Start ringing'), () => {
      if (timer) {
        cancelAnimationFrame(timer);
        timer = 0;
        play.textContent = tr('이어서 듣기', 'Resume');
      } else {
        last = -1;
        play.textContent = tr('멈춤', 'Pause');
        timer = requestAnimationFrame(animate);
      }
    });
    const next = button(row, 'dawnSkip', tr('타종 건너뛰고 출발', 'Skip ahead to departure'), () => {
      session.strokes = event.strokes;
      walk();
    });
    draw(1000);
    add(root, 'small', tr('재생은 시간을 줄인 합성 효과음입니다. 켜기 전에는 소리가 나지 않습니다.',
      'A shortened simulation with a synthesised bell. Sound is off until you enable it.'));
    button(root, 'dawnLobby', tr('처음으로', 'Menu'), home);
  }

  function recall(id) {
    const { memory: m } = session;
    if (id === 1) return m.helped ?
      tr('인연 수첩에서 마지막으로 도운 날이 2026년인 시민은 ', 'Citizens whose last recorded help was in 2026: ') +
        m.helped + tr('명이네요. 그날을 기억해요?', '. Which day do you remember?') :
      tr('기록이 없는 날도 있죠. 그날 걸었던 길부터 떠올려 봐요.',
        'Not every day has a record. Think of a street you walked.');
    if (id === 4) return m.shared ? tr('내 소원을 들어준 날이 모두 ', 'Days you helped me: ') +
      m.shared + tr('번이에요. 마지막은 ', '. The latest was ') + m.last + '.' :
      m.connected ? tr('소개 수첩에서 우리가 만난 길이 떠올라요.', 'I remember our introduction route.') :
        tr('이 길이 우리 둘이 남기는 새 기록이에요.', 'This walk is a new memory for us.');
    return '';
  }
  function rewind(step) {
    session.moves.length = step;
    session.cup = false;
    walk();
  }
  function walk() {
    const { friend, moves, hint, cup } = session;
    const trip = retrace(friend, moves);
    if (trip.finish) return arrival(trip);
    const s = trip.state, part = trail[s.step];
    page(number(s.step) + '/7  ' + t(part.place));
    landscape(picture(t(part.place)), Math.max(0, (s.minutes - rise + 100) / 150), friend, s.step);
    add(root, 'strong', time(s.minutes) + ' / ' + tr('온기 ', 'Warmth ') + s.warmth + '/8 / ' +
      tr('차 ', 'Tea ') + s.tea + ' / ' + tr('일출 ', 'Sunrise ') + time(rise));
    if (!s.step && restricted(s.minutes)) add(root, 'small', tr('종로 일부 구간은 차량 통제 중입니다. 걸어서 출발합니다.',
      'Vehicle restrictions are in effect on parts of Jongno. We leave on foot.'));
    add(root, 'p', friendName(friend) + ' / ' + t(part.question));
    const memory = recall(s.step);
    if (memory) add(root, 'p', memory, 'ok');
    const row = add(root, 'nav');
    button(row, 'dawnTea', tr('출발 전 차 한 잔 (+3, 5분)', 'Tea before leaving (+3, 5 min)'), () => {
      session.cup = !cup;
      walk();
    }, !s.tea).setAttribute('aria-pressed', String(cup));
    button(row, 'dawnHint', hint ? tr('예측 닫기', 'Hide forecast') : tr('일출 가능성 확인', 'Check sunrise paths'), () => {
      session.hint = !hint;
      walk();
    });
    const counts = hint && advice(s);
    const goal = add(root, 'details');
    goal.open = hint;
    add(goal, 'summary', tr('동행 앨범 목표', 'Companion album goal'));
    add(goal, 'p', t(goals[friend]));
    add(goal, 'small', tr('이야기 ', 'Stories ') + s.stories + tr(' / 사진 ', ' / Photos ') + s.photos +
      tr(' / 조용한 선택 ', ' / Quiet stops ') + moves.filter(m => m % 3 === 1).length);
    if (hint) {
      const next = albumGuide(s)?.path[0];
      add(goal, 'p', next == null ? tr('지금 경로로는 앨범 목표를 달성할 수 없어요. 소원은 일출만 봐도 남길 수 있습니다.',
        'This path cannot earn the keepsake. You can still leave a wish if you reach sunrise.') :
        tr('앨범 추천  ', 'For the album  ') + (next >= 3 ? '☕ ' : '') + t(part.actions[next % 3].label),
        next == null ? 'warn' : 'ok');
    }
    part.actions.forEach((action, i) => {
      const choice = i + (cup ? 3 : 0);
      const after = take(s, choice);
      const card = add(root, 'article');
      button(card, 'dawnMove' + i, t(action.label), () => {
        moves.push(choice);
        session.cup = false;
        walk();
      }, !after);
      add(card, 'small', after ? time(after.minutes) + ' / ' + tr('온기 ', 'Warmth ') + after.warmth :
        tr('온기가 부족합니다. 차를 마시거나 다른 길을 골라 보세요.', 'Too cold. Try tea or another path.'), after ? '' : 'warn');
      if (hint && after) add(card, 'small', tr('일출을 보는 선택 조합 ', 'Remaining sunrise paths ') +
        counts[choice], counts[choice] ? 'ok' : 'warn');
    });
    add(root, 'small', tr('온기 1 이상을 유지하세요. 전망대 대기 30분마다 온기 1을 쓰고, 필요하면 남은 차를 마십니다.',
      'Keep at least one warmth. Each full 30 minutes at the lookout costs one warmth. Spare tea is used as needed.'));
    if (moves.length) button(root, 'dawnUndo', tr('한 구간 전으로', 'Undo leg'), () => rewind(moves.length - 1));
    button(root, 'dawnLobby', tr('여정 보류', 'Keep for later'), home);
  }
  function arrival({ state, log, finish }) {
    const visible = finish.ending === 'sunrise';
    page(visible ? tr('남산의 첫 해', 'First light on Namsan') : finish.late ?
      tr('해가 뜬 뒤', 'After sunrise') : tr('따뜻한 창가', 'Inside the shelter'));
    const canvas = picture(tr('남산에서 본 서울', 'Seoul from Namsan'));
    landscape(canvas, visible ? 1 : .65, state.friend, 7);
    if (visible) {
      const slider = add(root, 'input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '100';
      slider.value = '100';
      slider.dataset.key = 'dawnSky';
      slider.style.cssText = 'width:100%;min-height:40px';
      slider.setAttribute('aria-label', tr('밤부터 일출까지', 'Night to daybreak'));
      slider.oninput = () => landscape(canvas, Number(slider.value) / 100, state.friend, 7);
    }
    add(root, 'p', time(state.minutes) + tr(' 도착 / 일출 ', ' arrival / Sunrise ') + time(rise) +
      (finish.late ? tr(' / 늦은 시간 ', ' / Late ') + finish.late :
        tr(' / 기다림 ', ' / Wait ') + finish.wait) + tr('분', ' min'));
    if (!visible) add(root, 'p', finish.late ? tr('어느 길에서 시간을 아낄 수 있을까요?', 'Where could we save time?') :
      tr('기다리는 동안 온기가 떨어졌어요. 더 늦게 오거나 차를 남겨 보세요.',
        'The wait was too cold. Try arriving later or keeping spare tea.'), 'warn');
    add(root, 'p', friendName(state.friend) + ' / ' + tr('이야기 ', 'Stories ') + state.stories +
      tr(' / 사진 ', ' / Photos ') + state.photos + tr(' / 취향이 맞은 순간 ', ' / Shared moments ') + state.common);
    if (memento(state)) {
      album.set(state.friend, session.moves.slice());
      add(root, 'strong', '✓ ' + t(captions[state.friend]), 'ok').dataset.key = 'dawnEarned';
      add(root, 'p', t(replies[state.friend]));
    } else add(root, 'small', tr('다음에 도전할 앨범 목표  ', 'Next album goal  ') + t(goals[state.friend]));
    if (visible) compose();
    for (const { before, move } of log) {
      const r = add(root, 'article');
      add(r, 'small', time(before.minutes) + ' / ' + t(trail[before.step].actions[move % 3].label) + (move >= 3 ? ' ☕' : ''));
      button(r, 'dawnBack' + before.step, tr('여기서부터 다시', 'Restart here'), () => rewind(before.step));
    }
    button(root, 'dawnLobby', tr('처음으로', 'Menu'), home);
  }
  function compose() {
    const card = add(root, 'article');
    add(card, 'strong', tr('한 해 뒤에 읽을 소원', 'A wish to open in a year'));
    add(card, 'small', tr('오늘의 한국 날짜 기준입니다. 탭을 닫기 전에 코드를 따로 보관하세요. 암호화되지 않으며 서버로 전송하지 않습니다.',
      'Uses today’s Korean date. Save the code before closing the tab. It is not encrypted or sent to a server.'));
    const field = add(card, 'input');
    field.dataset.key = 'dawnWish';
    field.type = 'text';
    field.autocomplete = 'off';
    field.maxLength = maxWish;
    field.value = draft;
    field.oninput = () => { draft = field.value; };
    field.style.cssText = 'width:100%;padding:9px;font-size:16px';
    field.setAttribute('aria-label', tr('소원 한 줄', 'Your wish'));
    const status = add(card, 'p');
    status.setAttribute('role', 'status');
    button(card, 'dawnSeal', tr('보관 코드 만들기', 'Create keepsake'), () => {
      const code = seal(session.friend, session.moves, field.value);
      if (!code) {
        status.textContent = tr('소원 한 줄과 기기 날짜를 확인하세요.', 'Check your wish and device date.');
        return;
      }
      kept = code;
      draft = '';
      field.value = '';
      status.textContent = tr('개봉일 ', 'Opens ') + readLetter(code).opens;
      const output = card.querySelector('textarea') || area(card, 'dawnCode', tr('보관 코드', 'Keepsake code'));
      output.readOnly = true;
      output.value = code;
      output.select();
    });
    button(card, 'dawnArchive', tr('편지 확인', 'Check letter'), archive);
  }
  function resume() {
    if (session.strokes < event.strokes) ceremony();
    else walk();
  }
  home();
}
