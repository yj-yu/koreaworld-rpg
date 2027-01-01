// Kaesong. The public halls are modelled as architectural exhibits.
// Their plazas, landscaping and blue conference facades are illustrative.
// The mountain court at Anhwa follows the restored halls in the local guide.
import {PI, DEG, TAU, sin, cos, TEX, tint, mix} from './model-kit.mjs';

const signs=[-1,1], stone=0xb3aa9d, granite=0xcac4b8, ivory=0xe5e0d4;
const walnut=0x452d23, umber=0x57352a, bronze=0xa3703e, dark=0x312826;
const grey=0x858177, red=0x873e30, jade=0x335e50, fir=0x345533;
const art={
  title:[4,4,127,38], signing:[133,3,252,19], talks:[133,22,252,38],
  window:[4,43,37,99], blueDoor:[42,43,58,76], blue:[62,43,76,77],
  blueGlass:[42,81,62,99], grille:[66,81,76,99], pebbles:[80,43,126,99],
  upper:[131,43,176,99], lattice:[181,43,214,99], wing:[219,43,252,99],
  fleck:[4,104,67,154], tin:[72,104,130,154], shrine:[135,104,190,154],
  under:[120,195,174,218], votive:[195,104,252,154], date:[4,159,74,190], years:[80,159,136,190],
  daeung:[141,159,252,190], lotus:[4,195,115,218], rafters:[120,195,252,218],
  obaek:[4,223,108,252], sash:[113,223,180,252], leaves:[185,223,252,252]
};
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
function patch(m,a,b,c,d,key,color=0xffffff) {
  const [x,y,u,v]=art[key];
  m.face(a,b,c,d,color,TEX.clock,[uv(x,v),uv(u,v),uv(u,y),uv(x,y)]);
}
function panel(m,x,z,w,y,h,key,color) {
  const l=x-w/2,r=x+w/2;
  patch(m,[l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],key,color);
}
function strip(m,x,z,w,y,h,key,unit,color) {
  const n=Math.max(1,Math.round(w/unit));
  for(let i=0;i<n;i++)panel(m,x+w*((i+.5)/n-.5),z,w/n,y,h,key,color);
}
function sides(m,w,d,f) {
  for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>f(j%2?d:w,(j%2?w:d)/2,j));
}
function solid(m,x,z,w,d,y,t,col,tex=0) {
  m.box(x,z,w,d,y,t,col,m.near?tex:0,1.07,.48);
  m.rect(x,z,w,d,t);
}
function post(m,x,z,w,d,b,t,col) {
  m.ring(x,z,w/Math.SQRT2,d/Math.SQRT2,b,w/Math.SQRT2,d/Math.SQRT2,t,col,4,null,PI/4);
}
function flat(m,x,z,w,d,y,col,tex=0,bay=.92) {
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  m.wall([l,y,b],[r,y,b],[l,y,a],[r,y,a],col,m.near?tex:0,w/bay,d/bay);
}
function slab(m,x,z,w,d,y,b,col=granite,tex=0,unit=.94) {
  m.box(x,z,w,d,b,y,stone,m.near?TEX.stone:0,1.13,.45,col);
  m.tread(x,z,w,d,y);
  if(m.near&&tex)flat(m,x,z,w,d,y+.022,col,tex,unit);
}
// First edge is at the top landing. Treads and side cheeks share this profile.
function flight(m,x,z,w,y,t,n,run,col=granite) {
  const l=x-w/2,r=x+w/2,a=z+n*run;
  if(!m.near) {
    m.face([l,y,a],[r,y,a],[r,t,z],[l,t,z],col);
    for(const u of [l,r])m.tri([u,y,a],[u,y,z],[u,t,z],stone);
    return;
  }
  for(let i=0;i<n;i++) {
    const b=t-(i+1)*(t-y)/n,c=t-i*(t-y)/n,v=z+i*run;
    slab(m,x,v+run/2,w,run,c,y-.22,tint(col,i%2?.96:1));
    strip(m,x,v+run+.022,w,b+.016,c-b-.032,'fleck',1.32,0xd5d2ce);
    flat(m,x,v+run-.043,w,.057,c+.021,tint(col,1.07));
    for(let j=0;j<Math.floor(w/1.8);j++)
      flat(m,x-w/2+.59+1.8*j+(i%2)*.69,v+run*.46,.022,run*.85,c+.024,grey);
  }
}
function cheek(m,x,z,w,y,t,d,h=.33) {
  const a=x-w/2,b=x+w/2,u=z+d;
  const lo=y-.47;
  for(const q of [a,b])m.face([q,lo,z],[q,lo,u],[q,y+h,u],[q,t+h,z],stone);
  m.face([a,lo,u],[b,lo,u],[b,y+h,u],[a,y+h,u],stone);
  m.face([a,lo,z],[b,lo,z],[b,t+h,z],[a,t+h,z],stone);
  m.face([a,t+h,z],[b,t+h,z],[b,y+h,u],[a,y+h,u],granite);
  if(m.near) {
    const count=Math.ceil(d/1.34);
    for(let j=0;j<count;j++) {
      const l=j/count,r=(j+1)/count-.005;
      const p=(dx,v)=>[x+dx,t+(y-t)*v+h+.026,z+d*v];
      patch(m,p(-w/2,r),p(w/2,r),p(w/2,l),p(-w/2,l),'fleck');
    }
  }
  m.rect(x,z+d/2,w,d,t+h+.04);
}
function crown(m,x,z,y,rx,rz,h,col,leaf=false) {
  const n=m.near?(leaf?9:7):4,base=.86;
  const p=(i,r,b)=>[x+rx*r*cos(TAU*i/n),y+h*b,z+rz*r*sin(TAU*i/n)];
  for(let i=0;i<n;i++) {
    const a=p(i,base,.025),b=p(i+1,base,.025),d=p(i,.992,.395),c=p(i+1,.992,.395);
    if(m.near&&leaf) {
      const q=p(i,.825,.707),r=p(i+1,.825,.707),s=p(i,.471,.902),t=p(i+1,.471,.902);
      patch(m,a,b,c,d,'leaves',tint(0xdadfcd,.94+.054*sin(x+i)));
      patch(m,d,c,r,q,'leaves',0xe8eccf);
      patch(m,q,r,t,s,'leaves',0xfffce2);
      m.tri(s,t,[x,y+h,z],tint(col,1.19+.047*cos(i*2+x)));
    }else {
      m.face(a,b,c,d,tint(col,.84+.061*sin(x+z+i)));
      if(m.near) {
        const q=p(i,.69,.765),r=p(i+1,.69,.765);
        m.face(d,c,r,q,tint(col,1.1+.07*cos(x-i)));
        m.tri(q,r,[x,y+h,z],tint(col,1.23));
        m.tri(a,b,[x,y-.115*h,z],tint(col,.73));
      }else m.tri(d,c,[x,y+h,z],col);
    }
  }
}
function hedge(m,x,z,y,w,h,d=w) {
  crown(m,x,z,y-.07,w/2,d/2,h+.08,0x436131,true);
  if(h>.55)m.rect(x,z,w*.73,d*.73,y+h);
}
function tree(m,x,z,y,h,w,conifer=false) {
  const r=h*.024;
  m.disc(x,z,r,y-.61,y+.76*h,0x564739,m.near?7:4);
  m.rect(x,z,2*r,2*r,y+.76*h);
  if(!m.near) {
    crown(m,x,z,y+h*.42,w/2,w*.47,h*.58,fir);
    return;
  }
  const n=conifer?7:5;
  for(let i=0;i<n;i++) {
    const a=i*2.4+x,b=y+h*(.41+.39*i/n),dx=cos(a),dz=sin(a);
    const k=conifer?1-.58*i/n:1-.16*i/n;
    const u=x+dx*w*.29*k,v=z+dz*w*.29*k;
    m.beam([x,b-.16*h,z],[u,b+.08*h,v],.12*k+.08,walnut,5);
    crown(m,u,v,b,w*.28*k,w*.24*k,h*(conifer?.14:.3),
      tint(conifer?0x345137:0x48643b,.95+.1*cos(i+z)));
  }
  crown(m,x,z,y+h*.735,w*.27,w*.27,h*.27,conifer?0x3e603c:0x547041);
}
function globe(m,x,z,y) {
  if(!m.near)return;
  m.disc(x,z,.102,y-.3,y+.17,grey,7);
  m.disc(x,z,.049,y+.12,y+1.92,0x393936,6);
  m.ring(x,z,.075,.075,y+1.8,.128,.128,y+1.94,0x4c493d,7,null);
  m.ring(x,z,.106,.106,y+1.94,.178,.178,y+2.055,ivory,8,null);
  m.ring(x,z,.178,.178,y+2.055,.111,.111,y+2.21,0xf6f5e9,8,0xf7f7e9);
  m.rect(x,z,.18,.18,y+2.21);
}


