// The shipping wheel rig is the source of part membership. Probe a clone,
// then use the original unturned body for axle centres and colour masks.
import { BoxGeometry, Color, MeshStandardMaterial } from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { wheelRig } from '../../../public/app-ext/fleet-wheels.js';
import makeRoadTools from '../../../public/traffic-ext/sign-wheel.js';
import { finishCar } from '../../../src/fleet/exterior.js';

const tau = Math.PI*2;
const palette = new Map();
function rgb(value) {
  if (!palette.has(value)) palette.set(value,new Color(value).toArray());
  return palette.get(value);
}
const profiles = [
  ['Trim',.57,.03], ['Paint',.255,.29], ['Glazing',.105,.08],
  ['Head',.18,.04,[.78,.91,1]], ['Tail',.18,.04,[.38,.003,.008]],
  ['Rubber',.78,.02], ['Alloy',.28,.72], ['Caliper',.39,.36], ['Street wheel',.54,.13],
];

export function measureWheels(model,geometry) {
  const axle = model.u?.wheelContact;
  if (!axle) return;
  const copy = { geometry, userData:{} };
  const turn = wheelRig({ userData:model.u, getObjectByName:() => copy });
  if (!turn) throw Error('Missing wheel rig for ' + model.n);
  const travel = .7;
  turn(travel,.1);
  const pos = geometry.getAttribute('position'), moved = copy.geometry.getAttribute('position');
  const bits = new Uint8Array(pos.count);
  for (const key of ['position','normal']) {
    const p = geometry.attributes[key].array, q = copy.geometry.attributes[key].array;
    for (let i = 0; i < p.length; i++) if (Math.abs(p[i]-q[i]) > .00001) bits[Math.floor(i/3)] = 1;
  }
  copy.geometry.dispose();
  let low = Infinity, high = -Infinity;
  for (let i=0;i<pos.count;i++) if (bits[i] && pos.getZ(i)>0) {
    low = Math.min(low,pos.getY(i));
    high = Math.max(high,pos.getY(i));
  }
  const centre = axle.radius ?? (low+high)/2;
  if (!(centre >= .2 && centre <= .6)) throw Error('Unrecognised front axle on ' + model.n);
  const c = Math.cos(travel/centre), s = Math.sin(travel/centre);
  const groups = [];
  // The rear tyres of the fire engine overlap in elevation. Solve the
  // web rig's rotation about X for the pivot of each moving vertex.
  for (let i=0;i<pos.count;i++) if (bits[i]) {
    const side = axle.track ? Math.sign(pos.getX(i)) : 0;
    const pivot = pos.getZ(i)+(moved.getY(i)-centre-(pos.getY(i)-centre)*c)/s;
    let group = groups.find(t => t.side === side && Math.abs(t.pivot-pivot) < .003);
    if (!group) groups.push(group = { side,pivot,start:i,last:i,inside:Infinity,outside:-Infinity,
      low:Infinity,high:-Infinity,left:Infinity,right:-Infinity });
    group.last = i;
    group.inside = Math.min(group.inside,Math.abs(pos.getX(i)));
    group.outside = Math.max(group.outside,Math.abs(pos.getX(i)));
    group.low = Math.min(group.low,pos.getY(i));
    group.high = Math.max(group.high,pos.getY(i));
    group.left = Math.min(group.left,pos.getZ(i));
    group.right = Math.max(group.right,pos.getZ(i));
  }
  const wheels = groups.map(({ side,pivot,start,last,inside,outside,low,high,left,right },i) => {
    const x = side*axle.track/2, y = (high+low)/2, z = (left+right)/2, r = (high-low)/2;
    if (!(last > start && r >= .2 && r <= .6 && (!side || inside < Math.abs(x) && outside > Math.abs(x)) &&
          Math.abs(z-pivot) < .002 && Math.abs(pos.getY(start)-y) < .002 &&
          Math.abs(pos.getZ(start)-z-(side ? .96 : 1)*y) < .002))
      throw Error('Review wheel fit for ' + model.n);
    return { key:(z>0 ? 'Front' : 'Rear')+i,x,y,z,r,inside,outside,start,last,front:z>0,side };
  });
  const sides = axle.track ? [-1,1] : [0];
  for (const side of sides) for (const z of [axle.front,axle.rear])
    if (!wheels.some(w => w.side===side && Math.abs(w.z-z)<.002)) throw Error('Missing axle on '+model.n);
  return wheels;
}

