// 소원 들어주기. The dialog owns the letter, presentation and input while open.
import { gameDay, dayLabel } from '../lib/game-day.js';
import { letter, grant, needs, skills, followUp, reflection } from './prayer.js';
import { letters, invitation, when, caption } from './after-wish.js';
import { sky, style } from './miracle-view.js';

const L = s => globalThis.__i18n?.tr?.(s) ?? s;
function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

export function open(game, opener) {
  if (document.getElementById('god-miracle')) return;
  const body = game.npc?.life, n = body?.n, today = gameDay();
  const controller = new AbortController(), { signal } = controller;
  let catalog;
  const d = node('dialog'), article = node('article');
  d.id = 'god-miracle';
  d.setAttribute('aria-labelledby', 'miracle-title');
  d.setAttribute('translate', 'no');
  const hr = game.clockH?.() ?? game.npc?.simH ?? (new Date().getUTCHours() + 9) % 24;
  d.classList.toggle('day', hr % 24 >= 6 && hr % 24 < 18);
  d.innerHTML = `<style>${style}</style><header>${sky}<small></small><h2 id="miracle-title" tabindex="-1"></h2><p></p>
    <button type="button" autofocus><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 5L19 19M5 19L19 5" stroke="currentColor" stroke-linecap="round" stroke-width="2"/></svg></button></header>`;
  const title = d.querySelector('h2'), x = d.querySelector('button');
  const name = n?.displayName ? (globalThis.__i18n?.person?.(n.displayName) ?? n.displayName) : L('시민');
  d.querySelector('small').textContent = n ? L('신에게 보낸 기도') : L('신의 권능');
  d.querySelector('header p').textContent = [L(n?.region || n?.districtShort || n?.district || ''), dayLabel(today)].filter(Boolean).join(' / ');
  title.textContent = n ? L('{n}의 소원').replace('{n}', () => name) : L('소원 들어주기');
  x.setAttribute('aria-label', L('닫기'));
  d.append(article);
  const close = () => {
    if (signal.aborted) return;
    controller.abort();
    d.close();
    d.remove();
    const back = opener?.isConnected ? opener : document.querySelector('#ui-god [data-gp=miracle]');
    back?.focus({ preventScroll:true });
  };
  const sameBody = () => game.npc?.life === body && body?.n === n;
  const active = () => d.open && !signal.aborted && sameBody() && gameDay() === today;
  const next = action => {
    if (!active()) return close();
    close();
    game.ui?.close?.();
    action();
  };
  const find = () => next(() => game.openNpc?.()?.catch(() => game.toast?.(L('동네 시민을 불러오지 못했어요.'))));
  x.onclick = close;
  d.oncancel = close;
  d.onclose = close;
  d.onkeydown = d.onkeyup = e => e.stopPropagation();
  for (const event of ['koop:body', 'koop:gameday', 'pagehide']) addEventListener(event, close, { signal });
  document.exitPointerLock?.();
  game.keys?.clear();
  game.mobile?.clearVirtualInputs?.();
  document.body.append(d);
  try { d.showModal(); } catch (err) { close(); throw err; }
  game.ui?.addBusy?.(() => d.open, null, signal);

  function button(label, action, primary = false) {
    const b = node('button', L(label), primary ? 'primary' : '');
    b.type = 'button';
    b.onclick = action;
    return b;
  }

  function draw(content, ...buttons) {
    const footer = node('footer');
    footer.append(...buttons);
    article.replaceChildren(...content, footer);
    d.scrollTop = 0;
    article.scrollTop = 0;
    title.focus({ preventScroll:true });
  }

  function result({ reply, changes, saved }) {
    if (!active()) return close();
    title.textContent = L('{n}의 답장').replace('{n}', () => name);
    d.classList.add('answered');
    const outcome = node('div', '', 'outcome');
    outcome.append(node('strong', L(reply.power)));
    if (changes) {
      const effects = node('div');
      for (const [k, from, to] of changes) effects.append(node('span', L(needs[k]) + ' ' + from + ' → ' + to));
      effects.append(node('span', L('{s} 경험치 증가').replace('{s}', L(skills[reply.skill]))));
      outcome.append(effects);
    }
    const content = [node('blockquote', L(reply.reply)), outcome];
    if (saved === false) {
      const warning = node('p', L('기적은 이뤄졌지만 저장하지 못했어요. 저장 공간을 확인해 주세요.'));
      warning.setAttribute('role', 'alert');
      return draw([...content, warning], button('닫기', close), button('저장 다시 시도', () => {
        if (!active()) return close();
        result({ reply, changes, saved:game.life.save() });
      }, true));
    }
    const { pending, memory, done } = followUp(catalog, game.life.state, today);
    if (done) {
      const note = node('p', '', 'yesterday');
      note.append(node('strong', caption(memory)), node('small', when(memory)), L(reflection(memory)));
      content.push(note);
    } else if (pending) {
      content.push(node('p', L(pending.tomorrow)), invitation(game, pending, leave));
    }
    content.push(node('small', L('이 사람의 다음 소원은 내일 들을 수 있어요.')));
    draw(content, button('일기 보기', () => next(() => game.life.open('diary'))), button('다른 시민 보기', find, !pending));
  }

  function leave() { close(); game.ui?.close?.(); }

  function offer(ask) {
    if (ask.reply) return result(ask);
    if (ask.newer) return draw([node('p', L('더 새 버전에서 받은 답장이 있어요. 게임을 업데이트하면 읽을 수 있어요.'))], button('닫기', close, true));
    if (ask.later) return draw([node('p', L('{d}에 이미 기적을 선물했어요. 그날이 지난 뒤 다시 와 주세요.').replace('{d}', dayLabel(ask.later)))], button('닫기', close, true));
    const { entry, yesterday } = ask;
    const content = [];
    const { memory, pending } = followUp(catalog, game.life.state, today);
    if (yesterday || pending || memory) {
      const note = node('p', '', 'yesterday');
      note.append(node('strong', yesterday ? L('어제의 기적') : pending ? L('지난 소원') : caption(memory)),
        L(yesterday || pending?.tomorrow || reflection(memory)));
      if (pending) note.append(invitation(game, pending, leave));
      content.push(note);
    }
    const group = node('fieldset');
    group.append(node('legend', L('한 사람에게 하루 한 번, 기적을 하나 골라 주세요.')));
    const life = game.life;
    const confirm = button('소원 들어주기', () => {
      if (confirm.disabled) return;
      if (!active() || life !== game.life) return close();
      const choice = group.querySelector('input:checked');
      if (!choice) return;
      confirm.disabled = true;
      const granted = grant(life, ask, Number(choice.value), gameDay());
      if (!granted) return close();
      if (!window.__god?.s?.a?.miracle) d.querySelector('small').textContent = L('권능이 깨어났다');
      window.__god?.hit?.('miracle');
      result(granted);
    }, true);
    confirm.disabled = true;
    entry.answers.forEach((answer, i) => {
      const option = node('label'), text = node('span', L(answer.power));
      const radio = node('input');
      radio.type = 'radio'; radio.name = 'miracle'; radio.value = i;
      radio.onchange = () => {
        confirm.disabled = false;
        // On short phones the last action can be just below the visible choice.
        confirm.scrollIntoView({ block:'nearest', inline:'nearest' });
      };
      const effect = L('{a} 100, {b} 회복, {s} 경험치').replace('{a}', L(needs[entry.need]))
        .replace('{b}', L(needs[answer.extra])).replace('{s}', L(skills[answer.skill]));
      text.append(node('small', effect));
      option.append(radio, text); group.append(option);
    });
    content.push(node('blockquote', L(entry.wish)), group);
    draw(content, button('다음에요', close), confirm);
  }

  async function load() {
    if (!active()) return close();
    const waiting = node('small', L('소원을 듣고 있어요.'));
    waiting.setAttribute('role', 'status');
    article.replaceChildren(waiting);
    try {
      if (!game.life?.state?.n) throw Error('Life not ready');
      catalog = await letters(signal);
      let ask;
      try {
        if (!active()) return close();
        ask = letter(catalog, n, game.life.state, today, game.life.hasFamily);
      } catch (err) {
        // A tab left open during a deploy can receive an incompatible catalog.
        if (!signal.aborted) dispatchEvent(new Event('koop:skew'));
        throw err;
      }
      offer(ask);
    } catch {
      if (!active()) return close();
      draw([node('p', L('소원을 듣지 못했어요. 잠시 뒤 다시 시도해 주세요.'))], button('닫기', close), button('다시 시도', load, true));
    }
  }

  if (n?.uuid) void load();
  else draw([node('p', L('먼저 동네 시민 한 사람에게 깃들어 보세요. 그 사람의 하루에 맞는 소원을 들을 수 있어요.'))], button('닫기', close), button('동네 시민', find, true));
}
