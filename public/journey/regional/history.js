import { readLog, nearby, activities } from './log.js';
import { destination } from './plan.js';

const labels = ['산지 배송', '섬 도착', '코스 기록'];

function dateOf(at) {
  return new Date(at + 9 * 3600000).toISOString().slice(0, 10);
}

export function mount(root, ctx) {
  let version = 0, dispose, showingPlan = !!ctx.intent?.plan;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.style.cssText = 'width:100%;padding:10px;min-height:44px;border:0;border-radius:12px;font:inherit;font-weight:700;background:var(--field);color:#99ecd2;cursor:pointer;margin:2px 0 12px';
  const body = document.createElement('div');
  root.append(toggle, body);
  function clear() {
    version++;
    dispose?.();
    dispose = null;
    body.replaceChildren();
  }
  async function draw() {
    clear();
    const request = version;
    toggle.textContent = ctx.t(showingPlan ? '방문 기록 보기' : '내 일정');
    if (!showingPlan) return showLog(body, ctx);
    body.textContent = ctx.t('불러오는 중');
    try {
      const planner = await import('./planner.js');
      if (version === request) dispose = planner.mount(body, ctx);
    } catch {
      if (version === request) body.textContent = ctx.t('여행 정보를 불러오지 못했어요.');
    }
  }
  toggle.onclick = () => { showingPlan = !showingPlan; draw(); };
  draw();
  return clear;
}

function showLog(root, ctx) {
  const { t } = ctx;
  const entries = readLog(ctx.active());
  const el = (tag, text, css) => {
    const node = document.createElement(tag);
    node.textContent = text;
    if (css) node.style.cssText = css;
    return node;
  };
  if (!entries?.length) {
    root.append(el('p', t(entries
      ? '화물을 배달하거나 섬에 도착하거나 코스를 걸으면 여기에 발자취가 남아요.'
      : '이 캐릭터의 여행 기록을 읽을 수 없어요.')));
    return;
  }
  const muted = 'font-size:12px;color:var(--dim)';
  const near = nearby(entries, ctx.position());
  const filter = el('button', '', 'border:none;background:var(--field);color:var(--ink);border-radius:12px;min-height:44px;padding:10px;font:inherit;cursor:pointer');
  const list = el('div', '');
  let local = false;
  function draw() {
    filter.textContent = t(local ? '최신순으로 모두 보기' : '반경 25km 안에서 가까운 순');
    filter.setAttribute('aria-pressed', String(local));
    list.replaceChildren();
    const rows = local ? near : entries.map(row => ({ row }));
    if (!rows.length) list.append(el('p', t('근처에는 아직 기록이 없어요.')));
    for (const { row, metres } of rows) {
      const summary = el('div', '', 'flex:1;min-width:0');
      const kind = labels[activities.indexOf(row.kind)];
      const intent = row.key && destination(row.kind, row.key);
      const match = row.kind === 'trails' && row.name.match(/^(.*)( \d+-\d+)$/);
      const name = match ? t(match[1]) + match[2] : t(row.name);
      const title = el(intent ? 'button' : 'strong', name);
      if (intent) {
        title.style.cssText = 'border:0;background:none;color:#99ecd2;text-align:left;padding:0;min-height:44px;font:inherit;font-weight:700;cursor:pointer';
        title.textContent += ' ›';
        title.onclick = () => ctx.openSection(row.kind, intent);
      }
      summary.append(title, el('div', t(kind) + ' / ' + dateOf(row.at), muted));
      if (local) summary.append(el('small', metres < 1000 ? metres + ' m' : (metres / 1000).toFixed(1) + ' km', muted));
      const line = el('div', '', 'display:flex;align-items:center;gap:6px;padding:12px 0;border-bottom:1px solid var(--line)');
      line.append(summary);
      if (row.lat != null) {
        const button = el('button', t('길 안내'), 'background:var(--surface);color:#99ecd2;border:none;border-radius:12px;padding:8px;min-height:44px;max-width:38%;cursor:pointer');
        button.setAttribute('aria-label', name + ' ' + t('길 안내'));
        button.onclick = () => ctx.navigate(row.lat, row.lon, name);
        line.append(button);
      }
      list.append(line);
    }
  }
  filter.onclick = () => { local = !local; draw(); };
  root.append(el('p', t('최근 48곳의 마지막 방문일을 한국 날짜로 표시해요.'), muted), filter, list);
  draw();
}
