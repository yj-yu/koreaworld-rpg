// The lane west from Migok-ri, Sariwon. See NORTH_PHOTOS.md for the
// harvest approach, field boundaries and what the 10 m grid cannot show.
import { workshop, footprint, plotHeight } from './north-display-kit.js';

const {PI,cos,sin,sqrt,abs,min,max,floor,round,ceil,hypot}=Math;
const tau=2*PI,signs=[-1,1],white=0xffffff,cream=0xfbf3db,scarlet=0xcb332c;
const enamel=0x28615e,iron=0x26363b,silver=0xc6c5ae,stem=0x57763e;
const cosmos=[4,37,182,55],grain=[4,3,408,28],gold=[322,37,92,55];
const stream=[433,224,72,20];
const bloom=[424,4,84,87];
const autumnSign=[4,99,291,40],villageSign=[305,99,197,40];
const crop=[4,147,114,104],straw=[129,147,87,49],beds=[129,203,87,48],earth=[226,147,93,104];
const petals=[0xf785b7,0xe84794,0xffdce1,0xdc6da1,0xfff7ed];
const spokes=[328,148,94,94],basket=[431,147,76,68];
export function randomSeries(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
}

// Stroke lettering so a local Korean font is optional. The short sign
// identifies the farm. Only the left-hand harvest board is legible in full.
const strokes={
  모:[[3,2,16,2,16,10,3,10,3,2],[9.5,10,9.5,17],[1,17,18,17]],
  두:[[16,2,3,2,3,9,16,9],[1,12,18,12],[9.5,12,9.5,18]],
  다:[[9,3,2,3,2,15,10,15],[14,1,14,18],[14,8,18,8]],
  가:[[1,3,10,3,9,9,6,13,1,16],[14,1,14,18],[14,8,18,8]],
  을:[[9.5,4,5.9,2.7,0],[1,9,18,9],[3,12,16,12,16,15,3,15,3,18,16,18]],
  걷:[[1,2,10,2,9,7,4,10],[10,6,15,6],[15,1,15,11],[15,13,4,13,4,18,16,18]],
  이:[[6,9,4.2,6.3,0],[15,1,15,18]],
  전:[[1,2,11,2],[6,2,5,6,1,10],[6,5,11,10],[10,6,16,6],[16,1,16,12],[4,13,4,18,16,18]],
  투:[[16,2,3,2,3,9,16,9],[3,5.5,15,5.5],[1,12,18,12],[9.5,12,9.5,18]],
  에:[[4.5,9,3.6,6.1,0],[8,8,12,8],[12,2,12,17],[17,1,17,18]],
  로:[[3,2,16,2,16,6,3,6,3,11,16,11],[9,11,9,17],[1,17,18,17]],
  '!':[[9,2,9,12],[9,16,9,17]],
  미:[[2,3,10,3,10,15,2,15,2,3],[15,1,15,18]],
  곡:[[3,2,16,2,16,8],[9,6,9,10],[1,10,18,10],[3,13,16,13,16,18]],
  농:[[3,1,3,6,16,6],[9,6,9,9],[1,9,18,9],[9.5,15,5.9,3,0]],
  장:[[1,2,11,2],[6,2,5,6,1,10],[6,5,11,10],[14,1,14,11],[14,6,18,6],[9.5,15,5.9,3,0]]
};

