// Buildings on both sides of Cheonggyecheon between Cheonggye Plaza and Gwanggyo, in two models with one draw each.
// South: the granite twins (Premier Place and its neighbour), Hyoryeong Building, Citibank, Korea Deposit Insurance Corporation and the
// Seoul Center of the Korea Tourism Organization. North: Cheonggye 11, Korea Trade Insurance Corporation and Gwanjeong Building.
// Outlines, heights and storeys are mapped (OpenStreetMap contributors, ODbL). Bays, bands, piers, crowns and lettering follow photographs
// taken from the stream on Wikimedia Commons (looked at, never copied). Sides that no photograph shows, roofs, doors, blinds, lit rooms
// and the crown of the Citibank tower are estimates.
import { hash, pack } from './namsan-hotels.mjs';
import { kit, mix, pair } from './severance-towers.mjs';
import { ringWalls, turn } from './ring-walls.mjs';

const {floor,round,min,max}=Math;
export const SOUTH=[180,-235], NORTH=[180,-340];
export const TWIN=65, HYO=60, CITI=105.7, KDIC=102, TOUR=70, ELEVEN=72, TRADE=70, GWAN=82;
const from=([X,Z])=>q=>turn(q.map(([a,b])=>[+(a-X).toFixed(2),+(b-Z).toFixed(2)])), south=from(SOUTH), north=from(NORTH);

export const TWINA=south([[90.4,-242.3],[69.8,-243.5],[70,-247.6],[52.5,-248.5],[53.8,-265.1],[92.8,-262.3],[92.7,-246.5],[90.4,-246.6]]);
export const TWINB=south([[41.7,-248.1],[2.6,-250.5],[3.1,-258.1],[.4,-258.3],[1.1,-269.2],[40.1,-265.9],[39.6,-257.7],[42.6,-257.5]]);
export const HYORING=south([[143.6,-240.1],[124.5,-241.6],[126,-258.3],[127.9,-258.2],[128,-260.4],[130.7,-260.3],[130.8,-262.1],[157.2,-259.3],[156.8,-257.2],[157.9,-257],[157.9,-250.1],[152.7,-250.3],[152.5,-248.4],[144.3,-249.3]]);
export const CITIRING=south([[200.2,-211.5],[190.7,-211.9],[182.2,-213.2],[176.5,-214.5],[172.5,-215.9],[174.1,-242.5],[178.5,-243.6],[184.8,-244],[191.2,-244],[198,-243.4],[205.1,-242],[212.9,-239.9],[209.9,-215.8],[210.4,-212.6]]);
export const KDICRING=south([[261.2,-210.9],[224.4,-214.2],[224.9,-220.1],[222.4,-220.3],[223.9,-236.1],[226.2,-236.1],[226.9,-241.9],[263.5,-238.5],[263.1,-233],[265.7,-232.6],[264.2,-216.7],[261.7,-216.7]]);
// The middle of the tower rises above its shoulders.
export const KDICTOP=south([[257.4,-211.2],[228.2,-213.9],[230.6,-241.5],[259.8,-238.8]]);
export const TOURRING=south([[345.6,-214.1],[296,-218.3],[290.2,-220.6],[291.5,-235.5],[297.5,-235.2],[297.6,-236.5],[347.4,-232.4],[353,-230],[351.6,-215.2],[345.8,-215.8]]);
export const ELEVENRING=north([[86.2,-347.4],[86.1,-338.6],[92.9,-338.1],[92,-320.8],[56,-322.1],[57,-340],[68.8,-339.8],[69,-348.1]]);
export const TRADERING=north([[100,-378.8],[99.9,-357.9],[52.2,-358.5],[52.3,-379.4]]);
export const GWANRING=north([[319.8,-305.6],[317.2,-304.2],[276.8,-308.2],[274.6,-310.5],[276.4,-326.5],[279,-327.7],[319.5,-324.3],[321,-322.2]]);

export const jitter=(c,a,b,n=.05)=>c.map(v=>v*(1-n/2+n*hash(a,b)));
// Ground floor, 13 m by one storey: fascia with blank sign boards, panes with warm rooms behind them, doors with a transom, a stone foot.
const boards=[[88,96,104],[126,104,84],[70,92,96],[142,132,118]];
export const shops=(u,v,i,j)=>{const n=floor(i/27.5),a=i%27.5,door=n%2===1&&a>9&&a<18,post=a<2.2,sign=j>1&&j<7&&a>4&&a<25;
  if(j<8)return pair(sign?jitter(boards[n],i>>1,j,.06):j===7?[96,92,86]:[158,150,140],sign?boards[n].map(c=>c*1.15):[10,9,8]);
  if(post)return pair([150,144,134],[16,15,13]); if(j>25&&!door)return pair([112,108,102],[12,11,10]);
  if(a<3.2||a%9<1&&!door||door&&(a<10||a>17||j===13))return pair([78,82,84],[14,14,13]);
  const deep=hash(i>>2,(j>>2)+n), q=(j-8)/18; return pair(mix(mix([150,164,166],[96,98,92],q),[176,150,116],.35*deep),mix([255,236,196],[176,142,98],q*.7+.3*deep));};
