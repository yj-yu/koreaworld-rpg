// Detailed Sangam bowl. The occupancy target is published by Seoul Facilities
// Corporation (introduce/history.jsp). Row pitches, colours and aisles are estimates.
// Coordinates come from gen_hero_stadiums.py --site, including the gap over the stairs.
import {
  Box3, BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, DynamicDrawUsage,
  Float32BufferAttribute, Group, InstancedBufferAttribute,
  LinearFilter, LinearMipmapLinearFilter, MeshBasicMaterial,
  InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Sphere, Vector3,
} from 'three';
import layout from './worldcup-layout.json' with { type: 'json' };

const { rings, portal, cut, north, aisle, lowerRows } = layout;
const capacity = 66704;
const blend = (a, b, t) => a + t * (b - a);
const along = (a,b,t) => [blend(a[0],b[0],t), blend(a[1],b[1],t), blend(a[2],b[2],t)];
const up = (a,h) => [a[0], a[1]+h, a[2]];

function surface() {
  const vertices = [], colors = [], indices = [];
  // The two sides of the mould share smooth normals within a shell. Keep
  // separate vertices on the rim, where the plastic turns a sharp corner.
  const shared = new Map();
  function quad(a,b,c,d, front, back=front, smooth=false) {
    if (smooth) {
      const [i,j,k,l] = [a,b,c,d].map((p,index) => {
        const key = p.join(',');
        if (!shared.has(key)) {
          shared.set(key,vertices.length/3);
          vertices.push(...p);
          const tone = index<2 ? front : back;
          colors.push(tone,tone,tone);
        }
        return shared.get(key);
      });
      indices.push(i,j,k,i,k,l);
      return;
    }
    const i = vertices.length/3;
    vertices.push(...a,...b,...c,...d);
    for (const k of [front,front,back,back]) {
      if (typeof k === 'number') colors.push(k,k,k);
      else colors.push(...k);
    }
    indices.push(i,i+1,i+2, i,i+2,i+3);
  }
  function finish(compact=false) {
    const g = new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    if (compact) {
      // Treads use linear colours and flat normals. Positions stay full precision.
      const normal = Int8Array.from(g.attributes.normal.array,n => Math.round(n*127));
      g.setAttribute('normal',new BufferAttribute(normal,3,true));
      g.setAttribute('color',new BufferAttribute(Uint8Array.from(colors,c => Math.round(c*255)),3,true));
    }
    return g;
  }
  return { quad, finish };
}

// One shared mould for each distance. The seat faces local +Z. A rolled lip,
// lumbar opening, side brackets and floor anchors remain visible from behind.
function mould(detail) {
  const { quad, finish } = surface();
  const n = [1,3,10][detail];
  const pan = (t,d) => [t*(.219-.027*d**6), .414+.031*t*t+.021*d*d,
    d*(.203-.025*t**6)];
  const back = (t,h) => [t*(.194+.03*Math.sin(h*2.45)),
    .517+h*(.373-.046*t**6), -.174-.07*h+.058*t*t-.022*Math.sin(h*Math.PI)];
  function shell(fn, bands, shade, offset) {
    const inside = p => [p[0],p[1]+offset[1],p[2]+offset[2]];
    for (let i=0;i<n;i++) {
      const l = 2*i/n-1, r = 2*(i+1)/n-1;
      for (let j=1;j<bands.length;j++) {
        const a=fn(l,bands[j-1]), b=fn(r,bands[j-1]), c=fn(r,bands[j]), d=fn(l,bands[j]);
        quad(a,b,c,d,shade[j-1],shade[j],true);
        if (detail<2) continue;
        const A=inside(a), B=inside(b), C=inside(c), D=inside(d);
        quad(B,A,D,C,.46,.66,true);
        if (i===0) quad(A,a,d,D,.64);
        if (i===n-1) quad(b,B,C,c,.64);
        if (j===1) quad(A,B,b,a,.56);
        if (j===bands.length-1) quad(d,c,C,D,1.15);
      }
    }
  }
  shell(pan, detail===2 ? [1,.8,.1,-1] : [1,-1],
    detail===2 ? [1.12,.9,.68,.36] : [.93,.52],[0,-.038,0]);
  shell(back, detail===2 ? [0,.4,.87,1] : [0,1],
    detail===2 ? [.53,.85,1,1.22] : [.62,1.04],[0,0,-.033]);
  if (!detail) return finish();
  function plate(x,w,y,h,z,d,k) {
    const a=[x-w,y,z+d], b=[x+w,y,z+d], c=[x+w,y,z-d], e=[x-w,y,z-d];
    for (const [l,r] of [[a,b],[b,c],[c,e],[e,a]]) quad(l,r,up(r,h),up(l,h),k*.54,k);
    quad(up(a,h),up(b,h),up(c,h),up(e,h),k);
  }
  plate(0,.045,0,.401,-.052,.056,.118);
  if (detail===2) {
    plate(0,.114,.001,.039,-.052,.124,.126);
    plate(0,.194,.325,.062,-.042,.066,.14);
    for (const s of [-1,1]) {
      plate(s*.159,.018,.351,.25,-.159,.026,.43);
      plate(s*.077,.012,.038,.017,.03,.012,.83);
      plate(s*.159,.012,.544,.023,-.123,.008,1.1);
    }
  }
  return finish();
}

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

