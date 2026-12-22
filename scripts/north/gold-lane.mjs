// Pyongyang Gold Lane. Local +Z faces the forecourt. The hall follows
// w1278841756 and the lower side wing follows w31962836, in the same frame.
import { PI, sin, cos, tint } from './model-kit.mjs';
import { white, dark, steel, pair, panel, stairs, door, roundel } from './sport-kit.mjs';

const limestone=0xe4dbcc, shadow=0x564f48, chrome=0xbabdbc, roof=0x964741;
const deck=.78, foul=-2.04, head=foul-18.29, pitch=1.54, bay=pitch*2;

function sheet(m,x,z,w,d,y,c,cell=0){
  const a=x-w/2,b=x+w/2,l=z+d/2,h=z-d/2;
  m.face([a,y,l],[b,y,l],[b,y,h],[a,y,h],c,cell);
}
function partition(m,x,z,w,d,y,top,c){
  m.box(x,z,w,d,y,top,c);
  m.rect(x,z,w,d,top);
}
function shelf(m,x,z,w,d,y,top,c){
  m.box(x,z,w,d,y,top,c);
  m.loft(x,z,w,d,top,y);
}
function pin(m,x,y,z,h){
  // Keep the two neck bands legible at the 2 cm packing resolution.
  const small=h<1, n=small?(Math.abs(x)<4.4?6:4):m.near?20:7;
  const row=small?[[0,.078],[.29,.15],[.57,.075],[.75,.063],[.88,.103],[1,.048]]:
    [[0,.073],[.09,.122],[.24,.157],[.35,.154],[.48,.112],
     [.585,.078],[.64,.073],[.69,.07],[.75,.075],[.84,.091],[.915,.095],[.98,.06],[1,.02]];
  for(let i=1;i<row.length;i++){
    const [lo,r]=row[i-1],[hi,s]=row[i];
    const c=small?i===3?0xbc2639:0xfff9e9:i===6||i===8?0xb82436:white;
    m.ring(x,z,h*r,h*r,y+lo*h,h*s,h*s,y+hi*h,c,n,null);
  }
  if(!small)m.disc(x,z,h*.02,y+h-.02,y+h,white,n);
}
function lantern(m,x,z,size){
  // Four roof planes, blue glazing at the front and back, louvred cap.
  const row=(d,h)=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[x+u*d,h,z+v*d]);
  const lo=row(size,6.09),hi=row(.82,12);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(lo[i],lo[j],hi[j],hi[i],i%2?0xa44c45:white,i%2?0:2);
    if(!m.near)continue;
    m.beam(lo[i],hi[i],.115,roof);
    for(let p=1;p<6;p++){
      const mix=(q,r)=>q.map((v,k)=>v+(r[k]-v)*p/6);
      const a=mix(lo[i],lo[j]),b=mix(hi[i],hi[j]);
      m.beam(a,b,.07,i%2?0x7c372d:0x634c47);
    }
  }
  m.box(x,z,1.65,1.65,11.96,13.5,0x5e322d);
  if(m.near){
    for(let i=0;i<4;i++)m.box(x,z,1.72,1.72,12.09+i*.33,12.23+i*.33,0x9f5e4b);
    for(const s of pair)m.box(x+s*.83,z,.129,1.94,11.85,13.5,roof);
  }
  // Nested contours keep a landing on the glazing within 9 cm of
  // the slope. They never become part of the walking floor below.
  if(m.near)for(let i=0;i<34;i++){
    const d=2*(size-(size-.82)*i/34);
    m.loft(x,z,d,d,6.09+5.91*(i+.5)/34,6.05);
  }
  m.loft(x,z,1.8,1.84,13.5,11.98);
}