function paint(map,stage){
  const pixels=map.image.data,rng=randomSeries(178262155);
  const peak=stage==='ripe'||stage==='cut';
  const growing=stage==='green'||stage==='ripe';
  const green=growing||stage==='plant';
  pixels.fill(0);
  function dot(x,y,ink){
    const i=((255-round(y))*512+round(x))*4;
    pixels[i]=ink>>16;pixels[i+1]=ink>>8;pixels[i+2]=ink;pixels[i+3]=255;
  }
  function spot(x,y,r,ink){
    for(let a=ceil(x-r);a<=x+r;a++)for(let b=ceil(y-r);b<=y+r;b++)
      if((a-x)**2+(b-y)**2<=r*r)dot(a,b,ink);
  }
  function line(x,y,d,e,r,ink){
    const n=ceil(max(abs(x-d),abs(y-e)))||1;
    for(let i=0;i<=n;i++)spot(x+(d-x)*i/n,y+(e-y)*i/n,r,ink);
  }
  function rect(x,y,w,h,ink){
    for(let a=x;a<x+w;a++)for(let b=y;b<y+h;b++)dot(a,b,ink);
  }
  function sign([x,y,w,h],message){
    rect(x-2,y-2,w+4,h+4,0x942421);
    rect(x+1,y+1,w-2,h-2,0xf6dcac);
    rect(x+2,y+2,w-4,h-4,0xc62622);
    const span=message.replaceAll(' ','').length+(message.split(' ').length-1)*.21;
    const step=min(38,(w-12)/span),dy=(h-10)/19;
    let left=x+(w-step*span)*.5+.075*step;
    for(const char of message){
      if(char===' '){left+=step*.21;continue;}
      const dx=step*.043;
      for(const a of strokes[char]){
        if(a.length===5){
          for(let i=0;i<40;i++)
            spot(left+dx*(a[0]+a[2]*cos(i*tau/40)),y+5+dy*(a[1]+a[3]*sin(i*tau/40)),1.49,white);
        }else for(let i=2;i<a.length;i+=2)
          line(left+dx*a[i-2],y+5+dy*a[i-1],left+dx*a[i],y+5+dy*a[i+1],1.47,white);
      }
      left+=step;
    }
  }
  sign(villageSign,'미곡농장');
  sign(autumnSign,'모두다 가을걷이 전투에로!');

  // The field and its silhouette change together. Draw individual clumps
  // against wet earth at planting time and short stubble after cutting.
  for(let x=0;x<512;x++)for(let y=144;y<256;y++){
    let shade=floor(rng()*25)*0x10101,col;
    if(x<124){
      const furrow=(y+floor(1.5*sin(x/22)))%8<3;
      col=stage==='plant'?0x718f91:stage==='ripe'?0x967324:stage==='green'?0x3b5e22:0x79623d;
      if(furrow)shade+=0x0f1306;
    }else if(x<222){
      const w=(x+floor(2*sin(y/18)))%7;
      col=w<2?0x92703d:w===2?0xe3c78a:0xbb9458;
    }else if(x<324){
      // Twin wheel tracks in compacted earth, with a mottled centre.
      const t=abs(abs(x-272)-17+(y%42-21)*.048);
      col=t<2?0xbfbaae:t<4?0xccc6bc:0xdad5ca;
      if((x*7+y*15)%137===0)col=0xb3a994;
    }
    else if(x>=426&&y<220){
      if(x%7>2&&y%7>2)continue;
      col=(x+y)%2?0x656969:0x282b2c;
    }
    else continue;
    dot(x,y,col+shade);
  }
  for(let i=0;i<26;i++){
    const a=i*tau/26;
    line(375,195,375+46*cos(a),195+46*sin(a),.65,silver);
  }
  rect(425,221,87,27,0x556c62);
  for(let i=0;i<57;i++){
    const x=427+rng()*74,y=224+rng()*20;
    line(x,y,x+rng()*9,y+.36,.54,[0x708375,0x8e9e8a,0x6b8071,0x565f57][i%4]);
  }
  rect(439,248,73,8,white);
  for(let j=0;j<13;j++)for(let i=0;i<20;i++){
    const x=3+i*6+rng()*3,y=149+j*8+rng()*4;
    if(stage==='plant'){
      if(j%2!==0)continue;
      line(x-2,y,x+5,y,.61,0xadd7d3);
    }
    for(const f of signs)line(x,y,x+f*1.9,y-(growing?5:2.4),.84,
      !green?0xb7975e:stage==='ripe'?0xe8b84d:j%2?0x72a235:0x98b83b);
  }
  // Low rows of vegetables behind the flowers, green later than the rice.
  rect(125,199,96,57,stage==='bare'?0x8e724b:0x59662e);
  for(let i=0;i<9;i++)for(let j=0;j<6;j++){
    const x=129+i*10,y=205+j*9;
    if(j===0)line(x,201,x,254,3.45,stage==='bare'?0xaa8658:0x354826);
    if(stage==='bare')continue;
    const r=stage==='plant'?2.26:4;
    spot(x,y,r,0x436435);
    spot(x-r*.199,y+r*.185,r*.83,0x739739);
    spot(x+r*.244,y-r*.232,r*.477,j%2?0x96b85e:0x93ac54);
  }
  // Masked ribbons of rice and wayside flowers leave gaps for light.
  const leaves=[0x394d23,0x688239,0x789443,0x526d33];
  function stand(x,y,r){
    const t=x+(rng()-.5)*18,col=leaves[floor(rng()*4)];
    line(t,94,x,y,r,col);
    for(let j=0;j<3;j++){
      const h=y+(94-y)*(.2+j*.24),u=x+(t-x)*(h-y)/(94-y);
      line(u,h,u+(rng()-.5)*17,h-rng()*9,r*1.35,col);
    }
  }
  // Use a wide strip here. With over seven metres between corners, a
  // narrow texture would make each blade as thick as a fence post.
  const blades=randomSeries(76),seed=stage==='plant';
  const shoots=stage==='ripe'?[0xc18c35,0xefbe4f,0xffdb66,0xffe997]:
    green?[0x74aa42,0xa4c83a,0x89ab39,0xb9d84b]:[0xa88346,0xcda95b,0xe8c076,0xc9934e];
  const hills=19;
  for(let i=0;i<hills;i++){
    const base=14+i*21+blades()*4,cut=seed?11:growing?24:7;
    const h=cut*(.65+.33*blades());
    for(let j=0;j<(growing?15:7);j++){
      const x=base+blades()*5-2,lean=(blades()-.5)*(growing?24:10);
      const col=shoots[floor(blades()*4)],r=.72+blades()*.63;
      const tip=x+lean,t=32-h*(.63+.5*blades());
      const bend=x+lean*.37,y=t+h*.21;
      line(x,32,bend,y,r,col);
      line(bend,y,tip,t,.64,col);
      if(stage==='ripe'&&j%4===0){
        const sign=lean<0?-1:1;
        for(let k=0;k<6;k++)spot(tip+k*sign,t+k*k*.164,.93,k%2?0xffdf6c:0xffec96);
      }
    }
  }
  if(stage==='green'||peak){
    for(const [x,w,n]of [[14,159,112],[332,74,73]])
      for(let i=0;i<n;i++){
        const a=x+w*rng(),rise=(a-x)*PI/w,b=44+23*rng()+12*cos(rise)**2;
        stand(a,b,.524);
        if(i>n*.3){
          const ink=x>200?(i%2?0xe78818:0xfad453):[0xf995b3,0xf3d7e6,0xe56a92,0xc53679][i%4];
          for(let j=0;j<7;j++)spot(a+2.093*cos(j*tau/7),b+1.333*sin(j*tau/7),1.16,ink);
          spot(a,b,1.033,0xfcd449);
        }
      }
  }
  rect(419,0,93,95,0x946026);
  for(let i=0;i<159;i++){
    const u=424+rng()*82,v=5+rng()*85;
    for(let j=0;j<7;j++)spot(u+cos(j*tau/7)*2.8,v+sin(j*tau/7)*2.8,2.07,0xf6bd40);
    spot(u,v,1.94,0xce7925);
    spot(u-1,v-2,1.34,0xffeb85);
  }
  map.needsUpdate=true;
}
function atlas(T){
  const map=new T.DataTexture(new Uint8Array(512*256*4),512,256);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  return map;
}

