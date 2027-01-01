// One daylight and emissive atlas for the three addresses in a row.
// Use the same light behind adjacent panes. Sliding sashes and curtains
// break it up, and an opaque spandrel stays dark across the whole floor.
import {displayAtlas} from './myeong-retail.mjs';

const {round,floor,min,max,exp}=Math;
const mix=(a,b,t)=>a.map((x,i)=>round(x+t*(b[i]-x)));
const shade=(a,t)=>a.map(x=>min(255,max(0,round(t*x))));
const dark=[5,10,14],sill=[201,207,199],metal=[90,112,116];
const colors=[
  0xe3e2d6,0xc2c6c1,0x8f9f9a,0xa3abb0,0x35525a,0x617579,
  0x468061,0x87a293,0xc2afa0,0x292f30,0x696157,0xf0edd0,
  0xaf9172,0x8e8777,0x3d4447,0x789397,0xb1a38a,0x44595b,
  0x9aaba7,0xcac4b1,0xe3decd,
];
export const [white,stone,trim,alloy,ink,steel,green,sage,granite,coal,bronze,paint,
  brass,slate,black,aqua,sand,rail,glass,ivory,pad]=colors;
function rand(a,b){
  let n=Math.imul(1683217,a+3841)^Math.imul(4190173,b+257);
  n=Math.imul(4297999,n^(n>>>13));
  return ((n^(n>>>14))>>>0)/4294967296;
}

function towerGlass(cell,seed){
  cell('flats',0,0,264,384,(u,v,i,j)=>{
    const col=floor(i/20),row=floor(j/10),x=i%20,y=j%10;
    const family=rand(col+seed,row),sash=rand(seed+floor(i/5),row+17);
    const reflection=rand(col+33,row+seed);
    const sky=.22+.39*(1-v)+.21*reflection+.12*exp(-(((u-.31)/.15)**2));
    let day=mix([35,67,76],[148,202,196],sky);
    let night=family>.54&&sash>.09?shade(family>.7?[239,207,153]:[193,216,225],.59+sash*.32):dark;
    // The centre of the recessed stair sits in shade. The short
    // returns at both ends of the wings have small punched windows.
    if(col===12){
      if(y<2||y>6||x===0||x===19)return [shade(metal,y===1?.63:.94),dark];
      if(x===7||x===12)return [metal,dark];
      return [shade(day,.52),family>.76?[90,84,73]:dark];
    }
    if(col>=8){
      const margin=col%2?5:4;
      if(x<margin||x>=20-margin||y<2||y>6){
        const joint=x===1||x===18||y===9;
        return [shade([206,202,192],joint?.86:.97+.03*reflection),dark];
      }
      if(x===margin||x===19-margin||y===2)return [metal,dark];
    }
    if(y===0)return [metal,dark];
    if(y===9||x===0)return [sill,dark];
    if(y===8)return [shade([146,175,170],.83+.14*reflection),dark];
    if(y===1||y===7)return [shade(day,y===1?.58:.82),shade(night,.18)];
    if(y<2+floor(5.4*sash**3)||x%5===2&&sash>.76){
      day=mix(day,[220,222,203],.57);
      night=shade(night,.56);
    }
    if(x===10||x===4||x===16||y===6)return [mix(day,sill,x===10?.64:.28),shade(night,.13)];
    if(y===2)night=shade(night,1.28);
    return [day,night];
  });
  // Close horizontal bands across the chamfered glazed face. Narrower
  // stone bays on the flanks carry two aluminium-framed windows.
  cell('suites',264,0,160,384,(u,v,i,j)=>{
    const x=i%13,y=j%10,col=floor(i/13),row=floor(j/10);
    const office=col<6,k=rand(floor(col/2)+seed,row+11),blind=rand(col,row+seed);
    const sky=.49-.28*v+.24*exp(-(((u-.26)/.15)**2))+.12*blind;
    let day=office?mix([24,54,76],[94,184,211],sky):mix([29,60,72],[151,184,181],sky);
    let night=k>.6&&blind>.08?shade(k>.82?[248,213,165]:[168,210,224],.54+blind*.35):dark;
    if(!office&&(x<2||x>10||y===0||y>6))return [y===7?metal:sill,dark];
    if(x===6||x===0||y===1)return [shade(day,.6),shade(night,.19)];
    if(office&&(y===9||y===6))return [y===9?sill:[113,160,171],dark];
    if(office&&(y===0||y>6))return [shade(day,.71),dark];
    if(y<2+floor(blind**3*4)) {
      day=mix(day,[199,204,193],.45);
      night=shade(night,.52);
    }
    return [day,night];
  });
  // Solids sample the centre of a 20 px swatch, so the whole row
  // fits in a single material and never needs a second opaque draw.
  cell('stone',0,384,424,28,(u,v,i)=>{
    const v0=colors[floor(i/20)];
    return [[v0>>16,(v0>>8)&255,v0&255],[0,0,0]];
  });
}

