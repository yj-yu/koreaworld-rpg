// Chongjin Youth Park. The old photograph shows the looped white rail
// and a tiled pavilion on the water. Dimensions, carpentry, paintwork
// and planted edges are estimates. See NORTH_PHOTOS.md.
import { workshop, footprint, plotHeight } from './north-display-kit.js';

const {PI,sin,cos,abs,ceil,round,min,max,hypot,floor}=Math;
const tau=2*PI,signs=[-1,1],white=0xffffff,limestone=0xe1d9bc,rail=0xfff9dc;
const deck=2.89,blue=0x31535b,lotus=0xbc5535,ochre=0xf7b555,sage=0x628c79;
const green=0x2a614f,tile=0x2c3c40,ash=0x434949;
const openwork=[4,4,185,68],slats=[196,4,142,68],keystone=[345,4,159,68];
const paving=[4,80,120,79],clay=[132,80,164,82],border=[304,80,200,36];
const rosette=[303,123,59,39],pine=[368,123,136,39];
const willow=[4,171,189,79],reeds=[202,171,137,79],grass=[346,171,156,79];

const hall=38.94,half=6.15;
function series(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)/16777216;
}

// A single atlas holds open ironwork, tile courses, painted brackets
// and the silhouette of the willows. Keep the openings transparent.
function finishMap(T,stage,current){
  const data=current?.image.data||new Uint8Array(512*256*4),rng=series(104399756);
  if(current)data.fill(0);
  function dot(x,y,ink){
    if(x<0||x>=511.5||y<0||y>=255.5)return;
    const i=((255-round(y))*512+round(x))*4;
    data[i]=ink>>16;data[i+1]=ink>>8;data[i+2]=ink;data[i+3]=255;
  }
  function fill(x,y,w,h,c){
    for(let i=0;i<w;i++)for(let j=0;j<h;j++)dot(x+i,y+j,c);
  }
  function point(x,y,r,c){
    for(let a=ceil(x-r);a<=x+r;a++)for(let b=ceil(y-r);b<=y+r;b++)
      if((a-x)**2+(b-y)**2<=r*r)dot(a,b,c);
  }
  function stroke(x,y,u,v,r,c){
    const n=ceil(hypot(u-x,v-y))||1;
    for(let i=0;i<=n;i++)point(x+(u-x)*i/n,y+(v-y)*i/n,r,c);
  }
  function curl(x,y,w,h,r,c){
    for(let i=0;i<128;i++){
      const t=tau*i/128;
      point(x+w*cos(t),y+h*sin(t),r,c);
    }
  }
  function grey(v){return round(v)*65793;}
  // White iron loops and petals alternate with runs of upright bars.
  for(const [x,y,w,h] of [openwork,slats]){
    for(const a of [x,x+w-4])fill(a,y,5,h,white);
    for(const b of [y,y+h-4])fill(x,b,w,5,white);
  }
  for(let i=0;i<3;i++){
    const x=35+i*61;
    curl(x,38,22,28,2.35,white);
    for(const f of signs){
      stroke(x-28,38-f*27,x+28,38+f*27,1.68,white);
      curl(x+f*17,38,11,8,1.44,white);
    }
    point(x,38,6,white);
  }
  for(let i=200;i<334;i+=13)fill(i,6,3,63,white);
  fill(194,13,146,4,white);
  // Stone facing, paving joints and tiles on the roof.
  function blocks([x,y,w,h],width,depth,value){
    for(let j=-2;j<h+3;j++)for(let i=-2;i<w+3;i++){
      const v=(j+depth)%depth,u=(i+width*3+floor(j/depth)*floor(width/2))%width;
      const noise=15*rng()+6*sin((i+j)*.44);
      dot(x+i,y+j,grey(v<1||u<1?129:v<2||u<2?248:value+noise));
    }
  }
  blocks(keystone,40,17,201);
  blocks(paving,40,26,214);
  for(let j=-2;j<85;j++)for(let i=-2;i<167;i++){
    const u=((i+14)%14)/14,v=(j+20)%20;
    const lip=abs(2*u-1);
    const tone=v<1?72:v<3?187:113+91*lip**3+18*cos(tau*u+.9);
    dot(132+i,80+j,grey(tone+13*rng()));
  }
  fill(302,78,204,41,green);
  for(let j=0;j<4;j++){
    const y=81+10*j;
    fill(303,y,202,2,ochre);fill(303,y+2,202,2,blue);
  }
  for(let i=0;i<10;i++){
    const x=314+i*20;
    for(const f of signs){
      stroke(x,87,x+f*10,98,2,rail);
      stroke(x,109,x+f*10,98,2,rail);
    }
    point(x,98,6,lotus);point(x,98,2,ochre);
  }
  fill(301,121,63,44,green);
  for(let i=0;i<8;i++){
    const t=tau*i/8;
    point(332+14*cos(t),142+10*sin(t),6.2,rail);
    point(332+14*cos(t),142+10*sin(t),4.3,sage);
  }
  point(332,142,11,lotus);point(332,142,6,ochre);
  fill(366,121,140,44,0xba9070);
  for(let i=0;i<234;i++){
    const a=367+107*rng(),b=123+36*rng();
    stroke(a,b,a+23*rng(),b+rng(),.688,i%3===0?0x91624c:0xc9a384);
  }
  const leaf=stage==='autumn'?[0x75532a,0x916c32,0xc99a45,0xcdb45c,0xd3c463]
    :stage==='spring'?[0x739942,0x799f3d,0x91ac4c,0x8cab49,0x98b266]
    :[0x52682c,0x647d3a,0x769045,0x859955,0x9faf61];
  for(let i=0;i<92;i++){
    const u=rng()*2-1,a=98+80*u,b=174+13*u*u;
    const length=(74-19*u*u)*(.66+.33*rng());
    const c=leaf[floor(5*rng())];
    for(let j=0;j<length;j+=1.82){
      const x=a+sin(j*.12+u)*1.18+u*7.55*j/length;
      stroke(x,b+j,x+1.6*cos(j),b+j+3.5,.9,c);
    }
  }
  for(const [x,y,w,h] of [reeds,grass]){
    for(let i=0;i<163;i++){
      const a=x+12+(w-24)*rng(),l=(.38+.55*rng())*h;
      const f=a+19*rng()-9,c=leaf[floor(5*rng())];
      stroke(a,y+h,f,y+h-l,1.29,c);
      if(i%7===0)stroke(f,y+h-l,f+.92,y+h-l-4,1.5,x===202?0x795331:0xecda88);
    }
  }
  fill(1,161,12,9,white);
  const map=current||new T.DataTexture(data,512,256);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function flat(kit,a,b,z,v,y,col,art){
  kit.face([a,y,v],[b,y,v],[b,y,z],[a,y,z],col,art);
}
function frame(kit,x,z,angle){
  const r=angle*PI/180,c=cos(r),s=sin(r);
  const at=(a,b)=>[x+a*c-b*s,z+a*s+b*c];
  const place=(a=0,b=0,t=0)=>{
    const [u,v]=at(a,b);
    kit.place(u,0,v,angle+t);
  };
  function block(a,b,w,d,h){
    const [u,v]=at(a,b);
    kit.add(u,v,angle,w,d,deck-.09,h+.09);
  }
  return {at,place,block};
}

function parapet(kit,wall,x0,x1,z,short=false){
  const len=x1-x0,n=ceil(len/2.61),w=len/n,mid=(x0+x1)*.5;
  wall.place();
  kit.box(mid,deck+.062,z,len,.124,.218,limestone);
  kit.box(mid,deck+.949,z,len,.081,.113,rail);
  for(let i=0;i<=n;i++){
    const x=x0+i*w;
    const end=i===0||i===n,d=end?.174:.104;
    kit.box(x,deck+.539,z,d,.918,d,rail);
    if(end)kit.box(x,deck+1.008,z,.239,.093,.236,rail);
    if(i<n)kit.front(x+w*.5,deck+.514,z,w-.074,.789,white,(i%3===1||short)?openwork:slats,.812);
  }
  wall.block(mid,z,len+.144,.206,1.049);
}
function bridge(kit,spec,index){
  const [x,z,angle,a,b,w]=spec,wall=frame(kit,x,z,angle);
  const length=b-a,tileCount=ceil(length/2.76);
  wall.place();
  kit.box((a+b)/2,deck-.228,0,length,.419,w*2,0xc5bfaa);
  for(let i=0;i<tileCount;i++){
    const u=a+i*length/tileCount,v=a+(i+1)*length/tileCount;
    flat(kit,u,v,-w,w,deck,i%3===0?0xfff1df:0xeae4d6,paving);
  }
  for(const f of signs)parapet(kit,wall,a+.3,b-.246,f*(w-.112));
  const bays=ceil(length/6.54);
  for(let i=1;i<bays;i++){
    const u=a+i*length/bays;
    kit.box(u,deck-.513,0,.619,.37,w*1.934,limestone);
    for(const f of signs)kit.box(u,1.813,f*(w-.679),.486,1.271,.511,0xada894);
  }
  kit.path(wall,a+.476,index===0?hall:b-.438);
  kit.walk(wall,a,b,w-.04);
}
function terrace(kit,first){
  const [x,z,angle]=first,[cx,cz]=frame(kit,x,z,angle).at(hall,0);
  const core=frame(kit,cx,cz,angle);
  core.place();
  kit.box(0,2.115,0,2*half,1.443,2*half,0xc7bfad);
  kit.box(0,deck-.104,0,12.352,.138,12.352,rail);
  for(let i=0;i<6;i++)for(let j=0;j<6;j++)
    flat(kit,-half+i*2.05,-half+(i+1)*2.05,-half+j*2.05,-half+(j+1)*2.05,deck,0xeee6da,paving);
  for(let k=0;k<4;k++){
    const side=frame(kit,cx,cz,angle+90*k);
    side.place();
    for(let i=-2;i<=2;i++)kit.front(2.46*i,2.049,half+.015,2.46,1.417,0xb9b7a9,keystone,.76);
    if(k===1){
      for(const f of signs)parapet(kit,side,f<0?-6:1.691,f<0?-1.691:6,6,true);
    }else parapet(kit,side,-6,6,6,true);
  }
  kit.walk(core,-half,half,half);
  return {cx,cz,angle};
}

// Painted ties are visible from the deck. Leave a walk all the way
// around the pillars and a clear opening facing the long bridge.
function pavilion(kit,seat){
  const {cx,cz,angle}=seat;
  const frame0=frame(kit,cx,cz,angle);
  for(const f of signs)for(const g of signs){
    const x=f*3.38,z=g*3.38;
    frame0.place(x,z);
    kit.box(0,deck+.18,0,.781,.36,.781,limestone);
    kit.barrel(0,0,[[deck+.341,.418,0xbcb69a],[deck+.506,.357,rail],[deck+.554,.347,0x833f25],
      [5.925,.263,green],[6.068,.298,sage],[6.167,.338,green],[6.366,.34,lotus],[6.531,.444]],10);
    frame0.block(x,z,.801,.801,3.86);
  }
  frame0.place();
  kit.box(0,6.958,0,7.56,.413,7.56,blue);
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)
    kit.face([i-.47,6.744,j-.47],[i+.47,6.744,j-.47],[i+.47,6.744,j+.47],[i-.47,6.744,j+.47],white,rosette);
  for(let k=0;k<4;k++){
    const wall=frame(kit,cx,cz,angle+k*90);
    wall.place();
    kit.box(0,6.432,3.363,7.792,.367,.37,green);
    kit.box(0,6.757,3.362,8.106,.219,.612,lotus);
    kit.front(0,6.441,3.554,7.744,.342,white,border);
    kit.front(0,6.441,3.17,7.744,.342,white,border);
    for(let i=-3;i<=3;i++){
      const x=i*1.12;
      kit.box(x,6.629,3.931,.364,.238,1.136,green);
      kit.box(x,6.813,4.208,.272,.169,1.165,sage);
      kit.front(x,6.623,4.504,.361,.248,white,rosette);
      kit.front(x,6.813,4.798,.271,.173,white,rosette);
    }
    if(k!==1){
      kit.box(0,deck+.449,3.42,5.973,.128,.597,0x873626,pine);
      for(const f of signs)kit.box(f*2.118,deck+.195,3.42,.23,.412,.385,lotus);
      wall.block(0,3.42,5.973,.597,.53);
    }
    roof(kit);
  }
  frame0.place();
  kit.barrel(0,0,[[9.23,.315,tile],[9.39,.368,rail],[9.49,.343,tile],
    [9.63,.166,ochre],[9.847,.229,ochre],[10.247,.035]],10);
}

