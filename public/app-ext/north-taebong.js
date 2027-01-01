// Taebong Pavilion in Haeju. The 9.15 by 4.19 metre spacing and the
// 2.96 metre stele come from the Academy of Korean Studies. The fine
// carving, eaves, ink and weathering are estimates from two views.
import { footprint, workshop } from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';

const {PI,abs,round,min,max,sin,cos,hypot,floor}=Math;
const white=0xffffff,milk=0xe7e6db,cream=0xd8c8a8,base=0x9c9787;
const ox=0x913e2a,red=0x793127,plum=0x522c25,deep=0x3f342d;
const pine=0x53695a,teal=0x49645c,leaf=0x70765a,dye=0x2c4742;
const lead=0x535353,slate=0x393c3c,clay=0x646362,ash=0x88887f;
const sides=[-1,1],columns=[-4.575,-1.593,1.593,4.575],bay=2.095;
const height=170;
const tiles=[5,5,170,53],beam=[185,5,190,37],tablet=[385,5,120,53];
const ends=[185,50,117,29],flower=[312,50,61,53],lotus=[385,66,52,51],mark=[466,65,39,57],heading=[444,65,15,57];
const paving=[5,66,166,34],granite=[185,87,112,45],letters=[307,111,70,54];
const board=[387,129,119,36],timber=[5,108,166,24],rafter=[5,140,166,25],scales=[185,140,112,25];

