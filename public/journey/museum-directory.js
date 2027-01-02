import { element, button, select, openDirectory, navigation, tr } from './directory-controls.js';
import { provinces, provinceLoader, englishSite } from './heritage-directory-core.js';
import { sources, museumRegion, themes, museumRows, findMuseums, operators, facilities, amenities, operator,
  describe } from './museum-directory-core.js';

const size = 6;

// Keep the original bit positions as option values even for sparse pages.
function filterSelect(form,label,mask,labels,column,byName=false) {
  const field = select(form,[['',label]]);
  for (let i=0;mask;i++,mask>>>=1) {
    if (mask & 1) element('option',field,labels[i][column]).value = byName ? labels[i][0] : i;
  }
  return field;
}

function renderProvince(root,dialog,rows,options,en,province,records) {
  const launch = button(root,tr('순회 전시 기획단'),async () => {
    const current = () => dialog.open && dialog.contains(launch);
    if (!current() || launch.disabled) return;
    launch.disabled = true;
    try {
      const {openTour} = await import('./exhibit/index.js');
      if (current()) openTour({parent:dialog, rows, records, options, en, province});
    } catch {
      if (current()) launch.textContent = tr('순회 전시 기획단') + ' / ' + tr('다시 시도');
    } finally {
      if (current()) launch.disabled = false;
    }
  });
  launch.style.cssText = 'display:block;width:100%;margin-top:10px;background:#a3ebcc;color:#102e2b;font-size:16px;font-weight:650';
  const pottery = button(root,en ? 'Moonware studio' : '달그릇 공방',async () => {
    if (!pottery.isConnected || !dialog.open || pottery.disabled) return;
    pottery.disabled = true;
    try {
      const {openCourt} = await import('./kiln/court.js');
      if (pottery.isConnected && dialog.open) openCourt({parent:dialog,rows,en,province,options,trigger:pottery});
    } catch {
      pottery.textContent = en ? 'Retry Moonware studio' : '달그릇 공방 다시 시도';
    } finally {
      pottery.disabled = false;
    }
  });
  pottery.className = 'kc-door';
  pottery.translate = false;
  pottery.style.cssText = launch.style.cssText + ';background:#ffe0ad';
  const hasHeritage = provinces.some(([key])=>key===province);
  const form = element('form',root,null,'md-filters');
  form.onsubmit = event=>event.preventDefault();
  const query = element('input',form,null,'md-search');
  query.type = 'search';
  query.maxLength = 100;
  query.placeholder = en ? 'Name or district' : '이름 또는 시군구';
  query.setAttribute('aria-label',query.placeholder);
  const areas = new Map();
  let available = 0, kinds = 0, offerings = 0;
  for (const {area,mask,facts} of rows) {
    areas.set(area.name,en ? area.en : area.name);
    available |= mask;
    if (facts) {
      kinds |= 1<<operator(facts);
      offerings |= amenities(facts);
    }
  }
  const choices = [...areas];
  // Composed Hangul and simple title-cased names sort directly.
  // Preserve locale collation for translations with accents or mixed case.
  if (!en || choices.every(row=>/^[A-Z][a-z]+(?:-[a-z]+)?$/.test(row[1]))) {
    choices.sort((a,b)=>a[1]<b[1] ? -1 : a[1]>b[1] ? 1 : 0);
  } else if (choices.length>1) {
    const compare = typeof Intl !== 'undefined' && typeof Intl.Collator === 'function'
      ? new Intl.Collator('en').compare
      : (a,b)=>a.localeCompare(b,'en');
    choices.sort((a,b)=>compare(a[1],b[1]));
  }
  choices.unshift(['',en?'All districts':'모든 시군구']);
  const district = select(form,choices);
  const theme = filterSelect(form,en?'All themes':'모든 주제',available,themes,en?2:1,true);
  let owner, feature;
  // Old pages can still be in a browser cache during deployment.
  if (rows[0]?.facts) {
    owner = filterSelect(form,en?'All operators':'모든 설립 유형',kinds,operators,en?1:0);
    if (offerings) {
      feature = filterSelect(form,en?'All facilities':'모든 편의시설',offerings,facilities,en?2:1);
      if (en && (offerings >> 10)) feature.className = 'md-wide';
      feature.onchange = filter;
    }
    owner.onchange = filter;
  }
  button(form,tr('검색 초기화'),()=>{ form.reset(); filter(); });
  const paging = element('div',root,null,'md-bar');
  const prev = button(paging,tr('이전'),()=>{ page--; render(); });
  const output = element('output',paging);
  output.setAttribute('aria-live','polite');
  const next = button(paging,tr('다음'),()=>{ page++; render(); });
  const list = element('div',root);
  let page = 0, matches = rows;

  function render() {
    list.replaceChildren();
    const start = size*page, end = Math.min(start+size,matches.length);
    prev.disabled = !start;
    next.disabled = end===matches.length;
    output.textContent = end ? (start+1)+' - '+end+' / '+matches.length : '0';
    if (!end) element('p',list,en?'No matching places.':'조건에 맞는 장소가 없습니다.');
    for (let i=start;i<end;i++) {
      const row = matches[i];
      const item = element('article',list);
      const name = en ? row.en : row.name;
      element('strong',item,name);
      element('div',item,(en?row.area.en:row.area.name)+' / '+(row.distance/1000).toFixed(1)+' km');
      if (row.facts) element('small',item,describe(row.facts,en));
      navigation(dialog,item,row,name,options);
      if (!hasHeritage) continue;
      const nearby = button(item, tr('전시관 주변 국가유산'), async () => {
        const current = () => dialog.open && dialog.contains(nearby);
        if (!current() || nearby.disabled) return;
        nearby.disabled = true;
        try {
          const { openExhibits } = await import('./museum-heritage.js');
          if (current()) openExhibits(dialog,province,row,options,en);
        } catch {
          if (current()) nearby.textContent = tr('다시 시도');
        } finally {
          if (current()) nearby.disabled = false;
        }
      });
      nearby.setAttribute('aria-label', nearby.textContent + ' ' + name);
    }
  }
  function filter() {
    matches = findMuseums(rows,{province,query:query.value,district:district.value,theme:theme.value,
      owner:owner?.value,feature:feature?.value});
    page = 0;
    render();
  }
  query.oninput = district.onchange = theme.onchange = filter;
  render();
}

