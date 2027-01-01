// The zoo is a local sight. No new clock, saved state or global interaction listener.
import { visitor } from '../lib/visitor.js';
import { doors } from './neungdong/doors.js';
import { airNow } from '../gardens/weather.js';
import { open, outside } from './neungdong/plan.js';
import { grounds } from './neungdong/grounds.js';
import { animals } from './neungdong/animals.js';

const notes = {
  meerkat: '뒷발로 일어선 미어캣이 고개를 돌려 주위를 살펴요.',
  otter: '작은발톱수달은 앞발로 물속 돌 틈을 더듬어 먹이를 찾아요.',
  gibbon: '은색기번은 긴 팔로 나뭇가지에 매달려요. 꼬리가 없는 유인원이에요.',
  elephant: '아시아코끼리의 코끝을 보세요. 코로 물을 빨아들여 입으로 옮겨요.',
  bear: '반달가슴곰이 몸을 돌리면 가슴의 밝은 반달무늬를 찾아보세요.',
  fox: '붉은여우의 꼬리 끝은 무슨 색일까요? 몸을 돌릴 때 흰 털을 찾아보세요.',
  pony: '미니말의 갈기와 긴 꼬리를 살펴보세요. 꼬리로 날벌레를 쫓아요.',
  alpaca: '알파카의 짧고 곧은 귀와 목을 덮은 부드러운 털을 살펴보세요.',
  kangaroo: '붉은캥거루는 굵은 꼬리로 균형을 잡으며 두 뒷발로 뛰어요.',
  seal: '점박이물범은 뒷지느러미를 좌우로 저어 헤엄쳐요.',
};