function roofline(m){
  const a=-26.62,b=16.34,r=(a+b)/2;
  const p=(x,z,h)=>[x,h,z];
  for(const [u,v,h,k] of [[a,r,8,10],[r,b,10,8]]){
    m.face(p(-33.64,u,h),p(33.64,u,h),p(33.64,v,k),p(-33.64,v,k),roof);
    if(m.near)for(let i=-32;i<=32;i+=2)m.beam([i,h,u],[i,k,v],.082,0x823836);
  }
  for(const s of pair){
    const x=s*33.62;
    m.tri(p(x,a,8),p(x,r,10),p(x,b,8),limestone);
    partition(m,x,r,.41,b-a,-.4,8,limestone);
  }
  shelf(m,0,-30.1,67.35,6.96,-.47,6,limestone);
  m.box(0,a,67.5,.37,5.97,8,0xcabfb1);
  m.box(0,b,67.5,.37,5.97,8,0xcabfb1);
  if(m.near)for(let i=0;i<12;i++){
    m.loft(0,r,67.24,(b-a)*(1-i/12),8+(i+.5)/6,7.21);
  }
  if(m.near){
    m.box(0,r,67.2,b-a,7.21,7.39,0xfffefa);
    for(let i=-24;i<=16;i+=4)m.box(0,i,67,.22,6.89,7.26,0xd6cdbd);
    for(let i=-28;i<=28;i+=7){
      m.box(i,-4,.44,38,6.77,6.94,steel);
      for(let j=-20;j<=12;j+=4)sheet(m,i,j,.37,3.82,6.735,white,13);
    }
  }
  shelf(m,0,24.89,67.56,17.12,5.78,6.05,limestone);
  for(const [x,z,w] of [[-17.56,25.09,7.24],[-1.66,24.89,7.2],[17.28,24.66,7.36]])lantern(m,x,z,w);
  pin(m,27.69,6.09,32.6,5.03);
  m.loft(27.69,32.6,1.23,1.23,11.12,6);
}