export function finishOptions(model, geometry) {
  const wheels = measureWheels(model,geometry);
  if (!wheels) return;
  const coat = [], ranges = [];
  function sample(part,g,offset) {
    const copy = g.clone();
    const original = new MeshStandardMaterial();
    const mat = finishCar(original,copy,model.n,part);
    const attr = copy.getAttribute('aCoat');
    for (let i = 0; i < g.getAttribute('position').count; ++i) {
      const kind = attr?.getX(i) ?? 0;
      coat[offset+i] = kind > 0 && kind < 5 ? kind : 0;
    }
    if (part.n === 'body') for (const wheel of wheels)
      ranges.push([offset+wheel.start,offset+wheel.last]);
    if (mat !== original) mat.dispose();
    original.dispose();
    copy.dispose();
  }
  return { wheels,sample,coat,ranges,keep:!model.u.wheelContact.track };
}

function surface(name,index) {
  const xyz = [], normals = [], colors = [], indices = [];
  function vertex(point,normal,color) {
    xyz.push(...point);
    normals.push(...normal);
    colors.push(...color);
    return xyz.length/3-1;
  }
  return { name,index,xyz,normals,colors,indices,vertex };
}

function lathe(wheel,s,outline,color,segments=64,centre=[0,0]) {
  const { x,y,z,side } = wheel;
  for (let i=1; i<outline.length; ++i) {
    const [a,r] = outline[i-1], [b,t,finish] = outline[i];
    const length = Math.hypot(b-a,t-r);
    if (!length) continue;
    const nx = (t-r)/length*side, radius = (a-b)/length;
    const offset = s.xyz.length/3;
    const tint = rgb(finish ?? color);
    for (let j=0; j<segments; ++j) {
      const u = Math.cos(tau*j/segments), v = Math.sin(tau*j/segments);
      for (const [d,h] of [[a,r],[b,t]])
        s.vertex([x+side*d,y+centre[0]+u*h,z+centre[1]+v*h],[nx,radius*u,radius*v],tint);
      const p = offset+j*2, q = offset+(j+1)%segments*2;
      if (r > 0) s.indices.push(...(side > 0 ? [p,p+1,q] : [p,q,p+1]));
      if (t > 0) s.indices.push(...(side > 0 ? [q,p+1,q+1] : [q,q+1,p+1]));
    }
  }
}

// Bevel the rim on both sides. The split spokes sweep away from the hub.
function blade(wheel,s,angle,outer,inner,length,width,curve,colour,thick=.014) {
  const { x,y,z,side } = wheel, u = Math.cos(angle), v = Math.sin(angle);
  const rim = inner+length;
  const profile = [[inner,-width*.43],[rim,curve-width*.6],[rim,curve+width*.6],[inner,width*.43]];
  const centre = [inner+length/2,curve/2];
  function loop(d,k) {
    return profile.map(([a,b]) => {
      a = centre[0]+(a-centre[0])*k;
      b = centre[1]+(b-centre[1])*k;
      return [x+side*d,y+a*u-b*v,z+a*v+b*u];
    });
  }
  function quad(a,b,c,d) {
    if (side < 0) [b,d] = [d,b];
    const sub = p => p.map((t,i) => t-a[i]);
    const [h,i,j] = sub(b), [k,l,m] = sub(d);
    const n = [i*m-j*l,j*k-h*m,h*l-i*k];
    const len = Math.hypot(...n), base = s.xyz.length/3;
    for (const p of [a,b,c,d]) s.vertex(p,n.map(t => t/len),rgb(colour));
    s.indices.push(base,base+1,base+2,base,base+2,base+3);
  }
  const front = loop(outer,.91), edge = loop(outer-.002,1), back = loop(outer-thick,1);
  quad(...front);
  quad(...back.slice().reverse());
  for (let i=0;i<4;i++) {
    const j = (i+1)%4;
    quad(front[i],edge[i],edge[j],front[j]);
    quad(edge[i],back[i],back[j],edge[j]);
  }
}

