// Rason coast photographs show a taller stem and a low stern.
// This smaller boat is hauled clear of the water on two timbers.
import {ring,rod} from './north-moorings.js';

const hull=0x38302d,rasp=0x5b3b2d,top=0x936249,chalk=0xd0b487;
const profiles=[
  [-4.08,.689,1.043],[-3.27,.961,1.016],[-2.19,1.148,.974],
  [-.48,1.239,.932],[.86,1.225,.95],[2.18,1.08,1.033],
  [3.32,.726,1.213],[4.09,.354,1.43],[4.574,.068,1.6]
];
function station(i,d){
  const [x,b,y]=profiles[i],z=b*d;
  const t=(.437-.216)/(y-.358);
  return [[x*.87,0,z*.378],[x*.923,.216,z*.721],[x*.984,y-.142,z*.981],
    [x,y,z],[x,y+.092,z-d*.061],[x,y+.054,z-d*Math.min(.152,b*.79)],
    [x*(.923+t*.061),.437,z*(.721+t*.26)*.813]];
}
function planks(k,j,d){
  const row=station(j,d),a=station(j-1,d);
  const color=[rasp,0x282825,hull,top,chalk,rasp];
  for(let l=0;l<color.length;l++){
    k.face(a[l],a[l+1],row[l+1],row[l],color[l],null,.827);
  }
  rod(k,a[2],row[2],.042,0x523629);
  rod(k,a[3],row[3],.036,0x764835);
  rod(k,row[5],row[6],.059,top);
  if(j!==profiles.length-1)return;
  const r=station(j,-d),q=station(0,d),s=station(0,-d);
  if(d===1)for(let l=0;l<6;l++){
    k.face(row[l],row[l+1],r[l+1],r[l],color[l]);
    k.face(q[l],s[l],s[l+1],q[l+1],color[l]);
  }
}

export function* skiff(k,land,block){
  const x=74.463,z=29.91,a=-12.71,c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);
  const floor=(u,v)=>land(x+c*u-s*v,z+u*s+v*c);
  const y=Math.max(floor(-2,-1),floor(-2,1))+.188;
  k.place(x,y,z,a);
  for(const sign of [-1,1]){
    const q=2.126*sign;
    const h=y-Math.min(floor(q,1),floor(q,-1));
    k.box(q,-h*.503,0,.282,h+.239,3.408,0x675037);
    for(let j=1;j<profiles.length;j++)planks(k,j,sign);
    for(const t of [-1.44,1.46]){
      const v=sign*1.223;
      ring(k,t,.629,v,.293,.073);
      rod(k,[t-.077,.898,v],[t,1.078,v*.907],.022,chalk);
    }
    yield;
  }
  for(let j=1;j<profiles.length;j++){
    const a=station(j-1,1),b=station(j,1),c=station(j,-1),d=station(j-1,-1);
    k.face(a[6],b[6],c[6],d[6],top);
    k.face(a[0],d[0],c[0],b[0],hull);
  }
  for(let j=-3;j<=3;j++)k.box(j*.981,.673,0,.274,.111,[1.943,1.911,1.689,1.207][Math.abs(j)],0x80543a);
  k.box(0,.053,0,6.803,.173,.182,rasp);
  block(x,y-1.063,z,7.678,2.292,2.286,a);
  block(x+4.06*c,y-1,z+4.06*s,1.047,.616,2.517,a);
}