// A folded pennant or petal needs a separate normal on each side
// of the crease. The second half turns the same swatch by 180 degrees.
function fold(kit,a,b,c,d,col,art){
  kit.face(a,b,c,null,col,art);
  const flip=art&&[art[0]+art[2],art[1]+art[3],-art[2],-art[3]];
  kit.face(c,d,a,null,col,flip);
}

// Small painted tubes for the bicycle frame and utility pole.
function rod(kit,a,b,r,col,n=5){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],l=hypot(x,y,z);
  const w=hypot(x,z),u=w?z/w:1,v=w?-x/w:0;
  function pt(p,i){
    const c=r*cos(i*tau/n),s=r*sin(i*tau/n)/l;
    return [p[0]+c*u+s*y*v,p[1]+s*w,p[2]+c*v-s*y*u];
  }
  for(let j=0;j<n;j++)kit.face(pt(a,j),pt(a,j+1),pt(b,j+1),pt(b,j),col);
}
function board(kit,x,z,width,art){
  const h=kit.level(x,z);
  kit.place(x,h,z,90);
  for(const f of signs){
    const u=f*width*.346;
    kit.box(u,.856,-.068,.093,2.122,.094,cream);
    kit.box(u,.167,-.068,.172,.558,.154,0xb9afa1);
    rod(kit,[u,1.35,-.113],[u,-.174,-.572],.032,enamel,4);
    kit.block(x+.067,z+u,.121,.101,h,h+1.912);
  }
  kit.box(0,1.576,0,width,.795,.102,0x934038);
  kit.front(0,1.576,.055,width-.05,.763,white,art);
  kit.box(0,1.992,-.014,width+.054,.047,.162,cream);
  kit.box(0,1.156,-.014,width+.054,.047,.131,enamel);
  kit.block(x,z,.089,width,h+1.16,h+2.014);
  kit.place(0,0,0,0);
}