export function openMuseumDirectory(options,cd) {
  const view = openDirectory('museum-directory','박물관과 미술관','등록 자료 불러오는 중');
  if (!view) return;
  const {dialog,status,controller} = view;
  const en = !!window.__i18n?.on;
  const bar = element('div',dialog,null,'md-bar');
  const province = select(bar,sources.map(([key,label])=>[key,en?label:key]));
  province.setAttribute('aria-label',tr('모든 지역'));
  province.value = museumRegion(options.cities,options.position,cd?.core?.cityAt);
  element('small',bar,tr('가까운 순'));
  element('small',dialog,en
    ? 'Themes use venue names. Dates refer to public records (2019 to 2026). Facility lists may be incomplete. Current availability unverified.'
    : '주제는 이름 기준입니다. 날짜는 공공자료 기준일(2019~2026년)입니다. 편의시설은 기록된 일부만 표시하며 현재 이용 여부는 알 수 없습니다.');
  const content = element('div',dialog);
  const load = provinceLoader(controller.signal,fetch,sources);
  function refresh() {
    const key = province.value;
    status.hidden = false;
    status.textContent = tr('등록 자료 불러오는 중');
    content.replaceChildren();
    return load(key,data=>{
      if (!dialog.open) return;
      const rows = museumRows(data,key,options.position,options.toXZ,s=>englishSite(s,window.__i18n));
      const fragment = document.createDocumentFragment();
      renderProvince(fragment,dialog,rows,options,en,key,data.rows);
      content.appendChild(fragment);
      status.hidden = true;
    },()=>{
      if (!dialog.open) return;
      status.textContent = tr('등록 자료를 불러오지 못했습니다.');
      content.replaceChildren();
      button(content,en?'Retry':'다시 시도',refresh);
    });
  }
  province.onchange = refresh;
  return refresh();
}
