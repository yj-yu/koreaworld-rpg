// A short-horned brown draught animal. The neck and the heavy
// dewlap descend to meet the yoke. The points of the shoulders and
// hip stay inside the rib cage as the near and far legs pass.
import {sweep,frame,oxHead,bean} from './north-oxen.js';
const {sin,cos}=Math;
const tan=0xb86d37,dark=0x81432a,red=0xb66a36,umber=0x60392a;
const ochre=0xcd8341,flank=0xb86732,coat=0xbd7037,sock=0xd19359;

function ribs(k){
  const rows=[
    [-1.118,1.004,0,.182,.151,dark],
    [-1.01,1.077,0,.207,.186,0x9c522c],
    [-.866,1.135,0,.221,.214,red],
    [-.708,1.087,0,.294,.245,tan],
    [-.586,.99,0,.425,.287,red],
    [-.492,.926,0,.443,.316,red],
    [-.299,.904,0,.427,.347,flank],
    [-.106,.897,0,.41,.369,tan],
    [.132,.871,0,.412,.384,coat],
    [.337,.904,0,.371,.328,tan],
    [.486,.951,0,.358,.315,red],
    [.598,.978,0,.343,.34,red],
    [.757,.981,0,.312,.313,tan],
    [.884,.931,0,.264,.258,tan],
    [.956,.864,0,.163,.182,dark]
  ];
  sweep(k,rows,14,0,(i,t)=>{
    const h=cos(t);
    if(h<-.72)return i<6?dark:0xb16b40;
    if(h<-.48)return i<4?0x90452b:0xa95a32;
    if(h>.81)return i<4?0xb96732:ochre;
    if(h>.45)return i<5?tan:i>9?0xc8793e:0xc57a3e;
    return rows[i][5];
  });
  sweep(k,[
    [-1.067,.915,0,.082,.111,dark],
    [-.936,.869,0,.123,.095,red],
    [-.828,.782,0,.176,.093,dark],
    [-.732,.736,0,.162,.08,tan],
    [-.639,.681,0,.109,.103,dark],
    [-.513,.652,0,.1,.089,red]
  ],9);
  // Loose folds and the pale, short hairs along the withers.
  for(const sign of [-1,1])for(let i=0;i<4;i++){
    const x=-.962+i*.067,y=1.071-.058*i,z=(.195+.009*i)*sign;
    k.face([x,y,z],[x+.013,y+.008,z],[x-.082,y-.183,z*.682],null,dark);
  }
  for(let i=0;i<19;i++){
    const x=-.761+i*.031,h=1.395-(x+.65)*.177,z=.036*sin(i*1.92);
    k.face([x,h-.068,z],[x+.022,h-.066,z+.016],[x+.021,h+.009*cos(i),z],null,i%3?tan:ochre);
  }
}

export function* animal(k,part,skull){
  part('back');
  ribs(k);
  part('switch');
  sweep(k,[
    [.065,-.85,0,.025,.036,umber],
    [.102,-.729,0,.047,.041,0x482e29],
    [.129,-.657,0,.036,.038,umber],
    [.118,-.568,0,.024,.019,dark],
    [.088,-.336,0,.021,.021,tan],
    [.088,-.123,0,.036,.028,red],
    [.024,-.004,0,.044,.05,coat],
    [-.043,.004,0,.048,.064,tan]
  ],7,1);
  yield;
  part('poll',skull);
  const nose=oxHead(frame(k,[0,0,0]),(name,at)=>part(name,skull,at));
  yield;
  for(const sign of [-1,1]){
    for(const end of ['front','rear'])leg(k,part,end,sign);
    yield;
  }
  return nose;
}

export const measures={
  front:{x:-.535,z:.185,h:.914,upper:.463,lower:.398,duty:.67,phase:.191},
  rear:{x:.634,z:.194,h:.961,upper:.501,lower:.409,duty:.64,phase:0}
};
export const fetlock=.147;

function leg(k,part,end,s){
  const id=end+s,{upper:u,lower:v}=measures[end];
  const front=end==='front';
  part(id+'high');
  // The wide thigh extends forward above the hock on the back leg.
  const knee=front?-.016:.024;
  sweep(k,[
    [knee,-u-.053,0,.042,.056,dark],
    [knee,-u+.009,0,.07,.074,tan],
    [-.018,-u+.101,0,.074,.088,red],
    [front?-.008:-.079,-.243,0,.112,front?.123:.191,red],
    [front?.012:-.032,-.103,0,.145,front?.171:.205,coat],
    [.031,.016,0,.157,front?.192:.209,red],
    [.024,.117,0,.11,.165,tan],
    [-.032,.198,0,.051,.075,ochre]
  ],9,1);
  part(id+'low');
  sweep(k,[
    [0,-v-.037,0,.028,.041,dark],
    [0,-v+.009,0,.044,.052,sock],
    [.016,-v+.104,0,.041,.044,sock],
    [.012,-.208,0,.041,.051,sock],
    [.01,-.122,0,.045,.052,0xc7804f],
    [.021,-.052,0,.057,.062,tan],
    [front?-.018:.038,.014,0,.064,front?.069:.085,tan],
    [.009,.049,0,.038,.049,red]
  ],8,1);
  part(id+'foot');
  sweep(k,[
    [-.029,.05,0,.052,.062,umber],
    [-.011,.084,0,.047,.058,sock],
    [.003,.129,0,.047,.048,sock],
    [0,.167,0,.041,.039,0xbd8048]
  ],8,1);
  bean(k,.054,.078,.017*s,.018,.022,.013,umber,5);
  for(const claw of [-1,1])sweep(k,[
    [-.05,0,.036*claw,.033,.084,0x312728],
    [-.054,.021,.037*claw,.036,.085,0x4b3930],
    [-.028,.055,.031*claw,.03,.064,0x655044],
    [-.021,.07,.022*claw,.021,.05,0x7b5841]
  ],7,1);
}
