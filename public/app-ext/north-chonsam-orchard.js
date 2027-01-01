import {shade} from './north-chonsam-shade.js';
import {source} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {rows} from './north-chonsam-rows.js';
import {sprig} from './north-chonsam-twigs.js';

const {sin,cos}=Math;
const ochre=0x58493f,bark=0x42382e;
const grove=[
  [-51.993,5.655,.908],[-24.753,6.276,1.15],
  [-13.742,6.617,1.054],[5.827,6.258,.985],
  [28.235,5.492,.922],[-59.735,6.187,.815],[-80.326,7.042,.963]
];

export function* wood(k,land){
  const buds=[],crop=[],r=source(81627),fruit=source(12751);
  for(const [i,[x,z,m]]of grove.entries()){
    const [,,,centre,wall,,side]=rows[i];
    const trim=(u,v)=>Math.abs(centre-u)>7.33?v:
      Math.max(v,wall+(side*(u-centre)>-1.71?4.713:3.204));
    const y=land.ground(x,z);
    const lean=r()*.278-.119;
    rings(k,[[x,y-.129,z,.194,.196],[x,y+.11,z,.162,.169,0xcac2a6],
      [x+.041,y+.771*m,z,.129,.126,0xded4ba],
      [x+lean,y+1.276*m,z,.11,.108,bark],
      [x+lean+.091,y+1.801*m,z-.035,.092,.084,ochre],
      [x-.037,y+2.446*m,z+.031,.054,.057,bark]],8);
    land.stop(x,z,.381,.392,2.624*m);
    for(let j=0;j<7;j++){
      const a=2.4*j+.563*i,d=(j<5?1.053:.492)+.385*r();
      const u=x+d*m*cos(a),v=trim(u,z+sin(a)*d*.686*m);
      const h=y+(j<5?1.958:2.81)*m+r()*.36;
      const p=[u,h,v];
      const b=[x+(u-x)*.493,y+(j<5?1.581:2.34)*m,v*.641+z*.359];
      rod(k,[x+lean,y+(j<5?1.27:1.723)*m,z],b,.051,ochre);
      rod(k,b,p,.038,bark);
      for(const s of [-1,1]){
        const f=a+s*(.446+.38*r());
        const q=[u+m*.58*cos(f),h+m*(.356+r()*.359),v+m*.456*sin(f)];
        rod(k,p,q,.02,ochre);
        buds.push([p,q,f,m]);
        const reach=.473+fruit()*.455;
        const end=u+m*reach*cos(f);
        // Bend one fruiting tip inwards so the basket clears the wall.
        const back=i===2&&j===3&&s===1?.362:0;
        const t=[end,h+m*(fruit()*.29-.331),trim(end,v+m*reach*sin(f)-back)];
        if(r()<.93){
          if(j%3||s===1)buds.push([p,[t[0],t[1]+.223,t[2]],f+.067,.428*m]);
          rod(k,p,t,.014,bark);
          crop.push(t);
          if(fruit()<.33){
            const a=[t[0]+.227*s,t[1]+.126,trim(t[0]+.227*s,t[2]+.09)];
            rod(k,t,a,.012,bark);crop.push(a);
          }
        }
      }
      if(j===1||j===5)buds.push([b,p,a,m]);
    }
    yield;
  }
  yield* shade(k,land,buds);
  return {buds,crop};
}

export function* canopy(k,buds){
  const shades=[0x669549,0x69a458,0xb6ae45,0x76ad48,0x7ba652];
  for(const [j,[[u,h,v],[x,y,z],a,m]]of buds.entries()){
    for(let i=-1;i<=1;i++){
      const b=a+.811*i,w=.694*m,f=w*cos(b),d=w*sin(b);
      const c=x+(.336+.341*i)*sin(b)*m,e=z-(.336+.341*i)*cos(b)*m;
      const Y=y+(i===1?.614:i===0?.249:-.02)*m;
      const g=i===1?.32:-.21;
      k.face([u-.67*f,h,v-.67*d],[u+.67*f,h,v+.67*d],
        [c+f,Y+g,e+d],[c-f,Y-g,e-d],shades[(j+i+2)%5],sprig,.765);
    }
    if(j%21===20)yield;
  }
}
