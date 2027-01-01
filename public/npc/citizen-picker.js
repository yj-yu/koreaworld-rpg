// Shared by the loading screen and the phone. Only the chosen area's roster
// is materialized. Native modal focus also keeps movement keys out of the game.
import { directory, matches } from './national-citizens.js';

const tr = s => window.__i18n?.on ? window.__i18n.en(s) : s;
const css = `
#citizen-picker{color-scheme:dark;width:min(430px,94vw);height:min(620px,92dvh);box-sizing:border-box;border:1px solid #ffffff30;border-radius:18px;background:#101827;color:#f8fafc;padding:14px;font:14px system-ui,sans-serif;box-shadow:0 20px 80px #0007}
#citizen-picker[open]{display:flex;flex-direction:column;gap:10px}
#citizen-picker::backdrop{background:#050b17a8}
#citizen-picker header,#citizen-picker footer,#citizen-picker .filters{display:flex;align-items:center;gap:8px;justify-content:space-between}
#citizen-picker :is(button,input,select){box-sizing:border-box;font:inherit;color:inherit;min-height:38px;background:#1e2b40;border:1px solid #ffffff21;border-radius:10px;padding:7px 10px;min-width:0}
#citizen-picker select{flex:1}#citizen-picker select+select{flex:2}
#citizen-picker button{cursor:pointer}#citizen-picker button:disabled{opacity:.4;cursor:default}
#citizen-picker button:enabled:hover,#citizen-picker :focus-visible{border-color:#75cdfb;background:#223853}
#citizen-picker .results{overflow:auto;overscroll-behavior:contain;min-height:0;flex:1}
#citizen-picker .results button{width:100%;display:grid;grid-template-columns:1fr auto;align-items:center;gap:3px 8px;text-align:left;margin:0 0 6px;padding:10px}
#citizen-picker small{color:#bdcce1;font-size:12px;overflow-wrap:anywhere}
#citizen-picker .results span{grid-row:1/3;grid-column:2;color:#8edbff;font-weight:600;font-size:12px}
#citizen-picker footer{font-size:12px;font-variant-numeric:tabular-nums}
#citizen-picker footer button{min-width:40px}
@media(max-width:500px) and (min-height:431px){
  #citizen-picker:lang(en){padding:10px;max-width:96vw}
  #citizen-picker:lang(en) .filters{display:grid;grid-template-columns:minmax(0,1fr)}
}
@media(max-height:430px){#citizen-picker{padding:8px;gap:5px!important}#citizen-picker :is(button,input,select){min-height:32px;padding:5px 8px}}
`;

export async function pickCitizen(choose, current) {
  const D = document;
  if (D.getElementById('citizen-picker')) return;
  const modal = D.createElement('dialog');
  modal.id = 'citizen-picker';
  modal.setAttribute('aria-labelledby','citizen-title');
  modal.innerHTML = `<style>${css}</style><header><b id="citizen-title">오늘 누구에게 깃들까요?</b><button type="button">닫기</button></header>
    <div class="filters"><select aria-label="전국"></select><select aria-label="동네 시민"></select></div>
    <input type="search" placeholder="이름, 직업, 동네, 나이 (예: 30대)" aria-label="검색">
    <div class="results">불러오는 중...</div>
    <footer><button disabled>‹</button><small>모형 추정</small><output></output><button disabled>›</button></footer>`;
  const [province, district] = modal.querySelectorAll('select');
  const [close, prev, next] = modal.querySelectorAll('button');
  const search = modal.querySelector('input'), out = modal.querySelector('output'), results = modal.querySelector('.results');
  close.onclick = () => modal.close();
  modal.onclose = () => modal.remove();
  modal.onkeydown = e => e.stopPropagation();
  D.body.append(modal);
  modal.showModal();
  let data;
  const failure = () => { results.textContent = '선택한 시민의 일과를 불러오지 못했어요.'; };
  try { data = await directory(); } catch { failure(); return; }
  if (!modal.open) return;
  const { regions } = data, pageSize = 12;
  let page = 0, people = [], filtered = [], busy = false;
  function paint() {
    const from = page * pageSize, rows = filtered.slice(from, from + pageSize);
    results.replaceChildren();
    if (!rows.length) results.textContent = '찾는 시민이 없습니다';
    for (const n of rows) {
      const b = D.createElement('button');
      b.type = 'button';
      b.innerHTML = '<b></b><small></small><span>깃들기</span>';
      b.firstChild.textContent = tr(n.displayName) + ', ' + n.age;
      b.children[1].textContent = [n.districtShort, n.occupation, n.uuid.startsWith('national:') && n.hobbies_and_interests].filter(Boolean).map(tr).join(', ');
      if (n.uuid === current) { b.disabled = true; b.lastChild.textContent = '✓'; }
      b.onclick = async () => {
        if (busy) return;
        busy = true;
        modal.oncancel = e => e.preventDefault();
        for (const el of modal.querySelectorAll('button,input,select')) el.disabled = true;
        b.lastChild.textContent = '…';
        try { await choose(n, data.spawn(n)); modal.close(); }
        catch (error) {
          console.warn('[citizen]', error);
          modal.oncancel = null; close.disabled = false;
          failure();
        }
      };
      results.append(b);
    }
    results.scrollTop = 0;
    out.textContent = (rows.length ? from + 1 : 0) + '-' + (from + rows.length) + ' / ' + filtered.length;
    prev.disabled = page === 0; next.disabled = from + rows.length >= filtered.length;
  }
  function filter() {
    page = 0;
    filtered = people.filter(n => matches(n, search.value, tr));
    paint();
  }
  function changeArea() {
    people = data.list(regions.find(r => r.key === district.value));
    search.value = ''; filter();
  }
  function changeProvince() {
    district.replaceChildren();
    for (const r of regions.filter(r => r.sido === province.value))
      district.add(new Option(tr(r.district || '전체'), r.key));
    changeArea();
  }
  for (const s of new Set(regions.map(r => r.sido))) province.add(new Option(tr(s),s));
  province.onchange = changeProvince; district.onchange = changeArea; search.oninput = filter;
  prev.onclick = () => { page--; paint(); };
  next.onclick = () => { page++; paint(); };
  changeProvince();
}
