import { platformFinishes } from './platform-finishes.js';
import { PLATFORM_SPAN } from './metro-path.js';
import { WALL } from './metro-transfer.js';
import { fitPlatform } from './platform-fittings.js';

// Profiles are keyed by station and line. A dash means the photograph
// does not show that component. These defaults are rendering estimates.
const defaults={
  '1':'Ae3s','2':'Ad0s','3':'Ab7p','4':'Aa1s','5':'Bb1p',
  '6':'Ab1p','7':'Bd1s','8':'Bd1s','9':'Pa9p',
  '우이신설':'Qd0p','신림':'Qd0p','신분당':'Pa0p','경의중앙':'Pi9p',
  '수인분당':'Pa0p','경춘':'Oi8s','공항':'Pa9p','GTX-A':'Qa0s',
  '인천1':'Be1p','인천2':'Pb7s','서해':'Aa0s','경강':'Qi8s',
  '용인':'Oi8p','의정부':'Oi8s','김포골드':'Pf0s','자기부상':'Oi8p'
};

export function architectureFor(station,line,elevated) {
  const key=station.id+'/'+line.id;
  const observed=platformFinishes[key] || '----';
  const base=elevated || observed[0]==='O'?'Oi8s':defaults[line.id] || 'Ad0p';
  const [face,column,roof,light,tint]=Array.from(observed,(c,i)=>c==='-'?base[i]:c);
  // N records an open island rather than a wall colour. Only the
  // stair enclosure and the narrow seat backs need a finish here.
  const wall=face==='N' || face==='U'?'P':face;
  const lampOffset=line.id==='신림'?2.81:line.id==='우이신설'?2.47:1.87;
  return {key,observed,wall,column,roof,light,tint,line:line.id,lampOffset};
}

// Horizontal tile courses observed on the central columns.
const rings={
  'city-hall/2':[[2.26,.153,0x3e6ca4]],
  'jongno3/5':[[2.13,.098,0x3965a4],[2.26,.102,0xd58448]],
  'ov-117/5':[[2.32,.131,0x518563]],
  'ov-133/3':[[2.09,.084,0x6b90a7],[2.23,.084,0xab5039]],
  'ov-160/수인분당':[[2.28,.186,0xcc4c39]],
  'ov-093/3':[[.42,.13,0xd58448],[2.31,.24,0xc37134]],
  'ov-044/6':[[2.31,.24,0xc37134]]
};

const steel=0x8394a0, iron=0x40494c;
const walls={
  A:0xe1e1d9,B:0xd6c5aa,C:0x7595ac,D:0x4b545b,E:0xa9654c,F:0x9aae57,G:0xbcd4bd,
  H:0xe0c684,I:steel,J:0xcca29a,K:0x9488a3,L:0xa15550,M:0xd6c8b6,
  O:0x9faeb1,P:0xb6baba,Q:0xe4eaec,R:0x6eacaf,S:0xbebaab,T:0xad805e
};
// For transfers without a corridor photograph, continue the cladding
// seen at the platform. An exposed platform has no wall to sample.
export function landingFinish(station) {
  for(const id of station.lines) {
    const profile=architectureFor(station,{id});
    if(profile.observed[0]==='-' || profile.wall==='O') continue;
    const tiled='ABGHL'.includes(profile.wall);
    return [walls[profile.wall] || walls.A,0xdddeda,tiled?'tile':'panel'];
  }
}

const posts={
  a:0xe4eaec,b:0xc8d4cf,c:steel,d:0xd9dedd,e:0xbebaab,f:0x45484c,
  g:0x679b92,h:0x9c3949,i:0x586877,j:0xd9ad45,k:0xcd8654,l:0x98563b,
  s:0xc8d4cf,t:0x399fa9,u:0xce3931,v:0x93b741,y:0x352e29,n:0x6895b0,r:0xcc8e81,w:0xdcd8cd
};

