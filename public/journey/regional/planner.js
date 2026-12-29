import { planStore, maxStops, buildIndex, candidates, offset } from './plan.js';
import { overview, color } from './overview.js';
import { taskFor } from './progress.js';

const labels = { rural:'산지 장터', islands:'섬과 항구', trails:'여행 코스' };
const distanceText = d => !Number.isFinite(d) ? '' : d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km';
const dim = 'color:var(--dim);font-size:12px;line-height:1.5';
const field = 'box-sizing:border-box;width:100%;border:0;border-radius:10px;background:var(--field);color:var(--ink);padding:10px;font:inherit;min-height:44px';
const flex = 'display:flex;align-items:center;gap:6px;margin:6px 0';
function el(tag, text = '', css = '') {
  const node = document.createElement(tag);
  node.style.cssText = css;
  node.textContent = text;
  return node;
}
function button(label, action, primary = false) {
  const style = primary ? 'background:#99ecd2;color:#102236;' : '';
  const node = el('button', label, field + ';cursor:pointer;font-weight:650;' + style);
  node.type = 'button';
  node.onclick = action;
  return node;
}

export function mount(root, ctx) {
  const { t } = ctx;
  const actor = ctx.active();
  const store = planStore(actor);
  const request = new AbortController();
  const live = () => !request.signal.aborted && ctx.current() && ctx.active() === actor;
  let index, ids, unsubscribe, ranked, page = 0;
  const kind = el('select', '', field);
  kind.setAttribute('aria-label', t('종류'));
  for (const [value, name] of Object.entries({ '':'전체', ...labels })) {
    const option = el('option', t(name));
    option.value = value;
    kind.append(option);
  }
  const filter = el('input', '', field);
  filter.type = 'search';
  filter.placeholder = t('장소 검색');
  filter.setAttribute('aria-label', filter.placeholder);
  const filters = el('div', '', flex);
  filters.append(kind, filter);
  const bundle = el('div');
  let rows, expanded = false, picker;
  const browse = button(t('추천 일정 찾기'), async () => {
    if (!live() || ctx.progress.current) return;
    expanded = !expanded;
    if (expanded && !picker) {
      browse.disabled = true;
      try {
        const { createPicker } = await import('./outing-view.js');
        if (!live() || ctx.progress.current) return;
        picker = createPicker({
          ctx, index, rows, el, button, dim, flex, field, distanceText,
          append(batch) {
            if (!live() || ctx.progress.current || !expanded) return;
            if (!batch.every(id => index.has(id))) return;
            expanded = false;
            edit('append', batch);
          },
        });
      } catch {
        if (!live()) return;
        expanded = false;
        notice.textContent = t('여행 정보를 불러오지 못했어요.');
      } finally { browse.disabled = false; }
    }
    suggest();
  });
  const title = el('strong'), plan = el('div'), results = el('div');
  const notice = el('div', '', dim);
  notice.setAttribute('role', 'status');
  const hint = el('div', '', dim);
  const scroll = root.closest('.ph-c');
  const errors = {
    unavailable:'여행 기록을 저장하지 못했어요.',
    conflict:'다른 창에서 일정이 바뀌어 다시 불러왔어요.',
    full:'한 일정에 8곳까지 담을 수 있어요.',
  };

  function edit(action, id) {
    if (!live() || ctx.progress.current) return;
    const response = ctx.progress.canEdit() ? store.edit(action, id) : 'conflict';
    notice.textContent = response === 'saved' ? t('저장 완료') : t(errors[response] || '다시 시도');
    ids = store.read();
    if (!ids) {
      root.replaceChildren(el('p', t('이 캐릭터의 여행 기록을 읽을 수 없어요.')));
      return;
    }
    page = 0;
    drawPlan();
    suggest();
    if (scroll) scroll.scrollTop = 0;
  }

  let comparing;
  function drawPlan() {
    comparing?.abort();
    comparing = null;
    ranked = null;
    const stops = ids.map(id => index.get(id));
    const run = ctx.progress.current;
    const next = taskFor(run);
    filters.hidden = hint.hidden = results.hidden = !!run;
    title.textContent = t('내 일정') + '   ' + ids.length + ' / ' + maxStops;
    const pos = ctx.position();
    plan.replaceChildren(overview(stops, pos, t, run?.index));
    if (ids.length) {
      const commands = el('div', '', flex);
      function update(start) {
        if (!live()) return;
        const ok = start ? ctx.progress.start(stops) : ctx.progress.stop();
        notice.textContent = ok ? '' : t('일정 진행 상황을 저장하지 못했어요.');
      }
      if (run) {
        const count = run.index + ' / ' + ids.length;
        if (next) {
          const name = t(next.name) + next.suffix;
          plan.append(el('p', t('다음 목적지') + '   ' + count + '   ›   ' + name, 'color:#99ecd2;font-weight:700'));
          commands.append(button(t('이어서 진행'), () => ctx.openSection(next.kind, next.intent), true));
        } else {
          plan.append(el('p', '✓ ' + t('일정 완료') + '   ' + count, 'color:#99ecd2;font-weight:700'));
        }
        commands.append(button(t(next ? '진행 종료' : '일정 편집'), () => update(false)));
      } else if (stops.every(Boolean)) {
        commands.append(button(t('일정 시작'), () => update(true), true));
      }
      plan.append(commands);
      if (run && next) plan.append(el('div', t('산지는 화물 접수, 항구는 방문 확인, 코스는 완주할 때 차례로 기록돼요.'), dim));
    }
    if (!run && stops.length >= 4 && stops.every(Boolean)) {
      const preview = el('div');
      const compare = button(t('이동이 짧은 순서 찾기'), async () => {
        if (!live() || ctx.progress.current || compare.disabled) return;
        const check = comparing = new AbortController();
        const current = () => live() && comparing === check && !ctx.progress.current;
        compare.disabled = true;
        preview.replaceChildren(el('p', t('불러오는 중'), dim));
        try {
          const { shorter } = await import('./shorter.js');
          if (!current()) return;
          const option = await shorter(stops, rows, check.signal);
          if (!current()) return;
          if (!option) {
            preview.replaceChildren(el('p', t('두 끝점을 유지하면서 이동을 100m 이상 줄일 순서가 없어요.'), dim));
            return;
          }
          const heading = t('경유지 사이 직선거리') + '   ' + distanceText(option.before) +
            ' → ' + distanceText(option.after);
          const names = option.stops.map(s => t(s.name) + s.suffix).join(' → ');
          const accept = button(t('이 순서로 저장'), () => {
            if (current()) edit('reorder', option.stops.map(s => s.id));
          }, true);
          const cancel = button(t('취소'), () => {
            if (!current()) return;
            comparing = null;
            preview.replaceChildren();
            compare.disabled = false;
          });
          const actions = el('div', '', flex);
          actions.append(accept, cancel);
          preview.replaceChildren(el('strong', heading),
            el('p', names, dim + ';overflow-wrap:anywhere'),
            el('p', t('첫 장소와 마지막 장소는 그대로예요. 코스는 끝에서 다음 장소까지 재며 실제 통행 거리와 달라요.'), dim), actions);
        } catch {
          if (current()) preview.replaceChildren(el('p', t('여행 정보를 불러오지 못했어요.'), dim));
        } finally {
          if (current()) compare.disabled = false;
        }
      });
      preview.setAttribute('role', 'status');
      plan.append(compare, preview);
    }
    if (!ids.length) plan.append(el('p', t('가고 싶은 산지, 항구, 코스를 순서대로 담아 보세요.'), dim));
    ids.forEach((id, i) => {
      const stop = stops[i];
      const line = el('div', '', 'padding:10px 0 4px;border-bottom:1px solid var(--line)');
      const name = stop ? t(stop.name) + stop.suffix : t('현재 목록에 없는 장소');
      const finished = run && i < run.index;
      line.append(el('strong', (finished ? '✓ ' : '') + (i + 1) + '. ' + name));
      if (stop) {
        const previous = i ? stops[i - 1] : pos;
        const d = distanceText(offset(previous, stop)?.distance);
        line.append(el('div', t(labels[stop.kind]) + (d ? ' / ' + d : ''), dim + ';color:' + color(stop.kind)));
      }
      const controls = el('div', '', flex);
      if (stop) {
        const open = button(t('열기'), () => {
          if (!live()) return;
          const target = run && i === run.index ? next : taskFor({ stops, index:i });
          if (target) ctx.openSection(stop.kind, target.intent);
        }, !run && i === 0);
        controls.append(open, button(t('길 안내'), () => ctx.navigate(stop.lat, stop.lon, name)));
      }
      if (run) {
        if (i === run.index) line.append(controls);
        plan.append(line);
        return;
      }
      if (i) {
        const up = button('↑', () => edit('earlier', id));
        up.setAttribute('aria-label', t('앞으로 이동') + ' ' + name);
        up.style.width = '44px';
        up.style.flexShrink = 0;
        controls.append(up);
      }
      const remove = button(t('빼기'), () => edit('remove', id));
      remove.setAttribute('aria-label', t('빼기') + ' ' + name);
      controls.append(remove);
      line.append(controls);
      plan.append(line);
    });
  }

  function suggest() {
    if (ctx.progress.current) expanded = false;
    browse.hidden = !!ctx.progress.current || ids.length === maxStops;
    browse.textContent = t(expanded ? '장소별로 담기' : '추천 일정 찾기');
    browse.setAttribute('aria-expanded', String(expanded));
    filters.hidden = results.hidden = hint.hidden = expanded || !!ctx.progress.current;
    filters.style.display = filters.hidden ? 'none' : 'flex';
    bundle.replaceChildren();
    if (expanded && picker) {
      results.replaceChildren();
      picker(bundle, ids);
      return;
    }
    if (ctx.progress.current) {
      results.replaceChildren();
      return;
    }
    const origin = index.get(ids.at(-1));
    // Typing, changing category and paging leave the distance order intact.
    ranked ??= candidates(index.values(), ids, origin || ctx.position(), '', '', t);
    const needle = filter.value.trim().toLowerCase().replace(/\s/g, '');
    const items = ranked.filter(item => (!kind.value || item.point.kind === kind.value) && item.search.includes(needle));
    hint.textContent = t(origin ? '마지막 장소에서 가까운 순' : '현재 위치에서 가까운 순') + ' / ' + items.length;
    results.replaceChildren();
    for (const { point, name, distance } of items.slice(page * 5, page * 5 + 5)) {
      const row = el('div', '', flex + ';padding:4px 0;border-bottom:1px solid var(--line)');
      const label = el('div', name, 'flex:1;min-width:0;font-weight:650');
      label.append(el('div', t(labels[point.kind]) + '   ' + distanceText(distance), dim + ';color:' + color(point.kind)));
      const add = button(t('담기'), () => edit('add', point.id));
      add.style.width = 'auto';
      add.style.minWidth = '52px';
      add.setAttribute('aria-label', t('담기') + ' ' + name);
      row.append(label, add);
      results.append(row);
    }
    const pageCount = Math.ceil(items.length / 5);
    if (!pageCount) results.append(el('p', t('검색 결과가 없어요.'), dim));
    if (pageCount > 1) {
      const nav = el('div', '', flex);
      const prev = button(t('이전'), () => { page--; suggest(); });
      const next = button(t('다음'), () => { page++; suggest(); });
      prev.disabled = !page;
      next.disabled = page + 1 >= pageCount;
      nav.append(prev, el('span', (page + 1) + '/' + pageCount), next);
      results.append(nav);
    }
  }

  async function start() {
    root.textContent = t('불러오는 중');
    try {
      const [{ regions }, { piers }, { catalog }] = await Promise.all([
        import('../rural/places.js'), import('../islands/piers.js'), import('../trails/fetch.js'),
      ]);
      if (!live()) return;
      let stages = [];
      try {
        stages = await catalog(request.signal);
      } catch {
        if (!live()) return;
        notice.textContent = t('코스 목록을 받지 못했어요. 산지와 항구는 이용할 수 있어요.');
      }
      if (!live()) return;
      rows = stages;
      index = buildIndex(regions, piers, stages);
      ids = store.read();
      if (!ids) {
        root.textContent = t('이 캐릭터의 여행 기록을 읽을 수 없어요.');
        return;
      }
      filter.oninput = kind.onchange = () => { page = 0; suggest(); };
      root.replaceChildren(title, notice, plan, browse, bundle, filters, hint, results);
      unsubscribe = ctx.progress.subscribe(() => {
        if (!live()) return;
        ids = store.read() ?? ids;
        drawPlan();
        suggest();
      });
      drawPlan();
      suggest();
    } catch {
      if (live()) root.replaceChildren(t('여행 정보를 불러오지 못했어요.'), button(t('다시 시도'), start));
    }
  }
  start();
  return () => { unsubscribe?.(); comparing?.abort(); request.abort(); };
}
