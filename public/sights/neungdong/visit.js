import { visitor } from '../../lib/visitor.js';
import { roomShaders } from '../../lib/room-shaders.js';
import { open as openPlace, roomId } from '../../online/place.js';
import { indoorUi } from '../../interact/indoor-ui.js';
import { animals } from './animals.js';
import { hall } from './hall.js';
import { plan, resident } from './gallery.js';

const { min, max, hypot, sin, cos, PI } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
const icons = { garden: '🌿', aviary: '🪶', tropical: '🐒' };

async function load(ctx, layout, here) {
  if (layout.id === 'garden') return;
  const url =
    layout.id === 'aviary'
      ? new URL('../../models/neungdong-aviary.bin', import.meta.url)
      : new URL('../../models/neungdong-tropical.bin', import.meta.url);
  const response = await fetch(url, { signal: ctx.signal });
  if (!response.ok) throw Error('Indoor mesh: ' + response.status);
  const buffer = await response.arrayBuffer();
  if (!here()) return;
  const pens = layout.displays.filter((p) => p.kind !== 'python').map((p) => ({ ...p, count: p.kind === 'pelican' ? 2 : 1 }));
  const group = animals(ctx.THREE, pens, buffer, resident);
  group.update(0);
  return group;
}

function minimap(layout, O) {
  const { end, boundary } = layout,
    solid = [];
  for (let z = end; z < 14; z++)
    for (const s of [-1, 1]) {
      solid.push([s < 0 ? -7 : boundary(1, z), z, s < 0 ? boundary(-1, z) : 7, z + 1]);
    }
  return {
    O,
    built: {
      ext: [-7, 7, end, 14],
      walls: [
        [-7, end, 7, end + 0.16],
        [-7, 13.84, 7, 14],
      ],
      solid,
      spots: [{ id: 'door', x: 0, z: 13 }],
    },
  };
}

