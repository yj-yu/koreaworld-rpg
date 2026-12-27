// 공공도서관 카드: 책 빌리기, 돌려주기, 반납일 미루기, 반납 알림. 규칙은 lib/library-rules.js, 기록은 lib/book-loans.js
import { requestBook, extend, giveBack, loansOf, newNotices, place } from '../lib/book-loans.js';
import { LOAN, canExtend, lateDays } from '../lib/library-rules.js';
import { dayLabel, gameDay } from '../lib/game-day.js';
export const BORROW = '책 빌리기 (무료)';
const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
// 한 문장 안이라 영어 이름 뒤의 한국어 괄호는 뺀다 (남겨 두면 괄호 안이 로마자로 한 번 더 바뀐다)
const nameOf = s => globalThis.__i18n?.on ? globalThis.__i18n.name(s, 'shop').replace(/\s*\([^()]*[가-힣][^()]*\)$/, '') : s;
/** who(): 시민 id, say(글): 알림, T: 문구 */
export function createLibraryDesk({ who, say, T, isOpen, showShop }) {
  const fill = (key, o) => tr(T[key]).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
  const here = c => loansOf(who()).loans.filter(r => r[0] === place(c.name));
  // Each button belongs to the person who opened this card. Returning
  // true closes stale cards without applying an action to the next reader.
  const forReader = action => {
    const id = who();
    return () => {
      if (who() === id) return action(id);
      say(tr('시민이 바뀌었어요. 도서관 카드를 다시 열어 주세요.'));
      return true;
    };
  };
  const unsaved = () => { say(tr('❌ 저장 실패. 남은 공간과 권한을 확인하세요')); return false; };
  /** 빌린 책이 있을 때만 보이는 줄. 문을 닫은 날에도 반납함에는 넣을 수 있다 (닫은 동안 넣은 책도 넣은 날 돌려준 것으로 본다, 단순화) */
  const returnRow = (c, box) => {
    const name = c.name, n = here(c).reduce((a, r) => a + r[1], 0);
    return n ? [[fill(box ? 'libBox' : 'libReturn', { n }), null, forReader(id => {
      const r = giveBack(id, name); if (!r) return unsaved();
      say(r.late ? fill('libLateBack', { n: r.n, k: r.late, d: dayLabel(r.stop) }) : fill('libBack', { n: r.n }));
      return true;
    })]] : [];
  };
  return {
    returnRow,
    /** 카드 위쪽: 어느 도서관 책이든 빌린 책과 정지 */
    lines() {
      const today = gameDay(), { loans, stop } = loansOf(who());
      return [...loans.map(([s, n, due]) => {
        const k = lateDays(due, today);
        return fill(k ? 'libLate' : 'libLoan', { s: nameOf(s), n, d: dayLabel(due), k });
      }), ...(stop ? [fill('libStop', { d: dayLabel(stop) })] : [])];
    },
    /** 메뉴의 책 빌리기를 기록하는 줄로 바꾸고 돌려주기와 미루기를 잇는다 */
    rows(c, rows) {
      // Borrowing is a free change to the loan ledger. Only the separate
      // reading-room action should apply the game's reading effect.
      const site = { ...c }, branch = site.name;
      // A card may stay open past closing. The return box is always available.
      const staffed = fn => forReader(id => isOpen('lib', site) ? fn(id) : showShop(site));
      const out = rows.map(row => {
        const [name, price, run, ...rest] = row;
        if (name !== BORROW || price !== 0) return [name, price, staffed(() => run()), ...rest];
        return [name, price, staffed(id => {
          const result = requestBook(id, branch);
          if (!result) return unsaved();
          const { why, stop, due } = result;
          if (why) { say(fill('libNo_' + why, { n: why === 'each' ? LOAN.EACH : LOAN.TOTAL, d: dayLabel(stop || gameDay()) })); return false; }
          say(fill('libGot', { d: dayLabel(due) }));
          return true;
        })];
      });
      out.push(...returnRow(c));
      const all = loansOf(who()).loans;
      if (here(c).some(r => canExtend(all, r, gameDay()))) out.push([fill('libMore', { n: LOAN.MORE }), null, staffed(id => {
        const due = extend(id, branch); if (!due) return unsaved();
        say(fill('libMoreOk', { d: dayLabel(due) })); return true;
      })]);
      return out;
    },
    /** 이따금 부른다: 반납일 하루 전과 연체된 뒤에 한 번씩 */
    tick() {
      for (const [s, n, due, , step] of newNotices(who())) say(fill(step === 2 ? 'libLateTell' : 'libSoon', { s: nameOf(s), n, d: dayLabel(due) }));
    },
  };
}
