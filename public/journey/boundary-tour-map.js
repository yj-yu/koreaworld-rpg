import { createBoundaryTourSession } from './boundary-tour-session.js';

const text = value => String(value ?? '');
const display = (value, on) => on ? window.__i18n?.en?.(text(value)) || text(value) : text(value);

export function boundaryTourCard(session, routeId, {english=false, onResume=()=>{}, onRevisit=()=>{}}={}) {
  const route = session.mapState().routes.find(item => item.id === routeId);
  if (!route) return null;
  const title = route.id.split(' ↔ ').map(value => display(value, english)).join(' ↔ ');
  const status = route.done
    ? '✅ 완료'
    : route.canResume
      ? `⏸ ${route.visited}/${route.total} · ${route.missing.length}개 남음`
      : `⬜ 0/${route.total}`;
  return {
    id: route.id,
    title,
    status,
    stops: route.stops,
    closures: route.closures,
    primary: route.done ? null : route.canResume ? {label:'▶ 이어가기', action:()=>onResume(route.id)} : {label:'🧭 코스 시작', action:()=>onResume(route.id)},
    secondary: route.done || !route.visited ? null : {label:'↻ 누락 구간 재탐방', action:()=>onRevisit(route.id)},
  };
}

export function mountBoundaryTourMap(container, session, {english=false, onResume=()=>{}, onRevisit=()=>{}, renderStop=stop=>stop.name}={}) {
  if (!container || !session) throw Error('Boundary map container and session are required');
  container.replaceChildren();
  const root = document.createElement('section');
  root.className = 'boundary-tour-map';
  root.setAttribute('aria-label', english ? 'Province boundary tours' : '도 경계 탐방');
  const list = document.createElement('div');
  list.className = 'boundary-tour-map__list';
  root.append(list);
  const render = state => {
    list.replaceChildren();
    for (const route of state.routes) {
      const card = boundaryTourCard(session, route.id, {english,onResume,onRevisit});
      const article = document.createElement('article');
      article.dataset.routeId = route.id;
      const heading = document.createElement('strong');
      heading.textContent = card.title;
      const progress = document.createElement('small');
      progress.textContent = card.status;
      article.append(heading, progress);
      const stops = document.createElement('ol');
      for (const stop of card.stops) {
        const item = document.createElement('li');
        item.textContent = renderStop(stop);
        item.dataset.visited = String(stop.visited);
        stops.append(item);
      }
      article.append(stops);
      for (const action of [card.primary, card.secondary]) if (action) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = action.label;
        button.addEventListener('click', action.action);
        article.append(button);
      }
      list.append(article);
    }
  };
  const unsubscribe = session.subscribe(render);
  container.append(root);
  return {root, destroy:unsubscribe};
}