// The later glazed upper storey is set back behind the two older galleries.
function hallBay(m,x,z,y,w,h,door=false,light=false) {
  const frame=0x7b766f;
  if(!m.near) {
    panel(m,x,z+.04,w,y,h,'window',0xe0e1df);
    return;
  }
  m.box(x,z+.052,w+.18,.103,y-.08,y+h+.082,frame);
  panel(m,x,z+.156,w,y,h,'window',door?0xc3c6c4:0xf6f7f5);
  m.box(x,z+.169,w+.32,.28,y-.102,y-.031,tint(stone,1.05));
  for(const s of signs) {
    m.box(x+s*(w/2+.016),z+.184,.059,.072,y-.04,y+h+.05,0x4a423d);
    if(door) {
      const u=x+.136*s;
      m.box(u,z+.18,.044,.072,y+.81,y+1.37,0xb99b6f);
      m.box(x+s*w*.247,z+.185,w*.48,.04,y+.025,y+.18,0x645c50);
    }
  }
  if(light){
    const u=x+w/2+.45;
    m.box(u,z+.125,.175,.224,y+.85,y+1.7,0x756f62);
    m.box(u,z+.202,.126,.135,y+.91,y+1.64,0xe8e2c7);
  }
}
function fascia(m,x,z,w,d,y,h,col,metal=false) {
  m.box(x,z,w,d,y,y+h,col);
  if(!m.near)return;
  m.frame(x,z,0,()=>sides(m,w,d,(length,a)=>{
    const n=Math.round(length/(metal?2.7:1.72));
    for(let i=0;i<n;i++){
      const u=length*((i+.5)/n-.5),size=length/n;
      if(metal) {
        for(let j=0;j<5;j++){
          const lo=y+.022+h*j/5,hi=y+h*(j+1)/5;
          const p=(s,t)=>[u+s*(size/2-.013),t,a+.047];
          m.face(p(-1,lo),p(1,lo),p(1,hi),p(-1,hi),0xe5e1d7);
        }
      }else panel(m,u,a+.028,size-.017,y+.03,h-.06,'fleck',tint(0xf4f3ef,.975+.025*cos(u)));
    }
    m.box(0,a+.055,length+.12,.15,y+h-.07,y+h+.031,0xe1ddd4);
  }));
}
function panmunBlock(m) {
  const y=3.6,mid=y+4.18,top=y+8.62;
  const w=37.62,front=10.77,rear=-9.45,d=front-rear;
  const z=(front+rear)/2;
  // Two flights run up to the full-width terrace behind the outer columns.
  slab(m,0,2.4,38.46,24.6,y,-.87,0xc5bfb2,TEX.paving,1.17);
  solid(m,0,z,w,d,y-.17,top,0xbebbb3,m.near?TEX.stone:0);
  m.box(0,z,w+.24,d+.24,y+.04,y+.46,0x9c988e);
  m.frame(0,z,0,()=>sides(m,w,d,(length,a,j)=>{
    const n=j%2?8:15,bay=length/n;
    for(let i=0;i<n;i++) {
      const k=i-(n-1)/2,x=k*bay,door=!j&&Math.abs(k)<=1;
      hallBay(m,x,a,y+(door?.135:.71),door?1.73:1.38,door?2.74:2.18,door,door);
      hallBay(m,x,a,mid+.47,1.39,2.65,false,!j&&Math.abs(k)<2);
      if(m.near) {
        const u=x-bay*.5;
        post(m,u,a+.135,.19,.31,mid+.06,top-.35,0xcfcac0);
        m.box(u,a+.205,.39,.36,top-.55,top-.31,granite);
      }
    }
    if(!j) {
      m.box(0,a+.24,2.18,.25,mid+2.64,mid+3.71,dark);
      panel(m,0,a+.384,2.12,mid+2.675,.995,'title');
    }
  }));
  for(const s of signs)for(const k of [1.5,2.5,3.5,4.5,6.5,7.5]){
    const x=s*k*w/15;
    solid(m,x,13.26,.54,.65,y-.1,mid-.36,0xd2cfc4,TEX.stone);
    if(m.near) {
      m.box(x,13.26,.698,.81,y,y+.22,stone);
      m.box(x,13.26,.85,.87,mid-.94,mid-.61,granite);
      panel(m,x,13.62,.46,y+.32,2.83,'fleck',0xffffff);
    }
  }
  fascia(m,0,1.99,39.21,24.34,mid-.73,.55,0xb5b0a8);
  fascia(m,0,13.94,39.23,.47,mid-.18,.82,0xb5b0a8);
  fascia(m,0,14.13,10.52,.45,mid-.16,.81,0xb5b0a8);
  fascia(m,0,1.93,40.15,25.22,top-.42,.45,0xaaaba4);
  fascia(m,0,1.93,40.18,25.24,top+.03,1.16,0xb8b4ad);
  if(m.near) {
    for(const [z,w,y]of [[14.13,39.24,mid+.64],[14.51,40.04,top+1.18]]) {
      m.box(0,z,w,.073,y+.145,y+.224,0x96958d);
      for(let i=0;i<23;i++)
        m.box(w*(i/22-.5),z,.064,.065,y,y+.15,0x666864);
    }
  }
  m.box(.36,4.25,23.68,14.82,top+.04,top+4.78,0x414343);
  m.frame(.36,4.25,0,()=>sides(m,23.68,14.82,(length,a)=>{
    strip(m,0,a+.04,length,top+1,3.5,'upper',2.36);
    if(!m.near)return;
    const n=Math.round(length/2.36);
    for(let i=0;i<=n;i++){
      const x=length*(i/n-.5);
      post(m,x,a+.076,.119,.135,top+.82,top+4.69,0x312f2c);
    }
    m.box(0,a+.097,length,.119,top+3.7,top+3.826,0x313230);
  }));
  fascia(m,.36,4.25,27.53,16.31,top+4.56,.98,0xc1bfb5,true);
  fascia(m,.36,12.42,8.51,.34,top+4.33,1.19,0xc5c6bf,true);
  // The lower return follows the shorter east side of the mapped outline.
  const u=22.82,v=-.98;
  solid(m,u,v,8.06,17.37,-.79,y+6.72,0xbdb9af,TEX.stone);
  m.box(u,v,8.37,17.61,y+6.72,y+7.26,0xc9c6bf);
  m.frame(u,v,0,()=>sides(m,8.06,17.37,(length,a,j)=>{
    if(j===3)return;
    const n=j%2?5:2;
    for(let i=0;i<n;i++)for(const b of [y+.41,y+3.82])
      hallBay(m,length*((i+.5)/n-.5),a,b,1.57,2.24);
  }));
}
function terrace(m) {
  const low=.16,landing=2.59,high=3.6,upper=14.7,upperFoot=16.86;
  const start=17.92,end=23.38;
  flight(m,0,upper,13.3,landing,high,6,.36);
  slab(m,0,(upperFoot+start)/2,15.22,start-upperFoot,landing,-.65,granite,TEX.paving);
  flight(m,0,start,14.86,low,landing,14,.39);
  for(const sign of signs) {
    const x=sign*7.23;
    solid(m,x,15.79,1.15,2.16,-.42,high+.29,0xbdb7ab,TEX.stone);
    m.box(x,15.79,1.25,2.21,high+.29,high+.42,granite);
    m.box(x,16.29,1.45,1.36,high+.38,high+.86,0xaca99d);
    hedge(m,x,16.3,high+.79,1.53,1.17);
    cheek(m,sign*7.65,start,.45,low,landing,end-start,.38);
    solid(m,sign*7.67,end,.61,.69,-.16,.73,stone,TEX.stone);
    m.box(sign*7.67,end,.64,.73,.73,.8,granite);
    // Raised green shoulders flank the stone stair. The slope under each
    // clipping hedge is a separate plane from the walkable landing.
    const a=sign*7.86,b=sign*18.78,lo=14.69,far=24.03;
    const turf=0x7c894c;
    m.face([a,.32,far],[b,.32,far],[b,high+.04,lo],[a,high+.04,lo],turf);
    for(const u of [a,b])m.face([u,-.81,lo],[u,-.81,far],[u,.32,far],[u,high+.04,lo],stone,TEX.stone);
    m.face([a,-.81,far],[b,-.81,far],[b,.32,far],[a,.32,far],stone);
    m.rect((a+b)/2,(lo+far)/2,Math.abs(a-b),far-lo,high+.04);
    for(const [x,z,w,h]of [[9.25,21.8,1.49,1.11],[12.73,21.26,2.05,1.19],
      [11.32,19.79,2.31,1.77],[15.65,18.59,3.99,2.42],[16.15,21.33,1.67,1.32],
      [14.28,15.39,4.19,3.11],[17.49,16.66,2.93,2.46]]) {
      const y=.32+(far-z)*(high-.26)/(far-lo);
      hedge(m,x*sign,z,y-.12,w,h);
    }
    if(m.near) {
      for(let i=0;i<12;i++)crown(m,sign*(8.58+i*.85),18.54,1.99,.68,.86,.64,0x668943,true);
      globe(m,sign*10.43,22.32,.51);
    }
    tree(m,sign*18.9,20.48,.4,7.62,5.26,true);
    tree(m,sign*22.1,14.76,1.76,8.57,6.21);
  }
  solid(m,0,22.41,2.47,2.32,-.25,1.24,stone,TEX.stone);
  m.box(0,22.41,2.59,2.43,1.24,1.37,granite);
  hedge(m,-.31,22.17,1.27,2.49,1.71);
  hedge(m,.76,22.5,1.21,1.56,.93);
}


// A small gable and a standing-seam roof. The public blue row uses a
// compressed, regular arrangement in front of the exhibition terrace.
function pitched(m,w,d,y,rise,col,tile,spacing) {
  const dx=w/2,dz=d/2;
  for(const s of signs) {
    const a=[s*dx,y,dz],b=[s*dx,y,-dz],c=[0,y+rise,-dz],e=[0,y+rise,dz];
    m.face(a,b,c,e,col);
    if(m.near) {
      const n=Math.max(1,Math.round(d/spacing));
      for(let j=0;j<n;j++){
        const t=j/n,p=(point)=>[point[0],point[1]+.03,point[2]];
        const l=p(mix(a,b,t)),r=p(mix(e,c,t)),u=p(mix(a,b,t+1/n)),v=p(mix(e,c,t+1/n));
        patch(m,l,u,v,r,tile,tile==='blue'?0xf7ffff:0xf4e7db);
      }
      for(let j=0;j<=n*4;j++){
        const z=-dz+d*j/(4*n),colour=tint(col,.91);
        if(tile!=='blue'){
          m.beam([0,y+rise+.05,z],[s*dx,y+.05,z],.068,colour);
          continue;
        }
        // A pressed seam has two slopes. The sheet below it already
        // closes the underside, and both ends meet the folded flashing.
        for(const side of signs){
          const v=z+.034*side;
          m.face([0,y+rise+.092,z],[s*dx,y+.092,z],
            [s*dx,y+.027,v],[0,y+rise+.027,v],side<0?colour:col);
        }
      }
    }
    for(const h of signs)
      m.beam([s*dx,y-.026,h*dz],[0,y+rise-.026,h*dz],.157,tint(col,1.07));
    if(tile!=='blue'||m.near)m.box(s*dx,0,.117,d+.075,y-.097,y+.05,tint(col,1.08));
    else {
      const u=s*(dx+.058),v=dz+.037,c=tint(col,1.08);
      m.face([u,y-.097,v],[u,y-.097,-v],[u,y+.05,-v],[u,y+.05,v],c);
      m.face([u,y+.05,v],[u,y+.05,-v],[u-s*.117,y+.05,-v],[u-s*.117,y+.05,v],c);
    }
  }
  m.box(0,0,.18,d+.25,y+rise-.061,y+rise+.097,col);
}
// The narrow window band sits high on the long walls. The silver reveals
// recess the dark pane. Their count and depth are illustrative.
function blueWindows(m,a,shade){
  const metal=tint(0xbac8d0,shade),blue=tint(0x4a88b4,shade);
  if(m.near){
    m.box(0,a+.077,13.41,.105,.499,.557,blue);
    m.box(0,a+.091,13.43,.167,1.542,1.585,tint(0x6caddb,shade));
    m.box(0,a+.083,13.47,.153,2.307,2.396,tint(0x4376a4,shade));
  }
  for(let j=0;j<10;j++){
    const u=(j-4.5)*1.26,z=a+(m.near?.086:.049);
    panel(m,u,z,1.014,1.607,.695,'blueGlass',tint(0xf5fcff,shade));
    if(!m.near)continue;
    const corners=(w,l,t,v)=>[[u-w,l,v],[u+w,l,v],[u+w,t,v],[u-w,t,v]];
    const outer=corners(.581,1.566,2.34,a+.144),inner=corners(.502,1.618,2.29,z);
    const back=corners(.581,1.566,2.34,a+.026);
    for(let k=0;k<4;k++){
      const n=(k+1)%4;
      m.face(outer[k],outer[n],inner[n],inner[k],k===2?0x788896:metal);
      if(k%2)m.face(back[k],back[n],outer[n],outer[k],0x7994a6);
    }
  }
}

