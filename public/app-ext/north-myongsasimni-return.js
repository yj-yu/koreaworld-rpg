import {lamp,signs,gate,slab,panes,band} from './north-myongsasimni-finish.js';
import {trim,steel,ink,blue,sides} from './north-myongsasimni-enamel.js';

function bay(k,x,w,door){
  k.front(x,1.982,.178,w-.082,3.686,door?0xcedadc:0xb7b4aa,door?gate:slab);
  if(door){
    k.box(x,1.981,.295,.098,3.619,.136,steel);
    for(const d of sides)k.box(x+.162*d,1.431,.384,.057,.618,.067,trim);
    k.box(x,1.807,.237,w,.084,.068,trim);
    k.front(x,4.312,.196,w-.109,.816,0xc2d9df,panes);
  }else{
    k.front(x,2.973,.198,w-.261,2.648,0xd5e0df,panes);
    k.box(x,1.592,.28,w-.181,.132,.296,steel);
    k.front(x,.514,.211,w-.095,.652,0x60636a,slab);
    k.front(x,4.472,.202,w-.093,.318,0xc9c6ba,slab);
  }
  k.box(x+w*.5,2.592,.222,.186,4.917,.222,trim);
}
export function* platformSide(k){
  k.place(0,0,-13.411,180);
  k.front(0,4.755,-4.236,12.332,1.274,0xffffff,signs(0));
  k.box(0,5.192,.142,34.33,.698,.519,blue);
  k.front(0,5.191,.414,4.673,.613,0xffffff,signs(2));
  for(const d of sides){
    const half=d>0?45:39,n=d>0?7:6,w=(half-17.216)/n;
    for(let i=0;i<n;i++){
      const x=d*(17.216+w*(i+.5));
      bay(k,x,w,false);
      if(i%4===0)yield;
    }
    for(let i=0;i<3;i++)bay(k,d*(7.254+3.314*(i+.5)),3.314,i<2);
    k.box(d*7.223,2.492,.28,.225,4.97,.504,trim);
    k.box(d*12.128,4.872,.592,10.171,.194,1.599,steel);
    k.box(d*12.128,4.778,1.348,10.151,.263,.228,trim);
    for(let j=0;j<3;j++){
      const x=d*(8.958+3.212*j);
      k.box(x,4.741,.756,1.791,.078,.154,0xfffbdd,lamp);
    }
    k.box(d*(half+17.182)*.5,5.116,.19,half-17.182,.753,.497,blue);
    for(let j=0;j<(d>0?6:4);j++){
      const x=d*(18.731+j*3.999);
      k.front(x,7.131,.233,3.896,3.177,0xe0e3e4,panes);
      k.box(x+1.986,7.187,.318,.137,3.206,.261,steel);
    }
    yield;
  }
  k.front(0,6.977,.122,33.889,2.799,0xc6c9c8,slab);
  k.box(0,6.974,.213,15.431,2.013,.142,blue);
  k.front(0,6.974,.299,15.211,1.909,0xffffff,band);
  k.place(0,0,0,0);
}
