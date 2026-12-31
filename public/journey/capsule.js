import { WAIT, MAX_NOTE, RETURN_RADIUS, stage, distance, nearbyPeople, seal, readCapsule, commitCapsule } from './capsule-core.js';
import { homeCell } from '../npc/population-clock.js';
import { since, T } from '../god/lately.js';

const css = `
#journey-capsule{box-sizing:border-box;width:min(410px,94vw);max-height:88dvh;overflow:auto;margin:auto;border:1px solid #54716e;border-radius:20px;background:#102c31;color:#f3faf8;padding:22px;font:15px/1.55 system-ui,sans-serif;box-shadow:0 12px 60px #0006;word-break:keep-all;overflow-wrap:anywhere}
#journey-capsule::backdrop{background:#041415ab}
#journey-capsule h2{font-size:22px;margin:0 0 12px;color:#ffe7ac}
#journey-capsule p{margin:10px 0}
#journey-capsule small{display:block;color:#bfdbd7;margin:12px 0}
#journey-capsule label{display:block;margin-top:14px}
#journey-capsule :is(input,select,button){box-sizing:border-box;display:block;width:100%;min-height:44px;color:inherit;background:#1c4044;border:1px solid #6d9392;border-radius:10px;padding:10px;font:inherit;margin:6px 0}
#journey-capsule input{font-size:16px}
#journey-capsule button{cursor:pointer;font-weight:650}
#journey-capsule :focus-visible{outline:3px solid #9ce9dd;outline-offset:2px}
#journey-capsule button.primary{background:#ffdf96;border:0;color:#193136;margin-top:18px}
#journey-capsule blockquote{margin:16px 0;border-radius:10px;padding:18px;background:#fff3d6;color:#203b3c;font-size:18px}
#journey-capsule [role=alert]{color:#ffd4ca}
`;