function blueRoom(m,x,z,shade) {
  const base=.16,top=2.98,w=5.54,d=13.44;
  m.frame(x,z,0,()=>{
    const shell=tint(0x659ec8,shade),trim=tint(0x467ea6,shade);
    solid(m,0,0,w,d,base-.22,top,shell);
    m.box(0,0,w+.13,d+.14,base-.15,base+.35,0xcac7bf);
    sides(m,w,d,(length,a,j)=>{
      if(m.near)strip(m,0,a+.03,length,base+.35,top-base-.35,'blue',.93,tint(0xffffff,shade));
      if(j%2)return blueWindows(m,a,shade);
      m.tri([-w/2,top,a],[w/2,top,a],[0,top+.79,a],tint(shell,1.06));
      m.box(0,a+.093,1.85,.17,base+.16,base+2.46,trim);
      for(const s of signs){
        panel(m,.425*s,a+.202,.85,base+.186,2.16,'blueDoor');
        if(m.near) {
          m.box(s*.128,a+.25,.05,.083,1.05,1.42,0xa8a59b);
          post(m,s*.98,a+.51,.096,.14,base+.12,2.53,trim);
        }
      }
      solid(m,0,a+.29,2.16,.56,base-.18,base+.17,grey);
      m.box(0,a+.49,2.32,.95,2.4,2.54,shell);
      m.tri([-1.21,2.49,a+.97],[1.21,2.49,a+.97],[0,2.89,a+.97],shell);
      m.frame(0,a+.56,0,()=>pitched(m,2.53,1.13,2.48,.438,0x70a9d0,'blue',1.2));
    });
    pitched(m,6.13,14.21,top-.024,.897,tint(shell,1.1),'blue',2.4);
  });
}

// Gravel toward the south, compacted earth to the north. The low
// threshold crosses the long drains at the feet of the huts.
function court(m,x){
  const ground=.18;
  function pad(u,v,w,d,key,width,height,tone){
    if(!m.near){
      flat(m,u,v,w,d,ground,key==='pebbles'?0x756d64:0xcab18e);
      return;
    }
    const cols=Math.ceil(w/width),rows=Math.ceil(d/height);
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const l=u+w*(i/cols-.5),r=l+w/cols,b=v+d*(.5-j/rows),a=b-d/rows;
      const points=[[l,ground,b],[r,ground,b],[r,ground,a],[l,ground,a]];
      if((i+j)%2)points.push(...points.splice(0,2));
      patch(m,...points,key,tint(tone,.982+.018*cos(2.1*i+4.2*j)));
    }
  }
  pad(x,43.46,4.92,6.5,'pebbles',.83,.94,0xfffffa);
  pad(x,36.54,3.49,6.5,'fleck',1.19,1.43,0xffe2bd);
  for(const side of signs){
    pad(x+side*2.101,36.54,.719,6.5,'pebbles',.82,.94,0xf5efdf);
    const u=x+1.853*side;
    flat(m,u,40,.319,13.45,.197,0x797a74);
    if(!m.near)continue;
    for(let j=0;j<28;j++){
      const a=33.28+.48*j,b=a+.48;
      patch(m,[u-.117,.216,b],[u+.117,.216,b],[u+.117,.216,a],[u-.117,.216,a],'grille');
    }
  }
  m.box(x,40,4.91,.43,.137,.217,0x888377,0,1,1,0xb0a896);
  m.tread(x,40,4.91,.43,.23);
  if(!m.near)return;
  for(let j=0;j<4;j++){
    const l=x-2.455+1.2275*j,r=l+1.2275;
    patch(m,[l,.239,40.211],[r,.239,40.211],[r,.239,39.789],[l,.239,39.789],
      'fleck',j%2?0xf3efdf:0xe4ded5);
    if(j)flat(m,l,40,.023,.399,.257,0x837e72);
  }
  // Shallow stones scattered over the lip share the walking surface.
  for(let j=0;j<26;j++){
    const u=x+1.524*sin(7.21*j+.3),v=40.107+.092*cos(2.07*j);
    const w=.019+.01*cos(7*j);
    m.tri([u-w,.237,v+.017],[u+w,.237,v+.013],[u,.263,v-.017],j%3?grey:walnut);
  }
}
export function panmungak(m) {
  m.frame(-2.7,0,0,()=>{
    panmunBlock(m);
    terrace(m);
    slab(m,0,26.94,37.64,7.28,.16,-.67,0xc9c1b3,TEX.paving,1.18);
    slab(m,0,39.99,28.27,18.82,.16,-.84,0xb2a796);
    if(m.near)for(const z of [31.93,48.06])flat(m,0,z,28.27,2.65,.18,0xb2a796,TEX.paving,1.21);
    for(const j of [-1,0,1])blueRoom(m,j*10.57,40,.98-.024*j);
    for(const s of signs)court(m,s*5.285);
    if(m.near) {
      for(const s of signs) {
        flat(m,s*7.66,26.97,.117,6.93,.208,stone);
        flat(m,s*14.22,26.97,.121,6.93,.208,stone);
      }
    }
  });
}


