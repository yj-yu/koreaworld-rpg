// The same casement, blind and opaque apron occupy the same coordinates
// at noon and at night. One texture serves all tiers of each facade.
const {round,min,max,floor,exp}=Math;
const blend=(a,b,t)=>a.map((v,i)=>max(0,min(255,round(v+t*(b[i]-v)))));
const dusk=[6,9,11],silver=[184,194,196];
const ridge=(v,c,w)=>exp(-(((v-c)/w)**2));
function unit(x,y){
  let a=Math.imul(x+313,1234577)^Math.imul(y+37,155921);
  a=Math.imul(a^(a>>>16),0x45d9f3b);
  return ((a^(a>>>16))>>>0)/4294967296;
}

function shoppingCentre(cell){
  cell('skylight',388,0,36,136,(u,v,i,j)=>{
    const a=i%16,b=j%33;
    if(a===0||b===0)return [[66,81,82],dusk];
    if(a===1||b===1)return [[132,149,145],[24,27,27]];
    const q=unit(floor(i/16),floor(j/33));
    const gleam=.26*ridge(u+.58*v,.97,.077);
    return [blend([30,53,59],[93,139,152],.35*q+.27*v+gleam),
      blend(dusk,[220,177,124],q>.67?.18+.25*v:.054)];
  });
  // Continuous blue glass on the round corner. A strip crosses eight
  // floors. The broken white rings turn at the original survey vertices.
  cell('rotunda',388,268,36,144,(u,v,i,j)=>{
    const floorId=floor(j/17.5),y=j%17.5;
    if(y<2)return [[218,220,213],dusk];
    if(y<2.9||y>16)return [[65,103,127],dusk];
    const variation=unit(floor(i/8),floorId);
    const glint=.34*ridge(u,.35,.32)+.22*ridge(u,.84,.063);
    let day=blend([10,51,81],[115,203,222],.48-.41*v+glint+.14*variation);
    if(i%8===0||y>10&&y<11)day=blend(day,[23,48,64],.35);
    const on=variation>.78?.32:.074;
    return [day,blend(dusk,[130,187,207],on*(y<6?1:.62))];
  });
}

export function nambuGlass(site){
  const centre=site.wing==='kukje-electronics';
  const platinum=site.wing==='platinum',villa=site.wing==='univill';
  const sharp=!centre&&!platinum&&!villa;
  const sky=centre?[121,182,209]:platinum?[172,214,220]:villa?[175,218,219]:[160,198,216];
  const dark=centre?[17,49,69]:platinum?[53,82,91]:villa?[58,86,90]:[50,79,93];
  const apron=centre?[220,218,211]:platinum?[213,201,190]:villa?[209,211,207]:[204,208,209];
  const count=site.floors-(centre?10:2),size=centre?16:24;
  const step=floor(380/count);
  return cell=>{
    if(centre)shoppingCentre(cell);
    // Narrow seams on stone returns and the two blank service walls.
    const courses=centre?16:count;
    cell('tile',388,centre?136:0,36,4+courses*(centre?8:12),(u,v,i,j)=>{
      const pitch=centre?8:12;
      const row=floor(j/pitch),col=floor(i/8);
      const wall=centre?[218,214,203]:villa?[182,185,186]:
        platinum?[216,205,201]:[204,208,211];
      const side=i%8===0;
      const joint=j%(pitch/2)===0;
      const shade=joint?.147:side?(villa?.042:.096):0;
      const day=blend(wall,[92,95,98],.052*unit(row,col)+shade);
      return [day,dusk];
    });
    cell('bay',0,0,388,count*step+4,(u,v,i,j)=>{
      const x=i%size,y=j%step,row=floor(j/step),col=floor(i/size);
      const section=centre?floor(x/8):floor(x/6),across=col*5+section;
      const room=unit(17*col+site.index,row+11);
      const pane=unit(across,row+21);
      const light=unit(col+12,5*row+site.index);
      const band=sharp?round(step*.153):1;
      if(y<band||y>=step-band)return [apron,dusk];
      const frame=x===0||x===size-1||x===(centre?8:6)||x===17||!centre&&x===12;
      if(frame||y===band||y===step-band-1){
        const shade=x===0||y===band?[50,74,82]:centre?[63,97,111]:silver;
        return [shade,dusk];
      }
      // The full-height glazing at Univill has dark ventilation blades
      // and narrow opening lights. The Sharp has much deeper sill panels.
      if((villa&&col%2===1||platinum&&col%3===0)&&x<=3){
        return [y%2===0?[115,124,124]:[59,69,74],dusk];
      }
      const gloss=.23*ridge(u,.28,.14)+.16*ridge(u,.84,.071)+.17*ridge(u,.675,.017);
      const reflection=.6+.18*pane+gloss-.37*v;
      const skyline=u<.18?.44:u<.26?.36:u<.44?.65:u<.68?.46:.57;
      const blind=!centre&&y/step<.137+unit(col+48,row*3)**3*.58&&room>.47;
      let day=blend(dark,sky,reflection+.13*room);
      if(v>skyline)day=blend(day,dark,.12+.11*unit(col,section));
      if(blind)day=blend(day,[217,212,193],.52);
      if(y===band+1)day=blend(day,dark,.29);
      const lamp=light>.8?[183,210,224]:room<.42?[250,194,134]:[245,221,178];
      const on=light>(centre?.62:.711);
      const level=(blind?.46:1)*(section===0?.81:1)*(y===band+2?1.26:.83);
      let night=blend([5,10,15],lamp,on?(.42+.48*room)*level:.032);
      if(y>=step-band-3&&x%6<3&&pane>.48)night=blend(night,dusk,.6);
      if(!centre&&y===step-band-4&&x>5)return [blend(day,silver,.47),dusk];
      if(x%6===1&&pane>.65&&!centre){
        day=blend(day,[160,156,149],.48);
        night=blend(night,dusk,.52);
      }
      return [day,night];
    });
    cell('hall',0,384,388,28,(u,v,i,j)=>{
      const bay=floor(i/16),x=i%16;
      if(x===0||x===15||j===0||j===23)return [apron,dusk];
      if(x===8||j===6||j===21)return [[67,83,90],dusk];
      const shade=.67+unit(bay,site.index)*.19-.41*v;
      const tint=bay%4===3?[169,207,212]:[251,221,165];
      const beam=ridge(j,8,1.68)*ridge(x,7,5.8);
      let day=blend(dark,sky,shade+.28*beam);
      if(j>12&&x>9)day=blend(day,[113,108,88],.34);
      const lit=unit(bay,27)*.28+(j>13&&x%4===1?.044:.32)+.46*beam;
      return [day,blend([12,21,26],tint,lit)];
    });
  };
}