// A parked utility bicycle with a rear carrier, wire basket and a bell.
function bicycle(kit,x,z){
  const y=kit.level(x,z)+.271,tyre=0x302f29,trim=0xd2cbb5;
  const tube=(a,b,r=.019,col=enamel,n=6)=>rod(kit,a,b,r,col,n);
  kit.place(x,y,z,0);
  for(const f of signs){
    const u=.565*f;
    function pt(i,r,d){
      const t=i*tau/24;
      return [u+r*cos(t),.338+r*sin(t),d];
    }
    kit.front(u,.338,0,.617,.617,white,spokes);
    for(let i=0;i<24;i++){
      kit.face(pt(i,.344,-.023),pt(i,.344,.023),pt(i+1,.344,.023),pt(i+1,.344,-.023),tyre);
      for(const d of signs){
        kit.face(pt(i,.344,d*.023),pt(i+1,.344,d*.023),pt(i+1,.31,d*.023),pt(i,.31,d*.023),tyre);
        kit.face(pt(i,.31,d*.023),pt(i+1,.31,d*.023),pt(i+1,.294,d*.012),pt(i,.294,d*.012),trim);
      }
      if(i>=2&&i<12){
        kit.face(pt(i,.369,-.036),pt(i+1,.369,-.036),pt(i+1,.369,.036),pt(i,.369,.036),enamel);
      }
    }
    tube([u,.338,-.08],[u,.338,.08],.031,trim);
    for(const d of signs){
      tube([u,.338,d*.053],f>0?[.378,.859,d*.034]:[-.213,.819,d*.032],.016);
      if(f<0){
        tube([u,.338,d*.051],[-.081,.284,d*.034],.016);
        tube([u,.338,d*.057],[-.699,.77,d*.084],.01,iron);
      }
    }
  }
  tube([-.21,.814,0],[.383,.796,0],.024);
  tube([-.08,.282,0],[.427,.722,0],.025);
  tube([-.08,.282,0],[-.249,.936,0],.026);
  tube([.408,.778,0],[.328,1.031,0],.023,trim);
  tube([.331,1.032,-.147],[.331,1.032,.147],.022,trim);
  kit.box(-.255,.953,0,.253,.073,.148,0x583321);
  kit.box(-.14,.962,0,.146,.054,.074,0x694029);
  tube([-.607,.309,-.071],[-.073,.256,-.071],.038);
  tube([-.587,.363,-.071],[-.084,.373,-.071],.021);
  tube([-.079,.284,-.088],[-.079,.284,.077],.091,iron,10);
  for(const f of signs){
    tube([.331,1.032,f*.147],[.248,1.075,f*.195],.018,trim);
    tube([.248,1.075,f*.195],[.132,1.093,f*.222],.024,tyre);
    tube([-.079,.284,f*.097],[-.079+f*.099,.284+f*.128,f*.101],.015,trim);
    kit.box(-.079+f*.099,.284+f*.128,f*.148,.091,.029,.107,tyre);
    kit.box(-.54,.771,f*.069,.437,.028,.022,iron);
  }
  kit.barrel(.302,-.139,[[1.053,.039,trim],[1.089,.035,trim],[1.102,.012]],8);
  for(let j=0;j<5;j++)kit.box(-.746+j*.102,.77,0,.034,.027,.191,iron);
  kit.box(-.769,.732,0,.033,.066,.082,scarlet);
  // Widen the wire basket towards the rim. Keep it open from above.
  kit.box(.568,.786,0,.217,.022,.294,iron);
  for(const f of signs){
    const u=.568+f*.11,a=.568+f*.157,z=f*.147,b=f*.192;
    kit.face([u,.787,-.147],[u,.787,.147],[a,1.022,.192],[a,1.022,-.192],white,basket);
    kit.face([.458,.787,z],[.678,.787,z],[.725,1.022,b],[.411,1.022,b],white,basket);
    kit.box(a,1.021,0,.018,.023,.388,iron);
    kit.box(.568,1.021,b,.32,.023,.019,iron);
    tube([.545,.388,f*.051],[.623,.792,f*.124],.009,iron,4);
    // Brake levers and the two loops of cable below the handlebars.
    tube([.286,1.069,f*.176],[.161,1.041,f*.187],.009,trim,4);
    const cable=[[.291,1.068,f*.17],[.397,1.1,f*.125],[.481,.998,f*.08],
      [.462,.869,f*.062],[.427,.725,f*.053]];
    for(let j=1;j<cable.length;j++)tube(cable[j-1],cable[j],.006,iron,4);
  }
  tube([.673,.717,0],[.758,.717,0],.041,iron,8);
  tube([.759,.717,0],[.769,.717,0],.039,cream,8);
  tube([.696,.703,0],[.567,.608,0],.011,iron);
  kit.box(-.638,.217,.042,.081,.041,.042,0xe5973b);
  kit.box(.656,.497,.042,.081,.041,.042,0xe5973b);
  tube([.457,.797,-.041],[.383,.864,0],.017,iron);
  tube([-.15,.303,-.052],[-.32,-.045,-.254],.015,iron);
  kit.place(0,0,0,0);
  kit.block(x,z,1.84,.498,y,y+1.114);
}

// The entry mast carries two crossarms and a vertical string of pennants.
// At a distance keep just the two thin lines sagging between field posts.
function utility(kit){
  const x=31.1,z=-4.647,y=kit.level(x,z),top=y+8.46;
  for(const f of signs){
    kit.box(x,y+4.13,z+f*.119,.096,8.74,.053,enamel);
    kit.box(x,top+f*.368,z,.072,.069,1.545,enamel);
    for(const k of signs){
      const h=top+f*.368,d=z+k*.635;
      kit.barrel(x,d,[[h,.042,iron],[h+.133,.041,silver],[h+.156,.081,cream],[h+.197,.048]],6);
    }
  }
  for(let i=0;i<24;i++)
    kit.box(x,y+.146+.341*i,z,.06,.052,.264,enamel);
  kit.box(x,y+.213,z,.492,.795,.573,0xafa997);
  kit.box(x,top+.613,z,.102,1.814,.094,enamel);
  kit.block(x,z,.494,.572,y,top+.48);
  rod(kit,[x,top-.37,z+.727],[x-.11,y+.397,z+.779],.012,iron);
  function pennant(x,h,z,w){
    fold(kit,[x,h,z],[x+w*.27,h-.05,z+w*.63],[x+w*.49,h-w*.28,z+w],[x+w*.22,h-w*.67,z+w*.54],scarlet);
    kit.face([x,h,z],[x+w*.22,h-w*.67,z+w*.54],[x,h-w*.57,z],null,scarlet);
  }
  pennant(x,top+1.41,z,.812);
  for(let i=0;i<11;i++)pennant(x-i*.01,top-.76-i*.641,z+.732+i*.003,i%2===1?.394:.482);
  let a=x,b=top+.562,prev=z;
  for(let i=1;i<=4;i++){
    const u=x+51*i,v=i===1?z:-7.662,h=kit.level(u,v),k=h+7.68;
    kit.box(u,h+3.72,v,.166,8.11,.171,0x8b8b7d);
    kit.box(u,k-.063,v,.097,.109,1.472,iron);
    kit.block(u,v,.17,.18,h,k);
    for(const f of signs){
      function p(t,d){return [a+t*(u-a),b+(k-b)*t-2.266*t*(1-t)+d,prev+(v-prev)*t+.636*f];}
      for(let j=0;j<6;j++)kit.face(p(j/6,0),p(j/6,.033),p((j+1)/6,.033),p((j+1)/6,0),iron);
    }
    a=u;b=k;prev=v;
  }
}