// One of four curved faces. With square hips the same point is used
// on either side of a ridge. Two white bands pick out the lifted eaves.
function roof(kit){
  const rows=[[.199,9.382],[1.13,8.504],[2.387,7.775],[3.76,7.42],[4.82,7.237],[5.557,7.197]];
  const lift=(u,w)=>.753*u**4*(w/5.557)**2;
  function pt(i,t,h=0){
    const [w,y]=rows[i];
    return [w*t,y+h+lift(t,w),w];
  }
  for(let j=0;j<16;j++){
    const a=j/8-1,b=a+.125;
    for(let i=1;i<rows.length;i++){
      const uv=[clay[0]+(j%4)*41,clay[1],41,clay[3]];
      kit.face(pt(i,a),pt(i,b),pt(i-1,b),pt(i-1,a),0x6b797b,uv,.82);
    }
    const p=(u,h)=>pt(5,u,h);
    kit.face(p(a,-.424),p(b,-.424),p(b,0),p(a,0),green);
    for(const [h,col]of [[-.086,limestone],[-.32,lotus],[-.395,rail]]){
      const at=(u,y)=>[5.557*u,p(u,h)[1]+y,5.572];
      kit.face(at(a,0),at(b,0),at(b,.061),at(a,.061),col);
    }
    const left=pt(3,a,-.525),right=pt(3,b,-.525);
    kit.face(left,right,p(b,-.424),null,blue);
    kit.face(left,p(b,-.424),p(a,-.424),null,blue);
    for(let i=0;i<2;i++){
      const t=a+i*.0625+.032;
      // A rafter follows the rise towards the corner. Its painted
      // end is visible from the boat side and its belly from the hall.
      const root=pt(3,t,-.564),tip=pt(5,t,-.489);
      function end(v,w,h){return [v[0]+w,v[1]+h,v[2]];}
      const l=end(root,-.069,0),r=end(root,.069,0),u=end(tip,-.081,0),v=end(tip,.081,0);
      kit.face(l,r,v,u,i===0?green:sage);
      kit.face(l,u,end(tip,-.081,.117),end(root,-.069,.117),green);
      kit.face(v,r,end(root,.069,.117),end(tip,.081,.117),green);
      kit.front(tip[0],tip[1]+.059,tip[2]+.009,.162,.118,white,rosette);
      kit.front(tip[0],tip[1]+.286,tip[2]+.022,.138,.096,ochre);
    }
  }
  for(let i=1;i<rows.length;i++){
    const at=(i,x,h)=>{const [u,y,v]=pt(i,1);return [u-x,y+h,v+.021];};
    kit.face(at(i-1,.24,.054),at(i,.24,.054),at(i,0,.287),at(i-1,0,.287),ash);
    kit.face(at(i,.24,.054),at(i,0,.287),at(i,0,-.042),at(i,.257,-.042),limestone);
  }
  kit.barrel(5.54,5.54,[[7.799,.211,tile],[8.139,.22,rail],[8.262,.125,ash],[8.535,.069]],8);
}