// White plaster, exposed dark posts and folded metal roofs of the old
// signing hall. The dove is a small original low relief above the porch.
function dove(m,z,y,r) {
  const center=[0,.06];
  const outline=[[-.16,.15],[-.47,.56],[-1.07,.67],[-.82,.43],[-.46,.29],
    [-.93,.34],[-.71,.14],[-.32,.049],[-.64,.03],[-.46,-.11],
    [-.21,-.14],[-.01,-.32],[.35,-.53],[.64,-.51],[.33,-.18],
    [.48,-.12],[.81,-.16],[.64,.06],[.84,.19],[.92,.46],[.58,.3],[.2,.21],
    [.12,.37],[.14,.57],[.05,.67],[-.12,.64],[-.27,.55],[-.115,.49]];
  for(let i=0;i<outline.length;i++) {
    const a=outline[i],b=outline[(i+1)%outline.length];
    const point=([u,v],off)=>[r*u,y+v*r,z+off];
    m.tri(point(center,.107),point(a,.05),point(b,.05),i%2?0xe6ede7:0xf6f1e2);
    if(m.near)m.face(point(a,.05),point(b,.05),point(b,-.033),point(a,-.033),0x719aa3);
  }
}
function sheetRoof(m,w,d,y,h,gable=true,beak=false) {
  const a=w/2,b=d/2;
  const inset=gable?Math.min(2.71,a*.39):Math.min(a*.78,b*.55);
  const k=gable?a-inset:0,v=b-inset,lo=gable?y+h*inset/a:y+h,hi=y+h;
  const roof=0xbab9af,cap=0xd9d6ca;
  function plane(A,B,C,D,n) {
    m.face(A,B,C,D,roof);
    if(!m.near)return;
    for(let i=0;i<n;i++) {
      const raised=(a,b,j)=>{
        const u=mix(a,b,j/n);u[1]+=.039;return u;
      };
      patch(m,raised(A,B,i),raised(A,B,i+1),raised(D,C,i+1),raised(D,C,i),'tin',0xfffcf6);
    }
  }
  const lower=(x,z)=>[x*a,y+(!gable?.035:.176),z*b];
  const inner=(x,z)=>[x*k,lo,z*v];
  for(const s of signs) {
    const A=lower(-1,s),B=lower(1,s),L=inner(-1,s),R=inner(1,s);
    if(gable) {
      plane(A,B,R,L,Math.ceil(w/2.44));
      m.tri(L,R,[0,hi,s*v],0xc1beb1);
      if(beak&&s===1)dove(m,v+.046,lo+(hi-lo)*.41,Math.min(1,h*.232));
      for(const e of [L,R])m.beam(e,[0,hi,s*v],.17,walnut);
    }else m.tri(A,B,L,roof);
    m.beam(A,L,.155,cap);
    m.beam(B,R,.155,cap);
    m.beam(A,B,.163,0x80766a);
    m.box(0,s*(b-.12),w-.18,.2,y-.14,y+.115,walnut);
    if(m.near) {
      strip(m,0,s*(b+.01),w-.15,y-.296,.195,'rafters',2.6,0xc0ac97);
      for(const t of signs)m.beam([t*(a-.25),y+.16,s*(b-.25)],
        [t*(a+.072),y+.45,s*(b+.072)],.155,cap);
    }
    const C=lower(s,1),D=lower(s,-1),H=inner(s,1),J=inner(s,-1);
    plane(C,D,J,H,Math.ceil(d/2.6));
    if(gable)plane(H,J,[0,hi,-v],[0,hi,v],Math.ceil(2*v/2.4));
    m.beam(C,D,.145,0x938e82);
    m.box(s*(a-.12),0,.19,d-.41,y-.14,y+.111,walnut);
    if(m.near)m.frame(s*(a+.012),0,-s*PI/2,()=>strip(m,0,0,d-.48,y-.298,.2,'rafters',2.6,0xc6b3a4));
    if(m.near&&gable)
      m.beam([0,hi,s*(v-.31)],[0,hi+.34,s*(v+.12)],.193,cap);
  }
  m.box(0,0,.244,2*v+.24,hi-.107,hi+.121,cap);
  m.box(0,0,w-.29,d-.28,y-.345,y-.15,0x412c24);
}
function stele(m,x,z,y,small=false) {
  const w=small?1.16:1.55,h=small?1.82:2.04,skirt=small?.374:.61,t=y+skirt;
  m.box(x,z,w+.71,1.16,y-.17,t,0xafa99b);
  m.box(x,z,w+.65,1.09,t-.04,t+.078,granite);
  m.box(x,z,w,.64,t+.045,t+h,0xb9b5a9);
  m.box(x,z,w-.05,.604,t+h,t+h+.056,granite);
  m.rect(x,z,w+.68,1.15,t+h+.057);
  if(!m.near)return;
  const b=t+.12;
  for(const s of signs) {
    panel(m,x,z+s*.353,w-.08,b,h-.19,'fleck',0xfffcf9);
    m.box(x,z+s*.369,w-.21,.078,b+.055,t+h-.163,0xc6bdae);
    panel(m,x,z+s*.429,w-.25,b+.084,h-.41,'fleck');
    m.box(x+s*(w*.5+.032),z,.053,.59,b+.056,t+h-.129,0xb6ae9f);
    m.box(x+s*(w+.58)*.5,z,.095,1.09,y+.032,t-.039,0xc7bbac);
    if(!small) {
      m.box(x+s*.757,z+.583,.56,.043,y+.122,t-.085,0x9f958c);
      m.box(x+s*.757,z+.613,.51,.057,y+.15,t-.11,granite);
    }
  }
  panel(m,x,z+.453,w-.245,t+(small?.986:1.43),small?.176:.214,small?'talks':'signing');
  if(small)panel(m,x,z+.455,.562,t+.531,.28,'years');
  else {
    panel(m,x,z+.61,.77,y+.057,.454,'date');
    // Incised lines capture the layout of the descriptive text at this scale.
    for(let j=0;j<6;j++) {
      const w=j===5?.577:.941;
      for(let k=0;k<9;k++)m.box(x+w*((k+.5)/9-.5),z+.453,w*.092,.039,
        t+.42+j*.124,t+.463+j*.124,0x95695c);
    }
  }
}
function muntins(m,x,z,w,y,h,small=false) {
  m.box(x,z+.038,w+.097,.097,y-.053,y+h+.055,0x482921);
  panel(m,x,z+.129,w,y,h,small?'sash':'lattice');
  if(!m.near)return;
  const count=small?3:Math.max(2,Math.round(w/1.17));
  for(let j=1;j<count;j++)post(m,x+w*(j/count-.5),z+.158,.071,.078,y,y+h,0x673a2c);
  m.box(x,z+.15,w+.19,.27,y-.128,y-.042,0x593227);
}
function wingDoor(m,x,z,w,y,h) {
  m.box(x,z+.074,w+.22,.17,y-.04,y+h+.15,walnut);
  for(const s of signs){
    m.box(x+s*w*.25,z+.18,w*.491,.07,y,y+h,0x783f2d);
    panel(m,x+s*w*.25,z+.244,w*.454,y+.42,h-.49,'lattice',0xdabaa8);
    if(m.near) {
      m.box(x+s*w*.25,z+.241,w*.47,.067,y+.064,y+.35,0x6c3528);
      m.box(x+s*.118,z+.326,.049,.094,y+.89,y+1.18,0xb5986f);
    }
  }
}
function entry(m,z,y,small) {
  const b=small?.991:2.04,h=small?2.28:2.38;
  for(const s of signs) {
    solid(m,(b+.106)*s,z,.218,.284,y-.08,y+h+.59,walnut);
    if(small) {
      m.frame(b*s,z+.17,Math.PI*.174*s,()=>{
        solid(m,s*.49,0,.98,.12,y,y+h,0x533127);
        panel(m,s*.487,.085,.88,y+.92,h-1.03,'sash');
        if(m.near) {
          m.box(s*.49,.083,.85,.067,y+.097,y+.81,0x432723);
          m.box(s*.89,.147,.065,.058,y+.79,y+1.13,ashMetal);
        }
      });
    }else {
      const x=s*(b-.486);
      solid(m,x,z+.068,.991,.137,y-.04,y+h,ivory);
      panel(m,x,z+.173,.98,y+.013,h-.035,'wing');
      if(m.near)m.box(x-s*.4,z+.205,.054,.069,y+.91,y+1.24,grey);
    }
  }
  m.box(0,z,b*2+.48,.38,y+h,y+h+.65,0x472921);
  m.rect(0,z,b*2,.3,y+h+.65,y+h);
  if(m.near) {
    const w=small?1.36:1.78;
    m.box(0,z+.22,w+.14,.097,y+h+.025,y+h+.563,0x573727);
    m.box(0,z+.283,w,.088,y+h+.061,y+h+.526,0x8a3327);
    for(const s of signs)for(let j=0;j<3;j++)
      m.box(w*.24*s,z+.342,w*(j===1?.421:.315),.035,y+h+.145+j*.113,y+h+.174+j*.113,0xd3af7f);
  }
}
const ashMetal=0xbeb9a9;


