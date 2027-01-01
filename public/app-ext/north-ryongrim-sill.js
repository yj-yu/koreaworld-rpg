import {sash} from './north-ryongrim-glass.js';

// Keep services above the slope. At the river corner a whole extra course
// of stone shows, while the upper path meets the first landing.
const plinth=0x89887c,stone=[0xa29886,0x888372,0x77746c,0x969388,0x999587];
export function skirt(f,read,H,F,near,k){
  const {w,panel,face}=f;
  const low=Math.min(read(0),read(w),read(w*.5));
  const base=Math.min(-.45,low-1.37);
  panel(0,w,base,0,0,plinth);
  if(!near)return;
  for(let j=0;j<7;j++){
    const h=-.126-.44*j;
    if(h<low-.55)break;
    for(let i=0;i<w;){
      const l=i,r=Math.min(w,l+.85+((j+Math.round(l)*5+k)%4)*.216);
      i=r;
      if(h<read((r+l)*.5)-.08||r-l<.19)continue;
      panel(l+.038,r-.038,h-.396,h,.048,stone[(Math.round(l)*9+j*7+k)%5],true);
    }
  }
  panel(0,w,-.113,.034,.079,0x6b6c62,true);
  // Frost drains run in a corner between windows, turning out just
  // above the local surface. The sill under the adjoined wall stays clear.
  if(w<7.3)return;
  const x=.382,t=read(x)+.19;
  f.shelf(x-.057,x+.057,t,H-.38,0,.163,0xa9a99f,0xb6b5a5,0x54564e,true);
  for(let y=t+.25;y<H-.386;y+=F)
    panel(x-.122,x+.122,y,y+.061,.206,0x716e61,true);
  for(const s of [-1,1]){
    const u=x+.054*s;
    const pts=[[u,t+.066,.046],[u,t-.139,.292],[u,t-.05,.381],[u,t+.181,.152]];
    face(s<0?pts:pts.reverse(),0x9a998b,true);
  }
  panel(x-.056,x+.056,t-.125,t-.055,.368,0x444442,true);
}

export function bays(f,x,z,low,high,F,seed,near,read,n=1){
  const u=(x+z)*.5,w=Math.min(1.53,(z-x)/n*.59);
  if(w<.623)return;
  for(let a=0;a<n;a++){
    const t=u+(z-x)*((a+.5)/n-.5);
    const h=read(t);
    for(let j=low;j<high;j++){
      const y=F*j+.815;
      if(y>h+.14)sash(f,t,y,0,w,seed+j+6*a,near);
    }
    if(near&&h<-.778){
      f.panel(t-.421,t+.421,-.611,-.22,.131,0x484b44,true);
      for(let k=1;k<4;k++)f.panel(t-.391,t+.391,-.601+.087*k,-.565+.087*k,.194,0x848980,true);
    }
  }
}
