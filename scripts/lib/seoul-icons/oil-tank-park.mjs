// Oil Tank Culture Park (문화비축기지), Mapo: an oil depot of 1976 to 1978,
// opened as a park in 2017. Five tanks T1 to T5 stand in pits cut into
// Maebongsan behind concrete walls, T6 is a new round building.
// Sources: OpenStreetMap circles and names (ways 665566822 to 665566827), one
// photograph of the front of each of T1 to T6, published notes (tanks 15 to
// 38 m wide and 15 m high, 3 m between tank and wall, T1 rebuilt with glass
// walls and roof, T2 a stage above a hall, T6 clad in the plates of T1 and T2,
// open to the sky at the top). The fronts of T1 to T5 follow the photographs.
// Estimates: all heights, the bearing of each front, everything behind the
// fronts (tank tops, stage and seats, glass pavilion, middle of T6). The ground
// of the game has no pits, so a tank stands on its level and shows only its
// upper 5 to 8 m, and an earth bank outside each wall joins it to the hill.
// The office east of T6 has no name and no photograph: only its outline and its
// 12 m are recorded, its walls are invented and kept plain.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,sin,cos,hypot,abs,ceil,sqrt,PI}=Math, rad=PI/180;
const X=-7438, Z=-566;
// Centre, radius of the mapped circle and bearing of the front.
export const TANKS={
  T1:[-7570.7,-549,9.8,140], T2:[-7541.5,-619.8,22.6,150], T3:[-7461.5,-654,14.8,195],
  T4:[-7384,-617.8,19.2,197], T5:[-7303,-602,19.2,195], T6:[-7475.8,-536.4,18.1,135],
};
const OFFICE=[[-7364.9,-519],[-7373.6,-507.6],[-7396,-523.7],[-7387.6,-535.3]];

const frame=([cx,cz,r,f])=>{
  const ox=sin(f*rad), oz=-cos(f*rad);
  return {cx,cz,r,f,
    // s metres to the right as seen from the front, d metres out from the centre.
    q:(s,d)=>[cx+ox*d+oz*s,cz+oz*d-ox*s],
    // a degrees from the front, clockwise on the map (to the left as seen).
    pol:(a,R)=>[cx+R*sin((f+a)*rad),cz-R*cos((f+a)*rad)]};
};
const circle=(t,R,n=14)=>Array.from({length:n},(_,i)=>t.pol(i*360/n,R).map(fix));

export function place(heightAt) {
  const y0=heightAt(X,Z), t=Object.fromEntries(Object.entries(TANKS).map(([k,v])=>[k,frame(v)]));
  const level=Object.fromEntries(Object.entries(TANKS).map(([k,v])=>[k,fix(heightAt(v[0],v[1])-y0)]));
  const lot=(index,was,h,at,key,pts)=>({index,was,h,tint:[126,122,110],at,key,pts});
  const pin=(k,h,name,english)=>({x:TANKS[k][0],z:TANKS[k][1],h,name,english});
  return {
    id:'oil-tank-park',name:'문화비축기지',english:'Oil Tank Culture Park',gu:'마포구',x:X,z:Z,h:34,r:165,
    levels3:{...level,office:fix(max(...OFFICE.map(p=>heightAt(...p)))-y0),at:(x,z)=>heightAt(x,z)-y0},
    tile:'-15_-2',
    parcels:[
      lot(111,3.5,3,[-7461.5,-654],'9d33f2ce1ce9ea0962d0fd1acfb3ef66b1a12587dbaa7b5c7bc316ed289e495d',circle(t.T3,8.5)),
      lot(112,7,3,[-7384,-617.8],'ecbc145c7b21432e6b468eac1e096d67412b72ad176d30219994084da2d228bc',circle(t.T4,12)),
      lot(113,7,5,[-7475.8,-536.4],'69fe52d4eaf8873a4f9b0edf75df3dc62df907382e9657f8d8d3829dfc4703ba',circle(t.T6,6)),
      lot(114,7,3,[-7303,-602],'7cbfdf7d4b011ed63a5b611e869da06c21b1e671139a9fb733972e1da9c537d8',circle(t.T5,12)),
      lot(1,12,8,[-7380.5,-521.4],'4d33d76a1030885d7e12a978b4ac8dd3cb56fbca406dfcbb6e7e9e07701e99f4',
        OFFICE.map(([a,b])=>[fix(a+(-7380.5-a)*.3),fix(b+(-521.4-b)*.3)])),
    ],
    // The ready-made house fronts of these lots go away.
    bare:[['-15_-2',[1,111,112,113,114]],['-16_-2',[53,54]]],
    neighbours:[{tile:'-16_-2',parcels:[
      lot(53,3.5,2.5,[-7570.7,-549],'afd1d6d6fdf4b8fdf9f55b91c003287eff6483fa9f2796749f586c20b16e4dc5',circle(t.T1,4)),
      lot(54,3.5,1.6,[-7541.5,-619.8],'6793e0a656eef2de3d508d00d0a6b0f57febf2d056bec07ca6e17a02a53028cc',
        [t.T2.q(4,-16.6),t.T2.q(-4,-16.6),t.T2.q(-4,-19.4),t.T2.q(4,-19.4)].map(p=>p.map(fix))),
    ]}],
    pins:[
      {x:X,z:Z,h:12,name:'문화비축기지',english:'Oil Tank Culture Park'},
      pin('T1',9,'문화비축기지 T1 파빌리온','Oil Tank Culture Park T1 Pavilion'),
      pin('T2',11,'문화비축기지 T2 공연장','Oil Tank Culture Park T2 Stage'),
      pin('T3',7,'문화비축기지 T3 탱크원형','Oil Tank Culture Park T3 Original Tank'),
      pin('T4',7,'문화비축기지 T4 복합문화공간','Oil Tank Culture Park T4 Culture Complex'),
      pin('T5',12,'문화비축기지 T5 이야기관','Oil Tank Culture Park T5 Story Hall'),
      pin('T6',12,'문화비축기지 T6 커뮤니티센터','Oil Tank Culture Park T6 Community Center'),
    ],
  };
}

const signs={T:'11 91/51 5a',1:'31 51 5a',2:'11 91 95 15 1a 9a',3:'11 91 9a 1a/35 95',4:'11 16 96/71 7a',5:'91 11 15 95 9a 1a',6:'91 11 1a 9a 95 15'};
const noise=(x,y,k)=>{
  const i=floor(x),j=floor(y),u=x-i,v=y-j,s=t=>t*t*(3-2*t),h=(a,b)=>hash(a+k*57,b+k*31);
  const a=h(i,j)+(h(i+1,j)-h(i,j))*s(u), b=h(i,j+1)+(h(i+1,j+1)-h(i,j+1))*s(u);
  return a+(b-a)*s(v);
};

