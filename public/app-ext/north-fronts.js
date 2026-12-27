// Imported by the chunk worker only for KP cells with mapped commercial use.
// The category sign, windows and setback are estimates. No shop simulation.
import homes from './north-homes.js';
import { counters } from './north-shops.js';

const { min,max,round,fround,hypot,abs,cos,sin,PI }=Math;
const address=(x,z)=>x*16777216+z;
const panels=new Map();
for(const [,,rows] of counters)for(const row of rows)panels.set(address(row[0],row[1]),row);
const names={
  meal:'식당', goods:'잡화상점', shop:'상점', department:'백화점', food:'식료품',
  fish:'수산물', meat:'고기상점', fruit:'남새상점', drink:'청량음료점', cloth:'조선옷점',
  photo:'사진관', flower:'꽃상점', pharmacy:'약국', barber:'리발관', cafe:'차집',
  book:'책방', foreign:'외국문책방',
};

export default withShops(homes);

// A neighbourhood with its own apartment facades can still keep the
// counters on this cell, including shops below those apartments.
export function withShops(render){
  return Object.assign(draw,render);
  function draw(b,wall,detail,coll,base,top,height,box,quad,earcut,ax,az,a0,w0,a1,w1,palette) {
    const p=b.pts;
    const row=detail && panels.get(address(round(p[0]*10),round(p[1]*10)));
    if(!row || row[2]!==round(p[2]*10) || row[3]!==round(p[3]*10))
      return render(b,wall,detail,coll,base,top,height,box,quad,earcut,ax,az,a0,w0,a1,w1,palette);
    // Keep the existing roof, collision and glass paths. A visible entrance
    // replaces the generic house door only on the chosen street wall.
    const counter={edge:abs(row[4])-1,ceiling:top-.2};
    const done=render(b,wall,detail,coll,base,top,height,box,quad,earcut,ax,az,a0,w0,a1,w1,palette,counter);
    const width=counter.edge*2<p.length && front(p,row,counter,detail,height,quad,box);
    // The civic layer can draw a compound wall across the shop. Reserve only
    // the fitted bay. Structured clone preserves the shared footprint key and
    // leaves the numbered collision records (including the building) intact.
    if(width && (b.k===1 || b.k===2))
      (coll.frontages ||= new Map()).set(p,[counter.edge,width]);
    return done;
  }
}