// All patterns, including the painted beam ends, tile rolls and
// inscription marks, are drawn on one sheet. Leave a bleed at each edge.
function sheet(T){
  const data=new Uint8Array(512*height*4).fill(255);
  const at=(x,y)=>(height-1-y)*2048+x*4;
  const seam=t=>abs(t-round(t));
  function fill([x,y,w,h],sample){
    for(let i=-3;i<w+3;i++)for(let j=-3;j<h+3;j++){
      const u=(i+.5)/w,v=(j+.5)/h,k=at(x+i,y+j);
      const g=((i*729+j*173+i*j*433+1047709)%79-39)*.437;
      const c=sample(u,v,g);
      for(let t=0;t<3;t++)data[k+t]=max(0,min(255,round(c[t])));
    }
  }
  const wash=(c,v)=>c.map(t=>t+v);
  fill(tiles,(u,v,g)=>{
    const t=u*4,s=seam(t),q=v*3+.214*cos(t*2*PI);
    const patina=7*cos(3.41*floor(t+.5)+5*floor(q));
    const shadow=seam(q)<.083?-28:seam(q)<.135?16:0;
    const k=shadow+patina+g-20*cos(PI*q);
    if(s>.126&&s<.189)return wash([49,51,52],g*.69);
    if(s<.156)return wash([126,125,120],k*.72-35*s);
    return wash([103,101,95],k*.73);
  });
  fill(granite,(u,v,g)=>{
    const stain=10*sin(26*u+v)*cos(7*v)+7*cos(61*u+17*v);
    return wash([164,158,145],g*1.24+stain-22*v**4);
  });
  fill(timber,(u,v,g)=>{
    const x=u+.0014*sin(36*v),k=sin(81*x)*7+cos(151*x-2*v)*4+g;
    if(g>14&&v>.697||seam(x*21)<.029&&v>.875)return wash([174,144,105],k);
    return wash([151,63,45],k*.762-13*v*v);
  });
  fill(paving,(u,v,g)=>{
    const t=3*v,s=u*5.51+(floor(t)&1)*.53;
    const r=seam(s),a=seam(t),b=15*sin(71*floor(t)+13*floor(s));
    if(r<.022||a<.021)return wash([105,102,94],g);
    const k=g*.59+b+sin(29*u+6*v)*6+(a<.061||r<.071?12:0);
    return wash([192,183,166],k);
  });
  fill(rafter,(u,v,g)=>{
    const t=6*u,s=seam(t),q=4*v;
    if(s<.105)return wash([82,64,48],g);
    const k=12*cos(t*2*PI)+9*sin(t*65+q)+g*.68;
    return wash([194,184,162],k-37*s+v*13);
  });
  function bloom(x,y,g,grey=false){
    const a=Math.atan2(x,y),r=hypot(x,y),w=cos(a*8);
    const k=g*.71+sin(17*a)*4;
    if(grey){
      const m=r<.184||r<.612+.166*w&&r>.266||r>.837&&r<.971;
      return wash(m?[146,140,129]:[67,63,56],k);
    }
    const c=r<.168?[231,186,125]:r<.351?[126,50,33]:r<.537+.145*w?[194,121,89]:
      r<.661+.145*w?[224,197,152]:r<.89?[84,114,86]:r<1?[160,157,118]:[51,77,67];
    return wash(c,k);
  }
  fill(flower,(u,v,g)=>bloom(u*2-1,v*2-1,g));
  fill(lotus,(u,v,g)=>bloom(u*2-1,v*2-1,g,true));
  for(let i=-2;i<54;i++)for(let j=-2;j<53;j++){
    if(hypot((i-25.5)/25,(j-25)/25)>.984)data[at(lotus[0]+i,lotus[1]+j)+3]=0;
  }
  fill(ends,(u,v,g)=>{
    const a=seam(u*6);
    if(a>.421)return wash([77,64,51],g);
    return bloom(a*2.4,2*v-1,g);
  });
  fill(beam,(u,v,g)=>{
    const a=seam(u),b=seam(v),d=seam(3*u);
    const r=3.81*(a-.128),s=v-.5;
    const m=abs(s)-.087*cos(39*u);
    if(b<.164){
      const t=abs(b-.086);
      return wash(t<.038?[187,142,99]:t<.056?[221,199,164]:[54,89,79],g*.64);
    }
    if(r*r+s*s<.105)return bloom(r*3.2,s*3.2,g);
    const h=seam(a*9+v*.491);
    const c=m>.247?[56,72,61]:m>.214?[198,168,108]:m>.132?[94,131,102]:
      m>.093?[198,184,145]:d<.078?[116,49,41]:h<.12?[134,79,58]:[56,76,72];
    return wash(c,g+6*cos(29*v));
  });
  fill(scales,(u,v,g)=>{
    const x=seam(7*u+floor(v*3)*.5),y=seam(3*v);
    const d=max(.953*x+.539*y,y);
    return wash(d>.47?[62,64,56]:d>.372?[149,141,118]:[102,104,91],g);
  });
  fill(letters,(u,v,g)=>{
    const x=seam(9*u),y=seam(15*v),j=floor(9*u+.5),t=floor(15*v+.5)*23+j*13;
    const ink=u>.061&&u<.919&&v>.063&&v<.923-(j%4)*.126&&x<.339&&y<.382&&
      (x<.066||abs(y-.167)<.058||abs(x-y)<.064+sin(t)*.052);
    return wash(ink?[118,113,92]:[69,73,68],g*.377);
  });
  fill(tablet,(u,v,g)=>wash([238,230,209],g*.434-8*v));
  fill(heading,(u,v,g)=>wash([205,206,194],g*.383));
  fill(mark,(u,v,g)=>wash([199,189,167],g*.741));
  fill(board,(u,v,g)=>{
    // Approximate the line lengths and two ink colours in the photo.
    const i=floor(v*36),j=floor(u*29);
    const right=[.88,.897,.328,.883,.618,.857,.826];
    const row=floor((i-7)/3)-(i>=17?1:0);
    const word=i>=7&&i<30&&i!==16&&i!==17&&(i-7)%3<2&&
      u>.09&&u<right[row]&&seam(29*u+.5)<.401&&(i*7+j*13)%21!==0;
    const seal=i>=30&&i<=32&&u>.552&&u<.918&&seam(21*u+.5)<.398;
    return wash(word||seal?(i<16?[149,65,45]:[47,91,119]):[205,206,194],g*.383);
  });
  signs(data,at);
  const map=new T.DataTexture(data,512,height);
  map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  return map;
}