// Furniture is purely illustrative. Open doors lead to two small exhibition
// spaces with empty chairs and plain folios, without portraits or personnel.
function chair(m,x,z,y,dir) {
  m.frame(x,z,dir<0?PI:0,()=>{
    for(const s of signs)for(const t of signs)post(m,s*.194,t*.184,.052,.052,y,y+.43,walnut);
    m.box(0,0,.47,.437,y+.386,y+.48,0xccc7b7);
    m.box(0,.192,.466,.082,y+.46,y+.982,0xe7e2d2);
    m.box(0,.211,.486,.093,y+.917,y+.983,0xece6d6);
    m.rect(0,0,.484,.485,y+1.01);
  });
}
function exhibits(m,x,z,y,w,d,book=true) {
  const t=y+.76,cloth=0x37594c;
  for(const i of signs)for(const j of signs)
    post(m,x+(w/2-.194)*i,z+(d/2-.175)*j,.084,.091,y,t-.049,0x633f30);
  m.box(x,z,w,d,t-.176,t,0x704433);
  m.box(x,z,w+.064,d+.042,t,t+.048,cloth);
  m.rect(x,z,w+.05,d+.03,t+.05);
  if(book) {
    m.box(x,z,.78,.59,t+.052,t+.113,0xb1a67a);
    m.box(x,z,.83,.62,t+.113,t+.156,0x763427);
    for(const s of signs){
      flat(m,x+s*.376,z,.027,.56,t+.18,0xb59a59);
      flat(m,x,z+s*.256,.74,.027,t+.18,0xb59a59);
    }
  }
}
function displayRoom(m,small,y,top,w,d) {
  if(!m.near)return;
  const front=d/2,back=small?-front:-2.74;
  const length=front-back,z=(front+back)/2,ceil=top-.46;
  m.box(0,z,w-.29,length,ceil,ceil+.091,0xded6c5);
  for(let j=1;j<length;j++)m.box(0,back+j,w-.32,.036,ceil-.04,ceil,0xb1ab9f);
  for(let j=1;j<w;j++)m.box(j-w*.5,z,.036,length,ceil-.044,ceil-.011,0xa7a094);
  for(const s of signs) {
    m.box(s*(w/2-.19),z,.13,length,y,y+.146,walnut);
    m.frame(s*(w*.5-.177),z,s*PI/2,()=>{
      const n=small?3:4;
      for(let j=0;j<n;j++)muntins(m,length*((j+.5)/n-.5),0,
        length*.653/n,y+1.02,small?1.33:1.72,true);
    });
  }
  m.box(0,back+.229,w-.41,.21,y,ceil,0xe3decf);
  for(const s of signs)muntins(m,s*w*.272,back+.362,w*.262,y+1.03,1.34,true);
  if(!small)m.rect(0,(back-front)/2,w,front+back+.673,top);
  wingDoor(m,0,back+.37,small?1.54:2.51,y,2.25);
  for(const s of [-1,0,1])for(const j of [-1,0,1]) {
    const x=w*.307*s,u=z+length*.309*j;
    m.disc(x,u,.07,ceil-.29,ceil-.021,0x5c6254,6);
    m.ring(x,u,.201,.201,ceil-.36,.136,.136,ceil-.24,0x647060,7,null);
    m.ring(x,u,.092,.092,ceil-.56,.202,.202,ceil-.36,0xdedcca,7,ivory);
  }
  if(small) {
    // Preserve a clear aisle around the chairs on either side of the table.
    exhibits(m,0,-.16,y,2.78,1.27,false);
    for(const s of signs) {
      for(let i=-2;i<=2;i++)chair(m,.553*i,-.16+1.02*s,y,s);
      m.box(s*2.676,-.89,.505,4.27,y+.14,y+.758,0xbeb9a7);
      m.box(s*2.676,-.89,.538,4.31,y+.758,y+.819,0xd9d2c4);
      for(let j=0;j<11;j++) {
        const v=-2.83+.393*j;
        m.box(s*2.418,v,.043,.094,y+.115,y+.746,j%2?0xaaa598:0xb3b1a3);
      }
      for(let j=0;j<3;j++)chair(m,s*2.43,-4.23-.612*j,y,-1);
      m.rect(s*2.676,-.89,.566,4.32,y+.821);
    }
  }else{
    for(const s of signs) {
      exhibits(m,3.29*s,8.93,y,3.13,1.54);
      chair(m,3.29*s,7.89,y,-1);
      exhibits(m,5.83*s,1.94,y,3.61,.964);
      for(const t of signs)chair(m,5.83*s+.93*t,1.13,y,-1);
      m.box(s*7.65,10.4,.623,6.95,y,y+.82,0x8e7357);
      m.box(s*7.65,10.4,.67,7.01,y+.82,y+.92,0xb99e77);
      m.rect(s*7.65,10.4,.683,7.028,y+.92);
    }
  }
}
function beamPorch(m,z,y) {
  for(const s of signs) {
    const x=2.57*s;
    solid(m,x,z+2.33,.219,.215,y-.17,y+4.07,walnut);
    if(m.near) {
      m.box(x,z+2.33,.32,.33,y-.053,y+.19,stone);
      for(let j=0;j<4;j++)m.box(x,z+2.33,.37+j*.24,.38+j*.18,y+3.02+j*.164,y+3.184+j*.164,0x4c3025);
      m.box(x,z+2.43,.13,.126,y+2.72,y+3.052,0xe7e2cf);
      m.box(x,z+1.35,.193,2.97,y+3.58,y+3.81,walnut);
    }
  }
  m.box(0,z+2.39,6.15,.22,y+3.28,y+3.53,walnut);
  const height=x=>y+3.679+.24*x*x;
  for(let i=0;i<8;i++){
    const p=i/4-1,q=p+.25,l=p*3.75,r=q*3.75;
    const a=[l,height(p),z+3.1],b=[r,height(q),z+3.1];
    const c=[r,height(q)+.52,z+.13],d=[l,height(p)+.52,z+.13];
    m.face(a,b,c,d,0xafa798);
    m.beam(a,b,.155,walnut);
    if(m.near) {
      for(let j=0;j<3;j++){
        const u=(j+.5)/3;
        const A=mix(a,b,u),B=mix(d,c,u);
        m.beam([A[0],A[1]-.142,A[2]-.159],[B[0],B[1]-.142,B[2]],.125,umber);
      }
    }
  }
}
function plasterHall(m,w,d,y,top,small) {
  const front=d/2,gap=small?1.03:2.115,plaster=0xeee8db;
  slab(m,0,0,w+.23,d+.123,y,-.32,small?0xcfc7b4:0xb4aa99,TEX.paving,.86);
  const wall=(x,z,w,d)=>{
    solid(m,x,z,w,d,y-.08,top,plaster);
    m.box(x,z,w+.081,d+.084,y-.02,y+(small?.5:1.07),0xc4b8a5);
  };
  for(const s of signs) {
    wall(s*(w/2-.089),0,.187,d);
    wall(s*(w/2+gap)*.5,front-.09,w/2-gap,.18);
  }
  wall(0,-front+.09,w-.38,.18);
  const lintel=y+(small?2.74:2.84);
  m.box(0,front-.09,2*gap,.18,lintel,top,plaster);
  m.rect(0,front-.09,2*gap,.18,top,lintel);
  entry(m,front+.05,y,small);
  displayRoom(m,small,y,top,w,d);
  sides(m,w,d,(length,a,j)=>{
    m.box(0,a+.017,length,.161,top-.52,top-.187,walnut);
    if(j%2){
      const n=small?3:7;
      for(let i=0;i<n;i++) {
        const x=length*((i+.5)/n-.5);
        if(!small&&(i===1||i===5))wingDoor(m,x,a,1.55,y,2.42);
        else muntins(m,x,a,small?2.74:(i===3?3.77:3.1),y+(small?.87:1.21),small?1.43:1.44,small);
      }
      for(let i=1;i<n;i++)post(m,length*(i/n-.5),a+.093,.143,.156,y-.027,top-.25,0x643629);
    }else {
      for(const s of signs){
        const u=small?1.91:5.88;
        muntins(m,s*u,a,small?1.64:4.29,y+(small?.915:1.26),small?1.39:1.45,small);
        post(m,s*u,a+.168,.156,.173,y-.08,top-.14,0x5e3226);
      }
      if(j===2)wingDoor(m,0,a,1.539,y,2.32);
    }
    if(m.near)for(let i=0;i<length-.4;i+=.53){
      const p=(i+.21)-length*.5;
      m.beam([p,top-.517,a-.042],[p,top-.272,a+.68],.106,0x553325);
    }
    post(m,-length/2,a,.237,.24,y-.137,top-.133,0x522d24);
  });
}
function signing(m) {
  m.frame(1.97,5.055,PI/2,()=>{
    // The north return and the nave make up the T-shaped plan.
    m.frame(-16.44,.89,-PI/2,()=>{
      solid(m,0,0,17.92,15.88,-.28,4.91,ivory);
      m.box(0,0,18,15.95,-.04,1.37,0xbfb6a8);
      sides(m,17.92,15.88,(length,a,j)=>{
        if(!j)return;
        for(let i=-1;i<=1;i++){
          const x=i*length/3.21;
          muntins(m,x,a,3.23,1.59,1.44);
          post(m,x,a+.179,.154,.172,.21,4.16,umber);
        }
        m.box(0,a+.096,length,.19,4.32,4.86,umber);
      });
      sheetRoof(m,19.38,17.65,5.06,3.71,true);
    });
    plasterHall(m,18.45,35.73,.328,4.89,false);
    beamPorch(m,17.8,.31);
    slab(m,0,19.413,6.55,2.973,.259,-.084,granite,TEX.paving);
    slab(m,0,25.63,19.84,9.47,.115,-.183,0xb4ac9e,TEX.paving,2.17);
    sheetRoof(m,20.25,37.65,4.99,3.75,true,true);
    stele(m,2.65,24.12,.115);
  });
}
function talking(m) {
  m.frame(1.38,40.71,94.5*DEG,()=>{
    plasterHall(m,6.32,12.36,.28,3.57,true);
    m.frame(0,6.73,0,()=>{
      pitched(m,3.34,1.68,2.86,.71,0xb5b09f,'tin',1.74);
      m.tri([-1.58,2.862,.79],[1.58,2.862,.79],[0,3.532,.79],ivory);
      for(const s of signs)post(m,s*1.428,.584,.115,.14,.22,2.93,walnut);
    });
    slab(m,0,7.11,3.72,1.79,.199,-.079,stone);
    slab(m,0,16.495,3.24,16.98,.108,-.19,0x958f83);
    sheetRoof(m,7.06,13.48,3.59,1.52,false);
    for(const s of signs){
      m.box(s*1.66,16.48,.128,16.93,-.11,.139,granite);
      for(let i=0;i<9;i++){
        if(s>0&&(i===6||i===7))continue;
        const w=1.49+.29*cos(i*3.7+s);
        hedge(m,(2.46+.13*sin(i))*s,8.51+i*1.882,.049,w,.879+.234*sin(i+s));
      }
    }
    slab(m,2.95,20.62,2.6,3.2,.122,-.104,granite,TEX.paving,.29);
    stele(m,2.901,20.54,.122,true);
    tree(m,4.44,19.38,0,10.61,7.18);
  });
}
function annex(m) {
  // Only the envelope of this outbuilding is recorded in the map.
  m.frame(-32.55,-18.21,1.13*DEG,()=>{
    solid(m,0,0,8.92,19.1,-.56,3.58,ivory);
    m.box(0,0,9,19.2,-.25,.91,stone);
    sides(m,8.92,19.1,(l,a,j)=>{
      const n=j%2?4:2;
      for(let i=0;i<n;i++) {
        const u=l*((i+.5)/n-.5);
        if(i===0&&j===0)wingDoor(m,u,a,1.375,.106,2.24);
        else muntins(m,u,a,1.98,1.08,1.26,true);
      }
    });
    sheetRoof(m,9.86,19.91,3.74,1.72,false);
  });
}
export function armistice(m) {
  signing(m);
  talking(m);
  annex(m);
  // A loose garden of pines and clipped shrubs separates the exhibits.
  for(const [x,z,h,w] of [[-30.65,16.93,9.94,6.6],[-20.44,18.86,6.25,5.66],
      [-7.29,21.29,10.15,7.6],[8.88,20.39,12.06,7.51],[23.73,16.76,8.14,7.1],
      [-37.72,29.56,8.28,5.45],[-15.92,34.11,8.57,6.52],[-28.27,47.63,7.24,5.77],
      [17.24,42.31,8.33,6.48],[27.32,-5.05,9.42,6.9],[-21.54,-13.41,8.38,6.71]])
    tree(m,x,z,.02,h,w,x>-23);
  for(const [x,z,w,h,d] of [[-29.8,19.88,4.04,1.26,2.65],[-21.61,28.17,3.11,1.48,2.52],
    [-15.04,26.51,4.6,1.39,3.15],[-3.53,22.47,3.28,.68,1.92],[-12.02,17.54,2.42,1.7,1.89],
    [18.82,18.94,3.1,1,2.33],[-35.44,19.36,3.29,1.41,3.11],[-18.2,-11.08,2.63,1.27,1.84],
    [24.08,9.34,2.77,1.62,2.64],[-9.04,24.8,4.63,1.27,2.14]])
    hedge(m,x,z,0,w,h,d);
  if(!m.near)return;
  for(let i=0;i<13;i++) {
    const x=-9+i*1.34,z=28.81+sin(.41*i);
    hedge(m,x,z,.039,1.265,.41+.117*sin(i*.74),1.105);
  }
  for(let i=0;i<27;i++) {
    const x=4.77+2.64*sin(i*1.44),z=24.1+1.29*cos(i);
    const y=.397+.264*sin(i*.68);
    m.beam([x,0,z],[x+.096,y,z+.024],.048,0x63793b);
    m.disc(x+.096,z+.024,.116,y-.049,y+.067,i%3?0xca6b3f:0xe4b962,5);
  }
}