function buildWheel(w,id) {
  const tyre = surface('Rubber_'+w.key,5), alloy = surface('Wheel_'+w.key,6), brake = surface('Brake_'+w.key,7);
  const left = w.inside-Math.abs(w.x), right = w.outside-Math.abs(w.x);
  const at = t => left+(right-left)*t;
  const r = w.r, van = ['shuttle','truck_1t','ambulance','firetruck'].includes(id);
  const lip = r*(van ? .58 : id.startsWith('roadster') ? .73 : .665);
  const outside = at(.96), rim = right-.002;
  const tread = [[outside-.026,lip-.007],[outside,lip],[outside,.73*r],[at(.99),.77*r],
    [at(.98),.86*r],[at(.96),.924*r],[at(.92),.977*r],[at(.875),.996*r],[at(.82),r]];
  for (const t of [.72,.57,.43,.28]) {
    tread.push([at(t+.025),r],[at(t+.016),r-.006,0x1a1c20],[at(t-.016),r-.006,0x131519],
      [at(t-.025),r,0x181a1c]);
  }
  tread.push([at(.18),r],[at(.107),r*.992],[at(.05),r*.968],[left,r*.89],
    [left,lip],[left+.023,lip-.007],[outside-.026,lip-.007]);
  lathe(w,tyre,tread,0x26282b,80);
  // Fine raised mould ribs. No badges or lettering.
  for (const h of [.785,.842]) lathe(w,tyre,[[at(.975),h*r-.002],[at(.994),h*r],
    [at(.975),h*r+.002]],0x383a3c,80);
  const dark = 0x363d43, light = 0xbec3c9, steel = 0x70767a;
  lathe(w,alloy,[[left+.004,lip*.956],[outside-.01,lip*.956],[rim,lip*.96,steel],
    [right,lip*.982,light],[rim,lip*1.014,light],[outside-.018,lip*1.024],
    [left+.004,lip*1.023],[left+.004,lip*.956]],dark,80);
  // A recessed steel rotor, hat, centre cap and fastening ring.
  const disc = outside-.065;
  lathe(w,alloy,[[disc-.016,0],[disc,0],[disc,.32*lip],[disc-.004,.38*lip],
    [disc-.004,.724*lip,steel],[disc-.006,.733*lip,light],[disc-.02,.733*lip],
    [disc-.02,0]],dark);
  lathe(w,alloy,[[rim,0],[rim,.124*lip],[right,.142*lip,light],[rim-.003,.152*lip],
    [rim-.011,.244*lip],[rim-.017,.286*lip,steel],[disc-.003,.328*lip],[disc-.003,0]],dark,48);
  const count = van ? 6 : id === 'kcar_box' ? 4 : 5;
  const sport = /^(roadster|cab|police)/.test(id);
  const finish = sport ? 0x777e83 : van ? 0x999ea1 : 0x9fa8af;
  for (let i=0;i<count;i++) {
    const a = tau*i/count;
    const nut = [Math.cos(a)*lip*.21,Math.sin(a)*lip*.21];
    lathe(w,alloy,[[rim-.017,.011],[rim-.009,.011],[rim-.009,.0085,0x171c20],
      [rim-.004,.0085,light],[rim-.003,.007,steel],[rim-.003,0,light]],dark,6,nut);
    const pivot = a+Math.PI/count;
    const split = van ? [0] : [-1,1];
    for (const sign of split) {
      blade(w,alloy,pivot+sign*.08,rim-.011,lip*.214,lip*.762,lip*(van?.24:sport?.105:.132),
        lip*(sign*.085+(sport?.083:0)),finish,.026);
      if (!van) blade(w,alloy,pivot+sign*.08,rim-.009,lip*.24,lip*.726,lip*.048,
        lip*(sign*.085+(sport?.083:0)),light,.006);
    }
  }
  // The caliper turns with the steering knuckle but never spins with the tyre.
  const a = w.front ? -1.46 : 1.46;
  blade(w,brake,a,disc+.017,lip*.48,lip*.344,lip*.54,0,sport ? 0x9f321e : 0x4c5358,.049);
  for (const side of [-1,1]) blade(w,brake,a+side*.133,disc+.018,lip*.52,
    lip*.265,lip*.05,0,0x8d9294,.006);
  return [tyre,alloy,brake];
}

