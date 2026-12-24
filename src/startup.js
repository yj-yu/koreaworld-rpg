// Let the pressed state paint before loading the city. A hidden tab may not
// receive animation frames, so the timer can take over, exactly once.
export function afterStartPaint(start, frame = requestAnimationFrame, schedule = setTimeout) {
  let pending = true;
  const run = () => {
    if (!pending) return;
    pending = false;
    start();
  };
  frame(() => schedule(run, 0));
  schedule(run, 250);
}

// 입력을 처리한 뒤 선택한 시민이 정해지면 첫 장면을 연다.
// 느린 망에서 모델 하나가 응답하지 않아도 도시 자체를 잠그지 않는다.
export function startWhenReady(open, prepare, avatar, limit = 10000) {
  let started = false;
  const enter = () => {
    if (started) return;
    started = true;
    clearTimeout(timer);
    open();
  };
  const timer = setTimeout(enter, limit);
  const city = prepare(enter);
  // 시작을 누른 뒤에만 부른다. 시민 전환과 같은 요청을 공유하되 내 코디를 기다리느라 조작을 막지 않는다.
  avatar?.ensureReady().catch(e => console.warn('[avatar]', e));
  return city.finally(enter);
}

// 첫 렌더가 GPU에서 늦게 끝나면 파란 대역만 찍힌 장면이 로딩창 뒤에 남는다.
// 원래 대역만 가리고, 화면을 연 뒤에도 응답이 없을 때만 되살린다.
export function hideStandIn(host, avatar) {
  // 시민 전환 중에는 입고 있던 모습이 있어도 ready가 잠깐 꺼진다.
  if (avatar.ready || avatar.profile) return;
  const original = host.children.slice();
  for (const part of original) part.visible = false;
  return () => {
    if (!avatar.ready && host.children.length === original.length)
      for (const part of original) part.visible = true;
  };
}

// 시작과 큰 장면 전환 때만 GPU가 끝내지 못한 화면을 쌓지 않는다.
// 동기 대기 없이 다음 화면에서 다시 확인한다. 정상 주행에서는 펜스를 만들지 않는다.
export function firstFrames(gl) {
  let fence, left = 12;
  return {
    rearm(n) { left = Math.max(left, n); },
    // All sync objects are invalidated on context loss.
    contextLost() { fence = null; },
    ready() {
      if (!fence) return true;
      if (!gl.isContextLost() && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
      gl.deleteSync(fence);
      fence = null;
      return true;
    },
    submitted() {
      if (!fence && left > 0 && !gl.isContextLost()) {
        left--;
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      }
    },
  };
}

// WebGL metadata and pixel reads can synchronously drain several expensive
// frames. When two submissions are still outstanding, give the older one
// a chance to complete. Never wait inside GL or discard a requested frame.
export function gpuLead(gl) {
  let older, latest, deadline = 0, photo;
  let sent = 0, estimate = 0;
  const supported = gl?.fenceSync && gl.clientWaitSync;
  function reset(lost = false) {
    if (!lost) {
      if (older) gl.deleteSync(older);
      if (latest) gl.deleteSync(latest);
    }
    older = latest = null;
    deadline = estimate = 0;
  }
  function busy(sync) {
    return gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED;
  }
  function later(resume) {
    if (!supported || !older) return false;
    const now = performance.now();
    const first = !deadline;
    if (first) deadline = now + 16;
    if (now < deadline && busy(older)) {
      // The older fence usually clears a similar time after the last
      // submission. Always check once before sleeping, then wake a little
      // early. Avoid a chain of nested timers on GPU-bound frames.
      const delay = first && estimate >= 6
        ? Math.min(8, Math.max(2, Math.floor(estimate - (now - sent) - 2)))
        : 2;
      setTimeout(resume, delay);
      return true;
    }
    estimate = first ? 0 : .75 * estimate + .25 * Math.min(16, now - sent);
    deadline = 0;
    gl.deleteSync(older);
    older = null;
    return false;
  }
  function submitted() {
    if (!supported) return;
    older = latest;
    latest = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    sent = performance.now();
  }
  // The ID photo is serialized by the avatar. Take it before submitting
  // more geometry. A timer also serves a stopped animation loop.
  function portrait(take) {
    if (!supported || !latest || photo) return take();
    return new Promise((resolve, reject) => {
      const run = () => {
        if (photo !== run) return;
        clearTimeout(timer);
        photo = null;
        try { resolve(take()); } catch (e) { reject(e); }
      };
      const timer = setTimeout(run, 300);
      photo = run;
    });
  }
  return { later, submitted, reset, portrait, beforeDraw() { photo?.(); } };
}
