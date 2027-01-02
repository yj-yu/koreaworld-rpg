// The start screen may already have a pin from a link or a restored tab.
// Use its actual coordinates, with no station setback. Do not touch the
// citizen or their last position. Regional crossings still own admission
// and must install their terrain before any tiles are requested there.
export function firstStreet(origin, pick, automatic, isLocal) {
  if (!Number.isFinite(pick?.lat) || !Number.isFinite(pick.lon)) return;
  const x = (pick.lon - origin.lon) * origin.kx, z = (origin.lat - pick.lat) * origin.kz;
  if (isLocal(x, z)) return { x, z, defer: false };
  if (automatic) return { x, z, defer: true };
}

// A restored tab can still point at the default station while the border
// installs its terrain. Fetch only the shared catalog then. Teleport waits
// for the managers at the new position. On rejection, warm the fallback.
export function firstPlaces(pin, zones, landmarks, catalog, schedule = setTimeout) {
  const warm = () => {
    schedule(zones, 0);
    schedule(landmarks, 180);
  };
  if (!pin?.defer) return warm();
  catalog();
  return warm;
}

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

// Apply the link at first paint, even if dressing or loading a nearby model
// times out. A later completion must not turn a camera the player has moved.
export function faceArrival(st, pick, params, toXZ) {
  const bearing = params.get('bearing');
  if (!pick || !/^\d{1,3}$/.test(bearing) || +bearing >= 360 ||
    pick.lat !== +params.get('lat') || pick.lon !== +params.get('lon')) return;
  const [x, z] = toXZ(pick.lat, pick.lon);
  if (!(Math.hypot(st.pos.x - x, st.pos.z - z) < 2)) return;
  st.camYaw = -bearing * Math.PI / 180;
  st.yaw = st.camYaw + Math.PI;
  st.camPitch = Math.PI / 180;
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
  let older, latest, deadline = 0, photo, readback;
  let firstRetry = 2;
  const supported = gl?.fenceSync && gl.clientWaitSync;
  function reset(lost = false) {
    if (!lost) {
      if (older) gl.deleteSync(older);
      if (latest) gl.deleteSync(latest);
    }
    older = latest = null;
    deadline = 0;
    firstRetry = 2;
  }
  function busy(sync) {
    return gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED;
  }
  // A timer can arrive after the next paint. Let that paint retry the fence
  // first, and cancel the losing callback so the game keeps a single loop.
  const usePaint = typeof requestAnimationFrame === 'function' && typeof cancelAnimationFrame === 'function';
  let retry, timer, paint;
  function fromPaint() {
    clearTimeout(timer);
    retry();
  }
  function fromTimer() {
    cancelAnimationFrame(paint);
    retry();
  }
  function later(resume) {
    if (!supported || !older) return false;
    const now = performance.now();
    // A signalled copy can still block behind newer draws in the browser.
    // While a still is pending, let the queue shrink over several frames.
    const first = !deadline;
    if (first) deadline = now + (readback ? 25 : 16);
    if (now < deadline && busy(readback ? latest : older)) {
      // Skip just the 2 ms probe after a frame still busy at 6 ms.
      // A photo waits on a different fence and never trains this hint.
      const delay = first && !readback ? firstRetry : 2;
      firstRetry = !readback && deadline - now <= 10 ? 4 : 2;
      if (usePaint) {
        retry = resume;
        timer = setTimeout(fromTimer, delay);
        paint = requestAnimationFrame(fromPaint);
      } else setTimeout(resume, delay);
      return true;
    }
    if (first || readback || now >= deadline) firstRetry = 2;
    deadline = 0;
    gl.deleteSync(older);
    older = null;
    return false;
  }
  function submitted() {
    if (!supported) return;
    older = latest;
    latest = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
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
  // Black and white exposures can arrive together. Share one deadline,
  // including when the tab stops drawing. Each poll owns its own GL fence.
  function deferReadback(poll) {
    if (!latest) return false;
    if (!readback) readback = { timer: setTimeout(drain, 300), polls: [] };
    readback.polls.push(poll);
    return true;
  }
  function drain() {
    const batch = readback;
    clearTimeout(batch.timer);
    readback = null;
    for (const poll of batch.polls) poll();
  }
  function beforeDraw() {
    if (readback && (!latest || !busy(latest))) drain();
    photo?.();
  }
  return { later, submitted, reset, portrait, deferReadback, beforeDraw };
}