// Original block lettering on an 18 unit grid. Ink is actual geometry in
// the detail mesh so the labels follow oblique, curved and stepped streets.
function oval(x,y,w,h) {
  return Array.from({length:13},(_,i)=>[x+w*cos(PI*i/6),y+h*sin(PI*i/6)]).flat();
}
const tailG=[3,12,15,12,15,17],tailN=[3,12,3,17,15.5,17];
const tailM=[3,12,15,12,15,17,3,17,3,12],tailO=oval(9,14.3,5.5,2.8);
const tailB=[[3,11.5,3,17,15,17,15,11.5],[3,14,15,14]];
const tailL=[[3,11,15,11,15,14,3,14,3,17,15.5,17]];
const a=[13,1,13,9.4],aBar=[13,5,17.4,5],i=[15,1,15,9.4];
const flat=[1,9,17,9],u=[1,8,17,8],stem=[9,8.3,9,11];
const si=[[5,1.2,4.6,4.8,1.3,9],[4.7,4.7,9.1,8.6]];
const ji=[[1,1.9,9.4,1.9],[5.5,2,4.5,5.4,1,9],[4.7,5,9.6,8.7]];
const eye=[1.6,2,7,2,7,5.4,1.6,5.4,1.6,9,7,9];
const glyphs={
  식:[...si,i,tailG],
  당:[[9,1.9,1.9,1.9,1.9,8.7,9.3,8.7],a,aBar,tailO],
  차:[[3.6,1.2,7.6,1.2],[1,4.6,10.2,4.6],[5.7,4.6,5.3,9.4,1,15.3],[5.3,9.3,10.2,14.4],[13.2,1,13.2,17],[13.2,8,17.5,8]],
  집:[...ji,i,...tailB],
  약:[oval(5.2,5.4,3.9,3.9),a,[13,3,17,3],[13,7.3,17,7.3],tailG],
  국:[[3,1.6,14.6,1.6,14.2,7],u,stem,tailG],
  사:[[5.2,2,4.8,9.1,1,15],[4.8,9.1,10,14.7],[13.2,1,13.2,17],[13.2,8,17.5,8]],
  진:[...ji,i,tailN],
  관:[[1.1,1.8,9.3,1.8,8.9,7.1],[.8,10,10.6,9.3],[4.5,6,4.5,9.5],[13.1,1,13.1,12],[13.1,6.1,17.3,6.1],tailN],
  리:[[1.4,2.3,9.6,2.3,9.6,8.6,1.4,8.6,1.4,15.2,10.7,14.5],[15.2,1,15.2,17]],
  발:[[1.6,1.2,1.6,8.6,9.3,8.6,9.3,1.2],[1.6,4.5,9.3,4.5],a,aBar,...tailL],
  꽃:[[2,1.5,8,1.5,8,5.4],[8,1.5,15,1.5,15,5.4],[9,5.2,9,8.3],u,
       [6.5,10.4,11.5,10.4],[2.8,13,15,13],[9,13,7.4,15.1,3.3,17.1],[8.7,14,14.8,17]],
  상:[...si,a,aBar,tailO],
  조:[[2.5,2,15.4,2],[9.3,2,8.5,6,2,10.4],[8.5,5.8,16,10.4],[9,10,9,15.7],[1,15.8,17,15.8]],
  선:[...si,[9.2,4.4,14.7,4.4],[15,1,15,11],tailN],
  옷:[oval(9,4,5.3,2.8),[9,7,9,10],[1,10,17,10],[9,12,7.5,14.8,3.1,17.4],[8.7,13.5,14.8,17.2]],
  백:[[1.2,1.4,1.2,8.9,7,8.9,7,1.4],[1.3,5,7,5],[11,1,11,9.8],[11,5.1,15.7,5.1],[16,1,16,10],tailG],
  화:[[4.5,1,7.4,1],[1,4.1,10.2,4.1],oval(5.6,8.5,3.3,2.7),[5.6,11.4,5.6,14.8],[.7,15.3,11.2,14.4],[13.2,1,13.2,17],[13.2,8,17.5,8]],
  남:[[1.7,1.3,1.7,8.4,9.4,8],a,aBar,tailM],
  새:[[4,2.4,3.6,9.1,.9,14.8],[3.5,9,7.8,14.5],[10.3,1,10.3,16.2],[10.4,8,15.8,8],[16,1,16,17]],
  료:[[3,1.5,14.8,1.5,14.8,5.2,3,5.2,3,9,15.3,9],[5.7,11.4,5.7,15.7],[12.4,11.4,12.4,15.7],[1,15.8,17,15.8]],
  품:[[2.8,1.3,15,1.3],[2.8,5.4,15,5.4],[5,1.3,5,5.4],[13,1.3,13,5.4],u,stem,tailM],
  청:[[4,1,7.4,1],[1,3.8,9.8,3.8],[5.5,3.8,4.5,6.5,1,9.6],[5,6,9.4,9.4],[10.4,5.6,15.1,5.6],i,tailO],
  량:[eye,a,[13,3,17,3],[13,7.3,17,7.3],tailO],
  음:[oval(9,3.9,5.4,2.6),flat,tailM],
  점:[...ji,[9.6,4.9,14.7,4.9],i,tailM],
  잡:[...ji,a,aBar,...tailB],
  외:[oval(6,6,4.2,3.9),[6,10,6,14.5],[1,15,11.7,14],[15,1,15,17]],
  문:[[3,1.1,15,1.1,15,5.8,3,5.8,3,1.1],u,[10,8,10,13],tailN],
  책:[[2.8,1,6,1],[.8,3.9,8.1,3.9],[4.4,4,3.7,6.7,.8,9.5],[4,6.1,7.7,9.3],[11,1,11,9.7],[11,5.3,16,5.3],[16,1,16,10],tailG],
  방:[[1.6,1.2,1.6,8.6,9.3,8.6,9.3,1.2],[1.6,4.5,9.3,4.5],a,aBar,tailO],
  수:[[9.4,1,8.4,4.4,2.6,7.6],[8.7,3.7,15.6,7.6],[1,10.5,17,10.5],[9,10.5,9,17]],
  산:[...si,a,aBar,tailN],
  물:[[3,1,15,1,15,5,3,5,3,1],u,stem,...tailL],
  고:[[3,2.4,15,2.4,14.5,11.3],[6.6,8.4,6.6,15.8],[1,15.8,17,15.8]],
  기:[[1.7,2.5,9.6,2.5,8.7,8.9,5.9,12.8,1.9,15.2],[15,1,15,17]],
};

const paint=hex=>[hex>>16,hex>>8&255,hex&255].map(v=>(v/255)**2.2);
const bone=paint(0xede8d6),milk=paint(0xf7f3e6),silver=paint(0xbcc7c3),shade=paint(0x354046);
const crimson=paint(0xae2d23),gold=paint(0xf8cd66),jade=paint(0x186448),blue=paint(0x245881);
const tile=paint(0x9caaa7),black=paint(0x20353e),brass=paint(0xc9ae6c),wine=paint(0x681535);
const greens=[0x70a797,0x4c8079,0x33705f,0x447b7f].map(paint);
const browns=[0xa66548,0xb97a53,0x88504a,0xb7826b].map(paint);
const goods=[0xdbb265,0xc6bf9c,0x9f5237,0xbd804b,0xb8c5b8,0x70937f,0xc68f97,0x907259].map(paint);

