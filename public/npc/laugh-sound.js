// 듣다가 웃는 사람의 웃음소리 (WebAudio 합성, 녹음 파일 없음).
// 말풍선(하하, 아하하, 후후)과 같은 음절 수와 모음으로 낸다. 성대 소리는 톱니파, 모음은 두 띠 거르개(F1, F2),
// 음절 앞 'ㅎ'은 짧은 숨소리(잡음)로 만든다. 웃음의 기본 높이는 남자 약 280 Hz, 여자 약 420 Hz 언저리라는 측정
// (Bachorowski, Smoski, Owren 2001)을 따라 말소리보다 높게 두고, 사람마다 해시로 조금씩 다르게 한다 (폭은 추정).
// 도시 거리 소리 설정(settings.snd)이 켜져 있고 문맥이 돌 때만, 14 m 안에서만, 0.5초에 한 번까지 낸다.
export const LAUGH_R = 14;
const SYL = [[0, 'a', 'a'], [0, 'a', 'a', 'a'], [0, 'u', 'u']]; // 하하, 아하하, 후후 (첫 칸은 자리 맞춤)
const FORM = { a: [800, 1250], u: [350, 900] };
let last = -1, noise = null, noiseCtx = null;

// 웃음 한 번의 음절 계획: 시작 시각(초), 길이, 높이(Hz), ㅎ 숨소리 여부, 모음. 순수 함수라 시험에서 바로 본다
export function laughPlan(kind = 0, male = true, seed = 0, old = false) {
  const v = SYL[kind % 3], n = v.length - 1;
  const f0 = (male ? 240 + (seed % 80) : 360 + (seed % 110)) * (old ? .9 : 1);
  const out = [];
  for (let i = 0; i < n; i++) {
    const first = i === 0 && kind % 3 === 1; // 아하하의 첫 '아'는 숨소리 없이 조금 길게
    out.push({ t: i * .2, d: first ? .16 : .12, f: f0 * (1 - .07 * i), h: !first, v: v[i + 1] });
  }
  return out;
}

export function laugh(dist, { kind = 0, male = true, seed = 0, old = false, pan = 0, env = globalThis } = {}) {
  const ctx = env.__koopAC;
  if (env.document?.hidden || !env.__game?.ui?.settings?.snd || ctx?.state !== 'running' || !(dist < LAUGH_R)) return false;
  const now = ctx.currentTime;
  if (now - last < .5) return false;
  last = now;
  const vol = .12 * (1 - dist / LAUGH_R) ** 1.5;
  // 녹음 웃음(public/sfx, 남녀 따로, 나이 들면 조금 낮게). 없으면 아래 음절 합성
  if (env.__koopSfx?.cue?.(male ? 'laugh_m' : 'laugh_f', vol / .12 * .55, undefined, undefined, { own: true, pan, rate: (old ? .93 : 1) * (.96 + (seed % 9) * .01) })) return true;
  try {
    if (!noise || noiseCtx !== ctx) {
      noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * .1), ctx.sampleRate); noiseCtx = ctx;
      const d = noise.getChannelData(0);
      for (let i = 0, s = 12345; i < d.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; d[i] = s / 2147483648 - 1; }
    }
    const out = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (out.pan) out.pan.value = Math.max(-1, Math.min(1, pan));
    out.connect(ctx.destination);
    const t0 = now + .02, plan = laughPlan(kind, male, seed, old), end = t0 + plan.at(-1).t + plan.at(-1).d + .1;
    const o = ctx.createOscillator(), g = ctx.createGain(), [a1, a2] = [ctx.createBiquadFilter(), ctx.createBiquadFilter()], m2 = ctx.createGain();
    o.type = 'sawtooth'; a1.type = a2.type = 'bandpass'; a1.Q.value = 4; a2.Q.value = 5; m2.gain.value = .6;
    // 웃음은 숨이 섞인 소리라 성대 톱니파에 잡음을 35% 섞어 같은 모음 거르개로 보낸다
    const br = ctx.createBufferSource(), bg = ctx.createGain();
    br.buffer = noise; br.loop = true; bg.gain.value = .35; br.connect(bg); bg.connect(g); br.start(t0); br.stop(end);
    o.connect(g); g.connect(a1); g.connect(a2); a1.connect(out); a2.connect(m2); m2.connect(out);
    g.gain.setValueAtTime(0, t0);
    for (const s of plan) {
      const t = t0 + s.t, [F1, F2] = FORM[s.v];
      o.frequency.setValueAtTime(s.f, t); o.frequency.linearRampToValueAtTime(s.f * .92, t + s.d);
      a1.frequency.setValueAtTime(F1, t); a2.frequency.setValueAtTime(F2, t);
      g.gain.setValueAtTime(0, t + (s.h ? .035 : 0)); g.gain.linearRampToValueAtTime(vol, t + (s.h ? .05 : .015));
      g.gain.setValueAtTime(vol, t + s.d * .6); g.gain.linearRampToValueAtTime(0, t + s.d);
      if (s.h) { // ㅎ: 높은 띠 숨소리 40 ms
        const b = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), hg = ctx.createGain();
        b.buffer = noise; hp.type = 'highpass'; hp.frequency.value = 1500;
        hg.gain.setValueAtTime(0, t); hg.gain.linearRampToValueAtTime(vol * .5, t + .012); hg.gain.linearRampToValueAtTime(0, t + .045);
        b.connect(hp); hp.connect(hg); hg.connect(out); b.start(t); b.stop(t + .05);
      }
    }
    o.start(t0); o.stop(end);
    o.onended = () => out.disconnect();
    return true;
  } catch { return false; }
}
