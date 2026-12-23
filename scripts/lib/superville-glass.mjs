// Each elevation is one strip of occupied floors. Allow overlapping
// groups of floors to vary the blinds on the other sides without misaligning sills.
const {min,max,round,floor,exp,abs}=Math;
const stone=[232,229,222],joint=[214,210,202],shadow=[4,8,10];
const frame=[193,209,208],metal=[217,220,213],reveal=[88,101,104];
const peak=(x,c,w)=>exp(-(((x-c)/w)**2));
const mix=(a,b,t)=>a.map((v,i)=>round(v+t*(b[i]-v)));
const tint=(a,t)=>a.map(v=>max(0,min(255,round(v*t))));
function value(i,j){
  const a=Math.imul(i+119,50597)^Math.imul(j+17,263909);
  const b=Math.imul((a>>>14)^a,21132317);
  return ((b^(b>>>15))>>>0)/4294967296;
}

export function storeys(site){
  const levels=site.floors-2;
  const attic=site.wing==='a'||site.wing==='b'?4:0;
  return {levels,attic,rows:min(17,levels-attic+2)};
}

function marble(i,j){
  const grain=.957+.04*value(floor(i/6),floor(j/7));
  return [i%6===0||j%7===0?joint:tint(stone,grain),shadow];
}

// Within a bay the sliding part shares the light of its fixed neighbour.
// The smaller openers are darker against the blue-green reflective glass.
function glazing(u,v,x,y,n,row,seed){
  const leaf=floor(n*x),t=n*x-leaf,room=value(seed,row);
  const blind=value(seed*7+leaf,row+61);
  const sky=.34+.31*(1-v)+.11*room+.14*peak(u,.35,.24);
  let day=mix([50,100,112],[184,222,219],sky);
  let night=room>.58&&blind>.065?tint(room>.72?[255,217,166]:[193,222,232],.57+.31*blind):shadow;
  if(y<.11+blind**3*.58){
    day=mix(day,[216,225,213],.37);
    night=tint(night,.51);
  }
  if(y>.723)day=tint(day,.835);
  if(y<.23)night=tint(night,1.25);
  if(leaf%3===1&&n>=3&&y<.67){
    if(t>.73&&t<.84||abs(y-.623)<.041&&t<.84)return [metal,shadow];
    if(t<.73&&blind<.26){
      day=tint(day,.49);
      night=tint(night,.64);
    }
  }
  if(t<.048||t>.955||abs(y-.715)<.036)return [frame,tint(night,.12)];
  return [day,night];
}

function elevation(site,mode,step){
  const shop=site.wing==='shops';
  return (u,v,i,j)=>{
    const s=abs(u-.5),row=floor(j/step),y=(j%step+.5)/step;
    const seed=site.index*31+(u>.5?7:0)+(mode==='side'?125:0);
    const stonework=()=>marble(i,j);
    const glass=(a,b,n,key)=>glazing(u,v,(s-a)/(b-a),y,n,row,seed+key);
    const grille=()=>[j%2?[95,89,86]:[126,116,108],shadow];
    const window=(a,b)=>{
      if(y<.21||y>.79||s<a||s>b)return stonework();
      if(y<.29||y>.73||s-a<.006||b-s<.006)return [y<.29?reveal:frame,shadow];
      return glass(a,b,2,5);
    };
    if(shop){
      // The high retail block has a central stair window spanning two
      // levels. The short end walls are mostly stone.
      if(mode==='side'){
        // The return beside the main street has a single off-centre
        // opening and a long scored stone panel alongside it.
        if(y<.06||y>.94)return [joint,shadow];
        if(u>.19&&u<.418){
          if(y<.209||y>.76)return [stone,shadow];
          if(y<.274||y>.71)return [y<.274?reveal:frame,shadow];
          return glazing(u,v,(u-.19)/.228,y,1,row,seed+3);
        }
        if(u>.49&&u<.912){
          if(y>.5&&y<.55)return [[159,157,152],shadow];
          if(y<.5&&i%7===0)return [[196,196,190],shadow];
        }
        return stonework();
      }
      if(s<.108){
        if(row%2===1&&y>.82)return [joint,shadow];
        return glass(0,.108,3,8);
      }
      if(s<.244)return window(.164,.222);
      if(s<.383)return window(.285,.341);
      return stonework();
    }
    if(mode==='side'){
      if(s<.048)return [tint([129,122,115],.73+.23*s/.048),shadow];
      if(s<.089)return y<.12?[stone,shadow]:grille();
      if(s<.231)return glass(.089,.231,4,10);
      if(s<.36)return window(.258,.323);
      return stonework();
    }
    // Outboard glazed balconies, two rows of punched windows, a dark
    // service grille and a wide glazed middle run on the three large faces.
    if(s>.47)return stonework();
    if(s>.303){
      if(y<.093)return [reveal,shadow];
      if(y>.924)return [metal,shadow];
      return glass(.303,.47,4,3);
    }
    if(y<.121||y>.912)return [stone,shadow];
    if(s>.166)return s<.234?window(.178,.228):window(.241,.29);
    if(s>.126)return grille();
    if(mode==='spine'){
      if(s<.051)return [tint([106,105,103],.71+.38*s/.051),shadow];
      return window(.074,.114);
    }
    return glass(0,.126,3,1);
  };
}

