// Station forecourt. The green and gold band and the pale checker cab
// follow the 2014 and 2018 photographs in NORTH_PHOTOS.md. Original,
// unbranded bodies. These are scenery, with no fare or driver record.
import { cos, sin, TAU, tint, DEG } from './model-kit.mjs';

const both=[-1,1], rubber=0x232529, chrome=0xc6cac9, trim=0x393e44;
const black=0x1a1f23, glass=0x3e5864, silver=0xe0e2dd;

// Station-local X points out into the square. Keep the main entrance
// open and the cars between the outer walk and the edge of the lane.
export const parkedCabs=[
  [25.41,-11.61, 1.9,0x198551,0xe79331],
  [28.28,  9.28,  .6,0x228c60,0xee9e34],
  [28.02, 16.14,-1.7,0xe4e5df,0xe8e6dd,true]
];

function tyre(m,s,z) {
  const at=(i,x,r,n=16)=>[s*x,.294+cos(TAU*i/n)*r,z+sin(TAU*i/n)*r];
  for(let i=0;i<16;i++){
    const a=at(i,.87,.294),b=at(i+1,.87,.294);
    m.face(at(i,.664,.294),at(i+1,.664,.294),b,a,black);
    m.face(a,b,at(i+1,.883,.196),at(i,.883,.196),rubber);
    m.tri(at(i,.883,.196),at(i+1,.883,.196),at(0,.884,0),i%2?0x6d7376:0x575d61);
  }
  for(let i=0;i<7;i++) {
    const a=at(i-.21,.907,.189,7),b=at(i+.17,.907,.189,7);
    m.face(at(i-.38,.919,.066,7),at(i+.37,.919,.066,7),b,a,chrome);
    m.tri(at(i-.5,.919,.066,7),at(i+.5,.919,.066,7),at(0,.937,0),silver);
  }
}

// Narrow ambient occlusion beneath the chassis and the tyre contacts.
// This lives in the near geometry even when live sun shadows are off.
function underbody(m) {
  const rim=[[-.66,-1.98],[.66,-1.98],[.93,-1.64],[1.03,-1.33],
    [.89,-.91],[.89,.86],[1.03,1.28],[.93,1.71],[.64,2.02],
    [-.64,2.02],[-.93,1.71],[-1.03,1.28],[-.89,.86],[-.89,-.91],
    [-1.03,-1.33],[-.93,-1.64]];
  const at=([x,z],outer)=>m.vertex([x*(outer?1:.77),.02,z*(outer?1:.84)],
    outer?0x59585b:0x252933,0,[.5,.5]);
  for(let i=0;i<rim.length;i++) {
    const a=rim[i],b=rim[(i+1)%rim.length];
    at(a,true);at(b,true);at(a,false);
    at(a,false);at(b,true);at(b,false);
    at(a,false);at(b,false);at([0,0],false);
  }
}

// Reuse each edge for the adjoining panels. Even small gaps are visible
// at eye level once the vertices are snapped to the 2 cm grid.
const rear=-1.33, nose=1.016;
const shoulder=z=>.827-.018*z-.024*Math.max(0,z-1);
const crown=z=>z<rear ? .067-.015*(rear-z)/.75 : .063-.011*(z-nose)/1.104;
function body(m,col,band,checker) {
  const dark=tint(col,.68);
  const seam=tint(band,.47), light=tint(col,1.1);
  const axles=[-1.33,1.28];
  for (const s of both) {
    for(const z of axles)tyre(m,s,z);
    const edge=[
      [-2.08,.24,.747],[-1.865,.21,.83],[-1.752,.20,.847],
      ...axles.flatMap(z=>[[-.38,.29],[-.35,.47],[-.264,.58],[-.14,.638],
        [0,.66],[.14,.638],[.264,.58],[.35,.47],[.38,.29]].map(([u,y])=>[z+u,y,.86])),
      [1.77,.21,.84],[1.966,.22,.81],[2.12,.24,.747]
    ];
    const side=(x,y,z)=>[x*s,y,z];
    const lid=z=>[0,shoulder(z)+crown(z),z];
    for (let i=1;i<edge.length;i++) {
      const [a,y,x]=edge[i-1],[b,t,w]=edge[i];
      const stripe=(z,h,width)=>side(width,Math.max(h,.51),z);
      const A=side(x,y,a),B=side(w,t,b),P=stripe(a,y,x),Q=stripe(b,t,w);
      if(y<.51 && t<.51)m.face(A,B,Q,P,(b< -1.61 || a>1.60)?band:col);
      else if(y<.51)m.tri(A,B,P,col);
      else if(t<.51)m.tri(A,B,Q,col);
      const u=side(x-.012,shoulder(a),a),v=side(w-.012,shoulder(b),b);
      m.face(P,Q,v,u,band);
      if (b<=rear || a>=nose) m.face(u,v,lid(b),lid(a),a>=nose?light:col);
      else m.face(u,v,side(.82,.901,b),side(.82,.901,a),col);
      if(axles.some(z=>a>=z-.38 && b<=z+.38))
        m.face(A,B,side(.62,t,b),side(.62,y,a),black);
      else m.face(A,B,side(.62,.21,b),side(.62,.21,a),trim);
    }
    m.face(side(.857,.202,-.95),side(.857,.202,.9),side(.86,.303,.9),side(.86,.303,-.95),dark);
    for(const z of [-1.21,-.24,.89]){
      const y=shoulder(z)-.014;
      const h=Math.abs(z)>.82 ? .67 : .312;
      m.face(side(.878,h,z-.014),side(.878,h,z+.014),side(.878,y,z+.014),side(.878,y,z-.014),seam);
    }
    for(const z of [-1.01,-.021])m.box(.884*s,z,.045,.157,.726,.764,chrome);
    if(checker) {
      const sq=(z,y,c)=>m.face(side(.878,y,z),side(.878,y,z+.082),
        side(.878,y+.08,z+.082),side(.878,y+.08,z),c);
      for(let j=0;j<2;j++)for(let i=0;i<18;i++)
        sq(-.9+i*.082,.522+.08*j,(i+j)%2?0xf9be31:black);
    }
  }
  m.face([-.62,.21,-2.08],[-.62,.21,2.12],[.62,.21,2.12],[.62,.21,-2.08],black);
}

