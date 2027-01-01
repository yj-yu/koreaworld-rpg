import { postScene } from './post-scene.js';
import { suspects } from './tracking.js';
import { floodScene } from './river.js';
import { companion } from './dusk.js';
import { COATS } from '../cat-core.js';
import { createCat } from '../../street/cat.js';
import { kit, backdrop } from './props.js';
import { trace } from './stride.js';
import { passing, present, sunny, heatMark, raining } from './day.js';

function neighbour(T, clothes, crouch) {
  const m = kit(T);
  const skin = 0xe0a175, hair = 0x3e3436, pants = 0x364259, shoes = 0xffebd2;
  const hips = crouch ? .49 : .86, shoulders = crouch ? .94 : 1.37;
  const lean = crouch ? .18 : 0;
  for (const sign of [-1, 1]) {
    const x = .12 * sign;
    const knee = [x * 1.24, .49, crouch ? .36 : .04];
    m.ball(shoes, x, .064, .05, .145, .125, .28);
    m.pipe(pants, .072, [x, .11, 0], knee);
    m.ball(pants, ...knee, .15);
    m.pipe(pants, .09, knee, [x, hips, 0]);
    const elbow = [sign * .26, shoulders - .25, lean + .12];
    const hand = [sign * .21, shoulders - .48, crouch ? .51 : .035];
    m.pipe(clothes, .076, [sign * .19, shoulders, lean], elbow);
    m.ball(clothes, ...elbow, .15);
    m.pipe(clothes, .064, elbow, hand);
    m.ball(skin, ...hand, .105, .14, .115);
  }
  m.ball(pants, 0, hips, 0, .41, .26, .29);
  m.pipe(clothes, .2, [0, hips, 0], [0, shoulders, lean]);
  m.ball(clothes, 0, shoulders, lean, .49, .24, .32);
  m.pipe(skin, .07, [0, shoulders, lean], [0, shoulders + .19, lean + .04]);
  m.ball(skin, 0, shoulders + .25, lean + .05, .277, .333, .282);
  m.ball(hair, 0, shoulders + .329, lean + .02, .305, .236, .3);
  for (const x of [-.054, .054]) m.ball(hair, x, shoulders + .25, lean + .18, .023);
  m.finish();
  return m;
}

