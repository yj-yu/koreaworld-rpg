import {sash} from './north-ryongrim-glass.js';

const lip=0xe8e5db,below=0x817e73,ledge=0xafada6,edge=0xf8f3e5;
export function loggia(f,x,g,b,bay,floor,seed,tint,near){
  // Cut into the facade behind the pitched cap. Short returns allow
  // the recessed doors to disappear naturally from an oblique view.
  const {panel,face,shelf,pane}=f,d=-1.164;
  const l=x-2.22,r=x+2.22,h=floor*4;
  panel(l,r,b,b+h,d,0x667877);
  panel(x-g,l,b,b+h,0,tint);
  panel(r,x+g,b,b+h,0,tint);
  face([[l,b,0],[l,b,d],[l,b+h,d],[l,b+h,0]],0xa6aba6);
  face([[r,b,d],[r,b,0],[r,b+h,0],[r,b+h,d]],0xadb6b1);
  for(let j=0;j<4;j++){
    const y=b+floor*j,k=seed+4*j+bay;
    const s=k%3===0?-1:1;
    sash(f,x-.66*s,y+.83,d,1.98,k,near,1.27);
    pane(x+1.097*s,y+.15,d+.074,.844,1.96,0x445958);
    panel(x+1.097*s-.428,x+1.097*s+.428,y+.18,y+.83,d+.13,0x76938b);
    // A solid waist-high panel over the shared slab. Neither the door
    // nor the glazing reaches the light-coloured concrete lip.
    shelf(l,r,y,y+.16,d,.079,below,ledge,below);
    shelf(l,r,y+.154,y+.975,-.11,.053,lip,edge,below);
    panel(r,l,y+.16,y+.975,-.114,0xbdbdb1);
    panel(x-.126,x+.126,y+.958,y+floor,0,tint);
    if(!near)continue;
    shelf(l-.055,r+.055,y+.911,y+.981,-.147,.103,ledge,edge,below,true);
    for(const s of [-1,1]){
      panel(x+1.162*s-.824,x+1.162*s+.824,y+.268,y+.824,.112,
        k%7===3?0xd3d1c4:0xdedcd1,true);
    }
    if(k%3===1){
      const a=x+(k%2?1.55:-1.55);
      shelf(a-.313,a+.313,y+.978,y+1.173,-.205,.034,0xa25e44,0x63544a,below,true);
      for(let i=0;i<7;i++){
        const X=a+(i-3)*.085,Y=y+1.206+(i*5%7)*.034,D=-.07+(i%3)*.064;
        face([[a,y+1.15,D],[X+.098,Y,D+.02],[X,Y+.116,D],[X-.107,Y,D-.036]],
          [0x486d40,0x77934a,0x3e613e][i%3],true);
        if(i%3===0)panel(X-.054,X+.043,Y+.08,Y+.166,D+.079,i?0xd3574e:0xe8b664,true);
      }
    }else if(k%4===0){
      const u=x-.88;
      panel(u,u+.044,y+.97,y+floor,-.47,0x606f74,true);
      panel(u+.04,u+.67,y+1.28,y+1.95,-.413,k%3?0x789799:0xcbb987,true);
      for(const t of [1.35,1.45,1.84])panel(u+.04,u+.67,y+t,y+t+.044,-.342,lip,true);
    }
  }
  face([[l,b+h,d],[r,b+h,d],[r,b+h,0],[l,b+h,0]],below);
}