const peak=(u,x,w)=>exp(-(((u-x)/w)**2));

// One view through the whole vestibule across the fixed side panes,
// stainless steel sliding leaves and high transom. Reflections on the
// outer glass stay cooler than the light in the second row of doors.
function vestibule(shop){
  return (u,v,i,j)=>{
    const x=Math.abs(u-.5),jamb=Math.abs(x-(shop?.31:.234));
    const gradient=peak(u,.26,.29)+.66*peak(u,.9,.1);
    const line=Math.abs(x-.382)<.014||jamb<.012;
    const lit=shop?[247,213,176]:[226,216,187];
    const pane=shop?[78,97,119]:[57,94,78];
    const glass=mix(pane,[165,191,185],.13+.24*gradient+.23*peak(v,.176,.17));
    const floorLine=.789+.132*x;
    let hall,shine;
    if(v<.31){
      // The cool tint continues across the transom.
      const wash=peak(v,.211,.031);
      const lamp=peak(v,.172,.011)*(peak(x,.115,.02)+peak(x,.36,.018));
      hall=shade(lit,.34+.28*wash+.93*lamp);
      shine=.64+.41*lamp+.25*peak(u,.81,.085);
    }else if(v>floorLine){
      hall=shade(lit,.33+.16*peak(jamb,0,.06)+.11*gradient);
      shine=.61+.08*peak(v,floorLine,.04);
    }else if(jamb<.021||Math.abs(v-.421)<.012||x<.006){
      hall=shade([110,104,90],line?.97:.41);
      shine=.27+.19*gradient+(line?.33:0);
    }else{
      const behind=x<(shop?.31:.234),lamp=peak(v,.38,.014)*peak(x,.133,.05);
      const wall=behind?.23+.08*peak(v,.49,.17):.45+.22*peak(x,.335,.096);
      const rail=v>.646&&v<.656||v>.777?.52:1;
      hall=shade(lit,rail*wall+.55*lamp+.14*peak(jamb,.039,.031));
      shine=.72+.14*floor(i/11%2)+.21*peak(u,.747,.055);
    }
    // Courtyard trees show through the high transom. Their reflections
    // fade at dusk, leaving the second line of the vestibule visible.
    const foliage=peak(v,.24,.153)*(.19+.72*rand(floor(i/4),floor(j/3))+.13*rand(i,j));
    const tint=shop?[160,178,186]:[121,158,88];
    const reflected=mix(glass,tint,foliage*.76);
    const highlight=peak(u,.884,.028)+.91*peak(u,.202,.016);
    const day=shade(mix(reflected,hall,v<.31?.21:.53),shine+.45*highlight+.12*peak(v,.44,.021));
    return [day,shade(hall,.94+.06*gradient)];
  };
}

