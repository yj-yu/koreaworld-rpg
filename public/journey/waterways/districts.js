import { button, element, tr } from '../directory-controls.js';
import { measurements } from './catalog.js';

const place = name => name.split(' ').map(part => window.__i18n?.place(part) || part).join(' ');
const number = n => n.toLocaleString('en-US',{ maximumFractionDigits:2 });

function describe(panel,row) {
  const { basin, benefit, capacity } = measurements(row);
  const line = (key,value) => {
    const bar = element('div',panel,null,'md-bar');
    element('span',bar,key);
    element('b',bar,value);
  };
  line(tr('수원 구분'),row[1] === 'M' ? tr('주수원공') : tr('보조수원공'));
  line(tr('유효저수량'),number(capacity)+' m³');
  line(tr('유역면적'),number(basin)+' ha');
  line(tr('수혜면적'),number(benefit)+' ha');
}

const loadBoard = () => import(new URL('./board.js',import.meta.url).href);

export function showDistricts({ district, controls, game, status, dialog, field, valid },groups,load = loadBoard) {
  const note = status.textContent;
  const areas = groups.map(([name,rows],i) => [String(i),place(name)+' ('+rows.length+')']);
  const county = field(district,tr('시군구와 시설 수'),areas);
  const body = element('div',district);
  function change() {
    if (!valid() || !district.contains(county) || controls.hidden) return;
    const [area,rows] = groups[county.selectedIndex];
    body.replaceChildren();
    // The source contains homonymous facilities even within one district.
    // An ordinal identifies a row in this view without exposing address codes.
    const facilities = rows.map(([name],i) => [String(i),(i+1)+'. '+place(name)]);
    const picker = field(body,tr('시설명'),facilities);
    const card = element('article',body);
    const open = button(body,tr('물길 잇기'),play);
    open.className = 'cw-open';
    const primary = rows.filter(row => row[1] === 'M').length;
    element('small',body,place(area)+' / '+tr('주수원공')+' '+primary+' / '+tr('보조수원공')+' '+(rows.length-primary));
    const shown = () => valid() && body.contains(picker) && !controls.hidden;
    // Returning to the same facility must not revive an earlier play request.
    let selection = 0;
    function select() {
      if (!shown()) return;
      selection++;
      if (status.textContent !== note) status.textContent = note;
      card.replaceChildren();
      describe(card,rows[picker.selectedIndex]);
      open.disabled = false;
    }
    async function play() {
      if (!shown() || open.disabled) return;
      const row = rows[picker.selectedIndex];
      const attempt = selection;
      const owns = () => attempt === selection && valid() && body.contains(open);
      open.disabled = true;
      try {
        const { showBoard } = await load();
        if (attempt !== selection || !shown() || row !== rows[picker.selectedIndex]) return;
        const scroll = dialog.scrollTop;
        controls.hidden = true;
        status.textContent = place(area)+' / '+place(row[0]);
        const holder = element('div',game);
        const active = () => valid() && game.contains(holder);
        showBoard(holder,area,row,active,() => {
          if (!active()) return;
          game.replaceChildren();
          status.textContent = note;
          controls.hidden = false;
          dialog.scrollTop = scroll;
          open.focus({ preventScroll:true });
        });
        dialog.scrollTop = 0;
        holder.querySelector('button:enabled')?.focus({ preventScroll:true });
      } catch {
        if (!owns()) return;
        game.replaceChildren();
        controls.hidden = false;
        status.textContent = tr('물길 퍼즐을 불러오지 못했습니다.');
      } finally {
        if (owns()) open.disabled = false;
      }
    }
    picker.onchange = select;
    select();
  }
  county.onchange = change;
  change();
}
