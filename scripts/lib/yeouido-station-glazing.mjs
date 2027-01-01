// The two facades occupy the same area of their respective day and
// emission atlases. Keep the mullions and recessed lights registered.
const {min,max,round,exp,floor,sin}=Math;
const mix=(a,b,t)=>a.map((v,i)=>round(max(0,min(255,v+(b[i]-v)*t))));
const dark=[2,4,7],pale=[223,225,218];
const band=(u,p,r)=>exp(-(((u-p)/r)**2));
function noise(x,y){
  let n=Math.imul(x+801,3428441)+Math.imul(y+347,924781);
  n=Math.imul(n^(n>>>14),7967033);
  return ((n^(n>>>15))>>>0)/4294967296;
}

// An illuminated office may have a lowered blind on either of two bays.
// Leave a dark spandrel between neighbouring occupied floors.
function interior(col,row,u,v){
  const blind=noise(col,row);
  const occupancy=noise(floor((col+(row%3))/3),row+47);
  if(occupancy<.57||v<.14||v>.79||blind<.048)return [4,10,16];
  const lamp=occupancy>.78?[252,193,135]:[174,218,240];
  let amount=.44+.3*blind+.39*band(v,.23,.063);
  if(v<.13+.56*blind**4)amount*=.42;
  if(v>.54 && u>.28 && u<.68 && blind<.5)amount*=.37;
  return mix(dark,lamp,amount);
}

// Receding ceiling lights and reflected daylight behind the entrance
// glass. These surfaces are illustrative and do not model real interiors.
function vestibule(cell,blue){
  cell('letter',256,364,8,48,()=>[[245,236,213],[248,222,176]]);
  cell('vestibule',264,364,160,48,(u,v)=>{
    const x=Math.abs(u-.5),r=v-.52;
    const side=x>.35;
    const pier=x>.252&&x<.304;
    const jamb=Math.abs(x-.235)<.01||x<.006;
    const ceiling=v<.28-.26*x,floor=v>.756+.24*x;
    const warm=blue?[190,205,222]:[240,194,147];
    let surface=ceiling?[81,79,74]:floor?[149,144,129]:
      pier?[165,154,134]:side?[106,99,84]:jamb?[56,65,69]:[83,95,99];
    const tube=band(x,.132-.28*r,.012)*band(v,.12,.088);
    const lamp=band(v,.217,.019)*band(x,.31,.05);
    const glow=tube+.65*lamp+.14*band(v,.26,.19);
    // The warm reflected floor at 70 continues the shop glazing,
    // while the two aluminium jambs at 83 reflect cooler daylight.
    const reveal=Math.abs(x-.218);
    if(!ceiling&&!floor&&reveal<.015)surface=blue?[159,181,195]:[166,147,120];
    if(!ceiling&&!floor&&x<.116){
      surface=mix(surface,warm,band(x,.071,.037)*.32);
      if(x<.004||v<.247)surface=[43,51,54];
    }
    if(!side&&!ceiling&&!floor&&v>.62)surface=mix(surface,[50,50,52],.33);
    if(floor)surface=mix(surface,warm,.4*band(x,.294,.024));
    const sky=blue?[40,85,125]:[113,129,136];
    const glint=.15*band(u,.27,.062)+.2*band(u,.754,.024);
    let day=mix(surface,sky,.136+.324*(1-v));
    day=mix(day,pale,glint+.57*glow);
    if(v>.39+.13*Math.abs(u-.36)&&v<.57)day=mix(day,[29,48,58],.14);
    const night=mix(surface,warm,glow+(pier?.41:floor?.3:.08));
    return [day,night];
  });
}

export function blueAtlas(cell){
  vestibule(cell,true);
  // Each half of the perimeter has 42 panes over twenty office floors.
  // Broad and narrow highlights cross adjacent glass sheets on the curve.
  cell('cobalt',0,0,424,344,(u,v,i,j)=>{
    const col=floor(i/10),row=floor(j/17),x=i%10,y=j%17;
    const pane=noise(col+54,row),shift=u+.004*(pane-.5);
    const reveal=y===0||x===0;
    const sky=[80,166,252],ink=[8,33,89];
    const city=shift<.13?.73:shift<.28?.5:shift<.42?.59:shift<.59?.38:shift<.81?.65:.54;
    const line=.096*band(shift,.34,.13)+.24*band(shift,.73,.014);
    let day=mix(ink,sky,.256+.385*(1-v)+.101*pane+line);
    if(v>city)day=mix(day,[16,39,80],.32);
    // A pale column of sky separates two dark vertical reflections
    // on each rounded end. Keep the broad elevation relatively quiet.
    const corner=band(shift,.086,.024)+band(shift,.809,.034);
    const near=band(shift,.129,.017)+band(shift,.853,.021);
    const far=band(shift,.047,.014)+band(shift,.769,.013);
    const shine=.17*band(shift,.245,.042)+.53*corner+.24*band(shift,.91,.045);
    day=mix(day,[164,218,253],shine);
    day=mix(day,[3,19,48],near*(.34+.58*v)+far*(v>.41?.79:.17));
    if(y>12||y===1)day=mix(day,ink,.14);
    if(y<2+floor(8*pane**5))day=mix(day,pale,.071);
    if(reveal)return [mix(day,ink,.47),dark];
    return [day,interior(col,row,(x+.5)/10,(y+.5)/17)];
  });
  cell('smoked',0,344,256,68,(u,v,i,j)=>{
    const x=i%9,y=j%32,col=floor(i/9),row=floor(j/32);
    if(x===0||y===0)return [[44,44,55],dark];
    const pane=noise(col,row+373);
    const daylight=.16+.51*band(u,.36,.174)+.54*band(u,.61,.071)+.17*pane;
    const corner=band(u,.084,.013)+band(u,.81,.017);
    let day=mix([24,26,46],[154,157,184],(v>.76?.78:1)*daylight);
    day=mix(day,[181,202,232],.67*corner);
    if(y<4)day=mix(day,dark,.21);
    return [day,interior(col,row,x/9,y/32)];
  });
}

