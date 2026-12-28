import { button, language, node, row, trapTab } from './dom.js';
import { createReader } from './reader.js';
import { searchable } from './catalog.js';
import { freshRange, savedPlans } from './plan.js';
import { activeTrip, depart, readProgress } from './trip.js';
import { browse } from './browse.js';

function styles({ href }) {
  if (Array.from(document.querySelectorAll('link[rel=stylesheet]')).some(el => el.href === href)) return;
  const link = node('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.onerror = () => link.remove();
  document.head.append(link);
}

function emptyFilters() {
  return { query: '', province: '', district: '', mode: '', band: '',
    page: 0, order: 'near', onlySaved: false, withStops: false };
}

export function mount(options) {
  const { root, map, st, ll, romanizeKo, toChoseong, close } = options;
  const ui = language(document.documentElement.lang === 'en', romanizeKo);
  const { t } = ui;
  const reader = createReader();
  const card = root.querySelector('.sw-card');
  const panel = node('section', 'tr-panel');
  panel.translate = false;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  const title = node('h2', '', t('걷기와 자전거', 'Walking and cycling'));
  panel.setAttribute('aria-label', title.textContent);
  const back = button(t('뒤로', 'Back'), goBack);
  const header = node('header', 'tr-top');
  header.append(back, title, button(t('닫기', 'Close'), close));
  const active = row('tr-active');
  const body = node('main', 'tr-body');
  panel.append(header, active, body);
  const view = {
    ui, state: emptyFilters(), plans: [], open, reset() {
      view.state = emptyFilters();
      showList();
    },
    here() {
      const [lat, lon] = ll(st.pos.x, st.pos.z);
      return [lon, lat];
    },
  };
  let dead = false, revision = 0, screen, selected, lastId, timer;

  function clear() {
    reader.cancel();
    screen?.destroy();
    screen = null;
    body.replaceChildren();
    body.scrollTop = 0;
    return ++revision;
  }

  function notice(text, retry) {
    const message = row('tr-message', node('span', '', text));
    message.setAttribute('role', 'status');
    if (retry) message.append(button(t('다시 시도', 'Retry'), retry));
    body.replaceChildren(message);
  }

  function progress() {
    const trip = activeTrip(map);
    active.hidden = !trip;
    if (!trip) {
      active.replaceChildren();
      clearInterval(timer);
      return;
    }
    if (!active.childElementCount) {
      active.append(node('span'), button(t('안내 종료', 'Stop guidance'), () => {
        activeTrip(map)?.handle.stop();
        progress();
        back.focus();
      }));
    }
    active.firstChild.textContent = readProgress(trip, ui);
  }

  function dispose() {
    if (dead) return;
    dead = true;
    document.removeEventListener('keydown', outside, true);
    clearInterval(timer);
    clear();
    reader.dispose();
    panel.remove(); options.onDispose?.();
    if (card) card.inert = false;
    root.querySelector('[data-trails]')?.focus({ preventScroll: true });
  }

  function goBack() {
    if (selected) showList();
    else dispose();
  }

  function showList() {
    clear();
    selected = null;
    const list = browse(view);
    body.append(list);
    const cards = Array.from(list.querySelectorAll('.tr-card'));
    const target = cards.find(el => el.dataset.route === lastId);
    if (target) target.focus();
    else back.focus();
    lastId = null;
  }

  async function load() {
    const job = clear();
    notice(t('코스를 불러오는 중', 'Loading routes'));
    try {
      const index = await reader.catalog();
      if (job !== revision) return;
      view.plans = savedPlans(index.routes);
      view.catalog = searchable(index, romanizeKo, toChoseong);
      showList();
    } catch {
      if (job === revision) notice(t('코스 목록을 불러올 수 없습니다.', 'Cannot load routes.'), load);
    }
  }

  async function open(hit, index = hit.best.index) {
    const job = clear();
    const { route } = hit;
    selected = hit;
    lastId = route.id;
    back.focus();
    notice(t('구간을 불러오는 중', 'Loading section'));
    styles(new URL('./detail.css', import.meta.url));
    styles(new URL('./stops.css', import.meta.url));
    const choose = next => open(hit, next);
    const key = route.pages[route.legs[index][5]];
    const matches = p => p?.id === route.id && p.index === index && p.key === key;
    try {
      const [section, { detail }] = await Promise.all([
        reader.section(route, index), import('./detail.js'),
      ]);
      if (revision !== job) return;
      const trip = activeTrip(map);
      const plan = matches(trip) ? trip.range : view.plans.find(matches);
      const initial = plan ? { reverse: plan.reverse, loM: plan.loM, hiM: plan.hiM, cursorM: plan.loM }
        : freshRange(section.lengthM);
      view.choose = choose;
      view.depart = (range, segment, fromHere) => {
        if (job !== revision) return;
        const label = ui.name(route.name, route.en) + ' #' + (index + 1);
        const course = { id: route.id, label, cycling: route.kind === 'bicycle',
          en: ui.en, points: segment.points, range, index, key };
        if (fromHere) close();
        return depart(options, course, fromHere ? null : segment.origin);
      };
      screen = detail(view, hit, index, section, initial);
      body.replaceChildren(screen.root);
    } catch {
      if (revision === job) notice(t('구간을 불러올 수 없습니다.', 'Cannot load this section.'), () => choose(index));
    }
  }

  // A tap on the diagram or a heading can put focus back on the body.
  // Keep game shortcuts suspended without intercepting native inputs.
  function outside(e) {
    if (e.target !== document.body && e.target !== document.documentElement) return;
    e.stopPropagation();
    if (e.key === 'Escape' && !e.isComposing) {
      e.preventDefault();
      goBack();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      back.focus();
    }
  }
  document.addEventListener('keydown', outside, true);
  panel.onclick = e => e.stopPropagation();
  panel.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Escape' && !e.isComposing) {
      e.preventDefault();
      goBack();
    } else trapTab(panel, e);
  };
  styles(new URL('./panel.css', import.meta.url));
  if (card) card.inert = true;
  root.append(panel);
  back.focus();
  if (activeTrip(map)) timer = setInterval(progress, 1500);
  progress();
  void load();
  return dispose;
}