// The courtyard has green privacy glass under a blue spandrel. The two
// street lots have clearer ground glazing under a stone and louvre band.
function podium(shop){
  return (u,v,i,row)=>{
    const j=floor(row*96/80);
    const bay=floor(i/21),x=i%21;
    const shine=peak(x,6,5),lit=bay===1||bay===3;
    if(shop&&j<28){
      const slat=row%4;
      return [slat===0?[142,134,116]:slat===1?[73,69,61]:[55,56,52],dark];
    }
    if(!shop&&j<31){
      const joint=j===12||j===24||x===0;
      return [shade([94,116,134],joint?.6:.99+.22*shine-.11*v),dark];
    }
    if(j<49){
      const groove=j===33||j===43||j===48;
      return [shade(shop?[202,188,172]:[209,202,188],groove?.49:1-.08*v),dark];
    }
    const edge=x===0||x===20||j===64||j===90;
    if(edge)return [shop?[111,112,104]:[96,100,98],dark];
    const blind=!shop&&bay%2===0&&j>56&&j<81;
    if(blind)return [shade([142,184,166],row%3===0?.82:1),[12,21,23]];
    const spot=peak(j,57,3)*peak(x,11,6);
    const glass=shop?[89,98,101]:[73,99,95];
    const day=shade(glass,.53+.42*shine+.17*spot+.12*bay+.48*peak(x,16,1.1));
    const night=shade([225,197,155],(lit?.36:.135)+.33*spot+.09*shine-(j>81?.086:0));
    return [day,night];
  };
}

// Pale stone surrounding the lower windows. The two rows directly
// above the courtyard cornice have deeper reveals than the upper bays.
function courses(u,v,i,j){
  const x=i%14,y=j%11,k=floor(i/14),r=floor(j/11);
  const key=rand(k,r+43),edge=k===0||k===5;
  const left=edge?3:1,right=edge?11:13;
  if(x<left||x>right||y<2||y>7){
    const seam=x===0||y===10;
    return [shade([206,201,192],seam?.83:.965+.025*key),dark];
  }
  if(y===2||x===left)return [metal,dark];
  if(y===7||x===right-2)return [shade(sill,.89),dark];
  const glass=mix([48,93,104],[166,193,190],.81*key+.09*u);
  return [shade(glass,y===3?.78:1),key>.61?[154,132,93]:dark];
}

function landing(shop){
  return (u,v,i,j)=>{
    const outer=i<2||i>61||j>20;
    const seam=i%16===0||j%8===0;
    const grain=rand(floor(i/16),floor(j/8))-.5;
    let slab=shop?[178,174,164]:[130,135,137];
    if(outer)slab=shop?[143,144,143]:[81,92,97];
    const shadow=1-.31*peak(v,0,.42)-.13*peak(u,0,.13)-.13*peak(u,1,.13);
    const spill=.12+.42*peak(v,0,.42)*peak(u,.5,.34);
    return [shade(slab,(seam?.94:1+grain*.076)*shadow),shade([82,75,62],shadow*spill)];
  };
}

function membrane(color){
  return (u,v,i,j)=>{
    const seam=i%8===0||j%20===0;
    const border=Math.min(u,v,1-u,1-v);
    const panel=rand(floor(i/8),floor(j/10));
    const shadeLine=1-.12*peak(border,0,.073);
    return [shade(color,shadeLine*(seam?.939:.984+.029*panel)),[0,0,0]];
  };
}

