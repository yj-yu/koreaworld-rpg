// Four office towers around Sungnyemun: Shinhan Bank head office, the former Samsung Life building (Booyoung Taepyeong), the Samsung
// Main Building and the Korea Chamber of Commerce and Industry. One texture and one draw for all four.
// Outlines, floors and three of the heights are mapped (OpenStreetMap contributors, ODbL). Window rows, bays, rounded corners, crowns,
// the roof garden, canopies and lettering follow photographs on Wikimedia Commons (looked at, never copied). The chamber is about 95 m
// high in two photographs and by its shadow on a Sentinel-2 picture of October 2025 (76 m is mapped), so its height and the places of
// its four steps are estimates, like the sides away from the gate, roofs, doors, blinds and lit rooms.
import { hash, inset, pack } from './namsan-hotels.mjs';
import { kit, mix, pair, width } from './severance-towers.mjs';

const {floor,round,min,max,hypot}=Math;
export const CENTRE=[-306,556], BANK=87, LIFE=105, PODIUM=30, SAMSUNG=100, HOUSE=110, HALL=55, CHAMBER=95;
const [X,Z]=CENTRE, near=q=>q.map(([a,b])=>[+(a-X).toFixed(2),+(b-Z).toFixed(2)]);
const area=q=>q.reduce((s,[a,b],i)=>{const [c,d]=q[(i+1)%q.length];return s+a*d-c*b;},0);
const turn=q=>area(q)>0?q:[...q].reverse(); // clockwise on the map
export const BANKRING=turn(near([[-323.1,585.3],[-330.6,598.6],[-331.8,601.1],[-332,603.8],[-331.4,606.5],[-329.9,608.8],[-327.7,610.5],[-285.3,633.7],[-282.7,634.6],[-279.9,634.7],[-277.3,633.8],[-275.1,632.1],[-273.5,629.9],[-266,616.5],[-265.3,613.9],[-265.5,611.1],[-266.6,608.6],[-268.4,606.6],[-270.8,605.2],[-313.3,582.1],[-316,581.6],[-318.7,582],[-321.2,583.3]]));
export const LIFERING=turn(near([[-294.2,543.4],[-288.4,557.6],[-287.2,560],[-285.2,562],[-282.7,563.1],[-279.9,563.4],[-277.3,562.8],[-242.9,548],[-240.6,546.6],[-238.8,544.5],[-237.9,541.9],[-238.4,538.5],[-244.4,522.3],[-246,520],[-248.4,518.6],[-251,517.8],[-253.8,518],[-256.3,519.1],[-290.7,533.8],[-292.7,535.6],[-294.1,538],[-294.6,540.7]]));
export const LIFELOW=turn(near([[-281,562.4],[-242.2,545.6],[-236.8,557.7],[-234.7,557],[-232.6,557.1],[-230.5,557.8],[-228.8,559.1],[-227.6,560.8],[-226.9,562.9],[-226.9,565],[-227.5,567.1],[-229,569],[-231.5,571],[-259.1,580.8],[-263,579.6],[-266.5,577],[-279,566.5],[-281.6,564.4]]));
export const PAVILION=turn(near([[-217.3,574.4],[-224,576.1],[-227.4,572.1],[-231.5,571],[-259.1,580.8],[-243.6,590.6],[-237.8,592.3],[-230.9,592.7],[-226,591.6],[-220,587.9],[-217,584.1],[-216.3,579.7]]));
export const SAMSUNGRING=turn(near([[-222.9,424.1],[-238.9,475.2],[-196.1,488.9],[-180.8,437.6]]));
export const SAMSUNGLOW=turn(near([[-244.7,473.2],[-238.9,475.2],[-241,481.5],[-201,493.8],[-199.7,488.7],[-195.1,490],[-185.1,460.6],[-173.8,435.1],[-222.6,420.1],[-224.3,424.5],[-230.7,422.5]]));
export const SAMSUNGTOP=turn(near([[-215.2,435.2],[-227.1,474.3],[-204.1,481.6],[-192.2,443.2]]));
export const CHAMBERRING=turn(near([[-438.3,618.1],[-423.6,608.2],[-418.4,606.1],[-396.5,601.4],[-393.2,602],[-336.6,643.5],[-335.3,646.2],[-361.9,686.1],[-377.8,693],[-412.4,667.5],[-424.2,643.3],[-430.1,631.4]]));
// The steps of the chamber: three glass floors, a floor behind columns, the stone tower. They step back from the gate and stand
// flush at the rear, where the older tower was kept.
export const STEP=turn(near([[-361,656],[-376,678.5],[-381,681.5],[-393,681.8],[-412.4,667.5],[-424.2,643.3],[-438.3,618.1],[-423.6,608.2],[-418.4,606.1],[-400,602.2],[-389,636]]));
export const BELT=turn(near([[-366.5,655],[-379,673.5],[-383,676],[-393,676.5],[-409.8,664],[-423.3,642.5],[-437,618.3],[-423.3,609.2],[-404,605.5],[-393,637]]));
export const SHAFT=turn(near([[-377.5,644],[-379.5,650],[-388.5,663],[-393.5,666],[-399,666],[-408.6,659],[-422,642],[-435.4,618.8],[-423,610.6],[-406,608.4]]));

