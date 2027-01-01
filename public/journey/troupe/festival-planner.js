import { festivals, roles } from './festival-stories.js';
import { critique, cuttingGuide } from './festival-cut.js';
import { element, button } from '../directory-controls.js';
import { label } from './ledger.js';
import { lookup } from './venues.js';

// Some cuts match the story but cannot show enough towns. Instead
// of throwing away all edits, find the longest prefix that still
// permits a finished film. Never automatically apply a suggestion.
export function rescueCut(call, clips, chosen) {
  const review = critique(call, clips, chosen);
  if (review.error) return null;
  for (let n = chosen.length; n >= 0; n--) {
    const result = cuttingGuide(call, clips, chosen.slice(0, n));
    if (!result.best && result.limited) return { limited: true };
    if (!result.best && n) continue;
    const selection = result.best?.rows.map(row => row.index) || result.longest;
    return { ...result, selection, preserved: n, remove: chosen.length - n };
  }
  return null;
}

export function compareCuts(call, clips, chosen) {
  const report = critique(call, clips, chosen);
  if (!report.complete) return [];
  const changes = [];
  for (let slot = 0; slot < chosen.length; slot++) {
    const left = chosen[slot - 1] ?? -1;
    const right = chosen[slot + 1] ?? clips.length;
    for (let index = left + 1; index < right; index++) {
      if (index === chosen[slot]) continue;
      const replacement = chosen.slice();
      replacement[slot] = index;
      const other = critique(call, clips, replacement);
      if (!other.complete) continue;
      changes.push({
        slot, index, replacement,
        stars: other.stars - report.stars,
        guests: other.guests - report.guests,
        span: other.span - report.span,
        award: other.award !== report.award,
      });
    }
  }
  return changes.sort((a, b) => b.stars - a.stars || b.guests - a.guests || a.span - b.span);
}

export function opportunities(clips) {
  return festivals.map(call => {
    const result = cuttingGuide(call, clips);
    return {
      call, stars: result.best?.stars || 0,
      ready: Boolean(result.best), checked: result.checked, limited: result.limited,
      filled: result.best ? call.parts.length : result.longest.length,
    };
  }).sort((a, b) => b.stars - a.stars || b.filled / b.call.parts.length - a.filled / a.call.parts.length);
}

export function shotTitle(t, clip) {
  return t('순회일 ', 'Day ') + clip.row.day + ' / ' + t(...lookup.get(clip.town).city) + ' / ' + label(t, clip.row);
}

export function festivalPlanner(parent, t, edit, pick, redraw) {
  const root = element('details', parent, null, 'st-festival-plan');
  element('summary', root, t('편집 조언과 다른 초청작 찾기', 'Editing advice and other invitations'));
  const tools = element('div', root, null, 'st-tools');
  button(tools, t('현재 선택부터 이어 보기', 'Keep my first scenes'), () => advise(false));
  button(tools, t('전체에서 추천받기', 'Recommend from all days'), () => advise(true));
  const help = element('div', root, null, 'st-record');
  const others = element('div', root, null, 'st-deck st-invites');
  const changes = element('div', root, null, 'st-record');
  function advise(all) {
    const doc = edit();
    const result = rescueCut(doc.call, doc.clips, all ? [] : doc.chosen);
    help.replaceChildren();
    if (result.limited) element('small', help, t('탐색 범위 안에서만 비교했습니다.', 'Results cover only the searched cuts.'));
    if (!result.selection) return;
    if (result.remove) element('strong', help, t('뒤에서 뺄 장면 ', 'Trim from the end ') + result.remove);
    if (result.best) {
      element('strong', help, '★'.repeat(result.best.stars) + t(' / 가능한 편집 ', ' / Possible cuts ') + result.found);
      element('span', help, t('장면별 관객 합계 ', 'Guests across scenes ') + result.best.guests +
        t(' / 최종 기간 ', ' / Final span ') + result.best.span);
    } else {
      const part = doc.call.parts[result.selection.length];
      element('p', help, t('완성할 수 있는 조합을 찾지 못했습니다. 다음에 필요한 장면 ', 'No finished cut found. Look for ') + t(...roles[part]));
    }
    result.selection.forEach(index => element('span', help, shotTitle(t, doc.clips[index])));
    if (result.selection.length && result.selection.join() !== doc.chosen.join()) {
      button(help, t('추천 순서로 교체', 'Use suggested order'), () => {
        doc.set(result.selection);
        redraw();
      });
    }
  }
  function refresh() {
    help.replaceChildren();
    if (!root.open) return;
    const doc = edit();
    others.replaceChildren();
    changes.replaceChildren();
    for (const other of opportunities(doc.clips)) {
      if (other.call === doc.call) continue;
      const name = t(...other.call.title) + ' / ' + (other.ready ? '★'.repeat(other.stars) :
        other.filled + '/' + other.call.parts.length + (other.limited ? ' …' : ''));
      button(others, name, () => pick(other.call.id));
    }
    if (!doc.report.complete) return;
    const list = compareCuts(doc.call, doc.clips, doc.chosen);
    element('small', changes, list.length ?
      t('한 장면을 바꿨을 때의 변화입니다. 기간은 짧을수록 유리합니다.',
        'Changes from replacing one scene. Shorter spans are better.') :
      t('한 장면만 바꿀 수 있는 다른 조합이 없습니다.', 'No valid single-scene swaps.'));
    const delta = value => (value > 0 ? '+' : '') + value;
    for (const row of list) {
      const card = element('div', changes, null, 'st-record');
      element('small', card, '★ ' + delta(row.stars) + t(' / 관객 ', ' / Guests ') +
        delta(row.guests) + t(' / 기간 ', ' / Days ') + delta(row.span));
      button(card, (row.slot + 1) + ' → ' + shotTitle(t, doc.clips[row.index]), () => {
        doc.replace(row.slot, row.index);
        redraw();
      });
    }
  }
  root.ontoggle = refresh;
  return refresh;
}