export const tools=(site,extra,rows,units=170)=>{
  const k=kit(site,extra,.5,rows,units,{detailWithin:330}), r=ringWalls(k), {put,uv}=k;
  // A wall cut into equal bays, two to a picture, between blank ends. Pictures hold two storeys.
  // pic is the name of two drawings, or one when only is given.
  const bays=(s,e,w,y,S,n,pic,seed,only)=>{const L=s.length-2*e,c=max(1,round(L/w)),b=L/c;
    for(let j=0;j<n;j+=2)for(let a=0;a<c;a+=2){const d=min(c,a+2),h=min(2,n-j),t=floor(hash(a+seed,j+3)*4),u=(d-a)/2;
      put(s,e+a*b,e+d*b,y+j*S,y+(j+h)*S,0,only??pic+(t&1),t&2?u:0,t&2?0:u,0,h/2);}
    return {c,b};};
  // A picture of w by h metres repeated from edge to edge.
  const tile=(s,l,r_,y,Y,pic,w,h,d=0)=>{for(let a=l;a<r_-.05;a+=w)for(let b=y;b<Y-.05;b+=h){const c=min(r_,a+w),t=min(Y,b+h);put(s,a,c,b,t,d,pic,0,(c-a)/w,0,(t-b)/h);}};
  return {...k,...r,bays,tile};
};

