// The bowed wall sees a wider stretch of sky than the flat shades at
// number 134. Break the reflection at real panes and hold the alignment
// between the two halves of the day and night atlas.
const {exp,floor,min,max,round}=Math;
const mix=(a,b,t)=>a.map((v,i)=>round(v+(b[i]-v)*t));
const tint=(a,t)=>a.map(v=>min(255,max(0,round(v*t))));
const gleam=(x,c,w)=>exp(-(((x-c)/w)**2));
const dim=[4,8,11];
function noise(u,v){
  let s=Math.imul(u+227,1262713)^Math.imul(v+557,2654435761);
  s=Math.imul(s^(s>>>15),2246822519);
  return ((s^(s>>>16))>>>0)/4294967296;
}

function glazing(bays,rows,dx,dy,arc,fold){
  const background=arc?[26,64,124]:fold?[24,97,108]:[16,51,54];
  const light=arc?[141,195,249]:fold?[138,216,217]:[101,158,160];
  const frames=arc?[54,75,108]:[28,61,68];
  return (u,v,i,j)=>{
    const col=floor(i/dx),row=floor(j/dy),x=i%dx,y=j%dy;
    const panel=noise(col+rows,row+2*bays),shade=noise(col,row+19);
    const circuit=noise(floor((col+row%4)/4)+bays,row);
    const a=u+.008*(panel-.5);
    const band=arc?.56+.19*gleam(a,.66,.25):.38+.15*gleam(a,.51,.25);
    let day=mix(background,light,band+.21*(1-v)+.12*gleam(a,.74,.05)-.27*v);
    // A pair of dark towers reflected in the lower glazing. Narrow
    // transoms and bright corners line up from one sash to the next.
    const k=floor(a*9),edge=[.42,.56,.81,.61,.38,.52,.73,.48,.34][k]??.71;
    if(v>edge){
      const t=i+floor(4.3*panel),r=j+floor(3*panel);
      const returnWall=t%13===0||r%9===1;
      const ink=arc?[10,29,57]:[13,34,38];
      day=mix(day,returnWall?frames:ink,min(.71,.46+2*(v-edge)));
    }
    if(arc){
      // Longer bright streaks show through between the dark towers
      // reflected in the lower part of the bowed glass.
      const glint=gleam(a,.276,.021)+.49*gleam(a,.67,.026);
      const opening=gleam(a,.284,.054)+gleam(a,.712,.049);
      day=mix(day,[141,188,252],.19*glint+.35*opening*v*v);
      day=tint(day,.965+.085*gleam(a,.52,.32));
    }
    const shutter=y<2+floor((dy-6)*shade**5);
    let night=circuit>.5&&panel>.09
      ?tint(circuit>.8?[247,191,117]:[173,205,238],.58+.29*panel):dim;
    if(shutter){
      day=mix(day,[172,184,184],.08+.1*shade);
      night=tint(night,y%2?.62:.45);
    }
    if(y===3&&x>1&&x<dx-1)night=tint(night,1.46);
    if(y>dy*.54 && x<dx*.42 && panel>.44)night=tint(night,.42);
    if(y>=dy-4){
      day=mix(day,frames,arc?.18:.39);
      night=tint(night,.052);
    }
    if(x===0||y===0||arc&&y===dy-5){
      day=tint(day,y===0?.41:.62);
      night=dim;
    }
    if(arc&&y===11){
      day=mix(day,[182,197,216],.48);
      night=tint(night,.51);
    }
    if(arc&&y===dy-3&&shade<.08){
      day=[22,42,64];
      night=dim;
    }
    return [tint(day,.935+.13*panel),night];
  };
}

// Fit one continuous reflection in the margin of each tower atlas.
// The green atlas has a vertical strip, the blue one a horizontal strip.
function foyer(arc,u,v){
  const x=Math.abs(2*u-1),depth=max(.39,x);
  const head=.53-.43*depth,floor=.53+.32*depth;
  const frame=x>.58&&x<.653||x>.842&&x<.941;
  const glass=arc?[47,77,107]:[27,57,53],wall=arc?[141,153,157]:[139,125,102];
  const lamp=arc?[241,209,159]:[202,222,215];
  const glint=gleam(u,.37,.079)+.61*gleam(u,.878,.03);
  let hall;
  if(v<head){
    const line=arc?gleam(x,(.49-v)*1.46,.026):gleam(v,head-.054,.026);
    hall=tint(lamp,.52+.39*line+.2*gleam(v,head,.042));
  }else if(v>floor){
    hall=tint(wall,.53+.46*gleam(x,.63,.093)+.23*v);
  }else if(frame){
    hall=tint(wall,.57+.39*gleam(x,.61,.03)+.32*gleam(x,.899,.041));
  }else{
    const recess=x<.12||x>.18&&x<.31;
    hall=tint(wall,(recess?.29:.64)+.3*gleam(v,head,.082));
  }
  const sky=arc?[132,164,193]:[77,121,121];
  // A dark head channel and the stone floor reflected under the
  // sidelights frame the recess behind the doors. Highlights continue
  // across the four atlas strips, including at the night transition.
  const returnLight=gleam(x,.61,.03)+gleam(x,.884,.048);
  if(v>floor)hall=mix(hall,lamp,.21*returnLight);
  if(v<head)hall=tint(hall,.7+.27*gleam(v,head-.061,.088));
  const sparkle=gleam(u,.305,.014)+gleam(u,.711,.021);
  const daylight=mix(glass,sky,.08+.27*glint+.18*sparkle+.24*(1-v));
  const edge=gleam(v,head,.032)+.55*gleam(v,floor,.028);
  const inner=tint(hall,.87+.21*returnLight+.31*edge);
  return [mix(daylight,inner,arc?.41:.36),inner];
}

export function officeWindows(arc){
  return cell=>{
    for(let i=0;i<4;i++){
      if(arc)cell('foyer'+i,i*106,400,106,12,(u,v)=>foyer(true,u,(i+v)/4));
      else cell('foyer'+i,408,i*102,16,102,(u,v)=>foyer(false,v,(i+u)/4));
    }
    if(arc){
      cell('blue',0,0,388,400,glazing(32,22,12,18,true,false));
      // Matte side cores with alternating courses of grey stone.
      cell('core',388,0,36,400,(u,v,i,j)=>{
        const col=floor(i/8),row=floor(j/6);
        const c=.92+.067*noise(col,row)+.13*(1-v);
        return [tint([108,110,123],c*(i%8&&j%6?1:.86)),dim];
      });
    }else{
      cell('green',0,0,244,404,glazing(30,25,8,16,false,false));
      cell('fold',244,0,164,404,glazing(20,25,8,16,false,true));
    }
  };
}