// Hand-drawn numeral strokes on the existing spandrel or stone band.
// A separate UV island for each address avoids a floating sign.
function numberStrip(number){
  const paths=[
    [[.49,.07],[.67,.09],[.79,.22],[.84,.48],[.8,.77],[.68,.91],[.49,.94],[.3,.9],[.19,.76],[.15,.48],[.2,.22],[.31,.1],[.49,.07]],
    [[.24,.2],[.55,.07],[.55,.93],[.27,.93],[.8,.93]],
    [[.18,.26],[.29,.12],[.47,.07],[.67,.09],[.79,.23],[.76,.42],[.16,.93],[.84,.93]],
    [[.2,.18],[.38,.07],[.66,.08],[.78,.21],[.73,.36],[.45,.48],[.7,.53],[.83,.68],[.77,.86],[.6,.94],[.32,.91],[.16,.8]],
    [[.68,.94],[.68,.07],[.13,.66],[.89,.66]],
    [[.78,.08],[.27,.08],[.22,.46],[.48,.39],[.69,.44],[.8,.59],[.8,.78],[.63,.91],[.37,.93],[.18,.82]],
    [[.76,.1],[.55,.07],[.31,.15],[.2,.38],[.17,.65],[.23,.84],[.44,.94],[.67,.89],[.8,.74],[.76,.53],[.58,.43],[.39,.44],[.18,.55]],
  ];
  const shop=number>=205;
  const facade=podium(false),ink=shop?[112,80,38]:[250,249,233];
  const strokes=[...String(number)].map(n=>paths[n].slice(1).map(([u,v],i)=>{
    const [x,y]=paths[n][i],a=u-x,b=v-y;
    return [x,y,a,b,1/(a*a+b*b)];
  }));
  return (u,v)=>{
    const t=(u-.5)*(shop?4.7:6.2)+1.5,path=strokes[floor(t)],x=t-floor(t),y=v*1.24-.12;
    function stroke(offset){
      if(!path)return false;
      return path.some(([p,q,a,b,scale])=>{
        const i=x-p-offset,j=y-q-offset;
        const s=min(1,max(0,(a*i+b*j)*scale));
        return (i-a*s)**2+(j-b*s)**2<(shop?.0043:.0034);
      });
    }
    if(stroke(0))return [ink,shop?[161,136,89]:[152,153,147]];
    if(!shop){
      // Continue the same grid and tint through the flush lettering.
      const a=.5+(.5-u)*3.5/7.68,b=.15+(v-.5)*.3*.875/1.82;
      const [glass]=facade(a,b,floor(a*84),floor(b*80));
      return [shade(glass,stroke(.069)?.58:1),dark];
    }
    return [shade([198,178,160],stroke(.069)?.51:1),dark];
  };
}

export function panes(east){
  const atlas=displayAtlas(512,512),{cell}=atlas;
  towerGlass(cell,east?37:143);
  cell('lobby',424,0,88,84,podium(false));
  cell('retail',424,84,88,84,podium(true));
  cell('entry',0,412,154,100,vestibule(false));
  cell('street',154,412,154,100,vestibule(true));
  cell('apron',308,412,68,26,landing(false));
  cell('paving',308,438,68,26,landing(true));
  cell('green',308,464,34,48,membrane([75,137,99]));
  cell('ivory',342,464,34,48,membrane([211,206,187]));
  for(let i=0;i<3;i++){
    const number=(east?202:201)+2*i;
    cell(String(number),376,412+33*i,136,33,numberStrip(number));
  }
  cell('vent',424,168,88,58,(u,v,i,j)=>{
    const leaf=j%5;
    return [shade([123,139,148],(i%21===0?.47:1)*(leaf===0?1:leaf<4?.36:.63)),dark];
  });
  cell('ceiling',424,226,88,46,(u,v,i,j)=>{
    const seam=i%12===0||j%14===0;
    const edge=i<2||i>81||j<2||j>39;
    const tone=seam||edge?.61:.78+.2*v+.08*peak(u,.55,.32);
    return [shade([208,204,194],tone),shade([23,21,17],tone*(1.45-.78*v))];
  });
  cell('stonework',424,272,88,24,(u,v,i,j)=>{
    const noise=(rand(i,j+7)-.5)*.043;
    const falloff=.18*peak(v,0,.153)+.07*peak(v,1,.165);
    return [shade([199,186,173],1+noise-falloff),dark];
  });
  cell('aluminium',424,296,88,14,(u,v)=>{
    const light=peak(u,.17,.077)+.78*peak(u,.8,.109);
    return [shade([214,222,214],.84+.33*light-.11*peak(v,.2,.19)),shade([75,73,62],.52+.34*light)];
  });
  cell('light',424,310,88,10,(u,v)=>{
    const light=peak(v,.5,.27);
    return [[169,164,147],shade([243,212,154],.37+.58*light)];
  });
  cell('courses',424,320,88,92,courses);
  const swatches=new Map(colors.map((color,i)=>{
    const x=(i+.5)/colors.length;
    return [color,atlas.uv('stone',x,x,.5,.5)];
  }));
  return {...atlas,swatches};
}