function arch(m,x,r){
  const z=33.59,h=5.98,center=h-r-.19,n=m.near?14:5;
  panel(m,x,z,r*2,.23,center,white,1);
  const arc=(i,d,w)=>[x+w*cos(i*PI/n),center+w*sin(i*PI/n),z+d];
  for(let i=0;i<n;i++){
    const a=arc(i,0,r),b=arc(i+1,0,r);
    m.tri([x,center,z],a,b,0x293e4a);
    const l=arc(i,.38,r),u=arc(i+1,.38,r);
    m.face(a,b,u,l,0xa8a599);
    m.face(l,u,[u[0],h,u[2]],[l[0],h,l[2]],limestone);
    if(m.near){
      m.face(arc(i,.42,r),arc(i+1,.42,r),arc(i+1,.42,r+.085),arc(i,.42,r+.085),white);
    }
  }
  for(const s of pair){
    m.box(x+s*(r+.076),z,.18,.76,-.41,h,limestone);
    if(m.near)m.box(x+s*(r+.116),z+.34,.114,.18,.26,center,white);
  }
  m.box(x,z,2*r+.12,.51,-.44,.29,limestone);
}
function sideWing(m){
  // Two low blocks share a rounded entrance, with different arcade widths.
  shelf(m,43.72,-13.81,20.28,39.55,-1,6.11,0xd8d6cb);
  shelf(m,53.56,19.33,39.69,28.05,-1,6.11,limestone);
  shelf(m,51.91,34.13,6.64,1.65,-.9,5.92,0xdfdbcf);
  if(!m.near){
    for(const [x,w] of [[41.4,13.97],[64.39,17.39]])panel(m,x,33.55,w,.28,5.42,0x234450);
    m.ring(51.9,37.1,3.27,3.27,5.41,3.27,3.27,6.12,limestone,9);
    return;
  }
  shelf(m,53.53,19.49,39.9,29.13,5.93,6.22,0xf0ece0);
  for(const [left,width,count]of [[33.9,14.47,6],[55.44,17.86,6]]){
    const step=width/count;
    for(let i=0;i<count;i++)arch(m,left+(i+.5)*step,step/2-.077);
  }
  m.disc(51.9,37.17,3.32,5.52,5.99,limestone,24);
  m.disc(51.9,37.17,3.38,5.97,6.11,white,24);
  m.loft(51.9,37.17,6.62,6.64,6.11,5.52);
  const top=stairs(m,51.9,34.79,6.62,4.24,5,.42,.151);
  door(m,51.9,35.02,3.25,top,2.97);
  panel(m,51.9,35.02,3.25,top+2.96,5.47,white,1);
  for(const s of pair){
    const x=51.9+s*2.77;
    m.disc(x,37.97,.21,top,5.53,0xd0c8b9,10);
    m.rect(x,37.97,.45,.45,5.53);
  }
  m.frame(73.38,18.83,-PI/2,()=>{
    for(let i=-4;i<=4;i++)panel(m,i*2.91,.12,2.33,1,4.57,white,1);
  });
}
function glints(m,x,z){
  const colours=[0x888b8b,0x465355,white,0xcfd4ca,0x7f7e69,0x333831,steel,white,0x535956,0xccc5aa];
  for(let i=0;i<10;i++){
    const v=j=>[x+.205*cos(j*PI/5),z+.205*sin(j*PI/5)];
    const a=v(i),b=v(i+1);
    m.face([a[0],deck,a[1]],[b[0],deck,b[1]],[b[0],3.75,b[1]],[a[0],3.75,a[1]],colours[i]);
  }
  m.rect(x,z,.44,.44,3.78);
}
function portico(m){
  // The front doors leave a continuous route to the approach. A solid
  // slab along this whole frontage would strand the player on the stairs.
  for(const s of pair){
    partition(m,s*33.5,24.84,.46,17.4,-.77,6.04,limestone);
    partition(m,s*20.19,32.56,26.63,.47,-.77,5.9,shadow);
    m.box(s*31.89,32.85,3.52,1.39,-.51,5.71,limestone);
    m.rect(s*31.89,32.85,3.52,1.39,5.71);
    for(let i=0;i<4;i++)panel(m,s*(9.78+i*5.8),32.84,5.81,.49,5.89,white,1);
    partition(m,s*5.36,32.47,3.49,.65,-.45,4.33,0xada99d);
    panel(m,s*5.37,32.81,2.91,deck,3.79,white,4);
    if(m.near){
      for(let i=0;i<17;i++)m.box(s*(6.95+i*1.445),32.89,.074,.18,.41,5.83,dark);
      m.box(s*18.5,32.89,23.08,.15,3.24,3.31,dark);
      m.box(s*18.5,32.89,23.08,.15,4.96,5.04,dark);
      glints(m,s*4.84,35.97);
      glints(m,s*11.52,35.97);
    }
  }
  stairs(m,0,32.1,24.95,4.92,5,.43,.156);
  for(const s of pair){
    partition(m,s*13.01,35.54,1.17,6.36,-.46,deck,limestone);
    if(m.near){
      m.ring(s*13.01,37.91,.135,.135,deck,.357,.357,1.04,chrome,10,null);
      m.ring(s*13.01,37.91,.357,.357,1.04,.31,.31,1.31,chrome,10,null);
      m.ring(s*13.01,37.91,.31,.31,1.31,.09,.09,1.5,chrome,10);
    }
  }
  shelf(m,0,34.83,25.43,5.81,3.71,5.06,0xe7e5da);
  panel(m,0,37.78,24.81,3.74,5.03,white,9);
  shelf(m,0,33.07,67.86,2.45,5.63,7.78,limestone);
  panel(m,0,34.32,26.5,5.65,7.77,white,8);
  for(const s of pair)panel(m,s*23.59,34.31,20.65,5.65,7.77,white,3);
  if(!m.near)return;
  for(const s of pair){
    for(const x of [1,6,9])sheet(m,s*x,36,1.13,.27,3.67,white,13);
    for(let i=0;i<5;i++)m.box(s*(2.1+i*2.52),37.79,.037,.039,3.72,5.04,steel);
    m.frame(s*3.57,32.13,s*PI/2,()=>{
      door(m,0,0,2.46,deck,2.84);
      m.rect(0,0,2.45,.18,3.63);
    });
  }
  m.box(0,32.45,9,.5,3.55,5.67,0xc7c6bb);
  m.beam([0,7.72,33.79],[0,11.91,33.79],.059,steel);
}

