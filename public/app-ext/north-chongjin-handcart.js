import {rod} from './north-moorings.js';
import {ink,iron,sides,timber} from './north-chongjin-yard-paint.js';

const {sin,cos,PI}=Math;
const tube=0x63625b,grip=0x413930,tire=0x2d2d2d,hue=0x425f5a;
export function wheel(k,d,r=0){
  const point=(i,a,z)=>{
    const t=i*PI/8+r;
    return [.34+a*cos(t),.374+a*sin(t),d*z];
  };
  const wall=[[.17,.445,iron],[.306,.449,tire],[.367,.486,0x3c3b38],
    [.374,.592,tire],[.346,.631,0x41403d],[.235,.646,0x313132],
    [.224,.654,0x938e7c],[.192,.621,0x6c655a],[.163,.563,iron],
    [.088,.591,tube],[.071,.667,0x66645f]];
  for(let i=0;i<16;i++){
    for(let j=1;j<wall.length;j++){
      const [a,b]=wall[j-1],[v,z,c]=wall[j];
      k.face(point(i,a,b),point(i+1,a,b),point(i+1,v,z),point(i,v,z),c,null,.824);
    }
    for(const [a,b]of [[.071,.667],[.17,.445]]){
      k.face(point(i,a,b),point(i+1,a,b),[.34,.374,d*b],null,tube);
    }
    if(i%2===0)k.box(...point(i,.113,.604),.028,.027,.047,0x9a9684);
  }
}
// The low loading board sits between the tyres, supported by two
// longitudinal angle irons. Both rails continue into the handles.
export function bed(k,col=hue){
  k.box(.34,.374,0,.119,.133,1.175,iron);
  for(let i=0;i<7;i++){
    k.box(.334,.506,(i-3)*.118,1.492,.071,.113,i%3?0x906543:0x865a3d);
  }
  for(const d of sides){
    const v=d*.414;
    k.box(.34,.441,v,.274,.082,.076,ink);
    k.box(.364,.482,v,1.586,.055,.057,col);
    k.box(.357,.642,v,1.524,.259,.032,0xb6a68e,timber);
    k.box(.34,.763,v,1.596,.04,.049,col);
    for(const u of [-.427,.32,1.101]){
      k.box(u,.603,v,.05,.369,.067,col);
      k.box(u,.668,v+d*.034,.027,.025,.017,tube);
    }
    rod(k,[-.427,1.212,v],[1.091,1.212,v],.014,tube);
    for(const u of [-.427,1.091])rod(k,[u,.524,v],[u,1.216,v],.017,tube);
    rod(k,[.677,.525,v],[2.237,.866,v],.026,col);
    rod(k,[2.181,.854,v],[2.446,.904,v],.032,grip);
    rod(k,[1.113,.664,v],[1.113,.021,v],.023,iron);
    rod(k,[.86,.488,v],[1.113,.071,v],.018,tube);
  }
  k.box(-.421,.647,0,.039,.251,.802,0xb0a187,timber);
  k.box(-.42,.779,0,.046,.042,.877,iron);
  for(const x of [-.425,1.092])k.box(x,1.211,0,.033,.036,.844,tube);
  k.box(1.111,.028,0,.06,.052,.861,iron);
}
