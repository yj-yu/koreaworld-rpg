// Run inside Chromium. Compare the rendered controls with independent limits
// so that shrinking both a CSS variable and its consumers still gets reported.
export function measureDesign(touch) {
  const warnings = new Set();
  const css = getComputedStyle(document.body);
  const tokens = {
    'control-size': touch ? 44 : 36, 'primary-size': touch ? 44 : 40,
    'panel-title': touch ? 18 : 20, 'task-title': touch ? 15 : 16,
    'control-type': 14, 'body-type': 14, 'detail-type': 12, 'control-gap': 6,
  };
  for (const [key, px] of Object.entries(tokens)) {
    const actual = css.getPropertyValue('--' + key).trim();
    if (actual !== px + 'px') warnings.add('--' + key + ' expected ' + px + 'px, got ' + (actual || 'unset'));
  }
  for (const [key, color] of Object.entries({ 'task-text': '#f6f9fd', 'task-soft': '#bfcee1', 'task-accent': '#ffdc8e', 'task-sky': '#a8deff' })) {
    if (css.getPropertyValue('--' + key).trim().toLowerCase() !== color) warnings.add('--' + key + ' expected ' + color);
  }

  const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && el.getClientRects().length;
  const name = el => el.id ? '#' + el.id : el.localName + (el.classList.length ? '.' + el.classList[0] : '');
  const label = el => {
    const scope = el.parentElement?.closest('[id]');
    return (scope ? '#' + scope.id + ' ' : '') + name(el);
  };
  // Audit the frontmost surface only. A page can keep the world and closed
  // panels mounted underneath a full-screen menu or the native introduction.
  const dialog = document.querySelector('dialog[open]');
  const groups = new Map(), targets = new Set();
  for (const el of document.querySelectorAll('button, summary, [role=button], [role=tab], input, select, a[href], .mb-act-btn')) {
    if ((dialog && !dialog.contains(el)) || el.disabled || !visible(el)) continue;
    const linked = el.matches('input[type=checkbox],input[type=radio]') && el.labels?.[0];
    const target = linked && visible(linked) ? linked : el;
    if (targets.has(target)) continue;
    const r = target.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom <= 0 || r.right <= 0 || r.left >= innerWidth || r.top >= innerHeight) continue;
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (!target.contains(hit) && !el.contains(hit)) continue;
    targets.add(target);
    const primary = target.matches('.ui-b.pri,#koop-me .y,.qh-primary,[data-primary]');
    const min = tokens['control-size'];
    const h = target.matches('.ui-group > summary') ? 48 : primary ? tokens['primary-size'] : min;
    // A small visible handle can have a larger pointer area via ::before.
    // Count only contiguous pixels which route to the same control.
    const extent = (axis, length, limit) => {
      if (length >= limit - .5 || !['::before', '::after'].some(p => getComputedStyle(target, p).position === 'absolute')) return length;
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
      for (const sign of [-1, 1]) {
        for (let d = axis === 'x' ? r.width / 2 : r.height / 2; length < limit - .5; d++) {
          const px = sign * (d + (sign < 0 ? 1 : 0));
          if (!target.contains(document.elementFromPoint(cx + (axis === 'x' ? px : 0), cy + (axis === 'y' ? px : 0)))) break;
          length++;
        }
      }
      return length;
    };
    const width = extent('x', r.width, min), height = extent('y', r.height, h);
    if (width < min - .5 || height < h - .5)
      warnings.add(label(target) + ' target ' + Math.round(width) + 'x' + Math.round(height) + ', minimum ' + min + 'x' + h);
    const size = parseFloat(getComputedStyle(target).fontSize);
    if (size > 0 && size < 14 && /[가-힣a-z]{2}/i.test(target.innerText))
      warnings.add(label(target) + ' button font ' + size + 'px below 14px');
    const group = target.parentElement;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push({ target, r });
  }
  // Evaluate actual adjacent hit regions, including wrapping rows.
  for (const row of groups.values()) {
    for (let i = 0; i < row.length; i++) for (let j = 0; j < i; j++) {
      const { r: a, target } = row[i], b = row[j].r;
      const dx = Math.max(b.left - a.right, a.left - b.right);
      const dy = Math.max(b.top - a.bottom, a.top - b.bottom);
      if (Math.min(dx, dy) < 0 && Math.max(dx, dy) < 5.5)
        warnings.add(label(target) + ' adjacent gap below 6px');
    }
  }
  for (const [selector, min] of [['.world-head strong', tokens['panel-title']], ['#god-q p,.qz-q', tokens['task-title']],
    ['#god-me-peek small,#god-q small,.qz-k', 12], ['.ui-body p,#koop-me p', 14]]) {
    for (const el of document.querySelectorAll(selector)) {
      if (visible(el) && parseFloat(getComputedStyle(el).fontSize) < min) warnings.add(label(el) + ' font below ' + min + 'px');
    }
  }
  for (const panel of document.querySelectorAll('#god-q,#god-me-peek,#city-quiz,#koop-mot-hud')) {
    if (!visible(panel)) continue;
    const style = getComputedStyle(panel);
    if (style.borderRadius !== '14px') warnings.add(label(panel) + ' task panel radius should be 14px');
    if (['Top', 'Bottom', 'Left', 'Right'].some(side => parseFloat(style['padding' + side]) < 12))
      warnings.add(label(panel) + ' task panel padding below 12px');
  }
  for (const item of document.querySelectorAll('#keys-pop [data-cat],#keys-pop kbd')) {
    if (visible(item) && getComputedStyle(item).textShadow !== 'none') warnings.add(label(item) + ' unexpected shortcut shadow');
  }
  for (const btn of document.querySelectorAll('#ui-menu .ui-acts button')) {
    if (visible(btn) && !btn.matches('.ui-b,.ui-tile')) warnings.add(label(btn) + ' expected shared menu control');
  }
  return { count: targets.size, warnings: [...warnings] };
}

export async function auditDesign(page, tag, touch, result) {
  const { count, warnings } = await page.evaluate(measureDesign, touch);
  result.controls = (result.controls || 0) + count;
  result.design ??= [];
  for (const warning of warnings) {
    if (!result.design.some(item => item.warning === warning)) result.design.push({ tag, warning });
  }
}