// A low white foot, a fluted ochre and green body and the cap of flowers
// are separate pieces. Only the clay vessel remains through the cold.
function urn(kit,z){
  const y=kit.level(0,z)+.274;
  kit.barrel(0,z,[[y-.123,.613,0xa18b73],[y+.087,.633,cream],[y+.141,.594,0xb24a32],
    [y+.207,.524,cream],[y+.357,.504,0xac422b],[y+.424,.58,0x724b29],[y+.459,.552]],16);
  for(let i=0;i<24;i++){
    const point=(j,r,h)=>[r*cos(j*PI/12),y+h,z+r*sin(j*PI/12)];
    kit.face(point(i,.537,.435),point(i+1,.537,.435),point(i+1,.318,1.066),point(i,.318,1.066),
      i%2===0?0x42786a:0xe2a448,null,.76);
  }
  kit.barrel(0,z,[[y+1.035,.354,0xc18a44],[y+1.105,.354,0x6b543f],[y+1.106,.308]],16);
  kit.block(0,z,1.085,1.061,y,y+1.108);
}
function crown(kit,z,rng){
  const y=kit.level(0,z)+.274;
  kit.barrel(0,z,[[y+1.098,.274,0x537337],[y+1.243,.471,0x425c32],[y+1.286,.725]],12);
  function p(a,b,r=.808){
    return [r*cos(a)*cos(b),y+1.305+.807*r*sin(b),z+r*sin(a)*cos(b)];
  }
  for(let i=0;i<14;i++){
    const a=i*tau/14,t=(i+1)*tau/14;
    for(let j=0;j<4;j++){
      const h=j*PI/8,k=h+PI/8;
      kit.face(p(a,h),p(t,h),p(t,k),j===3?null:p(a,k),j?white:0xffdfae,bloom,.78);
    }
    // Break the smooth dome with clumps of florets at different radii.
    for(let k=0;k<4;k++){
      const u=a+.3*rng(),b=k*.349+rng()*.213-.135;
      const dye=k%2?0xfcce38:0xe89a14;
      for(let m=0;m<6;m++){
        const pt=t=>p(u+.081*cos(t*PI/3),b+.096*sin(t*PI/3),.834);
        kit.face(p(u,b,.892),pt(m),pt(m+1),null,m%2===0?0xffe669:dye);
      }
    }
  }
}

// Close stems, leaves and curved petals sit in front of the denser
// cut-out clumps. Never span either of the two field entrances.
function blossom(kit,x,z,h,r,ink,rng){
  const y=kit.level(x,z)+.223,d=(rng()-.5)*.34,a=rng()*tau;
  const mid=[x+d*.23,y+h*.528,z-d*.383];
  const bud=[x+d,y+h,z+d*.667];
  for(const [p,q]of [[[x,y-.031,z],mid],[mid,bud]]){
    kit.face(p,[p[0]+.018,p[1],p[2]],q,[q[0]-.016,q[1],q[2]],stem);
  }
  for(const f of signs){
    const [u,v,b]=mid;
    fold(kit,mid,[u+.041*f,v+.079,b+.073*f],[u+.122*f,v+.174,b+.085*f],[u+.085*f,v+.078,b+.014*f],0x659239);
  }
  const pt=(t,r,h)=>[bud[0]+r*cos(t),bud[1]+.63*r*sin(t+a)+h,bud[2]+r*sin(t)];
  for(let j=0;j<8;j++){
    const t=j*PI/4;
    fold(kit,bud,pt(t-.358,r*.921,r*.226),pt(t+.009,r,r*.353),pt(t+.36,r*.96,r*.187),ink);
  }
  for(let j=0;j<4;j++)kit.face(pt(0,0,r*.24),pt(j*PI*.5,r*.245,r*.125),pt((j+1)*PI*.5,r*.245,r*.125),null,0xffbe24);
}
function verge(kit,rng){
  const leaning=randomSeries(191014);
  for(const f of signs){
    for(const [a,b,width,tall,art,count]of [[-33,-1.03,2.57,1.071,cosmos,3],[1.13,7.51,1.44,.982,cosmos,2],
      [12.68,29.77,1.593,.71,gold,2],[32.49,116.067,.985,.634,gold,2]]){
      const n=ceil((b-a)/2.17);
      for(let i=0;i<n;i++)for(let j=0;j<count;j++){
        const x=a+i*(b-a)/n,u=x+(b-a)/n;
        const z=f*(3.03+width*(.134+j/count)+.217*leaning());
        const v=z+(leaning()-.5)*.66*f;
        const l=kit.level(x,z)+.214,r=kit.level(u,v)+.214,h=tall*(.781+rng()*.32);
        const m=x-.346*leaning(),q=u+.417*leaning(),lean=(leaning()-.5)*.45;
        // Keep a cart bay on the north shoulder. Sample both rows even
        // in the bay so the rest of the lane keeps the same flowers.
        const bay=f>0&&x>=25&&x<30;
        if(!bay)kit.face([m,l-.064,z],[q,r-.048,v],[q+.186,r+h,v+lean],[m+.186,l+h,z+lean],white,art,.741);
        if(i%2===0||art===cosmos){
          const y=kit.level(u,z)+.211;
          const c=u-.255-.671*leaning(),d=c-.711*f,q=z-.126*f,w=z+.991*f;
          if(!bay)kit.face([c,y-.092,q],[d,y-.092,w],[d+.176,y+h,w-.142],[c+.176,y+h,q-.142],white,art,.78);
        }
      }
    }
    for(let j=0;j<39;j++)
      blossom(kit,-21.24+rng()*20.28,f*(2.967+rng()*.56),.762+rng()*.342,.056+rng()*.035,petals[j%5],rng);
  }
}

