// Towers on Mapo-daero at Dohwa-dong in one model with one draw: Mapo Trapalace, Mapo Hanwha Obelisk, the four office buildings beside
// them (Samchang, Seongu, Iljin and Daenong Building) and, across the road, the Garden Hotel and the pink block next to it.
// Outlines, heights and storeys are mapped (address map of the Ministry of the Interior and Safety, OpenStreetMap contributors, ODbL).
// Bays, bands, setbacks, roofs, crowns and lettering follow three photographs on Wikimedia Commons (looked at, never copied): two from high
// buildings and one from street height. Sides that no photograph shows, doors, blinds and lit rooms are estimates.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair } from './severance-towers.mjs';
import { insetEach } from './ring-walls.mjs';
import { jitter, shops, tools } from './cheonggye-towers.mjs';
import { typed } from './hoehyeon-towers.mjs';

const {abs,floor,hypot,max,min,sin,cos,round,PI}=Math;
export const CENTRE=[-2759,2843];
export const TRAPALACE=109.9, OBELISK=109.9, SEONGU=56, ILJIN=60.9, DAENONG=59, SAMCHANG=54, GARDEN=60, PINK=59.5;
// Ground of each house, and of the model.
export const LEVEL={trapalace:12.4,obelisk:12.4,seongu:12.3,iljin:11.4,daenong:10.7,samchang:10.3,garden:13.4,pink:12.2}, BASE=12;
const ring=list=>typed(list.map(([a,b,k])=>[+(a-CENTRE[0]).toFixed(2),+(b-CENTRE[1]).toFixed(2),k]));
const local=([a,b])=>[a-CENTRE[0],b-CENTRE[1]];

// ---- outlines. The kind belongs to the wall that starts at the point ----
export const TRAPLOT=ring([[-2720.7,2719.3],[-2694.1,2743.5],[-2693.4,2742.8],[-2674.3,2760.1],[-2671.6,2763.8],[-2670.6,2766.3],[-2670.3,2769.3],[-2670.7,2772.4],[-2671.6,2775.2],[-2673.2,2777.5],[-2702,2804.6],[-2704.4,2802.2],[-2728.8,2828],[-2729.4,2827.4],[-2730.3,2828.3],[-2755.7,2805.4],[-2754.9,2804.6],[-2756.2,2803.5],[-2737.9,2784.4],[-2732.4,2789.4],[-2731.3,2788.2],[-2730,2789.4],[-2724.9,2784.2],[-2721.3,2787.3],[-2721.3,2772.1],[-2725,2776.4],[-2730.2,2771.4],[-2731.4,2772.6],[-2733,2771.3],[-2738.3,2777],[-2757.7,2759.4],[-2723.4,2720.3],[-2722.4,2721.2]]);
export const T1=ring([[-2704.4,2802.2,'broad'],[-2729.9,2828.2,'narrow'],[-2755.9,2804.5,'broad'],[-2737.9,2784.4,'plain'],[-2731.6,2790,'plain'],[-2725,2783.9,'narrow']]);
export const T2=ring([[-2757.7,2759.4,'narrow'],[-2738.3,2777,'plain'],[-2732.2,2771.6,'plain'],[-2725,2776.4,'broad'],[-2709.6,2758.4,'narrow'],[-2735.5,2734.1,'broad']]);
const ROUND=[-2681.2,2768.9];
export const PODIUM=ring([[-2701,2737,'side'],[-2694.1,2743.3,'side'],[-2674.3,2760.1,'round'],[-2671.6,2763.8,'round'],[-2670.6,2766.3,'round'],[-2670.3,2769.3,'round'],[-2670.7,2772.4,'round'],[-2671.6,2775.2,'round'],[-2673.2,2777.5,'road'],[-2702,2804.6,''],[-2704.4,2802.2,''],[-2720.4,2788,''],[-2720.4,2771.1,''],[-2709.6,2758.4,''],[-2715.5,2753,'']]);
export const LINK=ring([[-2724.9,2776.3,'x'],[-2720.4,2771.1,'x'],[-2720.4,2788,'x'],[-2725,2783.9,'x']]);
export const WING=ring([[-2720.7,2719.3,'side'],[-2701,2737,'front'],[-2715.5,2753,''],[-2735.5,2734.1,'front']]);
export const SHAFT=ring([[-2715.5,2753,'x'],[-2709.6,2758.4,'x'],[-2705.2,2753.6,'x'],[-2711.1,2748.2,'x']]);
export const OBNE=ring([[-2823.5,2927.2,'end'],[-2833.9,2937,'step'],[-2837.8,2932.7,'flank'],[-2851,2932.2,'long'],[-2872.7,2952.2,'end'],[-2886.7,2937.1,'long'],[-2865,2917,'flank'],[-2864.2,2903.6,'step'],[-2868.2,2899.3,'end'],[-2857.9,2889.7,'step'],[-2853.9,2893.8,'flank'],[-2843.5,2894.2,'mid'],[-2844.1,2906.4,'step'],[-2839.6,2911.4,'mid'],[-2826.9,2912.3,'flank'],[-2827.2,2923.1,'step']]);
export const OBSW=ring([[-2876.3,2974.1,'end'],[-2885,2982.6,'step'],[-2887,2980.2,'mid'],[-2899,2979.6,'step'],[-2902.6,2975.7,'step'],[-2904.6,2977.3,'end'],[-2914.5,2966.6,'step'],[-2912.4,2964.6,'step'],[-2916.5,2960.7,'mid'],[-2915.9,2949.4,'step'],[-2917.4,2946.5,'end'],[-2908.9,2938.6,'step'],[-2907.2,2940.5,'mid'],[-2894.5,2941.2,'mid'],[-2895.2,2951.6,'end'],[-2887.8,2959.4,'mid'],[-2877.5,2960.1,'mid']]);
// The raised middle of each half, with the name.
const CORES=[[[-2836,2918],[-2847.5,2929.5],[-2862,2914],[-2850,2902.5]],[[-2888,2965],[-2899,2974],[-2910,2958],[-2899,2947.5]]].map(l=>ring(l.map(p=>[...p,'x'])));
export const SEONG=ring([[-2747.8,2826.2,'front'],[-2740,2834.7,'step'],[-2735.8,2830.8,'front'],[-2723,2844.6,'road'],[-2741.3,2861.4,'back'],[-2748.9,2853.1,'step'],[-2753.3,2857.1,'back'],[-2766.1,2843.1,'rear']]);
export const ILJ=ring([[-2769,2887.9,'road'],[-2792,2909.2,'cut'],[-2794.5,2909.1,'side'],[-2812.3,2889.5,'cut'],[-2812.1,2887.4,'rear'],[-2788.9,2866.1,'cut'],[-2786.8,2866.2,'side'],[-2768.9,2885.6,'cut']]);
export const DAE=ring([[-2905.2,3013.4,'road'],[-2918.2,3025.3,'cut'],[-2930.5,3024.7,'side'],[-2947.4,3006.2,'rear'],[-2930.6,2991,'cut'],[-2925.4,2991.1,'side']]);
export const SAM=ring([[-2655.6,2715.8,'side'],[-2662.9,2724.3,'road'],[-2698.6,2693.2,'side'],[-2667,2656.9,'rear'],[-2655.6,2666.8,'side'],[-2631.4,2688,'side']]);
// Garden Hotel: the front building, the slab, its stair tower, the low rear and the rear wing. Parts as mapped, moved onto the lot.
const part=list=>ring(list.map(([a,b,k])=>[a-3,b-2.3,k]));
export const GARDENLOT=ring([[-2605.8,2824.3],[-2595.1,2836.7],[-2594.5,2836.2],[-2569.7,2865.3],[-2586.2,2879.6],[-2590.2,2874.5],[-2602.1,2885.1],[-2606.8,2880],[-2623.5,2895.2],[-2634.7,2894.9],[-2646.2,2882.6],[-2645.6,2882],[-2656.4,2870.4]]);
export const FRONT=part([[-2603.1,2826.4,'front'],[-2652.7,2872.9,''],[-2648.4,2877.4,''],[-2598.8,2831,'']]);
export const SLAB=part([[-2598.8,2831,'long'],[-2648.4,2877.4,'end'],[-2636.5,2890.1,'long'],[-2586.9,2843.7,'end']]);
export const STAIR=part([[-2618.8,2880.1],[-2611.1,2873],[-2617.6,2866.1],[-2625.3,2873.3]]);
export const LOW=part([[-2622.1,2876.6],[-2636.5,2890.1],[-2632.5,2894.5],[-2622.2,2895.5],[-2607.9,2882],[-2602.5,2887.6],[-2589.9,2875.6],[-2572.6,2859.1],[-2586.9,2843.7]]);
export const REAR=part([[-2589.9,2875.6,'end'],[-2585.4,2880.3,'long'],[-2568.1,2863.9,'end'],[-2572.6,2859.1,'long']]);
// The pink block: its long side stands on Mapo-daero, its blank end faces the hotel.
export const ROSY=ring([[-2697.6,2908.4,'back'],[-2661.9,2875.8,'end'],[-2651.4,2887.5,'long'],[-2676.6,2911.6,'step'],[-2671.8,2917.5,'long'],[-2683.7,2928.4,'end'],[-2697.9,2916.3,'step'],[-2696,2913,'step']]);
const upper=({q,t},d)=>({t,q:insetEach(q,i=>t[i]==='plain'?.1:d)});
export const H2={slab:55,low:10,rear:45};
export const HEIGHTS={podium:24.4,link:38,wing:31.5,shaft:44,shoulder:82,main:102.6,wings:102.8,brim:104.6};
const T1UP=upper(T1,.9), T2UP=upper(T2,.9);

