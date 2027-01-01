// A single sheet has two views of every surface. Sunlight uses the left half.
// At dusk the game mixes in the right half with a second set of coordinates.
// Paint each elevation continuously so reflections cross individual frames.
import { displayAtlas } from './myeong-retail.mjs';

const {abs,cos,exp,floor,max,min,round,sin}=Math;
const fract=x=>x-floor(x), bell=x=>exp(-x*x);
const rgb=(...v)=>v.map(x=>max(0,min(255,round(x))));
const seam=x=>abs(fract(x+.5)-.5);
const mix=(a,b,x)=>a+(b-a)*x;

export function hanjinGlass(){
  const {cell,uv,png}=displayAtlas(512,512);

  // Alternating casements behind a continuous blue skin. The main window
  // fields have 19 pairs in three banks, with one light per occupied pair.
  // The dark floor and the narrow ventilation slots are deliberate.
  function offices(side,panes){
    return (u,v)=>{
      const along=u*panes,p=floor(along),pair=p>>1;
      const row=floor(v*20),t=fract(v*20),s=fract(along);
      const back=side===2, avenue=side===0;
      const seed=(p*17+row*11+p*row*3+side*29)%31;
      const shift=sin(.55*seed)*.0025;
      const x=u+shift, y=v+shift*.57;
      // Different skyline silhouettes in the two street-facing sheets.
      // Reflected shops low on the avenue have a cool edge and a warmer core.
      const ridge=avenue ? .60+.23*x : .66-.18*x;
      const tower=x<.18 ? .09 : x<.41 ? -.06 : x<.73 ? .05 : -.02;
      const low=y>ridge+tower;
      const pitch=y+(avenue?-.23:.15)*x;
      const cross=x*29+v*.45;
      const frame=fract(cross)<.13 || fract(pitch*33)<.14;
      const shadow=low?(frame?.87:.59):1;
      const sky=(1.04-.28*v+.09*cos(u*6+side*2)+.045*cos(p*1.4))*shadow;
      const glint=bell(7*(x-.16-side*.33))*(.17+.13*cos(y*26));
      const horizon=low?.88+.12*sin(pitch*126):1;
      const mullion=abs(s-.5)>.393;
      const cover=t<.11||t>.92;
      const edge=(mullion?.88:1)*(cover?.57:1);
      const relief=(low?15:9)+(frame && low?16:0);
      const cloud=5*round(2.5*bell((v-.12-.08*sin(u*4))*9));
      const light=round((sky+glint)*edge*horizon*22)/22;
      const day=rgb((47+cloud+relief)*light,(119+cloud+relief)*light,(159+cloud+relief)*light);

      const finish=cover?.56:mullion?.8:1;
      const base=round(5*finish*(.80+.17*cos(14*x)+.09*sin(p*7))*(1.08-.3*v))/5;
      let r=7*base,g=16*base,b=29*base;
      // Broken highlights of the opposite facades. Warm shop lights lower
      // down alternate with cooler pools in the recessed street windows.
      if(!back && v>.23){
        const band=y+(avenue?.086:-.048)*(x-.5);
        const level=floor(24*band),col=floor(cross);
        const bright=bell((x-.43)*3.5)*bell((band-.66)*6.9);
        const gallery=bell((x-.61)*7)*bell((band-.38)*21);
        const lower=bell((x-.76)*8)*bell((band-.86)*21);
        const segment=fract(cross);
        const pane=segment<.14?.20:segment<.26?.52:1;
        const light=fract(band*24);
        const strut=light<.19?.27:light<.69?.83:light<.78?1:.11;
        const zone=(level*73+col*47+level*col*19)%101;
        const panels=(zone<38?.11:zone<70?.43:1)*strut*pane;
        const cove=bell((band-.63)*37)*bell((x-.33)*5.3);
        const wash=(.16+panels)*(.85*bright+.73*gallery+.53*lower)+cove*panels*.45;
        const glow=round(wash*(avenue?1:.25)*finish*12)/12;
        const warm=level%4===0 || (level+floor(cross/6))%7===2;
        r+=glow*(warm?211:96);
        g+=glow*(warm?166:160);
        b+=glow*(warm?101:234);
      }
      const q=(pair*31+row*43+pair*row*7+side*29)%101;
      const active=(avenue ? [0,0,18,76,56,4,27,20,61,46,14,16,18,39,38,68,30,7,3,28]
        : [0,0,44,69,21,12,24,53,60,19,38,66,14,61,69,41,61,13,22,34])[row];
      const lamp=q<active && p%2===(side&1) && (row!==2 || abs(u-.5)>.24);
      if(lamp && !mullion && t>.20 && t<.83){
        const dim=(back?.67:1)*(.59+.23*sin(.9*q))*(.91+.09*cos(3*s));
        const ceiling=t<.32 ? 1.23 : t>.68 ? .71 : 1;
        const tint=dim*ceiling;
        r+=tint*(q%6===0?155:105);
        g+=tint*169;
        b+=tint*(q%6===0?90:142);
      }
      // Light behind the high white letters and reflected light from the
      // blue strips at either edge, with a separate profile for each floor.
      if(!back){
        const glow=bell((x-.5)*7)*bell((y-.087)*30);
        const blue=bell(min(u,1-u)*23)*bell(seam(v*10+.11)*8);
        r+=glow*22;
        g+=glow*32+blue*19;
        b+=glow*54+blue*61;
      }
      return [day,rgb(...[r,g,b].map(c=>4*round(c/4)))];
    };
  }

  cell('east',0,0,232,324,offices(0,38));
  cell('south',232,0,232,324,offices(1,38));
  cell('return',0,324,196,184,offices(2,32));

  // The two bright blades are modelled. Their falloff stays on the darker
  // fins between them. Rear service risers have no verified night lighting.
  for(let k=0;k<2;k++)cell('screen'+k,464,k*162,48,162,(u,v)=>{
    const q=fract((1-v)*16);
    const rib=q<.15?1.4:q<.34?.50:.69;
    const slot=fract(u*3);
    const room=slot>.35 && slot<.73 && v>.31 && v<.60;
    const tint=(room?1.16:1)*rib*(1-.15*u);
    const light=k ? 0 : (bell((v-.862)*22)+bell((v-.915)*22)+.35*bell((v-.889)*8));
    return [
      rgb((55+17*room)*tint,86*tint,108*tint),
      rgb(10*tint+8*light,(room?62:19)*tint+27*light,(room?65:27)*tint+94*light)
    ];
  });
  // The street-level frieze is backed by glazing. A few office windows
  // remain visible through the top of the grille in both reference views.
  cell('plinth',196,324,232,112,(u,v)=>{
    const slat=fract(v*12),x=fract(u*38);
    const frame=abs(x-.5)>.39;
    const casement=!frame && v>.08 && v<.31 && fract(u*19)<.46;
    const wash=bell((u-.53)*4)*bell((v-.90)*4);
    const steel=slat<.13?1.22:slat<.3?.58:.89;
    const sun=steel*(frame?.74:.90+.17*bell((u-.37)*7))*(1-.25*v);
    const room=casement ? (.68+.19*cos(u*43))*steel : 0;
    return [rgb(51*sun,90*sun,113*sun),
      rgb(8+room*78+wash*30,17+room*131+wash*28,30+room*93+wash*22)];
  });

  cell('led',428,324,40,112,(u,v)=>{
    const core=bell((v-.5)*3.7);
    return [rgb(149+38*core,165+49*core,175+57*core),
      rgb(49+119*core,80+132*core,248+7*core)];
  });
  cell('white',468,324,44,112,(u,v)=>[
    rgb(248-31*v,248-27*v,242-19*v),[239,247,255]
  ]);
  cell('soffit',196,436,232,76,(u,v)=>{
    const recess=seam(u*13),shade=1-.45*v;
    const pool=bell(recess*5)*bell((v-.52)*4), lamp=recess<.088 && abs(v-.5)<.09;
    const warm=lamp?1:.13+.57*pool;
    return [rgb(150*shade,154*shade,155*shade),rgb(255*warm,223*warm,173*warm)];
  });
  // The northeast solid return faces the neighbouring screen. Its low
  // panels take a warm bounce while the upper ones remain in cool shadow.
  cell('pier',428,436,84,76,(u,v)=>{
    const x=floor(.38+u*16.24),y=floor(v*44);
    const light=.93+.04*cos(x*5.7+y*3)+.08*(1-v)-.13*bell((v-.83)*7);
    const warm=bell((v-.86)*4.9)*(.19+.81*bell(u*2.1));
    return [rgb(184*light,188*light,195*light),
      rgb(23+133*warm,28+65*warm,40+47*warm)];
  });
  return {uv,png};
}