// Small pale headwalls stand at the crossings in the panorama. The
// sliding panel and hand wheel are an interpretation of the visible box.
function sluice(kit,x){
  const z=-6.165,y=kit.level(x,z),cement=0xcac4ae;
  kit.place(x,y,z,90);
  for(const d of signs){
    kit.box(d*1.05,.298,0,.351,.824,.865,cement);
    kit.box(d*1.05,.756,0,.411,.104,.921,cream);
    kit.box(d*1.041,.866,0,.145,.217,.139,enamel);
    kit.box(d*.896,.459,.064,.056,.696,.099,0x523f33);
  }
  kit.box(0,.301,0,1.769,.572,.101,0x506951);
  for(const h of [.165,.394,.578])kit.box(0,h,.069,1.746,.052,.065,enamel);
  kit.box(0,.96,0,2.238,.101,.174,enamel);
  kit.box(0,.636,0,.185,.151,.163,enamel);
  kit.barrel(0,0,[[.655,.032,silver],[1.387,.034,iron],[1.426,.048]],8);
  for(let j=0;j<12;j++){
    const p=(t,r)=>[r*cos(t*PI/6),1.321,r*sin(t*PI/6)];
    rod(kit,p(j,.23),p(j+1,.23),.029,scarlet,5);
    if(j%4===0)rod(kit,p(j,0),p(j,.226),.018,iron,5);
  }
  kit.place(0,0,0,0);
  kit.block(x,z,.83,2.412,y,y+1.433);
}

// The underlying lane remains the shared road for drivers and walkers.
// Fit the packed earth over its crown and the two 13 cm shoulders. Stop
// before the main route, retaining the junction and surface levels.
function lane(kit){
  const start=-38.46;
  const at=(u,v,h)=>[u,kit.level(u,v)+h,v];
  for(let j=0;j<60;j++){
    const a=start+5*j,b=a+5;
    const tone=j<8?0xf0e6d3:0xe1c397;
    const half=2.714;
    kit.face(at(b,-half,.145),at(b,half,.145),at(a,half,.145),at(a,-half,.145),tone,earth);
    for(const f of signs){
      const z=f*half,v=f*2.762,w=f*(4.777+.108*cos(j*1.726));
      const y=f*(4.777+.108*cos((j+1)*1.726));
      const tint=j<8?0xc5ac7f:j%3===1?0xa1905d:0xb29b68;
      kit.face(at(a,z,.145),at(b,z,.145),at(b,v,.275),at(a,v,.275),0x987652);
      kit.face(at(a,v,.275),at(b,v,.275),at(b,y,.272),at(a,w,.272),tint,earth);
      kit.face(at(a,w,.272),at(b,y,.272),at(b,y+f*.476,-.032),at(a,w+f*.476,-.032),0x98814c);
    }
  }
}

// Height on the short shoulder where the cart stands. The outer edge
// is uneven. Use the two triangles actually laid down by lane().
export function farmShoulder(level,u,v){
  const j=floor((u+38.46)/5),a=-38.46+5*j,b=a+5;
  const w=4.777+.108*cos(j*1.726),r=4.777+.108*cos((j+1)*1.726);
  const inner=2.762,t=(u-a)/5,d=v-inner;
  const p=level(a,inner)+.275,q=level(b,r)+.272;
  if(d<=t*(r-inner)){
    const h=d/(r-inner);
    return p*(1-t)+(level(b,inner)+.275)*(t-h)+q*h;
  }
  const h=(d-t*(r-inner))/(w-inner);
  return p*(1-t-h)+q*t+(level(a,w)+.272)*h;
}

// Plot divisions are read from May and September imagery. The individual
// rows inside them are illustrative. Keep a break through to the lane.
const dividers=[-33,9.27,44.4,117.3,205.2,258.1];

