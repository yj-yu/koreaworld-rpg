import { hallSeats, makeHall } from '../../interact/rooms/wedding.js';

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const aspect = 4 / 3;

export function hallFraming(yaw, tilt) {
  const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
  const width = 8.6 * c + 7.32 * s;
  const height = (7.32 * c + 8.6 * s) * Math.sin(tilt) + 3.74 * Math.cos(tilt);
  return Math.min(11.4 / width, 8.55 / height);
}

// On-demand preview. Do not touch the main camera, shared materials,
// game input bindings or the world's animation loop.
export function hallView(T, canvas, list, seats, onLoss) {
  if (!T?.WebGLRenderer) return null;
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' });
  if (!context) return null;
  let renderer, scene, hall, key;
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    canvas.removeEventListener('webglcontextlost', lost);
    hall?.release();
    key?.shadow.dispose();
    scene?.clear();
    renderer?.dispose();
    context.getExtension('WEBGL_lose_context')?.loseContext();
  }
  function lost() {
    dispose();
    onLoss();
  }
  try {
    renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
    renderer.setSize(canvas.width, canvas.height, false);
    renderer.setClearColor(0x132d36);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    scene = new T.Scene();
    const camera = new T.OrthographicCamera(-6, 6, 6 / aspect, -6 / aspect, .2, 50);
    hall = makeHall(T, list.guests, seats);
    for (const mesh of hall.group.children) mesh.castShadow = mesh.receiveShadow = true;
    scene.add(hall.group);
    scene.add(new T.HemisphereLight(0xfff8f0, 0xd9ac92, 1.6));
    key = new T.DirectionalLight(0xfff1d8, 1.97);
    key.position.set(-4, 10, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -6.4, right: 6.4, top: 6.4, bottom: -6.4, near: .5, far: 24 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -.00025;
    key.shadow.normalBias = .018;
    scene.add(key);
    const rim = new T.DirectionalLight(0xd1e5ff, .77);
    rim.position.set(4, 3, -4);
    scene.add(rim);
    const aim = new T.Vector3();
    const target = new T.Vector3();
    function draw({ yaw, tilt, zoom, seat }) {
      if (disposed) return [];
      const chair = hall.chairs[seat];
      if (seat === -1) target.set(0, 1.62, -2.37);
      else if (chair) target.set(chair.x, .87, chair.z);
      else target.set(0, 1.6, 0);
      camera.zoom = chair || seat === -1 ? zoom : hallFraming(yaw, tilt);
      camera.position.set(16 * Math.sin(yaw) * Math.cos(tilt), 16 * Math.sin(tilt),
        16 * Math.cos(yaw) * Math.cos(tilt)).add(target);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      return hall.chairs.map(c => {
        aim.set(c.x, c.id == null ? .62 : 1.2, c.z).project(camera);
        return { x: (aim.x + 1) / 2, y: (1 - aim.y) / 2 };
      });
    }
    canvas.addEventListener('webglcontextlost', lost);
    return { draw, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}

function floorPlan(canvas, seats, selected) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = '#15343a';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#b58253';
  ctx.fillRect(w * .18, h * .06, w * .64, h * .17);
  ctx.fillStyle = '#963b58';
  ctx.fillRect(w * .44, h * .23, w * .12, h * .76);
  function disk(x, y, radius, fill) {
    ctx.beginPath();
    ctx.arc(x * w, y * h, radius * h, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  for (const x of [.25, .75]) {
    disk(x, .59, .175, '#f6e6ca');
    disk(x, .59, .042, '#bd7171');
  }
  return hallSeats(seats).map(c => {
    const x = .5 + c.x * .117, y = .59 + (c.z - .95) * .218;
    disk(x, y, .075, selected === c.index ? '#ffc663' : c.id == null ? '#60757c' : '#a4e4c0');
    ctx.font = 'bold ' + Math.round(h * .069) + 'px sans-serif';
    ctx.fillStyle = c.id == null ? 'white' : '#152934';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(c.index + 1), x * w, y * h);
    return { x, y };
  });
}

export function mountHall(ui, root) {
  const { list, view, add, tr, guest, signal } = ui;
  const controls = add(root, 'nav');
  const frame = add(root, 'div');
  const message = add(root, 'small');
  const row = add(root, 'nav');
  const detail = add(root, 'p');
  detail.setAttribute('role', 'status');
  const initial = () => ({ yaw: -.21, tilt: .62, zoom: 1, seat: null });
  let pose = initial(), canvas, display, points = [], drag, request = 0;
  const buttons = [];
  function button(parent, name, label, run) {
    const b = add(parent, 'button', label);
    b.type = 'button';
    b.dataset.key = name;
    b.onclick = run;
    return b;
  }
  function dispose() {
    cancelAnimationFrame(request);
    request = 0;
    display?.dispose();
    display = null;
    drag = null;
  }
  signal.addEventListener('abort', dispose, { once: true });
  function paint() {
    request = 0;
    if (signal.aborted) return;
    points = display ? display.draw(pose) : floorPlan(canvas, view.seats, pose.seat);
    for (const [i, b] of buttons.entries()) b.setAttribute('aria-pressed', String(pose.seat === i));
  }
  function redraw() {
    if (!request && !signal.aborted) request = requestAnimationFrame(paint);
  }
  function rotate(dx, dy) {
    pose.yaw = clamp(pose.yaw + dx, -1.24, 1.24);
    pose.tilt = clamp(pose.tilt + dy, .22, 1.45);
    redraw();
  }
  function choose(i) {
    pose.seat = i;
    pose.zoom = 2.25;
    const id = view.seats[i];
    detail.textContent = tr('좌석 ', 'Seat ') + (i + 1) + ' / ' + (id == null ? tr('빈자리', 'Vacant') : guest(id)) +
      (view.locks.includes(i) ? tr(' / 고정석', ' / Locked') : '');
    redraw();
  }
  function attach() {
    canvas.onpointerdown = e => {
      if (!e.isPrimary) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = e => {
      if (drag?.id !== e.pointerId || !display) return;
      const dx = drag.x - e.clientX, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: true };
      rotate(dx * .009, dy * .008);
    };
    canvas.onpointercancel = () => { drag = null; };
    canvas.onpointerup = e => {
      if (drag?.id !== e.pointerId) return;
      const click = !drag.moved;
      drag = null;
      if (!click) return;
      const rect = canvas.getBoundingClientRect();
      let radius = Math.max(22, rect.height * .1);
      let hit = -1;
      points.forEach((p, i) => {
        const d = Math.hypot(p.x * rect.width - e.clientX + rect.left, p.y * rect.height - e.clientY + rect.top);
        if (d < radius) { hit = i; radius = d; }
      });
      if (hit >= 0) choose(hit);
    };
  }
  function surface() {
    frame.replaceChildren();
    canvas = add(frame, 'canvas');
    canvas.dataset.key = 'wedCanvas';
    canvas.width = clamp(Math.round(frame.clientWidth * (globalThis.devicePixelRatio || 1)), 480, 960);
    canvas.height = Math.round(canvas.width / aspect);
    canvas.style.cssText = 'display:block;width:100%;height:auto;border-radius:12px;touch-action:pan-y';
    canvas.setAttribute('aria-label', tr('예식장과 하객 좌석', 'Ceremony hall and guest seating'));
    attach();
  }
  function fallback() {
    dispose();
    if (signal.aborted) return;
    surface();
    controls.replaceChildren();
    if (pose.seat === -1) { pose = initial(); detail.textContent = ''; }
    message.textContent = tr('평면 좌석도입니다. 번호를 선택하면 하객을 확인할 수 있습니다.',
      'Floor plan. Choose a seat number to inspect its guest.');
    canvas.dataset.mode = 'plan';
    paint();
  }
  view.seats.forEach((id, i) => {
    const b = button(row, 'hallSeat' + i, String(i + 1), () => choose(i));
    b.setAttribute('aria-label', tr('좌석 ', 'Seat ') + (i + 1) + ' / ' + (id == null ? tr('빈자리', 'Vacant') : guest(id)));
    buttons.push(b);
  });
  if (!globalThis.__koopLib?.THREE?.WebGLRenderer) fallback();
  else {
    surface();
    try { display = hallView(globalThis.__koopLib.THREE, canvas, list, view.seats, fallback); }
    catch { display = null; }
    if (!display) fallback();
    else {
      canvas.dataset.mode = '3d';
      canvas.style.touchAction = 'none';
      message.textContent = tr('드래그로 시점을 바꾸고 하객이나 좌석 번호를 눌러 보세요.',
        'Drag to rotate. Select a guest or seat number for a closer look.');
      button(controls, 'hallStage', tr('단상', 'Stage'), () => {
        pose = { yaw: 0, tilt: .25, zoom: 2.06, seat: -1 };
        detail.textContent = tr('꽃 아치와 서약대', 'Flower arch and vows');
        redraw();
      });
      button(controls, 'hallLeft', tr('왼쪽', 'Left'), () => rotate(-.3, 0));
      button(controls, 'hallRight', tr('오른쪽', 'Right'), () => rotate(.3, 0));
      button(controls, 'hallAbove', tr('위에서', 'Overhead'), () => { pose = initial(); pose.yaw = 0; pose.tilt = 1.43; detail.textContent = ''; redraw(); });
      button(controls, 'hallReset', tr('전체 보기', 'Overview'), () => { pose = initial(); detail.textContent = ''; redraw(); });
      paint();
    }
  }
  return dispose;
}