export async function sungnyemunTowers(site) {
  const k=kit(site,[['beige',[196,190,182]],['granite',[92,60,58]],['white',[214,216,216]],['stone',[158,160,162]],['louvre',[30,32,36]],['edge',[128,134,138]],['steel',[104,110,116]],['mint',[136,152,151]],['roof',[122,122,118]],['name',[72,84,102],[250,250,246]],['blue',[24,74,170],[90,150,255]],['green',[56,76,44]],['joint',[150,146,140]]],.44,236,230,{detailWithin:200});
  const {cell,uv,png,strip,roof,face,put,write,world,detail}=k, G=site.ground, y0=G-4, at=q=>q.map(world);
  const each=(q,fn)=>q.forEach((p,i)=>fn(strip(p,q[(i+1)%q.length]),i));
  const deck=(q,y,name='roof')=>roof(q,y,uv(name).slice(0,3));
  const plain=(q,y,Y,name,d=0)=>each(q,s=>s.surface(0,s.length,y,Y,d,uv(name)));
  // Walls round a ring. The picture, W metres wide, runs on over the corners.
  const wrap=(q,y,Y,name,W,V=1,skip=()=>false)=>{
    let run=0;
    each(q,(s,i)=>{const L=s.length;
      if(!skip(i))for(let a=0;a<L-.01;){const t=floor((run+a)/W+1e-6),b=min(L,(t+1)*W-run), l=1-((run+a)/W-t), r=1-((run+b)/W-t);
        const [pic,turned]=name(t).split('~'), from=max(0,r), to=min(1,l);
        if(b-a>.02)put(s,a,b,y,Y,0,pic,turned===undefined?from:1-from,turned===undefined?to:1-to,0,V); a=max(b,a+.02);}
      run+=L;});
  };
  // Two window bands, each also seen turned round, look like four.
  const band=(name,n,y)=>t=>name+['0','1','0~','1~'][floor(hash(t+n,round(y*3)+n)*4)];
  const pick=(name,n,y)=>t=>name+floor(hash(t+n,round(y*3)+n)*4);
  // The wall of a ring that looks most nearly towards a direction (east, south).
  const facing=(q,x,z)=>{let best,top=0;each(q,s=>{const [a,,b]=s.p(0,0,0),[c,,d]=s.p(0,0,1),v=((c-a)*x+(d-b)*z)*s.length;if(v>top){top=v;best=s;}});return best;};
  const sign=(s,text,K,y,ink,d=.25,shift=0,weight=.8)=>{const from=s.length/2+width(text,K)/2+shift;write((m,h)=>s.p(from-m,h,d),text,K,y,ink,weight);};

  // ---- pictures ----
  // Ribbon windows over a panel, 12 m by one floor of 3.85 m: beige panels and blue glass, red granite and smoked glass.
  const ribbon=(n,wall,sky,deep,share)=>(u,v,i,j)=>{
    const h=38, sill=round(h*(1-share)), pane=floor(i/13), gap=i%13<1;
    if(j>=h-sill)return pair(wall.map(c=>c*(i%26===0||j===h-1?.86:j===h-sill?1.06:.97+.05*hash(i/26|0,n))),[4,4,4]);
    const q=j/(h-sill), room=floor(pane/3), blind=hash(pane+n*17,5)>.6?.2+.55*hash(pane,n+9):0, on=hash(room+n*5,31)>.42;
    let day=mix(sky,deep,q*.7+.3*hash(pane+n*3,2)); if(q<blind)day=mix(day,wall,.3); if(gap||j===0)day=deep.map(c=>c*.75);
    return pair(day,gap?[8,9,11]:on?(q>.08&&q<.2&&i%13>3&&i%13<10?[250,248,236]:mix([226,220,196],[128,120,98],q)):[8,11,16]);};
  for(let n=0;n<4;n++){
    if(n<2)cell('bank'+n,n*126,0,124,38,ribbon(n,[204,198,190],[128,156,170],[58,78,94],.5));
    if(n<2)cell('life'+n,(n+2)*126,0,124,38,ribbon(n+4,[96,63,61],[80,82,92],[32,33,40],.47));
    // Deep square windows in white precast frames: four bays of 3.45 m, two floors.
    cell('grid'+n,n*126,40,124,68,(u,v,i,j)=>{const a=i%31,b=j%34,bay=floor(i/31)+n*4,row=floor(j/34)+n*2;
      if(a<1||b<1)return pair([152,154,154],[4,4,4]);
      if(a<5||a>26||b<7||b>27)return pair((b<7?[196,199,200]:b>27?[224,225,224]:[214,216,216]).map(c=>c*(.98+.03*hash(bay,row))),[5,5,5]);
      if(a<6||b<9)return pair([92,94,98],[6,6,7]);
      const tone=hash(bay,row), blind=tone>.45?.35+.6*hash(row,bay):0, q=(b-9)/19, on=hash(bay>>1,row+40)>.36;
      return pair(q<blind?mix([150,138,122],[172,160,142],hash(bay,3)):mix([74,78,84],[40,42,48],q),on?(b<13&&b>10?[252,250,240]:mix([222,218,198],[132,126,106],q)):[8,10,14]);});
    // Curtain wall of the chamber: eight panes of 1.35 m, one floor, a pale printed band above clear glass.
    cell('hall'+n,n*126,110,124,42,(u,v,i,j)=>{const p=floor(i/15.5),bar=i%15.5<1, band=j<13, line=j<1||j===12;
      const open=hash(p+n*11,7), room=floor(p/3), on=hash(room+n*3,19)>.5;
      let day=band?mix([132,148,148],[108,125,127],j/13):mix([78,93,98],[36,45,50],(j-13)/29+.25*(open-.5)); if(!band&&open>.82)day=mix(day,[168,164,146],.45);
      return pair(line?[98,110,114]:bar?mix(day,[92,102,106],.8):day,line||bar?[9,11,12]:band?[14,20,20]:on?(j<17?[250,246,228]:mix([214,206,180],[116,108,86],(j-13)/29)):[9,13,16]);});
  }
  cell('blocks',0,154,124,30,(u,v,i,j)=>pair([164,166,168].map(c=>c*(i%16<1||j%7<1?.84:.96+.07*hash(i>>4,floor(j/7)+(i>>4)))),[5,5,6]));
  cell('panel',126,154,124,30,(u,v,i,j)=>pair([204,198,190].map(c=>c*(i%31<1||j%15<1?.86:.97+.05*hash(floor(i/31),floor(j/15)+3))),[6,6,6]));
  cell('red',252,154,124,30,(u,v,i,j)=>pair([96,63,61].map(c=>c*(i%21<1||j%15<1?.82:.93+.12*hash(floor(i/21),floor(j/15)))),[4,3,3]));
  cell('frost',378,154,124,30,(u,v,i,j)=>{const bar=i%21<1||j%15<1;return pair(bar?[126,138,136]:mix([178,194,188],[142,160,156],v*.7+.3*hash(floor(i/21),floor(j/15))),bar?[20,24,22]:mix([96,110,100],[60,72,66],v));});
  cell('lobby',0,186,248,32,(u,v,i,j)=>{const a=i%31,post=a<2||j<2||j===13;return pair(post?[92,96,100]:mix([84,102,110],[38,46,52],v),post?[24,24,22]:j<6&&a>8&&a<24?[246,238,212]:mix([184,170,138],[84,74,58],v));});
  cell('fins',250,186,124,32,(u,v,i,j)=>pair(j%5<2?[36,38,42]:i%16<1?[52,54,58]:[22,23,27],[4,4,5]));
  cell('slats',376,186,124,32,(u,v,i,j)=>{const bar=i%31<2;return pair(bar?[112,116,118]:j%6<3?[142,144,142]:[84,88,90],[6,7,7]);});

  // ---- Shinhan Bank: eighteen window bands between a two storey base and a plain crown ----
  {
    const q=at(BANKRING), foot=8.5, S=(BANK-9-foot)/18, top=G+BANK;
    for(let j=0;j<18;j++){const y=G+foot+j*S;wrap(q,y,y+S,band('bank',1,y),12);}
    wrap(q,G+BANK-9,top,()=>'panel',12);
    wrap(inset(q,.8),G,G+foot-1.6,()=>'lobby',24); plain(q,G+foot-1.6,G+foot,'beige'); plain(inset(q,.8),y0,G,'beige');
    each(q,s=>s.cap(0,s.length,G+foot-1.6,0,-.8,uv('joint')));
    each(q,s=>s.cap(0,s.length,top,-.5,0,uv('beige'))); plain([...inset(q,.5)].reverse(),top-1.2,top,'beige'); deck(inset(q,.5),top-1.2);
    detail(()=>{for(let j=0;j<=18;j++)each(q,s=>{const y=G+foot+j*S,L=s.length;if(j<18){s.surface(0,L,y,y+S*.5,.16,uv('beige'));s.cap(0,L,y+S*.5,0,.16,uv('beige'));s.cap(0,L,y,.16,0,uv('joint'));}});});
    const south=facing(BANKRING.map(world),-.45,.89), east=facing(BANKRING.map(world),.89,.45);
    for(const [s,w,K] of [[south,24,.24],[east,9.5,.17]]){const m=s.length/2; s.surface(m-w/2,m+w/2,G+BANK-6.6,G+BANK-4.9,.03,uv('louvre')); sign(s,'신한은행',K,G+BANK-4.1,'name',.3,0,.8);}
    for(let a=2;a<south.length;a+=6)south.surface(a,a+1,G,G+foot-1.6,0,uv('beige'));
    const m=south.length/2; south.extrusion(m-11.5,m+11.5,G+4.4,G+5.3,-.8,4.6,uv('steel'));
    for(let a=-10.6;a<11;a+=5.2)south.extrusion(m+a-.4,m+a+.4,G-1,G+7,3.2,4,uv('stone'));
    south.extrusion(m-11.5,m+11.5,G+6.9,G+7.6,-.8,4.2,uv('beige')); sign(south,'신한은행',.05,G+4.6,'name',4.65,0,.8);
    const p=inset(inset(q,6),2); plain(p,top-1.2,top+2.2,'stone'); deck(p,top+2.2);
  }

  // ---- former Samsung Life building: smoked bands in red granite, rounded corners, a lower round wing with a garden on top ----
  {
    const q=at(LIFERING), foot=8, S=(LIFE-7.5-foot)/23, top=G+LIFE;
    for(let j=0;j<23;j++){const y=G+foot+j*S;wrap(q,y,y+S,band('life',7,y),12);}
    wrap(q,top-7.5,top-3,()=>'fins',12); wrap(q,top-3,top,()=>'red',12,.8); wrap(q,G+4.5,G+foot,()=>'red',12); wrap(q,G,G+4.5,()=>'lobby',24); plain(q,y0,G,'granite');
    each(q,s=>s.cap(0,s.length,top,-.6,0,uv('granite'))); plain([...inset(q,.6)].reverse(),top-1.4,top,'granite'); deck(inset(q,.6),top-1.4);
    { // landing place for helicopters
      const [cx,cz]=world([(-268)-X,540.9-Z]),ring=(r,n=16)=>Array.from({length:n},(_,i)=>{const a=i/n*2*Math.PI;return [cx+r*Math.cos(a),cz+r*Math.sin(a)];});
      const c=turn(ring(10.6)); plain(c,top-1.4,top+.5,'steel'); deck(c,top+.5,'edge');
      detail(()=>{const p=turn(ring(9.6)),r=turn(ring(9));each(p,(s,i)=>face([p[i],p[(i+1)%16],r[(i+1)%16],r[i]].map(([a,b])=>[a,top+.54,b]).reverse(),uv('white')));});
    }
    const low=at(LIFELOW), T=(PODIUM-foot-6.4)/4, L=G+PODIUM;
    for(let j=0;j<4;j++){const y=G+foot+j*T;wrap(low,y,y+T,band('life',3,y),12);}
    wrap(low,L-6.4,L-1.7,()=>'fins',12); wrap(low,L-1.7,L,()=>'red',12,.5); wrap(low,G,G+foot,()=>'red',12); plain(low,y0,G,'granite');
    deck(low,L-.3); plain([...inset(low,.35)].reverse(),L-.3,L,'granite');
    // Garden: planted beds and a glass rail.
    plain(inset(low,.2),L,L+1.1,'mint'); plain([...inset(low,.25)].reverse(),L,L+1.1,'mint');
    detail(()=>{const at2=(x,z,w,d,h)=>{const b=[[x,z],[x+w,z-w*.4],[x+w+d*.4,z-w*.4+d],[x+d*.4,z+d]].map(([a,b])=>world([a-X,b-Z])),c=turn(b);plain(c,L-.3,L+h,'green');deck(c,L+h,'green');};
      at2(-268,567,9,3,.9);at2(-256,570,8,3,1.3);at2(-246,565,7,3.5,.8);at2(-240,560.5,5,3,1.6);});
    // Low pavilion of frosted glass at the corner of the crossing.
    const p=at(PAVILION); wrap(p,G,G+9,()=>'frost',12); plain(p,y0,G,'stone'); deck(p,G+8.4,'mint'); plain([...inset(p,.2)].reverse(),G+8.4,G+9,'mint'); each(p,s=>s.cap(0,s.length,G+9,-.2,0,uv('edge')));
  }

  // ---- Samsung Main Building: thirteen by fifteen bays of deep square windows, twenty-four floors on a two storey hall ----
  {
    const q=at(SAMSUNGRING), foot=8, S=(SAMSUNG-2-foot)/24, top=G+SAMSUNG;
    each(q,(s,i)=>{const L=s.length,n=L<48?13:15,w=L/n;
      for(let j=0;j<24;j+=2)for(let a=0;a<n;a+=4){const e=min(n,a+4),y=G+foot+j*S;put(s,a*w,e*w,y,y+2*S,0,'grid'+floor(hash(a+i*17,j+5)*4),1-(e-a)/4,1);}
      s.surface(0,L,top-2,top,0,uv('white')); s.cap(0,L,top,-.6,0,uv('white'));
      detail(()=>{for(let a=0;a<=n;a++)s.extrusion(max(0,a*w-.42),min(L,a*w+.42),G+foot,top-2,0,.38,uv('white'));
        for(let j=0;j<=24;j++){const y=G+foot+j*S;s.surface(0,L,y-.45,y+.5,.3,uv('white'));s.cap(0,L,y+.5,0,.3,uv('white'));s.cap(0,L,y-.45,.3,0,uv('joint'));}});});
    plain([...inset(q,.6)].reverse(),top-1.4,top,'white'); deck(inset(q,.6),top-1.4);
    const p=at(SAMSUNGTOP), ribs=inset(p,.5); plain(ribs,top-1.4,G+HOUSE-2.4,'white'); plain(p,G+HOUSE-2.4,G+HOUSE,'white'); each(p,s=>{s.cap(0,s.length,G+HOUSE-2.4,0,-.5,uv('joint'));}); deck(p,G+HOUSE,'white');
    each(p,s=>{const n=round(s.length/3.4),w=s.length/n;for(let a=0;a<=n;a++)s.surface(max(0,a*w-.3),min(s.length,a*w+.3),top-1.4,G+HOUSE-2.4,0,uv('stone'));});
    const l=at(SAMSUNGLOW), back=inset(l,1.6); wrap(back,G,G+6,()=>'lobby',24); plain(back,y0,G,'stone'); wrap(l,G+6,G+foot+.6,()=>'blocks',12,.35);
    each(l,s=>{const L=s.length;s.cap(0,L,G+6,0,-1.6,uv('joint'));if(L>12){const n=round(L/4.8);for(let a=0;a<=n;a++)s.extrusion(max(0,a*L/n-.55),min(L,a*L/n+.55),G-1.5,G+6,-1.2,0,uv('stone'));}});
    deck(l,G+foot+.6);
    detail(()=>{const [a,b]=world([-226-X,484.6-Z]);for(let i=0;i<9;i++){const x=a+i*2.3,z=b+i*.7,c=[[x,z],[x+1.9,z+.6],[x+1.6,z+1.6],[x-.3,z+1]];plain(turn(c),G+foot+.6,G+foot+2.4,'edge');deck(turn(c),G+foot+2.4,'white');}});
  }

  // ---- Korea Chamber of Commerce and Industry: glass in four steps, granite posts, a stone tower ----
  {
    const q=at(CHAMBERRING), foot=8, S=4, glass=G+foot+9*S, posts=glass+2*S, top=G+HALL;
    const front=facing(q,.832,.555), [fa,,fb]=front.p(0,0,0), F=q.findIndex(p=>hypot(p[0]-fa,p[1]-fb)<.05);
    const A=12,B=42, R=1.5; // the glass bay over the door stands back, metres from the north end of the front
    for(let j=0;j<11;j++){const y=G+foot+j*S, inner=j>0&&j<7;
      wrap(q,y,y+S,pick('hall',2,y),10.8,1,i=>i===F&&inner);
      if(inner)for(const [a,b,d] of [[0,A,0],[A,B,-R],[B,front.length,0]])for(let l=a;l<b-.02;l+=10.8){const r=min(b,l+10.8);put(front,l,r,y,y+S,d,'hall'+floor(hash(l+3,j)*4),0,(r-l)/10.8);}}
    front.end(A,G+foot+S,G+foot+7*S,0,-R,uv('steel')); front.end(B,G+foot+S,G+foot+7*S,-R,0,uv('steel')); front.cap(A,B,G+foot+7*S,0,-R,uv('steel')); front.cap(A,B,G+foot+S,-R,0,uv('edge'));
    // Granite posts in front of the two upper floors and the screen over them.
    wrap(q,posts,top-.6,()=>'slats',12,.8);
    each(q,s=>{const L=s.length;s.extrusion(0,L,top-.6,top,-.5,.5,uv('stone'));s.extrusion(0,L,posts-.3,posts+.1,0,.45,uv('edge'));
      if(L>8){const n=round(L/4.4);for(let a=0;a<=n;a++){const l=max(0,a*L/n-.38),r=min(L,a*L/n+.38);s.extrusion(l,r,glass,top-.6,0,.4,uv('stone'));}}});
    detail(()=>{for(let j=0;j<=9;j++)each(q,(s,i)=>{const y=G+foot+j*S,L=s.length;if(L<4)return;for(const [a,b,d] of i===F&&j>0&&j<7?[[0,A,0],[A,B,-R],[B,L,0]]:[[0,L,0]])for(const e of [-.05,-1.25]){if(j===0&&e<-1)continue;s.surface(a,b,y+e-.07,y+e+.07,d+.22,uv('edge'));s.cap(a,b,y+e+.07,d,d+.22,uv('edge'));}});});
    deck(q,top-1.2); plain([...inset(q,.5)].reverse(),top-1.2,top,'slats');
    // Open ground floor behind round-cornered posts, and the long canopy on the side of the gate.
    const back=inset(q,2.6); wrap(back,G,G+foot,()=>'lobby',24); plain(back,y0,G,'stone'); each(q,s=>{const L=s.length;s.cap(0,L,G+foot,0,-2.7,uv('joint'));if(L>8){const n=round(L/8.8);for(let a=0;a<=n;a++)s.extrusion(max(0,a*L/n-.55),min(L,a*L/n+.55),G-2,G+foot,-1.1,0,uv('stone'));}});
    front.extrusion(A-3,B+3,G+foot-1.6,G+foot-.2,0,6.4,uv('mint'),uv('steel'),uv('edge'));
    detail(()=>{for(let a=A-1;a<B+2;a+=3.2)front.extrusion(a,a+1.7,G+foot-.2,G+foot-.1,.6,5.8,uv('mint'));});
    for(const a of [A,A+14,B-1])front.extrusion(a,a+1,G-1.5,G+foot-1.6,4.6,5.6,uv('stone'));
    // Second step: three floors of clear glass with trees on its edge.
    const step=at(STEP), y1=top-1.2, y2=y1+13.2;
    for(let j=0;j<3;j++)wrap(step,y1+1.2+j*S,y1+1.2+(j+1)*S,pick('hall',9,y1+j*S),10.8); plain(step,y1,y1+1.2,'edge'); deck(step,y2); plain(inset(step,.15),y2,y2+1,'mint'); plain([...inset(step,.2)].reverse(),y2,y2+1,'mint');
    const fs=facing(step,.832,.555);
    detail(()=>{for(const [a,r,h] of [[2,1.7,2.6],[5.6,2.3,3.4],[10,1.3,2.4],[13.5,1.1,2.8],[17,1.2,2.5]]){const ring=(R,y)=>Array.from({length:7},(_,i)=>{const t=i/7*2*Math.PI,[x,,z]=fs.p(a,0,-2);return [x+R*Math.cos(t),y,z+R*Math.sin(t)];}),b=ring(r*.6,y2+.5),m=ring(r,y2+h*.5),t=ring(r*.35,y2+h);
      for(let i=0;i<7;i++){const n=(i+1)%7;face([b[n],b[i],m[i],m[n]].reverse(),uv('green'));face([m[n],m[i],t[i],t[n]].reverse(),uv('green'));} deck(t.map(([x,,z])=>[x,z]),y2+h,'green');}});
    // Third step: one glass floor and a slatted screen behind posts.
    const belt=at(BELT), y3=y2+S, y4=y3+6.6;
    wrap(belt,y2,y3,pick('hall',5,y2),10.8); wrap(belt,y3,y4-.5,()=>'slats',12); deck(belt,y4-1);
    each(belt,s=>{const L=s.length;s.extrusion(0,L,y4-.5,y4,-.4,.4,uv('stone'));if(L>6){const n=round(L/4);for(let a=0;a<=n;a++)s.extrusion(max(0,a*L/n-.32),min(L,a*L/n+.32),y2,y4-.5,0,.35,uv('stone'));}});
    // Stone tower: two rows of windows and tall slots under the edge.
    const shaft=at(SHAFT), y5=G+CHAMBER; wrap(shaft,y4-1,y5,()=>'blocks',14,1); deck(inset(shaft,.4),y5-.8); plain([...inset(shaft,.4)].reverse(),y5-.8,y5,'stone'); each(shaft,s=>s.cap(0,s.length,y5,-.4,0,uv('stone')));
    each(shaft,s=>{const L=s.length,n=floor(L/3.6);if(n<1)return;for(let a=0;a<n;a++){const m=L/2+(a-(n-1)/2)*3.4;for(const [y,h] of [[y4+.6,2.4],[y4+5,2.8],[y4+10,y5-y4-12.5]])put(s,m-.95,m+.95,y,y+h,.04,h>3.5?'fins':'hall'+(a%4),.02,.24,h>3.5?0:.02,h>3.5?1:.66);}});
    sign(front,'대한상공회의소',.135,G+foot+9*S-2.9,'name',.35,front.length/2-14.2,.8); sign(front,'KCCI',.15,G+foot+9*S-2.95,'blue',.35,front.length/2-26.6,1.2);
  }

  const asset=await pack(k,png);
  const solid=[[BANKRING,BANK-1.2],[LIFERING,LIFE-1.4],[LIFELOW,PODIUM-.3],[PAVILION,8.4],[SAMSUNGRING,SAMSUNG-1.4],[SAMSUNGTOP,HOUSE],[SAMSUNGLOW,8.6],[CHAMBERRING,HALL-1.2],[STEP,HALL+12],[BELT,HALL+21.6],[SHAFT,CHAMBER-.8]];
  return {asset,coll:solid.map(([q,h])=>({pts:q,low:-6,h:+(G+h).toFixed(2)}))};
}