export const supervilleGlass=site=>cell=>{
  const {rows}=storeys(site),step=floor(348/rows);
  cell('flat',0,0,252,rows*step+4,elevation(site,'main',step));
  if(site.wing!=='a')cell('side',252,0,172,rows*step+4,
    elevation(site,site.wing==='b'?'spine':'side',step));
  // The street shops use the area reserved for the apartment roof
  // grille. Keep the display glass below its own unlit stone lintel.
  if(site.wing==='shops')cell('display',0,352,224,60,(u,v,i,j)=>{
    const x=i%55,bay=floor(i/55);
    if(j<4||j>51)return [j<4?reveal:metal,shadow];
    if(x<2||x>52)return [reveal,shadow];
    if(x===27||j===17)return [tint(metal,.72),shadow];
    const light=peak(j,9,2.3)*(.4+.48*peak(x,25,14));
    const street=.46+.29*peak(x,11,9)+.09*bay-.28*v;
    const sky=mix([39,56,63],[128,176,174],street);
    return [tint(sky,j<17?.77:1),tint([245,216,167],.08+(bay%3)*.133+light*.73)];
  });
  else cell('crown',0,352,224,40,(u,v,i,j)=>{
    const s=abs(u-.5),y=(j%9+.5)/9;
    if(s>.167&&s<.202)return j%9===0?[stone,shadow]:[[91,96,97],shadow];
    if(j%9===0||j%9===8)return [j%9===0?reveal:metal,shadow];
    const inner=s<=.167;
    return glazing(u,v,inner?s/.167:(s-.202)/.298,y,inner?3:6,
      floor(j/9),site.index*4+(inner?0:1)+(u>.5?2:0));
  });
  if(site.wing!=='shops')cell('grid',0,392,224,20,(u,v,i,j)=>{
    if(i%11===0||j%5===0)return [[104,120,123],shadow];
    return [j<6?[61,77,86]:[41,51,54],shadow];
  });
  cell('stone',224,352,80,60,(u,v,i,j)=>marble(i,j));
  cell('podium',304,352,120,60,(u,v,i,j)=>{
    const x=i%29,col=floor(i/29);
    if(x<2||x>26||j<3||j>52)return marble(i,j);
    if(j===4||j===50||j===35||x===14)return [metal,shadow];
    const glow=peak(x,14,12)*peak(j,12,2.4);
    const sky=.44+.21*peak(x,7,6)-.34*v+.096*col;
    const color=mix([44,68,78],[144,182,180],sky);
    return [tint(color,j<34?1:.72),tint([237,202,153],(col%3===1?.37:.08)+.58*glow)];
  });
};
