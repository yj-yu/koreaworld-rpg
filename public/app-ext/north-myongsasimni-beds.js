import {ink,steel,grey,sides} from './north-myongsasimni-enamel.js';
import {slab} from './north-myongsasimni-finish.js';

const mid=51.598,start=32.171,end=82.347,r=2.078,turf=.214;
function border(k,u,v,side){
  const p=(i,w,h)=>{
    const a=i*Math.PI/12;
    return [u+side*w*Math.sin(a),h,v+w*Math.cos(a)];
  };
  for(let i=0;i<12;i++){
    k.face(p(i,r,.056),p(i+1,r,.056),p(i+1,r,turf),p(i,r,turf),steel,null,.642);
    k.face(p(i,r,turf),p(i+1,r,turf),p(i+1,r-.163,turf),p(i,r-.163,turf),0xdad2bf);
    k.face(p(i,r-.163,turf),p(i+1,r-.163,turf),[u,turf,v],null,0x96965d);
  }
}
function grille(k,x,v){
  k.box(x,.067,v,1.164,.026,.419,0x474d4b);
  for(let i=-5;i<=5;i++)k.box(x+i*.101,.085,v,.039,.022,.398,grey);
  for(const d of sides)k.box(x,.088,v+.198*d,1.157,.026,.041,ink);
}
function verge(k,d){
  const u=start*d,w=end*d;
  border(k,u,mid,-d);
  border(k,w,mid,d);
  const at=(u,v)=>[u,turf,mid+v];
  k.face(at(u,-r+.163),at(u,r-.163),at(w,r-.163),at(w,-r+.163),0x96965d);
  for(const s of sides){
    k.box((w+u)/2,.128,mid+(r-.082)*s,end-start,.172,.164,steel,slab);
    k.box((w+u)/2,.11,mid+(r+.013)*s,end-start,.051,.039,0x898377);
  }
  k.box((w+u)/2,.196,mid,48.832,.071,2.454,0x72583d);
}

const planters=[-56.732,-51.081,-45.655,-40.184,26.598,32.286,37.899,43.612,49.126,54.716];
function pot(k,x){
  const v=17.253;
  k.barrel(x,v,[[.112,.259,grey],[.191,.326,0xc2aca1],[.501,.427,0xe1d5c7],[.599,.452]],8);
  k.barrel(x,v,[[.605,.394,0x463322],[.615,.395]],8);
  k.barrel(x,v,[[.598,.089,0x5c442c],[.944,.063]],6);
  k.barrel(x,v,[[.799,.233,0x3e572e],[.91,.501,0x597236],[1.267,.491,0x678243],
    [1.45,.307,0x82934c],[1.512,.132]],9);
}
export function* beds(k,block,steps){
  for(const d of sides){
    verge(k,d);
    block(57.259*d,0,mid,48.803,2.448,.612);
    yield;
    for(let i=0;i<5;i++){
      grille(k,d*(32.893+11.818*i),54.074);
      yield;
    }
    // Low bollards at the ends of the porch paving.
    for(const x of [11.126,14.081,17.067]){
      k.barrel(d*x,30.072,[[.141,.132,grey],[.34,.117,steel],[.806,.096,ink],
        [.896,.096,steel],[.962,.096]],8);
      block(d*x,0,30.072,.244,.244,1);
    }
    yield;
  }
  for(const x of planters){
    pot(k,x);
    block(x,0,17.253,.84,.84,1.51);
    yield;
  }
  steps.push((u,v)=>{
    const x=Math.abs(u);
    if(Math.hypot(Math.max(start-x,x-end,0),v-mid)<=r)return turf;
  });
}
