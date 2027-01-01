import { enamel, oak, straw, string } from './north-grain-paint.js';
import { rod } from './north-grain-forms.js';

// Straw broom resting against the side of a stool. A fan of stalks spreads
// below a double loop of twine. The handle leans to the side.
export function broom(g){
  const a=[-.08,.352,-.04],b=[-.198,1.148,.428];
  rod(g,[0,.02,-.12],a,.11,.028,0xfae4ab,straw,8);
  for(let i=0;i<9;i++){
    const x=-.24+i*.055,z=-.139-.018*(i%3);
    rod(g,[x,.017+.015*(i%2),z],a,.032,.013,0xe7bf64,straw,4);
  }
  rod(g,a,b,.022,.018,0xf6d58e,oak,6,true);
  rod(g,[-.063,.287,-.056],[-.079,.35,-.042],.068,.04,0x72442a,string,8);
  rod(g,[-.083,.374,-.027],[-.089,.41,-.006],.031,.029,0x916040,null,6);
  rod(g,[-.165,.926,.297],[-.185,1.064,.379],.022,.021,0x635336,null,6);
}

// Blue enamel pail. A high iron bail and turned rim leave an opening
// through which the much darker interior is visible.
export function pail(g){
  const tin=0xffffff;
  for(const [a,b,r,s,c] of [
    [-.015,.026,.127,.129,0x455458],[.025,.303,.124,.16,tin],
    [.303,.322,.16,.164,0xe5e8df],[.322,.323,.164,.146,0x236288],
    [.323,.029,.146,.113,0x507781]
  ])rod(g,[0,a,0],[0,b,0],r,s,c,c===tin?enamel:null,10);
  rod(g,[0,.02,0],[0,.033,0],.112,.113,0x243738,null,10,true);
  for(const h of [.12,.143])rod(g,[0,h,0],[0,h+.01,0],.143,.145,0x307486,null,10);
  for(const sign of [-1,1]){
    rod(g,[.145*sign,.284,0],[.174*sign,.284,0],.023,.02,0x435a5e,null,6,true);
  }
  let p=[-.163,.284,0];
  for(let j=1;j<=8;j++){
    const q=[-.163*Math.cos(j*Math.PI/8),.284+.189*Math.sin(j*Math.PI/8),0];
    rod(g,p,q,.006,.006,0x434749,null,4);p=q;
  }
  rod(g,[-.059,.462,0],[.059,.462,0],.015,.015,0x292a29,null,5,true);
}

// Short field rake. The head and ten wooden tines sit on the apron.
export function rake(g){
  g.box(0,.075,0,.647,.051,.056,0xe8d1ae,oak);
  for(let j=0;j<10;j++)g.box(-.29+j*.064,.045,-.018,.024,.095,.027,0xae824b);
  rod(g,[0,.088,0],[.16,.011,1.58],.019,.016,0xffe299,oak,5,true);
  for(const sign of [-1,1])rod(g,[.198*sign,.084,0],[.024,.077,.245],.013,.013,0x5c4d36,null,4);
}

export function stool(g){
  g.box(0,.377,0,.38,.042,.292,0xe7cf90,oak);
  for(const j of [-1,1]){
    g.box(.128*j,.169,0,.048,.042,.24,0x86522b,oak);
    for(const k of [-1,1])rod(g,[.16*j,-.035,.138*k],[.127*j,.378,.107*k],
      .036,.032,0xdcc9a4,oak,4);
  }
}
