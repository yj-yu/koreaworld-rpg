import {seeds,thatch,straw,stubble,weeds} from './north-gaepung-print.js';
const {PI,cos,sin}=Math;
const yellow=0xf5d070,amber=0xeac16b,buff=0xecd38c,cord=0xa8824c;
const tau=PI*2;

function stack(k,land,block,x,z,size,random){
  const y=land(x,z),turn=random()*tau,n=10;
  const lean=(random()-.5)*.238,height=.889+.197*random();
  function pt(a,r,h){
    return [x+size*(r*cos(a)+lean*h),y+size*h*height,z+size*r*sin(a)];
  }
  let last;
  // Lean the heads of the sheaves together and pinch the waist
  // with a single twist. Flare the short ends above the binding.
  for(const [h,r,col] of [[.002,.691,amber],[.69,.581,yellow],[1.292,.197,buff],
    [1.348,.204,cord],[1.52,.322,yellow]]){
    const row=[];
    for(let i=0;i<n;i++){
      const a=turn+i*tau/n;
      const j=h===1.52?.073*random():0;
      row.push(pt(a,r*(.903+random()*.187),h+j));
    }
    if(last)for(let i=0;i<n;i++){
      const j=(i+1)%n;
      k.face(last[i],last[j],row[j],row[i],col,col===cord?null:thatch,.8+random()*.133);
      if(h===1.52)k.face(row[i],row[j],pt(turn,0,1.653),null,amber,thatch);
    }
    last=row;
  }
  for(let i=0;i<n;i++){
    const a=turn+i*tau/n,d=tau/n*.467;
    // Loose stalk ends throw a ragged edge against a bright field.
    k.face(pt(a-d,.736,.406),pt(a+d,.734,.397),pt(a+d,.86,.023),pt(a-d,.86,.017),amber,stubble);
    k.face(pt(a-d,.671,.374),pt(a+d,.673,.34),pt(a+d,.511,1.303),pt(a-d,.483,1.163),i%3?buff:yellow,stubble);
    k.face(pt(a-d,.18,1.302),pt(a+d,.169,1.324),
      pt(a+d,.385,1.73),pt(a-d,.395,1.811),buff,stubble);
    if(i%2===0)k.face(pt(a,.639,.416),pt(a+d,.667,.376),
      pt(a+d,.826,.053),pt(a,.883,.028),yellow,weeds);
    // A narrow loop around each outer armful below the twist.
    k.face(pt(a-d,.453,.926),pt(a+d,.466,.941),pt(a+d,.452,.971),pt(a-d,.449,.956),cord);
  }
  block(x,y,z,1.123*size,1.103*size,1.58*size*height,true);
}

export function* drying(k,land,block){
  const random=seeds(122058);
  let x=-52;
  for(let i=0;i<34;i++){
    if(i===15)x=4.683;
    const z=(i<15?-2.685:-3.264)+.372*(random()-.5);
    stack(k,land,block,x,z,.866+random()*.29,random);
    if(i%4===1)yield;
    x+=2.65+random()*.796;
  }
  // The just-cut crop lies in low parallel rows. Keep the footpath
  // beside the middle ridge clear for the player.
  for(let j=0;j<7;j++){
    for(let i=0;i<13;i++){
      const a=-7.46+2.597*j+.072*sin(i*6.78+j*.72),b=-7.19-i*1.056;
      const w=.889+random()*.31;
      const lean=(random()-.5)*.237,m=.927+random()*.19;
      const tilt=.66+.548*random();
      function p(t,f,h){
        const x=a+t*w,z=b+.464*f*m+lean*t;
        return [x,land(x,z)+h*tilt,z];
      }
      const art=j%2?amber:buff;
      const l=p(-1,0,.238),r=p(1,0,.201);
      for(const s of [-1,1]){
        k.face(p(-1,s,.048),p(1,s,.039),r,l,art,straw,.741);
        k.face(p(.181,s,.046),p(.237,s,.045),p(.237,0,.234),p(.181,0,.235),cord);
        k.face(p(-1,s,.037),l,p(-1,0,.032),null,art,thatch);
        k.face(p(1,s,.037),r,p(1,0,.037),null,yellow,thatch);
        if(i%2===0&&s===1)k.face(p(.354,s,.144),p(.389,-s,.152),p(1.173,-s,.104),p(1.192,s,.091),buff,stubble);
      }
    }
    yield;
  }
}