export async function build(site) {
  const k=kit(site,[['iron',[52,53,54]],['letter',[34,37,42],[9,9,10]],['hole',[22,22,23]],['cap',[142,136,121]],['rust',[98,67,53]],['mull',[86,92,94],[14,14,13]],['riser',[106,102,92]]],.78,512);
  const {cell,uv,png,face,detail}=k, L=site.levels3, G=L.at;
  const at4=[4,4,4];

  // Old concrete of the depot, 6 m by 8 m: ochre stains, runs from the top, pour joints.
  const concrete=(tone,dark,stain,n,board)=>(u,v,i,j)=>{
    const x=u*6,y=v*8;
    let c=mix(tone,stain,.75*noise(x*.7,y*.45,n));
    c=c.map(q=>q*(.93+.1*noise(x*5,y*5,n+2)+.05*(hash(i,j+n)-.5)));
    const run=max(0,noise(x*3.2,y*.18,n+3)-.42)*(1.1-.5*v);
    c=mix(c,dark,min(.8,run*1.7));
    if(y<.5)c=mix(c,dark,.4*(1-y/.5));
    if(board&&(i%7===0))c=c.map(q=>q*.95);
    if(j%30===0)c=c.map(q=>q*.86); else if(j%30===1)c=c.map(q=>q*1.05);
    return pair(c,at4);
  };
  cell('old',0,0,152,124,concrete([164,146,113],[88,82,72],[139,116,82],1));
  cell('new',154,0,152,124,concrete([150,146,132],[92,91,84],[134,127,106],5,true));
  // T3 and the tank shells: welded courses, brown rust, run marks. 12 m by 6 m.
  cell('shell',308,0,200,124,(u,v,i,j)=>{
    const x=u*12,y=v*6,row=floor(j/30),seam=(i+row*37)%98===0;
    let c=mix([103,73,58],[79,57,48],noise(x*.9,y*.9,11));
    c=mix(c,[136,94,66],max(0,noise(x*2.6,y*.5,12)-.5)*1.3);
    c=mix(c,[126,116,100],max(0,noise(x*.6,y*1.1,13)-.66)*2);
    c=c.map(q=>q*(.92+.14*noise(x*9,y*9,14)));
    if(j%30===0||seam)c=c.map(q=>q*.68); else if(j%30===1)c=c.map(q=>q*1.12);
    return pair(c,at4);
  });
  // 48 single plates of T6, 1.2 m by 3 m, with worn camouflage paint and bolts.
  const paint=[[70,50,46],[130,96,68],[92,91,78],[136,122,97],[82,57,49],[117,78,55],[104,102,89]];
  for(let n=0;n<48;n++)cell('plate'+n,(n%12)*26,126+floor(n/12)*50,26,50,(u,v,i,j)=>{
    const x=u*1.2,y=v*3,a=floor(hash(n,71)*7),b=floor(hash(n,72)*7);
    const bare=hash(n,73)>.62;
    let c=!bare&&noise(x*1.3+n*3,y*1.05,20+n%5)>.5?paint[b]:paint[a];
    c=c.map(q=>q*(.9+.17*noise(x*3,y*.8,30+n)+.08*(hash(i+n,j)-.5)));
    c=mix(c,[72,40,32],max(0,noise(x*4+n,y*.5,40)-.62)*1.4);
    if(i<1||j<1||i>20||j>44)return pair([42,30,28],[3,3,3]);
    if((i===3||i===18)&&j%11===5)return pair(c.map(q=>q*.5),at4);
    if((i===3||i===18)&&j%11===4)return pair(c.map(q=>q*1.25),at4);
    return pair(c,at4);
  });
  // Corrugated rusty sheet on the head of T5, 4 m by 3 m.
  cell('corr',314,126,96,64,(u,v,i,j)=>{
    const f=[.72,.9,1.08,1.12,1,.84][i%6];
    let c=mix([142,94,64],[108,68,52],noise(u*5,v*2,51)); c=mix(c,[168,142,106],max(0,noise(u*9,v*1.5,52)-.6)*1.6);
    return pair(c.map(q=>q*f),at4);
  });
  // Grey corrugated roof of T1.
  cell('zinc',412,126,96,64,(u,v,i,j)=>pair([124,130,134].map(q=>q*[.8,.96,1.05,.98][i%4]*(.95+.08*noise(u*4,v*4,53))),at4));
  // Glass pavilion, two panes of 1.7 m by 5 m, the cut rock behind them.
  for(let n=0;n<2;n++)cell('pane'+n,314+n*98,192,96,98,(u,v,i,j)=>{
    if(i%46<3||j<3||j>90||j===30||j===31)return pair([78,84,86],[16,15,13]);
    let c=mix([112,132,134],[66,78,76],v); c=mix(c,[104,98,84],.55*noise(u*7+n*9,v*6,54));
    c=mix(c,[158,176,178],.35*max(0,1-abs(((u*2+v*.6+n*.37)%1)-.4)*6));
    return pair(c,mix([190,166,122],[104,86,60],v*.8+.2*noise(u*6,v*5,55)));
  });
  // Dark glass doors, 4 m by 3 m.
  cell('door',314,292,96,72,(u,v,i,j)=>{
    if(i%23<2||j<2||j>66||j===15)return pair([46,50,52],[10,10,9]);
    if(j>34&&j<46&&(i%46===20||i%46===28))return pair([168,170,168],[40,38,32]);
    return pair(mix([74,88,90],[38,46,48],v+.3*noise(u*6,v*4,56)-.15),hash(floor(i/23),3)>.45?mix([150,132,98],[78,66,46],v):[12,14,16]);
  });
  cell('shutter',412,292,48,72,(u,v,i,j)=>pair([112,119,126].map(q=>q*(j%5===0?.72:j%5===1?1.1:1)),at4));
  cell('louvre',462,292,46,34,(u,v,i,j)=>pair(i<2||i>39||j<2||j>27||j%5<2?[136,138,136]:[34,36,38],at4));
  // Dry grass of the slopes, cut rock and rubble, 8 m by 8 m.
  cell('grass',0,328,124,124,(u,v,i,j)=>{
    const t=noise(u*6,v*6,61), f=noise(u*26,v*26,62);
    let c=mix([98,94,62],[74,80,50],t); c=mix(c,[122,110,76],max(0,f-.45)*1.1);
    return pair(c.map(q=>q*(.88+.24*hash(i,j))),[3,3,3]);
  });
  cell('rock',126,328,124,124,(u,v,i,j)=>{
    // Broken granite: the nearest of scattered points gives a facet.
    const x=u*7+.5*noise(u*20,v*20,63), y=v*9+.5*noise(u*20,v*20,66); let d=9,e=9,m=0;
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const p=floor(x)+a,q=floor(y)+b,w=hypot(p+hash(p,q+5)-x,(q+hash(p+9,q)-y)*1.2);if(w<d){e=d;d=w;m=hash(p+3,q+7);}else if(w<e)e=w;}
    let c=mix([100,95,84],[131,121,101],.7*m+.3*noise(u*4,v*5,69)); c=c.map(q=>q*(.84+.22*noise(u*30,v*40,70)+.08*hash(i,j)));
    c=mix(c,[84,86,58],max(0,noise(u*9,v*9,71)-.55)*1.7);
    return pair(c.map(q=>q*(e-d<.07?.78:1)),[3,3,3]);
  });
  // Head of a tank: overlapping plates, washed out by rain.
  cell('lid',0,453,124,42,(u,v,i,j)=>{
    let c=mix([112,82,65],[90,68,57],noise(u*7,v*4,75)); c=mix(c,[122,110,98],max(0,noise(u*11,v*5,76)-.55)*1.3);
    return pair(c.map(q=>q*(j===0||(i+floor(j/19)*20)%40===0?.8:j===19?.84:1)*(.95+.1*hash(i,j))),at4);
  });
  cell('timber',252,366,60,60,(u,v,i,j)=>pair([118,98,74].map(q=>q*(j%7===0?.55:.88+.2*hash(floor(j/7),floor(i/30)))),at4));
  cell('deck',314,366,94,86,(u,v,i,j)=>pair([138,136,129].map(q=>q*(i%22===0||j%22===0?.84:.93+.1*noise(u*8,v*8,64))),at4));
  // Office wall, two bays of 3.4 m by one floor of 3.6 m, and a second one.
  for(let n=0;n<2;n++)cell('office'+n,410,366+n*44,98,42,(u,v,i,j)=>{
    const b=i%47,win=b>8&&b<40&&j>8&&j<29, r=floor(i/47)+n*2;
    if(!win)return pair([148,145,136].map(q=>q*(j%19===0||b===0?.86:.95+.08*noise(u*9,v*4,65+n))),at4);
    if(b===9||b===24||b===39||j===9||j===28)return pair([72,76,78],[8,8,8]);
    return pair(mix([98,112,118],[58,68,74],v*1.2-.2),hash(r,5)>.62?mix([186,166,122],[112,94,66],v):[9,11,13]);
  });

  // Geometry helpers. Heights are above the level of the tank at hand.
  let B=0, seed=0;
  const V=([x,z],y)=>[x,y+B,z], rnd=()=>hash(++seed,7);
  // One or more points in the order foot left, head left, head right, foot right, turned to look along ref.
  // Drawings at the left rim of the atlas keep off it: the lit half lies next to the plain one there.
  const rim=new Set(['old','grass','lid','plate0','plate12','plate24','plate36']);
  const quad=(pts,ref,name,[l,r,b,t]=[0,1,1,0])=>{
    const e0=rim.has(name)?.05:0, m=uv(name,e0+(1-e0)*l,e0+(1-e0)*r,b,t).slice(0,pts.length), [a,p,q]=pts;
    const e=p.map((v,i)=>v-a[i]), g=q.map((v,i)=>v-a[i]);
    const n=[e[1]*g[2]-e[2]*g[1],e[2]*g[0]-e[0]*g[2],e[0]*g[1]-e[1]*g[0]];
    if(hypot(...n)<1e-3)return;
    if(n[0]*ref[0]+n[1]*ref[1]+n[2]*ref[2]>=0)face(pts,m);
    else face([...pts].reverse(),[...m].reverse());
  };
  const SIZE={old:[6,8],new:[6,8],shell:[12,6],corr:[4,3],zinc:[4,4],pane0:[3.4,5],pane1:[3.4,5],door:[4,3],grass:[8,8],rock:[8,8],timber:[3,3],deck:[6,6],shutter:[3,3.6],office0:[6.8,3.6],office1:[6.8,3.6],lid:[12,5],louvre:[1.4,1]};
  // Start of a wall piece on its drawing: carries on from the piece before it.
  const last={};
  const along=(name,cut)=>{
    let l=last[name]??rnd(); if(l+cut>1&&l-cut<0)l=l<.5?0:1;
    const e=l+cut<=1&&(l-cut<0||rnd()>.5)?l+cut:max(0,l-cut);
    last[name]=e; return [l,e];
  };
  // Upright wall from a to b (map points), feet and heads per end. The drawing hangs from the head.
  const wall=(a,b,[y,w],[Y,W],ref,name)=>{
    const len=hypot(b[0]-a[0],b[1]-a[1]), [tw,th]=SIZE[name]??[99,99], n=max(1,ceil(len/tw-.02));
    const f=(p,q,t)=>p+(q-p)*t;
    for(let i=0;i<n;i++){
      const t=i/n,T=(i+1)/n, p=[f(a[0],b[0],t),f(a[1],b[1],t)], q=[f(a[0],b[0],T),f(a[1],b[1],T)];
      const y0=f(y,w,t),y1=f(y,w,T),Y0=f(Y,W,t),Y1=f(Y,W,T), h=max(Y0-y0,Y1-y1);
      if(h<.01)continue;
      const cut=min(1,len/n/tw), [u,U]=along(name,cut), rows=max(1,ceil(h/th-.02));
      for(let j=0;j<rows;j++){
        const c=j/rows,C=(j+1)/rows, v=min(1,h/rows/th), low=j%2?1-v:v, high=j%2?1:0;
        quad([V(p,f(Y0,y0,C)),V(p,f(Y0,y0,c)),V(q,f(Y1,y1,c)),V(q,f(Y1,y1,C))],[ref[0],0,ref[1]],name,[u,U,low,high]);
      }
    }
  };
  // Level or sloping polygon seen from above (up=1) or below, up to four corners.
  const flat=(pts,y,name,up=1,m)=>{
    const Y=Array.isArray(y)?y:pts.map(()=>y), [tw,th]=SIZE[name]??[99,99];
    const w=hypot(pts[1][0]-pts[0][0],pts[1][1]-pts[0][1]), d=hypot(pts[2][0]-pts[1][0],pts[2][1]-pts[1][1]);
    const c=min(1,d/tw), e=min(1,w/th), u=rnd()*(1-c), v=rnd()*(1-e);
    quad(pts.map((p,i)=>V(p,Y[i])),[0,up,0],name,m??[u,u+c,v+e,v]);
  };
  // Convex block over up to n map corners, foot and head per corner.
  const mass=(pts,foot,head,name,top=name,{under,skip=[]}={})=>{
    const n=pts.length, F=Array.isArray(foot)?foot:pts.map(()=>foot), H=Array.isArray(head)?head:pts.map(()=>head);
    const cx=pts.reduce((s,p)=>s+p[0],0)/n, cz=pts.reduce((s,p)=>s+p[1],0)/n;
    pts.forEach((p,i)=>{
      const j=(i+1)%n,q=pts[j]; if(skip.includes(i))return;
      let nx=q[1]-p[1],nz=p[0]-q[0]; const l=hypot(nx,nz); nx/=l;nz/=l;
      if(((p[0]+q[0])/2-cx)*nx+((p[1]+q[1])/2-cz)*nz<0){nx=-nx;nz=-nz;}
      wall(p,q,[F[i],F[j]],[H[i],H[j]],[nx,nz],name);
    });
    if(top)flat(pts,H,top); if(under)flat(pts,F,under,-1);
  };
  const box=(t,s,S,d,D,y,Y,name,top=name,more)=>mass([t.q(S,D),t.q(s,D),t.q(s,d),t.q(S,d)],y,Y,name,top,more);
  // Profile of [d, y] points, foot inside first, drawn from s to S.
  const profile=(t,s,S,pts,name,{ends=true,skip=[]}={})=>{
    const [r0,r1]=[t.q(1,0),t.q(0,0)], R=[r0[0]-r1[0],r0[1]-r1[1]], O=[t.q(0,1)[0]-r1[0],t.q(0,1)[1]-r1[1]];
    const my=pts.reduce((a,p)=>a+p[1],0)/pts.length, md=pts.reduce((a,p)=>a+p[0],0)/pts.length, [tw,th]=SIZE[name];
    pts.forEach(([d,y],i)=>{
      const [D,Y]=pts[(i+1)%pts.length]; if(skip.includes(i))return;
      let nd=Y-y,ny=d-D; if(((d+D)/2-md)*nd+((y+Y)/2-my)*ny<0){nd=-nd;ny=-ny;}
      const c=min(1,(S-s)/tw),e=min(1,hypot(D-d,Y-y)/th),u=rnd()*(1-c);
      quad([V(t.q(s,d),y),V(t.q(s,D),Y),V(t.q(S,D),Y),V(t.q(S,d),y)],[O[0]*nd,ny,O[1]*nd],name,Y<y?[u,u+c,0,e]:[u,u+c,e,0]);
    });
    if(ends)for(const [e,g] of [[s,-1],[S,1]])for(let i=1;i<pts.length-1;i++){
      const tri=[pts[0],pts[i],pts[i+1]], u0=min(...pts.map(p=>p[0])), v0=max(...pts.map(p=>p[1])), m=uv(name), W=m[2][0]-m[0][0], H=m[0][1]-m[1][1];
      const P=tri.map(([d,y])=>V(t.q(e,d),y)), M=tri.map(([d,y])=>[m[0][0]+W*min(1,(d-u0)/tw),m[1][1]+H*min(1,(v0-y)/th)]);
      const a=P[1].map((v,q)=>v-P[0][q]),b=P[2].map((v,q)=>v-P[0][q]), n=[a[1]*b[2]-a[2]*b[1],0,a[0]*b[1]-a[1]*b[0]];
      if(n[0]*R[0]*g+n[2]*R[1]*g>=0)face(P,M);else face(P.reverse(),M.reverse());
    }
  };
  const steps=(a,A,by)=>{const n=max(1,Math.round((A-a)/by));return Array.from({length:n},(_,i)=>[a+(A-a)*i/n,a+(A-a)*(i+1)/n]);};
  const away=(t,a,g=1)=>{const p=t.pol(a,1);return [(p[0]-t.cx)*g,(p[1]-t.cz)*g];};
  const drum=(t,r,a,A,by,y,Y,name,g=1)=>{for(const [p,q] of steps(a,A,by))wall(t.pol(p,r),t.pol(q,r),[y,y],[Y,Y],away(t,(p+q)/2,g),typeof name==='function'?name(p):name);};
  // Ring surface between two radii and heights.
  const cone=(t,r,y,R,Y,a,A,by,name,up=1)=>{for(const [p,q] of steps(a,A,by)){
    const [tw,th]=SIZE[name]??[99,99], c=min(1,2*PI*r*(q-p)/360/tw), e=min(1,hypot(R-r,Y-y)/th), u=rnd()*(1-c), o=away(t,(p+q)/2,1);
    if(R<.05)quad([V(t.pol(p,r),y),V(t.pol(p,0),Y),V(t.pol(q,r),y)],[0,up,0],name,[u,u+c,e,0]);
    else quad([V(t.pol(p,r),y),V(t.pol(p,R),Y),V(t.pol(q,R),Y),V(t.pol(q,r),y)],up===2?[o[0],0,o[1]]:[0,up,0],name,[u,u+c,e,0]);
  }};
  // Retaining wall round a tank from bearing a to A, with ribs inside and the bank outside.
  const coll=[], local=pts=>pts.map(([x,z])=>[x-X,z-Z]);
  const solid=(pts,low,h)=>coll.push({pts:local(pts),low:fix(low+B),h:fix(h+B)});
  const arcBody=(t,r,R,a,A,low,h)=>{for(const [p,q] of steps(a,A,30))solid([t.pol(p,R),t.pol((p+q)/2,R),t.pol(q,R),t.pol(q,r),t.pol((p+q)/2,r),t.pol(p,r)],low,typeof h==='function'?h((p+q)/2):h);};
  const ground=p=>G(...p)-B;
  const ringWall=(t,a,A,by,top,{thick=.6,ribs=0,inside='old',bank=true}={})=>{
    const r=t.r, R=r+thick, row=steps(a,A,by), lift=q=>max(top(q),ground(t.pol(q,R+1.5))+.35);
    // Where the bank meets the hill: a slope of one in two.
    const land=q=>{
      const Y=lift(q)-.12;
      for(let e=.6;e<=15;e+=.15)if(Y-.5*e<ground(t.pol(q,R+e))-.35)return [R+e,Y-.5*e];
      return [R+15,Y-11];
    };
    for(const [p,q] of row){
      const o=away(t,(p+q)/2), Y=lift(p),W=lift(q);
      wall(t.pol(p,r),t.pol(q,r),[-.6,-.6],[Y,W],[-o[0],-o[1]],inside);
      wall(t.pol(p,R),t.pol(q,R),bank?[Y-.7,W-.7]:[-6,-6],[Y,W],o,'old');
      flat([t.pol(p,r),t.pol(q,r),t.pol(q,R),t.pol(p,R)],[Y,W,W,Y],'cap');
      if(bank){
        const [e,h]=land(p),[E,H]=land(q), m=max(1,Math.round(max(e-R,E-R)/6.5)), i=Math.round((p-a)/by)%2, T=min(1,by*rad*(R+4)/8);
        for(let j=0;j<m;j++){
          const f=j/m,g=(j+1)/m, at=(q,e,h,Y,f)=>V(t.pol(q,R+(e-R)*f),Y-.12+(h-Y+.12)*f), l=min(1,(max(e,E)-R)/m/8);
          quad([at(p,e,h,Y,g),at(p,e,h,Y,f),at(q,E,H,W,f),at(q,E,H,W,g)],[0,1,0],'grass',[i?T:0,i?0:T,j%2?0:l,j%2?l:0]);
        }
      }
    }
    if(bank)for(const [q,g] of [[a,-1],[A,1]]){ // cut rock closes the bank beside the front
      const [e,h]=land(q),Y=lift(q),o=away(t,q+90*g);
      wall(t.pol(q,R),t.pol(q,e),[-7,-7],[Y-.12,h],o,'rock');
      wall(t.pol(q,r),t.pol(q,R),[-7,-7],[Y,Y],o,'old');
    }
    if(ribs)for(let q=a+ribs*.7;q<A-ribs*.3;q+=ribs){
      const Y=lift(q)-.25, w=.42/r/rad;
      mass([t.pol(q-w,r+.05),t.pol(q+w,r+.05),t.pol(q+w,r-.5),t.pol(q-w,r-.5)],-.6,Y,'old','cap',{skip:[0]});
    }
    arcBody(t,r,R+.6,a,A,-6,q=>lift(q));
    if(bank)arcBody(t,R+.5,R+4,a,A,-7,q=>{const [e,h]=land(q),Y=lift(q);return Y+(h-Y)*min(1,3.4/(e-R));});
  };
  // Old front of a pit: flat wall with sloping ribs and two wings that fall away.
  const front=(t,{half,d,y,Y,ribs,out,wing,foot=-5,low=.55,name='old'})=>{
    box(t,-half,half,d-.6,d,foot,Y,name,'cap');
    solid([t.q(half+.4,d+.2),t.q(-half-.4,d+.2),t.q(-half-.4,d-.7),t.q(half+.4,d-.7)],-6,Y);
    for(const s of ribs){
      profile(t,s-.42,s+.42,[[d-.05,y],[d-.05,Y-.02],[d+.45,Y-.02],[d+out,y]],name,{skip:[0,3]});
      solid([t.q(s+.42,d+out*.7),t.q(s-.42,d+out*.7),t.q(s-.42,d),t.q(s+.42,d)],y-.2,(y+Y)/2);
    }
    for(const g of [-1,1]){ // a wing goes out and forward, its head slopes down
      const a=t.q(g*half,d),b=t.q(g*(half+wing[0]),d+wing[1]),c=t.q(g*(half+wing[0]+.6),d+wing[1]-.35),e=t.q(g*(half+.6),d-.6);
      const H=[Y,y+(Y-y)*low,y+(Y-y)*low,Y];
      mass([a,b,c,e],foot,H,name,'cap');
      solid([a,b,c,e],-6,(H[0]+H[1])/2);
    }
  };
  const letters=(t,text,s,d,y,size,back=.02)=>{ // s is the left end as seen
    for(const e of [.06,.14,.22]){let u=0;
      for(const c of text){for(const l of signs[c].split('/'))for(const q of signStrips(l,1.25))
        quad(q.map(([a,b])=>V(t.q(s+(u+a)*size,d+back+e),y+(11+b)*size)),[t.q(0,1)[0]-t.q(0,0)[0],0,t.q(0,1)[1]-t.q(0,0)[1]],'letter',[.4,.6,.6,.4]);
      u+=11.5;}}
  };
  const post=(c,y,Y,w,name)=>mass([[c[0]-w,c[1]-w],[c[0]+w,c[1]-w],[c[0]+w,c[1]+w],[c[0]-w,c[1]+w]],y,Y,name);
  const column=(c,R,y,Y,name='new')=>{const t={cx:c[0],cz:c[1],pol:(a,r)=>[c[0]+r*sin(a*rad),c[1]-r*cos(a*rad)]};
    for(const [p,q] of steps(0,360,45))wall(t.pol(p,R),t.pol(q,R),[y,y],[Y,Y],away(t,(p+q)/2),name);};
  // Iron railing with bars between two points, near view only.
  const rail=(a,b,y,Y=y,H=1.1)=>detail(()=>{
    const len=hypot(b[0]-a[0],b[1]-a[1]), n=max(1,Math.round(len/.55)), dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len, at=s=>[a[0]+dx*s,a[1]+dz*s], h=s=>y+(Y-y)*s/len;
    for(const g of [-1,1]){
      const ref=[-dz*g,0,dx*g];
      for(const [u,U] of [[H-.06,H],[.12,.16]])quad([V(a,y+u),V(a,y+U),V(b,Y+U),V(b,Y+u)],ref,'iron');
      for(let i=0;i<=n;i++){const s=min(len-.03,i*len/n),w=i%4?.025:.06;quad([V(at(s),h(s)-(i%4?-.1:.3)),V(at(s),h(s)+H),V(at(s+w),h(s+w)+H),V(at(s+w),h(s+w)-(i%4?-.1:.3))],ref,'iron');}
    }
    quad([V(a,y+H),V([a[0]-dz*.05,a[1]+dx*.05],y+H),V([b[0]-dz*.05,b[1]+dx*.05],Y+H),V(b,Y+H)],[0,1,0],'iron');
  });
  // Steps down from (d, y) until they reach the ground.
  const stairs=(t,s,S,d,y,rise,run,name,side='new')=>{
    let D=d,q=y,i=0;
    for(;i<46&&q>ground(t.q((s+S)/2,D))-.05;i++){
      const w=[t.q(S,D),t.q(s,D)], o=[t.q(0,1)[0]-t.q(0,0)[0],t.q(0,1)[1]-t.q(0,0)[1]];
      wall(...w,[q-rise,q-rise],[q,q],o,name==='rock'?name:'riser');
      flat([t.q(S,D),t.q(s,D),t.q(s,D+run),t.q(S,D+run)],q-rise,name);
      D+=run;q-=rise;
    }
    profile(t,s-.05,S+.05,[[d-.1,y-9],[d-.1,y],[d,y],[D,q],[D,q-3]],side,{skip:[0,1,2,3,4]});
    for(let j=0;j<4;j++){const e=d+(D-d)*j/4,E=d+(D-d)*(j+1)/4;solid([t.q(S,E),t.q(s,E),t.q(s,e),t.q(S,e)],q-4,y+(q-y)*(j+.5)/4);}
    return [D,q];
  };
  // Tank: shell, eaves, low cone and the fittings on it.
  const tank=(t,r,H,rise,name,by=10)=>{
    drum(t,r,0,360,by,-.6,H,name);
    cone(t,r+.12,H-.02,r+.12,H+.14,0,360,by,'rust',2); cone(t,r,H-.02,r+.12,H-.02,0,360,by,'rust',-1);
    cone(t,r+.12,H+.14,r*.5,H+.14+rise*.5,0,360,by,'lid'); cone(t,r*.5,H+.14+rise*.5,0,H+.14+rise,0,360,by*2,'lid');
    cone(t,t.r,.07,r,.07,0,360,20,'deck');
    solid(circle(t,r,18),-6,H); solid(circle(t,r*.5,12),0,H+rise*.75);
  };
  const tankTop=(t,r,H,rise)=>detail(()=>{
    // Ring pipe of the water sprinklers, posts of the rim and a hatch.
    cone(t,r-.25,H+.62,r-.25,H+.72,0,360,10,'iron',2); cone(t,r-.35,H+.72,r-.25,H+.72,0,360,10,'iron');
    cone(t,r-.35,H+.72,r-.35,H+.62,0,360,10,'iron',2);
    for(let a=0;a<360;a+=20)post(t.pol(a,r-.3),H+.1,H+.7,.04,'iron');
    box(t,-.7,.7,-r*.45,-r*.45+1.4,H,H+rise+.35,'rust');
  });
  const T=k=>{const t=frame(TANKS[k]);B=L[k];return t;};

  // T1: a glass pavilion in the old pit, entered through a low concrete hall.
  {
    const t=T('T1');
    ringWall(t,62,298,11.8,a=>5.8+3.2*sin((a-62)/236*PI),{ribs:27});
    drum(t,6.7,0,360,30,-.6,4.7,a=>a/30%2?'pane1':'pane0');
    cone(t,6.85,4.7,6.85,4.95,0,360,30,'mull',2); cone(t,6.7,4.7,6.85,4.7,0,360,30,'mull',-1);
    cone(t,6.85,4.95,2.2,5.75,0,360,30,'pane0'); cone(t,2.2,5.75,0,6.05,0,360,60,'pane1');
    solid(circle(t,6.7,16),-6,5.2);
    detail(()=>{for(let a=0;a<360;a+=30){const w=t.pol(a,6.78);post(w,-.6,4.8,.07,'mull');
      const p=t.pol(a,6.85),q=t.pol(a,.3),n=away(t,a+90);for(const g of [-1,1])a&&quad([V(p,4.9),V(p,5.1),V(q,6.15),V(q,5.95)],[n[0]*g,0,n[1]*g],'mull');}});
    // Hall with the sloping grey roof.
    const roofY=d=>5.1-(d-5)*.2;
    mass([t.q(4.6,13),t.q(-4.4,13),t.q(-4.4,4.6),t.q(4.6,4.6)],-6,[roofY(13),roofY(13),roofY(5),roofY(5)],'new',null,{skip:[2]});
    solid([t.q(4.6,13),t.q(-4.4,13),t.q(-4.4,5),t.q(4.6,5)],-6,3.6);
    profile(t,-4.9,5.1,[[4.4,roofY(4.4)],[4.4,roofY(4.4)+.22],[13.4,roofY(13.4)+.22],[13.4,roofY(13.4)]],'zinc');
    // Wing to the left runs into the slope.
    box(t,-14.5,-4.4,8.4,12.6,-6,3.05,'new',null);
    profile(t,-14.9,-4.4,[[8,3.05],[8,3.35],[13.1,3.25],[13.1,3.0]],'zinc');
    solid([t.q(-4.4,12.6),t.q(-14.5,12.6),t.q(-14.5,8.4),t.q(-4.4,8.4)],-6,3.2);
    // Door in a deep frame, open porch and leaning slab with the number.
    box(t,-3.9,-.9,12.9,13.06,.05,2.75,'door',null); box(t,-4.2,-3.9,12.9,13.5,-3,2.95,'cap'); box(t,-.9,-.6,12.9,13.5,-3,2.95,'cap'); box(t,-4.2,-.6,12.9,13.5,2.75,3.0,'cap','cap',{under:'cap'});
    profile(t,.4,5.1,[[13.3,3.44],[13.3,3.66],[17.9,2.72],[17.9,2.5]],'zinc');
    profile(t,.4,5.1,[[13.3,3.04],[13.3,3.44],[17.8,2.5],[17.8,2.1]],'new');
    profile(t,4.7,5.0,[[13,-6],[13,3.2],[14.8,2.9],[14.8,-6]],'new');
    profile(t,4.55,4.95,[[16.5,.1],[15.6,2.9],[16.1,2.85],[17,.1]],'new');
    const lean=[t.q(3.2,18.05),t.q(-1.7,18.05),t.q(-1.7,17.6),t.q(3.2,17.6)], head=[t.q(2.9,18.05),t.q(-.1,18.05),t.q(-.1,17.6),t.q(2.9,17.6)];
    for(let i=0;i<4;i++){const j=(i+1)%4,m=[(lean[i][0]+lean[j][0])/2-(lean[0][0]+lean[2][0])/2,.3,(lean[i][1]+lean[j][1])/2-(lean[0][1]+lean[2][1])/2];
      quad([V(lean[i],-.9),V(head[i],2.75),V(head[j],2.75),V(lean[j],-.9)],m,'new',i%2?[.1,.18,.45,0]:[.1,.8,.45,0]);}
    flat(head,2.75,'cap');
    box(t,2.0,4.4,16.4,16.9,.38,.52,'cap','cap',{under:'cap'}); for(const e of [2.3,3.9])box(t,e,e+.25,16.5,16.8,0,.38,'cap');
    box(t,-5,5.2,12.8,18.1,-5,.05,'new','deck');
    solid([t.q(5.2,18.1),t.q(-5,18.1),t.q(-5,12.8),t.q(5.2,12.8)],-6,.05); solid(lean,-6,2.7);
    letters(t,'T1',-.05,18.05,1.95,.05);
    stairs(t,-4.8,-2,18.1,.05,.15,.42,'cap');
  }

  // T2: the tall ribbed front, and behind it an open-air stage in the empty pit.
  {
    const t=T('T2'), half=10.6, d=20;
    ringWall(t,30,330,10,a=>6.4+3.4*sin((a-30)/300*PI),{ribs:20});
    front(t,{half,d,y:2.5,Y:11.2,ribs:[-6.5,-2.2,2.2,6.5],out:2.4,wing:[2.4,4.2],low:.6});
    // Broken ledge on piers, a dark walk under it.
    box(t,-half-2,half+2,d,d+3.9,2.05,2.5,'old','old',{under:'cap'});
    for(const s of [-10.4,-6.5,-2.2,2.2,6.5,10.4])box(t,s-.55,s+.55,d,d+2.7,-.5,2.05,'old',null);
    solid([t.q(half+2,d+2.7),t.q(-half-2,d+2.7),t.q(-half-2,d),t.q(half+2,d)],-6,2.5);
    // Platform over the entrance of the hall.
    const D=30.5;
    box(t,-9.6,9.8,d,D,-9,0,'new','deck',{skip:[0]});
    const w=(s,S,y,Y,name='new')=>wall(t.q(S,D),t.q(s,D),[y,y],[Y,Y],away(t,0),name);
    w(-9.6,-8.9,-9,0);w(-3.2,4.6,-9,0);w(8.6,9.8,-9,0);w(-8.9,-3.2,-.7,0);w(4.6,8.6,-.7,0);
    for(const [s,S] of [[-8.9,-3.2],[4.6,8.6]]){ // openings: dark reveal, glass far inside
      wall(t.q(S,D-2.4),t.q(s,D-2.4),[-9,-9],[-.7,-.7],away(t,0),'hole');
      wall(t.q(s,D),t.q(s,D-2.4),[-9,-9],[-.7,-.7],away(t,-90),'new'); wall(t.q(S,D),t.q(S,D-2.4),[-9,-9],[-.7,-.7],away(t,90),'new');
      flat([t.q(s,D),t.q(S,D),t.q(S,D-2.4),t.q(s,D-2.4)],-.7,'soffit',-1);
    }
    box(t,-9.6,.9,D-.3,D,0,1.15,'new','cap'); solid([t.q(9.8,D),t.q(-9.6,D),t.q(-9.6,d),t.q(9.8,d)],-9,0); solid([t.q(.9,D),t.q(-9.6,D),t.q(-9.6,D-.3),t.q(.9,D-.3)],-1,1.15);
    box(t,3.7,4.2,D-.5,D+.35,-9,2.1,'new','cap');
    const [E,e]=stairs(t,1,3.6,D,0,.165,.29,'cap');
    rail(t.q(1.05,D),t.q(1.05,E),0,e); rail(t.q(3.55,D+.4),t.q(3.55,E),0,e); rail(t.q(4.3,D-.1),t.q(9.7,D-.1),0); rail(t.q(9.7,D-.1),t.q(9.7,24),0);
    // Long grey wall on the left of the approach.
    const N=[t.q(-9.6,D-.3),t.q(-9.6,45),t.q(-10.2,45),t.q(-10.2,D-.3)];
    mass(N,-14,[1.15,-3,-3,1.15],'new','cap'); solid([t.q(-9.6,37),t.q(-9.6,D),t.q(-10.2,D),t.q(-10.2,37)],-14,0); solid([t.q(-9.6,45),t.q(-9.6,37),t.q(-10.2,37),t.q(-10.2,45)],-14,-2);
    letters(t,'T2',-5.8,d,9.6,.115);
    // Stage and rising seats.
    cone(t,t.r,.08,8.5,.1,0,360,20,'deck'); cone(t,8.5,.1,0,.12,0,360,20,'cap');
    box(t,-7.5,7.5,8.5,17.5,0,.85,'new','timber'); solid([t.q(7.5,17.5),t.q(-7.5,17.5),t.q(-7.5,8.5),t.q(7.5,8.5)],-1,.85);
    for(let i=0;i<9;i++){
      const r=8.5+i*1.45,y=.42*(i+1), a=[92,268];
      drum(t,r,...a,17.6,i?y-.42:0,y,'new',-1);
      for(const [p,q] of steps(...a,17.6)){flat([t.pol(p,r),t.pol(q,r),t.pol(q,r+.5),t.pol(p,r+.5)],y,'timber');flat([t.pol(p,r+.5),t.pol(q,r+.5),t.pol(q,r+1.45),t.pol(p,r+1.45)],y,'cap');}
      if(i%2)arcBody(t,r-1.45,min(r+1.45,21.9),...a,-1,y-.1);
    }
    for(const [a,g] of [[92,-1],[268,1]])for(let i=0;i<9;i++){const r=8.5+i*1.45;wall(t.pol(a,r),t.pol(a,r+1.45),[0,0],[.42*(i+1),.42*(i+1)],away(t,a+90*g),'new');}
    cone(t,21.55,3.78,t.r,3.78,92,268,17.6,'cap');
    for(const [a,g] of [[92,-1],[268,1]])wall(t.pol(a,21.5),t.pol(a,t.r),[0,0],[3.78,3.78],away(t,a+90*g),'new');
  }

  // T3: the tank as it was, rusty, three metres from its wall.
  {
    const t=T('T3'), half=7, d=13;
    ringWall(t,30,330,12.5,()=>3.2,{ribs:30});
    const door=[-6.6,-4.9];
    // The flat front stands in parts round its doorway.
    front(t,{half:half,d,y:-.1,Y:4.5,ribs:[-4.2,.7,4.4],out:2.3,wing:[2.8,3.4],low:.12});
    box(t,door[0]-.14,door[1]+.14,d-.05,d+.16,0,2.75,'letter'); wall(t.q(door[1],d+.18),t.q(door[0],d+.18),[0,0],[2.6,2.6],away(t,0),'hole');
    wall(t.q(door[1],d+.2),t.q(door[1]-.7,d+.2),[0.05,.05],[2.55,2.55],away(t,0),'corr');
    box(t,door[0]-.3,door[1]+.3,d,d+1.2,-.2,.2,'cap');
    letters(t,'T3',-3.1,d,3.15,.092);
    // Lawn before it that runs down the slope, stone steps to the left.
    const D=16.6, y=.08, end=x=>{let e=D;while(e<40&&y-.5*(e-D)>ground(t.q(x,e))-.25)e+=.2;return e;}, C=[-12,-6,0,6,12], E=C.map(end), fall=C.map((x,i)=>y-.5*(E[i]-D));
    for(let i=0;i<4;i++){
      const s=C[i],S=C[i+1];
      for(const [a,b] of [[12.6,D]])flat([t.q(S,b),t.q(s,b),t.q(s,a),t.q(S,a)],y,'grass',1,i%2?[0,.75,.5,1]:[0,.75,1,.5]);
      for(const [f,g] of [[0,.5],[.5,1]]){const m=(e,h)=>D+(e-D)*h, n=(h,k)=>y+(h-y)*k;
        flat([t.q(S,m(E[i+1],g)),t.q(s,m(E[i],g)),t.q(s,m(E[i],f)),t.q(S,m(E[i+1],f))],[n(fall[i+1],g),n(fall[i],g),n(fall[i],f),n(fall[i+1],f)],'grass',1,(i%2?a=>a:a=>[a[0],a[1],a[3],a[2]])(f?[1,0,0,.75]:[0,1,0,.75]));
        solid([t.q(S,m(E[i+1],g)),t.q(s,m(E[i],g)),t.q(s,m(E[i],f)),t.q(S,m(E[i+1],f))],-12,n((fall[i]+fall[i+1])/2,(f+g)/2));}
    }
    for(const [x,i,g] of [[-12,0,90],[12,4,-90]]){wall(t.q(x,12),t.q(x,D),[-6,-6],[y,y],away(t,g),'rock');wall(t.q(x,D),t.q(x,E[i]),[-6,fall[i]-1],[y,fall[i]],away(t,g),'rock');}
    solid([t.q(12,D),t.q(-12,D),t.q(-12,12.6),t.q(12,12.6)],-9,y);
    stairs(t,-8.6,-5.6,D+.1,.32,.2,.4,'rock','rock');
    rail(t.q(-9.9,16.3),t.q(-12,16.5),y); rail(t.q(9.9,16.3),t.q(12,16.5),y);
    tank(t,11.2,5.7,1.1,'shell'); tankTop(t,11.2,5.7,1.1);
    // Small iron stair and platform over the doorway.
    detail(()=>{
      box(t,-5.4,-3.4,d-1.8,d+.1,4.5,4.62,'iron','iron',{under:'iron'});
      for(const s of [-5.3,-3.5])for(const e of [d-1.7,d])post(t.q(s,e),4.5,6.7,.05,'mull');
      for(const e of [d-1.7,d])box(t,-5.3,-3.5,e-.04,e+.04,6.6,6.7,'mull','mull',{under:'mull'});
      for(const y of [5.1,5.6])box(t,-5.3,-3.5,d-.03,d+.03,y,y+.05,'mull');
      for(let i=0;i<9;i++)box(t,-3.3+i*.27,-3.03+i*.27,d-1.7,d-.9,4.3-i*.45,4.35-i*.45,'iron','iron',{under:'iron'});
    });
    // Upright pipes on the shell.
    for(const a of [28,150,262]){const c=t.pol(a,11.42);post(c,-.6,6.4,.11,'rust');}
  }

  // T4: concrete box on round columns before the tank.
  {
    const t=T('T4');
    ringWall(t,14,346,12.8,a=>3.4+.9*sin((a-14)/332*PI),{ribs:26});
    tank(t,15.4,5.6,1.3,'shell',9); tankTop(t,15.4,5.6,1.3);
    for(const a of [24,38,-24,-38]){ // ribs outside the wall
      const u={...t,q:(s,d)=>{const p=t.pol(a,d),n=away(t,a-90);return [p[0]+n[0]*s,p[1]+n[1]*s];}};
      profile(u,-.45,.45,[[19.7,-7],[19.7,3.7],[20.2,3.7],[22.2,-1.5],[22.2,-7]],'old',{skip:[0,4]});
    }
    // Old wall closed on both sides of the box.
    for(const g of [1,-1])mass([t.q(g*3,18.95),t.q(g*5,18.5),t.q(g*5,17.9),t.q(g*3,18.3)],-7,3.6,'old','cap');
    const y=.55,Y=6.4,d=14.5,D=29.5,S=3.15, in_=1.15;
    box(t,-S,S,d,D,y,Y,'new','deck',{skip:[0],under:'new'});
    solid([t.q(S,D),t.q(-S,D),t.q(-S,d),t.q(S,d)],y,Y);
    const o=away(t,0), w=(s,s1,a,b)=>wall(t.q(s1,D),t.q(s,D),[a,a],[b,b],o,'new'), h=[-.25,2.45,1.0,5.0];
    w(-S,h[0],y,Y);w(h[1],S,y,Y);w(h[0],h[1],y,h[2]);w(h[0],h[1],h[3],Y);
    wall(t.q(h[1],D-in_),t.q(h[0],D-in_),[h[2],h[2]],[h[3],h[3]],o,'shutter');
    for(const [s,a] of [[h[0],-90],[h[1],90]])wall(t.q(s,D),t.q(s,D-in_),[h[2],h[2]],[h[3],h[3]],away(t,a),'new');
    flat([t.q(h[0],D),t.q(h[1],D),t.q(h[1],D-in_),t.q(h[0],D-in_)],h[2],'cap'); flat([t.q(h[0],D),t.q(h[1],D),t.q(h[1],D-in_),t.q(h[0],D-in_)],h[3],'new',-1);
    letters(t,'T4',-2.85,D,5.05,.082);
    for(const e of [26.6,23.4])wall(t.q(-S-.03,e),t.q(-S-.03,e-1.3),[3.5,3.5],[4.9,4.9],away(t,90),'louvre');
    for(const e of [27.6,24,20.6])for(const s of [-2.3,2.3]){const c=t.q(s,e);column(c,.36,-13,y,'new');solid([[c[0]-.3,c[1]-.3],[c[0]+.3,c[1]-.3],[c[0]+.3,c[1]+.3],[c[0]-.3,c[1]+.3]],-13,y);}
    // Low sloping wall beside the ramp.
    const g=e=>ground(t.q(3.6,e));
    mass([t.q(3.9,30.4),t.q(3.5,30.4),t.q(3.5,20),t.q(3.9,20)],-14,[g(30.4)+2.1,g(30.4)+2.1,g(20)+.9,g(20)+.9],'new','cap');
    solid([t.q(3.9,30.4),t.q(3.5,30.4),t.q(3.5,20),t.q(3.9,20)],-14,g(26)+1.4);
    letters(t,'T4',3.36,30.4,g(30.4)+1.5,.022);
    rail(t.q(-3.4,30),t.q(-3.4,22),g(30)+.1,g(22)+.1);
  }

  // T5: curved wall over the entrance and the tall leaning-in tower.
  {
    const t=T('T5'), r=t.r, y=2.55;
    ringWall(t,58,302,11.7,a=>4.4+.8*sin((a-58)/244*PI),{ribs:26});
    tank(t,15.6,8.3,1.1,'corr',9);
    detail(()=>{for(const [s,e] of [[-4,8],[-1.6,8.4],[2,-7]])box(t,s,s+1.7,e,e+1.2,8.6,10.3,'pale');});
    for(const [p,q] of steps(-58,58,8.3)){
      const o=away(t,(p+q)/2), R=r+.6;
      wall(t.pol(p,R),t.pol(q,R),[y,y],[7.3,7.3],o,'new'); wall(t.pol(p,r),t.pol(q,r),[y,y],[7.3,7.3],[-o[0],-o[1]],'new');
      flat([t.pol(p,r),t.pol(q,r),t.pol(q,R),t.pol(p,R)],7.3,'cap'); flat([t.pol(p,r-3.3),t.pol(q,r-3.3),t.pol(q,R),t.pol(p,R)],y,'soffit',-1);
      wall(t.pol(p,r-3.2),t.pol(q,r-3.2),[-1,-1],[y,y],o,(p+q)/2>0&&(p+q)/2<26?'door':'new');
    }
    for(const g of [-1,1]){const a=58*g,o=away(t,a+90*g*-1);wall(t.pol(a,r-3.3),t.pol(a,r+.6),[-7,-7],[7.3,7.3],[-o[0],-o[1]],'new');wall(t.pol(a,r-3.3),t.pol(a,r+.6),[-7,-7],[y,y],o,'new');}
    arcBody(t,r,r+.6,-58,58,y,7.3);
    for(const a of [-48,-34,10,30,46])column(t.pol(a,r+.1),.3,-6,y);
    // Tower: overhangs a lower block, its left side runs in towards the back.
    const P=[t.q(8,26.8),t.q(-.6,26.8),t.q(-2.4,17.5),t.q(8,17.5)];
    mass(P,y,[12.4,12.4,9.6,9.6],'new','deck',{under:'soffit'}); solid(P,y,11);
    const Q=[t.q(5.4,28),t.q(-.1,28),t.q(-1.6,18),t.q(5.4,18)];
    mass(Q,-12,y-.35,'new','cap'); solid(Q,-12,y-.35);
    letters(t,'T5',4.3,26.8,11.0,.125);
    // Down pipe, side wall and railing of the path.
    detail(()=>post(t.q(-1.86,21),-3,9.6,.07,'mull'));
    const g=e=>ground(t.q(-6.2,e));
    mass([t.q(-5.9,29),t.q(-6.3,29),t.q(-6.3,20.4),t.q(-5.9,20.4)],-12,[g(29)+1.2,g(29)+1.2,g(21)+1.6,g(21)+1.6],'new','cap');
    rail(t.q(-6.1,29),t.q(-9.5,36),g(29)+.1,ground(t.q(-9.5,36))+.1);
  }

  // T6: the round house of old plates, its entrance to the left.
  {
    const t=T('T6'), r=t.r, n=96, st=360/n;
    const rows=[[1.3,2.75],[2.75,5.7],[5.7,8.65],[8.65,11.6],[11.6,12.9]];
    for(let i=0;i<n;i++){
      const a=i*st,A=a+st,m=away(t,a+st/2);
      rows.forEach(([y,Y],j)=>{
        const h=min(1,(Y-y)/2.95), e=.05*hash(i,j+3), R=r+e, v=j===4?0:1-h;
        const p=t.pol(a+.04,R),q=t.pol(A-.04,R), pick='plate'+floor(hash(i*5+j,j+41)*48);
        quad([V(p,y),V(p,Y),V(q,Y),V(q,y)],[m[0],0,m[1]],pick,hash(i,j)>.5?[0,1,v+h,v]:[1,0,v+h,v]);
      });
    }
    // Dark joints stand behind the plates.
    drum(t,r-.03,0,360,7.5,1.2,12.9,'hole');
    cone(t,r+.06,12.9,r-.35,12.95,0,360,7.5,'rust'); drum(t,r-.35,0,360,7.5,9.4,12.95,'corr',-1);
    // Roof terrace round a well that is open to the sky.
    const well=6.6;
    cone(t,r-.35,9.4,well+.3,9.4,0,360,15,'deck');
    drum(t,well+.3,0,360,15,9.4,12.4,'shell'); drum(t,well,0,360,15,4.5,12.4,'shell',-1); cone(t,well+.3,12.4,well,12.4,0,360,15,'rust'); cone(t,well,4.5,0,4.5,0,360,30,'timber');
    solid(circle(t,r,24),-6,9.4); arcBody(t,r-.35,r,0,360,9,12.9); arcBody(t,well,well+.3,0,360,9,12.4);
    // Low concrete wall round the foot.
    drum(t,r+.75,0,360,12,-7,1.35,'new'); cone(t,r+.75,1.35,r-.05,1.35,0,360,12,'cap'); solid(circle(t,r+.75,24),-7,1.35);
    // Entrance house: heavy concrete roof on piers over dark glass.
    const s=-21,S=-9.6,d=7,D=20.5;
    box(t,s,S,d,D,3.2,6.1,'new','grass',{under:'soffit'}); solid([t.q(S,D),t.q(s,D),t.q(s,d),t.q(S,d)],3.2,6.1);
    detail(()=>box(t,s+.4,S-.4,d+.4,D-.4,6.1,6.35,'grass'));
    for(const [a,e] of [[s,D-.5],[S-.55,D-.5],[S-.5,D-5]])box(t,a,a+.55,e-.0,e+.5,-6,3.2,'new',null);
    box(t,s+.1,S-.2,d+.3,D-2.6,-6,3.2,'new',null,{skip:[0]}); wall(t.q(S-.2,D-2.6),t.q(s+.1,D-2.6),[0,0],[3.2,3.2],away(t,0),'door');
    solid([t.q(S-.2,D-2.6),t.q(s+.1,D-2.6),t.q(s+.1,d),t.q(S-.2,d)],-6,3.2);
    letters(t,'T6',-15.6,D,4.0,.05);
    detail(()=>{for(const e of [-17.8,-15])box(t,e,e+.5,D-1.6,D-1.1,3.1,3.2,'light',null,{under:'light'});});
    // Paved floor of the forecourt, one step above the slope.
    const F=[[-21,D+3.2],[-9.6,D+4.6],[0,D+4.6],[9,D+3]];
    for(let i=0;i<3;i++){const [a,e]=F[i],[b,E]=F[i+1];mass([t.q(b,E),t.q(a,e),t.q(a,i?14:17.8),t.q(b,14)],-7,.06,'new','deck');solid([t.q(b,E),t.q(a,e),t.q(a,14),t.q(b,14)],-7,0);}
    stairs(t,-7.2,-2.8,D+4.55,.06,.15,.42,'cap');
    // Glass room that looks out of the plates on the right.
    const P=[t.pol(-72,r+1.7),t.pol(-62,r+1.7),t.pol(-62,r-.2),t.pol(-72,r-.2)];
    mass(P,5.2,8.9,'pane1','cap',{under:'cap'}); 
    detail(()=>{for(const a of [-20,20,50]){const c=t.pol(a,r+2.6);box({q:(x,z)=>{const p=t.pol(a,r+2.6+z),m=away(t,a-90);return [p[0]+m[0]*x,p[1]+m[1]*x];}},-.95,.95,-.25,.25,abs(a)<30?.05:ground(c)+.05,(abs(a)<30?.05:ground(c)+.05)+.42,'letter');}});
  }

  // Office east of T6: recorded outline and height, plain estimated walls.
  {
    B=L.office;
    const H=12-(L.office-G(-7380.5,-521.4)), c=[-7380.5,-521.4], base=H-3*3.6;
    OFFICE.forEach((p,i)=>{
      const q=OFFICE[(i+1)%4], len=hypot(q[0]-p[0],q[1]-p[1]), nx=(p[0]+q[0])/2-c[0], nz=(p[1]+q[1])/2-c[1], m=Math.round(len/6.8);
      wall(p,q,[-12,-12],[base,base],[nx,nz],'new'); wall(p,q,[base+10.8-.9,base+10.8-.9],[H+.7,H+.7],[nx,nz],'new');
      for(let j=0;j<3;j++)for(let a=0;a<m;a++){
        const f=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t], y=base+j*3.6-(j?.9*0:0);
        if(j===2){wall(f(a/m),f((a+1)/m),[y,y],[y+2.7,y+2.7],[nx,nz],'office'+(a+j)%2);continue;}
        wall(f(a/m),f((a+1)/m),[y,y],[y+3.6,y+3.6],[nx,nz],'office'+(a+j+i)%2);
      }
    });
    const I=OFFICE.map(([a,b])=>[a+(c[0]-a)*.03,b+(c[1]-b)*.03]);
    flat(OFFICE,H,'deck'); OFFICE.forEach((p,i)=>{const j=(i+1)%4,q=OFFICE[j];flat([p,q,I[j],I[i]],H+.7,'cap');wall(I[i],I[j],[H,H],[H+.7,H+.7],[c[0]-(p[0]+q[0])/2,c[1]-(p[1]+q[1])/2],'new');});
    solid(OFFICE,-12,H+.7);
  }

  const asset=await pack(k,png), far=[];
  const block=(name,R,top,color,low=-7,turn=0)=>{const t=frame(TANKS[name]);far.push(farBlock(local([-45,45,135,225].map(a=>t.pol(a+turn,R*1.18))),L[name]+top,color,L[name]+low));};
  block('T1',9,4.5,0x868274); block('T2',21,3.5,0x86785f); block('T3',11.5,5.5,0x714b39); block('T4',16,5.6,0x714b39); block('T5',16,8.2,0x7f573f); block('T6',18,12.6,0x6d5444); block('T6',18,12.6,0x6d5444,-7,45);
  const slab=(name,s,S,d,D,top,color,low)=>{const t=frame(TANKS[name]);far.push(farBlock(local([t.q(S,D),t.q(s,D),t.q(s,d),t.q(S,d)]),L[name]+top,color,L[name]+low));};
  slab('T2',-12,12,19.2,21,11,0x8f8265,-9); slab('T4',-3.15,3.15,15,29.5,6.4,0x878372,.5); slab('T5',-1.5,8,17.5,26.8,11.6,0x878372,-10);
  far.push(farBlock(local(OFFICE),L.office+11.5,0x8b8880,L.office-12));
  return {asset,coll,far};
}