// The parked mini excavator is a tracked machine. Preserve its rubber belt
// footprint, deck, blade, boom, hydraulics and bucket. Do not apply tyre spin.
function crawlerOptions(geometry) {
  const p = geometry.getAttribute('position'), coat = new Uint8Array(p.count);
  const owners = new Int16Array(p.count).fill(-1);
  const member = (x,values) => values.some(v => Math.abs(v-x)<.001);
  for (let j=0;j<p.count;j++) {
    const x = Math.abs(p.getX(j)), y=p.getY(j), z=Math.abs(p.getZ(j));
    if (member(x,[.49,.5,.51,.93,.94,.95]) && member(y,[.005,.08,.18,.38,.48,.555]) &&
        member(z,[.85,1.15])) owners[j]=0;
    const c = geometry.attributes.color;
    if (c.getX(j)>.46 && c.getY(j)>.14) coat[j]=1;
    else if (y>=1.44 && y<2.46 && c.getZ(j)>c.getX(j)*1.3) coat[j]=2;
  }
  return { owners,coat,wheels:[],tracks:true };
}

function tracks() {
  const rubber=surface('TrackPads',5), metal=surface('TrackFrame',6);
  const trim=surface('CabAndLinkage',1);
  const box=new BoxGeometry(1,1,1);
  const positions=box.attributes.position, normals=box.attributes.normal;
  function block(s,x,y,z,w,h,l,angle,tint) {
    const offset=s.xyz.length/3, c=Math.cos(angle), d=Math.sin(angle);
    for (let i=0;i<positions.count;i++) {
      const v=positions.getY(i)*h, b=positions.getZ(i)*l;
      const ny=normals.getY(i), nz=normals.getZ(i);
      s.vertex([x+w*positions.getX(i),y+v*c-b*d,z+v*d+b*c],
        [normals.getX(i),ny*c-nz*d,ny*d+nz*c],rgb(tint));
    }
    for (const j of box.index.array) s.indices.push(offset+j);
  }
  for (const side of [-1,1]) {
    const x=side*.72, y=.28;
    block(metal,x,y,0,.36,.25,1.78,0,0x303334);
    block(metal,x+side*.172,y,0,.068,.13,1.78,0,0x53595c);
    // Flat top and bottom runs with rounded ends, including pronounced
    // individual tread blocks and a continuous inner belt.
    for (const top of [-1,1]) {
      block(rubber,x,y+top*.229,0,.40,.052,1.75,0,0x1b1d20);
      for (let i=0;i<16;i++) {
        const z=(i-7.5)*1.75/16;
        block(rubber,x,y+top*.263,z,.42,.024,.09,0,0x282a2b);
        block(rubber,x,y+top*.269,z,.19,.011,.031,0,0x363637);
      }
    }
    for (const end of [-1,1]) {
      const z=end*.875;
      for (let i=0;i<10;i++) {
        const a=end*(i+.5)*Math.PI/10;
        for (const [h,r,w,l,tint] of [[.052,.229,.4,.085,0x1b1d20],[.023,.26,.42,.063,0x282a2b]])
          block(rubber,x,y+r*Math.cos(a),z+r*Math.sin(a),w,h,l,a,tint);
      }
      const hub={x,y,z,side};
      lathe(hub,metal,[[-.19,0],[-.19,.19],[.18,.201],[.204,.192,0x686969],
        [.204,.151],[.186,.136,0x191b1e],[.19,.078],[.211,.068,0x9c7b32],[.212,0]],0x414445,48);
      for (let i=0;i<8;i++) {
        const a=tau*i/8;
        lathe(hub,metal,[[.19,.011],[.202,.011],[.204,.009],[.204,0]],0x848383,6,
          [.115*Math.cos(a),.115*Math.sin(a)]);
      }
    }
    for (const z of [-.53,-.265,0,.265,.53])
      lathe({x,y:.185,z,side},metal,[[.15,0],[.15,.104],[.209,.104],[.217,.09,0x5a5d60],
        [.217,.058],[.203,.055,0x151718],[.214,.033],[.224,.03,0x80775e],[.224,0]],0x31353a,24);
  }
  // The block-in has a 72 mm air gap above the bucket. Add the two
  // clevis plates and through pins, within the parked machine's envelope.
  for (const side of [-1,1]) {
    const x=-.35+side*.106;
    block(trim,x,1.078,2.95,.05,.34,.15,-.26,0xe38d15);
    for (const [y,z] of [[1.169,2.927],[.982,2.978],[2.47,2.005],[1.331,.969]]) {
      const joint={x:-.35,y,z,side};
      lathe(joint,metal,[[0,.041],[.138,.041],[.139,.061],[.152,.061],[.156,.054],[.156,0]],0x4d5357,32);
      lathe(joint,metal,[[.155,.025],[.17,.025],[.173,.022],[.173,0]],0x8b9296,6);
    }
    const jamb=.35+side*.431;
    for (const y of [1.482,1.77,2.422])
      block(trim,jamb,y,.25,.045,.056,1.03,0,0x292f33);
    block(trim,jamb,1.951,.045,.048,.92,.057,0,0x25292b);
    block(trim,jamb+side*.025,1.68,.195,.042,.033,.15,0,0x777c7d);
    block(trim,jamb+side*.025,2.34,.665,.09,.05,.19,0,0x23252a);
    block(trim,jamb+side*.065,2.302,.782,.064,.22,.089,.1,0x23252a);
    block(metal,jamb+side*.065,2.30,.735,.056,.189,.012,.1,0x7b99b3);
    for (const d of [1, -1])
      block(trim,side*.885,1.02,d*.529,.047,.34,.041,0,0x33383b);
    for (const z of [-.52,.52])
      block(metal,side*.895,.95,z,.034,.035,.104,0,0xc7b578);
    for (let i=0;i<12;i++)
      block(trim,side*.862,1.19,-.846+.044*i,.012,.306,.028,0,0x292d31);
    block(trim,side*.626,1.502,-1.102,.29,.114,.129,0,0x29292b);
    block(trim,side*.626,1.502,-1.171,.237,.07,.015,0,0xad251b);
  }
  for (const y of [1.481,1.759,2.426])
    block(trim,.35,y,.756,.882,.05,.04,0,0x2b2d2f);
  block(trim,.35,1.626,.767,.86,.223,.045,0,0xd98813);
  for (const x of [.045,.65]) {
    block(trim,x,2.405,.802,.182,.086,.094,0,0x1d1e21);
    block(metal,x,2.404,.853,.154,.065,.015,0,0xe5edf1);
  }
  block(trim,.378,2.09,.76,.026,.60,.027,0,0x1d1e21);
  block(trim,0,.182,1.488,1.88,.069,.032,0,0x767c7d);
  box.dispose();
  return [rubber,metal,trim];
}