export function openCapsule({ G, saved, key, souvenirs, toXZ, hour, now = Date.now }) {
  const existing = document.getElementById('journey-capsule');
  if (existing) return existing;
  const en = !!globalThis.__i18n?.on;
  const t = (ko, english) => en ? english : ko;
  const title = t('타임캡슐', 'Time capsule');
  const pos = () => G?.st?.pos;
  const residents = () => { const npc = G?.npc; return typeof npc === 'function' ? npc() : npc; };
  const cell = p => homeCell(p, lon => toXZ(p.lat, lon)[0], lat => toXZ(lat, p.lon)[1]);
  const date = ms => new Date(ms).toLocaleString(en ? 'en-GB' : 'ko-KR', {
    timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'medium'
  }) + ' KST';
  const dialog = document.createElement('dialog');
  dialog.id = 'journey-capsule';
  dialog.translate = false;
  dialog.setAttribute('aria-label', title);
  document.body.append(dialog);
  const close = () => { dialog.close(); dialog.remove(); };
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.addEventListener('keydown', e => e.stopPropagation());
  dialog.addEventListener('pointerdown', e => e.stopPropagation());
  function put(tag, text, parent = dialog) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function button(label, run, primary = false) {
    const el = put('button', label);
    el.type = 'button';
    if (primary) el.className = 'primary';
    el.onclick = run;
    return el;
  }
  function error(message) {
    let alert = dialog.querySelector('[role=alert]');
    if (!alert) {
      alert = put('p', '');
      alert.setAttribute('role', 'alert');
    }
    alert.textContent = message;
    alert.scrollIntoView({ block: 'nearest' });
  }
  const stale = t('저장하지 못했습니다. 저장 공간과 다른 탭의 변경을 확인하세요.',
    'Could not save. Check device storage and changes in other tabs.');
  function write(before, after) {
    try {
      if (commitCapsule(localStorage, key, saved, before, after)) return render();
    } catch {}
    error(stale);
  }
  const checklist = t('기념품은 상자에 남습니다. 편지는 이 기기에 저장되며 여정 코드로 옮길 수 있습니다.',
    'You keep the souvenir. This letter stays on your device unless you transfer it with a journey code.');

  function compose() {
    const gifts = souvenirs.filter(s => s.got);
    if (!gifts.length) {
      put('p', t('도시를 처음 방문해 기념품을 받은 뒤 돌아오세요.', 'Visit a city to collect a souvenir first.'));
      return;
    }
    put('p', t('지금 서 있는 곳에 편지를 묻으세요. 실제로 30일 뒤 이곳에 돌아오면 읽을 수 있어요.',
      'Leave a letter where you stand. Come back after 30 real days to read it.'));
    const pick = put('select', '', put('label', t('함께 담을 기념품', 'Souvenir')));
    for (const s of gifts) {
      const name = en ? globalThis.__i18n.tr(s.name) : s.name;
      put('option', s.icon + ' ' + name, pick).value = s.id;
    }
    const input = put('input', '', put('label', t('미래의 나에게 한 줄', 'One line for your future self')));
    input.maxLength = MAX_NOTE;
    input.autocomplete = 'off';
    input.spellcheck = false;
    put('small', checklist);
    button(t('여기에 묻기', 'Bury here'), () => {
      if (G?.st?.mode !== 'walk' || !pos()) return error(t('걸어서 설 수 있는 곳에서 묻어 주세요.', 'Stand on foot to bury a capsule.'));
      const capsule = seal({ pos: pos(), gift: pick.value, note: input.value, now: now(),
        people: nearbyPeople(residents(), pos(), cell), souvenirs });
      if (!capsule) return error(t('편지를 한 줄 입력해 주세요.', 'Enter a one-line letter.'));
      write(undefined, capsule);
    }, true);
  }

  async function news(person, row) {
    const npc = residents();
    let n = npc?.active?.find(a => a.npc?.uuid === person.u)?.npc || npc?.who?.(person.u);
    if (!n && person.cell) {
      try { n = await npc?.resolveCitizen?.(person.u, { u: person.u, cell: person.cell, h: hour() }); }
      catch { /* The original census tile may be offline. */ }
    }
    if (!row.isConnected) return;
    let line = t('새 소식이 없습니다.', 'No update available.');
    if (n?.uuid === person.u && n.displayName === person.name && n.plan?.length) {
      const event = since(n, hour());
      const phrase = T[event.k];
      line = (en ? globalThis.__i18n.tr(phrase) : phrase).replace('{l}', () => event.v.l);
    }
    row.textContent = person.name + ' / ' + line;
  }

  function show(capsule, status) {
    const gift = souvenirs.find(s => s.id === capsule.gift);
    if (gift) put('p', gift.icon + ' ' + (en ? globalThis.__i18n.tr(gift.name) : gift.name));
    put('small', t('묻은 날 ', 'Buried ') + date(capsule.sealed));
    if (status === 'open') {
      put('blockquote', capsule.note);
      put('small', t('처음 연 날 ', 'First opened ') + date(capsule.opened));
      if (capsule.people.length) {
        put('p', t('그날 곁에 있던 시민들의 오늘', 'Who was nearby that day'));
        put('small', t('오늘의 게임 일과로 추정한 근황입니다.', 'Updates are estimates from today’s simulated schedules.'));
        for (const p of capsule.people) void news(p, put('p', p.name + ' …'));
      }
      button(t('편지 지우기', 'Delete letter'), () => {
        if (globalThis.confirm(t('이 편지를 지울까요? 되돌릴 수 없습니다.', 'Delete this letter permanently?'))) write(capsule, undefined);
      });
      return;
    }
    put('p', t('열 수 있는 시각 ', 'Opens from ') + date(capsule.sealed + WAIT));
    const d = distance(capsule, pos());
    if (Number.isFinite(d)) put('p', t('묻은 곳까지 ', 'Distance to capsule ') + Math.ceil(d) + ' m');
    if (status === 'ready') {
      button(t('편지 열기', 'Open letter'), () => {
        const current = now();
        if (stage(capsule, pos(), current) !== 'ready') return render();
        write(capsule, { ...capsule, opened: current });
      }, true);
    } else {
      put('small', t('기기 시계 기준으로 30일이 지나고 묻은 곳에서 ' + RETURN_RADIUS + 'm 안에 있어야 합니다.',
        'After 30 days on the device clock, return within ' + RETURN_RADIUS + ' m.'));
      button(t('다시 확인', 'Check again'), render);
      if (d > RETURN_RADIUS) button(t('묻은 곳 길 안내', 'Guide me back'), async () => {
        try {
          const phone = await G.phone();
          if (!dialog.open) return;
          if (!phone?.setNav) throw new Error();
          phone.setNav({ name: title, x: capsule.x, z: capsule.z });
          close();
        } catch { if (dialog.open) error(t('길 안내를 사용할 수 없습니다.', 'Navigation is unavailable.')); }
      }, true);
    }
  }

  function render() {
    dialog.replaceChildren();
    put('style', css);
    put('h2', title);
    const capsule = readCapsule(saved.capsule);
    if (capsule) show(capsule, stage(capsule, pos(), now()));
    else if (saved.capsule !== undefined) error(t('이 캡슐을 읽을 수 없습니다.', 'Unable to read this capsule.'));
    else compose();
    button(t('닫기', 'Close'), close);
    dialog.scrollTop = 0;
    if (dialog.open) dialog.querySelector('button.primary,select,button')?.focus({ preventScroll: true });
  }
  render();
  dialog.showModal();
  return dialog;
}