// The wooden plaque reads right to left. The stone marker has the
// same name vertically in Korean. Stroke paths do not need a font.
function signs(data,at){
  const ink=[48,38,30],cinnabar=[132,56,42],blue=[37,75,94];
  const hand=[
    [[2,2,8,1.5],[2.4,3,7.4,2.8],[1,4.8,9,4.2],[5,.6,4.1,4.3,2.6,5.9,.6,6.9],
      [6.2,4.5,8.4,6.3,9.6,6.4],[5,5.2,5.2,9.5,3.8,9],[2.7,6.2,3.5,6.8],
      [1.3,9,3.8,7.7],[7.6,5.9,6.5,7.1,8.6,8.9]],
    [[1.8,.96,1.8,2.6,8.5,2.1,8.4,.45],[4.9,.2,5,2.4],[4,2.8,2.9,3.85],
      [3.8,3.1,7.2,2.9,6,4,3.7,5,1,5.5],[3.3,3.72,6.7,4.96,9.35,5.27],
      [3.1,6,7,5.8],[3,7.14,7.5,6.9],[1.8,8.3,8.7,7.83],[5.08,5.3,5,9.78]],
    [[1,1,1.5,9.4],[1.3,1.4,4.2,.9,4.17,3.71,1.81,3.87],[1.4,2.67,4.1,2.24],
      [5.65,1.07,8.9,.86,9,9.31,7.7,8.99],[5.72,1.21,5.82,3.7,8.57,3.35],[5.7,2.41,8.49,2.26],
      [4.9,4,3.1,5.1],[4.14,4.52,6.68,4.36,5.8,5.22,2.56,6.7],[3.8,4.98,7.8,6.43],
      [3.83,6.8,4,8.5,6.33,8.04,6.19,6.58,3.91,6.79]]
  ];
  // Conservation marker. The small registration number is vertical.
  for(const [j,n] of [2,1,2].entries()){
    const x=mark[0]+7,y=mark[1]+2+4.6*j;
    stroke(n===1?[[2,3,5,1,5,9]]:[[1,2,4,1,8,1,9,3,1,9,9,9]],x,y,6,3.8,.55,cinnabar);
  }
  for(let j=0;j<4;j++){
    const v=mark[1]+1+j*3.75;
    stroke([[0,3,8,3,8,6,2,6],[4,1,4,9,9,9]],mark[0]+24,v,7,3.32,.45,cinnabar);
  }
  const name=[
    [[5,1,1,1,1,8,5,8],[1,4.5,4.7,4.5],[6.6,.2,6.6,9.1],[9,0,9,9.6],[6.7,4.25,9,4.25]],
    [[2,0,2,3.31,8,3.31,8,0],[2,1.55,8,1.55],[5,4,5,5.45],[.45,5.45,9.55,5.45],
      [2.36,8.04,3.22,6.89,5,6.51,6.8,6.89,7.64,8.04,6.8,9.06,5,9.5,3.22,9.06,2.36,8.04]],
    [[1,.9,5.03,.9,4.67,3.21,3,4.6,1,5.7],[7,0,7,5.9],[7,2.95,9.41,2.95],[1.45,6.95,7,6.95,7,9.74]]
  ];
  function stroke(paths,x,y,w,h,r,col){
    for(const path of paths)for(let i=2;i<path.length;i+=2){
      const a=x+w*path[i-2]/10,b=y+h*path[i-1]/10,dx=x+w*path[i]/10-a,dy=y+h*path[i+1]/10-b;
      const n=Math.ceil(hypot(dx,dy)*2);
      for(let j=0;j<=n;j++){
        const u=a+j*dx/n,v=b+j*dy/n,q=r*(1.2-.371*j/n);
        for(let k=floor(u-q);k<=u+q;k++)for(let m=floor(v-q);m<=v+q;m++){
          if((u-k)**2+(v-m)**2<=q*q)data.set(col,at(k,m));
        }
      }
    }
  }
  for(let j=0;j<3;j++){
    stroke(hand[j],469-j*38,11,31,39,1.41,ink);
    stroke(name[j],mark[0]+9,mark[1]+18+j*13,21,10,.92,cinnabar);
    stroke(name[j],heading[0]+2,heading[1]+3+j*19,11,13,.95,blue);
  }
}

