// The three-class cabin of the single-aisle airliner. Distances are from the middle of the front door, positive towards the tail,
// heights from the cabin floor, x positive to the left (window A). First 1-1, business 2-2, economy 3-3 is a layout flown on this
// size of aircraft. Seat pitch 1.9, 1.35 and 0.78 m and the colours are estimates, not a particular airline's.
import {kit} from '../app-ext/interior-kit.js';
import {bridgeSign,floorGuides,monitorBack,rowMarker,servicePanel} from './cabin-wayfinding.js';

export const cabinLength=29.45, monitors=[5.32,14.4,22.6], exits=[14.4,22.6], flightDeckDoor=-1.45;
const layout=[
  {id:'first',name:'일등석',sit:'일등석 좌석에 앉기',seats:[1.06],letters:['A','F'],eye:[1.13,.12]},
  {id:'business',name:'비즈니스석',sit:'비즈니스석 좌석에 앉기',seats:[1.34,.755],letters:['A','C','D','F'],eye:[1.17,.1]},
  {id:'economy',name:'일반석',sit:'일반석 좌석에 앉기',seats:[1.445,1.023,.601],letters:['A','B','C','D','E','F'],eye:[1.2,.09]},
];
const economyRows=[...Array.from({length:4},(_,i)=>10.72+i*.78),...Array.from({length:9},(_,i)=>15.55+i*.78),...Array.from({length:6},(_,i)=>23.72+i*.78)];
const rowsAt=[...[0,1].map(i=>[layout[0],2.62+i*1.9]),...[0,1,2].map(i=>[layout[1],6.35+i*1.35]),...economyRows.map(z=>[layout[2],z])];
export const rows=rowsAt.length;
export const rowAt=i=>rowsAt[i][1];
// Every seat: left of the aisle has positive x.
export const seats=rowsAt.flatMap(([cls,z],row)=>[1,-1].flatMap(side=>cls.seats.map((x,i)=>({
  row,z,x:side*x,side,cls,
  letter:cls.letters[side>0?i:cls.letters.length-1-i],
  get label(){return row+1+this.letter;},
  eye:[side*x,cls.eye[0],z+cls.eye[1]]
}))));

// Where a person can stand: half the width of the walking strip.
export function aisle(z,front=-.5) {
  if(z<front || z>cabinLength-.33)return 0;
  if(z>-.5 && z<.5)return 1.2;
  if(z<=-.5)return .4;
  if(z<4.9)return .43;
  if(z>4.98 && z<5.45)return .45;
  if(exits.some(e=>Math.abs(z-e)<.22))return 1.25;
  return z<9.7?.4:.34;
}
export const seatNear=(x,z,reach=1.5,available)=>{
  let best,d=reach*reach;
  // Rows run nose to tail. Skip rows behind the search radius without
  // building an index. Keep the original order for ties across the aisle.
  let first=0,end=seats.length;
  while(first<end){
    const mid=(first+end)>>>1, dz=seats[mid].z-z;
    if(dz<0 && dz*dz>=d)first=mid+1;
    else end=mid;
  }
  for(let i=first;i<seats.length;i++){
    const s=seats[i], dz=s.z-z;
    if(dz>=0 && dz*dz>=d)break;
    const q=((s.x-x)*.55)**2+dz*dz;
    if(q<d && (available ? available(s) : s.x>0===x>0 || Math.abs(x)<.6)){best=s;d=q;}
  }
  return best;
};