function cabin(m,col,checker){
  // The front and rear windscreens have a slight crown and a dark seal.
  const l=checker ? -.84 : -.77, b=checker ? .429 : .329;
  const c=tint(col,1.08), panes=[0x486573,0x3e5968,0x39505f];
  const row=(z,w,h,dy)=>[[-w,h,z],[0,h+dy,z],[w,h,z]];
  const ridges=[
    [rear,.848,shoulder(rear),crown(rear)], [l,.62,1.327,.04],
    [l+.18,.59,1.39,.04], [-.2,.59,1.418,.04],
    [b-.115,.58,1.396,.04],[b,.618,1.35,.03],
    [nose,.848,shoulder(nose),crown(nose)]
  ].map(q=>row(...q));
  for(let i=1;i<ridges.length;i++) {
    const a=ridges[i-1],b=ridges[i],sky=i===1||i===6;
    for(let j=0;j<2;j++)m.face(a[j],a[j+1],b[j+1],b[j],sky?panes[(j+i)%3]:c);
  }
  for(const s of both){
    const rim=(z,y,h=.0)=>[s*(.85-(y-.84)*.432+h),y,z];
    const jamb=(z,y,a,h,w,k,c)=>m.face(rim(z,y),rim(z+w,y),rim(a+k,h),rim(a,h),c);
    const roof=(z,y)=>rim(z,y,.015);
    const j=s<0?0:2;
    const post=[s*.66,1.24,-.19];
    const outline=[...ridges.map(row=>row[j]),[s*.82,.901,nose-.157],[s*.82,.901,rear+.132]];
    for(let k=0;k<outline.length;k++)m.tri(outline[k],outline[(k+1)%outline.length],post,col);
    // A narrow strip of silver sky above the darker glass.
    const top=[l+.063,-.24,-.13,b-.042], bottom=[-1.185,-.235,-.135,.878];
    for(const i of [0,2]){
      const u=top[i],v=top[i+1], x=bottom[i],z=bottom[i+1];
      m.face(roof(x,.903),roof(z,.903),roof(v,1.296),roof(u,1.296),i?glass:0x344b58);
      m.face(rim(x+.81*(u-x),1.227,.036),rim(z+.81*(v-z),1.227,.036),
        rim(v,1.302,.036),rim(u,1.302,.036),0x63808b);
      m.face(roof(x,.86),roof(z,.86),roof(z,.909),roof(x,.909),trim);
    }
    // B-pillar, quarter window and mirrors.
    jamb(-.24,.88,-.24,1.348,.101,.101,col);
    m.face(rim(-1.18,.912,.04),rim(-1.14,.912,.04),rim(l+.218,1.296,.04),rim(l+.183,1.296,.04),trim);
    m.face(rim(.64,.903,.044),rim(.875,.903,.044),rim(.66,1.037,.044),rim(.6,1.037,.044),trim);
    m.box(.903*s,.76,.218,.126,.935,1.043,col);
    m.face([.834*s,.946,.683],[.987*s,.946,.683],[.986*s,1.016,.683],[.857*s,1.032,.683],0x8ba0aa);

    for(const [a,q] of [[0,1],[5,6]])m.face(ridges[a][j],ridges[q][j],
      ridges[q][j].map((v,i)=>i===0?v-s*.064:v+.018),
      ridges[a][j].map((v,i)=>i===0?v-s*.064:v+.018),col);
    m.tri(ridges[0][j],[s*.82,.901,rear],outline.at(-1),col);
    m.tri(ridges[6][j],[s*.82,.901,nose],outline.at(-2),col);
    const w=.31*s;
    m.face([w-.177,.914,.99],[w+.253,.953,.94],[w+.24,.976,.937],[w-.177,.94,.99],black);
  }
}