// Looking from the farms towards the sunset, the irrigation water runs
// to the left of the road. A break in the banks lines up with each bund.
function canal(kit){
  function point(u,v,y){return [u,kit.level(u,v)+y,v];}
  for(const [a,b]of [[118.569,203.939],[206.469,256.918]]){
    const n=ceil((b-a)/4.5);
    for(let i=0;i<n;i++){
      const u=a+(b-a)*i/n,x=a+(b-a)*(i+1)/n;
      function bed(v,h,z,y,col,art){
        kit.face(point(u,v,h),point(x,v,h),point(x,z,y),point(u,z,y),col,art);
      }
      bed(-4.69,.085,-4.912,.197,0x87632e);
      bed(-4.912,.197,-5.076,.22,0x7c873e);
      bed(-5.076,.22,-5.28,.038,0x644525);
      bed(-5.28,.038,-7.128,.038,white,stream);
      bed(-7.128,.038,-7.358,.208,0x726437);
      bed(-7.358,.208,-7.985,.193,0xc1ad72,earth);
      bed(-7.985,.193,-8.315,.041,0x886b44);
      if(i%6===4){
        const y=kit.level(x,-5.035);
        kit.front(x,y+.236,-5.074,1.36,.451,0x8e965e,grain);
      }
    }
    for(const u of [a,b]){
      const h=kit.level(u,-6.163);
      kit.box(u,h+.075,-6.163,.252,.239,3.992,0xbfb6a0);
      kit.front(u,h+.093,-4.161,.281,.242,cream);
    }
  }
}
// Foreground north of the first bund, beside the bicycle. Follow the
// same diagonal as fields(), including along the edge of a wide scoop.
export function vegetableBed({x,z,angle},at){
  const a=angle*PI/180,c=cos(a),s=sin(a);
  const ground=(u,v)=>at(x+c*u-s*v,z+s*u+c*v);
  const start=dividers[1]+1.15,span=dividers[2]-1.15-start;
  const w=span/ceil(span/7.5),d=112/12;
  function soil(u,v){
    const i=start+w*floor((u-start)/w),j=5.41;
    const a=(u-i)/w,b=(v-j)/d;
    return .086+ground(i,j)*(1-max(a,b))+ground(i+w,j+d)*min(a,b)
      +(a>b?ground(i+w,j)*(a-b):ground(i,j+d)*(b-a));
  }
  return {start,w,d,soil};
}

function* fields(kit,rng){
  lane(kit);
  canal(kit);
  sluice(kit,119.645);
  sluice(kit,206.978);
  function patch(x,z,u,v,col,art,lift=.086){
    const p=(a,b)=>[a,kit.level(a,b)+lift,b];
    kit.face(p(x,z),p(x,v),p(u,v),p(u,z),col,art);
  }
  for(const f of signs){
    for(let i=1;i<dividers.length;i++){
      const a=dividers[i-1]+1.15,b=dividers[i]-1.15,m=ceil((b-a)/7.5);
      const depth=f>0?112:102,dz=depth/12;
      const dye=[white,0xe2efdb,0xf1e4c2,0xe0edcf,0xfbf7ed][(i+(f<0?1:0))%5];
      for(let j=0;j<12;j++){
        const v=(i>=4?(f<0?8.278:5.24):5.41)+j*dz;
        for(let k=0;k<m;k++){
          const x=a+(b-a)*k/m,u=a+(b-a)*(k+1)/m;
          const greens=i<=2;
          patch(x,v*f,u,(v+dz)*f,dye,greens?beds:crop);
          // Turn a row back across the field at each bund so crops have
          // a silhouette at eye height from both paths.
          if(j<4||j%3===1){
            const count=greens?1:j===0?7:j===1?4:j===2?2:1;
            for(let t=0;t<count;t++){
              const z=f*(v+(.271+t+.148*cos(k*1.75+j+t))*dz/count),h=(greens?.377:.661)+rng()*.192;
              const w=z+f*.197*sin(k*2.398+j*8+t);
              const l=kit.level(x,z),r=kit.level(u,w);
              kit.face([x,l+.058,z],[u,r+.058,w],[u+.1,r+h,w-.143],[x-.071,l+h,z-.127],greens?0x86aa5a:dye,grain,.82);
            }
          }
          if(!greens&&(k===0||k===m-1||j<2||k%3===1)){
            const z=v*f,w=(v+dz)*f,t=k===m-1?u-.356:x+.471;
            const p=kit.level(t,z),q=kit.level(t,w);
            kit.face([t,p+.058,z],[t,q+.058,w],[t+.156,q+.744,w],[t+.178,p+.721,z],dye,grain,.78);
          }
        }
        if(i>1)patch(a-2.258,v*f,a-.04,(v+dz)*f,0xede1c6,earth,.102);
      }
      yield;
    }
  }
}

// Outer leaves cup around a pale centre beside the bicycle.
function cabbages(kit){
  const rng=randomSeries(260421);
  for(const f of signs)for(let j=0;j<2;j++)for(let i=0;i<9;i++){
    const x=3.23+i*.578+rng()*.063,z=f*(5.763+j*.715+rng()*.099);
    const y=kit.level(x,z)+.061,a=tau*rng(),r=.225+rng()*.062;
    const point=(t,w,h)=>[x+w*r*cos(t+a),y+h*r,z+w*r*sin(t+a)];
    const base=point(0,0,-.139);
    for(let k=0;k<6;k++){
      const t=k*tau/6,b=t+tau/6;
      const outside=k%2===0?0x679442:0x4e8039;
      const h=k%2===0?.681:.851;
      const left=point(t-.418,.997,h),right=point(t+.471,.935,h+.05),tip=point(t,1.079,h+.131);
      const middle=point(t,.588,.247);
      kit.face(base,left,middle,null,outside);
      kit.face(middle,left,tip,null,0x88b45a);
      kit.face(middle,tip,right,null,0x97b961);
      kit.face(middle,right,base,null,outside);
      const l=point(t,.6,.758),v=point(b,.6,.758);
      kit.face(point(t,.373,.056),l,v,point(b,.373,.056),0x8eac5a);
      kit.face(l,point(t,.38,1.121),point(b,.38,1.121),v,k%2===0?0x86a947:0x80a13d);
      kit.face(point(t,.38,1.121),point(t,0,1.225),point(b,.38,1.121),null,0xa7bf62);
    }
  }
}