export async function dohwa(site) {
  const k=tools(site,[['sand',[186,170,142]],['sandlow',[160,146,122]],['granite',[120,114,106]],['shade',[92,90,86]],['linen',[196,190,176]],['eave',[168,161,146]],['cream',[222,206,172]],['white',[224,224,220]],['teal',[44,92,86],[10,18,17]],
    ['slate',[116,108,102]],['slatelow',[92,86,82]],['brown',[70,56,50]],['roof',[126,126,120]],['green',[74,92,52]],['blossom',[206,176,178]],['name',[92,92,92],[236,232,222]],['gold',[176,146,84],[255,226,160]],['blue',[44,82,150],[120,160,240]],['steel',[150,152,148]],['tan',[214,170,124]],['buff',[226,210,180]],['rosy',[206,178,174]]],176);
  const {cell,uv,png,put,world,detail,face,each,deck,plain,wall,rim,inner,tile,wrap,strip,sign}=k, G=site.ground;
  const at=({q})=>q.map(world), ground=l=>G+l-BASE;

  // ---- pictures, 62 by 62 for two bays by two storeys ----
  const glass=(q,n)=>mix([134,162,156],[66,92,90],q*.6+.4*n), lamp=q=>mix([250,238,206],[150,134,102],q);
  const pane=(q,n,on)=>pair(glass(q,n),on?lamp(q):[8,12,13]);
  for(let n=0;n<2;n++){
    // Trapalace, stone bay: a wide window with a lower light in sand coloured stone, 4.6 m.
    cell('stone'+n,n*63,0,62,62,(u,v,i,j)=>{const a=i%31,b=j%31,bay=floor(i/31)+n*2,row=floor(j/31)+n*2;
      if(a<4||a>27||b<5||b>27)return pair(b<1?[164,149,123]:jitter([190,174,146],bay,row*3+floor(b/8),.05),[6,6,5]);
      if(a===4||a===27||b===5||b===27||a===15||b===19)return pair([66,72,70],[6,6,6]);
      return pane((b-5)/22,hash(bay+floor(a/16),row),hash(bay+4,row+n*5)>.52);});
    // Trapalace, glass bay: a tall pane over a dark rail and a thin pale band, 6 m.
    cell('rib'+n,126+n*63,0,62,62,(u,v,i,j)=>{const b=j%31,row=floor(j/31)+n*2,p=floor(i/7.8);
      if(b<5)return pair(b===4?[146,136,118]:[196,184,160],[7,7,6]); if(b===23)return pair([60,66,64],[6,6,6]);
      if(i%7.8<1)return pair([58,68,66],[7,7,7]); if(b>23)return pair(jitter([82,100,96],p,row,.12),[7,9,9]);
      const on=hash(floor(p/2)+n*4,row+3)>.5;return hash(p+n*8,row)>.82?pair([178,190,180],on?[240,228,196]:[14,16,16]):pane((b-5)/18,hash(p,row+9),on);});
    // Obelisk: a grid of cream mullions, 3 m by a storey.
    cell('grid'+n,252+n*63,0,62,62,(u,v,i,j)=>{const a=i%31,b=j%31,bay=floor(i/31)+n*2,row=floor(j/31)+n*2;
      if(a<4||b<5)return pair(a===3||b===4?[188,172,142]:jitter([224,209,176],bay,row,.04),[8,8,7]); if(a===17||b===22)return pair([206,194,166],[9,9,8]);
      return pane((b-5)/25,hash(bay,row+n),hash(bay+7,row+n*3)>.5);});
    // Obelisk: cream wall with a small window and a slender one, 5 m by a storey.
    cell('small'+n,378+n*63,0,62,62,(u,v,i,j)=>{const a=i%31,b=j%31,bay=floor(i/31),row=floor(j/31)+n*2,open=b>8&&b<23&&(a>5&&a<12||a>19&&a<23);
      if(!open)return pair(b<1?[206,190,158]:jitter([224,208,175],bay,row,.03),[7,7,6]);
      return pair(mix([92,112,106],[44,60,58],(b-8)/14),hash(bay+floor(a/16),row+5)>.6?lamp((b-8)/14):[8,10,11]);});
  }
  // Podium: 5 m bays between granite piers, two storeys, wide windows under pale lintels.
  cell('podium',0,64,62,62,(u,v,i,j)=>{const a=i%31,b=j%31,bay=floor(i/31),row=floor(j/31);
    if(a<4||a>28)return pair(jitter([122,116,108],bay,floor(j/6),.07),[5,5,5]); if(b<6||b>26)return pair(b<6?jitter([176,162,142],bay,row,.05):[112,106,98],[6,6,5]);
    if(a===4||a===28||a===16||a===22||b===6||b===26)return pair([60,66,64],[6,6,6]); return pane((b-6)/20,hash(bay+floor(a/8),row+8),hash(bay,row+17)>.4);});
  // Round corner: courses of pale stone with fine joints, 8 m by a storey.
  cell('course',63,64,62,30,(u,v,i,j)=>pair(j<2?[150,142,128]:j%14<1||i%31<1?[182,173,156]:jitter([202,193,175],i>>4,j>>3,.03),[6,6,5]));
  // Teal glass corner of the upper storeys of Obelisk.
  cell('jade',63,96,62,30,(u,v,i,j)=>pair(j<4?[36,74,70]:i%15<1?[52,100,94]:mix([112,170,162],[42,92,88],j/30*.6+.4*hash(i/15|0,1)),j<4?[6,9,9]:hash(i/15|0,3)>.5?[150,160,130]:[8,14,14]));
  // Seongu: white with dark squares, 3.7 m; the wider windows of the front, 5 m.
  for(const [n,w] of [['square',8],['wide',10]])cell(n,n==='square'?126:189,64,62,62,(u,v,i,j)=>{const a=abs(i%31-15),b=j%31,bay=floor(i/31),row=floor(j/31),open=a<=w&&b>7&&b<23;
    if(!open)return pair(b<1||i%31<1?[204,204,200]:jitter([226,226,222],bay,row,.03),[8,8,8]); if(a===w||b===8)return pair([88,90,90],[6,6,6]);
    return pair(mix([54,58,60],[30,32,34],(b-8)/14),hash(bay+3,row+w)>.5?mix([246,238,214],[150,138,110],(b-8)/14):[8,9,10]);});
  // Iljin: upright grey brown ribs, dark panes over a grey sill, 2.6 m.
  cell('ribs',252,64,62,62,(u,v,i,j)=>{const a=i%15.5,b=j%31,bay=floor(i/15.5),row=floor(j/31);
    if(a<5)return pair(a<1||a>4?[98,91,86]:jitter([126,118,112],bay,row,.04),[5,5,5]); if(b<9)return pair(b===8?[84,78,74]:jitter([112,104,99],bay,row,.05),[5,5,5]);
    return pair(b===22?[70,68,66]:mix([72,74,76],[40,42,46],(b-9)/22),b!==22&&hash(bay,row+3)>.5?mix([244,234,206],[140,126,98],(b-9)/22):[7,8,9]);});
  // Daenong: cream and brown panels step along from storey to storey, four storeys by 13 m.
  cell('weave',315,64,62,62,(u,v,i,j)=>{const b=j%15.5,row=floor(j/15.5),a=floor(i/7.75),light=((a-row*1+8)%4)<2;
    if(b<1)return pair([52,44,40],[4,4,4]); if(light&&b>1)return pair(jitter([212,200,164],a,row,.05),[7,7,6]);
    return pair(b>5&&!light?mix([64,58,58],[38,34,36],b/15):[74,60,54],b>5&&!light&&hash(a,row+4)>.5?[168,150,114]:[5,5,5]);});
  // Samchang: white ribs from top to bottom with dark glass between, 1.9 m.
  cell('fins',378,64,62,62,(u,v,i,j)=>{const a=i%15.5,b=j%31,bay=floor(i/15.5),row=floor(j/31);if(a<6.5)return pair(a>5.5?[178,178,174]:[228,228,224],[9,9,9]);
    return pair(b>23?[44,44,46]:b<1?[70,70,70]:mix([58,62,66],[30,32,36],b/23),b<23&&b>0&&hash(bay+2,row+6)>.5?mix([246,238,212],[140,128,100],b/23):[6,7,8]);});
  cell('whitewall',441,64,62,62,(u,v,i,j)=>pair(i%31<1||j%15.5<1?[202,202,198]:jitter([224,224,220],i/31|0,j/15.5|0,.03),[8,8,8]));
  cell('shops',0,128,110,28,shops);
  // Blank grey brown stone of the back of the towers, coloured roof felt.
  cell('blank',111,128,62,30,(u,v,i,j)=>pair(i%31<1||j%15<1?[132,122,104]:jitter([152,141,120],i/31|0,j/15|0,.05),[5,5,4]));
  // Garden Hotel: two bays of 3.4 m by one storey, a dark window over a tan panel between cream ribs.
  for(let n=0;n<2;n++)cell('room'+n,237+n*63,128,62,30,(u,v,i,j)=>{const a=i%31,bay=floor(i/31)+n*2;if(a<5||a>29)return pair(a<1||a===4?[204,186,154]:[226,209,178],[7,7,6]);
    if(j<13)return pair(j<1?[186,144,102]:jitter([214,169,121],bay,n,.04),[7,6,5]); if(a===17||j===13)return pair([84,74,68],[6,6,6]);
    const drawn=hash(bay,5)>.5&&a>17;return pair(drawn?[150,140,124]:mix([84,80,78],[44,42,42],(j-13)/17),hash(bay,n+6)>.5?mix([250,224,176],[156,124,84],(j-13)/17):[7,7,8]);});
  // The pink block: two bays of 3.3 m by one storey, small brown windows with cooling units; joints of its blank walls.
  cell('pinkwin',363,128,62,30,(u,v,i,j)=>{const a=i%31;if(a<4||a>27||j<9||j>25)return pair(j<1?[180,152,148]:jitter([208,181,177],i/31|0,j>>3,.03),[7,6,6]);
    if(j<13&&a>17&&a<25)return pair(j===12?[150,150,146]:[206,206,200],[7,7,7]); return pair(a===15||j===9?[72,66,64]:mix([88,90,90],[44,46,48],(j-9)/17),a!==15&&hash(i/31|0,9)>.4?mix([250,230,190],[150,126,92],(j-9)/17):[6,7,7]);});
  cell('pinkwall',426,128,62,30,(u,v,i,j)=>pair(i%31<1||j<1?[186,160,156]:jitter([207,181,177],i/31|0,j>>4,.03),[7,6,6]));
  cell('patch',174,128,62,30,(u,v,i,j)=>{const t=hash(floor((i+j)/9),floor((i-j+60)/11));return pair(t<.35?[92,96,94]:t<.6?[222,222,216]:[176,178,172],[8,8,8]);});

  // Bays of about w metres between l and r of a wall, two to a picture, from y up over n storeys of S.
  const span=(s,l,r,w,y,S,n,pic,seed,only)=>{const c=max(1,round((r-l)/w)),b=(r-l)/c;
    for(let j=0;j<n;j+=2)for(let a=0;a<c;a+=2){const d=min(c,a+2),h=min(2,n-j),t=floor(hash(a+seed,j+3)*4),u=(d-a)/2;
      put(s,l+a*b,l+d*b,y+j*S,y+(j+h)*S,0,only?pic:pic+(t&1),t&2?u:0,t&2?0:u,0,h/2);}};
  // Parts of a wall [name, width, ...] counted from its end nearest to a place; the last width is the rest.
  const parts=(s,near,list,draw)=>{const L=s.length,[X,Z]=world(local(near)),a=s.p(0,0,0),b=s.p(L,0,0),flip=hypot(a[0]-X,a[2]-Z)>hypot(b[0]-X,b[2]-Z);let m=0;
    list.forEach(([name,w],i)=>{const e=i===list.length-1?L:min(L,m+w);if(e>m+.02)flip?draw(name,L-e,L-m,i):draw(name,m,e,i);m=e;});};
  const foot=(r,g,h,c,low='shade')=>{const q=at(r);plain(q,G-5,g,low);wrap(q,g,g+h-.9,()=>'shops',13,1,i=>r.t[i]==='');plain(q,g+h-.9,g+h,c);};
  const flat=(pts,up,name)=>{const [a,b,c]=pts,y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);face((y>0)===up?pts:[...pts].reverse(),uv(name));};
  // A slab in the air: edges, top and underside.
  const slab=(q,y,Y,name,under='shade')=>{plain(q,y,Y,name);deck(q,Y,name);flat(q.map(([a,b])=>[a,y,b]),false,under);};
  const post=(x,z,e,y,Y,name)=>plain([[x-e,z-e],[x+e,z-e],[x+e,z+e],[x-e,z+e]],y,Y,name);
  const shrubs=(s,l,r,d,y,seed,step=3)=>{for(let a=l;a<r-2;a+=step){const h=1+2.2*hash(a,seed);s.extrusion(a,a+step*.7,y,y+h,-d-1.3*hash(a,seed+2)-.4,-d+.7,uv(hash(a,seed+5)>.86?'blossom':'green'));}};

  // ---- Mapo Trapalace: two towers of sand coloured stone and glass on a podium with a round corner ----
  {
    const g=ground(LEVEL.trapalace), f=5.4, S=(HEIGHTS.podium-f-.6)/5, top=g+HEIGHTS.podium, base=g+f;
    const q=at(PODIUM), kind=i=>PODIUM.t[i];
    foot(PODIUM,g,f,'granite');
    each(q,(s,i)=>{if(kind(i)==='road'||kind(i)==='side')span(s,0,s.length,5,base,S,5,'podium',i*9,true);});
    // The round corner: blank courses between two upright strips of windows.
    for(let j=0;j<5;j++)wrap(q,base+j*S,base+(j+1)*S,()=>'course',8,1,i=>kind(i)!=='round');
    {const w=[];each(q,(s,i)=>{if(kind(i)==='round')w.push(s);});for(const s of [w[0],w.at(-1)])for(let j=0;j<5;j++)put(s,s.length*.12,s.length*.88,base+j*S+.8,base+(j+1)*S-.35,.05,'jade',0,.5,.15,1);
      detail(()=>{for(const s of w)for(let j=0;j<=5;j++)s.extrusion(0,s.length,base+j*S-.12,base+j*S+.12,0,.18,uv('granite'));});}
    plain(q,base+5*S,top,'granite'); deck(q,top-1); deck(inner(q,2.6),top-.9,'green');
    // Cornice on brackets along both streets.
    each(q,(s,i)=>{if(!['road','side'].includes(kind(i)))return;s.extrusion(0,s.length,top-.1,top+.35,-1,1.4,uv('linen'));
      detail(()=>{const n=max(1,round(s.length/5));for(let a=0;a<=n;a++){const m=min(s.length-.3,max(.3,a*s.length/n));s.extrusion(m-.28,m+.28,g+f,top-1.4,0,.35,uv('granite'));s.extrusion(m-.15,m+.15,top-1.8,top-.1,.35,1.1,uv('steel'));}});});
    // Two flat rings over the round corner, joined by spokes.
    const [cx,cz]=world(local(ROUND)), spot=(R,a,y)=>[cx+R*cos(a),y,cz+R*sin(a)], N=24, y=top+2.6;
    for(const [R,r,h] of [[12,9.4,.7],[6.4,3.9,.5]])for(let i=0;i<N;i++){const a=i*2*PI/N,b=(i+1)*2*PI/N;
      flat([spot(R,a,y+h),spot(R,b,y+h),spot(r,b,y+h),spot(r,a,y+h)],true,'linen');flat([spot(R,a,y),spot(R,b,y),spot(r,b,y),spot(r,a,y)],false,'shade');
      face([spot(R,b,y),spot(R,b,y+h),spot(R,a,y+h),spot(R,a,y)],uv('linen'));face([spot(r,a,y),spot(r,a,y+h),spot(r,b,y+h),spot(r,b,y)],uv('sandlow'));}
    detail(()=>{for(let i=0;i<N;i++){const a=i*2*PI/N,d=.022;flat([spot(9.4,a-d,y+.5),spot(9.4,a+d,y+.5),spot(6.4,a+d*1.4,y+.5),spot(6.4,a-d*1.4,y+.5)],true,'linen');flat([spot(9.4,a-d,y+.2),spot(9.4,a+d,y+.2),spot(6.4,a+d*1.4,y+.2),spot(6.4,a-d*1.4,y+.2)],false,'steel');}});
    for(let i=0;i<8;i++){const [a,,b]=spot(10.2,i*PI/4+.2,0);if(i%2===0)post(a,b,.25,top-1,y,'steel');}
    for(let i=0;i<4;i++){const [a,,b]=spot(5.2,i*PI/2+.6,0);post(a,b,.3,top-1,y,'linen');}
    {const w=[];each(q,(s,i)=>{if(kind(i)==='round')w.push(s);});sign(w[3],'TRAPALACE',.085,base+4*S+1.2,'name',.3,0,1);}
    // Garden on the podium.
    detail(()=>{each(q,(s,i)=>{if(kind(i)==='road'||kind(i)==='side'&&s.length>20)for(const d of [3.4,5.8,8.4,11.2,14])shrubs(s,d,s.length-(kind(i)==='road'?6:9),d+hash(d,i),top-1,d+i,2.9);});});

    // Towers.
    const shoulder=g+HEIGHTS.shoulder, F=round((HEIGHTS.shoulder-f)/3.3), s1=(shoulder-base)/F, main=g+HEIGHTS.main, s2=(main-shoulder)/6;
    [[T1,T1UP,[-2729.9,2828.2],[-2704.4,2802.2]],[T2,T2UP,[-2738.3,2777],[-2709.6,2758.4]]].forEach(([r,up,far,near],m)=>{
      const o=at(r),u=at(up);
      foot(r,g,f,'sandlow');
      each(o,(s,i)=>{const t=r.t[i],seed=m*40+i*7;
        if(t==='plain'){tile(s,0,s.length,base,shoulder,'blank',8,4);return;}
        // The road face: stone, glass, stone and a blank edge. The other face: a blank edge, slender windows, glass.
        const list=t==='broad'?[['sand',1],['stone',8.4],['rib',13.6],['stone',9.4],['sand',99]]:[['sand',3.6],['stone',8.6],['rib',99]];
        const c=t==='broad'?far:near; parts(s,c,list,(n,a,b,j)=>{if(n==='sand')s.surface(a,b,base,shoulder,0,uv(n));else span(s,a,b,n==='rib'?6:4.4,base,s1,F,n,seed+j);});
        // Stone stands before the glass.
        detail(()=>parts(s,c,list,(n,a,b)=>{if(n==='stone'){for(const x of [a,b-.35])s.extrusion(x,x+.35,base,shoulder,0,.4,uv('sand'));}else if(n==='rib')for(let j=0;j<F;j++)s.surface(a,b,base+j*s1-.12,base+j*s1+.18,.14,uv('sand'));}));});
      rim(o,shoulder+.4,1.2,.5,'sand'); plain(o,shoulder,shoulder+.4,'sand');
      each(u,(s,i)=>{if(up.t[i]==='plain')tile(s,0,s.length,shoulder,main,'blank',8,4);else span(s,0,s.length,6,shoulder,s2,6,'rib',m*50+i);
        detail(()=>{for(let j=0;j<=6;j++)s.extrusion(0,s.length,shoulder+j*s2-.15,shoulder+j*s2+.2,0,.35,uv('linen'));});});
      plain(u,main,main+.9,'sand'); rim(u,main+.9,.3,.9,'sand');
      // Two flat roofs on posts over the terrace, one a little higher.
      const [A,B]=[u[0],u[1]], lid=g+TRAPALACE, mid=u.reduce((p,c)=>[p[0]+c[0]/u.length,p[1]+c[1]/u.length],[0,0]), L=hypot(B[0]-A[0],B[1]-A[1]), e=[(B[0]-A[0])/L,(B[1]-A[1])/L], n=[-e[1],e[0]];
      const box=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]].map(([p,w])=>[mid[0]+e[0]*p+n[0]*w,mid[1]+e[1]*p+n[1]*w]);
      slab(box(-5,14,-14,13),lid-.9,lid,'eave','sandlow'); slab(box(-14.5,-1,-10,11),lid-2.2,lid-1.4,'eave','sandlow');
      const room=box(-8,8,-7,7);plain(room,main,lid-2.2,'sandlow');deck(room,lid-2.2);
      for(const [a,b] of [[12,-12],[12,0],[12,11],[-3,-12],[2,11],[-12.5,-8],[-12.5,9]]){const [p]=box(a,a,b,b);post(p[0],p[1],.4,main,a>-4?lid-.9:lid-2.2,'linen');}
    });
    // Balconies between the towers, the eight storey wing on the side street and its blank lift tower.
    {const l=at(LINK),h=g+HEIGHTS.link;each(l,s=>span(s,0,s.length,5,g,(h-g)/11,11,'podium',5,true));deck(l,h);}
    {const w=at(WING),h=g+HEIGHTS.wing,n=round((HEIGHTS.wing-f-1)/3.8),S3=(HEIGHTS.wing-f-1)/n;foot(WING,g,f,'granite');each(w,(s,i)=>{if(WING.t[i])span(s,0,s.length,5,base,S3,n,'podium',i*3,true);});plain(w,h-1,h,'linen');rim(w,h,.5,.9,'linen');
      const c=inner(w,.6);tile_roof(c,h-.88);}
    {const w=at(SHAFT);each(w,s=>tile(s,0,s.length,g,g+HEIGHTS.shaft,'course',8,3.6));rim(w,g+HEIGHTS.shaft,.4,.7,'linen');}
  }
  // Dark and light patches of felt on a flat roof.
  function tile_roof(q,y){const [a,b,c,d]=q,at4=(u,v)=>{const p=[0,1].map(i=>(a[i]*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v);return [p[0],y,p[1]];};
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){const p=[at4(i/3,j/4),at4(i/3,(j+1)/4),at4((i+1)/3,(j+1)/4),at4((i+1)/3,j/4)],[m,n,o]=p,up=(n[2]-m[2])*(o[0]-m[0])-(n[0]-m[0])*(o[2]-m[2])>0;face(up?p:[...p].reverse(),uv('patch'));}}

  // ---- Mapo Hanwha Obelisk: cream towers, teal glass in the upper corners, flat brims and a raised middle with the name ----
  [[OBNE,CORES[0]],[OBSW,CORES[1]]].forEach(([r,core],m)=>{
    const g=ground(LEVEL.obelisk), q=at(r), f=7, base=g+f, n=30, top=g+HEIGHTS.wings, S=(top-base)/n, jade=n-8;
    foot(r,g,f,'brown','brown');
    each(q,(s,i)=>{const t=r.t[i],L=s.length,seed=m*60+i*5;
      if(t==='step'||L<5){s.surface(0,L,base,top,0,uv('cream'));return;}
      if(t==='end'||t==='long'){ // glass corners at the ends for the last eight storeys, the grid below them
        const c=t==='end'?2.6:0, y=base+jade*S;
        if(c)for(const [a,b] of [[0,c],[L-c,L]]){span(s,a,b,3,base,S,jade,'grid',seed);for(let j=jade;j<n;j++)put(s,a,b,base+j*S,base+(j+1)*S,.1,'jade',0,.5);}
        span(s,c,L-c,3,base,S,n,'grid',seed);
        if(c)detail(()=>{for(const [a,b] of [[0,c+.2],[L-c-.2,L]])for(const h of [y,top-.5])s.extrusion(a,b,h-.5,h+.4,0,.5,uv('teal'));});}
      else span(s,0,L,t==='mid'?5.4:4.6,base,S,n,'small',seed);});
    plain(q,top,top+.9,'cream'); rim(q,top+.9,.4,.9,'cream');
    // Thin teal brims over the ends, on posts.
    each(q,(s,i)=>{if(r.t[i]!=='end')return;const y=g+HEIGHTS.brim,L=s.length,p=s.p;s.extrusion(-.8,L+.8,y,y+.4,-5,1.1,uv('teal'));flat([p(-.8,y,-5),p(L+.8,y,-5),p(L+.8,y,1.1),p(-.8,y,1.1)],false,'teal');
      detail(()=>{for(const a of [.6,L/2,L-.9])s.extrusion(a,a+.3,top+.9,y,-.8,-.4,uv('teal'));});});
    const c=at(core),lid=g+OBELISK;plain(c,top,lid,'cream');rim(c,lid,.4,.8,'cream');
    each(c,(s,i)=>{if(i%2===0)sign(s,'OBELISK',.13,lid-3.6,'gold',.2,0,1.2);});
  });

  // ---- Seongu Building: white stone, dark square windows, a slit and a blank end on the front ----
  {
    const g=ground(LEVEL.seongu), q=at(SEONG), f=6.4, n=14, base=g+f, top=g+SEONGU, S=(top-3.4-base)/n;
    foot(SEONG,g,f,'white');
    each(q,(s,i)=>{const t=SEONG.t[i],L=s.length,Y=base+n*S;
      if(t==='road'||t==='back'&&L>16)span(s,.6,L-.6,3.7,base,S,n,'square',i,true);
      else if(t==='front'&&L>16||t==='rear')parts(s,[-2723,2844.6],[['wide',t==='rear'?21:13.4],['slit',1.1],['blank',99]],(w,a,b)=>{if(w==='wide')span(s,a,b,4.4,base,S,n,w,i,true);else if(w==='slit')s.surface(a,b,base,top-3,0,uv('dark'));else tile(s,a,b,base,Y,'whitewall',8,S*4);});
      else tile(s,0,L,base,Y,'whitewall',8,S*4);
      for(const [a,b] of t==='road'||t==='back'&&L>16?[[0,.6],[L-.6,L]]:[])s.surface(a,b,base,Y,0,uv('white'));
      s.surface(0,L,Y,top,0,uv('white'));});
    rim(q,top,.4,1,'white'); detail(()=>{const t=inner(q,1.6);each(t,(s,i)=>{if(s.length>12)shrubs(s,1,s.length-1,.4,top-1,i,2.6);});});
    const c=inner(q,5.2).filter((p,i)=>![1,2,5,6].includes(i));plain(c,top-1,top+7,'linen');deck(c,top+7);
  }

  // ---- Iljin Building: grey brown ribs, cut corners, a cream box on the roof ----
  {
    const g=ground(LEVEL.iljin), q=at(ILJ), f=5.6, n=14, base=g+f, top=g+ILJIN, S=(top-3.2-base)/n;
    plain(q,G-5,g,'slatelow'); wrap(q,g,base-.9,()=>'shops',13); plain(q,base-.9,base,'slate');
    each(q,(s,i)=>{if(s.length<5)s.surface(0,s.length,base,base+n*S,0,uv('slate'));else for(let j=0;j<n;j+=2){const c=round(s.length/10.4);for(let a=0;a<c;a++)put(s,a*s.length/c,(a+1)*s.length/c,base+j*S,base+(j+2)*S,0,'ribs');}});
    plain(q,base+n*S,top,'slate'); rim(q,top,1.2,.8,'slate');
    detail(()=>each(q,s=>{if(s.length<5)return;const c=round(s.length/10.4)*4;for(let a=0;a<c;a++){const m=a*s.length/c;s.extrusion(m+.1,m+.75,base-.4,top-.4,0,.35,uv('slate'));}}));
    const [X,Z]=world([(-2769-2812.3)/2-CENTRE[0],(2887.9+2889.5)/2-CENTRE[1]-2]),c=[[0,-9],[9,0],[0,9],[-9,0]].map(([a,b])=>[X+a*1.05+b*.1,Z+b*1.02]);plain(c,top-.8,top+7,'cream');deck(c,top+7);
  }

  // ---- Daenong Building: stepping cream and brown panels ----
  {
    const g=ground(LEVEL.daenong), q=at(DAE), f=6, n=13, base=g+f, top=g+DAENONG, S=(top-1.6-base)/n;
    foot(DAE,g,f,'brown','brown');
    for(let j=0;j<n;j+=4){const h=min(4,n-j);wrap(q,base+j*S,base+(j+h)*S,()=>'weave',13,h/4);}
    plain(q,top-1.6,top,'brown'); rim(q,top,.5,1,'brown'); const c=inner(q,5);plain(c,top-1,top+3.4,'slate');deck(c,top+3.4);
  }

  // ---- Samchang Building: white ribs from top to bottom ----
  {
    const g=ground(LEVEL.samchang), q=at(SAM), f=5.2, n=13, base=g+f, top=g+SAMCHANG, S=(top-3.6-base)/n;
    foot(SAM,g,f,'white');
    each(q,(s,i)=>{const L=s.length,Y=base+n*S;if(L<13||SAM.t[i]==='rear')tile(s,0,L,base,Y,'whitewall',8,S*4);
      else{const c=max(1,round((L-3)/7.6)),w=(L-3)/c;for(let j=0;j<n;j+=2){const h=min(2,n-j);for(let a=0;a<c;a++)put(s,1.5+a*w,1.5+(a+1)*w,base+j*S,base+(j+h)*S,0,'fins',0,1,0,h/2);}
        for(const [a,b] of [[0,1.5],[L-1.5,L]])s.surface(a,b,base,Y,0,uv('white'));
        detail(()=>{for(let a=0;a<=c*4;a++){const m=1.5+a*w/4;s.extrusion(max(0,m-.05),min(L,m+.72),base,Y+.6,0,.4,uv('white'));}});}
      s.surface(0,L,Y,top,0,uv('white'));});
    rim(q,top,.5,1.1,'white'); const c=inner(q,9);plain(c,top-1,top+4.4,'linen');deck(c,top+4.4);
  }

  // ---- Garden Hotel: a slab of cream ribs and tan panels over a terrace, dark brown ends, plant wells and a stair tower on the roof ----
  {
    const g=ground(LEVEL.garden), f=7, n=14, top=g+H2.slab, S=(top-4.4-g-f)/n, head=g+f+n*S;
    // Front building with a terrace on its roof and a long striped canopy over the drive.
    const o=at(FRONT);plain(o,G-5,g,'brown');wrap(o,g,g+4.4,()=>'shops',13);plain(o,g+4.4,g+f,'brown');deck(o,g+f-.9);
    each(o,(s,i)=>{if(FRONT.t[i]!=='front')return;const L=s.length;s.extrusion(1,L-1,g+4.5,g+4.9,0,3.2,uv('steel'));
      detail(()=>{for(let a=1;a<L-1.4;a+=1.5)s.extrusion(a,a+.7,g+4.9,g+4.98,0,3.2,uv('linen'));for(let a=2;a<L-1;a+=7.4)s.extrusion(a,a+.25,g-1,g+4.5,2.7,2.95,uv('brown'));
        for(let a=4;a<L-6;a+=9)s.extrusion(a,a+5,g+f-.9,g+f+.2,-3.6,-2.2,uv('green'));});});
    // Low rear with a pale roof.
    const l=at(LOW);plain(l,G-5,g+H2.low,'tan');rim(l,g+H2.low,.4,.8,'buff');
    const q=at(SLAB);plain(q,G-5,g+f,'brown');
    each(q,(s,i)=>{const L=s.length;
      if(SLAB.t[i]==='long'){const e=.9,c=round((L-2*e)/3.4),b=(L-2*e)/c;
        for(let j=0;j<n;j++)for(let a=0;a<c;a+=2){const d=min(c,a+2),t=hash(a+i,j)>.5;put(s,e+a*b,e+d*b,g+f+j*S,g+f+(j+1)*S,0,'room'+floor(hash(a+7,j+i*3)*2),t?(d-a)/2:0,t?0:(d-a)/2);}
        for(const [a,b2] of [[0,e],[L-e,L]])s.surface(a,b2,g+f,top,0,uv('buff'));
        // Dark louvres of the plant storey above the rooms, then the cream parapet.
        s.surface(e,L-e,head,head+2.6,0,uv('slatelow'));s.surface(e,L-e,head+2.6,top,0,uv('buff'));
        detail(()=>{for(let a=0;a<=c;a++){const m=e+a*b;s.extrusion(max(0,m-.28),min(L,m+.28),g+f,head+2.6,0,.3,uv('buff'));}});}
      // Ends: a dark brown field to the rear, cream towards the road.
      else {const [X,Z]=world(local([-2628,2850])),a=s.p(0,0,0),b=s.p(L,0,0),near=hypot(a[0]-X,a[2]-Z)<hypot(b[0]-X,b[2]-Z),m=near?L*.42:L*.58;
        s.surface(near?0:m,near?m:L,g+f,top,0,uv('buff'));s.surface(near?m:0,near?L:m,g+f,top,.3,uv('brown'));s.extrusion(near?m:0,near?L:m,g+f,top+.4,0,.3,uv('brown'));}});
    rim(q,top,.6,1.3,'buff');
    // On the roof: a sunken plant yard near the north end, a curved metal roof, cooling units.
    const [A,B,,D]=[[-2601.8,2828.7],[-2651.4,2875.1],0,[-2589.9,2841.4]].map(p=>p&&world(local(p))),on=(a,c)=>[A[0]+(B[0]-A[0])*a/67.9+(D[0]-A[0])*c/17.4,A[1]+(B[1]-A[1])*a/67.9+(D[1]-A[1])*c/17.4];
    const box=(a,c,w,d,y,Y,name,lid=name)=>{const r=typed([[a,c],[a+w,c],[a+w,c+d],[a,c+d]].map(p=>[...on(...p),''])).q;plain(r,y,Y,name);deck(r,Y,lid);};
    box(6,3.4,13,10,top-1.3,top+.5,'tan','slatelow');box(38,2,20,11,top-1.3,top+1.6,'steel','eave');
    detail(()=>{box(7.4,4.6,4.6,6.4,top+.5,top+3,'linen');box(13,5,4.4,5.4,top+.5,top+2.4,'linen');box(22,11,9,3.4,top-1.3,top+1.4,'linen');});
    const t=at(STAIR);plain(t,g+H2.low-1,g+GARDEN,'tan');rim(t,g+GARDEN,.4,.8,'buff');
    const r=at(REAR);each(r,(s,i)=>{const L=s.length;if(REAR.t[i]==='long'){const c=round(L/6.8),b=L/c,m=11,S3=(H2.rear-1.6-H2.low)/m;for(let j=0;j<m;j++)for(let a=0;a<c;a++)put(s,a*b,(a+1)*b,g+H2.low+j*S3,g+H2.low+(j+1)*S3,0,'room'+(a+j&1));s.surface(0,L,g+H2.rear-1.6,g+H2.rear,0,uv('buff'));s.surface(0,L,G-5,g+H2.low,0,uv('buff'));}
      else s.surface(0,L,G-5,g+H2.rear,0,uv('buff'));});
    rim(r,g+H2.rear,.4,.8,'buff');
  }

  // ---- the pink block beside the hotel: rows of windows to the road, a blank end with a black glass shaft ----
  {
    const g=ground(LEVEL.pink), q=at(ROSY), f=5.4, n=16, top=g+PINK, S=(top-1.6-g-f)/n, Y=g+f+n*S;
    foot(ROSY,g,f,'rosy','slatelow');
    each(q,(s,i)=>{const t=ROSY.t[i],L=s.length;
      if((t==='long'||t==='back')&&L>12){const c=max(1,round(L/6.6)),b=L/c;for(let j=0;j<n;j++)for(let a=0;a<c;a++)put(s,a*b,(a+1)*b,g+f+j*S,g+f+(j+1)*S,0,'pinkwin');}
      else tile(s,0,L,g+f,Y,'pinkwall',7,S);
      if(t==='end'&&L>15&&hypot(s.p(L/2,0,0)[0]-world(local([-2656.7,2881.6]))[0],s.p(L/2,0,0)[2]-world(local([-2656.7,2881.6]))[1])<1){
        const [X,Z]=world(local([-2661.9,2875.8])),a=s.p(0,0,0),b=s.p(L,0,0),near=hypot(a[0]-X,a[2]-Z)<hypot(b[0]-X,b[2]-Z),x=(m,w)=>near?[m,m+w]:[L-m-w,L-m];
        // Seen from the hotel: the pointed glass shaft, a row of small windows behind it.
        const [l,r]=x(7.6,2.6),y=Y-1.4,p=s.p,m=(l+r)/2,D=1.3;
        face([p(l,g+f,0),p(l,y,0),p(m,y,D),p(m,g+f,D)],uv('dark'));face([p(m,g+f,D),p(m,y,D),p(r,y,0),p(r,g+f,0)],uv('dark'));
        for(let j=0;j<n;j++){const [w,e]=x(12,1.5);s.surface(w,e,g+f+j*S+1.2,g+f+j*S+2.7,.04,uv('dark'));}
        {const [w,e]=x(0,4);s.surface(w,e,g+f,Y,.03,uv('linen'));}
      }
      s.surface(0,L,Y,top,0,uv('rosy'));});
    rim(q,top,.4,1,'rosy');
    const [X,Z]=world(local([-2676,2899])),c=[[-6,-2],[1,-7.6],[7,0],[0,6]].map(([a,b])=>[X+a,Z+b]);const r=typed(c.map(p=>[...p,''])).q;plain(r,top-1,top+4,'rosy');deck(r,top+4);
  }

  const asset=await pack(k,png), H=HEIGHTS;
  const solid=[[PODIUM,H.podium-1,'trapalace'],[T1,H.shoulder,'trapalace'],[T1UP,H.main,'trapalace'],[T2,H.shoulder,'trapalace'],[T2UP,H.main,'trapalace'],[LINK,H.link,'trapalace'],[WING,H.wing-.9,'trapalace'],[SHAFT,H.shaft-.7,'trapalace'],
    [OBNE,H.wings,'obelisk'],[OBSW,H.wings,'obelisk'],[CORES[0],OBELISK-.8,'obelisk'],[CORES[1],OBELISK-.8,'obelisk'],[SEONG,SEONGU-1,'seongu'],[ILJ,ILJIN-.8,'iljin'],[DAE,DAENONG-1,'daenong'],[SAM,SAMCHANG-1.1,'samchang'],
    [FRONT,6.1,'garden'],[SLAB,H2.slab-1.3,'garden'],[STAIR,GARDEN-.8,'garden'],[LOW,H2.low-.8,'garden'],[REAR,H2.rear-.8,'garden'],[ROSY,PINK-1,'pink']];
  return {asset,coll:solid.map(([{q},h,l])=>({pts:q,low:-6,h:+(ground(LEVEL[l])+h).toFixed(2)}))};
}