function ends(m,col,band) {
  for(const s of both){
    const front=s===1, end=front?2.12:2.08, z=s*end;
    const p=(x,y,d=0)=>[x,y,z+s*d];
    const top=shoulder(z);
    // Trapezoidal bumper, dark rubber insert and bright number plate.
    m.face(p(-.747,.24),p(.747,.24),p(.747,.51),p(-.747,.51),band);
    m.face(p(-.747,.51),p(.747,.51),p(.735,top),p(-.735,top),band);
    m.tri(p(-.735,top),p(.735,top),p(0,top+crown(z)),col);
    m.face(p(-.659,.296,.027),p(.659,.296,.027),p(.643,.366,.027),p(-.643,.366,.027),trim);
    const y=front ? .392 : .534;
    m.face(p(-.228,y,.038),p(.228,y,.038),p(.228,y+.118,.038),p(-.228,y+.118,.038),silver);
    for(const j of both){
      const lens=front?0xe1e5e0:0xb52730;
      m.face(p(.334*j,top-.172,.029),p(.73*j,top-.147,.029),
        p(.737*j,top+.014,.024),p(.452*j,top-.006,.029),lens);
      m.face(p(.73*j,top-.147,.029),p(.829*j,top-.137,-.18),
        p(.819*j,top+.026,-.195),p(.737*j,top+.014,.024),front?0xf3b357:lens);
      m.face(p(.382*j,top-.137,.055),p(.667*j,top-.108,.055),
        p(.658*j,top-.063,.055),p(.417*j,top-.096,.055),front?0xb5c9cc:0xf4835e);
      m.face(p(.49*j,.318,.055),p(.59*j,.318,.055),p(.59*j,.348,.055),p(.49*j,.348,.055),front?0xd8e1d6:0xc23c36);
    }
  }
  const front=(x,y,d=0)=>[x,y,2.16+d];
  m.face(front(-.284,.558),front(.284,.558),front(.37,.756),front(-.37,.756),black);
  for(const y of [.594,.666,.728]){
    const x=y*.472;
    m.face(front(-x,y,.022),front(x,y,.022),front(x,y+.025,.022),front(-x,y+.025,.022),y>.71?chrome:0x536063);
  }
}

function roofLight(m){
  m.box(0,-.041,.531,.228,1.415,1.49,trim);
  for(const j of both) {
    const p=(x,y,d=0)=>[x*j,y,-.04+(1.688-y)*.33*j+d*j];
    const ink=0x814d52;
    m.face(p(-.287,1.48),p(.287,1.48),p(.244,1.656),p(-.244,1.656),0xf7f1dd);
    // Two-centimetre paint strokes on the sloping roof light.
    const line=(x,y,a,b)=>{
      const r=.013/Math.hypot(a-x,b-y),u=(b-y)*r,v=(x-a)*r;
      m.face(p(x+u,y+v,.026),p(a+u,b+v,.026),p(a-u,b-v,.026),p(x-u,y-v,.026),ink);
    };
    line(-.205,1.615,-.123,1.615);line(-.164,1.625,-.164,1.517);
    line(-.098,1.517,-.061,1.617);line(-.061,1.617,-.019,1.517);line(-.08,1.553,-.039,1.553);
    line(.02,1.517,.101,1.617);line(.02,1.617,.101,1.517);line(.164,1.517,.164,1.617);
    m.face([j*.287,1.48,-.12],[j*.287,1.48,.041],[j*.244,1.656,-.022],[j*.244,1.656,-.056],0xe6e4d6);
  }
  m.face([-.244,1.656,-.056],[.244,1.656,-.056],[.244,1.656,-.022],[-.244,1.656,-.022],0xf4f4ea);
}

export function stationTaxis(m){
  if(!m.near)return;
  for(const [x,z,yaw,col,band,checker] of parkedCabs)m.frame(x,z,yaw*DEG,()=>{
    m.block([[-.732,-2.105],[.732,-2.105],[.932,-1.72],[.932,1.74],
      [.724,2.168],[-.724,2.168],[-.932,1.74],[-.932,-1.72]],1.51);
    underbody(m);
    body(m,col,band,checker);
    cabin(m,col,checker);
    ends(m,col,band);
    roofLight(m);
  });
}