// surfaceDetail=5000 keeps the wall shader's lighting and weather, without
// interpreting painted metal, red letters or merchandise as wall finishes.
const enamel=5000,glazing=6000;
const tint=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
const nickel=paint(0x9aaeb4),teal=paint(0x277867),paper=paint(0xeee0b4);
const sky=paint(0x406278),inkBlue=paint(0x26445a),leaf=paint(0x377a4a),lime=paint(0x90ac54);
const citrus=paint(0xf9ac36),clay=paint(0xb75b42),rose=paint(0xdb5282),plum=paint(0x743e4b);

// All dimensions are metres, from the wall centre looking in from the
// pavement. Keep the fitted objects in the existing near detail batch.
function fittings(mesh,quad,box,at,ux,uz,seed) {
  const nx=-uz,nz=ux,phase=(1+2*(seed&31))*512+16;
  const v=(u,y,d,c,turn=0)=>{
    const f=turn?Math.sqrt(1-turn*turn):1;
    return mesh.v(...at(u,y,d),nx*f+ux*turn,0,nz*f+uz*turn,c,enamel);
  };
  const face=(a,b,y,t,d,c,top=c)=>mesh.q(v(a,y,d,c),v(b,y,d,c),v(b,t,d,top),v(a,t,d,top));
  const taper=(u,y,d,w,W,h,c,top=c)=>mesh.q(v(u-w,y,d,c),v(u+w,y,d,c),v(u+W,y+h,d,top),v(u-W,y+h,d,top));
  const slab=(u,y,d,w,h,b,c)=>box(mesh,...at(u,y,d),w,h,b,c,ux,uz,enamel,true);
  const deck=(a,b,y,d,f,c)=>quad(mesh,[at(a,y,d),at(b,y,d),at(b,y,f),at(a,y,f)],0,1,0,c,enamel);
  const end=(x,y,t,d,f,side,c)=>quad(mesh,
    [at(x,y,d),at(x,y,f),at(x,t,f),at(x,t,d)],ux*side,0,uz*side,tint(c,.63),enamel);
  // Wrap an open-backed frame section into the recess. The head and
  // sill cover its ends. Never emit the hidden back or end caps.
  function post(u,y,t,w,d,f,c) {
    const a=u-w*.5,b=u+w*.5;
    face(a,b,y,t,f,c);
    end(a,y,t,d,f,-1,c);
    end(b,y,t,d,f,1,c);
  }
  // Sample the inside of a single glass pane, including its reflected
  // sky and evening light. An explicit finish selects a divided sash.
  // Unclassified blue would randomly switch to a brick opening outside
  // Seoul. Stay inside one half of the sash (.12 to .478, .24 to .76).
  function pane(a,b,y,t,slot) {
    // The close window pass cuts openings through procedural glass in a
    // 32 m cell. Keep a shaded inner lining behind each opening.
    face(a,b,y,t,.117,black,sky);
    const p=(u,h,s,r)=>mesh.v(...at(u,h,.165),nx,0,nz,sky,glazing,slot+s,phase+r);
    mesh.q(p(a,y,.156,.277),p(b,y,.455,.277),p(b,t,.455,.735),p(a,t,.156,.735));
  }
  return {face,taper,slab,post,pane,deck,end,v,t:mesh.t,q:mesh.q};
}

function entrance({face,slab,pane,post},y,head,jamb,frame) {
  const r=jamb-.04,rail=head-.32;
  for(const s of [-1,1]){
    const l=s<0?-r:.028,b=s<0?-.028:r;
    pane(l,b,y+.12,head,s<0?4:5);
    face(l,b,y+.045,y+.235,.272,tint(frame,.57),frame);
    face(l,b,y+.54,y+.59,.264,frame);
    face(l,b,rail,rail+.063,.273,frame);
    post(.046*s,y+.04,head,.074,.14,.295,frame);
    post((jamb+.043)*s,y,head,.15,.11,.394,frame);
    // Pull handles have open space behind the grip and two sockets.
    post(s*.153,y+.782,y+1.208,.048,.335,.395,frame);
    for(const h of [.775,1.17])post(s*.153,y+h,y+h+.057,.076,.165,.351,silver);
  }
  slab(0,y-.138,.293,2*jamb+.32,.196,.632,tile);
}

