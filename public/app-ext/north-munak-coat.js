import {heels} from './north-pedestrian.js';
import {frame,portrait,source} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {sheaf} from './north-munak-sheaves.js';

const wine=0xa73938,red=0xb1413b,seam=0x783333,steel=0xbbaea1;
const dark=0x383138,shawl=0xdba69c,cream=0xf6dec8,skin=0xc98961;
const sides=[-1,1];
function coat(k){
  rings(k,[[0,-.087,0,.191,.152],[0,-.061,0,.198,.148,seam],
    [0,.041,0,.161,.135,wine],[0,.161,.012,.149,.121,red],
    [0,.282,.021,.182,.142,red],[0,.356,.016,.192,.116,wine],
    [0,.416,0,.181,.09,red],[0,.468,-.013,.092,.077,wine],
    [0,.501,0,.068,.064,seam],[0,.574,0,.056,.054,skin]],14);
  for(let i=0;i<6;i++){
    const y=.004+i*.068;
    k.box(0,y,.151-.038*Math.abs(y-.28),.016,.014,.043,steel);
  }
  for(const d of sides){
    k.face([0,.346,.163],[d*.132,.395,.111],[d*.084,.482,.069],[0,.438,.111],seam);
    k.face([d*.066,.029,.162],[d*.132,.117,.14],[d*.157,.093,.134],
      [d*.079,.012,.161],seam);
  }
}
function scarf(k){
  rings(k,[[0,-.018,-.035,.124,.114],[0,.074,-.016,.129,.141,shawl],
    [0,.123,-.032,.117,.115,cream],[0,.156,-.023,.082,.079,shawl],
    [0,.178,-.023,.027,.031,0xc89084]],12);
  for(const d of sides){
    const x=d*.087;
    k.face([x,-.029,.054],[x*1.281,-.065,-.129],
      [x*1.463,.065,-.061],[x,.071,.08],shawl);
    k.face([x,-.026,.068],[x*1.388,.026,-.037],
      [x*1.148,.045,.056],[x*.904,.038,.077],cream);
    const q=frame(k,[d*.019,-.047,-.135],d*12,-.282,d*.241);
    q.box(0,-.089,0,.058,.214,.028,shawl);
    q.box(0,-.163,-.008,.059,.018,.028,cream);
  }
}
function limb(k,d,add){
  add('shoe'+d);heels(frame(k,[0,-.094,0],90),[0,0,0]);
  add('leg'+d);
  rings(k,[[0,-.429,0,.064,.069],[0,-.293,0,.078,.084,dark],
    [0,-.119,0,.091,.095,dark],[0,.052,0,.086,.097,dark]],10);
  add('shin'+d);
  rings(k,[[0,-.389,0,.054,.076],[0,-.168,0,.073,.08,0x24252b],
    [0,-.146,0,.079,.083,0x55474a],[0,-.068,0,.08,.082,dark],
    [0,.018,0,.072,.079,dark]],9);
  add('arm'+d);
  rings(k,[[0,-.328,0,.062,.065],[0,-.208,0,.078,.077,wine],
    [0,-.042,0,.079,.091,red],[0,.047,0,.073,.067,wine],
    [0,.069,0,.031,.052,red]],10);
  add('elbow'+d);
  rings(k,[[0,-.294,0,.036,.042],[0,-.254,0,.044,.044,seam],
    [0,-.218,0,.055,.054,red],[0,-.065,0,.069,.073,red],
    [0,.029,0,.058,.067,wine]],9);
  add('hand'+d);
  k.box(0,0,0,.063,.061,.105,0xb99872);
  for(let i=-1;i<=2;i++)k.box(d*.016,.018,.023*i-.012,.044,.059,.02,0x685138);
  k.box(-d*.032,.021,-.023,.023,.052,.061,0x967052);
}
export function* worker(k,parts){
  const add=name=>parts.push([name,[0,0,0],k.count]);
  add('chest');coat(k);yield;
  add('head');portrait(k,skin,2);scarf(k);yield;
  for(const d of sides){limb(k,d,add);yield;}
  add('fodder');sheaf(k,source(1926));yield;
}
