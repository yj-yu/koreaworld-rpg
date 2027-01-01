// Keep the fractional refresh between frames (e.g. 60 FPS on a 90 Hz panel).
// Start a fresh interval on a cap change or a stall instead of replaying missed frames.
export function frameLimit() {
  let cap = 0, next = 0;
  return (now, fps) => {
    if (!fps) { cap = 0; return true; }
    if (cap === fps && now + .5 < next) return false;
    const step = 1000 / fps;
    next = (cap !== fps || now - next >= step - .5 ? now : next) + step;
    cap = fps;
    return true;
  };
}

// A window that is still on screen while another one has the keyboard: someone is working next to the game.
// Nobody steers, so half the pictures do. After `after` ms without focus the cap is `fps` (or the chosen cap,
// if that is lower), and the chosen cap is back with the frame after focus returns. `off` keeps the chosen
// cap always: automated browsers (tests, benchmarks, the PC link that draws in another window) and ?away=0.
export function awayCap({ after = 5000, fps = 30, off = false } = {}) {
  let left = -1;
  const away = now => !off && left >= 0 && now - left >= after;
  return {
    blur(now) { if (left < 0) left = now; },
    focus() { left = -1; },
    away,
    cap: (now, chosen) => away(now) ? (chosen ? Math.min(chosen, fps) : fps) : chosen,
  };
}

// Even frame pacing.
// Origin: the idea (learn the display refresh, draw on every Nth vsync so frames
// come at an even rhythm, step the rhythm with growing patience) comes from the
// frame pacer shipped on https://bikenyc.netlify.app/, which its author shared for
// public use. This is our own rewrite; no code was copied.
//
// A frame that is sometimes 8 ms and sometimes 25 ms looks rougher than a steady
// 33 ms one. So instead of drawing on every vsync and missing at random, hold the
// fastest rhythm that the frames really keep, and drop to the next one only when
// many frames are late. Phones stop at 60 fps so 120 Hz screens do not burn
// battery and heat into throttling.
export function framePacer({ phone = false, maxMs = 36 } = {}) {
  const due = frameLimit();
  const W = 60, gaps = new Float32Array(W), work = new Float32Array(W), srt = new Float32Array(W);
  const asks = new Float32Array(48), asrt = new Float32Array(48);
  let beat = 1e3 / 60, beats = 1, cap = 0, last = -1, prev = -1, ai = 0, n = 0, rest = 8;
  let good = 0, patience = 2, home = 0, gap = 0, cpuBound = false;
  const base = () => Math.max(1, phone ? Math.ceil(15 / beat) : 1);
  const want = () => Math.max(beats * beat, cap ? 1e3 / cap : 0);
  const pct = (a, k, q) => { srt.set(a.subarray(0, k)); const s = srt.subarray(0, k).sort(); return s[Math.min(k - 1, k * q | 0)]; };
  const forget = () => { n = 0; rest = 8; };
  // Learn the vsync interval from raw rAF deltas. When every frame is heavy a
  // 120 Hz screen never shows an 8.3 ms delta, only 16.7, 25 and 33 ms, so take
  // the lowest common refresh rate whose whole multiples explain the deltas.
  const RATES = [50, 60, 72, 75, 90, 100, 120, 144, 165, 240];
  function learn(d) {
    if (d <= 2 || d > 60) return;
    asks[ai++] = d; if (ai < asks.length) return; ai = 0;
    let b = 0;
    for (const hz of RATES) {
      const iv = 1e3 / hz;
      let fit = 0;
      for (let i = 0; i < asks.length; i++) { const k = Math.round(asks[i] / iv); if (k >= 1 && Math.abs(asks[i] - k * iv) < .9) fit++; }
      if (fit >= asks.length * .85) { b = iv; break; }
    }
    if (!b) { asrt.set(asks); asrt.sort(); b = asrt[12]; }
    if (Math.abs(b - beat) < beat * .06) return;
    beat = b; beats = base(); good = 0; forget();
  }
  return {
    get beat() { return beat; },
    get beats() { return beats; },
    get fps() { return Math.round(1e3 / want()); },
    get cpuBound() { return cpuBound; },
    set cap(v) { cap = v > 0 ? v : 0; },
    // Call first thing in every rAF; false means skip this vsync.
    due(now) {
      if (prev >= 0) learn(now - prev);
      prev = now;
      const limited = cap && 1000 / cap >= beats * beat;
      if (!due(now, limited ? cap : 0)) return false;
      if (!limited && last >= 0 && now - last < want() - beat * .5) return false;
      gap = last < 0 ? 0 : now - last; last = now;
      return true;
    },
    // Call after a drawn frame with the main-thread milliseconds it took.
    judge(ms) {
      if (gap > 250 || gap <= 0) return forget();
      if (rest > 0) { rest--; return; }
      gaps[n] = gap; work[n] = ms;
      if (++n < (home ? 30 : W)) return;
      const k = n; n = 0;
      const step = beats * beat;
      let late = 0, sum = 0;
      for (let i = 0; i < k; i++) { sum += gaps[i]; if (gaps[i] > step + beat * .5) late++; }
      late /= k;
      const mean = sum / k;
      cpuBound = pct(work, k, .75) > step * .8;
      // Trial of a faster rhythm: keep it only if frames really came faster.
      if (home) {
        const h = home; home = 0;
        if (mean > h * beat * .93) { beats = h; patience = Math.min(16, patience * 2); good = 0; rest = 8; return; }
        patience = 2; good = 0;
      }
      // Many late frames: a slower even rhythm, but only when it costs almost
      // no frames (the late ones already take that long on average). Never
      // trade real frame rate for evenness.
      if (late > .2 && (beats + 1) * beat <= maxMs && mean > (beats + 1) * beat * .97) { good = 0; beats++; rest = 8; return; }
      // Try the next faster rhythm from time to time, whatever the work
      // estimate says (a machine that idles at the slow rhythm clocks down).
      if (beats > base() && ++good >= patience) { good = 0; home = beats; beats--; rest = 4; }
    },
    reset() { due(0, 0); last = prev = -1; beats = base(); good = 0; home = 0; forget(); },
  };
}