// Three types of enclosure share the door and sign. Broad shop windows
// get a shadowed transom. A drinks counter has a higher apron and a
// green lip, leaving the serving hatch and its sliding tracks visible.
function windows(kit,name,seed,y,head,jamb,w,frame,wall) {
  const {face,pane,post,deck,slab}=kit;
  const drinks=name==='drink',dining=name==='meal'||name==='cafe';
  const sill=drinks?.872:dining?.437:.537;
  const bottom=y+sill,rail=head-(drinks?.185:.284);
  for(const side of [-1,1]){
    const a=side<0?-w+.27:jamb+.246,b=side<0?-jamb-.246:w-.27;
    const panes=max(1,round((b-a)/(drinks?1.05:1.42))),step=(b-a)/panes;
    const rim=drinks?teal:frame;
    face(a-.224,b+.224,y-.16,bottom-.035,.208,tint(tile,.75),drinks?milk:tile);
    face(a-.204,b+.204,y+.058,y+.122,.251,tint(tile,.53));
    const x=side*(w-.135);
    post(x,y-.16,head,.183,.06,.29,drinks?teal:seed&1?nickel:bone);
    if(drinks){
      // Narrow vertical folds in the enamel apron below the serving track.
      for(let u=a;u<b;u+=.247)face(u,u+.019,y+.147,bottom-.1,.255,tint(tile,.79));
    }else if(dining){
      // Paired, narrow wall lamps in the stone returns.
      const low=head-.778;
      post(x,low,low+.515,.114,.288,.355,shade);
      post(x,low+.044,low+.47,.081,.353,.422,milk);
    }
    slab((a+b)/2,bottom-.11,.271,b-a+.134,.11,drinks?.625:.34,rim);

    face(a,b,rail,rail+.057,.325,frame);
    face(a,b,head-.075,head,.312,tint(wall,.53));
    for(let i=0;i<panes;i++){
      const l=a+i*step,r=l+step;
      pane(l,r,bottom,head,side<0?i:6+i);
      if(drinks){
        const d=.35+(i%2)*.065;
        face(l,r,bottom+.01,bottom+.062,d,milk);
        face(l+.064,l+.107,bottom+.05,rail,d,frame);
        face(l,r,rail+.06,head-.063,.25,tint(teal,.45),teal);
      }
      post(l,bottom,head,.069,.127,.386,frame);
    }
    post(b,bottom,head,.069,.127,.386,frame);
    deck(a,b,rail+.057,.162,.325,frame);
    const space=rail-bottom-.035;
    if(space>.35)display(kit,name,a+.048,b-.048,bottom,space,panes,side,seed);
    if((name==='food' || name==='goods' && (seed&2)) && side<0 && space>1.03){
      const m=a+step*.53;
      // A coloured shop card hung from the upper rail.
      face(m-.153,m+.153,rail-.38,rail,.287,bone);
      landscape(kit,m,rail-.325,.124,.276,.334,clay);
    }
  }
}

// Shallow curved objects sit against the dark rear of the case. Share
// vertices along the profile, from the shaded sides to the rounded front.
function vessel({v,q},u,y,w,h,c,profile,d=.21) {
  const dim=tint(c,.56),rim=tint(c,1.22);
  for(let j=0,prev;j<profile.length;j+=2){
    const r=profile[j]*w,b=y+profile[j+1]*h,f=min(.112,r);
    const i=v(u-r,b,d,dim,-.91);
    v(u-r*.4,b,d+f,rim,-.28);
    v(u+r*.4,b,d+f,c,.28);
    v(u+r,b,d,dim,.91);
    if(j)for(let k=0;k<3;k++)q(prev+k,prev+k+1,i+k+1,i+k);
    prev=i;
  }
}
const cup=[.68,0,1,1],bowl=[.44,0,.82,.42,1,1];
const roundFruit=[.42,0,1,.46,.82,.85,.28,1];

// The neck, shoulder and bands meet at the same depth as the curved
// sides. A decal on a separate plane would float off the bottle at an angle.
function flask(kit,u,y,h,c,label) {
  const {face,taper,v,q}=kit,r=h*.207,w=r*.73,d=.269;
  const body=y+h*.628,shoulder=y+h*.769,cap=y+h*.92;
  const glow=tint(c,1.43);
  for(const side of [-1,1]){
    const a=u+side*r,b=u+side*w,dark=tint(c,.57);
    q(v(a,y,d-r,dark,side*.81),v(b,y,d,c),v(b,body,d,glow),v(a,body,d-r,dark,side*.81));
  }
  const l=u-w,b=u+w;
  face(l,b,y,y+.136*h,d,tint(c,.63),c);
  face(l,b,y+.136*h,y+.418*h,d,tint(label,.78),label);
  face(l,b,y+.418*h,body,d,c,glow);
  taper(u,body,d,w,r*.4,shoulder-body,glow,c);
  face(u-r*.4,u+r*.4,shoulder,cap,d,c);
  face(u-r*.474,u+r*.474,cap,y+h,d,brass,gold);
}

