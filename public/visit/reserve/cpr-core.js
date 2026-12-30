// 심폐소생술 실습의 규칙과 채점 (화면 없는 계산만, tests/reserve-cpr.mjs가 그대로 부른다)
// 성인 기준: 가슴 중앙을 약 5 cm(6 cm를 넘지 않게), 분당 100~120회, 누른 만큼 다시 올라오게. 질병관리청과 대한심폐소생협회의 일반인 안내.
//   순서: 반응 확인, 119 신고와 자동심장충격기 요청, 호흡 확인(10초 이내), 가슴압박 30회씩. 충격기: 전원, 패드, 분석 중 물러나기, 충격 뒤 바로 다시 압박.
//   2025년 개정에서도 일반인의 순서와 방법은 그대로다. 인공호흡은 배운 사람만 하므로 여기서는 가슴압박만 한다.
// 채점 비율과 합격선, 손의 힘은 놀이를 위한 추정이다. 실제 이수증이나 의료 교육을 대신하지 않는다.
const { min, max, exp, round, abs } = Math;
export const DEPTH = [5, 6], RATE = [100, 120], LEAN = 1, SET = 30, PASS = 70;
const NEAR = .25, SOFT = 3, COUNTED = 1.5;   // 깊이 허용(cm), 빠르기 허용(회/분), 이보다 얕게 건드린 것은 세지 않는다(cm)

/** 손: 누르고 있으면 5.5 cm로 다가가고, 오래 힘을 주면 더 들어간다. 떼면 가슴이 스스로 올라온다. step(dt, down)은 한 번 누름이 끝날 때 그 기록을 돌려준다 */
export function createPresser() {
  const list = []; let d = 0, held = 0, peak = 0, was = false, t = 0, from = 0, low = 0;
  return {
    list, get depth() { return d; }, get time() { return t; },
    /** 마지막 누름이 시작된 뒤 흐른 시간(초) */
    get idle() { return t - from; },
    step(dt, down) {
      let done = null; t += dt;
      if (down && !was) { low = d; held = 0; peak = d; const gap = list.length ? t - from : 0; from = t; this.gap = gap; }
      if (down) { held += dt; d += (5.55 - min(5.55, d)) * (1 - exp(-15 * dt)); if (held > .34) d = min(7.5, d + 7 * dt); peak = max(peak, d); }
      else d *= exp(-15 * dt);
      if (!down && was && peak - low > .3 && peak > COUNTED) list.push(done = { depth: peak, gap: this.gap, lean: low, at: from });
      was = down; return done;
    },
  };
}

/** 요즘 몇 번의 분당 횟수. 두 번은 눌러야 나온다. 1.5초 넘게 쉰 틈은 빼고 잰다 */
export function rate(list, last = 5) {
  const g = list.slice(-last).map(c => c.gap).filter(x => x > 0 && x < 1.5); return g.length ? round(60 / (g.reduce((a, x) => a + x, 0) / g.length)) : 0;
}
const deep = c => c.depth >= DEPTH[0] - NEAR ? c.depth <= DEPTH[1] + NEAR ? 0 : 1 : -1, pace = r => !r ? 0 : r < RATE[0] - SOFT ? -1 : r > RATE[1] + SOFT ? 1 : 0;

/** 앞 화면이 바로 알려 주는 한마디: 'slow' | 'fast' | 'shallow' | 'hard' | 'lean' | 'good' | '' (아직 두 번이 안 됨) */
export function advice(list) {
  const last = list.slice(-3); if (last.length < 2) return '';
  const many = f => last.filter(f).length * 2 > last.length, p = pace(rate(list, 4));
  if (many(c => deep(c) < 0)) return 'shallow'; if (many(c => deep(c) > 0)) return 'hard'; if (many(c => c.lean > LEAN)) return 'lean';
  return p < 0 ? 'slow' : p > 0 ? 'fast' : 'good';
}

