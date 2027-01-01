// 우체국 창구와 우체통: 부친 뒤 언제 닿는지 알리고, 등기는 배달되면 알리고 조회할 수 있다. 요금과 날짜는 lib/post-rates.js
import { POST, dueDay, postKind } from '../lib/post-rates.js';
import { delivered, logMail, mailOf, newlyDelivered } from '../lib/mail-log.js';
import { dayLabel, gameDay } from '../lib/game-day.js';
const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
const nameOf = id => tr(POST.find(p => p.id === id).track);
/** who(): 시민 id, sido(): 시도, hour(): 게임 시각, say(글): 알림, pay(원, 글): 결제, T: 문구 */
export function createPostOffice({ who, sido, hour, say, pay, T }) {
  const fill = (key, o) => tr(T[key]).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
  const when = p => dueDay(p, { h: hour(), sido: sido() });
  return {
    /** 결제가 끝난 메뉴가 우편이면 접수한다 */
    sent(name) {
      const p = postKind(name); if (!p) return false;
      const due = when(p);
      if (p.track) logMail(who(), p.id, due);
      say(fill(p.track ? 'postTrack' : 'postSent', { d: dayLabel(due) }));
      return true;
    },
    /** 우체통: 우표 값을 내고 엽서를 넣는다 */
    async drop() { const p = POST.find(x => x.id === 'card'), d = dayLabel(when(p)); return pay(p.won, fill('post', { d })); },
    /** 창구 카드 위쪽에 보이는 최근 등기 세 건의 배달 조회 */
    lines() {
      const today = gameDay(), h = hour();
      return mailOf(who(), today).slice(0, 3).map(r => fill(delivered(r, today, h) ? 'postDone' : 'postWay', { s: nameOf(r[0]), d: dayLabel(r[1]) }));
    },
    /** 이따금 부른다: 배달된 등기가 있으면 한 번 알린다 */
    tick() { for (const r of newlyDelivered(who(), hour())) say(fill('postDone', { s: nameOf(r[0]), d: dayLabel(r[1]) })); },
  };
}
