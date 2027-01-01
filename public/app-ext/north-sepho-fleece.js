// Hornless grazing sheep. Tufts break up the back, belly and throat.
// The fleece ends just above the knees and the narrow split hooves.
import {rings} from './north-arm-poses.js';
const {cos,sin,PI}=Math;
const both=[-1,1],hoof=0x352b26;
const wool=[
  [0xe0d3b1,0xf1e4c5,0xc6b18e,0xf0e5ca],
  [0x806154,0x917160,0x5c473b,0x382a27],
  [0x4c4443,0x665652,0x3d3435,0x433633],
  [0xb29776,0xc4af90,0x9f8267,0xf3e8cf],
  [0xd9cdae,0xeee0bf,0xc6b194,0x584237],
  [0xebe3cc,0xf3e9cf,0xd7c9b0,0xf6efdd]
];

function coat(k,rows,n,palette,rough=0){
  let last;
  for(const [j,[x,y,h,d]] of rows.entries()){
    const ring=[];
    for(let i=0;i<n;i++){
      const a=(i+.136*(j%2))*2*PI/n;
      const r=1+rough*sin(3*i+31*j);
      ring.push([x+rough*.271*cos(1.9*i+3*j),y+cos(a)*r*h,sin(a)*r*d]);
    }
    if(last)for(let i=0;i<n;i++){
      const t=(i+1)%n,l=Math.cos((i+.5)*2*PI/n);
      const shade=l<-.454?2:(i+5*j)%3===1?1:0;
      k.face(last[i],ring[i],ring[t],last[t],palette[shade],null,.93);
    }
    if(!j||j===rows.length-1){
      for(let i=1;i<n-1;i++)k.face(ring[0],ring[i],ring[i+1],null,palette[0]);
    }
    last=ring;
  }
}

function ears(k,s,hue){
  const a=[.003,.018,s*.074],l=[-.078,.024,s*.151],r=[-.017,.044,s*.157];
  const b=[-.069,.013,s*.206],m=[-.052,.003,s*.149],n=[-.037,.048,s*.153];
  for(const [p,q] of [[a,l],[l,b],[b,r],[r,a]]){
    k.face(p,q,m,null,hue);k.face(p,n,q,null,hue);
  }
  k.face([-.012,.021,s*.095],[-.041,.012,s*.163],
    [-.062,.017,s*.187],[-.033,.032,s*.142],0xba8675);
}

function head(k,col){
  const [,,c,face]=col;
  coat(k,[[-.073,.015,.057,.057],[-.024,.012,.089,.088],
    [.043,.007,.087,.085],[.119,-.023,.061,.064],[.211,-.048,.043,.054],
    [.231,-.042,.026,.038]],8,[face,face,face]);
  coat(k,[[-.082,.028,.057,.063],[-.043,.05,.073,.087],[.021,.071,.05,.082],
    [.076,.076,.024,.061]],8,col,.046);
  k.box(.206,-.079,0,.056,.011,.06,hoof);
  for(const s of both){
    ears(k,s,face);
    k.box(.069,.007,s*.077,.052,.028,.014,c);
    k.box(.073,.006,s*.086,.031,.025,.008,0x21151b);
    k.box(.083,.012,s*.091,.007,.008,.004,0xefe1b2);
    k.face([.227,-.028,s*.033],[.226,-.042,s*.051],[.237,-.059,s*.025],
      [.24,-.054,0],0x473633);
  }
}

export const lengths=[[.269,.297],[.251,.306]];
export function* sheep(k,part,index){
  const col=wool[index],[a,b,c,face]=col;
  part('body');
  coat(k,[[-.477,.01,.097,.102],[-.431,.006,.198,.156],[-.34,.001,.254,.215],
    [-.221,0,.26,.244],[-.083,-.017,.269,.243],[.035,-.014,.264,.231],
    [.16,.003,.256,.214],[.277,.008,.242,.202],[.369,-.001,.196,.168],
    [.43,.014,.128,.127]],12,col,.073);
  for(const s of both){
    for(let i=0;i<9;i++){
      const x=-.35+i*.08,z=s*(.171+.071*sin(i*PI/8)),y=.052*cos(i*2.337);
      k.face([x-.071,y+.064,z*.912],[x+.057,y+.09,z*.936],[x+.036,y-.065,z*1.043],
        [x-.039,y-.088,z*.98],i%3?a:b,null,.896);
    }
  }
  rings(k,[[-.465,-.217,0,.033,.041],[-.474,-.149,0,.055,.067,c],
    [-.47,-.04,0,.049,.079,a],[-.43,.114,0,.041,.054,b]],6);
  part('neck');
  coat(k,[[-.076,-.008,.14,.124],[.035,-.016,.162,.138],
    [.168,-.026,.156,.143],[.282,-.015,.133,.119],[.382,0,.106,.099],
    [.443,.013,.068,.07]],9,col,.038);
  part('head');
  head(k,col);
  yield;
  for(let id=0;id<4;id++){
    const [thigh,leg]=lengths[id>>1];
    part('thigh'+id);
    rings(k,[[0,-thigh-.016,0,.031,.032],[0,-thigh+.027,0,.055,.054,c],
      [0,-.12,0,.088,.083,a],[0,-.018,0,.099,.083,b],
      [0,.068,0,.067,.064,a]],7);
    part('shin'+id);
    rings(k,[[0,-leg-.01,0,.022,.021],[0,-leg+.046,0,.026,.023,face],
      [0,-.064,0,.023,.022,face],[0,-.012,0,.037,.038,face],
      [0,.037,0,.027,.027,c]],6);
    part('hoof'+id);
    rings(k,[[.022,-.066,0,.052,.036],[.016,-.028,0,.045,.033,hoof],
      [.002,.004,0,.031,.028,face],[-.004,.018,0,.025,.024,face]],6);
  }
}