function ball(m,x,y,z,c){
  // Six latitude bands keep the 22 cm balls round on the 2 cm vertex grid.
  const rim=(i,s)=>[x+.054*cos(i*PI/4),y+s*.094,z+.054*sin(i*PI/4)];
  for(const s of pair){
    const pole=[x,y+s*.108,z],shade=tint(c,s>0?1.32:.68);
    for(let i=0;i<8;i++)m.tri(pole,rim(i+s,s),rim(i,s),shade);
  }
  for(const [lo,hi,a,b] of [[-.094,-.054,.054,.094],[-.054,0,.094,.108],
    [0,.054,.108,.094],[.054,.094,.094,.054]]){
    m.ring(x,z,a,a,y+lo,b,b,y+hi,tint(c,1+lo*2.5),8,null);
  }
}
// The hood faces the seats. The rack is lower and narrower, but its rails
// and the balls resting between them still reach the walker's shin probe.
function ballReturn(m,x,n){
  const base=deck+.435,top=deck+.817,rail=deck+.54;
  if(!m.near){
    // Keep both the height and the length visible before the detail arrives.
    panel(m,x,3.2,.48,deck,top,limestone);
    sheet(m,x,3.49,.395,1.9,rail,steel);
    return;
  }
  m.box(x,3.51,.394,1.86,deck,base,0x535856);
  m.rect(x,2.87,.48,.67,top,deck);
  m.rect(x,3.82,.394,1.24,deck+.66,deck);
  // Pale shell around the dark outlet, with a narrow red band on each side.
  const rim=[[-.24,base],[-.24,top-.15],[-.18,top-.047],[-.09,top],
    [.09,top],[.18,top-.047],[.24,top-.15],[.24,base]];
  for(let i=1;i<rim.length;i++){
    const [u,y]=rim[i-1],[v,t]=rim[i];
    const a=[x+u,y,3.205],b=[x+v,t,3.205],c=[x+v,t,2.535],d=[x+u,y,2.535];
    m.face(a,b,c,d,i===1||i===7?0xb0aca3:0xe8e4d7);
    m.tri([x,base,3.205],b,a,limestone);
    m.tri([x,base,2.535],d,c,limestone);
  }
  panel(m,x,3.222,.26,base,top-.122,0x222326);
  for(const s of pair){
    const p=x+s*.256;
    m.face([p,base+.08,3.17],[p,base+.08,2.57],
      [p,base+.137,2.57],[p,base+.137,3.17],0xab3328);
    m.box(x+s*.135,3.812,.064,1.26,base-.017,rail,chrome);
  }
  m.box(x,4.415,.323,.062,base,rail+.036,steel);
  for(let j=0;j<3;j++)ball(m,x,deck+.55,3.39+j*.25,
    [0x222a34,0x694375,0x2f5b48,0x8c4e4a][(n+j)%4]);
}
function bench(m,x,z,n){
  const c=n%2?0x1c3350:0x334793;
  m.box(x,z,.28,.34,deck,deck+.055,0x303132);
  m.box(x,z,.105,.105,deck+.05,deck+.417,dark);
  m.box(x,z,.498,.447,deck+.407,deck+.499,0xe3e1dc);
  m.box(x,z,.43,.403,deck+.493,deck+.527,c);
  m.box(x,z+.196,.464,.078,deck+.51,deck+.944,0x1b2532);
  panel(m,x,z+.14,.406,deck+.561,deck+.906,0x294888);
}
function score(m,x,n){
  for(const s of pair)m.beam([x+s*.59,4.78,-4.4],[x+s*.59,7.28,-4.4],.04,dark);
  m.box(x,-4.48,1.87,.57,3.98,4.84,0x242421);
  panel(m,x,-4.166,1.84,4,4.82,white,7);
  const middle=n===10;
  const a=middle?.893:x-.04;
  partition(m,a,4.57,.762,.79,deck,deck+.93,0xbcb7ac);
  m.box(a,4.43,.754,.54,deck+.92,deck+1.43,limestone);
  panel(m,a,4.725,.66,deck+.98,deck+1.36,white,15);
  m.box(a,4.9,.65,.254,deck+.922,deck+.963,shadow);
  m.box(a,4.9,.54,.208,deck+.963,deck+.984,0x969390);
  for(const s of pair){
    const u=a+s*.144;
    for(let j=0;j<3;j++)sheet(m,u,4.837+j*.062,j===2?.116:.212,.031,deck+1.006,steel);
    sheet(m,u+s*.088,4.96,.041,.031,deck+1.006,0x9d342a);
  }
  if(middle){
    for(const s of pair){
      bench(m,s*.991,6.13,n);
      m.rect(s*.991,6.18,.51,.5,deck+.96);
    }
  }else{
    for(const s of pair)bench(m,x+s*.56,6.13,n);
    m.rect(x,6.18,1.635,.49,deck+.96);
  }
}
function lane(m,x){
  // 18.29 m from foul line to the head pin. Centimetre packing rounds
  // the surface contact to 18.30 m. The side channels are below the boards.
  const h=deck+.04;
  sheet(m,x,-11.81,1.055,19.54,h,white,5);
  sheet(m,x,.805,pitch,5.69,h,white,5);
  sheet(m,x,foul,1.074,.078,h+.027,dark);
  for(const s of pair){
    const a=x+s*.526,b=x+s*.637,c=x+s*.746;
    for(const [u,v,y,t] of [[a,b,h,deck-.052],[b,c,deck-.052,h]]){
      m.face([u,y,foul],[v,t,foul],[v,t,-21.56],[u,y,-21.56],0xb43a39);
    }
  }
  for(let i=-3;i<=3;i++){
    const a=x+i*.132,b=foul-4.62+Math.abs(i)*.213;
    m.tri([a-.034,h+.021,b],[a+.034,h+.021,b],[a,h+.021,b-.15],0x63432c);
  }
  sheet(m,x+pitch*.5,-11.8,.062,19.52,h,0xdfd6c7);
  for(let j=0;j<4;j++)for(let i=0;i<=j;i++)pin(m,x+(i-j/2)*.305,h,head-j*.264,.381);
}
function backdrop(m,x,n){
  const p=t=>[2.41+3.86*sin(t),-22.54+1.42*(1-cos(t))];
  for(let j=0;j<9;j++){
    const [a,b]=p(j*PI/18),[c,d]=p((j+1)*PI/18);
    const point=(dx,y,z)=>[x+dx,y,z];
    m.face(point(-pitch,a,b),point(pitch,a,b),point(pitch,c,d),point(-pitch,c,d),
      white,6,[[0,j/9],[1,j/9],[1,(j+1)/9],[0,(j+1)/9]]);
  }
  panel(m,x,-22.49,bay,1.35,2.45,white,10);
  const u=n%4/4,v=1-Math.floor(n/4)/6;
  m.face([x-.524,1.383,-22.45],[x+.524,1.383,-22.45],[x+.524,1.58,-22.45],[x-.524,1.58,-22.45],
    white,11,[[u,v-1/6],[u+.25,v-1/6],[u+.25,v],[u,v]]);
}
function lobby(m){
  // All furniture stands behind the approach. A central aisle and two
  // wider gaps keep the seats clear of the entrances and the return paths.
  for(const s of pair){
    partition(m,s*19.75,16.39,26.61,.38,deck,5.87,0xcac0ad);
    for(const z of [16.13,16.66]){
      panel(m,s*19.61,z,26.28,deck+.12,deck+3.43,white,1);
    }
    for(let i=0;i<8;i++){
      const x=s*(8.16+i*3.4);
      m.box(x,16.41,.097,.63,deck,5.63,chrome);
    }
    for(let i=0;i<2;i++){
      sheet(m,s*(11+i*12),10.17,9.21,1.72,deck+.041,0x692d27);
      for(let j=0;j<7;j++)bench(m,s*(8.83+i*12+.74*j),10.21,j);
      m.rect(s*(11.02+i*12),10.23,5.02,.51,deck+1);
    }
    for(const x of [8,18,28])for(const z of [20,25,30]){
      sheet(m,s*x,z,2.47,.59,5.73,white,13);
    }
    for(let i=0;i<5;i++){
      const x=s*(6.43+i*5.73);
      m.box(x,28.5,.48,.48,deck,5.79,0xe0dccf);
      m.rect(x,28.5,.54,.54,5.77);
    }
    sheet(m,s*18,11,29.97,5.82,deck+.017,white,14);
  }
  sheet(m,0,30.16,6.93,2.45,deck+.022,white,14);
  for(let i=0;i<6;i++)for(const s of pair){
    const z=30.34-i*2.46;
    sheet(m,s*3.63,z,.146,2.47,deck+.024,0x776754);
  }
  for(const z of [19,25,30])sheet(m,0,z,2.4,.58,5.73,white,13);
}
// A parked shuttle in the forecourt photograph. The route, destination
// and plate are unknown. The livery uses geometry for both green stripes.
function shuttle(m){
  const green=0x217744,lime=0x89ac49,paint=0xf1efdc,glass=0x233332;
  const rubber=0x25211d,trim=0x454448;
  m.frame(23.39,43.87,PI/2-.064,()=>{
    m.rect(0,0,2.51,10.71,3.13);
    m.box(0,-.04,2.39,10.56,.43,1.68,paint);
    m.box(0,-.04,2.38,10.46,1.66,2.894,glass);
    m.box(0,-.07,2.44,10.52,2.84,3.05,paint);
    m.box(0,-.03,2.17,10.18,3.03,3.16,0xdedcce);
    m.box(0,-.05,2.44,10.62,.63,.91,green);
    m.box(0,3.61,2.45,3.21,.91,1.22,green);
    m.box(0,-4.16,2.45,2.23,.91,1.39,lime);
    panel(m,0,5.28,2.28,1.31,2.74,0x284545);
    if(!m.near)return;
    sheet(m,0,0,2.58,10.66,.052,0x6b625c);
    sheet(m,0,0,2.17,10.34,.075,0x3c3735);
    m.box(0,0,2.11,9.9,.29,.46,trim);
    m.box(0,-.5,1.64,2.9,3.14,3.26,0xe7e4d5);
    for(let i=0;i<11;i++)m.box(0,-1.7+i*.136,1.28,.049,3.25,3.276,steel);
    for(const s of pair){
      m.box(0,s*5.29,2.46,.177,.44,.639,0x383b41);
      m.box(s*1.142,5.18,.135,.285,1.31,2.9,paint);
      m.box(s*1.158,-5.17,.183,.195,1.54,2.86,paint);
      m.box(s*.963,-5.36,.266,.105,.76,1.318,0xa62c22);
      m.box(s*.963,-5.421,.263,.051,1.084,1.176,0xe29031);
      for(const dx of [.765,1.012]){
        roundel(m,dx*s,5.31,.826,.127,.088,trim,0,9);
        roundel(m,dx*s,5.345,.826,.093,.047,0xf8e9b6,0,9);
      }
      m.box(s*.967,5.279,0.216,.08,2.83,2.927,0xd99748);
      m.beam([s*.91,2.69,5.32],[s*1.427,2.49,5.41],.051,dark);
      m.beam([s*1.427,2.49,5.41],[s*1.427,2.07,5.41],.052,dark);
      m.box(s*1.427,5.43,.187,.105,1.9,2.283,dark);
      m.box(s*1.427,5.37,.163,.026,1.94,2.25,0x82939a);
      m.beam([s*.49-.26,1.35,5.36],[s*.49+.11,1.61,5.36],.052,rubber);
      m.beam([s*.49-.19,1.51,5.37],[s*.49+.383,1.69,5.37],.033,rubber);
      m.frame(s*1.2,0,-s*PI/2,()=>{
        const x=u=>u*s;
        for(let j=0;j<8;j++){
          const a=x((j-3.5)*1.229);
          m.box(a,0,1.223,.05,1.59,2.86,paint);
          m.box(a,.028,1.12,.031,1.68,2.786,j%3===0?0x364c45:0x304239);
          m.box(a,.049,1.107,.021,2.509,2.557,trim);
          m.box(a,.052,.035,.025,2.503,2.78,steel);
          for(const g of pair)m.box(a+g*.49,.061,.109,.028,1.711,2.481,0x646956);
        }
        m.face([x(-3.05),.889,.042],[x(.04),.889,.042],[x(-2.1),1.39,.042],[x(-3.05),1.39,.042],lime);
        m.face([x(.04),.889,.042],[x(2.11),.889,.042],[x(2.11),1.22,.042],[x(1.48),1.22,.042],green);
        m.box(0,.042,10.41,.047,.478,.542,0x898779);
        for(const u of [-2.94,3.02]){
          const a=x(u);
          roundel(m,a,.127,.447,.46,.289,rubber,0,18);
          roundel(m,a,.146,.447,.293,.055,0x918d82,0,14);
          roundel(m,a,.183,.447,.189,.051,trim,0,12);
          roundel(m,a,.202,.447,.09,.054,0xb3b1aa,0,9);
          for(let j=0;j<6;j++){
            const ang=j*PI/3;
            m.box(a+.221*cos(ang),.16,.052,.048,.427+.221*sin(ang),.481+.221*sin(ang),rubber);
          }
        }
        if(s===1)for(const u of [4.33,-.79]){
          m.box(x(u),.083,.95,.086,.51,2.826,trim);
          for(const e of pair)m.box(x(u+e*.208),.131,.374,.041,.624,2.73,glass);
          m.box(x(u),.117,.948,.064,.521,.6,steel);
        }
      });
    }
    m.box(0,5.33,2.17,.054,1.072,1.213,green);
    for(const s of pair)m.box(s*.102,5.349,.049,.035,1.36,2.532,0x343838);
    m.box(0,5.313,1.18,.087,.691,1.073,rubber);
    for(let i=0;i<4;i++)m.box(0,5.372,1.16,.04,.748+i*.085,.779+i*.085,0x706f60);
    m.box(0,5.418,.431,.043,.515,.678,0x354c68);
    m.box(0,5.327,2.08,.055,2.486,2.674,0x264852);
    roundel(m,.748,5.382,2.51,.169,.05,0xe8e7da,0,14);
  });
}
function counter(m){
  // An estimated shoe counter off the central walkway. The returns and
  // the fitting bench face one another across a clear 2.6 metre aisle.
  const wood=0x936246,edge=0xc29975;
  m.frame(-17.55,22.66,-PI/2,()=>{
    partition(m,0,-1,9.41,.52,deck,deck+2.11,0x684334);
    for(let j=0;j<5;j++){
      const y=deck+.14+j*.405;
      m.box(0,-.648,9.5,.396,y-.074,y,edge);
      for(let i=0;i<13;i++){
        const x=(i-6)*.694;
        if(j===4&&i%2===0||i%4===j-2)continue;
        for(const s of pair){
          const p=x+s*.092;
          m.box(p,-.51,.124,.278,y,y+.073,0xe4d9ba);
          m.box(p,-.553,.12,.164,y+.063,y+.139,i%2?0xad3e32:0x25445b);
          m.box(p,-.449,.081,.052,y+.069,y+.113,0xd3b285);
        }
      }
    }
    for(let i=-5;i<=5;i++)m.box(i*.929,-.603,.046,.301,deck,deck+2.11,wood);
    partition(m,0,1.18,8.18,.823,deck,deck+.941,wood);
    m.box(0,1.18,8.42,.999,deck+.94,deck+.999,edge);
    for(let i=-6;i<=6;i++)m.box(i*.613,1.606,.043,.05,deck+.08,deck+.87,edge);
    for(let j=0;j<2;j++){
      const x=j*1.62-1.16;
      m.box(x,1.23,.47,.52,deck+1,deck+1.047,0xe0dabc);
      m.box(x+.19,1.21,.025,.41,deck+1.04,deck+1.075,0x21314d);
    }
    for(const s of pair){
      m.box(s*3.51,1.14,.49,.47,deck+1,deck+1.12,shadow);
      m.box(s*3.51,1.14,.41,.26,deck+1.12,deck+1.316,0xa09578);
      m.box(s*3.51,1.163,.26,.31,deck+1.316,deck+1.349,0xffefd1);
      sheet(m,s*2,0,2.25,.48,5.72,white,13);
      partition(m,s*2.3,4.72,2.34,.47,deck+.414,deck+.52,wood);
      for(const v of pair)m.box(s*2.3+v*.92,4.72,.117,.376,deck,deck+.411,dark);
    }
  });
}
export function goldLane(m){
  roofline(m);
  portico(m);
  sideWing(m);
  shuttle(m);
  m.box(0,4.71,67.27,54.95,-.76,deck-.108,0xc6bca7);
  m.tread(0,4.71,67.27,54.95,deck);
  for(let i=0;i<20;i++)ballReturn(m,(i-9.5)*bay,i);
  if(!m.near){
    panel(m,0,-22.6,65,deck,6.22,0xd56a2b);
    for(let i=-10;i<=10;i++)sheet(m,i*bay,-9,bay-.19,22,deck+.08,0xd5a06a);
    return;
  }
  // Only the visible flooring reaches the deck. Lowering the backing
  // slab leaves the red gutters hollow along the full eighteen metres.
  m.wall([-33.5,deck,32.19],[33.5,deck,32.19],[-33.5,deck,3.64],
    [33.5,deck,3.64],white,12,96,41);
  for(const s of pair)sheet(m,32.94*s,-9.55,1.18,26.44,deck,0xafa389);
  sheet(m,0,-22.22,65.28,1.32,deck,0x594342);
  for(const s of pair){
    m.box(32.68*s,-9.64,.51,26.59,deck,deck+.121,0xb2a392);
    m.box(33.17*s,-8.84,.35,29.31,deck,deck+1.11,0x8c7055);
    for(let i=-5;i<=2;i++){
      m.box(33.22*s,i*4.03,.43,.27,deck+1.11,6.9,0xab9274);
      m.box(32.96*s,i*4.03,.18,.33,3.28,5.25,0xf3e7d0);
    }
  }
  partition(m,0,-24.58,66.92,3.67,-.64,7.2,0x34272a);
  m.box(0,-22.43,65.57,.128,1.282,1.364,chrome);
  m.box(0,-22.45,66.1,.25,2.41,2.58,steel);
  m.box(0,-21.07,66.5,.23,6.19,7.25,limestone);
  for(let i=0;i<21;i++){
    const x=(i-10)*bay;
    for(const s of pair)lane(m,x+s*pitch/2);
    backdrop(m,x,i);
    score(m,x,i);
  }
  lobby(m);
  counter(m);
}
