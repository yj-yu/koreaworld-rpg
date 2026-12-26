// 공공도서관 카드: 책 빌리기, 돌려주기, 반납일 미루기, 반납 알림. 규칙은 lib/library-rules.js, 기록은 lib/book-loans.js
import { borrow, extend, giveBack, loansOf, newNotices, place } from '../lib/book-loans.js';
import { LOAN, canExtend, lateDays, whyNot } from '../lib/library-rules.js';
import { dayLabel, gameDay } from '../lib/game-day.js';
export const BORROW = '책 빌리기 (무료)';
const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
// 한 문장 안이라 영어 이름 뒤의 한국어 괄호는 뺀다 (남겨 두면 괄호 안이 로마자로 한 번 더 바뀐다)
const nameOf = s => globalThis.__i18n?.on ? globalThis.__i18n.name(s, 'shop').replace(/\s*\([^()]*[가-힣][^()]*\)$/, '') : s;
/** who(): 시민 id, say(글): 알림, T: 문구 */
export function createLibraryDesk({ who, say, T }) {
  const fill = (key, o) => tr(T[key]).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
  const here = c => loansOf(who()).loans.filter(r => r[0] === place(c.name));
  /** 빌린 책이 있을 때만 보이는 줄. 문을 닫은 날에도 반납함에는 넣을 수 있다 (닫은 동안 넣은 책도 넣은 날 돌려준 것으로 본다, 단순화) */
  const returnRow = (c, box) => {
    const n = here(c).reduce((a, r) => a + r[1], 0);
    return n ? [[fill(box ? 'libBox' : 'libReturn', { n }), null, () => {
      const r = giveBack(who(), c.name); if (!r) return false;
      say(r.late ? fill('libLateBack', { n: r.n, k: r.late, d: dayLabel(r.stop) }) : fill('libBack', { n: r.n }));
      return true;
    }]] : [];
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
      const out = rows.map(([name, price, run, ...rest]) => name !== BORROW ? [name, price, run, ...rest] : [name, price, async () => {
        const id = who(), why = whyNot(loansOf(id), place(c.name), gameDay());
        if (why) { say(fill('libNo_' + why, { n: why === 'each' ? LOAN.EACH : LOAN.TOTAL, d: dayLabel(loansOf(id).stop || gameDay()) })); return false; }
        if (await run() === false) return false;
        const due = who() === id && borrow(id, c.name);
        if (due) say(fill('libGot', { d: dayLabel(due) }));
        return true;
      }, ...rest]);
      out.push(...returnRow(c));
      const all = loansOf(who()).loans;
      if (here(c).some(r => canExtend(all, r, gameDay()))) out.push([fill('libMore', { n: LOAN.MORE }), null, () => {
        const due = extend(who(), c.name); if (!due) return false;
        say(fill('libMoreOk', { d: dayLabel(due) })); return true;
      }]);
      return out;
    },
    /** 이따금 부른다: 반납일 하루 전과 연체된 뒤에 한 번씩 */
    tick() {
      for (const [s, n, due, , step] of newNotices(who())) say(fill(step === 2 ? 'libLateTell' : 'libSoon', { s: nameOf(s), n, d: dayLabel(due) }));
    },
  };
}