export async function cheonggyeSouth(site) {
  const k=tools(site,[['granite',[152,146,135]],['shade',[116,111,103]],['beige',[206,184,154]],['cream',[222,208,184]],['rose',[156,132,118]],['rosepale',[184,160,142]],['stone',[176,172,162]],['white',[214,213,207]],
    ['pink',[226,150,160]],['orange',[226,158,84]],['yellow',[232,200,92]],['steel',[104,112,118]],['glass',[70,96,116],[60,72,80]],['black',[36,38,42]],['roof',[122,122,118]],['name',[52,60,90],[236,240,255]],['gold',[206,176,108],[255,232,170]]],174);
  const {cell,uv,png,put,world,detail,face,each,deck,plain,wrap,facing,wall,rim,inner,sign,column,bays,tile}=k, G=site.ground, y0=G-4, at=q=>q.map(world);

  // ---- pictures ----
  for(let n=0;n<2;n++){
    // Deposit insurance: two bays of 3 m, two storeys. One big pane above two small ones in pink brown granite.
    cell('kw'+n,n*63,0,62,62,(u,v,i,j)=>{const a=i%31,b=j%31,bay=floor(i/31)+n*2,row=floor(j/31)+n*2,seam=a<1||b<1;
      if(a<6||a>25||b<5||b>27)return pair(seam?[122,102,90]:jitter(a<6||a>25?[158,134,120]:[176,152,136],bay+floor(a/8),row,.08),[6,5,5]);
      if(b>18&&b<22||b>=22&&(a===15||a===16)||a===6||a===25||b===5)return pair([188,170,154],[9,8,8]);
      const on=hash(bay+3,row+n*7)>.52,q=(b-5)/14;
      return pair(b<19?mix([124,150,176],[48,66,88],q*.75+.25*hash(bay,row)):[40,46,56],on?mix([244,234,206],[148,130,98],min(1,q)):[9,11,15]);});
    // Granite twins: two bays of 3.3 m, two storeys. Wide piers, dark glass, a stone sill.
    cell('tw'+n,n?0:410,n?64:0,62,62,(u,v,i,j)=>{const a=i%31,b=j%31,bay=floor(i/31)+n*2,row=floor(j/31)+n*2;
      if(a<6||a>24)return pair(jitter(a===6||a===24?[118,113,104]:[154,148,137],bay,floor(j/8),.07),[6,6,6]);
      if(b>23)return pair(jitter([104,102,98],bay,row),[4,4,4]);
      if(a===15||b===7)return pair([62,64,66],[7,7,7]);
      const drawn=hash(bay+5,row)>.6&&b<13,on=hash(bay,row+30)>.5;
      return pair(drawn?[150,150,142]:mix([92,112,112],[32,38,42],b/24),on?mix([246,240,214],[136,126,100],b/24):[8,10,12]);});
    // Tourism organisation: two bays of 3 m, two storeys. Single windows in white panels with grey joints.
    cell('to'+n,350+n*63,64,62,62,(u,v,i,j)=>{const a=i%31,b=j%31,bay=floor(i/31)+n*2,row=floor(j/31)+n*2;
      if(a<2)return pair([168,168,162],[7,7,7]); if(a<9||a>26||b<6||b>25)return pair(b===30?[180,180,174]:jitter([216,215,208],bay,row,.04),[8,8,8]);
      if(b===19||a===9)return pair([92,96,98],[8,8,9]);
      const on=hash(bay+2,row+9)>.5; return pair(b<19&&hash(bay,row)>.5&&b<13?[186,186,178]:mix([92,104,112],[42,48,54],(b-6)/20),on?mix([250,240,210],[150,134,100],(b-6)/20):[9,11,14]);});
  }
  // The high slot of dark blue glass between the two halves, 5.4 m wide, with one pale strip; its round head, 15 m wide.
  const deep=(q,n)=>mix([84,112,142],[24,36,56],q*.7+.3*n), pale=[166,196,214];
  cell('slot',126,0,30,62,(u,v,i,j)=>pair(i<1||i>28?[70,76,84]:i>12&&i<17?pale:j%16<1?[96,112,126]:deep(v,hash(floor(i/7),floor(j/16))),i>12&&i<17?[120,130,130]:hash(floor(i/7),floor(j/16)+4)>.6?[150,140,112]:[8,11,16]));
  cell('arch',157,0,124,62,(u,v,i,j)=>{const x=(i-61.5)/8.27,y=(61-j)/7.75,r=Math.hypot(x,y),t=Math.atan2(y,x),slot=Math.abs(x)<2.7;
    if(r>7.3&&!(slot&&y<0))return pair(jitter([170,146,130],i>>4,j>>3,.06),[7,6,6]); if(r>6.9)return pair([196,184,168],[14,13,12]);
    if(r>4.3)return pair(floor(t*9)%2&&Math.abs(t*9%1)<.12?[120,136,150]:mix([110,146,170],[48,78,104],r/7),[34,42,48]);
    if(r>3.6)return pair(pale,[150,160,158]); return pair(Math.abs(x)<.5?pale:deep(.5,hash(i>>4,j>>4)),Math.abs(x)<.5?[120,130,130]:[10,14,20]);});
  // Hyoryeong: to the stream narrow blue panes between cream fins; to the east two dark shafts.
  cell('fins',284,0,62,62,(u,v,i,j)=>{const a=floor(i%15.5),b=j%31,fin=a<4;const row=floor(j/31),c=floor(i/15.5);return pair(fin?[214,196,166].map(q=>q*(a===3?.84:1)):b>22?[98,104,108]:b===22?[140,140,134]:mix([116,144,168],[44,60,76],b/22*.7+.3*hash(c,row)),fin?[7,6,5]:b>21?[6,7,8]:hash(c+2,row+3)>.48?mix([244,238,212],[130,120,94],b/22):[9,12,16]);});
  cell('shaft',347,0,62,62,(u,v,i,j)=>{const b=j%31,post=i<5||i>56||i>28&&i<33;return pair(post?[208,188,158]:b<1||b===20?[78,76,74]:b>20?[42,42,44]:mix([72,76,80],[34,36,40],b/20),post?[7,6,5]:b>1&&b<20&&hash(floor(i/31),floor(j/31)+2)>.4?mix([240,226,190],[120,104,76],b/20):[6,7,9]);});
  // Arched heads of the piers of the twins, 6.6 m by 3.3 m.
  cell('heads',63,64,62,30,(u,v,i,j)=>{const a=i%31-15,open=j>10&&(j>19?Math.abs(a)<9:a*a+(j-19)**2<81);return pair(open?[44,50,54]:jitter([154,148,137],i>>4,j>>3,.05),open?[20,20,18]:[6,6,6]);});
  cell('slab',63,96,62,30,(u,v,i,j)=>pair(j%15===7&&i%5<3?[96,96,92]:j%15<1?[150,148,140]:jitter([184,180,170],i>>3,floor(j/15),.04),[7,7,7]));
  // Citibank: a bowed front of blue ribbons, 12 m by two storeys, and a green shaft with braces.
  cell('ribbon',126,64,124,62,(u,v,i,j)=>{const b=j%31,line=b<2||b===22,pane=floor(i/10),on=hash(floor(pane/2),floor(j/31)+6)>.5;return pair(line?[150,164,174]:b>22?[78,102,124]:i%10<1?[88,108,124]:mix([118,150,174],[52,78,102],b/22*.7+.3*hash(pane,floor(j/31))),line||b>22?[9,11,14]:on?mix([240,236,216],[124,122,106],b/22):[9,13,19]);});
  cell('brace',251,64,40,62,(u,v,i,j)=>{const b=j%31,up=floor(j/31)?i/40:1-i/40,bar=i%13<2||b<2,diag=Math.abs(b/31-up)<.07;return pair(bar?[158,166,158]:diag?[150,166,158]:b>24?[58,84,78]:mix([92,132,122],[38,64,62],b/24),bar||diag?[14,17,16]:[70,88,78]);});
  cell('mass',292,64,56,62,(u,v,i,j)=>{const b=j%31,win=i>18&&i<38&&b>6&&b<22;return pair(win?mix([104,140,170],[44,66,92],(b-6)/16):i%19<1||b<1?[70,74,76]:jitter([94,98,98],floor(i/19),floor(j/31)),win&&hash(floor(j/31),3)>.4?[210,200,166]:win?[9,12,16]:[4,5,5]);});
  // Joints of blank walls: 6 m by two storeys in pink brown granite and in cream stone.
  cell('rosewall',476,64,34,62,(u,v,i,j)=>pair(i%17<1||j%8<1?[134,112,100]:jitter([160,137,123],floor(i/17),floor(j/8),.07),[5,4,4]));
  cell('beigewall',473,0,38,62,(u,v,i,j)=>pair(i%19<1||j%15<1?[180,160,132]:jitter([208,187,157],floor(i/19),floor(j/15),.04),[7,6,5]));
  cell('shops',0,128,110,28,shops);

  // ---- the granite twins ----
  for(const [ring,seed] of [[TWINA,1],[TWINB,2]]){
    const q=at(ring), H=G+TWIN, foot=7, S=(TWIN-foot-6)/13, head=G+foot+13*S;
    plain(q,y0,G,'shade'); wrap(q,G,G+foot-.9,()=>'shops',13); plain(q,G+foot-.9,G+foot,'granite');
    each(q,(s,i)=>{const L=s.length;if(L<8.5){s.surface(0,L,G+foot,H,0,uv('granite'));return;}
      const e=L>15?1.5:.8; for(const [l,r] of [[0,e],[L-e,L]])s.surface(l,r,G+foot,H,0,uv('granite'));
      const {c,b}=bays(s,e,3.3,G+foot,S,13,'tw',seed*20+i);
      for(let a=0;a<c;a+=2){const d=min(c,a+2);put(s,e+a*b,e+d*b,head,head+3.4,0,'heads',0,(d-a)/2);} s.surface(e,L-e,head+3.4,H,0,uv('granite'));
      detail(()=>{for(let a=0;a<=c;a++){const m=e+a*b;s.extrusion(max(0,m-.55),min(L,m+.55),G+foot,head+1.6,0,.45,uv('granite'));}s.extrusion(0,L,G+foot-.7,G+foot,0,.55,uv('granite'));});});
    rim(q,H,.5,1.2,'granite');
    detail(()=>{const c=inner(q,4.6);plain(c,H-1.3,H+2.6,'shade');deck(c,H+2.6);});
  }

  // ---- Hyoryeong Building ----
  {
    const q=at(HYORING), H=G+HYO, foot=5.2, S=(HYO-foot-4.4)/13, top=G+foot+13*S, near=facing(HYORING,1,0), front=facing(HYORING,0,-1);
    plain(q,y0,G,'shade'); wrap(q,G,G+foot-.6,()=>'shops',13); plain(q,G+foot-.6,G+foot,'beige');
    each(q,(s,i)=>{const L=s.length, east=i===near, glass=east||L>8;
      if(!glass)tile(s,0,L,G+foot,top,'beigewall',6,S*2);
      else {const e=i===front?1.9:east?.2:1;for(const [l,r] of [[0,e],[L-e,L]])tile(s,l,r,G+foot,top,'beigewall',6,S*2);
        const w=L-2*e,n=east?1:max(1,round(w/6.4));
        for(let j=0;j<13;j+=2)for(let a=0;a<n;a++){const h=min(2,13-j);put(s,e+a*w/n,e+(a+1)*w/n,G+foot+j*S,G+foot+(j+h)*S,0,east?'shaft':'fins',0,1,0,h/2);}
        detail(()=>{const m=east?3:n*4;for(let a=0;a<=m;a++){const x=e+a*w/m+(east?0:.2);if(x<L-.3)s.extrusion(max(0,x-.16),x+.16,G+foot,top+.3,0,.38,uv('cream'));}});}});
    plain(q,top,H,'beige'); rim(q,H,.45,1.1,'beige');
    const s=wall(q,front), L=s.length;
    // Seen from the stream the eastern end is on the left.
    const e0=s.p(0,0,0), [ex]=world([157.2-SOUTH[0],0]), east=Math.abs(e0[0]-ex)<1?1:L-1;
    column(s,'효령빌딩',.105,G+31,'name',east,.2,34,.9); sign(s,'효령빌딩',.11,H-2.9,'name',.2,0,.9);
    // Landings of the escape stair in the corner behind the shafts.
    detail(()=>each(q,(t,i)=>{const [a,,b]=t.p(t.length/2,0,0),[X,Z]=world([152.6-SOUTH[0],-249.35-SOUTH[1]]);if(Math.hypot(a-X,b-Z)<.6)for(let j=0;j<12;j++)t.extrusion(.1,t.length-.1,G+foot+j*S+1,G+foot+j*S+2.2,0,1.3,uv('cream'));}));
    detail(()=>{const c=inner(q,4);plain(c,H-1.2,H+2,'shade');deck(c,H+2);});
  }

  // ---- Citibank: blue ribbons on a shallow bow, a stone slab beside it and a braced green shaft on the flank ----
  {
    const q=at(CITIRING), H=G+CITI, foot=8, S=4.45, n=20, crown=G+foot+n*S;
    const east=facing(CITIRING,1,-.12), west=facing(CITIRING,-1,0), corner=q.length;
    plain(q,y0,G,'steel'); wrap(q,G,G+foot-.8,()=>'shops',13); plain(q,G+foot-.8,G+foot,'steel');
    // The bow wall next to the flank is the stone slab.
    const [cx,cz]=world([(205.1+212.9)/2-SOUTH[0],(-242-239.9)/2-SOUTH[1]]); let slab=-1;
    each(q,(s,i)=>{const [a,,b]=s.p(s.length/2,0,0);if(Math.hypot(a-cx,b-cz)<.6)slab=i;});
    const flat=i=>i===east||i===west||i===slab;
    for(let j=0;j<n;j+=2)wrap(q,G+foot+j*S,G+foot+(j+2)*S,()=>'ribbon',12,1,flat);
    tile(wall(q,slab),0,wall(q,slab).length,G+foot,H,'slab',12,S*2);
    {const s=wall(q,west);tile(s,0,s.length,G+foot,crown,'mass',7,S*2);}
    {const s=wall(q,east),L=s.length,a=s.p(0,0,0),n0=Math.hypot(a[0]-world([212.9-SOUTH[0],0])[0],a[2]-world([0,-239.9-SOUTH[1]])[1])<1,[l,r]=n0?[0,6.4]:[L-6.4,L],[L0,R0]=n0?[6.4,L]:[0,L-6.4];
      tile(s,l,r,G+foot,crown,'brace',6.4,S*2); tile(s,L0,R0,G+foot,crown,'mass',7,S*2);}
    each(q,(s,i)=>{if(i!==slab)s.surface(0,s.length,crown,crown+2.6,0,uv('steel'));});
    detail(()=>{each(q,(s,i)=>{if(!flat(i))for(let j=0;j<=n;j++){const y=G+foot+j*S;s.surface(0,s.length,y-.3,y+.12,.35,uv('steel'));s.cap(0,s.length,y+.12,0,.35,uv('steel'));}});});
    // Glass crown behind the parapet, higher than the ribbons.
    deck(q,crown+2.6); const c=inner(q,1.6); wrap(c,crown+2.6,H-.6,()=>'ribbon',12,.7); plain(c,H-.6,H,'steel'); rim(c,H,.4,1,'steel');
    {const s=wall(q,slab);s.extrusion(0,s.length,crown,H,-1.4,0,uv('stone'));}
  }

  // ---- Korea Deposit Insurance Corporation: pink brown granite, shoulders, a high blue slot with a round head ----
  {
    const q=at(KDICRING), H=G+KDIC, foot=10, S=(KDIC-9-foot)/21, neck=G+foot+21*S, front=facing(KDICRING,0,-1), back=facing(KDICRING,0,1), high=H-1;
    plain(q,y0,G,'shade');
    each(q,(s,i)=>{const L=s.length, face_=i===front||i===back;
      if(face_){const m=L/2;s.surface(0,m-4.6,G,G+foot,0,uv('rosepale'));s.surface(m+4.6,L,G,G+foot,0,uv('rosepale'));s.surface(m-4.6,m+4.6,G+5.6,G+foot,0,uv('rosepale'));
        put(s,m-4.6,m+4.6,G,G+5.6,-1.4,'shops',0,.8);s.cap(m-4.6,m+4.6,G+5.6,0,-1.4,uv('shade'));s.end(m-4.6,G,G+5.6,0,-1.4,uv('shade'));s.end(m+4.6,G,G+5.6,-1.4,0,uv('shade'));
        for(let a=0;a<4;a++)for(const c of [m-6.6-a*3,m+6.6+a*3])s.surface(c-.85,c+.85,G+1.2,G+6,.03,uv('glass'));
        for(const [l,r] of [[0,m-2.7],[m+2.7,L]]){const w=(r-l)/5;for(let j=0;j<21;j+=2)for(let a=0;a<5;a+=2){const d=min(5,a+2),h=min(2,21-j),t=floor(hash(a+i*7+l,j)*4),u=(d-a)/2;put(s,l+a*w,l+d*w,G+foot+j*S,G+foot+(j+h)*S,0,'kw'+(t&1),t&2?u:0,t&2?0:u,0,h/2);}}
        for(let y=G+foot;y<neck-.1;y+=8){const Y=min(neck,y+8);put(s,m-2.7,m+2.7,y,Y,-.6,'slot',0,1,0,(Y-y)/8);}
        for(const [x,a,b] of [[m-2.7,0,-.6],[m+2.7,-.6,0]])s.end(x,G+foot,neck,a,b,uv('rose'));
      } else {s.surface(0,L,G,G+foot,0,uv('rosepale'));if(L>10)bays(s,.6,3.1,G+foot,S,21,'kw',i*9);else tile(s,0,L,G+foot,neck,'rosewall',6,8);}
      detail(()=>{s.extrusion(0,L,G+foot-.5,G+foot+.1,0,.45,uv('rosepale'));});});
    rim(q,neck,.4,.9,'rose');
    const t=at(KDICTOP), f=facing(KDICTOP,0,-1), g=facing(KDICTOP,0,1);
    each(t,(s,i)=>{const L=s.length,m=L/2;
      if(i!==f&&i!==g){tile(s,0,L,neck-.9,high,'rosewall',6,8);return;}
      put(s,m-7.5,m+7.5,neck,high,.02,'arch'); for(const [l,r] of [[0,m-7.5],[m+7.5,L]]){s.surface(l,r,neck-.9,high,.02,uv('rose'));for(let a=0;a<3;a++)s.surface(l+1.6+a*1.5,l+2.4+a*1.5,neck+2,high-1.6,.05,uv('black'));}
      // A flat curved crown over the round head carries the name.
      const n=10,R=8.4,h=x=>high+3.2*(1-(x/R)**2),X=a=>-R+2*R*a/n;
      for(let a=0;a<n;a++){const [l,r]=[X(a),X(a+1)],p=(x,y,d)=>s.p(m+x,y,d);
        face([p(l,high-.3,.1),p(l,h(l),.1),p(r,h(r),.1),p(r,high-.3,.1)],uv('glass'));face([p(r,high-.3,-13),p(r,h(r),-13),p(l,h(l),-13),p(l,high-.3,-13)],uv('glass'));
        face([p(l,h(l),.1),p(l,h(l),-13),p(r,h(r),-13),p(r,h(r),.1)],uv('steel'));}
      sign(s,'예금보험공사',.105,high+.35,'gold',.3,0,.9);
    });
    rim(t,high,.4,.7,'rose');
  }

  // ---- Seoul Center of the Korea Tourism Organization: white panels with three coloured stripes to the stream ----
  {
    const q=at(TOURRING), H=G+TOUR, foot=9, S=(TOUR-foot-3)/15, top=G+foot+15*S, front=facing(TOURRING,0,-1);
    plain(q,y0,G,'shade'); wrap(q,G,G+4.4,()=>'shops',13); plain(q,G+4.4,G+5,'white'); wrap(q,G+5,G+foot-.6,()=>'shops',13,.55); plain(q,G+foot-.6,G+foot,'white');
    each(q,(s,i)=>{const L=s.length;if(L<8)s.surface(0,L,G+foot,top,0,uv('white'));else {for(const [l,r] of [[0,.8],[L-.8,L]])s.surface(l,r,G+foot,top,0,uv('white'));bays(s,.8,3,G+foot,S,15,'to',i*13);}});
    plain(q,top,H,'white'); rim(q,H,.45,1.1,'white');
    const s=wall(q,front), L=s.length, a=s.p(0,0,0), west=Math.abs(a[0]-world([297.6-SOUTH[0],0])[0])<1;
    for(const [d,w,c] of [[3.8,1,'yellow'],[6.8,1,'orange'],[12.8,1.1,'pink']]){const m=west?d:L-d;s.extrusion(m-w/2,m+w/2,G+foot,H-.3,0,.18,uv(c));}
    detail(()=>{const c=inner(q,4.5);plain(c,H-1.2,H+2.6,'stone');deck(c,H+2.6);});
  }

  const asset=await pack(k,png);
  const solid=[[TWINA,TWIN-1.3],[TWINB,TWIN-1.3],[HYORING,HYO-1.2],[CITIRING,8+20*4.45+2.5],[KDICRING,KDIC-10],[KDICTOP,KDIC-1.8],[TOURRING,TOUR-1.2]];
  return {asset,coll:solid.map(([q,h])=>({pts:q,low:-6,h:+(G+h).toFixed(2)}))};
}