// A single indexed mesh for all round shafts, collars and inset joints.
// Unwrap in metres around the perimeter so tile joints meet at the seam.
function columns(T,group,standard,xs,z,y,profile,band) {
  const type=profile.column,colour=posts[type];
  const pos=[],uv=[],rgb=[],normal=[],idx=[],paint=new T.Color();
  const rad=type==='c'?.331:.384, sides=24;
  function section(x,r,b,t,c,kind) {
    const start=pos.length/3;
    paint.setHex(c);
    for(let i=0;i<=sides;i++) {
      const a=2*Math.PI*i/sides,dx=Math.cos(a),dz=Math.sin(a);
      for(const h of [b,t]) {
        pos.push(x+dx*r,y+h,z+dz*r);
        normal.push(dx,0,dz);
        rgb.push(paint.r,paint.g,paint.b);
        uv.push(kind,y);
      }
      if(i===sides) break;
      const v=start+2*i;
      idx.push(v,v+1,v+2,v+1,v+3,v+2);
    }
  }
  for(const x of xs) {
    const ddp=profile.key==='ddp/5';
    section(x,rad,0,4.04,colour,'bgjknrv'.includes(type)?15:type==='c'?3:16);
    if(ddp) section(x,rad+.009,0,1.025,0xece6d7,16);
    section(x,rad+.012,0,.22,steel,3);
    section(x,rad+.014,.21,.242,iron,0);
    section(x,rad+.007,3.31,3.58,iron,0);
    if(profile.key==='dongnimmun/3') {
      for(const [h,c] of [[2.59,0xb13b43],[2.82,0x343c42],[3.05,0x234d91]])
        section(x,rad+.006,h,h+.105,c,15);
    } else if(profile.key==='seoul-stn/1') {
      section(x,rad+.012,2.22,2.56,0xeeb635,0);
      section(x,rad+.009,.245,2.22,0x31373b,16);
    } else if(profile.key==='samseong/2') {
      section(x,rad+.009,1.692,1.792,0xd3af5a,0);
      section(x,rad+.006,1.805,3.98,0x8c8980,16);
    } else if(rings[profile.key]) {
      for(const [h,width,c] of rings[profile.key]) section(x,rad+.009,h,h+width,c,15);
    } else if(profile.key==='ov-174/8' || profile.key==='ov-255/경춘') {
      const stripe=type==='u'?0xf0be45:0xb93d35;
      for(const h of [1.33,1.5]) section(x,rad+.009,h,h+.092,stripe,0);
    } else if(profile.key==='ov-111/9' || profile.key==='ov-191/GTX-A') {
      section(x,rad+.007,1.57,1.72,profile.line==='9'?0xb73437:0x9397a6,0);
    } else if(type==='b') {
      section(x,rad+.005,2.32,2.41,band,0);
      section(x,rad+.005,2.447,2.479,band,0);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [attribute,arr,n] of [['position',pos,3],['normal',normal,3],['color',rgb,3],['uv',uv,2]])
    geo.setAttribute(attribute,new T.Float32BufferAttribute(arr,n));
  geo.setIndex(idx);
  const m=new T.Mesh(geo,standard);
  m.name='metro-round-columns';
  group.add(m);
}

// On shared, terminal and multi-track platforms the far screens are
// closed. They have no boarding triggers, departure board or guide lane.
function farScreens(parts,from,to,y,z,band) {
  const w=to-from,x=(from+to)/2;
  parts.push([w,2.43,.027,x,y+1.43,z+.081,0x22313c,0,0,0,9],
    [w,.37,.079,x,y+2.823,z+.104,0xdde0df,0,0,0,8],
    [w,.065,.079,x,y+2.625,z+.108,band],
    [w,.101,.041,x,y+1.285,z+.113,0x6d777c],
    [w,.045,.042,x,y+1.357,z+.114,0xc8994d],
    [w,.165,.071,x,y+.213,z+.11,steel]);
  const count=Math.ceil(w/1.25);
  for(let i=0;i<=count;i++) {
    const u=from+.045+i*(w-.09)/count;
    parts.push([i%2?.046:.088,2.48,.064,u,y+1.39,z+.118,i%2?iron:steel]);
  }
}

const backplates={
  'ov-172/신분당':0x942569,'ov-001/신분당':0x468652,'yangjae/신분당':0xd49971,
  'ov-103/신분당':0x534159,'gangnam/2':0x418ab3
};

function cladding(parts,from,to,y,z,profile,band) {
  const kind=profile.wall;
  const w=to-from,x=(from+to)/2,c=walls[kind];
  const colour=kind==='M'?0xdedbd1:c;
  parts.push([w,3.68,.132,x,y+1.78,z,colour,0,0,0,wallFinish(kind)],
    [w,.16,.177,x,y+.08,z,iron],[w,.024,.184,x,y+.174,z,steel]);
  if(profile.observed[0]==='U' && w>5) {
    farScreens(parts,from,to,y,z,band);
  } else if(kind==='O') {
    // Use a lit translucent-looking clerestory above a masonry parapet.
    parts.push([w,2.08,.036,x,y+2.068,z+.086,0xaebec7],
      [w,.084,.18,x,y+1.042,z+.053,steel]);
    for(let u=from+.12;u<to;u+=1.08) parts.push([.048,2.113,.061,u,y+2.08,z+.12,iron]);
  } else if(kind==='M') {
    if(profile.key==='ov-098/4') { // Namtaeryeong mosaic
      const colours=[0xcd8250,0x7e989b,0xe7d8b6,0x656866];
      for(let a=from,j=0;a<to;a+=.73,j++) {
        const span=Math.min(.729,to-a);
        parts.push([span,2.86,.023,a+span/2,y+1.66,z+.077,colours[j%4],0,0,0,17]);
      }
    } else if(profile.key==='ov-103/3') { // Sinsa diagonal inlays
      for(let a=from+.83,j=0;a<to-.83;a+=.71,j++)
        parts.push([.57,3.122,.026,a,y+1.72,z+.078,[0x576477,0xbaab90,0xe1dfdb][j%3],0,0,.39]);
    }
    parts.push([w,.183,.032,x,y+1.78,z+.112,band]);
  } else if('QPID'.includes(kind)) {
    // Tall glazed backdrop behind the station name at the Shinbundang
    // platforms. Leave clearance at the transfer opening and fire cabinet.
    const colour=backplates[profile.key];
    if(from===3.5 && colour) {
      parts.push([2.36,2.89,.06,x,y+1.714,z+.117,colour,0,0,0,8],
        [2.36,.045,.016,x,y+1.191,z+.153,band]);
    }
    if(profile.key==='ov-076/2' || profile.key==='ov-130/6' || profile.key==='seolleung/수인분당' ||
              profile.key==='ov-149/2' || profile.key==='ov-083/6') {
      parts.push([w,.204,.026,x,y+1.687,z+.102,band]);
      if(profile.key==='ov-130/6') parts.push([w,.094,.029,x,y+1.85,z+.102,0x7957a6]);
    }
    if(profile.line==='신분당' && w>5 && profile.column==='d') {
      parts.push([w,.049,.049,x,y+.91,z+.196,steel]);
      for(let u=from+.34;u<to;u+=1.32) parts.push([.043,.043,.12,u,y+.91,z+.135,iron]);
    }
  } else {
    parts.push([w,.132,.155,x,y+1.678,z,band],[w,.023,.154,x,y+1.79,z,band]);
    if(profile.key==='ov-114/2') parts.push([w,.17,.158,x,y+.81,z,0x589339]);
    if(kind==='H' || kind==='B') parts.push([w,.139,.152,x,y+2.922,z,0xad8c63]);
  }
  if(profile.key==='jamsil/2' && w>5) {
    // Chamfered enamel surrounds return to the teal pilasters.
    const teal=posts.t;
    parts.push([w,.495,.47,x,y+3.164,z+.37,teal,0,0,0,8]);
    for(const u of [7.2,12]) for(const sign of [-1,1]) {
      parts.push([.72,.73,.456,Math.sign(x)*u+sign*.34,y+2.93,z+.369,teal,0,0,Math.PI/4,8]);
    }
  }
  if(profile.key==='ov-191/수인분당')
    for(const h of [.387,.603]) parts.push([w,.149,.025,x,y+h,z+.103,0x3672a6]);
  // Directional inlays on the tiled sections of the older lines.
  if((profile.key.endsWith('/5') || profile.key.endsWith('/6') || profile.key.endsWith('/7'))
      && 'ABGHM'.includes(kind) && w>5) {
    const centre=Math.sign(x)*10.72;
    for(const sign of [-1,1]) for(let j=0;j<8;j++) {
      const size=1.16-j*.14;
      parts.push([size,.093,.021,centre,y+1.76+sign*(.143+j*.097),z+.105,band]);
    }
    parts.push([1.18,.194,.015,centre,y+1.76,z+.115,band]);
  }
}

// The metal cabinet and sloping soffit behind the wooden seat at
// Bukhansan Bogungmun stay inside the existing bench clearance.
function underStair(parts,y,z) {
  parts.push([1.39,2.36,.39,9.655,y+1.18,z+.33,0x434855,0,0,0,8],
    [1.28,1.12,.035,9.655,y+1.61,z+.536,0x323944],
    [5.47,.192,.48,11.39,y+1.738,z+.328,0xe2e6de,0,0,-.73],
    [5.47,.38,.062,11.58,y+1.946,z+.57,0x95c5c2,0,0,-.73],
    [5.47,.049,.071,11.719,y+2.103,z+.57,steel,0,0,-.73]);
  for(let i=0;i<12;i++) parts.push([1.25,.018,.023,9.655,y+1.08+i*.042,z+.564,iron]);
}

// Height of the interior skin, the transverse ribs and the lamp hangers
// d metres from the middle of the platform.
function soffit(roof,d) {
  const u=Math.abs(d)/(PLATFORM_SPAN/2);
  if(roof==='4') return 3.46+1.26*(1-u);
  if(roof==='5') return 3.43+1.012*(1-u*u);
  if(roof==='6') return u<.39?3.973:3.573;
  return '238'.includes(roof)?4.046:3.62;
}

function roofStructure(parts,lamps,profile,y,z,band) {
  const {roof,light}=profile, height=d=>soffit(roof,d);
  const length=2*WALL, span=PLATFORM_SPAN, mid=z+span/2;
  const open='238'.includes(roof), curved=roof==='5', pitched=roof==='4';
  const skin=walls[profile.tint] ?? (open?0x343b40:roof==='1'?0xe0dccd:roof==='9'?0x9da6aa:0xd9dcda);
  const rib=profile.key.startsWith('hoegi/')?0x38795a:open?0x59636b:0xaeb2b1;
  // Extend sign hangers to the actual soffit, even on deep vaults.
  for(const [x,d,offset] of [[-2.4,span/2-2.16+.081,2.62*.37],[0,-span/2+.36-.081,2.69*.37]]) {
    const extra=height(d)-3.55;
    if(extra>.04) for(const s of [-1,1])
      parts.push([.044,extra,.045,x+s*offset,y+3.55+extra/2,mid+d,steel]);
  }
  const bays=curved?14:pitched?2:1;
  for(let i=0;i<bays;i++) {
    const a=span*(i/bays-.5),b=a+span/bays,h=height(a),k=height(b);
    const run=Math.hypot(k-h,b-a), angle=-Math.atan2(k-h,b-a);
    const v=mid+(a+b)/2;
    if(roof!=='6') parts.push([length,.124,run+.014,0,y+(h+k)/2,v,skin,angle,0,0,curved||pitched?19:18]);
    if(pitched || curved || open) for(let j=-3;j<=3;j++)
      parts.push([.095,.167,run+.01,j*5.3,y+(h+k)/2-.115,v,rib,angle]);
  }
  if(profile.key==='yeouido/5') {
    // Red ribs curve into the ceiling on the wall side only.
    for(const x of [-11.1,-6.35,-3.23,3.23,6.35,11.1]) {
      const red=0xa23c3b;
      parts.push([.71,2.34,.066,x,y+1.17,z+.12,red]);
      for(let j=0;j<8;j++) {
        const a=(j+.5)*Math.PI/16;
        parts.push([.71,.24,.067,x,y+2.34+1.18*Math.sin(a),z+1.3-1.18*Math.cos(a),red,a]);
      }
    }
  }
  if(roof==='6') {
    parts.push([length,.12,3.7,0,y+3.973,mid,0xf3e8cf,0,0,0,18]);
    for(const s of [-1,1]) {
      parts.push([length,.138,2.94,0,y+3.573,mid+s*3.26,skin,0,0,0,18],
        [length,.422,.088,0,y+3.77,mid+s*1.84,0xc8b994]);
      lamps.push([length,.032,.062,0,y+3.694,mid+s*1.781,0xffefbe]);
    }
  }
  // Close the perimeter above the old wall and above every transfer door.
  for(const s of [-1,1]) {
    parts.push([.142,1.61,span,s*WALL,y+4.005,mid,iron],
      [length,1.294,.103,0,y+3.939,mid+s*(span/2-.032),rib]);
  }
  if(light==='h' && profile.key==='ddp/5') {
    for(let k=-2;k<=2;k++) {
      const x=k*4.8;
      parts.push([.046,.59,.046,x,y+3.58,mid,steel],
        [.87,.271,.87,x,y+3.25,mid,0x86735e],[.836,.082,.836,x,y+3.12,mid,0xab3045]);
      lamps.push([.707,.021,.707,x,y+3.07,mid,0xffb583]);
    }
  }
  if(open) {
    for(const s of [-1,1]) {
      for(const d of [.38,.49,.60,2.91,3.02])
        parts.push([length,.068,.074,0,y+3.714,mid+s*d,roof==='3'&&d===.38?(profile.key==='jongno3/1'?0x963942:band):steel]);
      parts.push([length,.219,.52,0,y+3.802,mid+s*1.143,0x4b5054]);
    }
    for(let x=-15;x<=15;x+=roof==='2'?1.2:3) {
      parts.push([.115,.194,span,x,y+3.493,mid,iron],[.21,.027,span,x,y+3.391,mid,rib]);
    }
  } else if(roof==='7') {
    const wood=profile.line==='GTX-A';
    for(let d=-4.64;d<(wood?-.53:4.64);d+=.156)
      parts.push([length,.086,.093,0,y+3.51,mid+d,wood?0xa97e55:0x85837c]);
    if(wood) lamps.push([length,.036,.061,0,y+3.483,mid-.431,0xffefd2]);
  }
  for(const s of [-1,1]) {
    const d=s*profile.lampOffset,b=mid+d,top=height(d);
    for(let i=-6;i<=6;i++) {
      const x=i*2.4,panel=light==='p',spot=light==='d'||profile.key==='ddp/5';
      const len=spot?.388:panel?1.42:2.376, w=spot?.36:panel?.412:.258;
      const h=open||pitched||curved?3.215:3.346;
      parts.push([len,.123,w,x,y+h,b,open?iron:0x889295]);
      for(const end of [-1,1])
        parts.push([.038,top-h,.037,x+end*len*.367,y+(top+h)/2,b,steel]);
      lamps.push([len-.055,.033,w-.06,x,y+h-.073,b,roof==='1'?0xfff2db:0xf1f9fe]);
      if(!open && !pitched && !curved && i%2===0) {
        const v=s*3.24;
        parts.push([.76,.043,.471,x,y+height(v)-.089,mid+v,iron]);
        for(let j=-2;j<=2;j++) parts.push([.72,.042,.039,x,y+height(v)-.107,mid+v+j*.079,steel]);
      }
    }
  }
}

const shafts=[-12,-7.2,-2.4,2.4,7.2,12];
const pierSize=type=>type==='w'?.82:type==='i'?.272:.538;
// Rolled steel columns. Clad pillars have bevelled edges (platform-fittings.js).
function piers(parts,y,z,profile,band) {
  const type=profile.column;
  const w=pierSize(type);
  for(const x of shafts) {
    parts.push([w,4.04,.44,x,y+2.02,z,posts[type]],
      [w+.037,.186,.478,x,y+.093,z,steel],
      [w+.026,.038,.464,x,y+.207,z,iron],
      [w+.069,.153,.493,x,y+3.388,z,iron]);
    for(const s of [-1,1]) parts.push([.047,3.34,.536,x+s*w/2,y+1.67,z,steel]);
    parts.push([w+.008,.129,.45,x,y+1.62,z,band]);
  }
}

function wallFinish(kind) {
  if(kind==='S') return 12;
  if('QPID'.includes(kind)) return 32;
  if(kind==='O') return 8;
  if(kind==='E') return 10;
  return 17;
}

// Clear bays of solid wall for the area map. The centre bays hold the stair,
// seats and hydrant. Open decks and far screens have no wall to hang it on.
function boardBays(profile,p) {
  if(p.openAir || profile.observed[0]==='U' || profile.wall==='O') return [];
  const seat=p.island, diamond='567'.includes(profile.line);
  return seat || diamond || profile.key==='ov-218/우이신설' ? [-14.4] : [9.6,-14.4];
}

// The same hall follows the train. Retire only its local architecture
// when docking, retaining shared materials, screens, signs and passengers.
export function createArchitecture({T,parent,standard,mesh,lamps,y,platform,line,stripe}) {
  const group=new T.Group();
  group.name='metro-architecture';
  parent.add(group);
  return {
    get pierWidth() {
      const type=group.userData.profile.column;
      return type==='x'?0:type==='i'?.4:type==='w'?.68:.61;
    },
    get boards() {return group.userData.boards;},
    endPanel(w,h,d,x,b,z) {
      const kind=group.userData.profile.wall;
      return [w,h,d,x,b,z,walls[kind],0,0,0,kind==='O'?32:wallFinish(kind)];
    },
    // Rounded fittings, made anew for every stop together with its end walls.
    fit(openings,room,exitPost) {
      const {profile,island}=group.userData, type=profile.column;
      const round='abcghjknruv'.includes(type) || type==='x' || type==='i';
      return fitPlatform({T,parent:room,material:standard,profile,soffit:d=>soffit(profile.roof,d),shafts,y,platform,
        piers:round?null:{w:pierSize(type),colour:posts[type]},openings,island,accent:stripe,exitPost});
    },
    dock(station,p,furniture=[]) {
      const profile=architectureFor(station,line,p.openAir);
      const signature=profile.key+'/'+!!p.island+'/'+!!p.openAir;
      if(group.userData.signature===signature) return;
      group.traverse(o=>{if(o.isMesh) o.geometry.dispose();});
      group.clear();
      group.userData={profile,signature,island:!!p.island};
      const parts=[...furniture],lights=[],{column}=profile;
      // Stainless surround of the wall boards, under the printed sheet.
      const boards=station.exits?.some(e=>e[3])?boardBays(profile,p):[];
      for(const x of boards) parts.push([2.46,1.46,.1,x,y+1.67,platform+.12,0x70797d],
        [2.52,.05,.15,x,y+2.41,platform+.13,steel],[2.52,.04,.13,x,y+.935,platform+.13,steel]);
      group.userData.boards=boards;
      if(!p.openAir) for(const s of [-1,1]) {
        const bays=p.island ? [[1.72,2.94],[6.66,WALL]] : [[1.72,3.5],[3.5,6.1],[6.1,WALL]];
        for(const [a,b] of bays) {
          cladding(parts,s>0?a:-b,s>0?b:-a,y,platform+(p.island?.068:0),profile,stripe);
        }
      }
      if(profile.key==='ov-218/우이신설') underStair(parts,y,platform);
      roofStructure(parts,lights,profile,y,platform,stripe);
      // Keep the centres on the existing collision grid and outside
      // the island passages at x = ±4.8 m.
      const lighting=standard.userData.metroPlatform.value;
      const suspended='23458'.includes(profile.roof);
      lighting.set([column==='x'?0:1,suspended?3.142:3.273,
        profile.light==='s' || (profile.light==='h' && profile.key!=='ddp/5')?1.16:profile.light==='p'?.68:.175,profile.lampOffset]);
      if('abcghjknruv'.includes(column))
        columns(T,group,standard,shafts,platform+.46,y,profile,stripe);
      else if(column==='i') piers(parts,y,platform+.46,profile,stripe);
      mesh(group,parts);
      mesh(group,lights,lamps);
    }
  };
}
