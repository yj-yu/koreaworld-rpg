// Four roofs have a landing mark. The remaining two are unmarked
// mechanical rooms with separate vents and screens.
import {fan,landing} from './boramae-roofs.mjs';

const steel=0x778184,cream=0xdadbd0,coal=0x253845;

function panels(k,box,y,cols){
  const [a,b,c,d]=box;
  k.box(box,y,y+.56,steel,coal);
  for(let i=1;i<cols;i++){
    const t=a+i*(b-a)/cols;
    k.block(t-.044,t+.044,c,d,y+.56,y+.611,steel);
  }
  for(let j=1;j<5;j++){
    const z=c+(d-c)*j/5;
    k.block(a,b,z-.029,z+.029,y+.56,y+.606,steel);
  }
}

function screens(k,rim){
  const {roof:y,h}=k.site;
  for(const i of [0,2]){
    const {extrusion:rib,length:l,surface}=rim[i];
    for(let j=0;j<=28;j++){
      const t=l*j/28;
      rib(t-.082,t+.082,y+.43,h-.64,-.34,-.08,steel,cream);
      surface(t+.082,t-.082,y+.43,h-.64,-.35,steel);
    }
    for(const t of [y+2.36,y+4.91,h-.86]){
      rib(0,l,t,t+.23,-.29,.02,cream);
      surface(l,0,t,t+.23,-.29,steel);
    }
  }
}

function service(k,w,d){
  const {roof:y,h,landing:[x,z]}=k.site;
  const box=[x-w/2,x+w/2,z-d/2,z+d/2];
  k.shed(box,y,h);
  k.proxy(box,y,h,cream,0);
}

export function plantRoom(k,rim){
  const {wing,roof:y}=k.site;
  for(const w of rim)k.edge(w,0,w.length,y,.86);
  if(wing==='A'){
    screens(k,rim);
    landing(k,22.7,12.12,0x709c82);
    k.garden([-25,-18,-11.72,-3.11],y);
    panels(k,[-15,2.12,-12.13,-3.24],y,7);
    k.shed([5,15,-9.8,-1.24],y,y+4.65);
    for(let j=0;j<2;j++)fan(k,7.41+6.22*j,5.18,5.67,6.67,y,3.8);
  }else if(wing==='P'){
    landing(k,28.21,14.62,0x649982);
    panels(k,[-20,19.5,-15.94,-7.53],y,16);
    panels(k,[-20,19.5,9.3,17.25],y,16);
    for(let j=-1;j<=1;j++)fan(k,17.36,j*5,4.89,4.3);
    k.shed([-20,-16.96,-5.51,7.4],y,y+4.81);
  }else if(wing==='S'){
    service(k,17.6,9.42);
    k.shed([-10,14,-9.22,-5.24],y,y+3.29);
    for(let j=0;j<2;j++)fan(k,1.7+9.83*j,-2.61,5.54,3.18,y,2.26);
    panels(k,[-11.62,-7.08,.4,7.16],y,4);
  }else if(wing==='O'){
    landing(k,19.96,19.64,0x8caa85,true);
    k.shed([12.41,18.53,-15.13,10.83],y,y+3.74);
    panels(k,[-9.4,11.8,10.8,15.77],y,12);
    for(let i=0;i<3;i++)fan(k,14.91,7*i-9.4,4,4.1,y+3.74,1.67);
  }else if(wing==='F'){
    service(k,11.6,10.82);
    panels(k,[-14,-3,-9.46,-6.82],y,7);
    k.shed([1,8.52,-9.25,5.98],y,y+3.39);
    for(let i=0;i<2;i++)fan(k,4.73,i*6.2-4.59,5.1,4.21,y+3.39,1.58);
  }else{
    landing(k,19.59,17.2,0xa4b480,true);
    for(let i=0;i<2;i++)fan(k,12.46,i*8.1-10.81,4.49,4.81);
    panels(k,[-13,7.61,-18.54,-16.31],y,9);
  }
}