// The foreground piles have sloping sides, crossed bundles and an
// untidy line at the top. Vary the lean, width and cut from pile to pile.
function stacks(kit,rng){
  for(const f of signs){
    for(let j=0;j<6;j++)for(let i=0;i<9;i++){
      const x=53+i*22.61+(rng()-.5)*7,z=f*(13.6+j*15.6+(rng()-.5)*6);
      if(abs(x-117)<4.5||abs(x-205)<4||rng()<.119)continue;
      const a=tau*rng(),h=.813+rng()*.576,y=kit.level(x,z);
      const d=.323*sin(a),e=.273*cos(a),near=j<2,n=near?7:5;
      function strand(k,r,b){
        const t=a+k*tau/n;
        return [x+1.232*r*cos(t)+d*b,y+h*b,z+.865*r*sin(t)+e*b];
      }
      const cuts=Array.from({length:n},()=>.646+rng()*.206);
      const bases=Array.from({length:n},(_,k)=>strand(k,1.014+.156*rng(),-.069));
      const bottom=k=>bases[k%n],waist=k=>strand(k,.61,cuts[k%n]);
      for(let k=0;k<n;k++){
        const p=strand(k,.217,1.01);
        fold(kit,bottom(k),bottom(k+1),waist(k+1),waist(k),0xd0c29d,straw);
        fold(kit,waist(k),waist(k+1),strand(k+1,.217,1.01),p,white,straw);
        kit.face(p,strand(k+1,.217,1.01),strand(k,0,1.02),null,0xe2bb71);
        if(!near)continue;
        const peak=strand(k-.3,.266,1.117);
        fold(kit,strand(k,1.249,.019),strand(k+.471,1.174,-.033),peak,strand(k-.803,.693,.78),cream,straw);
        fold(kit,strand(k,1.087,.187),strand(k+.416,1.099,.22),strand(k+.391,.932,.313),strand(k-.098,.958,.321),0xb08347);
      }
    }
  }
}

const season=['bare','plant','green','ripe','cut'];
function phase(now){
  const m=new Date(now+32400000).getUTCMonth();
  if(m<4||m>9)return 0;
  return m<6?1:m<8?2:m===8?3:4;
}
export function createScenery({T,scene,collider,sites:[site],terrain}){
  const {x,z,angle}=site,r=angle*PI/180,c=cos(r),s=sin(r),tx=floor(x/1000),tz=floor(z/1000);
  const fixed=[],autumn=[],ranges=[];
  let job,mesh,retired=false,stage=-1,day;
  function blocks(list){
    return (u,v,w,d,y,h)=>list.push(footprint({x:x+c*u-s*v,z:z+s*u+c*v,angle,y},w/2,-d/2,d/2,h-y));
  }
  function watch(){
    if(!mesh||retired)return;
    const now=Date.now(),d=floor((now+32400000)/86400000);
    if(day===d)return;
    day=d;
    const next=phase(now);
    if(stage===next)return;
    if(stage<3&&next>=3)collider?.addExtra(autumn);
    if(stage>=3&&next<3)collider?.removeExtra(autumn);
    paint(mesh.material.map,season[next]);
    mesh.geometry.setDrawRange(0,ranges[next]);
    stage=next;
  }
  function* build(at){
    const kit=workshop(T,256,[476,252,0,0]),rng=randomSeries(938212069);
    kit.level=(u,v)=>at(x+c*u-s*v,z+s*u+c*v);
    kit.block=blocks(fixed);
    bicycle(kit,10.261,4.146);
    utility(kit);
    board(kit,-3.421,8.27,4.551,villageSign);
    for(const f of signs)urn(kit,f*3.91);
    yield;
    yield* fields(kit,rng);
    ranges.push(kit.count,kit.count);
    verge(kit,rng);
    cabbages(kit);
    ranges.push(kit.count);
    yield;
    kit.block=blocks(autumn);
    board(kit,.726,-8.811,5.096,autumnSign);
    for(const f of signs)crown(kit,f*3.91,rng);
    ranges.push(kit.count);
    yield;
    stacks(kit,rng);
    yield;
    const geometry=kit.finish(),idx=geometry.index;
    for(let i=0;i<ranges.length;i++)ranges[i]=idx.array.indexOf(ranges[i]);
    ranges.push(idx.count);
    // Match the road material's depth bias. Otherwise the asphalt
    // underneath cuts through the earth at a shallow viewing angle.
    const material=new T.MeshLambertMaterial({map:atlas(T),vertexColors:true,side:T.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,alphaTest:.348});
    mesh=new T.Mesh(geometry,material);
    mesh.name='KP Migok farm lane';
    mesh.position.set(x,0,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;
    collider?.addExtra(fixed);
    watch();
    scene.add(mesh);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(retired)return;
    job=build(plotHeight(tx,tz,tile));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline preview */ }
  });
  return {ready,watch,get planted(){return !!mesh&&!retired;},dispose(){
    if(retired)return;
    retired=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(fixed);
    if(stage>=3)collider?.removeExtra(autumn);
    scene.remove(mesh);
    // This display owns every attribute. Avoid paging the geometry
    // back in from storage just to dispose of it after a crossing.
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=job=null;
  }};
}