// Small enamel numbers. Keep a single printable sheet for the entire stadium.
// Only the sections within reading distance need the corresponding quads.
function numberSheet() {
  const data = new Uint8Array(128*128*4);
  const glyphs = [
    [7,5,5,5,7], [2,6,2,2,7], [7,1,7,4,7], [7,1,7,1,7], [5,5,7,1,1],
    [7,4,7,1,7], [7,4,7,5,7], [7,1,2,2,2], [7,5,7,5,7], [7,5,7,1,7],
  ];
  for (let number=1;number<=64;number++) {
    const col = (number-1)%8, row = Math.floor((number-1)/8);
    for (let y=1;y<15;y++) for (let x=1;x<15;x++) {
      const at = ((16*row+15-y)*128+16*col+x)*4;
      const digit = number<10 ? number : x<8 ? Math.floor(number/10) : number%10;
      const u = x-(number<10 ? 6 : x<8 ? 4 : 9);
      const ink = u>=0 && u<3 && (glyphs[digit][Math.floor((y-3)/2)] & (4>>u));
      data.set(ink ? [3,5,8,255] : [187,194,188,255],at);
    }
  }
  const map = new DataTexture(data,128,128);
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Sixteen neighbouring seats move between the three shared meshes together.
// Each occupied slot holds exactly one run. Removing one fills its hole from
// the tail, so a change of detail never copies the rest of the stadium.
const runSize = 16;
const near = 12, middle = 44, hysteresis = 1.5;
const cells = (a, b, fn) => {
  for (let i=Math.floor(a/8); i<=Math.floor(b/8); i++) fn(i);
};

// Bound memory by counting runs that can reach each 8 m square, including
// the hysteresis margin. Ignoring height makes this conservative at both tiers.
function poolSize(runs,radius) {
  const counts = new Map();
  let maximum = 0;
  const r = radius+hysteresis;
  for (const {box:{min,max}} of runs) {
    cells(min.x-r,max.x+r,i => cells(min.z-r,max.z+r,j => {
      const key = i*256+j;
      const n = (counts.get(key) || 0)+runSize;
      counts.set(key,n);
      maximum = Math.max(n,maximum);
    }));
  }
  return maximum;
}

function seatPool(group, detail, material, size) {
  const mesh = new InstancedMesh(mould(detail),material,size);
  mesh.receiveShadow = true;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(size*3),3).setUsage(DynamicDrawUsage);
  // The coarse bound stays valid while individual runs move between meshes.
  mesh.boundingSphere = new Sphere(new Vector3(0,16,0),160);
  mesh.count = 0;
  group.add(mesh);
  return { mesh, detail, slots:[], first:size, end:0 };
}

function copyRun(run, to, slot) {
  const start = slot*runSize, source = run.slot*runSize;
  for (const key of ['instanceMatrix','instanceColor']) {
    const out = to.mesh[key], input = run.pool.mesh[key].array, n = out.itemSize;
    out.array.set(input.subarray(source*n,(source+runSize)*n),start*n);
  }
  to.slots[slot]=run;
  run.pool=to;
  run.slot=slot;
  to.first=Math.min(to.first,start);
  to.end=Math.max(to.end,start+runSize);
}

function moveRun(run, to) {
  const from=run.pool, hole=run.slot;
  copyRun(run,to,to.slots.length);
  const tail=from.slots.pop();
  if (tail!==run) copyRun(tail,from,hole);
}

function upload(pool) {
  const { mesh, slots, first, end } = pool;
  const count = slots.length*runSize;
  mesh.count=count;
  mesh.visible=count>0;
  if (end>first) {
    for (const a of [mesh.instanceMatrix,mesh.instanceColor]) {
      // A culled mesh may still have a previous upload pending.
      if (a.updateRanges.length) {
        a.clearUpdateRanges();
        a.addUpdateRange(0,count*a.itemSize);
      } else a.addUpdateRange(first*a.itemSize,(end-first)*a.itemSize);
      a.needsUpdate=true;
    }
    pool.first=mesh.instanceMatrix.count;
    pool.end=0;
  }
}

