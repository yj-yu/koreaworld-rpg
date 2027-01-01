import { createBoundaryTourSession } from './boundary-tour-session.js';

const textOf = (translate, ko, en) => typeof translate === 'function' ? translate(ko, en) : ko;
const directionLabel = direction => direction === -1 ? '역방향' : '정방향';

/**
 * Build the compact state used by the journey map. The same projection drives
 * the desktop and narrow-screen cards, so a reload cannot show stale progress.
 */
export function boundaryResumeCards(routes, session, { translate, formatDistance } = {}) {
  if (!Array.isArray(routes) || !session?.core?.mapRecord) return [];
  const fmt = typeof formatDistance === 'function' ? formatDistance : metres => {
    const n = Number(metres);
    return Number.isFinite(n) ? (n / 1000).toFixed(1) + ' km' : '';
  };
  return routes.filter(route => route?.boundary?.type === 'province-boundary').map(route => {
    const record = session.core.mapRecord(route.id);
    if (!record) return null;
    const active = record.active;
    const next = record.next;
    const title = route.city || route.name || route.id.replace(/^district:link:/, '');
    return {
      id: route.id,
      title,
      done: record.done,
      visited: record.visited.slice(),
      missing: record.missing.slice(),
      visitedCount: record.visitedCount,
      total: record.total,
      completion: record.completion,
      next: next ? { ...next, distanceLabel: fmt(next.x, next.z) } : null,
      hub: active?.hub || null,
      direction: active?.direction === -1 ? -1 : 1,
      directionLabel: active ? directionLabel(active.direction) : null,
      resumable: record.resumable,
      revisit: record.revisit,
      pending: record.pending,
      action: record.done ? 'done' : record.revisit ? 'revisit' : record.resumable ? 'resume' : 'start',
      labels: {
        progress: textOf(translate, `진행 ${record.visitedCount}/${record.total}`, `Progress ${record.visitedCount}/${record.total}`),
        next: next ? textOf(translate, `다음: ${next.name}`, `Next: ${next.name}`) : textOf(translate, '다음 지점 없음', 'No next stop'),
        missing: record.missing.length ? textOf(translate, `누락 구간 ${record.missing.length}곳`, `${record.missing.length} missed stops`) : '',
      },
    };
  }).filter(Boolean);
}

/**
 * Browser entry point for the boundary progress map. It deliberately accepts
 * the game-owned enter callback instead of importing the world renderer; this
 * keeps route loading lazy while making input -> session -> map state one path.
 */
export function mountBoundaryResumeMap({
  container,
  routes,
  storage,
  saved,
  key = 'koreaworld.boundary-tour.v1',
  translate,
  onEnter = () => {},
  onCancel = () => {},
} = {}) {
  if (!container || typeof document === 'undefined') throw Error('Boundary map needs a DOM container');
  const boundaryRoutes = (routes || []).filter(route => route?.boundary?.type === 'province-boundary');
  const session = createBoundaryTourSession({ routes: boundaryRoutes, storage, saved, key });
  const root = document.createElement('section');
  root.className = 'boundary-resume-map';
  root.setAttribute('aria-label', textOf(translate, '도 경계 탐방 지도', 'Province-boundary tour map'));
  root.style.cssText = 'display:grid;gap:10px;width:100%;max-width:720px;margin:0 auto;padding:8px;box-sizing:border-box;';
  const title = document.createElement('h2');
  title.textContent = textOf(translate, '도 경계 탐방', 'Province-boundary tours');
  title.style.cssText = 'font-size:clamp(1rem,3.5vw,1.35rem);margin:0;';
  root.append(title);
  const list = document.createElement('div');
  list.className = 'boundary-resume-list';
  list.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:10px;';
  root.append(list);
  const message = document.createElement('p');
  message.className = 'boundary-resume-status';
  message.setAttribute('role', 'status');
  message.style.cssText = 'margin:0;min-height:1.4em;';
  root.append(message);
  container.replaceChildren(root);

  const enter = (route, revisit) => {
    const card = session.core.mapRecord(route.id);
    if (card?.done) return false;
    const opened = revisit
      ? session.revisit(route.id)
      : session.resumeSaved(route.id, { hub: card?.active?.hub, direction: card?.active?.direction });
    if (!opened && !card?.visited?.length) {
      session.open(route.id, { hub: route.stops[0]?.name });
    }
    onEnter(route, session, { revisit: !!revisit });
    render();
    return true;
  };
  const render = () => {
    list.replaceChildren();
    const cards = boundaryResumeCards(boundaryRoutes, session, { translate });
    if (!cards.length) {
      message.textContent = textOf(translate, '탐방 가능한 도 경계 코스가 없습니다.', 'No province-boundary tours are available.');
      return;
    }
    message.textContent = '';
    for (const data of cards) {
      const route = boundaryRoutes.find(item => item.id === data.id);
      const article = document.createElement('article');
      article.className = 'boundary-resume-card';
      article.style.cssText = 'border:1px solid #64748b;border-radius:12px;padding:12px;min-width:0;background:#0f172a;color:#f8fafc;';
      article.innerHTML = `<strong></strong><div class="boundary-progress"></div><div class="boundary-next"></div>`;
      article.querySelector('strong').textContent = (data.done ? '✅ ' : data.resumable ? '▶ ' : '🗺️ ') + data.title;
      article.querySelector('.boundary-progress').textContent = data.labels.progress + (data.directionLabel ? ' · ' + data.directionLabel : '');
      article.querySelector('.boundary-next').textContent = data.labels.next + (data.labels.missing ? ' · ' + data.labels.missing : '');
      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;';
      const button = (label, handler, disabled = false) => {
        const el = document.createElement('button');
        el.type = 'button'; el.textContent = label; el.disabled = disabled;
        el.style.cssText = 'min-height:40px;padding:8px 12px;touch-action:manipulation;';
        el.addEventListener('click', handler);
        actions.append(el);
      };
      if (!data.done) {
        button(textOf(translate, data.revisit ? '누락 구간 재탐방' : data.resumable ? '이어서 탐방' : '코스 시작', data.revisit ? 'Revisit missed stops' : data.resumable ? 'Resume tour' : 'Start tour'), () => enter(route, data.revisit));
        if (data.pending) button(textOf(translate, '우회 선택 취소', 'Cancel detour choice'), () => {
          session.cancelChoice(); render();
        });
      } else {
        button(textOf(translate, '완주 완료', 'Completed'), () => {}, true);
      }
      button(textOf(translate, '닫기', 'Close'), () => onCancel(route, session));
      article.append(actions); list.append(article);
    }
  };
  render();
  return { session, root, refresh: render, destroy: () => root.remove() };
}