// Tiny original landscapes for the photographer's samples, book covers
// and shop cards. Keep the colours in the mesh, with no pasted photos.
function landscape({v,q},u,y,w,h,d,skyline,flip=1) {
  // The four strips share the mountain outline, including at grazing
  // angles. A separate image plane can visibly slide along a small cover.
  const x=[-1,-.46,-.08,.37,1],height=[.11,.63,.38,.81,.16];
  const near=tint(skyline,.49);
  for(let k=0,prev;k<x.length;k++){
    const a=u+w*x[k]*flip,b=y+h*height[k];
    const i=v(a,y,d,near);
    v(a,b,d,k%2?teal:leaf);
    v(a,b,d,paper);
    v(a,y+h,d,skyline);
    if(k){
      q(prev,i,i+1,prev+1);
      q(prev+2,i+2,i+3,prev+3);
    }
    prev=i;
  }
}

function library(kit,u,y,w,h,n) {
  const {face,deck}=kit;
  const count=max(3,round(w/.122)),gap=2*w/count,cover=n%count,pile=(cover+1+(n&1))%count;
  for(let i=0;i<count;i++){
    const x=u-w+gap*(i+.5),H=h*(.66+.09*((n+i*3)%5));
    if(i===pile){
      for(let j=0;j<3;j++){
        const k=y+j*.057,p=x-gap*(.427+.043*(j&1)),r=p+gap*.912;
        face(p,r,k,k+.014,.266,goods[(i+n+j)&7]);
        face(p,r,k+.014,k+.057,.266,tile,paper);
        if(j===2)deck(p,r,k+.057,.177,.266,goods[(i+n+j)&7]);
      }
    }else if(i===cover){
      const a=x-gap*.48,b=x+gap*.48,c=goods[(n+i)&7];
      face(a,b,y,y+H*.12,.303,c);
      landscape(kit,x,y+H*.12,gap*.48,H*.61,.303,n&1?sky:rose,n&2?1:-1);
      face(a,b,y+H*.73,y+H*.81,.303,paper);
      face(a,b,y+H*.81,y+H,.303,c);
      deck(a,b,y+H,.211,.303,paper);
    }else{
      for(let j=0;j<3;j++){
        const m=x+gap*(j-1)*.327,l=m-gap*.148,r=m+gap*.148;
        const top=y+H*(.84+.072*((j+i)%3));
        const c=goods[(n+i*2+j)&7],d=.236+.027*(j&1);
        face(l,r,y,top-.055,d,tint(c,.42),c);
        face(l,r,top-.055,top-.036,d,paper);
        face(l,r,top-.036,top,d,c);
      }
    }
  }
}

// An uninterrupted tray can hold stacks of packets, jars or medicine
// boxes. The folded end, lid and paper band catch different amounts of sky.
function packets({face,deck,taper,end},u,y,w,h,n,med) {
  const count=max(3,round(w/(med?.118:.114))),gap=w*2/count;
  for(let i=0;i<count;i++){
    const x=u-w+gap*(i+.5),r=gap*.448,a=x-r,b=x+r;
    const kind=n+(i>>1)*3,bag=!med && !(kind%3);
    const H=h*(.68+.069*(kind%5)),top=y+H;
    const c=med?milk:goods[kind&7],d=.262+.023*(kind&1);
    const band=med?(i&2?teal:blue):(i&2?paper:gold);
    if(bag){
      taper(x,y,d,r*.86,r,H*.62,tint(c,.63),c);
      taper(x,y+H*.62,d,r,r*.82,H*.29,c,band);
      taper(x,y+H*.91,d,r*.94,r*.94,H*.09,band);
    }else{
      // Return the two outer ends of each stack to the back of the shelf.
      if(i===0)end(a,y,top,.18,d,-1,c);
      if(i===count-1)end(b,y,top,.18,d,1,c);
      face(a,b,y,y+H*.47,d,tint(c,.7),c);
      face(a,b,y+H*.47,y+H*.71,d,band);
      face(a,b,y+H*.71,top,d,c);
      deck(a,b,top,.18,d,tint(c,1.08));
    }
  }
}
function fern(kit,u,y,size,flowers,variant) {
  const {t,v}=kit,h=size*.38;
  const pot=flowers?(variant&1?inkBlue:teal):clay;
  vessel(kit,u,y,h*.43,h*.87,pot,cup);
  vessel(kit,u,y+h*.87,h*.46,h*.13,flowers?brass:paper,[.94,0,1,1]);
  const root=y+h*.91;
  for(let i=-3;i<=3;i++){
    const s=i/3,top=y+size*(.913-.283*abs(s)+.047*((variant+i+4)%4));
    const x=u+size*(.352*s+.028*((variant+2*i+7)%3-1));
    const l=v(u-.026,root,.256,leaf),r=v(u+.026,root,.256,leaf);
    const peak=v(x,top,.29,i&1?lime:teal);
    const flank=v(x+size*.059*(i<0?-1:1),top-size*.225,.319,i&1?leaf:lime);
    t(l,r,flank);t(i<0?r:l,flank,peak);
    if(flowers && i%2===0){
      const c=[citrus,rose,crimson,bone,rose][(variant+(i>>1)+1)%5];
      const r=size*(.102+.016*((variant+i+3)%3));
      // Folded petals meet at the centre of the head.
      const eye=v(x,top,.346,gold);
      for(let k=0,prev;k<=18;k++){
        const a=k*PI/9+.6*i+variant,b=r*(k%3?.98:.70);
        const edge=v(x+b*cos(a),top+b*sin(a),k%3?.321:.294,k%3?c:tint(c,.58));
        if(k)t(eye,prev,edge);
        prev=edge;
      }
    }
  }
}