// Light baked for a closed cabin: two ceiling coves along the aisle, daylight from the windows, darker under the seats.
// kit.vertex consumes the three channels synchronously before shading
// the next vertex. Keep one scratch colour for all the rows.
const lit=[0,0,0];
function lamps(p,n,rgb) {
  const x=p[0],y=p[1],z=p[2],nx=n[0],ny=n[1],nz=n[2];
  let e=.26+.05*ny-.035*nz, sky=0;
  // Cabin distances are bounded in metres. Avoid generic vector scaling
  // for the four light samples at every vertex.
  for(let s=-1;s<=1;s+=2) {
    let dx=s*.6-x,dy=2.04-y,d=Math.sqrt(dx*dx+dy*dy)||1;
    e+=Math.max(0,(nx*dx+ny*dy)/d+.12)*.42/(.42+d);
    if(z<=.9)continue;
    dx=s*1.72-x;dy=1-y;d=Math.sqrt(dx*dx+dy*dy)||1;
    sky+=Math.max(0,(nx*dx+ny*dy)/d)*.13/(.35+d);
  }
  const low=Math.abs(x)>.36?Math.min(1,.4+Math.max(0,y)*1.15):Math.min(1,.8+y);
  e*=low;
  const warm=z<9.7?1.07:1;
  lit[0]=rgb[0]*(e*warm+sky*.9);
  lit[1]=rgb[1]*(e+sky);
  lit[2]=rgb[2]*(e*(z<9.7?.92:1.02)+sky*1.12);
  return lit;
}

const white=0xeceae4,liner=0xdedfdd,grey=0x9aa4ad,dark=0x1d232b,steel=0xb9bfc4,wood=0x5f4636,cream=0xd9ccb6,navy=0x24395c,brass=0xb99a62;

