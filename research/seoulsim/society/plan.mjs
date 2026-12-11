// Planning: coarse day outline -> hourly intentions -> re plan on events (Generative Agents, sec. 4.3).
// The population tier already decides WHERE a person must be (home, work or school, commute, out), from data.
// Here that outline is decomposed into intentions (what the person means to do and why) that dialogue and
// memory can refer to. LLM brains may rewrite the intentions but never the time blocks, so the calibrated
// mobility stays intact (the environment, not the prompt, owns where people are: Li and Tao 2026).
import { ACT } from '../../../scripts/lib/citizen-sim.mjs';

const WHAT = {
  [ACT.HOME]: h => (h < 6 || h >= 23 ? '잠' : h < 9 ? '아침 준비' : h < 18 ? '집안일과 휴식' : '저녁 먹고 쉬기'),
  [ACT.WORK]: (h, a) => (a.role === 'night_shift' ? '야간 근무' : h < 12 ? '오전 업무' : h < 13.5 ? '점심' : '오후 업무'),
  [ACT.SCHOOL]: h => (h < 12 ? '수업' : h < 13 ? '급식' : '수업과 방과 후'),
  [ACT.TRANSIT]: () => '이동',
  [ACT.OUT]: (h, a) => (a.age >= 65 ? '산책과 장보기' : h > 18 ? '약속' : '볼일'),
};

/** segs: Float32Array rows [start, end, act, from, to] (citizen-sim daySchedule), n rows */
export function outline(segs, n) { const out = []; for (let k = 0; k < n; k++) out.push({ s: segs[k * 5], e: segs[k * 5 + 1], act: segs[k * 5 + 2], at: segs[k * 5 + 3] }); return out; }

export async function planDay(a, blocks, brain, key) {
  const rule = () => ({ items: blocks.flatMap(b => { const r = []; for (let h = Math.floor(b.s); h < b.e; h++) { const s = Math.max(b.s, h), e = Math.min(b.e, h + 1); if (e > s) r.push({ s: +s.toFixed(2), e: +e.toFixed(2), what: WHAT[b.act](s, a) }); } return r; }) });
  const base = rule();
  const out = await brain.ask('plan', key, [
    { role: 'system', content: 'Rewrite the "what" of each hourly item for this Seoul resident in Korean (short phrases). Keep the same number of items. JSON {"items":[{"what":""}]}' },
    { role: 'user', content: `Person: ${a.age} ${a.sex} ${a.job}, traits ${JSON.stringify(a.traits)}\nItems: ${base.items.map(x => `${x.s}-${x.e} ${x.what}`).join('; ')}` },
  ], () => base, j => Array.isArray(j.items) && j.items.length === base.items.length);
  const items = base.items.map((x, i) => ({ ...x, what: String(out.items[i]?.what || x.what).slice(0, 60) }));
  // merge equal consecutive intentions
  const merged = []; for (const x of items) { const l = merged[merged.length - 1]; if (l && l.what === x.what && l.e === x.s) l.e = x.e; else merged.push({ ...x }); }
  return merged;
}

/** Insert an intention (for example an invitation agreed in a dialogue) into free time; returns true if it fit. */
export function replan(items, at, len, what, freeWhat = /휴식|쉬기|볼일|산책/) {
  const i = items.findIndex(x => x.s <= at && at < x.e && freeWhat.test(x.what)); if (i < 0) return false;
  const x = items[i], e = Math.min(x.e, at + len), parts = [];
  if (at > x.s) parts.push({ ...x, e: at }); parts.push({ s: at, e, what, replanned: true }); if (e < x.e) parts.push({ ...x, s: e });
  items.splice(i, 1, ...parts); return true;
}
