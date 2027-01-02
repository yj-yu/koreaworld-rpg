import { readInvite, invite } from './floor-draft.js';
import { element, button } from '../directory-controls.js';

const key = 'koop.shadow.floorbook.v1';
const limit = 16;
function valid(record) {
  if (!record || typeof record.assisted !== 'boolean') return null;
  const result = readInvite(record.code);
  if (!result) return null;
  const { plan, example } = result;
  return {
    id: plan.width + '/' + plan.map, width: plan.width, height: plan.height, turns: example.turns,
    assisted: record.assisted, code: invite(plan, example.path),
  };
}

export function floorAlbum(storage) {
  const works = new Map();
  let raw, sessionOnly = !storage, conflict = false;
  if (storage) {
    try {
      raw = storage.getItem(key);
      if (raw !== null) {
        if (typeof raw !== 'string' || raw.length > 6000) throw Error();
        const list = JSON.parse(raw);
        if (!Array.isArray(list) || list.length > limit) throw Error();
        for (const item of list) {
          const row = valid(item);
          if (!row || works.has(row.id)) throw Error();
          works.set(row.id, row);
        }
      }
    } catch {
      sessionOnly = true;
      conflict = true;
    }
  }
  function save() {
    if (sessionOnly) return;
    try {
      if (storage.getItem(key) !== raw) {
        sessionOnly = conflict = true;
        return;
      }
      const next = JSON.stringify([...works.values()].map(({ code, assisted }) => ({ code, assisted })));
      storage.setItem(key, next);
      raw = next;
    } catch { sessionOnly = true; }
  }
  return {
    list: () => [...works.values()].reverse().map(item => ({ ...item })),
    get sessionOnly() { return sessionOnly; },
    get conflict() { return conflict; },
    remove(id) {
      if (works.delete(id)) save();
    },
    record(code, assisted) {
      const row = valid({ code, assisted });
      if (!row) return false;
      const old = works.get(row.id);
      if (old && ((!old.assisted && assisted) ||
          (old.assisted === assisted && old.turns <= row.turns))) return false;
      works.delete(row.id);
      works.set(row.id, row);
      if (works.size > limit) works.delete(works.keys().next().value);
      save();
      return true;
    },
  };
}

export function showFloors(parent, t, archive, open) {
  const root = element('details', parent, null, 'st-floorbook');
  const title = element('summary', root);
  element('small', root, t('최근 완주한 도면 16장을 보관합니다. 도움 없이 끝낸 기록, 같은 조건에서는 적게 꺾은 기록이 우선입니다.',
    'Keeps up to 16 layouts. Unassisted runs take priority, then fewer turns.'));
  const notice = element('output', root);
  const list = element('div', root, null, 'st-deck');
  function refresh() {
    list.replaceChildren();
    const rows = archive.list();
    title.textContent = t('전시장 도면첩 ', 'Gallery portfolio ') + rows.length + '/16';
    notice.textContent = archive.conflict ?
      t('기존 도면첩을 보호하려고 이번 변경은 창을 닫기 전까지만 유지합니다.', 'The stored portfolio changed or is unreadable. Changes stay in this window.') :
      archive.sessionOnly ? t('현재 창에서만 보관합니다.', 'Kept only in this window.') : '';
    rows.forEach((item, index) => {
      const card = element('div', list, null, 'st-record');
      element('strong', card, (index + 1) + '. ' + item.width + ' × ' + item.height +
        t(' / 회전 ', ' / Turns ') + item.turns + (item.assisted ? t(' / 도움 사용', ' / Assisted') : ''));
      const field = element('textarea', card);
      field.readOnly = true;
      field.value = item.code;
      field.setAttribute('aria-label', t('보관한 도면 ', 'Archived layout ') + (index + 1));
      field.onfocus = () => field.select();
      button(card, t('다시 걷기', 'Walk again'), () => open(item.code));
      const confirm = element('details', card);
      element('summary', confirm, t('도면첩에서 빼기', 'Remove from portfolio'));
      button(confirm, t('이 도면 삭제', 'Delete this layout'), () => {
        archive.remove(item.id);
        refresh();
      });
    });
  }
  refresh();
  return refresh;
}
