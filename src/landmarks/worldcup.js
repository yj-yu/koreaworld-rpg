// Detailed Sangam bowl. The occupancy target is published by Seoul Facilities
// Corporation (introduce/history.jsp). Row pitches, colours and aisles are estimates.
// Coordinates come from gen_hero_stadiums.py --site, including the gap over the stairs.
import { Color, DoubleSide, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { seatBank, surface } from './grandstand.js';
import layout from './worldcup-layout.json' with { type: 'json' };

const { rings, portal, cut, north, aisle, lowerRows } = layout;
const capacity = 66704;
const blend = (a, b, t) => a + t * (b - a);
const along = (a,b,t) => [blend(a[0],b[0],t), blend(a[1],b[1],t), blend(a[2],b[2],t)];
const up = (a,h) => [a[0], a[1]+h, a[2]];

function stands() {
  const { quad, finish } = surface();
  const blocks = Array.from({length:rings.length}, () => []);
  const amber = [.67,.39,.064];
  let length = 0;
  // The narrow steel rail separates the cross aisle from the pitch.
  for (let i=0;i<rings.length;i++) {
    const a = rings[i], b = rings[(i+1)%rings.length];
    let l = [a[0],2.55,a[1]], r = [b[0],2.55,b[1]];
    const width = Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (i===north-1) r = along(r,l,portal/width);
    if (i===north) l = along(l,r,portal/width);
    for (const h of [.48,.88]) {
      quad(up(l,h),up(r,h),up(r,h+.049),up(l,h+.049),.092,.42);
      quad(up(l,h+.049),up(r,h+.049),up(along(r,[b[2],2.55,b[3]],.02),h+.049),
        up(along(l,[a[2],2.55,a[3]],.02),h+.049),.38);
    }
    const n = Math.ceil(width/2);
    for (let j=0;j<=n;j++) {
      const p=along(l,r,j/n), q=along(l,r,j/n+.055/width);
      quad(p,q,up(q,.9),up(p,.9),.081,.29);
    }
  }
  for (const tier of [0,1]) {
    const rows = tier ? 33 : lowerRows, base = tier ? 16.47 : 2.55;
    const rise = ((tier ? 29.3 : 12.4)-base)/rows;
    const k = tier ? 6 : 2;
    const row = (r,t,y) => [blend(r[k],r[k+2],t), y, blend(r[k+1],r[k+3],t)];
    for (let j=0;j<rows;j++) {
      const y = base+(j+1)*rise+.043;
      for (let i=0;i<rings.length;i++) {
        const a = rings[i], b = rings[(i+1)%rings.length];
        const left = !(i%2), boundary = (left ? i : i+1)%rings.length;
        const door = !tier && boundary===north && j<rows*cut;
        const board = tier && (boundary===north || boundary===north-32) && j>=15;
        const opening = boundary%4===2 && boundary!==north && j>=8 && j<15;
        const l = row(a,j/rows,y), r = row(b,j/rows,y);
        const L = row(a,(j+1)/rows,y), R = row(b,(j+1)/rows,y);
        const p = along(l,L,.53), q = along(r,R,.53);
        const dist = (s,t) => Math.hypot(t[0]-s[0],t[2]-s[2]);
        const span = dist(p,q);
        const dx=(q[0]-p[0])/span, dz=(q[2]-p[2])/span;
        // The opening stays vertical as the ring widens with each step.
        const gap = door ? portal+.02 : board ? 13.15 : opening ? 1.64 : aisle;
        const edge = (s,t) => along(s,t,Math.min(1,gap/dist(s,t)));
        const f = left ? edge(l,r) : edge(r,l);
        const g = left ? edge(L,R) : edge(R,L);
        const start = left ? f : l, end = left ? r : f;
        // Bake ambient occlusion into the tread under the row of seats.
        const backL=left ? g : L, backR=left ? R : g;
        const shadowL=along(start,backL,.55), shadowR=along(end,backR,.55);
        quad(start,end,shadowR,shadowL,.185,.026);
        quad(shadowL,shadowR,backR,backL,.026,.054);
        const drop = j===0 ? rise+.052 : rise;
        quad(up(start,-drop),up(end,-drop),end,start,.063,.145);
        if (door) {
          quad(up(f,-rise),up(g,-rise),g,f,.14,.32);
        } else {
          // Split each aisle into two shallower steps with contrasting noses.
          const a0=left ? l : f, b0=left ? f : r, a1=left ? L : g, b1=left ? g : R;
          const shade = opening || board ? .012 : .33;
          for (const w of [0,.5]) {
            const h = (w-.5)*rise;
            const s=up(along(a0,a1,w),h), t=up(along(b0,b1,w),h);
            const u=up(along(a0,a1,w+.5),h), v=up(along(b0,b1,w+.5),h);
            const skirt = w===0 ? drop-rise/2 : rise/2;
            quad(up(s,-skirt),up(t,-skirt),up(t,-.023),up(s,-.023),shade*.22,shade*.58);
            quad(up(s,-.023),up(t,-.023),t,s,opening || board ? shade : amber);
            quad(s,t,along(t,v,.136),along(s,u,.136),opening || board ? shade : amber);
            quad(along(s,u,.136),along(t,v,.136),v,u,shade,shade*.66);
          }
          const half = along(f,g,.5);
          quad(up(f,-rise/2),up(half,-rise/2),half,f,.096,.19);
          if (!tier && boundary%4===0 && left && j>=1 && j<rows-1) {
            // Slender handrail on the right of each walkable lower aisle.
            const rail = (t,h) => up(along(f,g,t),h+rise*t);
            quad(rail(0,.78),rail(1,.78),rail(1,.83),rail(0,.83),.114,.52);
            quad(rail(0,.83),rail(1,.83),along(rail(1,.83),up(L,.83+rise),.052),
              along(rail(0,.83),up(l,.83),.052),.45);
            if (j%3===1 || j===rows-2)
              quad(rail(0,-.14),rail(.084,-.14),rail(.084,.81),rail(0,.81),.118,.35);
          }
          if (opening) {
            quad(up(f,-rise),up(g,-rise),up(g,.46),up(f,.46),.09,.4);
            quad(up(f,.64-rise),up(g,.64),up(g,.7),up(f,.7-rise),.28,.52);
            if (!(j%2)) quad(up(f,.44-rise),up(along(f,g,.08),.44-rise),up(along(f,g,.08),.68-rise),up(f,.68-rise),.27);

            if (j===14) {
              quad(up(a1,-2.2),up(b1,-2.2),up(b1,.08),up(a1,.08),.008);
              quad(up(a1,.08),up(b1,.08),up(b1,.28),up(a1,.28),.34);
              quad(up(a1,.72),up(b1,.72),up(b1,.78),up(a1,.78),.24,.41);
              quad(up(a1,.23),up(along(a1,b1,.036),.23),up(along(a1,b1,.036),.78),up(a1,.78),.24);
            }
          }
        }
        const usable = span-gap-.055;
        if (usable<.37) continue;
        const block = blocks[32*tier+Math.floor(boundary/2)];
        block.push({ x:p[0], y, z:p[2], dx, dz, offset:left ? gap+.032 : .023,
          usable, row:j, section:Math.floor(i/2), shade:(1-.31*j/rows)*(tier ? .8 : .9) });
        length += usable;
      }
    }
  }
  return { blocks, length, steps:finish(true) };
}

function buildWorldcupBowl(parent) {
  const group = new Group();
  group.name = 'Sangam stands';
  const { blocks, length, steps } = stands();
  const finish = roughness => new MeshStandardMaterial({
    vertexColors:true, roughness, side:DoubleSide, emissive:0x303642, emissiveIntensity:0,
  });
  const shell = finish(.6), stone = finish(.96);
  const stairs = new Mesh(steps,stone);
  stairs.receiveShadow = true;
  group.add(stairs);
  const palette = [0x3c4351,0x505867,0x666f7c,0x79828e,0x9198a1,0x9ba4ae,0xb8bdc1].map(c => new Color(c));
  const color = new Color(), pos = new Vector3(), bank = seatBank(group,capacity,shell);
  const rowCounts = new Map();
  let used=0, seats=0, seed=2002;
  for (const [index,block] of blocks.entries()) {
    for (const { x,y,z,dx,dz,offset,usable,shade,section,row } of block) {
      used+=usable;
      const count=Math.round(used*capacity/length)-seats;
      const key = 64*(32*Math.floor(index/32)+section)+row;
      const first = (rowCounts.get(key) ?? 0)+1;
      rowCounts.set(key,first+count-1);
      const pitch=usable/count, w=Math.min(1.08,pitch/.474);
      for (let j=0;j<count;j++) {
        const t=offset+(j+.5)*pitch;
        seed = (Math.imul(1664525,seed)+1013904223)>>>0;
        bank.add(x+dx*t,y,z+dz*t,dx,dz,w,first+j,color.copy(palette[seed%palette.length]).multiplyScalar(shade));
        seats++;
      }
    }
  }
  const chairs=bank.finish();
  parent.add(group);
  return {
    update(eye,light) {
      stone.emissiveIntensity = .66*light;
      chairs.update(pos.subVectors(eye,parent.position),light);
    },
    dispose() {
      group.removeFromParent();
      chairs.dispose();
      steps.dispose();
      shell.dispose();
      stone.dispose();
    },
  };
}

export function visitWorldcup(e, eye, light, visible) {
  const p = e.nearGroup.position;
  const distance = Math.hypot(eye.x-p.x,eye.y-p.y,eye.z-p.z);
  if (!visible || distance>360) {
    e.bowl?.dispose();
    e.bowl = null;
  } else if (distance<315 || e.bowl) {
    e.bowl ??= buildWorldcupBowl(e.nearGroup);
    e.bowl.update(eye,light);
  }
}
