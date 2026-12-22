// Reflect one street across a run of curved panels. The joints stay on
// floor lines when the camera goes around a corner or crosses into night.
const {max,min,round,floor,exp}=Math;
const tint=(c,t)=>c.map(v=>min(255,max(0,round(v*t))));
const lerp=(a,b,t)=>a.map((v,i)=>min(255,max(0,round(v+(b[i]-v)*t))));
const shine=(d,r)=>exp(-d*d/(r*r));
const black=[1,3,6];
function sample(x,y){
  let f=Math.imul(x+571,73856093)^Math.imul(y+317,19349663);
  f=Math.imul(f^(f>>>15),83492791);
  return ((f^(f>>>14))>>>0)/4294967296;
}

export function dongjaGlass(wing){
  const seed=wing.charCodeAt(0)*31;
  const life=wing==='K',hotel=wing==='T';
  const slate=life?[17,41,69]:hotel?[30,41,51]:[25,41,55];
  const sky=life?[134,191,209]:hotel?[141,164,176]:[155,180,205];
  const metal=life?[99,147,163]:hotel?[174,168,154]:[200,204,201];
  const pitch=life?14:16;
  return cell=>cell('office',0,0,412,life?396:404,(u,v,i,j)=>{
    const col=floor(i/12),row=floor(j/pitch),x=i%12,y=j%pitch;
    const panel=sample(col+seed,row),suite=sample(floor((col+1)/3),row+seed);
    const light=suite>.58&&panel>.064;
    const band=!life&&col>25;
    const a=u+.007*(panel-.5);
    const depth=a<.138?.58:a<.202?.72:a<.393?.49:a<.58?.72:a<.74?.62:.43;
    const gleam=.21*shine(a-.47,.14)+.14*shine(a-.41,.028)+.07*shine(a-.12,.07);
    const skyline=v<depth?0:.17+.06*(floor(i/6)%3)+.043*(j%9>5);
    let day=lerp(slate,sky,(life?.54:.45)+.26*(.4-v)+gleam+.12*panel-skyline);
    let night=light?tint(suite>.76?[247,202,139]:[180,211,226],.64+.25*panel):[5,10,18];
    // The hotel has inset windows. The residential wings have a silver
    // horizontal apron. Blue structural glazing carries across each slab.
    const first=band?3:life?1:2,last=band?12:life?12:hotel?13:11;
    if(y<first||y>last||band&&(x<=1||x>=10)){
      if(life&&!band)return [tint(day,y===0?.58:.8),black];
      const c=tint(metal,.941+.09*suite+.038*panel);
      return [tint(c,y===last+1?.67:x===0?.89:y===0?.85:1),black];
    }
    if(y<first+1+floor(panel**4*7)){
      day=lerp(day,metal,life?.16:.28);
      night=tint(night,.32);
    }
    if(y===first+2&&x>1&&x<10)night=tint(night,1.42);
    if(y>last-3&&panel<.52&&x>6)night=tint(night,.31);
    if(x===0||y===last||band&&x===2)return [tint(day,.57),black];
    if(x===11||y===first||band&&x===9)return [lerp(day,metal,.51),tint(night,.43)];
    if((!life&&x===6)||(life&&y===10&&panel>.61))return [tint(day,.74),tint(night,.48)];
    return [day,night];
  });
}