// The August 2022 view shows a long pale rectangle with a dark edge
// on the east island. A shallow pitched canopy is an interpretation.
function overlook(kit){
  const side=frame(kit,454.71,566.63,-36.27);
  side.place();
  kit.box(0,2.485,0,18.32,.72,12.16,0xaea48f);
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
    const u=-9.16+i*2.29,v=-6.08+j*2.432;
    flat(kit,u,u+2.29,v,v+2.432,deck,j&&j<4?0xcec8b4:rail,paving);
  }
  kit.walk(side,-9.16,9.16,6.08);
  // Leave an open bay in line with the footbridge.
  for(const u of [-6.21,-2.07,2.07,6.21]){
    for(const s of signs){
      kit.box(u+s*1.071,deck+.228,2.496,.176,.481,.624,limestone);
      kit.box(u+s*1.071,deck+.583,2.739,.072,.861,.071,blue);
    }
    for(const f of signs){
      kit.box(u,deck+.48,2.448+f*.138,3.12,.114,.243,0xb83a28);
      kit.box(u,deck+.81+f*.098,2.724,3.12,.164,.081,0xc03921);
    }
    side.block(u,2.55,3.16,.747,1.016);
  }
  const fascia=0x955442,steel=0x548580,ridge=deck+4.054,lip=deck+3.12;
  for(const u of [-8.28,-4.14,4.14,8.28]){
    for(const f of signs){
      const v=f*3.376;
      kit.box(u,deck+.223,v,.492,.456,.492,0xb6b6aa);
      kit.box(u,deck+.494,v,.526,.106,.526,limestone);
      kit.box(u,deck+1.74,v,.219,2.505,.219,steel);
      kit.box(u,deck+2.839,v,.317,.268,.317,rail);
      side.block(u,v,.487,.487,3.2);
      for(const s of signs){
        const p=u+.118*s;
        if(abs(p)>8.3&&p*s>0)continue;
        kit.face([p,deck+2.29,v],[p+.612*s,deck+2.898,v],
          [p+.386*s,deck+2.898,v],[p,deck+2.507,v],steel);
      }
    }
    kit.box(u,deck+2.978,0,.213,.238,8.162,rail);
    kit.face([u,deck+3.05,-4.21],[u,deck+3.05,4.21],[u,ridge,0],null,0xd0cfb7);
  }
  for(const f of signs){
    // Raised seams on the two falls. Cap the gable and eaves so the
    // roof has a visible thickness from either side of the island.
    kit.box(0,deck+3.015,f*3.376,18.271,.247,.233,steel);
    kit.box(0,lip-.029,f*4.351,18.933,.172,.145,fascia);
    kit.box(0,lip+.043,f*4.39,18.962,.061,.179,rail);
    for(let j=0;j<32;j++){
      const a=-9.399+j*.58744,b=a+.58744;
      const slope=(x,y,h,k,col)=>{
        kit.face([x,ridge+h,0],[y,ridge+k,0],
          [y,lip+k,f*4.365],[x,lip+h,f*4.365],col);
      };
      slope(a,b-.066,0,0,j%5===0?0xa6b8b1:0xb3c4b9);
      slope(b-.066,b-.041,0,.051,0x94a9a6);
      slope(b-.041,b,.051,0,rail);
    }
    for(const s of signs){
      const u=s*9.4;
      kit.face([u,lip,f*4.365],[u,ridge,0],[u,ridge-.193,0],[u,lip-.193,f*4.365],rail);
    }
  }
  kit.box(0,ridge+.017,0,18.896,.103,.229,white);
}