function dining(kit,u,y,w,h,n,cafe) {
  const {face,post,deck}=kit;
  const top=y+min(.38,h*.36),r=w*.89;
  // Short chair backs show just above the two place settings.
  const wood=browns[n&3];
  for(const dir of [-1,1]){
    const x=u+dir*r*.67;
    for(const d of [-1,1]){
      const leg=x+d*.101;
      face(leg-.02,leg+.02,y,top+.124,.211,tint(wood,.53),wood);
    }
    face(x-.117,x+.117,y+.099,y+.164,.215,tint(wood,.66));
    face(x-.127,x+.127,top+.048,top+.156,.211,wood,tint(wood,1.15));
  }
  post(u,y,top,.094,.196,.288,wood);
  deck(u-r,u+r,top,.18,.364,bone);
  face(u-r,u+r,top-.139,top-.095,.364,tint(wood,.57),wood);
  face(u-r,u+r,top-.095,top-.073,.364,brass);
  face(u-r,u+r,top-.073,top,.364,wood);
  for(const dir of [-1,1]){
    const x=u+dir*r*.60;
    vessel(kit,x,top,cafe?.068:.112,cafe?.116:.079,dir<0?bone:silver,cafe?cup:bowl,.255);
    // The whole opening follows the bowl. Keep the rim attached even in
    // the northernmost cells, where a float step can exceed 3 cm.
    const rim=cafe?.068:.112,Y=top+(cafe?.116:.079);
    deck(x-rim*.8,x+rim*.8,Y,.183,.281,cafe?shade:paper);
    deck(x-rim*.39,x+rim*.39,Y,.281,.255+rim,cafe?shade:bone);
  }
  if(n&1)flask(kit,u,top,min(.283,h*.36),jade,paper);
  else vessel(kit,u,top,.069,min(.151,h*.24),teal,[.68,0,1,.44,.42,.79,.46,1],.223);
}

function crates(kit,u,y,w,h,n,kind) {
  const {face,post,deck,taper}=kit;
  const top=y+min(.215,h*.33),green=kind==='fruit',cold=kind==='fish';
  const c=green?browns[n&3]:nickel;
  post(u,y,top,w*2,.17,.344,c);
  for(const d of [-1,1])post(u+d*(w-.051),y,top,.08,.323,.39,tint(c,.79));
  deck(u-w,u+w,top,.184,.36,bone);
  const count=max(2,round(w/(green?.087:.153))),span=2*w/count;
  for(let j=0;j<count;j++){
    const x=u-w+span*(j+.5),r=span*.429;
    if(green){
      const color=[lime,citrus,crimson,leaf][n%4];
      vessel(kit,x,top,r,r*(n%4===3?2.73:1.89),color,roundFruit);
      if(j<count-1)vessel(kit,x+.5*span,top+r*1.19,r,r*1.81,tint(color,.79),roundFruit,.174);
    }else if(cold){
      taper(x,top,.24,r*.7,r,.044,inkBlue,nickel);
      taper(x,top+.044,.24,r,r*.6,.049,silver,blue);
      taper(x-r*.83,top-.004,.296,r*.174,r*.086,.117,inkBlue);
    }else{
      taper(x,top,.25,r,r*.72,.098,clay,rose);
      face(x-r*.814,x+r*.72,top+.053,top+.077,.303,paper);
    }
  }
}
// A mirror and a dark chair on a white pedestal, seen through a tiled
// window. Coordinates are relative to the sill, including on sloping roads.
function barber(kit,u,y,w,h) {
  const {face,post,deck,taper}=kit;
  const m=min(.421,w*.83),a=y+h*.38;
  face(u-m,u+m,a,y+h*.94,.205,silver);
  face(u-m+.036,u+m-.036,a+.04,y+h*.91,.255,inkBlue,nickel);
  face(u-w,u+w,y,a,.235,nickel,bone);
  deck(u-w,u+w,a,.237,.35,shade);
  for(const d of [-1,1]){
    face(u+d*m*.85-.036,u+d*m*.85+.036,a,a+.112,.302,d<0?jade:blue);
    post(u+d*m*.65,y+.205,y+.4,.065,.26,.353,black);
  }
  vessel(kit,u,y,.156,.109,bone,[1,0,1,.26,.41,1],.28);
  face(u-.061,u+.061,y+.1,y+.253,.365,milk);
  taper(u,y+.212,.381,m*.51,m*.59,h*.402,black,shade);
  face(u-.108,u+.108,y+.213+h*.407,y+.282+h*.407,.395,black);
  face(u-.028,u+.028,y+.229,y+.232+h*.422,.442,silver);
}