function marker(T, radius, color) {
  const mesh = new T.Mesh(new T.RingGeometry(radius * .82, radius, 32),
    new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: true, opacity: .9 }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function buildScene(T, renderer, block) {
  const world = new T.Scene();
  world.background = new T.Color(0xe4dcc7);
  const cam = new T.OrthographicCamera(-7, 7, 5, -5, .1, 80);
  const sky = new T.HemisphereLight(0xfff4dc, 0xbcb3cc, 1.82);
  const sun = new T.DirectionalLight(0xffebc2, 2.28);
  sun.position.set(-4, 9, 5);
  world.add(sky, sun, sun.target);
  const scenery = backdrop(T, block);
  scenery.group.name = 'alley-scenery';
  const models = [scenery, neighbour(T, 0x36857c, false), neighbour(T, 0x36857c, true)];
  const bystanders = block.visitors.map((_, i) => neighbour(T, [0xc26650, 0xa99554, 0x647882][i % 3], false));
  models.push(...bystanders);
  for (const model of models) world.add(model.group);
  const animal = new T.Group();
  world.add(animal);
  const coat = COATS.find(c => c.id === block.coat) || COATS[0];
  const cat = createCat(T, animal, coat, { x: 0, y: 0, z: 0 }, () => 0, () => false);
  const little = block.kitten || block.search ? companion(T, world, block) : null;
  const post = block.post ? postScene(T, world, block) : null;
  const river = block.flood ? floodScene(T, world, block) : null;
  const warm = block.pads.filter(p => p.heat).map(p => {
    const light = marker(T, .34, 0xffbd3b);
    light.position.set(p.x, p.y + .023, p.z);
    world.add(light);
    return { p, light };
  });
  const focus = marker(T, .36, 0xfff5d4);
  const bowl = new T.Mesh(new T.CylinderGeometry(.17, .128, .09, 16),
    new T.MeshStandardMaterial({ color: 0xb63f37 }));
  const target = block.byId.get(block.guest.at);
  bowl.position.set(target.x, target.y + .05, target.z + .24);
  world.add(focus, bowl);
  const rain = new T.BufferGeometry();
  const streaks = [];
  for (let i = 0; i < 200; i++) {
    const x = (i * 113 % 211) / 211 * 12 - 6;
    const y = (i * 67 % 197) / 197 * 4;
    const z = (i * 31 % 223) / 223 * 8 - 4;
    streaks.push(x - .014, y, z, x + .014, y, z, x - .04, y + .18, z + .027);
  }
  rain.setAttribute('position', new T.Float32BufferAttribute(streaks, 3));
  rain.computeVertexNormals();
  const drops = new T.Mesh(rain, new T.MeshBasicMaterial({ color: 0xc2daee, side: T.DoubleSide }));
  world.add(drops);
  const cursor = new T.Vector3();
  let angle = .16, overhead = false, ratio = 1.5;
  function frame() {
    const pitch = overhead ? 1.41 : .75;
    const h = Math.max(5.08, 7.2 / ratio);
    Object.assign(cam, { top: h, bottom: -h, left: -h * ratio, right: h * ratio });
    cam.position.set(Math.sin(angle) * Math.cos(pitch) * 22, 1.1 + Math.sin(pitch) * 22, Math.cos(angle) * Math.cos(pitch) * 22);
    cam.lookAt(0, 1.1, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  frame();

  function pose(state, motion, dt) {
    const at = block.byId.get(state.at);
    const p = motion || at;
    // Animation owns the translation. Sample the shared gait in a local
    // frame and rotate the whole rig, including all four paw instances.
    const pair = !motion && (state.kitten === state.at || (block.search && state.result === 'home'));
    animal.position.set(p.x - (pair ? .17 : 0), p.y + (block.kitten && state.result === 'home' ? .14 : 0), p.z);
    animal.rotation.set(motion?.pitch || 0, motion?.yaw ?? .18, 0, 'YXZ');
    cat.v = motion?.speed || 0;
    cat.eat = !river && !block.kitten && state.result === 'home';
    cat.x = cat.z = cat.y = cat.yaw = 0;
    cat.to = cat.v ? { x: 0, z: 3 } : null;
    cat.speed = cat.v;
    if (!cat.v) cat.set(cat.eat ? 'eat' : 'sit');
    cat.step(Math.min(dt, .04));
    animal.translateZ(-cat.z);
    focus.position.set(at.x, at.y + .018, at.z);
    focus.visible = !motion;
  }
  function draw(state, motion = null, dt = 0) {
    const wet = raining(block, state.turn);
    world.background.setHex(wet ? 0xa4bdc9 : 0xf5dfbd);
    sun.intensity = wet ? .78 : 2.28;
    sun.position.x = 8 * (state.turn / block.turns - .5);
    sky.intensity = wet ? 1.49 : 1.82;
    drops.visible = wet;
    models[1].group.visible = present(block, state.turn) && !state.trust;
    models[2].group.visible = state.trust > 0 && present(block, state.turn);
    for (const model of models.slice(1, 3)) {
      model.group.position.set(target.x - .43, target.y, target.z - .3);
      model.group.rotation.y = .77;
    }
    bowl.visible = state.trust > 1;
    bystanders.forEach(({ group }, i) => {
      const pad = block.byId.get(block.visitors[i].at);
      group.visible = passing(block, pad.id, state.turn) && pad.id !== state.at && pad.id !== state.kitten;
      group.position.set(pad.x, pad.y, pad.z);
      group.rotation.y = i % 2 ? -.8 : .9;
    });
    for (const { p, light } of warm) {
      const visited = !!(state.found & heatMark(block, p));
      light.visible = visited || sunny(p, state.turn);
      light.material.color.setHex(visited ? 0x37e1b6 : 0xffbd3b);
    }
    if (river) {
      models[1].group.visible = models[2].group.visible = false;
      world.background.setHex(0xb1cdd8);
      river.draw(state);
    }
    if (post) {
      models[1].group.visible = models[2].group.visible = false;
      world.background.setHex(0x313958);
      sky.color.setHex(0x9baafc);
      sky.intensity = 1.16;
      sun.intensity = wet ? .72 : 1.06;
      post.draw(state);
    }
    if (block.search) {
      models[1].group.visible = models[2].group.visible = false;
      const places = suspects(block, state.found);
      little.reveal(places.length === 1 ? places[0] : null, state, dt);
    } else if (little) {
      models[1].group.visible = models[2].group.visible = false;
      world.background.setHex(wet ? 0x293950 : 0x414063);
      sun.color.setHex(0xffc68e);
      sun.intensity = wet ? 1.04 : 1.74;
      sky.color.setHex(0xa4b4fa);
      sky.intensity = 1.28;
      little.draw(state, motion?.kitten ? motion : null, dt);
    }
    pose(state, motion?.kitten ? null : motion, dt);
    renderer.render(world, cam);
  }

  return {
    draw,
    resize(w, h) {
      ratio = w / h;
      renderer.setSize(w, h, false);
      frame();
    },
    rotate(delta) {
      if (delta) angle += delta * .45;
      else overhead = !overhead;
      frame();
    },
    project(p) {
      cursor.set(p.x, p.y + .08, p.z).project(cam);
      return [(1 + cursor.x) * 50, (1 - cursor.y) * 50];
    },
    dispose() {
      post?.dispose();
      river?.dispose();
      little?.dispose();
      cat.free();
      for (const model of models) model.dispose();
      for (const o of [focus, bowl, drops, ...warm.map(w => w.light)]) {
        o.geometry.dispose();
        o.material.dispose();
      }
      sun.shadow.dispose();
      world.clear();
    },
  };
}

// A single cancellable flight. No active animation loop between actions.
export function crossing(path, draw, finish, scheduler = globalThis) {
  let id, start, last, stopped = false;
  function frame(time) {
    if (stopped) return;
    if (start === undefined) start = last = time;
    const sample = trace(path, (time - start) / 1000);
    if (path.kitten) {
      sample.kitten = true;
      sample.progress = Math.min(1, (time - start) / (1000 * path.duration));
    }
    draw(sample, (time - last) / 1000);
    last = time;
    if (sample.done) {
      stopped = true;
      finish();
    } else id = scheduler.requestAnimationFrame(frame);
  }
  id = scheduler.requestAnimationFrame(frame);
  return () => {
    stopped = true;
    scheduler.cancelAnimationFrame(id);
  };
}
