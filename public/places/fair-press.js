import { visitor } from '../lib/visitor.js';

// Same desk, only once the attendee has a card. The session belongs to
// this visit to the fair, and the regular stand action owns the busy lock.
export function pressPrompt(K, A, guard, stamps = new Set()) {
  const x = -6, z = 4.05, r = 1.7;
  let notes;
  return {
    x, z, r, icon: '📰', label: '박람회 소식지 만들기',
    run: guard(async () => {
      const owns = visitor({ G: () => window.__game, signal: K.signal });
      const current = () => !A.closed && owns() &&
        Math.hypot(A.hall.at.x - x, A.hall.at.z - z) < r;
      if (!current()) return;
      const editor = await import('./fair-editor.js').catch(() => null);
      if (!current()) return;
      if (!editor) {
        K.toast('편집부가 잠시 닫혔어요. 접수대로 다시 와 주세요.');
        return;
      }
      if (!notes?.owns()) notes = { owns };
      await editor.editBulletin(K, notes, current, stamps);
    }),
  };
}