// One reusable sheet of quads for the numbers within reading distance.
function numberPlates(group, size) {
  const g=new BufferGeometry(), indices=[];
  const positions=new Float32BufferAttribute(size*12,3).setUsage(DynamicDrawUsage);
  const uv=new Float32BufferAttribute(size*8,2).setUsage(DynamicDrawUsage);
  for (let i=0;i<size*4;i+=4) indices.push(i,i+1,i+2,i,i+2,i+3);
  g.setAttribute('position',positions);
  g.setAttribute('uv',uv);
  g.setIndex(indices);
  g.setDrawRange(0,0);
  const mesh=new Mesh(g,new MeshBasicMaterial({map:numberSheet()}));
  mesh.frustumCulled=false;
  group.add(mesh);
  const corners=[[0,0],[1,0],[1,1],[0,1]], matrix=new Matrix4(), p=new Vector3();
  return {
    update(pool,eye,light,moved) {
      mesh.material.color.setScalar(.82-.58*light);
      if (!moved) return;
      let k=0;
      for (const run of pool.slots) {
        if (run.box.distanceToPoint(eye)>7) continue;
        for (let i=0;i<runSize;i++) {
          pool.mesh.getMatrixAt(run.slot*runSize+i,matrix);
          const number=run.numbers[i]-1, x=number%8, y=Math.floor(number/8);
          for (const [s,t] of corners) {
            p.set((s-.5)*.096,.798+t*.05,-.234-t*.003).applyMatrix4(matrix);
            positions.setXYZ(k,p.x,p.y,p.z);
            uv.setXY(k++,(x+.12+.76*s)/8,(y+.12+.76*t)/8);
          }
        }
      }
      mesh.visible=k>0;
      g.setDrawRange(0,k/4*6);
      if (k) for (const a of [positions,uv]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0,k*a.itemSize);
        a.needsUpdate=true;
      }
    },
    dispose() {
      mesh.material.map.dispose();
      mesh.material.dispose();
      g.dispose();
    },
  };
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
  const color = new Color(), matrix = new Matrix4(), pos = new Vector3();
  const far = seatPool(group,0,shell,capacity);
  const rowCounts = new Map();
  let used=0, seats=0, seed=2002, run;
  for (const [index,block] of blocks.entries()) {
    for (const { x,y,z,dx,dz,offset,usable,shade,section,row } of block) {
      used+=usable;
      const count=Math.round(used*capacity/length)-seats;
      const key = 64*(32*Math.floor(index/32)+section)+row;
      const first = (rowCounts.get(key) ?? 0)+1;
      rowCounts.set(key,first+count-1);
      const pitch=usable/count, w=Math.min(1.08,pitch/.474);
      for (let j=0;j<count;j++) {
        if (seats%runSize===0) {
          run={pool:far,slot:far.slots.length,box:new Box3(),numbers:new Uint8Array(runSize)};
          far.slots.push(run);
        }
        const t=offset+(j+.5)*pitch;
        pos.set(x+dx*t,y,z+dz*t);
        run.box.expandByPoint(pos);
        matrix.set(dx*w,0,-dz,pos.x, 0,1,0,y, dz*w,0,dx,pos.z, 0,0,0,1);
        seed = (Math.imul(1664525,seed)+1013904223)>>>0;
        run.numbers[seats%runSize] = first+j;
        far.mesh.setMatrixAt(seats,matrix);
        far.mesh.setColorAt(seats++,color.copy(palette[seed%palette.length]).multiplyScalar(shade));
      }
    }
  }
  const runs=far.slots.slice();
  const pools=[far,seatPool(group,1,shell,poolSize(runs,middle)),seatPool(group,2,shell,poolSize(runs,near))];
  const tags=numberPlates(group,poolSize(runs,7));
  const last=new Vector3(Infinity,Infinity,Infinity);
  parent.add(group);
  return {
    update(eye,light) {
      pos.subVectors(eye,parent.position);
      shell.emissiveIntensity = 1.21*light;
      stone.emissiveIntensity = .66*light;
      const moved=last.distanceToSquared(pos)>.75**2;
      if (moved) {
        last.copy(pos);
        // Release slots before occupying new ones, including on a teleport.
        for (const run of runs) {
          const d=run.box.distanceToPoint(pos);
          const level=run.pool.detail;
          run.next=d<near+(level===2 ? hysteresis : 0) ? 2
            : d<middle+(level>=1 ? hysteresis : 0) ? 1 : 0;
          if (run.next!==level && level) moveRun(run,far);
        }
        for (const run of runs) if (run.next && run.pool===far) moveRun(run,pools[run.next]);
        for (const pool of pools) upload(pool);
      }
      tags.update(pools[2],pos,light,moved);
    },
    dispose() {
      group.removeFromParent();
      for (const {mesh} of pools) {
        mesh.dispose();
        mesh.geometry.dispose();
      }
      tags.dispose();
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