export async function cheonggyeNorth(site) {
  const k=tools(site,[['brown',[112,96,88]],['mortar',[86,74,68]],['white',[212,212,208]],['silver',[196,198,200]],['shade',[134,132,126]],['granite',[118,62,54]],['pink',[200,164,164]],['cream',[202,164,112]],['steel',[108,114,118]],['frame',[36,88,132]],['black',[36,38,42]],['glass',[70,92,102],[90,96,92]],['roof',[122,122,118]]],94);
  const {cell,uv,png,put,world,detail,each,deck,plain,wrap,facing,wall,rim,inner,tile}=k, G=site.ground, y0=G-4, at=q=>q.map(world);

  // Cheonggye 11 to the stream: a pale grid of 1.6 m by one storey over dark glass.
  cell('grid',0,0,62,62,(u,v,i,j)=>{const a=floor(i%15.5),b=j%31,bar=a<3||b<4;const c=floor(i/15.5),r=floor(j/31);return pair(bar?[190,184,176].map(q=>q*(a===2||b===3?.82:1)):mix([96,106,112],[42,46,52],b/31*.6+.4*hash(c,r)),bar?[8,8,8]:hash(floor(c/2)+3,r)>.6?mix([246,238,210],[134,122,94],b/31):[8,10,13]);});
  cell('slot',63,0,30,62,(u,v,i,j)=>pair(i<1||i>28||j%15<1||i%10<1?[92,100,104]:mix([126,152,156],[56,74,82],hash(floor(i/10),floor(j/15))),[40,46,46]));
  cell('louvre',94,0,30,30,(u,v,i,j)=>pair(j%4<1||i===10||i===20?[96,84,78]:[42,38,38],[4,4,4]));
  // A dark screen that shows soft moving colours, no advertisement.
  cell('screen',126,0,60,62,(u,v,i,j)=>{const w=.5+.5*Math.sin(u*5+v*4),d=mix(mix([58,92,150],[222,226,232],w),[36,48,92],v*.7);return pair(d,d.map(q=>q*.9));});
  for(let n=0;n<2;n++)
    // Trade insurance: 6 m, two storeys. White bands and a dark ribbon.
    cell('band'+n,188+n*63,0,62,62,(u,v,i,j)=>{const b=j%31,dark=b>5&&b<20,pane=floor(i/10);return pair(dark?(i%10<1?[70,74,78]:mix([72,84,100],[30,36,46],(b-6)/14*.7+.3*hash(pane+n*6,floor(j/31)))):b===20?[150,148,142]:i%31<1?[186,184,178]:[212,211,206],dark?hash(floor(pane/2)+n*3,floor(j/31)+n*2)>.46?mix([246,240,214],[140,130,104],(b-6)/14):[8,10,13]:[8,8,8]);});
  // Gwanjeong: 12 m, two storeys. Silver aluminium and long dark ribbons.
  cell('alu',314,0,124,62,(u,v,i,j)=>{const b=j%31,dark=b>7&&b<19,pane=floor(i/12.4);return pair(dark?(i%12.4<1?[104,106,108]:mix([106,104,104],[44,44,48],(b-8)/11*.6+.4*hash(pane,floor(j/31)))):b===19||b===7?[128,130,132]:b===30?[166,168,170]:mix([206,208,210],[186,189,192],b/31),dark?hash(floor(pane/2),floor(j/31)+5)>.45?mix([246,240,214],[140,130,104],(b-8)/11):[8,10,13]:[8,8,8]);});
  cell('tiles',440,0,62,30,(u,v,i,j)=>pair(i%8<1||j%8<1?[92,80,74]:jitter([116,99,91],i>>3,j>>3,.08),[4,4,4]));
  cell('panel',440,32,62,30,(u,v,i,j)=>pair(j%15<1?[170,170,166]:i%31<1?[188,188,184]:jitter([212,211,207],i>>5,floor(j/15),.03),[8,8,8]));
  cell('shops',0,64,110,28,shops);

  // ---- Cheonggye 11: brown tile, a pale grid to the stream, a video screen on the eastern gable ----
  {
    const q=at(ELEVENRING), H=G+ELEVEN, foot=6.4, S=(ELEVEN-foot-5.6)/17, top=G+foot+17*S, south_=facing(ELEVENRING,0,1), east=facing(ELEVENRING,1,0), west=facing(ELEVENRING,-1,0), rear=facing(ELEVENRING,0,-1);
    plain(q,y0,G,'granite'); wrap(q,G,G+foot-1.4,()=>'shops',13); plain(q,G+foot-1.4,G+foot,'granite');
    each(q,(s,i)=>{const L=s.length;
      if(i===south_||i===rear){tile(s,.9,L-.9,G+foot,top,'grid',6.4,S*2);for(const [l,r] of [[0,.9],[L-.9,L]])s.surface(l,r,G+foot,top,0,uv('brown'));tile(s,0,L,top,H,'tiles',6,3);
        for(let a=0;a<7;a++)s.surface(2+a*(L-4)/7,1.2+(a+1)*(L-4)/7,top+1.4,H-1.6,.03,uv('black'));
        if(i===south_)detail(()=>{const n=round((L-1.8)/1.6);for(let a=0;a<=n;a++){const m=.9+a*(L-1.8)/n;s.extrusion(max(0,m-.12),min(L,m+.12),G+foot,top,0,.3,uv('silver'));}});}
      else tile(s,0,L,G+foot,H,'tiles',6,3);});
    {const s=wall(q,east),m=s.length/2; for(let y=G+foot;y<H-11;y+=9)put(s,m-1.4,m+1.4,y,min(H-11,y+9),.04,'slot',0,1,0,(min(H-11,y+9)-y)/9);
      for(const a of [-3.9,0,3.9])put(s,m+a-1.2,m+a+1.2,H-7.6,H-2.8,.04,'louvre'); s.surface(m-1.6,m+1.6,H-10.6,H-8.6,.04,uv('black'));
      s.extrusion(m-6.3,m+6.3,G+30.6,G+47.4,0,.9,uv('frame')); put(s,m-5.9,m+5.9,G+31,G+47,.93,'screen');}
    {const s=wall(q,west);for(let j=0;j<17;j++)for(const a of [.3,.36])s.surface(s.length*a,s.length*a+.8,G+foot+j*S+1,G+foot+j*S+2.4,.03,uv('glass'));}
    // Upright strips on the set back wing beside the gable, from the gable outwards.
    each(q,t=>{const [a,,b]=t.p(t.length/2,0,0),[X,Z]=world([86.15-NORTH[0],-343-NORTH[1]]);if(Math.hypot(a-X,b-Z)>.7)return;
      const L=t.length,near=Math.abs(t.p(0,0,0)[2]-world([0,-338.6-NORTH[1]])[1])<1;let d=.3;
      for(const [w,c] of [[1.9,'pink'],[1.3,'silver'],[1.1,'black'],[1.1,'cream']]){t.extrusion(near?d:L-d-w,near?d+w:L-d,G+foot,H-.6,0,c==='black'?.05:.35,uv(c));d+=w;}});
    rim(q,H,.45,1.1,'brown');
    detail(()=>{const c=inner(q,4.5);plain(c,H-1.2,H+2.4,'mortar');deck(c,H+2.4);});
  }

  // ---- Korea Trade Insurance Corporation: white bands, white gables with two columns of windows ----
  {
    const q=at(TRADERING), H=G+TRADE, foot=6, S=(TRADE-foot-3)/17, top=G+foot+17*S;
    plain(q,y0,G,'shade'); wrap(q,G,G+foot-1,()=>'shops',13); plain(q,G+foot-1,G+foot,'white');
    each(q,(s,i)=>{const L=s.length;
      if(L>30){for(let j=0;j<17;j+=2)for(let a=0;a<L-.1;a+=6){const b=min(L,a+6),h=min(2,17-j);put(s,a,b,G+foot+j*S,G+foot+(j+h)*S,0,'band'+floor(hash(a+i,j)*2),0,(b-a)/6,0,h/2);}
        detail(()=>{for(let j=0;j<=17;j++){const y=G+foot+j*S;s.extrusion(0,L,y-.7,y+.75,0,.6,uv('white'));}});}
      else {tile(s,0,L,G+foot,top,'panel',12,S*2);
        for(let j=0;j<17;j++)for(const [l,r] of [[0,2.2],[L-5.6,L-3.6]])s.surface(l,r,G+foot+j*S+1.3,G+foot+j*S+3,.03,uv('black'));}});
    plain(q,top,H,'white'); rim(q,H,.45,1.1,'white');
    const c=inner(q,3.4);plain(c,H-1.2,H+3.8,'white');rim(c,H+3.8,.4,.6,'white');
  }

  // ---- Gwanjeong Building: silver bands that turn round the corners, blank gables ----
  {
    const q=at(GWANRING), H=G+GWAN, foot=7, S=(GWAN-foot-3)/19, top=G+foot+19*S, gable=new Set([facing(GWANRING,1,0),facing(GWANRING,-1,0)]);
    plain(q,y0,G,'shade'); wrap(q,G,G+foot-1.4,()=>'shops',13); plain(q,G+foot-1.4,G+foot,'silver');
    for(let j=0;j<19;j+=2){const h=min(2,19-j);wrap(q,G+foot+j*S,G+foot+(j+h)*S,()=>'alu',12,h/2,i=>gable.has(i));}
    for(const i of gable){const s=wall(q,i);tile(s,0,s.length,G+foot,top,'panel',12,S*2);}
    detail(()=>each(q,(s,i)=>{if(!gable.has(i))for(let j=0;j<=19;j++){const y=G+foot+j*S;s.extrusion(0,s.length,y-.85,y+1.2,0,.35,uv('silver'));}}));
    plain(q,top,H,'silver'); rim(q,H,.45,1.1,'silver');
    detail(()=>{const c=inner(q,4.5);plain(c,H-1.2,H+3,'shade');deck(c,H+3);});
  }

  const asset=await pack(k,png);
  const solid=[[ELEVENRING,ELEVEN-1.2],[TRADERING,TRADE+3],[GWANRING,GWAN-1.2]];
  return {asset,coll:solid.map(([q,h])=>({pts:q,low:-6,h:+(G+h).toFixed(2)}))};
}