/** wrong: 순서 문제에서 틀린 횟수. rest: 압박을 멈춘 가장 긴 시간(초) */
export function result(list, wrong = 0) {
  const n = list.length; if (!n) return { score: 0, pass: false, n: 0, depth: 0, rate: 0, deep: 0, pace: 0, free: 0, wrong };
  const share = f => list.filter(f).length / n, d = share(c => !deep(c)), f = share(c => c.lean <= LEAN);
  let ok = 0, all = 0; list.forEach((c, i) => { if (!(c.gap > 0 && c.gap < 1.5)) return; all++; const r = rate(list.slice(0, i + 1), 4); if (!pace(r)) ok++; });
  const p = all ? ok / all : 0, gaps = list.map(c => c.gap).filter(x => x > 0 && x < 1.5), mean = gaps.length ? round(60 / (gaps.reduce((a, x) => a + x, 0) / gaps.length)) : 0;
  const score = max(0, round((d * 40 + p * 40 + f * 20) * min(1, n / (SET * 2)) - wrong * 5));
  return { score, pass: score >= PASS, n, depth: round(list.reduce((a, c) => a + c.depth, 0) / n * 10) / 10, rate: mean, deep: round(d * 100), pace: round(p * 100), free: round(f * 100), wrong };
}

/** 옆자리 훈련생의 손: 사람마다 빠르기와 깊이가 조금씩 다르다. 0~1, t초. seed는 자리 번호 */
export function neighbour(seed, t) {
  const bpm = 101 + (seed * 37 % 19), work = 34 + seed * 5 % 9, rest = 9 + seed * 3 % 6, u = (t + seed * 6.3) % (work + rest), on = u < work, k = on ? max(0, .5 - .5 * Math.cos(u * bpm / 60 * 2 * Math.PI)) : 0;
  return { on, k, bpm: on && u > 1.5 ? bpm : 0, n: on ? Math.floor(u * bpm / 60) : 0, depth: on ? 4.7 + seed * 13 % 9 / 10 : 0 };
}

// [화면에 뜨는 상황, 맞는 행동, 틀린 행동, 틀렸을 때 알려 주는 말]
export const STEPS = {
  react: ['사람이 쓰러져 있어요. 먼저 무엇을 할까요?', '어깨를 두드리며 반응 확인하기', '몸을 세게 흔들어 일으키기', '목을 다쳤을 수 있어요. 어깨를 가볍게 두드리며 큰 소리로 물어보세요'],
  call: ['반응이 없어요. 다음은 무엇일까요?', '한 사람을 짚어 119 신고 부탁하기', '물을 먹이며 기다리기', '의식이 없는 사람에게 물을 먹이면 숨이 막혀요. 한 사람을 짚어 119 신고와 자동심장충격기를 부탁하세요'],
  breath: ['119에 신고했고 충격기도 오고 있어요. 이제 무엇을 볼까요?', '10초 안에 숨 쉬는지 보기', '맥박을 1분 동안 재기', '시간이 없어요. 얼굴과 가슴을 10초 안에 보고 숨을 쉬는지 확인하세요'],
  pads: ['자동심장충격기가 왔어요. 전원을 켰어요. 패드는 어디에 붙일까요?', '오른쪽 빗장뼈 아래와 왼쪽 겨드랑이 아래', '배꼽 양옆', '심장을 사이에 두어야 해요. 오른쪽 빗장뼈 아래와 왼쪽 겨드랑이 아래에 붙이세요'],
  clear: ['충격기가 심장 리듬을 분석해요. 어떻게 할까요?', '모두 손을 떼고 물러나기', '계속 가슴을 누르기', '분석하는 동안 닿으면 안 돼요. 모두 물러나게 하세요'],
};
/** 맞는 답이 E에 올지 Q에 올지. 외워서 E만 누르지 않게 단계마다 섞는다 */
export const flipped = (name, seed) => { let h = seed | 0; for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 7) & 1) === 1; };
export const SAY = { slow: '조금 더 빠르게 누르세요', fast: '조금 천천히 누르세요', shallow: '더 깊이 누르세요', hard: '너무 깊어요. 힘을 조금 빼세요', lean: '누른 뒤에는 힘을 완전히 빼세요', good: '좋아요. 이대로 계속하세요', '': '가슴 중앙을 누르세요' };