const up=([x,y,z],h)=>[x,y+h,z];
const move=([x,y,z],a,b,c)=>[x+a,y+b,z+c];
function ring(kit,x,z,profiles,n,top,rx=1,rz=1,phase=0){
  const pt=(j,i)=>{
    const [y,r]=profiles[j],a=-i*2*PI/n+phase;
    return [x+r*rx*cos(a),y,z+r*rz*sin(a)];
  };
  const last=profiles.length-1;
  for(let i=0;i<n;i++){
    for(let j=0;j<last;j++){
      const [,,col,map]=profiles[j];
      const art=map===timber?[timber[0]+5+i*14,timber[1]+2,9,timber[3]-4]:
        map===granite?[granite[0]+8+15*i,granite[1]+3,43,granite[3]-6]:
        map===scales?[scales[0]+3+i%4*25,scales[1]+2,26,scales[3]-4]:map;
      kit.face(pt(j,i),pt(j,i+1),pt(j+1,i+1),pt(j+1,i),col,art,.804);
    }
    if(top)kit.face([x,profiles[last][0],z],pt(last,i),pt(last,i+1),null,top);
  }
}
// An extruded section for the roof trim, brace and cut rafter ends.
function rail(kit,l,r,u,v,h,col,art=null,cap=false){
  const point=(p,s)=>move(p,u*s,0,v*s);
  const a=point(l,-1),b=point(r,-1),c=point(r,1),d=point(l,1);
  const A=up(a,-h),B=up(b,-h),C=up(c,-h),D=up(d,-h);
  kit.face(A,B,b,a,col,art,.72);
  kit.face(C,D,d,c,col,art,.72);
  kit.face(a,b,c,d,col);kit.face(A,D,C,B,col,null,.65);
  if(cap){
    kit.face(B,C,c,b,col,art);
    kit.face(A,a,d,D,col,art);
  }
}
function court(kit,block){
  // A thin skirt meets the sloping soil on all four sides.
  const {face,box}=kit;
  box(0,-.169,0,14.35,.307,9.672,base);
  const d=9.67/5;
  for(let j=0;j<5;j++)for(let i=0;i<4;i++){
    const x=3.587*i-7.174,z=j*d-4.835;
    face([x,0,z],[x+3.587,0,z],[x+3.587,0,z+d],[x,0,z+d],white,paving);
  }
  // Ten stone socks with dressed corners under the red wooden shafts.
  for(const x of columns)for(const z of [-bay,bay])pillar(x,z);
  for(const x of [-4.575,4.575])pillar(x,0);
  function pillar(x,z){
    ring(kit,x,z,[[-.043,.391,white,granite],[.889,.366,base],
      [.97,.306]],4,base,1,1,PI/4);
    ring(kit,x,z,[[.946,.225,white,timber],[1.25,.211,white,timber],
      [2.845,.177,0xceafa1,timber],[3.392,.205]],10,null);
    for(const [y,h,r,c] of [[3.07,.081,.214,pine],[3.17,.094,.227,ox],[3.294,.117,.251,dye]])
      box(x,y,z,r*2,h,r*2,c);
    block(x,z,.557,.557,3.57);
  }
  // The forecourt carries two separate markers at the right hand bay.
  box(3.903,.114,3.398,1.61,.224,.41,base);
  box(3.903,.705,3.398,1.439,.968,.158,ash);
  kit.front(3.903,.704,3.481,1.401,.929,white,board);
  for(let i=0;i<3;i++)kit.front(3.903+(i-1)*.089,1.064,3.492,.093,.116,white,
    [heading[0],heading[1]+i*19,15,19]);
  const u=2.589,v=3.728;
  box(u,.438,v,.281,.911,.228,white,granite);
  for(let i=0;i<10;i++){
    const arch=(k,t)=>[u+.141*cos(k*PI/10),.889+.116*sin(k*PI/10),v+t*.114];
    face(arch(i,1),arch(i+1,1),arch(i+1,-1),arch(i,-1),base);
    for(const s of sides)face([u,.889,v+s*.114],arch(i,s),arch(i+1,s),null,0xb7b09d);
  }
  kit.front(u,.454,v+.116,.218,.713,white,mark);
  block(3.903,3.398,1.63,.43,1.202);block(u,v,.312,.252,1.02);
}