// Keep the original shape of road traffic, including buses and multi-axle
// lorries. A wheel turns as one piece even where adjacent tyres overlap.
// Use the exact same wheel mask as the gameplay shader.
export function trafficOptions(source,id) {
  if (id==='excav') return crawlerOptions(source);
  const geometry = source.clone();
  const { A,uB } = makeRoadTools({}).wheelAxes(geometry);
  const { position:p,color:c } = geometry.attributes;
  const axles = A.filter(z => z < 50);
  if (!c || !axles.length || !uB[1]) return;
  const parent = new Int32Array(p.count).fill(-1);
  function find(j) {
    while (j !== parent[j]) j = parent[j] = parent[parent[j]];
    return j;
  }
  function weld(a,b) { parent[find(a)] = find(b); }
  const points = new Map();
  for (let j=0;j<p.count;j++) if (c.getZ(j)<0) {
    const key = [p.getX(j),p.getY(j),p.getZ(j)].join('/');
    parent[j]=j;
    if (points.has(key)) weld(j,points.get(key));
    else points.set(key,j);
  }
  if (!points.size) return;
  const ix = geometry.index.array;
  for (let i=0;i<ix.length;i+=3) if (parent[ix[i]] >= 0) {
    if (parent[ix[i+1]] < 0 || parent[ix[i+2]] < 0) throw Error('Mixed traffic wheel mask');
    weld(ix[i],ix[i+1]);
    weld(ix[i],ix[i+2]);
  }
  const groups = new Map();
  for (let j=0;j<p.count;j++) if (parent[j]>=0) {
    const key = find(j);
    if (!groups.has(key)) groups.set(key,{ min:Infinity,max:-Infinity,vertices:[] });
    const group = groups.get(key);
    group.min = Math.min(group.min,p.getZ(j));
    group.max = Math.max(group.max,p.getZ(j));
    group.vertices.push(j);
  }
  const owners = new Int16Array(p.count).fill(-1), wheels = [], lookup = new Map();
  for (const { min,max,vertices } of groups.values()) {
    const centre = (min+max)/2;
    const z = axles.reduce((best,a) => Math.abs(a-centre) < Math.abs(best-centre) ? a : best);
    const front = axles.length>1 && z===Math.max(...axles);
    // A rigid rear axle can share a single mesh across the two sides.
    const x = front ? Math.sign(p.getX(vertices[0]))*uB[2] : 0;
    const key = [x,z].join('/');
    if (!lookup.has(key)) {
      lookup.set(key,wheels.length);
      wheels.push({ key:'Traffic'+wheels.length,x,y:uB[0],z,front });
    }
    for (const j of vertices) owners[j] = lookup.get(key);
  }
  const mat = new MeshStandardMaterial();
  finishCar(mat,geometry,'traffic-'+id);
  const attr = geometry.getAttribute('aCoat');
  const coat = Array.from({ length:p.count },(_,j) => {
    const k = attr?.getX(j);
    return k > 0 && k < 5 ? k : 0;
  });
  geometry.dispose();
  mat.dispose();
  return { wheels,owners,coat,keep:true };
}

