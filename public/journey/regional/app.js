import { current } from '../../god/body.js';
import { journeySession } from './session.js';
import { addEntry } from './log.js';
import { progressFor, nextBanner } from './progress.js';

const sections = [
  ['rural', '산지 장터', () => import('../rural/index.js')],
  ['islands', '섬과 항구', () => import('../islands/index.js')],
  ['trails', '여행 코스', () => import('../trails/index.js')],
  ['postcard', '땅끝길', () => import('../postcard/index.js')],
  ['journal', '발자취', () => import('./history.js')],
];

// A walk can outlive its screen. Clear both callbacks at dismissal so that
// keeping the tracker alive never retains a detached view or its catalog.
function screenContext(session, intent, change) {
  let live = true;
  const ctx = session.context(() => live);
  ctx.intent = intent;
  ctx.openSection = (name, args) => live && ctx.current() && change(name, args);
  return { ctx, detach() { live = false; change = null; } };
}

export function createRegional(options, tabs = sections) {
  const { toast, t = text => globalThis.__i18n?.tr?.(text) ?? text, actor = current } = options;
  let person = actor(), selected = 0, progress = progressFor(person), arrival;
  const session = journeySession({
    ...options, actor: () => person, t,
    progress: () => progress,
    record(owner, kind, name, position, key) {
      const saved = addEntry(owner, kind, name, position, undefined, Date.now(), key);
      if (!saved) toast(t('여행 기록을 저장하지 못했어요.'));
      return saved;
    },
  });

  function open(panel) {
    progress.reload();
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', t('지역 여행'));
    nav.style.cssText = 'position:sticky;top:0;z-index:2;display:flex;gap:2px;padding:4px 0 8px;background:var(--paper)';
    let release, screen, request = 0;
    function switchTo(section, next) {
      const target = tabs.findIndex(tab => tab[0] === section);
      if (target < 0 || !panel.contains(nav)) return false;
      choose(target, next);
      return true;
    }
    const banner = nextBanner(progress, t, switchTo);
    const buttons = tabs.map(([id, label], index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = t(label);
      button.dataset.section = id;
      button.style.cssText = 'flex:1;min-width:0;border:0;border-radius:10px;padding:4px 2px;font:inherit;font-size:12px;font-weight:700;min-height:44px;cursor:pointer;line-height:1.3';
      button.onclick = () => { if (selected !== index) choose(index); };
      nav.append(button);
      return button;
    });

    function clear() {
      request++;
      screen?.detach();
      screen = null;
      const cleanup = release;
      release = null;
      cleanup?.();
    }

    async function choose(index, intent) {
      clear();
      const id = request;
      selected = index;
      buttons.forEach((button, i) => {
        const on = i === index;
        button.setAttribute('aria-pressed', String(on));
        button.style.background = on ? '#99ecd2' : 'var(--surface)';
        button.style.color = on ? '#0b3135' : 'var(--ink)';
      });
      const root = document.createElement('div');
      root.dataset.travel = tabs[index][0];
      root.style.cssText = 'font-size:13px;line-height:1.5;color:var(--ink)';
      root.setAttribute('aria-busy', 'true');
      root.textContent = t('불러오는 중');
      if (tabs[index][0] === 'journal') panel.replaceChildren(nav, root);
      else panel.replaceChildren(nav, banner.bar, root);
      panel.scrollTop = 0;
      const live = () => request === id && panel.contains(root);
      try {
        const feature = await tabs[index][2]();
        if (!live()) return;
        if (tabs[index][0] === 'postcard') arrival ??= feature.createArrival?.(options.G);
        root.replaceChildren();
        screen = screenContext(session, intent, (section, next) => live() && switchTo(section, next));
        if (tabs[index][0] === 'postcard') screen.ctx.arrival = arrival;
        const cleanup = await feature.mount(root, screen.ctx);
        if (live()) release = cleanup;
        else cleanup?.();
      } catch (error) {
        if (!live()) return;
        console.warn('Regional activity unavailable', error);
        const retry = document.createElement('button');
        retry.textContent = t('다시 시도');
        retry.className = 'btn';
        retry.onclick = () => { if (live()) choose(index, intent); };
        root.replaceChildren(t('여행 정보를 불러오지 못했어요.'), retry);
      } finally {
        root.removeAttribute('aria-busy');
      }
    }

    choose(selected);
    return () => {
      banner.detach();
      clear();
      panel.replaceChildren();
    };
  }
  return {
    open,
    tick() {
      session.tick();
      arrival?.sample();
    },
    reset() {
      arrival = null;
      session.reset();
      selected = 0;
      person = actor();
      progress = progressFor(person);
    },
  };
}