// Anhwa. The main hall has a returned, hip-and-gable roof. The smaller
// west hall has straight gable ends. Both use swept tile courses, an
// exposed rafter soffit, ridge caps and a separate painted fascia.
const clay=0x55565a, ash=0x85847d, celadon=0x4d8271, cinnabar=0x9f4732;
function ceramicEnd(m,p,r,dir=1,side=false) {
  const [x,y,z]=p;
  const at=(u,v,d)=>side?[x+dir*d,y+v,z+u]:[x+u,y+v,z+dir*d];
  const cap=at(0,0,.042);
  for(let i=0;i<7;i++) {
    const a=i*TAU/7,b=(i+1)*TAU/7;
    m.tri(at(r*cos(a),r*sin(a),0),at(r*cos(b),r*sin(b),0),cap,i%2?0xaaa391:0x817d76);
  }
}
function templeRoof(m,w,d,y,h,hip,bodyW,bodyD) {
  const a=w/2,b=d/2,inset=hip?2.94:0,c=a-inset,f=.46;
  const uplift=hip?.58:.33;
  const rx=t=>a-inset*Math.min(1,t/f);
  const point=(s,u,t)=>[rx(t)*u,y+h*(.42*t+.58*t*t)+uplift*u**4*(1-.33*t),s*b*(1-t)];
  const across=(s,v,t)=>[s*rx(t),point(1,1,t)[1],v*b*(1-t)];
  const down=([x,Y,z],q)=>[x,Y-q,z];
  const pitch=m.near?[0,.22,f,.72,1]:[0,f,1],N=m.near?12:6;
  const join=(s,u,side=false)=>[(side?s:u)*(bodyW/2+.167),y-.555,(side?u:s)*(bodyD/2+.167)];
  function eave(A,B,C,D,i,side) {
    const q=down(A,.21),r=down(B,.21);
    m.face(A,B,r,q,clay);
    if(!m.near) {
      m.face(q,r,C,D,umber);
      return;
    }
    patch(m,q,r,C,D,'under',0xdad5c7);
    const E=mix(q,r,.5),F=mix(C,D,.5);
    m.beam(down(E,.053),down(F,.055),.119,0x543221);
    if(i||!side)m.beam(down(q,.095),down(D,.092),.182,0x31554a);
    if(!side&&i===N-1)m.beam(down(r,.095),down(C,.092),.182,0x31554a);
    m.beam(down(mix(q,r,.09),.062),down(mix(D,C,.09),.064),.056,0xae6535);
    m.beam(down(A,.17),down(B,.17),.115,0x2b4e41);
    m.beam(down(A,.087),down(B,.087),.1,0x776e5f);
  }
  function flutes(rows,n,side,dir) {
    for(let i=1;i<n;i++) {
      const u=i*2/n-1;
      const limit=side?Math.min(f,1-Math.abs(u)):hip&&Math.abs(u*a)>c?f*a*(1-Math.abs(u))/inset:1;
      const rib=t=>down(side?across(dir,u/(1-t),t):point(dir,u*a/rx(t),t),-.037);
      const color=tint(ash,1+.1*sin(i*4.2+dir));
      for(let j=1;j<rows.length;j++) {
        const t=rows[j-1],v=Math.min(rows[j],limit);
        if(v-t>.021)m.beam(rib(t),rib(v),.127,color,4);
      }
      const [x,Y,z]=rib(0);
      ceramicEnd(m,side?[x+dir*.034,Y-.008,z]:[x,Y-.008,z+dir*.034],.094,dir,side);
    }
  }
  for(const s of signs) {
    for(let i=0;i<N;i++) {
      const l=i*2/N-1,r=(i+1)*2/N-1;
      for(let j=1;j<pitch.length;j++) {
        const t=pitch[j-1],u=pitch[j];
        const A=point(s,l,t),B=point(s,r,t),C=point(s,r,u),D=point(s,l,u);
        m.wall(A,B,D,C,0x706f70,m.near?TEX.tile:0,2,2);
        if(j===1) {
          eave(A,B,join(s,r),join(s,l),i,false);
          eave(across(s,l,0),across(s,r,0),join(s,r,true),join(s,l,true),i,true);
        }
        if(hip&&u<=f) {
          const M=across(s,l,t),R=across(s,r,t);
          m.wall(M,R,across(s,l,u),across(s,r,u),0x686867,m.near?TEX.tile:0,2,2);
        }
      }
      if(s===1) {
        const A=point(s,l,1),B=point(s,r,1);
        m.beam(A,B,.32,clay);
        if(m.near)m.beam(down(A,-.185),down(B,-.185),.119,0x918d7e);
      }
    }
    if(m.near) {
      flutes(pitch,Math.round(w/.323),false,s);
      if(hip)flutes(pitch.slice(0,3),Math.round(d/.322),true,s);
    }
    // End boards sit behind the projecting ceramic rim.
    const x=s*(c-.127),ridge=y+h+uplift*.67;
    const Z=hip?b*(1-f):b,base=hip?across(s,1,f)[1]:y+.175;
    const Y=base-(hip?.288:.07);
    for(const j of signs) {
      const pointAt=t=>point(j,s,t);
      for(let i=1;i<pitch.length;i++) {
        const t=pitch[i-1],u=pitch[i],A=pointAt(t),B=pointAt(u);
        const scale=hip&&u<=f?1:.81;
        m.beam(A,B,m.near?.264*scale:.21,0x686664);
        if(m.near)m.beam(down(A,-.121*scale),down(B,-.121*scale),.102,0x998f80);
        if(hip&&u<=f)continue;
        const top=p=>[x,p[1],p[2]],low=p=>[x,Y,p[2]];
        m.face(low(A),low(B),top(B),top(A),hip?0xae8857:0xccb891);
        if(m.near) {
          m.beam(down(A,.188),down(B,.188),.196,0x492e23);
          m.beam(down(A,.108),down(B,.108),.13,0x826246);
        }
      }
      if(m.near) {
        const e=pointAt(0),tip=[e[0]+s*.09,e[1]+.16,e[2]+j*.148];
        m.beam(down(e,.08),tip,.207,clay);
        ceramicEnd(m,tip,.117,j);
        const u=pointAt(.72);
        m.beam([x+s*.059,Y,u[2]],[x+s*.059,u[1]-.18,u[2]],.122,red);
        m.beam([x+s*.059,base+.128,j*Z*.86],[x+s*.059,ridge-.19,0],.14,umber);
      }
    }
    if(m.near) {
      const X=x+s*.074;
      m.beam([X,Y,0],[X,ridge-.146,0],.154,red);
      m.beam([X,base+.055,-Z],[X,base+.055,Z],.153,umber);
      m.beam([s*c,ridge-.116,0],[s*(c+.18),ridge+.35,0],.264,clay);
      ceramicEnd(m,[s*(c+.24),ridge+.318,0],.14,s,true);
      m.disc(s*(c+.15),0,.134,ridge+.337,ridge+.451,ash,8);
    }
  }
  // Seal the corners of the soffit. The central portion forms the ceiling.
  m.box(0,0,bodyW+.351,bodyD+.351,y-.577,y+.018,0x462e25);
}

function paintedPost(m,x,z,y,t,capital) {
  m.disc(x,z,.267,y-.041,y+.204,0xb0a694,9);
  m.ring(x,z,.19,.19,y+.191,.156,.156,t-.382,0x994339,10,null);
  m.disc(x,z,.186,t-.551,t-.4,0x2c6857,8);
  m.box(x,z,.492,.418,t-.424,t-.256,red);
  m.box(x,z,.66,.56,t-.264,t-.134,celadon);
  m.box(x,z,.91,.4,t-.153,t+.03,red);
  if(!capital)return;
  for(let i=0;i<3;i++) {
    const dz=.14+i*.115;
    m.box(x,z+dz,.216,.39+dz,t-.389+i*.18,t-.212+i*.18,i===1?red:jade);
    m.box(x,z+dz*1.36,.46+i*.19,.184,t-.311+i*.18,t-.21+i*.18,i===1?celadon:0xae6f41);
  }
  for(const s of signs) {
    m.beam([x+s*.118,t-.282,z+.27],[x+s*.59,t-.019,z+.29],.131,celadon);
    m.beam([x+s*.107,t-.178,z+.17],[x+s*.11,t+.322,z+1.05],.16,0x294e49);
  }
}
function shutter(m,x,z,w,y,h) {
  panel(m,x,z+.049,w,y+.08,h-.133,'shrine',0xe6d6b9);
  if(!m.near)return;
  for(const s of signs) {
    m.box(x+s*w*.487,z+.057,.101,.148,y+.01,y+h,0x523e30);
    m.box(x+s*w/6,z+.097,.052,.062,y+.151,y+h-.13,0x715133);
    const u=x+s*.091;
    m.disc(u,z+.169,.041,y+.92,y+1.01,0xbc8e4b,6);
    m.beam([u,y+.96,z+.125],[u,y+.96,z+.184],.058,bronze);
  }
  for(const t of [y+.088,y+h*.283,y+h-.057])m.box(x,z+.083,w,.113,t-.041,t+.061,0x713e28);
}
function shrineShell(m,w,d,y,h,west) {
  const z=d/2,E=y+h-.581,t=E-.706,height=t-y;
  sides(m,w,d,(width,r,i)=>{
    const rear=i===2,front=i===0,n=i%2?2:3,q=width/n;
    if(!front) {
      solid(m,0,r-.099,width,.2,y-.065,E,0xd8cdb3);
      if(rear&&west&&m.near)m.box(0,r-.203,width-.18,.14,y+.11,E,0x62291d);
    }
    m.box(0,r,width+.29,.32,t-.044,E,0x385b4d);
    if(m.near) {
      m.box(0,r,width+.54,.402,t-.032,t+.118,0x602c22);
      m.box(0,r,width+.57,.449,E-.201,E-.027,0x7c522f);
      strip(m,0,r+.181,width+.28,t+.147,.351,'lotus',1.84);
      strip(m,0,r+.255,width+.42,E-.202,.173,'rafters',1.04,0xe0c9a4);
    }
    for(let j=0;j<n;j++) {
      const x=-width/2+(j+.5)*q;
      if(front) {
        if(west&&j===1) {
          m.rect(x,r,q,.44,E,t-.058);
          if(m.near)for(const sign of signs) {
            const X=sign*q*.42;
            solid(m,X,r-.221,.134,.79,y+.036,t,0x522a20);
            m.frame(X,r-.221,-sign*PI/2,()=>shutter(m,0,.071,.79,y,height));
          }
        }else {
          solid(m,x,r-.107,q,.218,y-.031,t,walnut);
          if(!west||!m.near)shutter(m,x,r,q-.19,y,height);
          else {
            m.box(x,r+.027,q-.211,.102,y-.014,t,0xe0d1b6);
            m.box(x,r+.096,q*.766,.086,y-.011,t,walnut);
            shutter(m,x,r+.133,q*.724,y,height);
            for(const s of signs)m.box(x+s*q*.432,r+.108,.072,.134,y,t,umber);
          }
        }
        continue;
      }
      if(!m.near)continue;
      m.box(x,r+.024,q,.15,y,y+.177,0x5b382c);
      m.box(x,r+.038,q,.114,y+1.064,y+1.163,umber);
      if(rear&&!west) {
        m.box(x,r+.048,q*.66,.112,y+1.234,t-.15,walnut);
        panel(m,x,r+.147,q*.601,y+1.286,height-1.515,'sash',0xbcbab0);
      }
    }
    if(!m.near)return;
    for(let j=0;j<=n;j++) {
      const x=-width/2+j*q;
      if(i%2&&(!j||j===n))continue;
      paintedPost(m,x,r+.054,y,E,front);
    }
  });
  const X=west?1.71:2.22,y0=t+.039;
  m.box(0,z+.274,X,.18,y0,y0+.625,dark);
  panel(m,0,z+.401,X-.041,y0+.046,.564,west?'obaek':'daeung');
  if(m.near)for(const s of signs) {
    m.box(s*(X*.5+.018),z+.318,.071,.204,y0-.03,y0+.67,bronze);
    m.box(0,z+.318,X+.06,.219,y0+.298+s*.33,y0+.347+s*.33,bronze);
  }
  if(!west)m.rect(0,0,w,d,E);
}