export async function create(ctx) {
  const g = ctx.G(),
    { scene, signal } = ctx;
  // Both sides of the 2 km tile seam are visible from the central path.
  await Promise.all([8900, 9200].flatMap((x) => [1940, 2135].map((z) => g.streamer.ensureArrivalGround?.(x, z))));
  if (signal.aborted) return;
  const response = await fetch(new URL('../models/neungdong-herd.bin', import.meta.url), { signal });
  if (!response.ok) throw Error('Cannot load zoo mesh: ' + response.status);
  const buffer = await response.arrayBuffer();
  if (signal.aborted) return;
  const park = grounds(ctx);
  let group;
  try {
    group = animals(ctx.THREE, park.pens, buffer);
  } catch (e) {
    park.dispose();
    throw e;
  }
  const walls = park.pens.map((y) => y.wall),
    coll = g.streamer.collider;
  let time = 0,
    elapsed = 0,
    temp = airNow(g).celsius,
    dead = false;
  let watch, loading, room;
  async function enter(door) {
    if (dead || room || loading || !ctx.foot || ctx.st.home) return;
    const current = visitor(ctx);
    const here = () => !dead && current() && ctx.foot && !ctx.st.home && Math.hypot(ctx.P.x - door.x, ctx.P.z - door.z) <= 4.5;
    if (!here()) return;
    if (door.id !== 'garden' && !open(ctx.hour)) return ctx.say('동물원 관람 시간은 오전 10시부터 오후 5시까지예요.');
    loading = true;
    try {
      const { visit } = await import('./neungdong/visit.js');
      if (here())
        room = await visit(
          ctx,
          door,
          () => here() && (door.id === 'garden' || open(ctx.hour)),
          () => {
            room = null;
          },
        );
    } catch (e) {
      if (here()) {
        console.warn('[neungdong]', e);
        ctx.say('전시실을 불러오지 못했어요. 다시 시도해 주세요.');
      }
    } finally {
      loading = false;
    }
  }
  function stopWatching() {
    if (ctx.st.watchAnimal === watch) delete ctx.st.watchAnimal;
    watch = null;
  }
  function observe(p) {
    const { st, P } = ctx;
    // Pairs travel in parallel lanes. Follow the animal nearest the
    // visitor so its companion never crosses between it and the lens.
    const residents = group.herd.filter((a) => a.pen === p);
    const animal = residents[Math.floor(residents.length / 2)].root;
    const { x, z } = P;
    const { camYaw, camPitch, camDist } = st;
    // Frame the subject from the public side, just past the bars. Leave
    // the player's own view settings intact and yield on the first input.
    const [height, range] = {
      elephant: [1.39, 5.57],
      bear: [0.64, 2.93],
      gibbon: [-0.09, 2.44],
      meerkat: [0.21, 0.91],
      otter: [0.063, 1.62],
      seal: [0.104, 2.84],
      pony: [0.74, 2.83],
      alpaca: [0.83, 2.88],
      fox: [0.33, 1.62],
      kangaroo: [0.76, 2.97],
    }[p.kind];
    let remaining = 5;
    watch = (camera, target, dt) => {
      remaining -= dt;
      if (
        remaining <= 0 ||
        !ctx.foot ||
        !outside(p, ctx.hour, temp) ||
        Math.hypot(ctx.P.x - x, ctx.P.z - z) > 0.08 ||
        st.camYaw !== camYaw ||
        st.camPitch !== camPitch ||
        st.camDist !== camDist ||
        st.hallEye ||
        signal.aborted
      )
        return stopWatching();
      const d = range * Math.max(1, 0.89 / camera.aspect);
      const a = animal.position;
      const u = (a.x - p.x) * Math.cos(p.yaw) - (a.z - p.z) * Math.sin(p.yaw);
      const v = (a.x - p.x) * Math.sin(p.yaw) + (a.z - p.z) * Math.cos(p.yaw);
      const lead = Math.sin(animal.rotation.y - p.yaw) * range * 0.41;
      // On narrow displays the whole elephant fits only from above
      // the low rail. Its trunk extends farther than the rump.
      const elephant = p.kind === 'elephant';
      const [X, Z] = p.at(Math.max(-p.a * 0.68, Math.min(p.a * 0.68, u + lead)), elephant ? v + d : Math.min(p.b - 0.35, v + d));
      const centre = elephant ? 0.53 : 0;
      camera.position.set(X, a.y + height + d * 0.219, Z);
      target.set(
        a.x + centre * Math.sin(animal.rotation.y),
        a.y + height + (camera.aspect > 1 ? 0.115 : 0.023) * range,
        a.z + centre * Math.cos(animal.rotation.y),
      );
    };
    st.watchAnimal = watch;
  }
  group.update(time, ctx.hour, temp);
  scene.add(park.mesh, group.mesh);
  coll.addExtra(walls);
  return {
    poll() {
      temp = airNow(g).celsius;
      group.update(time, ctx.hour, temp);
    },
    tick(dt) {
      park.time.value = (park.time.value + dt) % 4096;
      if (!open(ctx.hour)) {
        group.mesh.visible = false;
        return;
      }
      time += dt;
      elapsed += dt;
      if (elapsed < (ctx.low ? 1 / 24 : 1 / 48)) return;
      elapsed = 0;
      group.update(time, ctx.hour, temp);
    },
    near(x, z, out) {
      if (dead || !ctx.foot || watch || room || loading) return;
      for (const door of doors) {
        const d = Math.hypot(x - door.x, z - door.z);
        if (d <= 4.5)
          out.push({
            kind: 'sight',
            placeId: 'neungdong-zoo',
            s: door.id,
            x: door.x,
            z: door.z,
            d,
            r: 4.5,
            icon: door.id === 'garden' ? '🌿' : '🚪',
            label:
              door.id === 'garden'
                ? ctx.tr('식물원 입장 (공사 전 모습)')
                : ctx.tr('{name} 입장하기').replace('{name}', ctx.tr(door.name)),
            run: () => enter(door),
          });
      }
      for (const p of park.pens) {
        const [sx, sz] = p.sign,
          d = Math.hypot(x - sx, z - sz);
        if (d > 3.6) continue;
        out.push({
          kind: 'sight',
          placeId: 'neungdong-zoo',
          s: p.kind,
          x: sx,
          z: sz,
          d,
          r: 3.6,
          icon: '🔎',
          label: ctx.tr('{name} 관찰하기').replace('{name}', ctx.tr(p.name)),
          run() {
            if (dead || signal.aborted || !ctx.foot || Math.hypot(ctx.P.x - sx, ctx.P.z - sz) > 3.6) return;
            if (!open(ctx.hour)) return ctx.say('동물원 관람 시간은 오전 10시부터 오후 5시까지예요.');
            if (!outside(p, ctx.hour, temp))
              return ctx.say(ctx.tr('지금은 실내에서 쉬어요. 기온이 {n}℃ 이상이면 밖으로 나와요.').replace('{n}', p.cold));
            observe(p);
            ctx.say(notes[p.kind]);
          },
        });
      }
    },
    dispose() {
      if (dead) return;
      dead = true;
      room?.leave(true);
      stopWatching();
      coll.removeExtra(walls);
      scene.remove(group.mesh, park.mesh);
      group.dispose();
      park.dispose();
    },
  };
}
