import {shade} from './north-chongjin-footings.js';
import {roof,visor} from './north-chongjin-scallops.js';
import {sides,iron,ink,fruit,creamWhite as trim,lamp} from './north-chongjin-yard-paint.js';

const siding=0x3f9ae0,blue=0x347bb2,below=0xa3b1c0,glassPane=0x587682;
function bin(k,x,z,h,block){
  k.place(x,h,z,0);
  shade(k,0,0,.475,.413,.093);
  k.box(0,.432,0,.453,.827,.404,0x367c65);
  k.box(0,.89,0,.487,.116,.427,0x4b8773);
  k.front(0,.744,.211,.313,.149,ink);
  k.box(0,.683,.228,.341,.018,.096,0x31604f);
  k.box(0,.039,0,.481,.08,.415,iron);
  block(x,h,z,.483,.436,.931);
}
function counter(k){
  for(const u of [-.896,.846,.042]){
    k.box(u,1.558,1.126,.056,1.172,.112,trim);
  }
  k.box(0,1.042,1.211,2.25,.081,.452,trim);
  k.box(0,2.126,1.109,1.818,.071,.082,trim);
  k.front(.441,1.576,1.092,.789,1.042,glassPane,null,.62);
  k.face([.098,1.097,1.104],[.279,1.097,1.104],[.821,1.984,1.104],
    [.821,2.069,1.104],0x70909a);
  k.box(.106,1.633,1.159,.021,.167,.034,trim);
  for(const d of sides)k.box(.962*d,.956,1.217,.056,.111,.337,iron);
  k.box(-.427,1.672,.713,.879,.058,.476,below);
  k.box(-.427,1.106,.777,.864,.14,.438,below);
  k.box(-.401,1.946,.981,.57,.037,.064,trim,lamp);
}
function drinks(k){
  const glass=[0x307253,0x9d512b,0xcc982e,0x3c776a];
  for(let j=0;j<2;j++){
    const h=j?1.704:1.181;
    for(let i=0;i<5;i++){
      const c=glass[(i+2*j)%4],a=i%2?0xb13227:0x35566c;
      k.barrel(-.718+i*.143,.883,[[h,.047,c],[h+.073,.058,c],
        [h+.136,.058,trim],[h+.169,.059,a],[h+.195,.057,c],
        [h+.244,.023,c],[h+.277,.019,c],[h+.294,.024,a]],6);
    }
  }
}
function* walls(k){
  k.box(0,.509,0,2.93,1.023,2.176,below);
  k.box(0,.067,0,2.969,.137,2.207,iron);
  k.box(0,1.695,0,2.846,1.523,1.044,0x30597c);
  for(const d of sides){
    for(let i=-8;i<=8;i++)k.box(.164*i,.588,d*1.084,.037,.826,.044,0x8093a9);
    k.box(1.421*d,1.702,0,.084,1.473,2.169,blue);
    k.box(1.2*d,1.711,.799,.535,1.474,.562,blue);
    k.box(d*1.472,1.631,0,.057,1.109,.936,trim);
    k.box(d*1.513,1.64,0,.06,.997,.856,glassPane);
    for(let i=0;i<7;i++){
      k.box(d*1.205,1.146+i*.18,1.085,.512,.166,.048,siding);
      for(let j=-1;j<=1;j+=2)k.box(d*1.457,1.15+i*.18,j*.822,.056,.166,.541,siding);
    }
    yield;
  }
  k.box(0,1.725,-.846,2.894,1.495,.512,blue);
  k.box(0,2.317,.702,2.951,.362,.769,siding);
  yield;
}
export function* stall(k,block){
  // The shuttered drink stand seen from a trolleybus. Its setting
  // beside this particular railway station is inferred.
  const x=-29.614,h=.12,z=12.817;
  k.place(x,h,z,0);
  shade(k,0,0,2.96,2.193,.216);
  yield* walls(k);
  yield* roof(k);
  counter(k);visor(k);
  yield;drinks(k);yield;
  k.box(0,2.827,1.213,1.376,.555,.099,trim);
  k.front(0,2.827,1.269,1.293,.478,0xffffff,fruit);
  for(const d of sides){
    k.box(d*.496,2.563,1.212,.037,.277,.04,ink);
    k.box(d*.389,2.609,1.279,.518,.036,.027,0x33815c);
  }
  block(x,h,z,2.952,2.224,2.831);
  block(x,h,z+1.274,2.23,.316,1.124);
  bin(k,x-1.766,z+1.425,h,block);
  yield;
}