export async function buildCar(id,base,options) {
  const { ranges,wheels,coat,keep=false } = options;
  const xyz = base.getAttribute('POSITION').getArray(), normals = base.getAttribute('NORMAL').getArray();
  const colors = base.getAttribute('COLOR_0').getArray(), ix = base.getIndices().getArray();
  const surfaces = profiles.slice(0,5).map(([name],i) => surface(name,i));
  const owners = options.owners ?? new Int16Array(coat.length).fill(-1);
  if (ranges) {
    if (ranges.length !== wheels.length) throw Error('Unresolved axles for ' + id);
    for (const [index,[start,end]] of ranges.entries()) owners.fill(index,start,end+1);
  }
  const joints = {};
  for (const wheel of wheels) {
    const parts = keep ? [surface('Wheel_'+wheel.key,8)] : buildWheel(wheel,id);
    for (const p of parts) joints[p.name] = {
      pivot:[-100*wheel.z,100*wheel.x,100*wheel.y],steer:wheel.front,spin:p.index!==7 };
    surfaces.push(...parts);
  }
  if (options.tracks) surfaces.push(...tracks());
  const remap = surfaces.map(() => new Map());
  let retained = 0, removed = 0;
  for (let i=0;i<ix.length;i+=3) {
    const tri = ix.subarray(i,i+3), wheel = owners[tri[0]];
    if (!tri.every(j => owners[j]===wheel)) throw Error('A wheel crosses a part boundary on ' + id);
    if (wheel>=0 && !keep) { removed++; continue; }
    // The web shader uses a flat colour class from the provoking vertex.
    const index = wheel>=0 ? 5+wheel : coat[tri[2]], s = surfaces[index], map = remap[index];
    for (const j of tri) {
      const k = j*3;
      if (!map.has(j)) map.set(j,s.vertex(xyz.subarray(k,k+3),normals.subarray(k,k+3),colors.subarray(k,k+3)));
      s.indices.push(map.get(j));
    }
    retained++;
  }
  if (options.tracks && removed!==96) throw Error('Review the excavator undercarriage');
  if (!retained || (!keep && !removed)) throw Error('Unresolved wheels for ' + id);
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(id);
  const attr = (type,array) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
  const vec = values => attr('VEC3',Float32Array.from(values));
  for (const part of surfaces) {
    if (!part.indices.length) continue;
    const [name,rough,metal,glow=[0,0,0]] = profiles[part.index];
    const material = doc.createMaterial(name).setDoubleSided(true).setEmissiveFactor(glow)
      .setMetallicFactor(metal).setRoughnessFactor(rough);
    const prim = doc.createPrimitive().setMaterial(material)
      .setAttribute('POSITION',vec(part.xyz)).setAttribute('NORMAL',vec(part.normals))
      .setAttribute('COLOR_0',vec(part.colors))
      .setIndices(attr('SCALAR',Uint32Array.from(part.indices)));
    const node = doc.createNode(part.name).setMesh(doc.createMesh(part.name).addPrimitive(prim));
    const joint = joints[part.name];
    if (joint) {
      const [north,east,up] = joint.pivot;
      node.setExtras({ koopWheel:{ pivotMeters:[east/100,up/100,-north/100], steer:joint.steer, spin:joint.spin } });
    }
    scene.addChild(node);
  }
  doc.getRoot().setDefaultScene(scene);
  // The player model is already in the production coordinate system. Use
  // the symmetric lens pair, or one centre lamp on a small vehicle.
  const lenses={};
  for(const part of surfaces.slice(3,5)) {
    if(!part.indices.length) continue;
    const span=[[Infinity,-Infinity],[Infinity,-Infinity],[Infinity,-Infinity]];
    for(let i=0;i<part.xyz.length;i++) {
      const k=i%3, v=k?part.xyz[i]:Math.abs(part.xyz[i]);
      span[k][0]=Math.min(span[k][0],v);
      span[k][1]=Math.max(span[k][1],v);
    }
    const [[a,b],[low,high],[rear,front]]=span;
    const north=part.name==='Head'?-front:-rear;
    lenses[part.name.toLowerCase()]=[north*100,b<.16?0:(a+b)*50,(low+high)*50];
  }
  return { glb:await new NodeIO().writeBinary(doc), joints, removed, retained, lenses };
}

// A replacement can retain the stock motion by keeping the original node
// names. The authoritative pivots come from the game's unmodified geometry,
// not editable extras, so imports cannot silently move a steering axis.
export function bindVehicle(id,parts,design) {
  if (!design || !/^(fleet|traffic)\//.test(id)) throw Error('No factory motion for '+id);
  const names = new Set(parts.map(p => p.sourceNode));
  for (const name of Object.keys(design.joints))
    if (!names.has(name)) throw Error('Missing moving node '+name+' on '+id);
  for (const part of parts) {
    const name = part.sourceNode;
    if (Object.hasOwn(design.joints,name)) part.wheel = design.joints[name];
    if (id.startsWith('fleet/') && ['Head','Tail'].includes(name)) part.vehicleLamp = name.toLowerCase();
  }
}

export function spinReference(wheels) {
  const point = wheels.find(w => !w.front);
  return [point.start,point.y,point.z];
}
