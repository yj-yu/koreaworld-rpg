import { pair,iron,nut,alloy,wet } from './north-paddy-forge.js';
import { glass,paint,mud } from './north-paddy-enamel.js';
import { rearZ } from './north-paddy-wheels.js';

const blue=0x3563a3,shadow=0x28466c,sky=0x638fc0,rubber=0x292c2d;
const pane=0x6d8793;
export function cabin(k){
  const {box,pipe,face,strut}=k;
  box(0,1.117,-.607,1.263,.119,1.528,iron,mud);
  box(0,1.298,-1.198,1.242,.45,.199,shadow,paint);
  box(0,1.446,-.536,1.159,.026,1.338,0x242726);
  // A worn seat and the wheel are visible through the open side.
  box(0,1.348,-.816,.237,.435,.278,alloy);
  box(0,1.586,-.786,.51,.102,.485,0x534235);
  box(0,1.754,-.996,.485,.351,.096,0x443836);
  pipe([0,1.46,.039],[0,1.824,-.316],.024,iron);
  const rim=i=>{
    const t=i*Math.PI/8,d=.153*Math.sin(t);
    return [.19*Math.cos(t),1.824+d*.705,-.316+d*.99];
  };
  for(let i=0;i<16;i++){
    pipe(rim(i),rim(i+1),.011,rubber,6,false);
    if(i%4===0)pipe([0,1.824,-.316],rim(i),.009,alloy,4,false);
  }
  box(0,1.551,.049,1.187,.316,.149,shadow,paint);
  box(0,1.733,.063,1.218,.064,.164,blue);
  box(0,1.612,-1.222,1.203,.242,.118,blue,paint);
  // Deep rubber gaskets stand clear of the metal posts.
  for(const s of pair){
    const x=s*.602;
    box(x,1.434,-.571,.058,.556,1.415,blue,paint);
    box(x,1.687,-.582,.079,.056,1.413,sky);
    for(const j of [-1.221,-.815,.068]){
      box(x,2.033,j,.062,.713,.085,blue);
      box(x*1.052,2.023,j,.008,.625,.046,sky);
    }
    box(x,2.039,-1.022,.028,.633,.34,rubber);
    box(x,2.056,-1.022,.036,.542,.295,pane,glass);
    box(x,2.312,-.372,.041,.056,.834,rubber);
    box(x,1.764,-.372,.039,.053,.821,rubber);
    if(s<0){
      box(x,2.036,-.372,.017,.505,.824,pane,glass);
      box(x,2.041,-.515,.036,.521,.023,iron);
    }else{
      box(x,1.829,-.372,.018,.11,.824,pane,glass);
    }
    box(.638*s,1.462,-.366,.024,.399,.793,shadow,mud);
    box(.654*s,1.463,-.366,.019,.36,.764,blue,paint);
    box(.659*s,1.611,-.641,.023,.067,.163,shadow);
    box(.681*s,1.62,-.641,.029,.024,.133,nut);
    for(const h of [1.316,1.618]){
      box(.664*s,h,.041,.023,.079,.034,alloy);
      box(.668*s,h,.041,.025,.016,.039,nut);
    }
    pipe([x,2.277,.091],[.85*s,2.19,.206],.012,alloy);
    box(.852*s,2.129,.201,.107,.168,.033,iron);
    box(.852*s,2.131,.182,.092,.149,.013,0x9ca29f,glass);
    // The rounded rear guards follow the cage under the windowsill.
    for(let i=0;i<6;i++){
      const point=i=>[.908*s,.868+.977*Math.cos((i-3)*.24),rearZ+.977*Math.sin((i-3)*.24)];
      strut(point(i),point(i+1),.036,.531,i<2?shadow:blue);
    }
    for(let i=0;i<2;i++){
      const p=.728+.065*i,h=.895-.236*i;
      box(p*s,h,.184,.277,.042,.366,wet,mud);
      for(let j=0;j<5;j++)box(p*s,h+.024,.058+.061*j,.253,.012,.023,alloy);
    }
    for(const v of [.023,.328])strut([s*.593,1.123,v],[s*.807,.644,v],.028,.053,iron);
  }
  box(0,2.021,.083,1.17,.622,.038,rubber);
  box(0,2.026,-1.222,1.181,.673,.037,rubber);
  for(const s of pair){
    box(.281*s,2.028,.106,.528,.538,.023,pane,glass);
    box(.286*s,2.026,-1.244,.531,.531,.021,pane,glass);
  }
  box(0,2.043,.125,.031,.623,.022,blue);
  strut([-.433,1.754,.137],[-.154,1.941,.137],.017,.012,iron);
  strut([-.302,1.892,.147],[-.048,1.973,.147],.017,.016,rubber);
  box(0,2.386,-.577,1.31,.099,1.448,blue,paint);
  box(0,2.438,-.577,1.365,.044,1.502,shadow);
  box(0,2.471,-.588,1.328,.035,1.466,sky,paint);
  for(let i=-2;i<=2;i++)box(i*.214,2.494,-.569,.044,.016,1.231,blue);
}