// A gathered skirt, a short jacket and two contrasting ribbon ends.
function dress({v,q,t,taper,face},u,y,w,h,n) {
  const r=min(.365,w*.81),H=h*.89,waist=y+H*.616;
  const c=[jade,rose,wine,blue][n&3],j=n&1?paper:milk;
  face(u-.024,u+.024,waist,y+h,.209,brass);
  for(let i=-3;i<3;i++){
    const s=i/3,b=(i+1)/3,f=.32-.084*abs(s),g=.32-.084*abs(b);
    const a=tint(c,i&1?.57:1),z=tint(c,i&1?1:.67);
    q(v(u+r*s,y+.026,f,a),v(u+r*b,y+.026,g,z),v(u+r*b*.39,waist,g,z),v(u+r*s*.39,waist,f,a));
  }
  taper(u,waist-.032,.296,r*.39,r*.51,H*.30,j);
  for(const dir of [-1,1]){
    const x=u+dir*r*.49;
    q(v(x,waist+H*.276,.252,j),v(x+dir*r*.48,waist+H*.083,.252,j),
      v(x+dir*r*.36,waist-H*.057,.303,paper),v(x-dir*r*.21,waist+H*.08,.31,j));
    t(v(u,waist+H*.11,.35,c),v(u+dir*r*.31,waist+H*.285,.35,c),v(u+dir*r*.18,waist+H*.285,.35,c));
  }
  taper(u+.044,waist-.141,.382,.04,.016,H*.11+.141,c);
}

function display(kit,name,a,b,y,h,panes,side,seed) {
  const {face,deck,post,slab}=kit;
  const step=(b-a)/panes,w=step*.42;
  const med=name==='pharmacy',books=name==='foreign'||name==='book';
  for(let i=0;i<panes;i++){
    const u=a+(i+.5)*step,n=(seed+i+side+3)>>>0;
    if(name==='meal'||name==='cafe'){
      if(i===(side<0?0:panes-1) && panes>1)fern(kit,u,y,min(.95,h*.9),false,n);
      else dining(kit,u,y,w,h,n,name==='cafe');
    }else if(name==='barber')barber(kit,u,y,w,h);
    else if(name==='cloth')dress(kit,u,y,w,h,n);
    else if(name==='flower'){
      for(const d of [-1,1]){
        const k=n*2+(d<0?1:0);
        fern(kit,u+d*w*.495,y,min(h*.83,w*1.41)*(.727+.081*(k%4)),true,k);
      }
    }else if(name==='fruit'||name==='fish'||name==='meat')crates(kit,u,y,w,h,n,name);
    else if(name==='photo'){
      post(u,y,y+h*.71,w*1.47,.185,.236,black);
      landscape(kit,u,y+h*.043,w*.65,h*.62,.282,n&1?sky:teal,n&1?1:-1);
    }else if(name==='drink'){
      if(i===1){
        const H=min(.453,h-.243),c=side<0?citrus:clay;
        post(u,y,y+.156,.349,.19,.344,teal);
        vessel(kit,u,y+.156,.168,H,c,[.93,0,1,.82,.92,1],.231);
        const lid=y+.156+H;
        slab(u,lid,.261,.363,.042,.204,milk);
        post(u,y+.095,y+.228,.053,.318,.424,nickel);
        post(u,y+.221,y+.268,.087,.323,.406,crimson);
        vessel(kit,u-.252,y,.055,.141,bone,cup,.214);
      }else for(let j=-2;j<=2;j++)flask(kit,u+j*w*.365,y,.256+.049*(n&1),n%3?teal:clay,j?paper:gold);
    }else{
      const levels=med?3:2;
      const space=min(h/(levels+.18),books?.39:.346);
      for(let k=0;k<levels;k++){
        const top=y+.045+k*space;
        const trim=med?teal:books?browns[(seed>>1)&3]:nickel;
        face(u-w,u+w,top-.045,top,.368,trim);
        deck(u-w,u+w,top,.17,.368,silver);
        if(books)library(kit,u,top,w,space*.9,n+k);
        else if(name==='food' && side>0 || name==='goods' && (n+k)%4===0){
          const count=max(3,round(w/.082));
          for(let j=0;j<count;j++){
            const set=n+k+(j>>2);
            flask(kit,u+w*((j*2+1)/count-1),top,space*(.79+.055*(set%3)),
              [jade,inkBlue,clay][set%3],set&1?paper:gold);
          }
        }else packets(kit,u,top,w,space*.865,n+k,med);
      }
    }
  }
}