// Two tiers of interlocking brackets carry the decorated lintel and
// outer purlins. Each tier projects farther beyond the post below.
function frame(kit){
  const {box,face}=kit;
  function scroll(x,z,a,b){
    const p=(t,y,h)=>[x+t*a-h*b,y,z+t*b+h*a];
    for(let i=0;i<2;i++){
      const d=.274*i,y=3.267+.236*i;
      const l=p(.071,y+.135,0),r=p(d+.616,y+.135,0);
      rail(kit,l,r,.107*b,-.107*a,.17,white,flower,true);
      const root=p(d+.221,y+.018,0),tip=p(d+.538,y-.102,0);
      rail(kit,root,tip,.087*b,-.087*a,.099,ox,null,true);
      // Painted cloud tips turn out just below the second tier.
      // The lip is shared by the two corbels around each joint.
      for(const side of sides){
        const y0=y-.064,u=d+.221;
        const trail=[[0,0],[.131,-.126],[.266,-.209],[.396,-.165],[.444,-.091],
          [.423,.009],[.364,.044],[.337,-.029],[.364,-.074],[.302,-.108],[.211,-.077],[.13,.019]];
        const lacquer=[pine,teal,cream,ox,pine,base,teal,red,milk,leaf,teal,pine];
        const arc=(j,k)=>{
          const [l,h]=trail[j%trail.length];
          return p(u+l,y0+h,(.091+k*.043)*side);
        };
        const hub=p(u+.241,y0-.071,.134*side);
        for(let j=0;j<trail.length;j++){
          face(arc(j,0),arc(j+1,0),arc(j+1,1),arc(j,1),lacquer[j]);
          face(hub,arc(j,1),arc(j+1,1),null,lacquer[(j+4)%lacquer.length]);
        }
      }
      const head=p(d+.528,y+.059,0),curl=p(d+.72,y+.196,0);
      rail(kit,head,curl,.071*b,-.071*a,.142,teal,null,true);
      for(const s of sides){
        const u=d+.467,h=.109*s;
        face(p(u-.124,y-.037,h),p(u+.119,y-.037,h),
          p(u+.119,y+.153,h),p(u-.124,y+.153,h),white,flower);
      }
    }
  }
  for(const x of columns){
    for(const s of sides){
      scroll(x,bay*s,0,s);
      if(abs(x)>4)scroll(x,bay*s,x<0?-1:1,0);
    }
    const top=abs(x)>4?x*.912:x;
    box(x,3.62,0,.291,.243,5.494,white,beam);
    box(x,3.782,0,.341,.103,5.671,dye);
    box(x,4.101,0,.305,.343,5.806,white,beam);
    box(x,4.372,0,.317,.207,4.267,plum);
    for(const s of sides){
      box(top,4.605,s*.989,.258,.734,.23,ox);
      box(top,4.868,s*.989,.41,.156,.373,pine);
    }
    box(top,5.032,0,.272,.19,2.728,white,beam);
    box(top,5.74,0,.23,1.356,.244,ox);
  }
  for(const s of sides){
    scroll(4.575*s,0,s,0);
    for(let i=0;i<3;i++){
      const a=columns[i],b=columns[i+1],x=(a+b)/2,w=b-a;
      box(x,3.299,bay*s,w+.047,.222,.271,white,beam);
      box(x,3.574,bay*s,w+.068,.316,.219,white,beam);
      box(x,3.786,2.426*s,w+.157,.136,.247,ox);
      box(x,3.934,2.704*s,w+.31,.194,.247,white,beam);
      box(x,4.168,2.32*s,w+.439,.242,.292,pine);
      for(const sign of sides){
        const u=x+sign*(w*.5-.176);
        rail(kit,[u,3.22,bay*s],[u-sign*.461,3.402,bay*s],0,.189,.189,white,flower,true);
        kit.front(u,3.3,2.286*s,.254,.243,white,flower);
      }
    }
    for(const t of sides){
      box(4.575*s,3.402,bay*.5*t,.26,.295,bay+.042,white,beam);
      box(4.575*s,3.72,bay*.5*t,.214,.235,bay+.05,pine);
      box(5.114*s,3.929,bay*.5*t,.248,.211,bay+.259,white,beam);
    }
    box(0,4.872,s*1.134,9.97,.263,.257,pine);
  }
  box(0,6.448,0,8.912,.249,.319,deep);
  box(0,6.256,0,8.842,.173,.377,white,beam);
  // Between the brackets the sign hangs slightly forward of the tie.
  box(0,3.416,2.664,1.476,.718,.117,plum);
  box(0,3.416,2.736,1.438,.669,.096,ox);
  kit.front(0,3.416,2.786,1.328,.567,white,tablet);
  for(const s of sides)box(.503*s,3.746,2.651,.061,.227,.048,deep);
}

