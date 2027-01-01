// A fictional 90 minute guided opening. Each party wants one or two
// pieces. Walking and introductions are included in the listed duration.
// At most five parties means even the largest session has only 120 orders.
const profiles = [
  ['첫 관람 가족', 'First-time family', '처음 온 아이가 한 작품을 천천히 보려 해요.', 'A child wants to spend time with one piece.'],
  ['스케치 모임', 'Sketch club', '두 작품에서 닮은 선을 찾아 그려요.', 'They sketch a line shared by two pieces.'],
  ['동네 기록단', 'Local archivists', '한 작품을 골라 마을 신문에 소개해요.', 'They are writing a feature on one piece.'],
  ['교환 학생', 'Exchange students', '두 작품의 제목을 서로의 말로 옮겨 봐요.', 'They translate two titles into their home languages.'],
  ['낭독 모임', 'Reading circle', '한 작품 앞에서 짧은 편지를 읽어요.', 'They will read a letter in front of one piece.'],
  ['방과 후 교실', 'After-school class', '두 작품으로 짝을 지어 이야기를 만들어요.', 'They are pairing two pieces to tell a story.'],
  ['작은 도서관', 'Community library', '다음 독서 모임의 표지로 쓸 작품을 골라요.', 'They want a cover image for their next reading group.'],
  ['동아리 기자', 'Student reporters', '두 작품을 비교할 시간을 요청했어요.', 'They need time to compare two works.'],
];

export function visitor(id, en) {
  const p = profiles[id];
  return {name:p[en ? 1 : 0], purpose:p[en ? 3 : 2]};
}

export function clock(slot) {
  const minutes = slot * 5;
  return 14 + Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2,'0');
}

export function evaluate(job, order) {
  if (!Array.isArray(order) || order.length > job.length || new Set(order).size !== order.length) return null;
  let time = 0, last = -1, missed = 0, waiting = 0;
  const trace = [];
  for (const index of order) {
    if (!Number.isInteger(index) || index < 0 || index >= job.length) return null;
    const group = job[index];
    const change = last !== -1 && last !== group.works[0] ? 1 : 0;
    const start = Math.max(time + change, group.arrival);
    const idle = start - time - change;
    waiting += idle;
    time = start + group.duration;
    last = group.works.at(-1);
    const late = Math.max(0, time - group.deadline);
    if (late) missed++;
    trace.push({index, start, end:time, change, idle, late});
  }
  return {time, trace, waiting, missed, complete:order.length === job.length};
}

function schedules(job, prefix, collect) {
  const score = evaluate(job, prefix);
  if (!score || score.missed) return;
  if (score.complete) {
    collect(prefix, score.time);
    return;
  }
  for (let i = 0; i < job.length; i++) {
    if (!prefix.includes(i)) schedules(job, [...prefix,i], collect);
  }
}

export function analyse(job, prefix = []) {
  let best = Infinity, order = null, count = 0;
  schedules(job, prefix, (path, end) => {
    count++;
    if (end < best) {
      best = end;
      order = path;
    }
  });
  return {count, best, order};
}

export function planOpening(seed, level) {
  if (![1,2,3].includes(level)) throw Error('Invalid opening level');
  let state = seed >>> 0;
  const random = n => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(state * n / 4294967296);
  };
  const pool = profiles.map((_,i) => i);
  const job = [];
  let time = 0, last = -1;
  for (let i = 0; i < level + 2; i++) {
    const id = pool.splice(random(pool.length), 1)[0];
    const first = random(3);
    const works = id % 2 ? [first, (first + 1 + random(2)) % 3] : [first];
    const duration = works.length + 1;
    if (last !== -1 && first !== last) time++;
    const arrival = Math.max(0, time - random(5));
    time += duration;
    const deadline = Math.min(18, time + random(9 - level));
    job.push({id, works, duration, arrival, deadline});
    last = works.at(-1);
  }
  // Five pairs would exceed 90 minutes. Only four profiles request
  // two works, so the latest possible finish is 4*3 + 2 + 4 slots.
  for (let i = job.length - 1; i > 0; i--) {
    const k = random(i + 1);
    [job[k], job[i]] = [job[i], job[k]];
  }
  if (!analyse(job).count) throw Error('Impossible opening');
  return job;
}

export function advice(job, order) {
  if (!evaluate(job, order)) return null;
  for (let n = order.length; n >= 0; n--) {
    const result = analyse(job, order.slice(0,n));
    if (result.count) return {undo:order.length - n, next:result.order[n]};
  }
  return null;
}

export function readSchedule(job, saved) {
  if (!saved || typeof saved.help !== 'boolean' || !evaluate(job, saved.order)) return {order:[],help:false};
  return {order:saved.order.slice(), help:saved.help};
}