// The board is read from the street. The signed edge in the packed
// footprint already gives the screen-right tangent.
function front(p,row,{edge,ceiling,storey=ceiling},mesh,height,quad,box) {
  const k=edge*2,j=(k+2)%p.length;
  const x=(p[k]+p[j])*.5,z=(p[k+1]+p[j+1])*.5;
  const dx=p[j]-p[k],dz=p[j+1]-p[k+1],len=hypot(dx,dz);
  if(len<5.6)return;
  const scale=(row[4]>0?1:-1)/len,ux=dx*scale,uz=dz*scale,nx=-uz,nz=ux;
  const ground=(u,d)=>height(x+ux*u+nx*d,z+uz*u+nz*d);
  const at=(u,h,d)=>[fround(x+ux*u+nx*d),fround(h),fround(z+uz*u+nz*d)];
  const seed=(Math.imul(row[0],2237)^Math.imul(row[1],101))>>>0;
  const kit=fittings(mesh,quad,box,at,ux,uz,seed);
  const {face,slab}=kit;
  const name=row[5],word=names[name],dining=name==='meal'||name==='cafe';
  const book=name==='foreign',medicine=name==='pharmacy',takeaway=name==='drink';
  const y=ground(0,.46);
  let w=min(len*.439,5.4);
  // Keep a short fitted bay on a slope. The stone base follows the lower
  // corner. No additional foot collision is introduced by an estimated door.
  while(w>2.64 && max(abs(ground(-w,.3)-y),abs(ground(w,.3)-y))>.48)w-=.38;
  const h=min(ceiling-y,max(2.65,storey-y),3.62),start=y+h;
  if(h<2.28)return;
  const cap=min(.95,max(.51,h-2.12)),door=start-cap,foot=min(y,ground(-w,.3),ground(w,.3))-.24;
  const frame=dining && (seed&1)?brass:milk;
  const wall=book?greens[2]:takeaway?bone:dining?(seed%3===1?bone:browns[seed&3]):greens[seed&3];
  const sign=book?wine:medicine?jade:takeaway?blue:dining&&seed%3===0?wine:milk;
  const ink=book?gold:medicine||takeaway||sign===wine?milk:dining&&wall===bone?plum:crimson;
  const jamb=min(.98,w*.29),head=door-.105;
  slab(0,foot,.009,2*w,start-foot,.118,wall);
  face(-w,w,foot,y+.38,.151,tile);
  entrance(kit,y,head,jamb,frame);
  windows(kit,name,seed,y,head,jamb,w,frame,wall);
  slab(0,head,.389,2*w+.08,.115,.866,bone);
  slab(0,head-.061,.782,2*w+.115,.124,.18,takeaway?teal:wall);
  const span=min(2*w-.32,word.length*min(1.22,cap*1.41)+.34);
  const pitch=span/word.length,cy=door+cap*.49;
  face(-span*.5-.04,span*.5+.04,door+.01,start-.033,.146,tint(wall,.41));
  const individual=sign===milk && !dining && cap>.62;
  if(!individual)slab(0,door+.015,.201,span,cap-.03,.193,sign);
  for(let i=0;i<word.length;i++){
    const u=pitch*(i+.5-word.length*.5);
    if(individual)slab(u,door+.016,.201,pitch-.056,cap-.034,.193,sign);
    const scale=min(cap*.042,pitch*.039);
    for(const trail of glyphs[word[i]])for(let q=2;q<trail.length;q+=2){
      const a=trail[q-2],b=trail[q-1],c=trail[q],d=trail[q+1];
      const length=hypot(c-a,d-b),tx=(c-a)/length,tz=(d-b)/length;
      const stroke=(x,y,s,v)=>at(u+(x-9+tx*s-tz*v)*scale,cy-(y-9+tz*s+tx*v)*scale,.344);
      const thick=1.04,extra=trail.length>12?.39:.61;
      quad(mesh,[stroke(a,b,-extra,-thick),stroke(c,d,extra,-thick),
                 stroke(c,d,extra,thick),stroke(a,b,-extra,thick)],nx,0,nz,ink,enamel);
    }
  }
  if(medicine && w>span/2+.74){
    const u=-.5*(w+span/2),s=cap*.31;
    face(u-s,u+s,cy-.41*s,cy+.41*s,.308,milk);
    face(u-.41*s,u+.41*s,cy-s,cy+s,.31,milk);
  }
  return w;
}
