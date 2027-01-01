import { element, select } from '../../directory-controls.js';
import { district, clock } from './district.js';
import { trace } from './round.js';
import { chart } from './chart.js';

// Rebuild each route at its real point of departure. Later sales and
// weather would otherwise change the displayed cargo and open markets.
export function record(root, t) {
  const archive = element('details', root, null, 'kc-trade-past');
  element('summary', archive, t('교역 장부와 이동 경로', 'Trade ledger and routes'));
  const choose = select(archive, [['', t('거래한 날', 'Trading day')]]);
  const details = element('p', archive);
  const scene = element('canvas', archive);
  scene.setAttribute('role', 'img');
  const slider = element('input', archive);
  slider.type = 'range';
  slider.min = '0';
  slider.disabled = true;
  slider.setAttribute('aria-label', t('교역 경로 되짚기', 'Replay trade route'));
  const info = element('output', archive);
  const stations = element('div', archive, null, 'kc-merchant-stamps');
  let history, plan, text, words, map, run;
  function scrub() {
    const at = Number(slider.value);
    const state = run.frames[at];
    const label = at ? words.event(run.events[at - 1], state) : words.place(0) + ' / ' + clock(0);
    info.textContent = at + '/' + run.events.length + ' / ' + label;
    scene.setAttribute('aria-label', info.textContent);
    chart(scene, map, run.frames.slice(0, at + 1), state.at);
  }
  function inspect() {
    if (!history || archive.hidden || !archive.open) return;
    const index = Number(choose.value);
    const { trade } = history.reports[index];
    map = district(plan, history.frames[index]);
    run = trace(map, trade.cargo, trade.path);
    details.textContent = trade.cargo.map(words.item).join(' → ') + ' / ' + words.goods(trade.gains);
    slider.max = String(trade.path.length);
    slider.value = slider.max;
    slider.disabled = false;
    scrub();
  }
  choose.onchange = inspect;
  archive.ontoggle = () => {
    if (archive.open) inspect();
    else slider.disabled = true;
  };
  slider.oninput = scrub;
  return (log, captions, names) => {
    history = log.current().past;
    slider.disabled = true;
    plan = log.plan;
    text = captions;
    words = names;
    archive.hidden = !history.state.trades.length;
    choose.replaceChildren();
    stations.replaceChildren();
    if (archive.hidden) return;
    const stamps = Array(9).fill(0);
    history.reports.forEach(({ trade }, i) => {
      if (!trade) return;
      const title = text.date(trade.month) + ' / ' + (trade.shift + 1) + ' / ' + clock(trade.time);
      element('option', choose, title).value = i;
      for (let id = 1; id < stamps.length; id++) if (trade.mask & (1 << id)) stamps[id]++;
    });
    choose.selectedIndex = choose.options.length - 1;
    for (let i = 1; i < stamps.length; i++) {
      element('span', stations, words.place(i) + ' ×' + stamps[i], stamps[i] ? 'kc-awarded' : '');
    }
    inspect();
  };
}
