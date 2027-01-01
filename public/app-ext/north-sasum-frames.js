import {bays} from './north-sasum-hall.js';
import {rod} from './north-moorings.js';
import {plaque,paper} from './north-sasum-print.js';

const honey=0xdcc59a,wood=0x723c2c,deep=0x562724,iron=0x514b46;

// Soft sky colour over the dark animated school glazing. The
// highlights stop short of each mullion and leave the centre open.
function lights(k,x,s){
  const face=(a,b,c,d,col)=>{
    const p=([u,h])=>[x+u,h,s*4.147];
    k.face(p(a),p(b),p(c),p(d),col);
  };
  face([-.673,1.757],[-.249,2.139],[-.249,2.489],[-.673,2.489],0x526e73);
  face([-.125,2.164],[.632,2.384],[.659,2.485],[-.125,2.485],0x4a6971);
  face([-.679,1.538],[-.622,1.583],[-.252,2.061],[-.252,2.112],0x759092);
  for(const [a,b]of [[-.669,-.244],[-.127,.667]])
    face([a,1.243],[b,1.243],[b,1.324],[a,1.377],0x273d40);
}

function pullBell(k){
  const x=1.454,z=4.442;
  k.box(x,3.186,4.187,.12,.154,.185,iron);
  rod(k,[x,3.177,4.176],[x,3.177,z+.039],.022,iron);
  rod(k,[x,3.093,4.153],[x,3.177,z],.013,iron);
  rod(k,[x,3.177,z],[x,2.972,z],.013,iron);
  k.barrel(x,z,[[2.685,.138,0x2a3036],[2.713,.143,0x64626a],[2.745,.119,0x323944],
    [2.895,.1,0x3e4651],[2.929,.088,0x555c60],[2.963,.04,iron],[2.981,.032]],12);
  k.barrel(x,z,[[2.615,.016,iron],[2.653,.038,iron],[2.71,.013]],7);
  rod(k,[x,2.618,z],[x+.018,2.247,z+.038],.006,0x878476);
  rod(k,[x+.018,2.261,z+.038],[x+.019,2.188,z+.047],.015,0x8f6344);
}

export function frames(k){
  for(const s of [1,-1]){
    for(const x of bays){
      lights(k,x,s);
      const post=(u,h,w,d,col)=>k.box(x+u,h,s*4.153,w,d,.075,col);
      for(const a of [-1,1]){
        post(.77*a,1.857,.076,1.37,wood);
        post(.713*a,1.857,.039,1.328,honey);
      }
      post(-.191,1.857,.073,1.316,honey);
      post(-.163,1.854,.017,1.316,wood);
      for(const h of [1.2,2.515])post(0,h,1.505,.06,honey);
      k.box(x,1.104,s*4.153,1.819,.071,.318,0xb59a7d);
      k.box(x,2.613,s*4.126,1.765,.049,.202,0xc3a58c);
      k.box(x-.23,1.765,s*4.193,.021,.074,.054,iron);
    }
  }
  for(const s of [-1,1]){
    const x=s*.793+.034;
    k.box(x,1.46,4.176,.14,2.608,.197,deep);
    for(let j=0;j<5;j++)k.box(x-s*(.121+j*.142),1.423,4.188,.138,2.478,.057,wood);
    for(const h of [.297,1.047,2.519])k.box(.032+s*.366,h,4.229,.688,.093,.045,deep);
    k.box(.032+s*.077,1.305,4.266,.023,.219,.062,0xb48e5c);
  }
  k.box(.032,2.39,4.256,1.438,.472,.086,0x4e2921);
  k.box(.032,2.91,4.234,1.994,.731,.134,0x7f5f37);
  k.front(.032,2.91,4.307,1.962,.693,0xffffff,plaque);
  k.front(1.396,1.668,4.082,.461,.682,0xffffff,paper);
  pullBell(k);
}