// Turtle base, inscribed shaft and a lobed dragon cap. The top surface
// of the cap is 2.96 m above the flagstones.
function monument(kit,block){
  const {box,face}=kit;
  const shell=0x777769,dull=0x635f54,cool=0x60625b,light=0xa19b87;
  box(0,.075,0,2.027,.151,1.671,white,granite);
  ring(kit,0,0,[[.117,1,cool],[.153,1.04,shell],[.219,1,dull],
    [.294,1.12,white,scales],[.438,.943,white,scales],[.529,.621]],14,shell,.589,.646);
  for(const s of sides)for(const t of sides){
    ring(kit,.547*s,.391*t,[[.102,.16,dull],[.225,.172,shell],[.278,.114]],7,shell,1,.736);
    for(let i=-1;i<=1;i++)
      box(.701*s,.148,.396*t+.073*i,.147,.084,.049,light);
  }
  // A low snout stretches just past the plinth.
  ring(kit,0,.687,[[.123,.168,dull],[.286,.192,shell],[.453,.157]],9,shell);
  ring(kit,0,.841,[[.292,.181,cool],[.387,.233,shell],[.517,.179,shell],
    [.552,.118]],9,shell,.729,1.161);
  box(0,.377,1.012,.211,.094,.225,dull);
  box(0,.443,1.024,.234,.072,.25,shell);
  for(const s of sides){
    box(s*.133,.474,.861,.075,.07,.09,light);
    box(s*.163,.479,.89,.024,.031,.035,deep);
    box(s*.062,.46,1.152,.029,.021,.014,cool);
  }
  box(0,.535,0,1.173,.134,.637,dull);
  box(0,.636,0,1.081,.131,.576,shell);
  box(0,1.537,0,.913,1.729,.372,cool);
  for(const s of sides){
    kit.front(0,1.531,.189*s,.831,1.579,white,letters);
    box(s*.436,1.522,0,.059,1.681,.402,shell);
  }
  box(0,2.38,0,1.048,.124,.518,shell);
  box(0,2.488,0,1.223,.104,.627,dull);
  for(let j=0;j<5;j++){
    const x=(j-2)*.258,h=2.919-.038*(j-2)**2;
    ring(kit,x,0,[[2.515,.219,dull],[h-.137,.224,shell],
      [h-.064,.192,light],[h,.069]],8,shell,1,1.485);
    for(const s of sides){
      const u=.122,v=.336*s;
      face([x-u,h-.253,v],[x+u,h-.253,v],[x+u,h-.05,v],[x-u,h-.05,v],white,lotus);
    }
  }
  for(const s of sides){
    for(const a of sides){
      // Two heads facing the jewel, repeated on the reverse.
      const x=.261*s;
      ring(kit,x,a*.261,[[2.584,.116,cool],[2.69,.137,shell],
        [2.782,.111,dull],[2.839,.064]],8,shell,1.48,.895);
      box(.129*s,2.671,a*.383,.165,.104,.123,dull);
      box(.177*s,2.705,a*.442,.241,.037,.021,light);
      box(.287*s,2.755,a*.386,.083,.059,.036,light);
      box(.276*s,2.75,a*.407,.032,.034,.021,deep);
      const point=j=>[s*(.324+j*.086),2.789+.041*sin(j*3.29)+j*.037,a*.231];
      for(let j=0;j<3;j++)rail(kit,point(j),point(j+1),0,.036,.076,shell,null,true);
    }
  }
  ring(kit,0,0,[[2.89,.11,shell],[2.96,.044]],9,light);
  // Pegged timber rail with a low runner and narrow vertical openings.
  for(const s of sides){
    for(const h of [.193,1.038]){
      box(0,h,s*1.289,3.136,.076,.072,red);
      box(1.484*s,h,0,.072,.076,2.618,plum);
    }
    for(let i=-8;i<=8;i++)box(i*.164,.636,s*1.289,.038,.865,.048,red);
    for(let i=-7;i<=7;i++)box(s*1.484,.636,i*.157,.043,.874,.039,ox);
    for(const k of sides){
      box(1.484*s,.596,1.289*k,.081,1.174,.084,plum);
      box(1.484*s,1.187,1.289*k,.106,.079,.104,ox);
    }
  }
  block(0,0,3.116,2.668,3.02);
}