// Trunks taper between the bank and each low fork. Retain the forks
// in winter and bring back hanging shoots when the local trees leaf out.
const grove=[
  [246,360,7.9],[243,374,8.6],[239,398,7.2],[259,414,8.1],[251,428,6.3],
  [215,359,7.3],[201,377,6.6],[211,390,8.1],[230,412,9.1],
  [294,469,7.4],[306,483,8.4],[316,497,7.6],[325,515,7.1],
  [315,527,8.2],[299,514,7.3],[286,496,8.7],[276,481,6.5],
  [465,555,7.3],[467,566,6.4],[459,577,6.8],[444,566,7.2],[446,555,7.5],
  [314,313,7.8],[335,325,6.7],[303,302,8.1],[351,348,8.8],[362,357,8.4]
];
function limb(kit,a,b,r,t,n){
  const point=(p,w,i)=>{
    const v=tau*i/n;
    return [p[0]+w*cos(v),p[1],p[2]-w*sin(v)];
  };
  for(let i=0;i<n;i++){
    const col=i%3===0?0x71563e:0x5b4a38;
    kit.face(point(a,r,i),point(a,r,i+1),point(b,t,i+1),point(b,t,i),col,null,.69);
  }
}
function willowTree(kit,crowns,x,z,size,rng){
  const h=kit.level(x,z),fork=[x+.21,h+size*.278,z-.121];
  kit.add(x,z,0,.54,.54,h-.31,3.135);
  limb(kit,[x,h-.41,z],fork,.303,.199,6);
  for(let k=0;k<5;k++){
    const t=k*1.257+.561*rng(),c=cos(t),s=sin(t);
    const shoulder=[x+1.323*c,h+size*.47,z+1.255*s];
    const crown=[x+2.247*c,h+size*(.645+.146*rng()),z+2.128*s];
    limb(kit,fork,shoulder,.149,.096,5);
    limb(kit,shoulder,crown,.096,.038,4);
    for(const f of signs){
      const l=t+f*.44;
      limb(kit,shoulder,[x+3.088*cos(l),crown[1]-.288,z+2.69*sin(l)],.062,.018,3);
    }
    crowns.push([...crown,.74+size*.1,t]);
  }
}
function fronds(kit,x,y,z,r,t){
  const top=[x,y+r*.542,z];
  function at(k,scale,d){
    const u=k*tau/7+t;
    return [x+r*scale*cos(u),y+d,z+r*scale*sin(u)];
  }
  for(let i=0;i<7;i++){
    const a=at(i,1,-.285),b=at(i+1,1,-.285);
    const h=-r*(1.3+.47*sin(2.6*i+t));
    kit.face(top,b,a,null,white,grass,.93);
    kit.face(at(i,1.296,h),at(i+1,1.296,h),b,a,white,willow,.741);
  }
}
const clumps=[
  [261,377],[266,386],[208,352],[222,341],[265,427],[270,446],
  [296,456],[314,472],[331,494],[338,514],[311,537],[290,517],
  [463,545],[474,574],[448,581],[437,561],[306,327],[331,360],
  [275,300],[397,405],[414,442],[433,478],[482,499]
];
function* plant(kit){
  const rng=series(134112903),crowns=[];
  kit.place(0,0,0,0);
  for(let i=0;i<grove.length;i++){
    willowTree(kit,crowns,...grove[i],rng);
    if(i%7===3)yield;
  }
  kit.bare=kit.count;
  for(let i=0;i<crowns.length;i++){
    fronds(kit,...crowns[i]);
    if(i%25===12)yield;
  }
  for(const [x,z] of clumps){
    for(let i=0;i<7;i++){
      const a=x+5.5*rng()-2.75,b=z+4*rng()-2;
      const h=kit.level(a,b);
      if(h>2.61||h<.901)continue;
      kit.place(a,max(1.371,h-.134),b,rng()*181);
      const height=.943+.536*rng();
      kit.front(0,height*.5,0,1.9,height,white,reeds,.721);
      kit.face([0,0,-.89],[0,0,.89],[0,height,.89],[0,height,-.89],white,reeds,.796);
    }
  }
}