/** Builds the lining and seats. screen(corners,kind,seat) receives every display; corners start bottom left as the reader sees them. */
export function cabinInterior(k=kit(lamps),{airborne=false,screen=()=>{},seatSection=draw=>draw()}={}) {
  const end=cabinLength, both=f=>{f(1);f(-1);};
  const inward=p=>[-p[0],1.1-p[1],0];
  // Long pieces of the lining, drawn as one smooth section from front to back.
  function strip(side,profile,a,b,hex,gain) {
    k.patch(profile.map(([x,y])=>[[side*x,y,a],[side*x,y,b]]),hex,inward,gain);
  }
  // Carpet: aisle runner, edges and the space under the seats, in the colours of each class.
  const carpet=[[-1.62,-.62,0x46505f],[-.62,5.05,0x4a3f3a],[5.05,9.72,0x3a4354],[9.72,28,0x3a4453],[28,end,0x565d64]];
  for(const [a,b,c] of carpet)k.patch([-1.72,-1,-.42,-.3,.3,.42,1,1.72].map(x=>[[x,0,a],[x,0,b]]),c,()=>[0,1,0]);
  floorGuides(k,exits);
  // Ceiling, light cove, bins and the panel above the seats.
  k.patch([-.5,-.3,0,.3,.5].map(x=>[[x,2.19-x*x*.12,-1.45],[x,2.19-x*x*.12,end]]),0xf4f4f1,()=>[0,-1,0]);
  both(s=>{
    strip(s,[[.5,2.16],[.58,2.13],[.63,2.08]],-1.45,end,0xe6e8ea);
    strip(s,[[.63,2.08],[.655,2.02]],-1.45,end,0xfff4dc,2.6);
    strip(s,[[.655,2.02],[.7,2.0]],-1.45,end,0x8d98a3);
    for(const [a,b] of [[.62,28]]) {
      strip(s,[[.7,2.0],[.735,1.93],[.775,1.83],[.835,1.73],[.92,1.655],[1.03,1.605],[1.14,1.59]],a,b,white);
      strip(s,[[1.14,1.59],[1.16,1.575],[1.44,1.55]],a,b,0xc9ced2);
      strip(s,[[1.44,1.55],[1.58,1.525]],a,b,0xf0efe9,1.15);
      strip(s,[[1.58,1.525],[1.64,1.49],[1.68,1.42],[1.703,1.29]],a,b,liner);
      strip(s,[[1.703,.4],[1.69,.22],[1.63,.1]],a,b,0xb8bec4);
      strip(s,[[1.63,.1],[1.6,0]],a,b,0x6f7882);
      // Bin doors: a seam every metre and a flush latch.
      const n=Math.round((b-a)/1.02);
      for(let i=0;i<=n;i++) {
        const z=a+(b-a)*i/n;
        k.patch([[.697,1.998],[.732,1.93],[.772,1.83],[.832,1.727],[.917,1.652],[1.03,1.6]].map(([x,y])=>[[s*x,y,Math.max(a,z-.006)],[s*x,y,Math.min(b,z+.006)]]),0x6d7780,inward);
        if(i===n)continue;
        const m=z+(b-a)/n/2;
        k.face([s*.779,1.8,m-.09],[s*.779,1.8,m+.09],[s*.806,1.755,m+.09],[s*.806,1.755,m-.09],0x8a949d,[-s,-.6,0]);
        k.face([s*.788,1.782,m-.05],[s*.788,1.782,m+.05],[s*.799,1.763,m+.05],[s*.799,1.763,m-.05],0x3e464e,[-s,-.6,0]);
      }
    }
  });
  // Passenger service units: reading lights, air nozzles and the call button over each row.
  rowsAt.forEach(([cls,z],row)=>both(s=>{
    const c=z-.12;
    servicePanel(k,s,c,cls.seats);
    rowMarker(k,s,c,row+1,cls.id);
    screen([[s*1.3+.075,1.531,c+.2],[s*1.3-.075,1.531,c+.2],[s*1.3-.075,1.531,c+.12],[s*1.3+.075,1.531,c+.12]],'belt');
  }));
  // Side wall with real openings, so the ground passes by behind them.
  const pane=14, ring=(x,w,h,z,s)=>Array.from({length:pane+1},(_,i)=>{
    const a=(i/pane+1/(2*pane))*2*Math.PI,c=Math.cos(a),d=Math.sin(a),q=.72;
    return [s*x,.98+Math.sign(d)*Math.abs(d)**q*h,z+Math.sign(c)*Math.abs(c)**q*w];
  });
  both(s=>{
    let edge=.62;
    const wall=(a,b)=>b>a&&k.patch([[1.703,1.29],[1.703,.4]].map(([x,y])=>[[s*x,y,a],[s*x,y,b]]),liner,inward);
    for(let z=1.45,i=0;z<27.8;z+=.533,i++) {
      if(exits.some(e=>Math.abs(z-e)<.62))continue;
      wall(edge,z-.2665);
      const L=z-.2665,R=z+.2665,hole=ring(1.705,.185,.255,z,s),far=ring(1.79,.118,.172,z,s);
      const frame=hole.map(([,y,w])=>{
        const u=(w-z)/.185,v=(y-.98)/.255,m=1/Math.max(Math.abs(u),Math.abs(v));
        const Y=v*m>0?.98+v*m*.31:.98+v*m*.58;
        return [s*1.703,Y,z+u*m*.2665];
      });
      k.patch([frame,hole],liner,()=>[-s,0,0]);
      k.patch([hole,far],[0xffffff,0xd8e2ea],p=>[-s*.4,.98-p[1],z-p[2]],1.35);
      // The four corners between the round frame and the square panel.
      for(const v of [1,-1])for(const u of [1,-1]) {
        const corner=[s*1.703,v>0?1.29:.4,u>0?R:L];
        // Find both edges in one pass. Keep the order of the ring for
        // corners that fall between the sampled vertices.
        let first,last,side,top;
        for(const p of frame) {
          if((p[1]-.98)*v<=0 || (p[2]-z)*u<=0)continue;
          first??=p;
          last=p;
          if(Math.abs(p[2]-corner[2])<.002 && (!side || (p[1]-side[1])*v>0))side=p;
          if(Math.abs(p[1]-corner[1])<.002 && (!top || (p[2]-top[2])*u>0))top=p;
        }
        k.face(side||first,corner,corner,top||last,liner,[-s,0,0]);
      }
      // Some shades are part way down. At the gate the panes show the apron's daylight instead of a view.
      const shut=[0,0,.35,0,.55,0,0,1,0,.2,0][(i*7+(s>0?0:5))%11];
      const y=1.16-shut*.36;
      if(shut&&airborne)k.face([s*1.772,y,L+.12],[s*1.772,y,R-.12],[s*1.772,1.17,R-.12],[s*1.772,1.17,L+.12],0xf1efe8,[-s,0,0]);
      if(!airborne)k.face([s*1.788,.8,L+.14],[s*1.788,.8,R-.14],[s*1.788,1.16,R-.14],[s*1.788,1.16,L+.14],0xa9d2ea,[-s,0,0],1.6);
      edge=R;
    }
    wall(edge,28);
  });
  // Doors. The front left one is open to the bridge at the gate.
  function door(s,z,w,h,lit=1) {
    k.soft(s*1.665,.02,z,.07,h,w,.03,0xe4e5e2);
    k.soft(s*1.6,.06,z,.12,.62,w*.8,.05,0xcdd1d2);
    k.soft(s*1.615,1.06,z-.02,.03,.055,.36,.012,0xc23b2e);
    k.knob([s*1.632,1.42,z],[-s,0,0],.11,.02,0x9ba4ab,14);
    k.knob([s*1.612,1.42,z],[-s,0,0],.075,.004,0xa9d2ea,14);
    k.soft(s*1.61,1.78,z,.03,.1,w*.5,.01,0xf4f4f0);
  }
  both(s=>{if(airborne||s<0)door(s,0,.86,1.86);});
  both(s=>{
    for(const z of [-.52,.56])k.box(s*1.5,0,z,.5,2.12,.05,white);
    if(airborne||s<0)k.box(s*1.66,1.86,0,.14,.3,1.05,liner);
    k.box(s*1.2,2.06,.02,1.1,.03,1.06,0xeeeeea,'t');
    for(const z of exits) {
      door(s,z,.62,1.5);
      k.box(s*1.62,1.5,z,.2,.05,1.2,0xd6d9d8);
    }
  });
  function exitPanel(x,y,z,f) {
    const a=x-.19*f,b=x+.19*f;
    screen([[a,y,z],[b,y,z],[b,y+.13,z],[a,y+.13,z]],'exit');
  }
  k.soft(0,1.985,.5,.42,.15,.045,.01,0x20262c);
  if(airborne)for(const f of [1,-1])exitPanel(0,1.995,.5+f*.024,f);
  else bridgeSign(k,.5,true);
  // Front: lavatory on the left, galley on the right, the flight deck door between them.
  const lav=(s,a,b,x=.46)=>{
    k.box(s*(x+1.72)/2,0,(a+b)/2,1.72-x,2.16,b-a,0xe3e2dc,'bt');
    const X=s*(x-.004),m=(a+b)/2;
    k.face([X,.04,m-.29],[X,.04,m+.29],[X,1.92,m+.29],[X,1.92,m-.29],0xf3f2ed,[-s,0,0]);
    k.soft(s*(x-.012),.9,m-.23,.02,.15,.05,.008,steel);
    k.soft(s*(x-.01),1.62,m,.014,.1,.3,.004,0x35506b);
    k.box(s*(x-.008),.04,m,.006,1.88,.008,0x9aa1a6);
  };
  function galley(z,out,width,x=0) {
    // Inserts and trolleys on one wall, seen from the side `out` (+1 looks aft).
    const w=width/2,face=z+out*.002;
    k.box(x,0,z-out*.3,width,2.1,.6,0xd3d6d5);
    const put=(a,b,y,h,c,handle)=>{
      k.soft(x+(a+b)/2,y,face,b-a-.02,h-.02,.05,.012,c);
      if(handle)k.soft(x+(a+b)/2,y+h*.78,face+out*.035,(b-a)*.5,.025,.02,.008,0x5b646c);
    };
    const n=Math.max(2,Math.round(width/.32));
    for(let i=0;i<n;i++) {
      const a=-w+i*width/n,b=a+width/n;
      put(a,b,.06,.96,0xaeb5ba,1);
      k.soft(x+(a+b)/2,.52,face+out*.03,(b-a)*.6,.16,.012,.004,i%2?0x8f3b34:0x31547d);
      put(a,b,1.44,.3,0xc3c8cb,1);put(a,b,1.75,.3,0xc3c8cb,1);
    }
    k.soft(x,1.04,z+out*.06,width,.035,.2,.012,0x6b7278);
    for(let i=0;i<2;i++) {
      const c=x-w*.45+i*w*.9;
      k.soft(c,1.1,z-out*.01,.24,.3,.08,.015,0x3a4147);
      k.knob([c-.05,1.34,z+out*.03],[0,0,out],.012,.01,0x5fe08f,6);
      k.knob([c,1.1,z+out*.09],[0,1,0],.055,.13,0x1d2226,10);
    }
  }
  lav(1,-1.45,-.56);
  k.box(-1.1,0,-1.02,1.24,2.16,.86,0xd3d6d5,'btl');
  {
    // Galley beside the front door, turned to the aisle.
    const s=-1,X=-.47;
    for(let i=0;i<3;i++) {
      const z=-1.28+i*.28;
      k.soft(X,.06,z,.04,.94,.26,.012,0xaeb5ba);k.soft(X+.03,.82,z,.018,.025,.14,.006,0x5b646c);
      k.soft(X+.022,.5,z,.01,.14,.16,.004,i%2?0x8f3b34:0x31547d);
      k.soft(X,1.45,z,.04,.3,.26,.012,0xc3c8cb);k.soft(X,1.77,z,.04,.3,.26,.012,0xc3c8cb);
    }
    k.soft(X-.02,1.03,-1,.1,.035,.84,.01,0x6b7278);
    k.soft(X-.02,1.08,-1.2,.05,.3,.22,.012,0x3a4147);k.soft(X-.02,1.08,-.86,.05,.3,.22,.012,0x3a4147);
    k.knob([X+.03,1.09,-1.2],[0,1,0],.045,.13,0x1d2226,10);
  }
  // Partitions between the classes, veneered, with a gathered curtain beside the aisle.
  for(const [z,c,trim] of [[.62,wood,brass],[5.05,wood,brass],[9.73,0x48566a,steel]])both(s=>{
    k.box(s*1.13,.03,z,1.2,1.52,.045,z===.62?white:c);
    if(z!==.62){k.box(s*1.13,1.55,z,1.2,.02,.055,trim);k.box(s*.535,.03,z,.02,1.52,.055,trim);}
    if(z===.62){k.box(s*1.13,1.55,z,1.2,.62,.045,white);return;}
    const fold=Array.from({length:13},(_,i)=>i),cloth=z<6?0x6b5a4c:0x3b4c66;
    k.patch([2.0,1.1,.16].map(y=>fold.map(i=>[s*(.5+(i%2)*.028),y,z+.05+i*.017])),cloth,()=>[-s,0,0]);
    k.tube([[s*.51,2.02,z+.04],[s*.51,2.02,z+.3]],.008,steel,6);
  });
  // Economy seat: contoured cushion and back, wrapped head cushion, folding table, screen and pocket behind.
  const cushion=[[-.26,.355],[-.27,.43],[-.2,.472],[.14,.45],[.18,.335]];
  const back=[[.12,.44],[.168,.62],[.225,.98],[.262,1.15],[.292,1.185],[.322,1.15],[.25,.42]];
  const move=(p,z,sy=1,dy=0)=>p.map(([a,y])=>[z+a,dy+y*sy]);
  function economy(z,s,row) {
    const x0=.39,p=.422,fabric=row%2?0x43536b:0x3b4a60,head=0xd3d8dc;
    for(let j=0;j<3;j++) {
      const a=x0+j*p+.024,b=x0+(j+1)*p-.024,c=s*(a+b)/2,l=Math.min(s*a,s*b),r=Math.max(s*a,s*b);
      k.prism(move(cushion,z),l,r,.022,fabric);
      k.prism(move(back,z),l,r,.024,fabric);
      k.soft(c,.985,z+.228,.29,.185,.075,.03,head,q=>[q[0],q[1],q[2]+(q[1]-1.07)*.16]);
      // Hard shell behind, table closed, literature pocket.
      const tilt=q=>[q[0],q[1],q[2]+(q[1]-.8)*.1],low=q=>[q[0],q[1],q[2]+(q[1]-.5)*.14];
      k.box(c,.655,z+.322,.355,.27,.022,0xaab2b9,'f',tilt);
      k.box(c,.893,z+.342,.06,.022,.014,0x59636d,'fb',tilt);
      k.box(c,.45,z+.292,.34,.185,.04,0x232f42,'fb',low);
      k.box(c,.62,z+.303,.24,.045,.016,(j+row)%3?0xe7e3d8:0xc9513f,'fb',low);
      k.box(c,.952,z+.338,.285,.178,.024,0x14181d,'f',tilt);
      const v=y=>z+.352+(y-.8)*.1;
      screen([[c-.118,.972,v(.972)],[c+.118,.972,v(.972)],[c+.118,1.108,v(1.108)],[c-.118,1.108,v(1.108)]],['map','film','info','film','off'][(row*5+j*3+(s>0?0:2))%5]);
    }
    for(let j=0;j<=3;j++) {
      const x=s*(x0+j*p);
      k.box(x,.598,z-.035,.048,.05,.345,0x39434f,'a');
    }
    k.box(s*(x0-.012),.33,z-.02,.022,.3,.3,0xaab2b9);
    for(const x of [x0+.12,x0+1.14]) {
      k.box(s*x,0,z-.16,.035,.34,.05,0x7d868e,'bt');k.box(s*x,0,z+.14,.035,.34,.05,0x7d868e,'bt');
    }
    k.box(s*1.023,.29,z-.01,1.2,.05,.36,dark,'t');
  }
  // Business seat: a wide leather recliner with a leg rest, a shared console and a shell around the head.
  function business(z,s,row) {
    const leather=0x55606f,rest=0xc7b089;
    for(const [j,x] of [[0,.755],[1,1.34]]) {
      const c=s*x,l=c-.235,r=c+.235;
      k.prism(move(cushion,z,1.02).map(([a,y])=>[a<z?a-.06:a,y]),l,r,.035,leather);
      k.prism([[z-.33,.16],[z-.36,.2],[z-.33,.42],[z-.28,.44],[z-.27,.16]],l+.02,r-.02,.02,leather);
      k.prism(move(back,z+.02,1.06,-.02),l,r,.035,leather);
      k.soft(c,1.0,z+.245,.33,.2,.09,.04,rest,q=>[q[0],q[1],q[2]+(q[1]-1.1)*.16]);
      for(const y of [.62,.77,.9])k.box(c,y,z+.165+(y-.62)*.16,.4,.006,.03,0x3e4754,'b');
      // Shell and the big screen for the seat behind.
      k.soft(c,.1,z+.43,.56,1.13,.05,.024,0xdcd6cb,q=>[q[0],q[1],q[2]+(q[1]-.6)*.05]);
      k.soft(c,.76,z+.462,.42,.27,.02,.01,0x101418,q=>[q[0],q[1],q[2]+(q[1]-.6)*.05]);
      const v=y=>z+.4745+(y-.6)*.05;
      screen([[c-.195,.775,v(.775)],[c+.195,.775,v(.775)],[c+.195,1.015,v(1.015)],[c-.195,1.015,v(1.015)]],['map','film','info'][(row+j+(s>0?0:1))%3]);
      k.soft(c,.36,z+.475,.36,.2,.05,.02,0x3a3f47);
      k.soft(c,.68,z+.47,.44,.03,.05,.01,wood);
      k.box(c,.0,z+.02,.4,.33,.42,0x3a414a,'bt');
    }
    const c=s*1.047;
    k.soft(c,.3,z+.02,.11,.33,.66,.02,0xd6d0c4);k.soft(c,.63,z+.02,.12,.018,.68,.008,wood);
    k.soft(s*.497,.3,z+.05,.05,.33,.62,.02,0xd6d0c4);k.soft(s*.497,.63,z+.05,.055,.018,.6,.008,wood);
    k.soft(s*1.6,.3,z+.05,.05,.33,.62,.02,0xd6d0c4);
    k.knob([c,.648,z-.2],[0,1,0],.03,.09,0xdfe9ee,10);
  }
  // First class: one suite on each side with walls, a side table, an ottoman and a wide screen.
  function first(z,s,row) {
    const c=s*1.06,hide=0xcbb795,shell=0xe6e0d4;
    k.prism(move(cushion,z,1.02).map(([a,y])=>[a<z?a-.1:a,y]),c-.31,c+.31,.045,hide);
    k.prism([[z-.38,.1],[z-.41,.16],[z-.38,.42],[z-.32,.45],[z-.3,.1]],c-.29,c+.29,.03,hide);
    k.prism(move(back,z+.02,1.1,-.03),c-.31,c+.31,.045,hide);
    k.soft(c,1.03,z+.26,.42,.2,.1,.045,0xf0e8da,q=>[q[0],q[1],q[2]+(q[1]-1.1)*.16]);
    for(const y of [.6,.74,.88])k.box(c,y,z+.16+(y-.6)*.16,.54,.006,.03,0x97845f,'b');
    k.soft(c+s*.09,.485,z+.03,.3,.24,.12,.05,0x3d5a63,q=>[q[0],q[1],q[2]+(q[1]-.55)*.3]);
    k.box(c,0,z,.56,.33,.5,0x554b42,'bt');
    // Suite walls: tall behind the head, lower beside the aisle, open in front of the seat.
    k.soft(s*1.08,.03,z+.55,1.18,1.3,.06,.03,shell);
    k.soft(s*1.08,1.33,z+.55,1.2,.022,.07,.01,brass);
    k.soft(s*.505,.03,z+.12,.05,1.12,.9,.022,shell);
    k.soft(s*.505,1.15,z+.12,.056,.02,.9,.008,brass);
    k.box(s*.476,.2,z+.12,.004,.8,.76,wood);
    k.soft(s*.62,.3,z+.02,.17,.32,.72,.03,shell);k.soft(s*.62,.62,z+.02,.18,.02,.74,.008,wood);
    // Window side table with a lamp and a glass.
    k.soft(s*1.53,.03,z-.02,.28,.6,1.02,.03,shell);k.soft(s*1.53,.63,z-.02,.3,.022,1.04,.01,wood);
    k.knob([s*1.56,.65,z+.32],[0,1,0],.04,.02,brass,12);k.knob([s*1.56,.67,z+.32],[0,1,0],.01,.16,brass,6);
    k.tube([[s*1.56,.82,z+.32],[s*1.56,.94,z+.32]],t=>.075-.03*t,0xfff0cf,12);
    k.tube([[s*1.5,.652,z-.16],[s*1.5,.74,z-.16]],t=>.026+.008*t,0xd9e6ee,10);
    k.soft(s*1.53,.656,z+.08,.17,.02,.23,.005,0x2a3b52);
  }
  // The wall a suite looks at: ottoman in a niche and the screen above it.
  function front(z,s,kind) {
    k.soft(s*1.08,.03,z+.05,1.1,.36,.36,.03,0xe6e0d4);k.soft(s*1.08,.39,z+.06,.62,.09,.36,.035,0xcbb795);
    k.soft(s*1.08,.6,z,.86,.52,.04,.02,0x101418);
    screen([[s*1.08-.41,.625,z+.0215],[s*1.08+.41,.625,z+.0215],[s*1.08+.41,1.09,z+.0215],[s*1.08-.41,1.09,z+.0215]],kind);
    k.soft(s*1.08,1.13,z+.01,.95,.03,.05,.01,brass);
  }
  seatSection(()=>{
    rowsAt.forEach(([cls,z],row)=>both(s=>({first,business,economy})[cls.id](z,s,row)));
  });
  both(s=>{front(.67,s,s>0?'map':'film');front(2.62+.6,s,s>0?'info':'map');});
  // Screens on the partition for the first business row; the first economy row looks at the divider.
  both(s=>{for(const x of [.755,1.34]) {
    const c=s*x;
    k.soft(c,.76,5.095,.42,.27,.03,.01,0x101418);
    screen([[c-.195,.775,5.1115],[c+.195,.775,5.1115],[c+.195,1.015,5.1115],[c-.195,1.015,5.1115]],s>0?'map':'info');
  }});
  // Row numbers on the bins, read from the aisle.
  rowsAt.forEach(([,z],row)=>both(s=>{
    const at=(u,v)=>[s*(.838+v*.075),1.724-v*.064,z-.1+u];
    const q=[at(-s*.065,1),at(s*.065,1),at(s*.065,0),at(-s*.065,0)].map(p=>[p[0]-s*.006,p[1]-.007,p[2]]);
    screen(q,'row'+row+(s>0?'L':'R'));
  }));
  // Drop-down monitors over the aisle.
  for(const z of monitors) {
    k.soft(0,1.865,z,1.09,.27,.07,.02,0x15191e);
    if(!airborne){bridgeSign(k,z);continue;}
    monitorBack(k,z);
    // The cross-aisle monitors share the exit station. Mount the signs on
    // the housing instead of hiding them inside it, clear of both vents.
    const cross=exits.includes(z);
    if(cross){
      exitPanel(0,1.935,z-.037,-1);
      exitPanel(.325,1.935,z+.037,1);
    }
    const r=cross?.115:.5, h=(r+.5)*.115;
    screen([[-.5,2-h,z+.0365],[r,2-h,z+.0365],[r,2+h,z+.0365],[-.5,2+h,z+.0365]],'wide');
  }
  // Rear: two lavatories, then the galley across the tail with a jump seat.
  both(s=>lav(s,28.02,28.98));
  galley(end-.02,-1,3.2);
  if(!airborne)k.box(0,1.29,end-.12,1.4,.37,.05,dark);
  k.box(0,2.06,28.7,3.4,.03,1.6,0xeeeeea,'t');
  // The end wall towards the flight deck. The door itself is separate because the crew can open it.
  both(s=>k.box(s*1.06,0,flightDeckDoor-.03,1.3,2.17,.05,liner));
  k.box(0,1.93,flightDeckDoor-.03,.84,.25,.05,liner);
  return k;
}

