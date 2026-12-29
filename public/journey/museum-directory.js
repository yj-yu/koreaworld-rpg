import { element, button, select, openDirectory, navigation, tr } from './directory-controls.js';
import { provinces, nearestProvince, provinceLoader, englishSite } from './heritage-directory-core.js';
import { sources, themes, museumRows, findMuseums, operators, facilities, amenities, operator,
  describe } from './museum-directory-core.js';

const size = 6;

function renderProvince(root,dialog,rows,options,en) {
  const form = element('form',root,null,'md-filters');
  form.onsubmit = event=>event.preventDefault();
  const query = element('input',form,null,'md-search');
  query.type = 'search';
  query.maxLength = 100;
  query.placeholder = en ? 'Name or district' : '이름 또는 시군';
  query.setAttribute('aria-label',query.placeholder);
  const areas = new Map(rows.map(({area})=>[area.name,en ? area.en : area.name]));
  const choices = [...areas].sort((a,b)=>a[1].localeCompare(b[1],en?'en':'ko'));
  const district = select(form,[['',tr('모든 시군')],...choices]);
  const available = rows.reduce((bits,row)=>bits|row.mask,0);
  const types = themes.flatMap((t,i)=>available & (1<<i) ? [[t[0],t[en?2:1]]] : []);
  const theme = select(form,[['',en?'All themes':'모든 주제'],...types]);
  let owner, feature;
  // Old pages can still be in a browser cache during deployment.
  if (rows[0]?.facts) {
    const kinds = rows.reduce((bits,row)=>bits | (1<<operator(row.facts)),0);
    const offerings = rows.reduce((bits,row)=>bits | amenities(row.facts),0);
    const roles = operators.flatMap((o,i)=>kinds & (1<<i) ? [[i,o[en?1:0]]] : []);
    const items = facilities.flatMap((f,i)=>offerings & (1<<i) ? [[i,f[en?2:1]]] : []);
    owner = select(form,[['',en?'All operators':'모든 설립 유형'],...roles]);
    if (items.length) {
      feature = select(form,[['',en?'All facilities':'모든 편의시설'],...items]);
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
    }
  }
  function filter() {
    matches = findMuseums(rows,{query:query.value,district:district.value,theme:theme.value,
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
  const province = select(bar,provinces.map(([key,label])=>[key,en?label:key]));
  province.setAttribute('aria-label',tr('모든 지역'));
  province.value = nearestProvince(options.cities,options.position,cd?.core?.cityAt);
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
      renderProvince(content,dialog,rows,options,en);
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