// The upper gables have straight verges. At the two hip breaks
// the same parameter traces both roof skins, without a valley seam.
function* roof(kit){
  const {face}=kit;
  const wide=6.385,half=3.966,ridge=4.474,hip=.475,fascia=4.317;
  const crown=(t,q)=>fascia+2.341*(1-t)**1.517+q**6*(.25+.381*t**4);
  const width=t=>ridge+(wide-ridge)*max(0,(t-hip)/(1-hip));
  // The exposed lower course has individual tile mouths and rafters.
  function cover(at,side,s){
    const n=side?8:12,m=side?4:8;
    const t0=side?hip:0;
    const stage=j=>side?hip+(1-hip)*j/m:j<=4?hip*j/4:hip+(1-hip)*(j-4)/4;
    const pt=(i,j)=>at(i*2/n-1,stage(j));
    for(let i=0;i<n;i++){
      for(let j=0;j<m;j++){
        const a=pt(i,j+1),b=pt(i+1,j+1),c=pt(i+1,j),d=pt(i,j);
        face(a,b,c,d,white,tiles,.904);
        face(up(a,-.161),up(b,-.161),up(c,-.161),up(d,-.161),white,rafter,.68);
      }
      const u=side? .132*s:0,v=side?0:.132*s;
      const a=pt(i,m),b=pt(i+1,m);
      rail(kit,up(a,-.056),up(b,-.056),u,v,.231,white,ends,true);
      const lower=q=>move(q,-u*2.226,-.275,-v*2.226);
      rail(kit,lower(a),lower(b),u,v,.18,white,beam);
      const near=at(i*2/n-1,t0);
      if(!side)rail(kit,near,pt(i+1,0),0,.201,.256,teal);
    }
    const times=side?[1,.817,.607,hip]:[1,.859,.669,hip,.274,.103];
    const count=side?28:46;
    const u=side?0:.076,v=side? .076:0;
    for(let k=0;k<count;k++){
      const q=(k+.5)*2/count-1;
      const pad=t=>at(q,t);
      for(let j=1;j<times.length;j++){
        const a=pad(times[j-1]),b=pad(times[j]);
        const r=up(a,.089),t=up(b,.089);
        for(const sign of sides)face(move(a,u*sign,-.009,v*sign),move(b,u*sign,-.009,v*sign),t,r,
          (j+2*k)%4===0?ash:clay,null,.757);
      }
      const lip=pad(1);
      const cap=(x,y)=>move(lip,side? .144*s:x,y,side?x:.144*s);
      face(cap(-.103,-.096),cap(.103,-.096),cap(.103,.094),cap(-.103,.094),white,lotus);
      for(const sign of sides){
        const a=move(lip,sign*u,-.029,sign*v),b=cap(.101*sign,-.029),c=cap(0,.09);
        face(a,b,c,null,ash);
        face(a,c,up(lip,.089),null,ash);
      }
      const tail=move(lip,side?-.111*s:0,-.176,side?0:-.111*s);
      rail(kit,up(pad(.679),-.157),tail,u,v,.136,cream,null,true);
    }
  }
  for(const s of sides){
    const front=(q,t)=>[q*width(t),crown(t,q),s*half*t];
    cover(front,false,s);
    for(const sign of sides){
      for(let j=0;j<12;j++){
        const hipPoint=k=>{
          const t=k<5?hip*k/5:hip+(1-hip)*(k-5)/7;
          return up(front(sign,t),.146+.119*(k/12)**5);
        };
        const a=hipPoint(j),b=hipPoint(j+1),u=.119*sign,v=j>=5?-.112*s:0;
        rail(kit,a,b,u,v,.236,milk,null,j===11);
        rail(kit,up(a,.05),up(b,.05),u*.657,v*.657,.066,ash,null,j===11);
      }
    }
    yield;
  }
  for(const s of sides){
    const end=(q,t)=>{
      const r=(t-hip)/(1-hip);
      return [width(t)*s,crown(t,1)-(.217+.364*r)*(1-q*q),half*t*q];
    };
    cover(end,true,s);
    // The end gable and the stacked trim immediately below the white ridge.
    for(let j=0;j<8;j++){
      const edge=(i,t)=>{
        const q=i/4-1;
        const p=end(q,hip),a=crown(hip*abs(q),1);
        return move(p,-s*.023,t*(a-p[1]),0);
      };
      const a=edge(j,0),b=edge(j+1,0),c=edge(j+1,1),d=edge(j,1);
      if(j===0)face(a,b,c,null,ox);
      else if(j===7)face(a,b,d,null,ox);
      else face(a,b,c,d,white,timber);
      rail(kit,d,c,s*.161,0,.218,white,beam,j===0||j===7);
      rail(kit,up(a,.021),up(b,.021),s*.135,0,.221,pine);
    }
    for(const t of sides){
      const x=s*ridge;
      rail(kit,[x,6.756,0],[x,5.486,t*1.561],.111,0,.194,cream,null,true);
    }
    yield;
  }
  for(let i=0;i<24;i++){
    const peak=j=>{
      const q=j/12-1;
      return [q*(ridge+.275),crown(0,q)+.285+.15*q**12,0];
    };
    const a=peak(i),b=peak(i+1),cap=i===0||i===23;
    rail(kit,a,b,0,.237,.395,milk,null,cap);
    rail(kit,up(a,.103),up(b,.103),0,.118,.121,ash,null,cap);
  }
}

export function createScenery({T,scene,sites:[site],collider}){
  const {x,z,y,angle}=site;
  const a=angle*PI/180,c=cos(a),s=sin(a),bounds=[];
  let gone=false,mesh;
  const surface=footprint(site,7.175,-4.836,4.836,.171);
  surface.floor=(a,b)=>{
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    if(mesh&&abs(u)<=7.175&&abs(v)<=4.836)return y;
  };
  function block(u,v,w,d,h){
    bounds.push(footprint({x:x+u*c-v*s,z:z+u*s+v*c,y,angle},w/2,-d/2,d/2,h));
  }
  function* build(){
    const kit=workshop(T,height,[381,160,0,0]);
    kit.place(0,0,0,angle);
    court(kit,block);yield;
    frame(kit);yield;
    monument(kit,block);yield;
    yield* roof(kit);
    const model=yield* parkMesh(T,kit.finish());
    mesh=model.mesh;
    mesh.material.map=sheet(T);mesh.material.alphaTest=.394;
    mesh.name='KP Taebong Pavilion';
    mesh.position.set(x,y,z);
    mesh.castShadow=true;mesh.receiveShadow=true;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const job=build();
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,surface,dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    globalThis.__koopRest?.discard(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