// The same indoor controls, visitor identity and room channel as the Insect House.
// Replace the world pass only during this visit, never install a second input loop.
export async function visit(ctx, door, here, closed) {
  const { THREE: T, st: s, tr } = ctx,
    g = ctx.G(),
    R = g.renderer,
    camera = g.camera;
  const current = visitor(ctx),
    layout = plan(door.id),
    { floor, end, boundary, displays } = layout;
  const scene = new T.Scene(),
    time = { value: 0 },
    O = new T.Vector3(door.x, door.y, door.z);
  const from = s.pos.clone(),
    back = { camYaw: s.camYaw, camPitch: s.camPitch, camDist: s.camDist, yaw: s.yaw },
    near = camera.near;
  let terrain,
    group,
    bar,
    style,
    caption,
    company,
    original,
    installed = false,
    done = false;
  let x = 0,
    z = 10.8,
    yaw = PI,
    look = null;
  const world = new T.Vector3(),
    aim = new T.Vector3(),
    dir = new T.Vector3();
  const home = { active: true, room: minimap(layout, O), near: actions, exit: leave };
  const owns = () => s.home === home && s.seat === walk && ctx.G() === g && g.st === s;
  const live = () => !done && owns() && current() && s.mode === 'walk' && world.distanceTo(s.pos) < 3;
  function place() {
    world.set(x, floor(z), z).add(O);
    s.pos.copy(world);
    s.yaw = yaw;
    s.vy = 0;
    s.onGround = true;
  }
  // The global toast queue can outlive an exhibit, especially on narrow
  // screens where messages split into several parts. Tie the label to the lens.
  function describe(name, note) {
    const title = document.createElement('strong');
    title.textContent = tr(name);
    caption.replaceChildren(title, tr(note));
    caption.hidden = false;
  }
  function endLook() {
    look = null;
    caption.hidden = true;
  }
  function actions(out) {
    if (!live() || look) return;
    const range = 3.74;
    for (const p of displays) {
      const distance = () => hypot(x - p.sign, z - p.z);
      const d = distance();
      if (d > range) continue;
      out.push({
        kind: 'sight',
        d,
        r: range,
        icon: '🔎',
        label: tr('{name} 관찰하기').replace('{name}', tr(p.name)),
        run() {
          if (!live() || distance() > range) return;
          look = { p, end: time.value + 7, yaw: s.camYaw, pitch: s.camPitch, dist: s.camDist };
          describe(p.name, p.note);
        },
      });
    }
    if (z > 11.6)
      out.push({
        kind: 'sight',
        d: 14 - z,
        r: 2.4,
        icon: '🚪',
        label: tr('밖으로 나가기'),
        run() {
          if (live() && z > 11.6) leave();
        },
      });
  }
  function walk(dt) {
    if (!live()) {
      leave(true);
      return false;
    }
    dt = clamp(dt || 1 / 60, 0.001, 0.1);
    const k = g.keys,
      axes = g.mobile?.axes?.();
    let f = Number(k.has('KeyW') || k.has('ArrowUp')) - Number(k.has('KeyS') || k.has('ArrowDown'));
    let e = Number(k.has('KeyD') || k.has('ArrowRight')) - Number(k.has('KeyA') || k.has('ArrowLeft'));
    if (axes && hypot(...axes) > 0.15) {
      e = axes[0];
      f = -axes[1];
    }
    const X = x,
      Z = z;
    if (e || f) {
      if (look) endLook();
      const a = s.camYaw + PI - Math.atan2(e, f);
      const step = (k.has('ShiftLeft') || k.has('ShiftRight') ? 4.45 : 2.47) * dt;
      z = clamp(z + cos(a) * step, end + 0.56, 13.39);
      x = clamp(x + sin(a) * step, boundary(-1, z) + 0.59, boundary(1, z) - 0.59);
      yaw += Math.atan2(sin(a - yaw), cos(a - yaw)) * min(1, dt * 14);
    }
    place();
    g.velVec?.set((x - X) / dt, 0, (z - Z) / dt);
    return true;
  }
  walk.walks = () => live() && !look;
  walk.indoors = true;
  walk.focusY = 1.48;
  function frame(cam, person) {
    if (!look && time.value > 4 && !caption.hidden) caption.hidden = true;
    if (look && (look.end < time.value || look.yaw !== s.camYaw || look.pitch !== s.camPitch || look.dist !== s.camDist)) endLook();
    let show = false;
    if (look) {
      const { p } = look,
        d = p.d * max(1, 0.815 / cam.aspect);
      const y = p.y + p.h;
      // Oblique sightline along the perch instead of looking through a mullion.
      aim.set(p.x, y, p.z).add(O);
      cam.position
        .set(
          p.x - p.side * d * 0.949,
          y + d * (p.kind === 'python' ? 0.67 : 0.15),
          p.z + d * (p.kind === 'marmoset' || p.kind === 'squirrel' ? -0.246 : 0.237),
        )
        .add(O);
    } else {
      const pitch = clamp(s.camPitch, -0.64, 0.87);
      dir.set(sin(s.camYaw) * cos(pitch), sin(pitch), cos(s.camYaw) * cos(pitch));
      aim.copy(world);
      aim.y += 1.47;
      let d = 0;
      if (!g.cj?.fp)
        while (d + 0.065 < min(s.camDist, 5.8)) {
          const t = d + 0.065,
            u = x + t * dir.x,
            v = z + t * dir.z;
          if (
            v >= 13.56 ||
            v <= end + 0.35 ||
            u <= boundary(-1, v) + 0.38 ||
            u >= boundary(1, v) - 0.38 ||
            floor(z) + 1.47 + t * dir.y < floor(v) + 0.48
          )
            break;
          d = t;
        }
      if (d > 0.72) {
        cam.position.copy(aim).addScaledVector(dir, d);
        show = true;
      } else {
        cam.position.copy(aim);
        aim.sub(dir);
      }
    }
    if (cam.near !== 0.028) {
      cam.near = 0.028;
      cam.updateProjectionMatrix();
    }
    cam.lookAt(aim);
    cam.updateMatrixWorld();
    if (person) {
      person.visible = show;
      person.position.copy(world);
      person.rotation.set(0, yaw, 0);
    }
  }
  function render(sc, cam) {
    if (sc !== g.scene || done) return original.call(R, sc, cam);
    if (!live()) {
      leave(true);
      return original.call(R, sc, cam);
    }
    const person = g.getPerson?.(),
      parent = person?.parent,
      visible = person?.visible,
      exposure = R.toneMappingExposure;
    const now = performance.now();
    time.value += (now - last) * 0.001;
    last = now;
    group?.update(time.value);
    try {
      frame(cam, person);
      if (person) scene.add(person);
      R.toneMappingExposure = 0.77;
      return original.call(R, scene, cam);
    } finally {
      R.toneMappingExposure = exposure;
      if (person) {
        if (parent) parent.add(person);
        else person.removeFromParent();
        person.visible = visible;
      }
    }
  }
  function leave(stay = false) {
    if (done) return;
    const backOut = stay !== true && live();
    done = true;
    if (R.render === render) R.render = original;
    company?.();
    bar?.dispose();
    caption?.remove();
    style?.remove();
    if (installed) {
      if (owns()) {
        if (backOut) {
          Object.assign(s, back);
          s.pos.copy(from);
          s.vy = 0;
          const person = g.getPerson?.();
          if (person) {
            person.visible = true;
            person.position.copy(from);
            person.rotation.set(0, s.yaw, 0);
          }
          g.velVec?.set(0, 0, 0);
          ctx.cue('door_close', 0.35);
        }
        if (camera.near === 0.028) {
          camera.near = near;
          camera.updateProjectionMatrix();
        }
      }
      if (s.home === home) s.home = null;
      if (s.seat === walk) s.seat = null;
      document.body.classList.remove('nd-in');
      if (!ctx.G()?.st?.home?.active) document.body.classList.remove('hm-in');
      closed();
    }
    group?.dispose();
    terrain?.dispose();
  }
  let last;
  try {
    group = await load(ctx, layout, here);
    if (!here()) return;
    terrain = hall(T, layout, tr, time);
    scene.background = new T.Color(0xd4e8e7);
    scene.fog = new T.Fog(0xd9e3da, 8, 55);
    const sun = new T.DirectionalLight(0xffecce, 1.86);
    sun.target.position.copy(O);
    sun.position.set(O.x - 9, O.y + 22, O.z + 12);
    scene.add(sun, sun.target, new T.HemisphereLight(0xf4fcff, 0xcfb69e, 1.963));
    for (const item of [terrain, group])
      if (item) {
        item.mesh.position.copy(O);
        scene.add(item.mesh);
      }
    if (!(await roomShaders(R, scene, camera, { guests: [g.getPerson?.()], quit: () => !here(), name: tr(door.name) })) || !here())
      return;
    style = document.createElement('style');
    style.textContent = 'body.nd-in #nd-ui{display:flex}body.nd-in #hm-ui{display:none!important}';
    style.textContent += `
     #nd-caption{position:fixed;z-index:32;left:50%;transform:translateX(-50%);bottom:13%;pointer-events:none;
       box-sizing:border-box;width:max-content;max-width:min(470px,75vw);padding:10px 16px;color:#f7faf7;
       background:#102b26e8;box-shadow:0 2px 10px #0002;border-radius:12px;font:500 14px/1.45 system-ui;
       text-align:center;text-wrap:balance;word-break:keep-all;overflow-wrap:anywhere}
     #nd-caption strong{display:block;color:#ffdc94;font-weight:700;margin-bottom:2px}
     .ui-modal #nd-caption,.map-open #nd-caption{display:none}
     @media(max-aspect-ratio:4/5){#nd-caption{bottom:auto;top:20%;max-width:89vw;padding:8px 12px;font-size:13px}}
     @media(max-height:510px){#nd-caption{bottom:5%;top:auto;max-width:40vw;font-size:12px;padding:6px 10px}
       .mb-touch #nd-caption{left:calc(50% - 32px);max-width:min(41vw,max(168px,100vw - 406px))}}
   `;
    caption = document.createElement('aside');
    caption.id = 'nd-caption';
    caption.setAttribute('role', 'status');
    document.body.append(caption);
    document.head.append(style);
    bar = indoorUi({ cls: 'hm-in', id: 'nd-ui', active: live, toast: (m) => g.toast?.(m), noOut: tr('밖으로 나가면 쓸 수 있어요') });
    original = R.render;
    s.home = home;
    s.seat = walk;
    installed = true;
    s.camYaw = 0;
    s.camPitch = 0.085;
    s.camDist = 3.1;
    g.velVec?.set(0, 0, 0);
    place();
    company = openPlace({ id: roomId('sight', 'neungdong-' + door.id, O.x, O.z), scene, o: O, at: { x: O.x, z: O.z } });
    last = performance.now();
    R.render = render;
    document.body.classList.add('hm-in', 'nd-in');
    bar.draw([icons[door.id], tr(door.name)], [['x', tr('밖으로 나가기'), () => leave()]]);
    ctx.cue('door_open', 0.4);
    describe(
      door.name,
      door.id === 'garden'
        ? '공사 전 식물원이에요. 온실을 지나 경사로를 오르면 2층 실내정원이 나와요.'
        : door.id === 'aviary'
          ? '오른쪽 유리 너머로 물가를 살펴보세요.'
          : '원숭이를 보고 경사로를 따라 2층으로 올라가 보세요.',
    );
    return { leave };
  } catch (e) {
    leave(false);
    throw e;
  } finally {
    if (!installed) leave(true);
  }
}