// Express every floor and collision in the same frame as the mesh.
// The two bridges with island access remain dry above the bank as well.
export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {spans}=site,ox=249000,oz=-468000,posts=[],floors=[],walks=[];
  const surface={x0:ox+207,z0:oz+284,x1:ox+489,z1:oz+595};
  let done=false,mesh,job;
  let season,lastDay,stage='summer',bare;
  function watch(read,now=Date.now()){
    if(done||!read)return;
    const day=floor((now+32400000)/86400000);
    if(season===read&&lastDay===day)return;
    season=read;lastDay=day;
    const {k}=read(now,site.lat,site.y);
    if(stage===k)return;
    stage=k;
    if(mesh){
      if(k!=='bare')finishMap(T,k,mesh.material.map);
      const g=mesh.geometry;
      g.setDrawRange(0,k==='bare'?bare:g.index.count);
    }
  }
  surface.floor=(px,pz)=>{
    if(!mesh||done)return;
    for(const {x,z,c,s,w,d} of floors){
      const u=px-x,v=pz-z;
      if(abs(u*c+v*s)<=w&&abs(v*c-u*s)<=d)return deck;
    }
  };
  function* build(level){
    const kit=workshop(T,256,[6,165,0,0]);
    kit.level=(x,z)=>level(x+ox,z+oz);
    kit.add=(x,z,angle,w,d,y,h)=>posts.push(footprint({x:ox+x,z:oz+z,y,angle},w*.5,-d*.5,d*.5,h));
    kit.walk=(basis,a,b,d)=>{
      const [u,v]=basis.at((a+b)*.5,0),[p,q]=basis.at(b,0),w=(b-a)*.5;
      floors.push({x:ox+u,z:oz+v,c:(p-u)/w,s:(q-v)/w,w:w+.035,d});
    };
    kit.path=(basis,a,b)=>{
      const [u,v]=basis.at(a,0),[p,q]=basis.at(b,0);
      walks.push([ox+u-site.x,oz+v-site.z,ox+p-site.x,oz+q-site.z]);
    };
    for(let i=0;i<spans.length;i++){
      bridge(kit,spans[i],i);
      yield;
    }
    overlook(kit);
    const hall=terrace(kit,spans[0]);
    pavilion(kit,hall);
    yield;
    yield* plant(kit);
    const geometry=kit.finish();
    bare=geometry.index.array.indexOf(kit.bare);
    geometry.setDrawRange(0,stage==='bare'?bare:geometry.index.count);
    const material=new T.MeshLambertMaterial({map:finishMap(T,stage),side:T.DoubleSide,vertexColors:true,alphaTest:.417});
    mesh=new T.Mesh(geometry,material);
    mesh.name='KP Chongjin lake';
    mesh.position.set(ox,0,oz);
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.receiveShadow=true;
    collider?.addExtra(posts);
    scene.add(mesh);
  }
  const ready=terrain(249,-468).then(tile=>{
    if(done)return;
    job=build(plotHeight(249,-468,tile));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline preview */ }
  });
  return {ready,surface,watch,get walks(){return mesh&&!done?walks:null;},dispose(){
    if(done)return;
    done=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(posts);
    scene.remove(mesh);
    // This display owns every attribute. Avoid paging the geometry
    // back in from storage just to dispose of it after a crossing.
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=job=null;
  }};
}