export function flightDeckLeaf(k=kit(lamps,{normals:false})) {
  const z=flightDeckDoor-.03;
  k.soft(0,.01,z,.8,1.92,.045,.012,0xd5d8d8);
  k.soft(.31,.95,z+.03,.05,.13,.03,.01,steel);
  k.knob([0,1.5,z+.022],[0,0,1],.018,.006,dark,10);
  k.soft(-.32,1.2,z+.03,.07,.12,.014,.004,0x2a3036);
  return k;
}

// One geometry for all gates and one for flight. The light is baked, so the material only dims it at night.
const built={};
// The seats have identical lighting and screens before and after takeoff.
// Reuse the first cabin's finished arrays, without caching another mesh.
// Doors and windows precede the seats, so their vertex offset can differ.
let seating;
function appendSeats(k,displays) {
  const {geometry,first,end,from,to,labels}=seating;
  const p=geometry.attributes.position.array,c=geometry.attributes.color.array;
  const idx=geometry.index.array,shift=(k.pos.length-first)/3;
  // Copy straight into the final buffers. A second set of staging pages
  // for every seat would coexist with both meshes during pushback.
  k.pos.append(p.subarray(first,end));
  k.col.append(c.subarray(first,end));
  k.idx.append(idx.subarray(from,to),shift);
  for(const [quad,name] of labels)displays.push([quad.map(point=>point.slice()),name]);
}

export function cabinShape(T,airborne) {
  const key=airborne?'air':'gate';
  if(!built[key]) {
    const displays=[], k=kit(lamps,{normals:false,paged:true});
    let section;
    cabinInterior(k,{airborne,screen:(q,name)=>displays.push([q,name]),seatSection(draw) {
      if(seating)return appendSeats(k,displays);
      const first=k.pos.length,from=k.idx.length,label=displays.length;
      draw();
      section={first,end:k.pos.length,from,to:k.idx.length,labels:displays.slice(label)};
    }});
    const geometry=k.geometry(T);
    built[key]={geometry,displays,triangles:k.triangles};
    // Once both shapes exist neither needs a recipe for the other.
    seating=section && {geometry,...section};
  }
  return built[key];
}
export function cabinMesh(T,airborne=false) {
  const mesh=new T.Mesh(cabinShape(T,airborne).geometry,new T.MeshBasicMaterial({vertexColors:true}));
  mesh.name='airliner-cabin';
  return mesh;
}