export function stoneAtlas(cell){
  vestibule(cell,false);
  // A square opening with a thin bright surround and a shaded sill.
  // The lower two courses use real returns and the central pane alone.
  cell('granite',0,0,424,364,(u,v,i,j)=>{
    const x=i%35,y=j%36,col=floor(i/35),row=floor(j/36);
    const pane=noise(col,row),glow=band(u,.62,.27);
    const stone=mix([167,139,128],[217,181,155],.24+.31*pane+.17*glow);
    if(x===0||y===0||y===35)return [mix(stone,[59,44,40],.58),dark];
    if(x===1||y===1)return [mix(stone,pale,.46),dark];
    const edge=min(x-5,29-x,y-5,28-y);
    if(edge<0)return [mix(stone,pale,(noise(i,j)-.5)*.073),dark];
    if(edge===0)return [[103,80,66],dark];
    if(edge===1)return [[230,215,191],dark];
    if(edge===2)return [x===7||y===7?[54,59,63]:[134,144,142],dark];
    let day=mix([44,72,91],[169,212,219],.18+.31*pane+.21*glow+.13*(1-v));
    if(y<9+pane**4*12)day=mix(day,pale,.34);
    // Slanting ceiling tubes appear behind a few of the square panes.
    if(pane>.6&&x>11&&x<20&&Math.abs(y+.44*x-20)<.81)day=mix(day,pale,.72);
    if(y>24 && x<16 && pane<.35)day=mix(day,dark,.32);
    return [day,interior(col,row,x/35,y/36)];
  });
  // Use a quiet mauve field on the curved corner screen, without
  // reproducing a contemporary advert or a tenant logo.
  cell('display',0,364,68,48,(u,v,i,j)=>{
    const arc=band(u,.68+.17*sin(v*4.1),.061);
    const t=arc*.21+.46*u+.16*(1-v)+(j%5===0?0:.059);
    return [mix([186,158,224],[251,214,250],t),mix([96,65,162],[211,156,187],t)];
  });
  cell('arcade',136,364,120,48,(u,v,i,j)=>{
    const x=i%29,col=floor(i/29),pane=noise(col,43),bay=i%58;
    if(x===0||j===0||j===23)return [[64,55,51],dark];
    // Two-storey glazing reflects the sky above the transom. A second
    // line of darker glazing and stone piers is visible behind the shops.
    const upper=v<.52,p=upper?v/.52:(v-.52)/.48;
    const edge=Math.abs(bay/58-.5),pillar=bay<5||bay>54;
    const ceiling=p<.287-.23*edge;
    const paving=max(0,min(1,(p-.817-.118*edge)*14));
    const post=bay===21||bay===43;
    const lamp=band(x,14,7)*band(p,.154,.056);
    const wash=band(p,.253,.126)*(.43+.31*pane);
    const slope=upper?.078*edge:0;
    let room=pillar?[160,148,130]:ceiling?[61,63,63]:
      post?[42,49,53]:bay<22?[89,90,84]:bay<43?[55,69,78]:[119,103,83];
    if(!pillar&&!ceiling){
      if(p>.592+slope)room=mix(room,[38,46,54],.57);
      if(j===15||j===34)room=mix(room,pale,.251);
      room=mix(room,[121,118,111],paving);
    }
    const reflection=.21*band(u,.37,.24)+.086*pane;
    const gleam=band(x,22,2.8)*.108+band(x,5,2)*.059;
    const sky=mix([106,143,173],[252,197,158],(upper?.47:.077)+reflection);
    let day=mix(room,sky,upper?.691:.34);
    day=mix(day,pale,gleam+.19*lamp+.14*wash);
    const glow=(ceiling?.094:pillar?.19:.028+.13*paving)+.74*lamp+wash;
    const night=mix(room,col===3?[233,211,182]:[255,194,126],glow);
    return [day,night];
  });
  cell('canopy',120,364,16,48,(u,v)=>{
    const stripe=band(u,.47,.28);
    return [mix([76,68,55],[162,153,140],.54*stripe),[19,15,11]];
  });
  // Four texels per radial panel keep the joints on the bronze ribs.
  cell('louvre',68,364,52,48,(u,v,i,j)=>{
    const c=i%4===0?[99,115,115]:j%7===0?[61,78,82]:[39,64,68];
    return [mix(c,pale,.16*band(u,.63,.17)),dark];
  });
}
