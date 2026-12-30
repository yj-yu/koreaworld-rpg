import { button, element, openDirectory, select } from './directory-controls.js';
import { requestSites } from './district-sites-data.js';

const kinds = [
  ['주차장', 'Parking'], ['공중화장실', 'Public toilet'],
  ['도서관', 'Library'], ['관광안내소', 'Visitor information']
];
const dates = ['2026-11-20', '2017-01-01 ~ 2020-06-02', '2019-09-17 ~ 2026-11-26', '2021-10-26 ~ 2026-11-26'];
const headings = [
  ['북쪽','북동쪽','동쪽','남동쪽','남쪽','남서쪽','서쪽','북서쪽'],
  ['North','Northeast','East','Southeast','South','Southwest','West','Northwest']
];

// Preserve the existing English title. Mixed punctuation can leave Hangul
// inside a romanized name, so resolve the remaining tokens separately.
export function facilityName(value, lang) {
  const known = lang.en?.(value) || value;
  if (!/[가-힣]/.test(known)) return known;
  const name = lang.place?.(value) || known;
  return name.replace(/[가-힣]+/g, token => lang.place?.(token) || token);
}

export function showSites(route, toXZ) {
  const en = window.__i18n?.on ? 1 : 0;
  const t = (ko,english) => en ? english : ko;
  const title = value => en ? facilityName(value, window.__i18n) : value;
  const view = openDirectory('district-sites', t('주변 시설','Nearby facilities'), t('불러오는 중','Loading'));
  if (!view) return;
  const { dialog, status, controller } = view;
  const { signal } = controller;
  const loading = t('불러오는 중','Loading');
  async function load() {
    status.textContent = loading;
    try {
      const stops = await requestSites(route, toXZ, signal);
      if (!dialog.open || signal.aborted) return;
      const choices = stops.map(([name],i) => [String(i),(i+1)+'. '+title(name)]);
      const pick = select(dialog, choices);
      pick.setAttribute('aria-label', t('경유지','Checkpoint'));
      const body = element('div', dialog);
      function render() {
        const [name,,,hits] = stops[Number(pick.value)];
        body.replaceChildren();
        const header = element('article', body);
        element('strong',header,title(name));
        status.textContent = hits === null
          ? t('시군 경계를 확인할 수 없습니다.','Could not confirm the district.')
          : !hits.length ? t('2km 이내에 등록된 시설이 없습니다.','No listed facilities within 2 km.')
          : t('경유지에서 직선거리 2km 이내, 같은 시군의 유형별 가까운 세 곳입니다.',
              'Up to three per type in the same district within 2 km in a straight line.');
        if (!hits?.length) return;
        element('small',header,t('실제 보행 가능 여부와 현재 운영 여부는 확인되지 않았습니다.',
          'Walking access and current availability are unverified.'));
        let last;
        for (const [kind,label,distance,dir] of hits) {
          if (kind !== last) {
            last = kind;
            const group = element('article',body);
            element('strong',group,kinds[kind][en]);
            element('small',group,'data.go.kr / '+dates[kind]);
          }
          const line = element('div',body.lastElementChild);
          element('div',line,title(label));
          element('small',line,distance+' m'+(dir < 0 ? '' : ' / '+headings[en][dir]));
        }
      }
      pick.onchange = render;
      render();
    } catch {
      if (!dialog.open || signal.aborted) return;
      status.textContent = t('주변 시설을 불러오지 못했습니다.','Could not load facilities.');
      const retry = button(dialog,t('다시 시도','Retry'),()=>{retry.remove();load();});
    }
  }
  load();
}