// The dark lacquered shelves at Obaek carry 25 panels of 20 clay votives.
// The central figure is an original sculptural approximation of the exhibit.
function seatedFigure(m,z,y) {
  const gold=0xb87436,copper=0x94461f,amber=0xdb9b48;
  const profile=(x,v,sections,segments=10)=>{
    for(let i=1;i<sections.length;i++) {
      const [h,r,d]=sections[i-1],[t,u,f,col]=sections[i];
      m.ring(x,v,r,d,y+h,u,f,y+t,col,segments,i===sections.length-1?col:null);
    }
  };
  // Draped knees and folded legs.
  profile(0,z,[[0,.412,.296],[.077,.493,.341,copper],[.187,.415,.287,gold],[.246,.263,.201,amber]],13);
  profile(0,z-.03,[[.125,.28,.211],[.398,.214,.171,gold],[.646,.273,.161,gold],
    [.701,.223,.151,amber],[.744,.089,.103,gold],[.803,.098,.096,copper]],12);
  for(const s of signs) {
    const X=s*.255;
    profile(X,z+.133,[[.052,.183,.154],[.156,.21,.196,gold],[.205,.141,.174,amber]],9);
    m.beam([s*.191,y+.651,z-.031],[s*.269,y+.363,z+.142],.16,s<0?gold:copper,7);
    m.beam([s*.269,y+.374,z+.14],[s*.064,y+.284,z+.247],.121,amber,7);
    profile(s*.053,z+.207,[[.244,.067,.045],[.298,.104,.063,gold],[.337,.068,.042,amber]],7);
    profile(s*.139,z+.008,[[.788,.036,.033],[.921,.052,.037,gold],[.964,.034,.033,amber]],7);
  }
  for(let i=0;i<3;i++) {
    const H=y+.679-i*.066;
    m.beam([.155,H,z+.094],[-.139,H-.264,z+.156],.038,i%2?copper:amber,4);
  }
  profile(0,z+.022,[[.747,.072,.083],[.835,.135,.124,gold],[.996,.148,.143,amber],
    [1.04,.156,.156,0x523121],[1.142,.098,.107,0x432923],[1.156,.055,.056,0x473833]],13);
  profile(0,z-.011,[[1.11,.061,.052],[1.172,.071,.073,walnut],[1.226,.038,.052,0x4a3021]],8);
  m.beam([0,y+.937,z+.151],[0,y+.872,z+.182],.046,gold,5);
  m.beam([-.04,y+.829,z+.163],[.04,y+.829,z+.163],.023,copper);
  for(const s of signs)m.beam([s*.039,y+.922,z+.172],[s*.106,y+.927,z+.128],.026,walnut);
}
function votiveRoom(m,w,d,y,h) {
  const r=d/2-.42,q=w/2-.484,n=11;
  const dais=0x803724,lacquer=0x602219;
  function shelf(width,count) {
    solid(m,0,-.164,width,.391,y+.014,y+2.699,walnut);
    m.box(0,.054,width,.439,y+.068,y+.996,dais);
    const top=y+1.282,step=.294;
    strip(m,0,.085,width,top,4*step,'votive',width/count);
    for(let i=0;i<=4;i++)m.box(0,.099,width,.16,top+i*step-.026,top+i*step+.014,0x5b211a);
    m.box(0,.223,width,.212,top-.17,top-.046,lacquer);
    m.box(0,.179,width,.293,y+2.511,y+2.717,dais);
    strip(m,0,.347,width,y+2.523,.171,'lotus',1.25,0xe6dbc3);
    m.rect(0,.143,width,.424,y+2.741);
  }
  m.frame(0,-r,0,()=>shelf(2*q,n));
  for(const s of signs)m.frame(s*q,.073,s*PI/2,()=>shelf(2*r-.072,7));
  const front=-.821;
  solid(m,0,front,2*q-.49,2.21,y+.018,y+.811,dais);
  m.box(0,front,2*q-.38,2.23,y+.783,y+.873,0x662718);
  for(const t of [.102,.436]) {
    for(let i=-5;i<=5;i++) {
      const x=i*.622;
      m.box(x,front+1.141,.589,.082,y+t,y+t+.296,tint(dais,i%2?1.11:1.04));
      panel(m,x,front+1.211,.328,y+t+.051,.186,'lotus',0xeed8bc);
    }
  }
  const z=-.741;
  m.box(0,z,1.355,.953,y+.858,y+.931,lacquer);
  m.box(0,z,1.236,.899,y+.927,y+1.09,dais);
  m.box(0,z,1.382,1.023,y+1.077,y+1.146,0x9d4029);
  strip(m,0,z+.483,1.196,y+.946,.121,'lotus',1.11);
  seatedFigure(m,z,y+1.138);
  for(const s of signs) {
    const u=.97*s,v=z+.44;
    m.disc(u,v,.105,y+.87,y+.923,bronze,8);
    m.disc(u,v,.029,y+.901,y+1.34,bronze,6);
    m.ring(u,v,.041,.041,y+1.28,.118,.118,y+1.398,bronze,8);
    m.disc(u,v,.042,y+1.38,y+1.693,ivory,7);
  }
  // White boards, red rafter tails and painted cross beams above the altar.
  const Y=y+h-.593;
  m.box(0,0,w-.118,d-.115,Y-.057,Y+.113,0xe0d8c0);
  for(let j=-15;j<=15;j++) {
    const x=j*.258;
    m.box(x,0,.097,d-.27,Y-.164,Y-.038,0x9d774e);
    m.box(x,1.752,.121,.47,Y-.193,Y-.108,red);
  }
  for(const v of [-1.71,1.69]) {
    m.box(0,v,w,.271,Y-.36,Y-.143,celadon);
    strip(m,0,v+.174,w,Y-.357,.206,'lotus',1.816);
  }
}
function hillsideHall(m,west) {
  const w=west?8.54:10.96,d=west?5.44:6.48,h=west?3.889:4.361;
  const y=2.51;
  slab(m,0,0,w+2.16,d+1.997,y,2.152,0xbcb49e,TEX.paving,1.246);
  shrineShell(m,w,d,y,h,west);
  if(west&&m.near) {
    for(let i=-10;i<=10;i++)flat(m,i*.377,0,.349,d-.23,y+.051,tint(0x755138,.94+.078*cos(3.1*i)));
    votiveRoom(m,w,d,y,h);
  }
  templeRoof(m,west?11.12:14.84,west?8.38:9.69,y+h,west?1.604:2.481,!west,w,d);
}

// Seven distinct stone eaves narrow toward the finial. Their ends rise
// slightly, unlike the square, straight-edged stone bodies below.
function pagoda(m,y) {
  const courses=[
    [1.904,-.057,.157,grey],[1.67,.134,.289,granite],[1.346,.274,.789,stone],
    [1.556,.771,.887,granite],[1.369,.872,.997,0xbba995]
  ];
  for(const [w,b,t,col] of courses)m.box(0,0,w,w,y+b,y+t,col,m.near?TEX.stone:0,.92,.411);
  m.rect(0,0,1.906,1.906,y+6.014);
  if(m.near)sides(m,1.34,1.34,(w,r)=>{
    panel(m,0,r+.028,w-.091,y+.319,.424,'fleck',0xbcb7ac);
    for(const x of [-.56,0,.56])m.box(x,r+.042,.106,.103,y+.288,y+.775,0xc5bca9);
  });
  let t=y+.976;
  const square=(w,d,b,v,color)=>m.ring(0,0,w/Math.SQRT2,w/Math.SQRT2,b,d/Math.SQRT2,d/Math.SQRT2,v,color,4,color,PI/4);
  for(let i=0;i<7;i++) {
    const e=1.365-.113*i,w=e*.59,h=.727-.041*i+(i===0?.181:0);
    const b=t+h-.288;
    m.box(0,0,w,w,t,b+.031,tint(0xb7aa92,1+.051*sin(i)));
    if(m.near) {
      sides(m,w,w,(width,r)=>{
        panel(m,0,r+.034,w-.083,t+.023,b-t-.032,'fleck',0xb8b2ab);
        for(const s of signs)m.box((r-.039)*s,r+.036,.076,.083,t-.005,b+.014,0xc5bbaa);
      });
      square(w+.113,w+.251,b-.046,b+.069,0x918574);
      square(e*.835,e*.947,b+.041,b+.111,0xafa998);
      sides(m,e,e,(width,r)=>{
        const q=w/2-.017;
        for(const s of signs) {
          const A=[0,b+.092,r],B=[r*s,b+.136,r];
          const C=[r*s,b+.221,r],D=[0,b+.156,r];
          m.face(A,B,C,D,0xcabda7);
          m.face(D,C,[q*s,t+h,q],[0,t+h,q],0xb3a794);
          m.face(A,B,[r*.899*s,b+.077,r*.899],[0,b+.077,r*.899],0x726b5f);
        }
      });
    }else square(e,w,b+.091,t+h,granite);
    square(w*.942,w*.81,t+h-.021,t+h+.061,0x948877);
    t+=h;
  }
  m.disc(0,0,.199,t+.02,t+.17,granite,8);
  m.ring(0,0,.102,.102,t+.152,.184,.184,t+.272,0xbbae98,8,null);
  m.ring(0,0,.184,.184,t+.272,.149,.149,t+.394,0xcebea5,8,null);
  m.ring(0,0,.149,.149,t+.394,.054,.054,t+.561,granite,8);
  m.disc(0,0,.043,t+.547,t+.629,grey,6);
}

// The dry stone retaining courses are laid in staggered lengths. Keep
// the visible sand flats separate from the stepped collision rectangles.
function earthCourt(m,z0,z,y,low,col) {
  const x=3.84,w=41.16,d=z-z0,l=x-w/2,r=x+w/2;
  slab(m,x,(z+z0)/2,w,d,y,-5.56,col);
  if(!m.near)return;
  const n=Math.max(3,Math.round((y-low)/.33)),h=(y-low)/n;
  for(let i=0;i<n;i++) {
    let a=l,j=0;
    const t=low+(i+1)*h;
    while(a<r-.01) {
      let b=a+1.287+.347*sin(i*37+j*7.9)+(j===0?(i%2?-.36:.212):0);
      if(r-b<.537)b=r;
      const tone=i===n-1?0xbab0a0:0x979280;
      const shade=.94+.06*sin(i*4.2+j*1.57);
      const depth=z+.039+.047*(i===n-1?1:.521*cos(j*2.1-i)+.5);
      panel(m,(a+b)/2,depth,b-a-.028,t-h+.012,h-.022,'fleck',tint(tone,shade));
      if(i===n-1)flat(m,(a+b)/2,z-.138,b-a-.021,.438,y+.037,tint(0xbdb49e,shade));
      a=b;j++;
    }
  }
  for(const u of [l+.313,r-.313]) {
    flat(m,u,(z+z0)/2,.49,d-.12,y+.026,0x8f856d,TEX.stone);
    flat(m,u,(z+z0)/2,.246,d-.103,y+.054,0x675f4c);
  }
  // Subtle breaks in the beaten earth keep the forecourt unpaved.
  for(let j=0;j<93;j++) {
    const u=x+.438*w*sin(j*78.5+z),v=(z0+z)/2+.439*d*cos(j*14.643-y);
    const a=.087+.276*Math.abs(sin(j+u)),b=y+.026;
    m.tri([u-a,b,v-.021],[u+.137,b,v+.057],[u+.021,b,v-.176],tint(col,.954+.093*(j%2)));
  }
}
function courtStair(m,x,z,w,b,t,n,run) {
  flight(m,x,z,w,b,t,n,run,tint(stone,1.065));
  for(const s of signs) {
    const X=x+(w/2+.133)*s;
    cheek(m,X,z,.278,b,t,n*run,.259);
    m.box(X,z+n*run,.308,.236,b-.153,b+.416,stone);
    if(m.near)m.box(X,z+n*run,.339,.269,b+.401,b+.472,granite);
  }
}

// Broad, slightly irregular sprays screen the rear terrace. The branches
// are attached to a tapering trunk and take their colour from the canopy.
function pineSpray(m,x,z,y,w,d,h,seed) {
  const n=m.near?7:5,shade=sin(seed*3.41)*.11+1;
  const p=(i,upper)=>{
    const a=TAU*i/n+seed,r=(upper?.683:1)*(.936+.122*sin(seed+i*3.429));
    return [x+r*w*cos(a),y+h*((upper?.686:.264)+.098*sin(seed*4+i*1.5)),z+r*d*sin(a)];
  };
  const A=[x,y,z],B=[x+.209*w*sin(seed),y+h,z+.117*d*cos(seed)];
  for(let i=0;i<n;i++) {
    const l=p(i,false),r=p((i+1)%n,false);
    const k=shade*(1+.074*sin(seed+i*4.18));
    if(!m.near) {
      m.tri(l,r,A,0x294a32);m.tri(l,r,B,tint(0x3c5e3e,k));
      continue;
    }
    const u=p(i,true),v=p((i+1)%n,true);
    m.tri(l,r,A,tint(0x263f29,k));
    m.face(l,r,v,u,tint(0x345338,k));
    m.tri(u,v,B,tint(0x52734a,k));
  }
}
function mountainPine(m,x,z,y,h,w) {
  const r=h*.021;
  m.rect(x,z,r*2.02,r*2.02,y+h*.79);
  m.ring(x,z,r,r,y-.21,r*.45,r*.45,y+h*.877,0x564130,m.near?8:4,null);
  if(!m.near) {
    pineSpray(m,x,z,y+h*.287,w*.56,w*.523,h*.719,x+z);
    return;
  }
  for(let i=0;i<9;i++) {
    const f=i/9,k=1.05-.514*f,v=h*(.323+.571*f);
    const a=i*2.391+x*3.417+z,b=w*.299*k;
    const X=x+cos(a)*b,Z=z+sin(a)*b,H=y+v;
    m.beam([x,H-.114*h,z],[X,H+.073*h,Z],.133*k,0x5b4531,5);
    pineSpray(m,X,Z,H,w*.339*k,w*.293*k,h*(.239-.042*f),a);
  }
  pineSpray(m,x,z,y+.79*h,w*.224,w*.244,h*.213,z-x);
}
function mulch(m,x,z,y,w,d) {
  const n=10;
  const p=i=>{
    const a=TAU*i/n,r=.949+.122*cos(i*7.79+x);
    return [x+r*w*cos(a),y+.053,z+r*d*sin(a)];
  };
  for(let i=0;i<n;i++) {
    const P=p(i),Q=p((i+1)%n);
    m.tri(P,Q,[x,y+.068,z],tint(0x707046,.95+.078*cos(i*7.14)));
    if(i%2===0) {
      const [u,v,t]=mix(P,Q,.548);
      m.ring(u,t,.149,.102,v-.049,.11,.073,v+.089,tint(grey,1+.08*sin(i)),5);
    }else {
      for(let j=0;j<6;j++) {
        const [u,v,t]=mix(P,Q,j/6);
        m.tri([u-.068,v,t-.049],[u+.069,v,t+.032],[u+.1*sin(j),v+.17+.085*cos(i+j),t+.101],tint(0x637331,1+.21*cos(j*4.12)));
      }
    }
  }
}
export function anhwa(m) {
  const lower=.12,court=1.26,upper=2.34;
  earthCourt(m,-4.4,8.26,lower,-1.738,0xc6af8c);
  earthCourt(m,-17.15,-4.4,court,lower,0xc4ac88);
  earthCourt(m,-31.7,-17.15,upper,court,0xb7a481);
  slab(m,-2.5,11.635,4.197,1.95,-1.01,-4.18,0xb4a483,TEX.paving);
  slab(m,-2.5,16.29,4.33,2.56,-2.13,-4.18,0xbcab90,TEX.paving);
  courtStair(m,-2.5,8.26,3.633,-1.01,lower,6,.4);
  courtStair(m,-2.5,12.61,3.633,-2.13,-1.01,6,.4);
  courtStair(m,-2.5,-4.4,3.406,lower,court,6,.388);
  for(const x of [-6.6,9.18]) {
    const west=x<0;
    courtStair(m,x,-17.15,west?2.7:3.38,court,upper,6,.367);
    m.frame(x,west?-23.54:-23.75,0,()=>hillsideHall(m,west));
  }
  m.frame(7.32,-11.27,0,()=>pagoda(m,court));
  // A few deciduous trees and clipped shrubs break up the two stair walls.
  for(const [x,z,h,w] of [
    [-14.38,-13.94,3.35,2.45],[-1.14,-14.822,3.67,2.39],
    [16.79,-14.363,3.181,2.148],[20.93,-7.51,6.74,3.43]
  ])tree(m,x,z,court,h,w);
  for(const [x,z,h,w] of [
    [-15.217,-29.45,10.324,5.86],[-11.506,-30.52,8.614,6.117],
    [-8.86,-30.28,10.87,6.37],[-5.12,-30.73,9.57,5.84],
    [-1.38,-30.23,11.47,6.82],[2.193,-30.53,9.547,6.118],
    [5.31,-30.72,11.58,6.53],[8.44,-30.766,10.34,6.179],
    [11.69,-30.79,11.467,6.35],[15.13,-30.68,9.923,6.128],
    [18.79,-30.36,10.92,5.98],[22.041,-28.192,10.985,5.212],
    [-14.721,-24.104,8.574,4.798],[.921,-23.66,8.634,3.062],
    [19.877,-23.205,8.523,5.276],[22.514,-18.87,7.463,4.591]
  ])mountainPine(m,x,z,upper,h,w);
  for(let j=0;j<15;j++) {
    const x=-14.636+j*2.63,z=-30.88+.119*cos(j);
    pineSpray(m,x,z,upper-.033,2.165,.926,2.627+.406*sin(x*3.72),x);
    m.rect(x,z,2.629,1.331,upper+2.1);
  }
  for(const x of [-13.31,-9.25,3.69,8.5,12.862,16.9,21.735])
    hedge(m,x,-5.533,court,.958,.852+.128*sin(x),.836);
  for(const x of [-12.2,-3.557,2.33,13.341,20.462])
    hedge(m,x,-16.364,court,1.486,1.153+.128*cos(x),1.011);
  for(const [x,z,h,w] of [[-13.46,3.11,6.81,4.77],[20.53,.25,5.84,4.114]])
    mountainPine(m,x,z,lower,h,w);
  if(m.near) {
    for(const [x,z,w,d] of [
      [-14.38,-13.94,1.762,.886],[-1.14,-14.822,1.113,.886],[16.79,-14.363,1.547,.962],
      [20.93,-7.51,1.544,1.252]
    ])mulch(m,x,z,court,w,d);
    mulch(m,-13.46,3.11,lower,1.981,1.168);
    mulch(m,20.53,.25,lower,1.423,1.027);
    mulch(m,-14.721,-24.104,upper,1.029,1.879);
    mulch(m,.921,-23.66,upper,1.027,1.674);
    mulch(m,19.877,-23.205,upper,1.446,2.11);
    for(const x of [-15.6,-13.13,-8.258,-6.757,1,2.52,4.81,10.627,12.16,18.289,21.898,23.31]) {
      hedge(m,x,-4.138,lower,1.38,.197+.091*Math.abs(sin(x*1.25)),.548);
    }
  }
}
