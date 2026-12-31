// Regenerate with node scripts/patches/exterior-finishes.mjs after editing.
// Use the existing standard material, its vertex colours and one otherwise
// unused sampler. The signs remain separate from the glass.

import { localReflection } from './street-facades.mjs';

export function applyShopRooms({ shop, ui }) {
  const glsl = text => text.trim().replace(/^ +/gm, '');
  if (!['shop_rough', 'shop_rooms_albedo'].includes(ui.pbr[2])) throw Error('Shop texture slot changed');
  ui.pbr[2] = 'shop_rooms_albedo';
  ui.hk.find(h => h[0] === 'shop')[1] = 'shop-rooms-v7-stair';

  // Remove the old dormant pseudo-letter program. The real sign atlas owns all text.
  shop[0][1] = shop[0][1].split('float shSeg(')[0].split('float shStrip(')[0].trimEnd() + '\n' + glsl(`
  float shStrip(float d,float radius,float aa){
    return (1.-S(max(0.,radius-aa),radius+aa,abs(d)))*min(1.,radius/aa);
  }
  uniform sampler2D uBlock;
  uniform float uWet;
  ${localReflection}
  `);

  // Derivatives always run across an entire pixel quad. Bound the mip footprint
  // before applying the wrapped UVs. The 6 px repeated border guards every cell.
  // Red carries either the legacy starting bay or the exact shop states
  // read from the vertex. Green and blue still carry the two 20-bit words.
  // Conventional positive tints remain usable until signage arrives.
  // Approximate a shallow reveal with the existing frame and glass masks.
  // A parallax warp that vanishes at the borders avoids stretching a strip
  // of wall at oblique angles. Keep its slope positive and adjust the mip
  // footprint before the atlas lookup. Reflections use the opposite ray
  // and continue across adjacent panes in both winding orders.
  shop[1][1] = glsl(`
  vec3 shFc=vec3(.042,.048,.058),shAccC=vec3(.68,.46,.16),shRoom=vec3(0.);
    float shLip=0.,shRef=0.,shLamp=0.,shFilm=0.,shWell=0.;
  vec3 shStreet=vec3(0.);
  float shAcc=0.,shPan=0.,shFrm=0.,shLtP=0.,shLedOn=1.,shSv=.5,shLvN=0.,shOcc=1.,shG=0.,shF=0.,shK=0.,shTemp=.5;
  #ifdef USE_MAP
  {
    vec2 su=fract(vMapUv);
    ivec4 shCl=t45Cell(vMapUv);
    vec2 dU=dFdx(vMapUv),dV=dFdy(vMapUv),fw=abs(dU)+abs(dV);
    shOcc=r11Lit(shCl.x,shCl.y,shCl.z,2);
    float h1=t45Sample(shCl.x,shCl.y,7),h3=t45Sample(shCl.x,shCl.y,13);
    float h5=t45Sample(shCl.x,shCl.y,19),h8=t45Sample(shCl.x,shCl.y,31);
    int kind=0;
    #ifdef USE_COLOR
    if(vShopState!=0||vColor.r<-.5){
    int k=shCl.y-(vShopState!=0?((vShopState>>20)&1023):-int(round(vColor.r))-1);
    if(k>=0&&k<10)kind=(int(round(k<5?vColor.g:vColor.b))>>((k%5)*4))&15;
    }
    #endif
    // 15: a real shop whose trade has no picture. It keeps its own front, so no entrance is put there.
    int signed15=kind==15?1:0;
    if(signed15==1)kind=0;
    // Convenience stores (14) look like small supermarkets (3), but hardly ever close.
    bool allNight=kind==14;
    if(allNight){kind=3;shOcc=1.;}
    int shTradeNow=shTrade(shCl.y);
    if(shTradeNow!=0)shOcc=shTradeNow==2?1.:0.;
    // Tenant unknown: a rough mix of what Seoul street floors hold (estimate: food and cafes,
    // shops, clinics and offices, then lobbies), not one lobby repeated down the street.
    // Step through the list along the wall, so shops next to each other never match.
    float hR=fract(t45Sample(shCl.x,-23,37)+float(shCl.y)*.618034);
    // A lobby has no shop board: only a plain stone band above its glass.
    float lobby=kind==0&&hR>=.72?1.:0.;
    // Most of those bays are the way up to the other floors: a doorway with stairs in it (estimate). Same rule as stairOf
    // in public/props-ext/shop-frames.js. Low walls belong to one storey houses, which need no stairs.
    float tall=length(vec2(dFdx(vShL.y),dFdy(vShL.y)))/max(.000001,length(vec2(dU.y,dV.y)));
    float stair=lobby>.5&&hR>=.80&&tall>4.1&&signed15==0?1.:0.;
    if(signed15==1)lobby=0.;
    shTemp=h8;
    float bayW=clamp(vShN.y*500.,1.2,40.);
    float fwX=max(.001,fw.x*bayW),fwY=max(.001,fw.y*4.2),fwM=max(fwX,fwY);
    vec3 sN0=normalize(vec3(vShN.x,0.,vShN.z)),sR0=vec3(sN0.z,0.,-sN0.x);
    float uDir=dot(dFdx(vShL),sR0)*dU.x+dot(dFdy(vShL),sR0)*dV.x;
    float x=uDir>0.?su.x:1.-su.x,px=x*bayW,y=su.y*4.2;
    float edge=min(px,bayW-px);
    float py=y-3.066,py0=.155,py1=.995;
    float padX=max(.12,bayW*.026),dEx=edge-padX,dEy=min(py-py0,py1-py);
    shPan=S(-fwM,fwM,min(dEx,dEy));
    shFrm=clamp(S(-fwM,fwM,min(dEx+.05,dEy+.045))-shPan,0.,1.);
    shPan*=1.-lobby;shFrm*=1.-lobby;
    shF=S(.71,.745,su.y);
    shSv=clamp((py-py0)/.84,0.,1.);
    vec3 bc=h5<.18?vec3(.042,.048,.058):h5<.33?vec3(.095,.058,.036):h5<.48?vec3(.032,.058,.102):h5<.61?vec3(.034,.082,.060):h5<.72?vec3(.125,.048,.040):h5<.81?vec3(.068,.080,.060):h5<.88?vec3(.115,.090,.064):vec3(.60,.57,.505);
    shLtP=step(.88,h5);
    bc*=.90+.20*fract(h5*19.3);
    shAccC=h8<.30?vec3(.70,.48,.18):h8<.56?vec3(.26,.46,.68):h8<.78?vec3(.10,.52,.34):vec3(.62,.28,.18);
    float lvPh=(py-py0)*126.,lvAa=1.-S(.28,1.05,fwY*126.);
    float louver=1.+(sin(lvPh)*.062-.018*S(.65,1.,sin(lvPh)))*lvAa;
    float vSeam=1.-.15*(1.-S(0.,.012+fwX,abs(fract(px/1.5)-.5)*1.5))*lvAa;
    float inShd=(1.-.28*S(.90,py1,py))*(.86+.14*S(0.,.05,min(dEx,dEy)))*(.90+.14*shSv);
    vec3 frmC=vec3(.028,.032,.038)*(.86+.26*S(py0-.045,py1+.045,py));
    vec3 surC=mix(vec3(.052,.056,.062),bc*.55,.25)*(1.-.55*step(edge,.024));
    if(lobby>.5){
    // Clad band over a lobby: stone or metal panels about 1.3 m wide with open joints, a drip edge
    // and rain streaks from the top. One finish per building (estimate).
    float hB=t45Sample(shCl.x,-29,41),cols=max(1.,floor(bayW/1.35+.5)),pw=bayW/cols;
    vec2 pc=vec2(px/pw,(y-3.)/.6);
    vec2 pj=(.5-abs(fract(pc)-.5))*vec2(pw,.6);
    if(hB>.6)pj.y=.3;
    float jt=max(shStrip(pj.x,.007,fwX),shStrip(pj.y,.007,fwY));
    float lit=max(shStrip(pj.x-.016,.005,fwX),shStrip(pj.y-.016,.005,fwY));
    vec3 clad=hB<.34?vec3(.33,.31,.275):hB<.6?vec3(.155,.15,.146):hB<.82?vec3(.27,.28,.285):vec3(.115,.122,.13);
    clad*=.93+.14*t45Sample(shCl.x,shCl.y*8+int(pc.x),hB>.6?53:53+int(floor(pc.y)));
    float run=mix(.45,trH(vec2(floor(px*11.),h1)),1.-S(.02,.07,fwX))*S(3.25,4.15,y);
    clad*=1.-.15*run-.08*(1.-S(3.,3.12,y));
    surC=clad*(1.-.62*jt+.16*lit)*(1.+.22*shStrip(y-3.03,.016,fwY));
    }
    shFc=mix(mix(surC,frmC,shFrm),bc*louver*vSeam*inShd,shPan);
    shAcc=step(.36,h8)*shPan*S(-fwX,fwX,dEx-.20)*shStrip(py-.238,.013,fwY);
    shFc=mix(shFc,shAccC*(.78+.22*shSv),shAcc*.85);
    { // years over the shops: dust that bleaches the paint, runs from the cap, dirt along the foot (estimate)
    float a=px*7.+h5*91.,b=px*31.+h5*47.,ra=mix(trH(vec2(floor(a),h8)),trH(vec2(floor(a)+1.,h8)),fract(a)),rb=mix(trH(vec2(floor(b),h8)),trH(vec2(floor(b)+1.,h8)),fract(b));
    float down=1.-shSv,wear=.35+.65*fract(h5*53.7),pale=S(.10,.34,dot(shFc,vec3(.3,.59,.11)));
    rb=mix(rb,.5,S(.01,.04,fwX));
    float dirt=S(.40,.92,ra*.65+rb*.5)*(1.-S(.15+.8*ra,.45+.85*ra,down));
    dirt=(.12+mix(.24,.42,pale)*dirt+.26*(1.-S(0.,.12,py-py0))*(.4+rb))*wear;
    shFc=mix(shFc,mix(shFc*1.6+vec3(.026,.025,.022),vec3(.175,.163,.14),pale),shPan*min(dirt,.75));
    }
    shLvN=shPan*cos(lvPh)*.26*lvAa;

    float h7=t45Sample(shCl.x,shCl.y,29);
    // Open late: about one shop in twenty stays shut in the evening, one in five towards
    // midnight (estimate). uWindowRates.w falls from .93 at 20:00 to .78 at 23:00.
    float shut=mix(.22,.05,S(.80,.92,uWindowRates.w));
    float closed=allNight?0.:uNight>.85?max(1.-shOcc,step(h7,shut)):step(h7,.05);
    if(shTradeNow!=0)closed=1.-shOcc;
    shLedOn=1.-closed*.96;
    vec3 eye=normalize(cameraPosition-vShW);
    float nz=clamp(dot(sN0,eye),0.,1.),face=1.-nz;
    float fresnel=.044+.956*face*face*face*face;
    float eyeX=dot(eye,sR0);
    float left=mod(floor(vMapUv.x),2.);
    float doorX=mix(bayW-1.275,.325,left);
    float door=step(doorX,px)*step(px,doorX+.95);
    float skirt=mix(.295,.026,door);
    shK=1.-S(skirt-.014,skirt+.014,y);
    // Stair bay: gd = distance from the edge on the side of the door, wellW and wellH = its opening, wallTo = end of the solid wall.
    float gd=mix(bayW-px,px,left),leaf=step(t45Sample(shCl.x,shCl.y,97),.45);
    float wellW=mix(1.3,.95,leaf),wellH=mix(2.42,2.12,leaf),wallTo=bayW<3.8?bayW+1.:2.4;
    if(stair>.5)hR=fract(hR+(left*2.-1.)*(uDir>0.?1.:-1.)*.618034);
    float post=shStrip(abs(px-doorX-.475)-.455,.020,fwX);
    float split=(1.-stair)*step(3.65,bayW)*shStrip(px-(bayW-1.05)*.5-left*1.05,.024,fwX);
    float transom=shStrip(y-mix(2.355,2.09,door),.03,fwY);
    float frame=max(max(post,split),transom);
    float handle=shStrip(px-doorX-.132,.0135,fwX)*S(.74,.76,y)*(1.-S(1.42,1.44,y));
    float baseRail=shStrip(y-skirt-.024,.026,fwY);
    frame=max(max(frame,handle),baseRail);
    frame=max(frame,stair*shStrip(gd-wallTo-.024,.024,fwX));
    float inside=S(.203,.243,edge);
    shG=(1.-shF)*(1.-shK)*(1.-frame)*inside*(1.-stair*step(gd,wallTo));
    vec3 metal=mix(vec3(.046,.053,.058),vec3(.26,.25,.233),step(.61,h8));
    vec3 gc=metal*(.71+.37*S(.13,2.9,y));
    gc+=vec3(.31,.326,.34)*(handle*1.46+.37*(transom+baseRail)+.22*post);
    vec3 ledge=mix(vec3(.24,.234,.217),vec3(.44,.416,.368),h1);
    if(closed>.5&&su.y<.71){
      // Roller shutter: curved slats 8 cm high, side rails, bottom bar with a lock, the housing above,
      // splashed dirt near the ground and now and then taped notices (estimate).
      float q=fract(y*12.5),wave=1.-S(.3,.9,fwY*12.5);
      float slat=.80+wave*(.17*sin(q*3.1416)-.08)-.42*shStrip((.5-abs(q-.5))*.08,.005,fwY);
      vec3 coatC=h1<.46?vec3(.33,.34,.35):h1<.74?vec3(.39,.365,.31):h1<.9?vec3(.17,.20,.215):vec3(.13,.19,.17);
      coatC*=.92+.16*fract(h7*23.);
      gc=coatC*slat*(1.-.30*(1.-S(.05,.75,y+.25*trH(vec2(floor(px*9.),h7)))));
      float barB=1.-S(-fwY,fwY,y-.13);
      gc=mix(gc,coatC*.62,barB);
      gc=mix(gc,vec3(.035),S(-fwX,fwX,.075-abs(px-bayW*.5))*S(-fwY,fwY,.022-abs(y-.085)));
      float cw=.34,cx=(px-bayW*.5)/cw,cy=floor(cx),hn=t45Sample(shCl.x,shCl.y,61+int(cy));
      vec2 nq=vec2((fract(cx)-.5)*cw,y-1.42-.3*(hn-.5));
      float note=step(abs(cy+.5),2.)*step(hn,.42)*S(-fwX,fwX,.105-abs(nq.x))*S(-fwY,fwY,.148-abs(nq.y));
      vec3 noteC=hn<.12?vec3(.62,.50,.14):hn<.2?vec3(.55,.17,.13):vec3(.58,.57,.53);
      gc=mix(gc,noteC*(1.-.55*shStrip(fract(nq.y*24.)/24.-.02,.008,fwY)*step(abs(nq.x),.08)),note);
      float rail=S(-fwX,fwX,.335-edge),box=S(-fwY,fwY,y-2.62);
      gc*=1.-.45*(1.-rail)*shStrip(edge-.345,.012,fwX);
      gc=mix(gc,coatC*.74*(1.-.4*shStrip(edge-.275,.012,fwX)),rail);
      gc*=1.-.5*(1.-box)*S(2.36,2.62,y);
      gc=mix(gc,coatC*(.86+.2*S(2.62,2.95,y))*(1.-.5*shStrip(y-2.95,.012,fwY)),box);
      shG=0.;shK=1.;
    }else if(shG>.001){
      vec2 slope=vec2(eyeX,eye.y)/max(.54,nz);
      float id=kind>0?float(kind-1):hR<.17?8.:hR<.29?0.:hR<.39?9.:hR<.45?2.:hR<.51?6.:hR<.55?4.:hR<.60?7.:hR<.65?10.:hR<.69?11.:hR<.72?5.:hR<.84?13.:14.;
      // A sign shows a room of its own trade, two by turns along the wall so that neighbours of one trade differ (estimate):
      // places to eat tables or grill, clinics and banks desk or sofas, offices desk or work tables.
      // 15, a trade without a picture, shows a bright front desk or waiting room and never the goods of another trade.
      int turn=shCl.y&1;
      if(kind==9)id=turn==1?1.:8.;
      else if(kind==8||signed15==1)id=turn==1?13.:7.;
      else if(kind==11)id=turn==1?10.:7.;
      float fade=1.-S(.055,.18,max(fw.x,fw.y));
      float gain=.69+.37*h1;
      vec3 room=mix(vec3(.145,.118,.087),vec3(.226,.207,.174),h8);
      #ifdef USE_ROUGHNESSMAP
      if(fade>.001){
        vec2 cell=vec2(mod(id,3.),4.-floor(id/3.));
        // A recessed, finite shop bay. The nearest side, floor or ceiling
        // can occlude the atlas on the back wall. Reuse its padded footprint.
        float depth=0.,side=0.,floorHit=0.,ceiling=0.;
        vec2 hit=vec2(px,y);
        float nearShop=uTrace>1.5?1.-S(.036,.115,fwM):0.;
        if(nearShop>.001){
          float back=clamp(bayW*.43,1.25,2.48);
          vec2 size=vec2(bayW,3.08);
          vec2 travel=mix(size-hit,hit,step(vec2(0.),slope))/max(abs(slope),vec2(.001));
          depth=max(0.,min(back,min(travel.x,travel.y)));
          hit-=depth*slope;
          float wallHit=1.-S(back-.14,back,depth);
          side=wallHit*(1.-S(-.08,.08,travel.x-travel.y));
          floorHit=(wallHit-side)*step(0.,slope.y);
          ceiling=wallHit-side-floorHit;
        }
        vec2 par=clamp(slope*vec2(.65/bayW,.24),vec2(-.18,-.12),vec2(.18,.12));
        vec2 span=vec2(.751+.116*h1,.848+.056*h5);
        vec2 local=clamp((vec2(x,(su.y-.074)/.636)-.5)*span+.5,0.,1.);
        span*=1.+par*4.*(2.*local-1.);
        local-=par*4.*local*(1.-local);
        vec2 rear=clamp(hit/vec2(bayW,3.08),vec2(.035),vec2(.965));
        local=mix(local,rear,nearShop*.84);
        span=mix(span,vec2(1.,.88),nearShop);
        if(left>.5)local.x=1.-local.x;
        vec2 dim=vec2(864.,800.);
        vec2 uv=(cell*vec2(288.,160.)+6.5+local*vec2(275.,147.))/dim;
        vec2 scale=vec2(275.,147./.636)*span/dim;
        vec2 limit=vec2(5.)/dim;
        vec3 sampleCol=textureGrad(roughnessMap,uv,clamp(dU*scale,-limit,limit),clamp(dV*scale,-limit,limit)).rgb;
        if(nearShop>.001){
          float wallBase=1.-S(.09,.13,hit.y);
          vec3 plaster=mix(vec3(.127,.12,.116),vec3(.32,.29,.25),h8);
          vec2 joint=abs(fract(vec2(hit.x,depth)/.6+.5)-.5)*.6;
          float grout=(1.-S(.003,.01+fwM,min(joint.x,joint.y)))*min(1.,.012/fwM);
          // By day the light comes in from the street: bright on the floor behind the glass, dim at the back.
          float day=1.-uNight;
          vec3 tiles=plaster*(.46-.22*grout+.19*S(0.,1.,depth))*(1.+day*(2.4-2.1*S(.1,1.7,depth)));
          // Door mat inside, ribbed rubber in a flat rim (estimate).
          vec2 matQ=vec2(.43-abs(hit.x-doorX-.475),.27-abs(depth-.36));
          float matIn=S(-fwM,fwM,min(matQ.x,matQ.y))*(1.-stair);
          tiles=mix(tiles,vec3(.030,.031,.033)*(1.+day)*(1.+.55*sin(hit.x*200.)*(1.-S(.006,.016,fwM))*step(.03,min(matQ.x,matQ.y))),matIn);
          float rail=shStrip(depth-.19,.024,fwM);
          vec3 lining=plaster*(.58+.34*S(.08,2.7,hit.y))*(1.-.71*wallBase-.29*rail);
          float strip=shStrip(depth-.88,.065,fwM)*S(.18,.34,min(hit.x,bayW-hit.x));
          vec3 lid=plaster*.69+vec3(1.,.87,.69)*strip*(.19+shOcc);
          float shade=.66+.34*S(.0,.36,depth)-.24*day*S(.5,2.3,depth);
          vec3 interior=sampleCol*(1.-side-floorHit-ceiling)+side*lining+tiles*floorHit+lid*ceiling;
          sampleCol=mix(sampleCol,interior*shade,nearShop);
        }
        // The same room picture a few doors down gets other paint and lamps.
        sampleCol*=mix(vec3(.80,.93,1.06),vec3(1.16,1.,.82),fract(h5*7.31+h8));
        room=mix(room,sampleCol,fade);
      }
      #endif
      float recess=px-slope.x*.17;
      float jamb=S(.19,.52,min(recess,bayW-recess));
      float rim=S(.2,.55,edge)*S(.22,.57,y)*(1.-.48*S(2.09,3.09,y));
      float coat=shStrip(y-1.101,.045,fwY);
      float frost=id>12.5&&signed15==0?step(.52,h1)*S(-fwY,fwY,1.56-y)*(1.-shStrip(y-1.47,.012,fwY))*(1.-shStrip(y-1.41,.006,fwY))*.62:0.;
      // Stuck to the inside of the big pane, clear of door and post: a coloured vinyl band along the bottom
      // and a row of A2 sheets, each a head line, a picture and small print too fine to read (estimate).
      float hV=t45Sample(shCl.x,shCl.y,43),near=1.-S(.05,.11,fwM);
      float gx=mix(px,bayW-px,left),pv=0.;
      vec3 pvC=vec3(0.);
      if(id<12.5&&near>.001){
    float big=S(-fwX,fwX,bayW-mix(1.33,2.47,stair)-gx);
      vec3 ink=h8<.3?vec3(.25,.065,.05):h8<.56?vec3(.05,.10,.19):h8<.78?vec3(.055,.14,.095):vec3(.33,.215,.07);
      float hW=fract(hV*7.13);
      if(hW<.36){
      // two in three are frosted film, the rest a plain colour
      float ice=step(.12,hW);
      pv=big*S(-fwY,fwY,.62+.35*ice*step(.24,hW)-y)*mix(1.,.72,ice);
      pvC=mix(ink,vec3(.33,.35,.355),ice);
      }
      float stop=bayW<3.65?bayW-1.4:(bayW-1.05)*.5-.06;
      // Convenience stores (kind 3) cover the glass with deal posters (1+1, 2+1): a full row of bright sheets, each with a round deal sticker.
      float conv=kind==3?1.:0.;
      if(conv>.5)stop=bayW-1.4;
      float cells=conv>.5?floor((stop-.29)/.47):min(floor(1.+hV*7.),floor((stop-.29)/.47)),c=floor((gx-.29)/.47);
      if((hV<.38||conv>.5)&&c>=0.&&c<cells){
      float hs=t45Sample(shCl.x,shCl.y*4+int(c),47);
      vec2 q=vec2(gx-.29-(c+.5)*.47,y-1.34-.03*(hs-.5));
      float sheet=S(-fwX,fwX,.205-abs(q.x))*S(-fwY,fwY,.292-abs(q.y));
      vec3 head=hs<.35?ink:hs<.6?vec3(.50,.36,.06):hs<.8?vec3(.30,.08,.06):vec3(.07,.08,.09);
      if(conv>.5)head=hs<.3?vec3(.62,.48,.03):hs<.55?vec3(.52,.05,.04):hs<.78?vec3(.27,.07,.36):vec3(.03,.13,.40);
      vec3 paper=mix(vec3(.60,.585,.54),head,S(-fwY,fwY,q.y-.18));
      // Places with food show dishes, one large or a small grid. Others show one plain picture in two tones.
      float eats=id<2.5||abs(id-8.)<.5||abs(id-11.)<.5?1.:0.;
      vec2 im=vec2(q.x/.35+.5,(q.y+.08)/.23),gn=hs<.3||eats<.5?vec2(1.):hs<.65?vec2(2.):vec2(3.,2.);
      vec2 gi=clamp(floor(im*gn),vec2(0.),gn-1.),gp=(im*gn-gi-.5)*vec2(.35,.23)/gn;
      float hp=t45Sample(shCl.x+int(c),shCl.y*7+int(gi.x),71+int(gi.y));
      vec2 hf=vec2(.165,.105)/gn-abs(gp);
      float img=S(-fwM,fwM,min(hf.x,hf.y)),rad=.082/max(gn.x,gn.y);
      float dish=eats*(1.-S(rad-.012-fwM,rad+.012+fwM,length((gp-vec2(.02,.012)*(hp-.5))*vec2(.8,1.15))));
      vec3 food=mix(vec3(.40,.24,.11),mix(vec3(.17,.20,.07),vec3(.45,.40,.31),hp),fract(hp*5.7));
      paper=mix(paper,mix(mix(mix(head*.7,vec3(.36,.37,.35),S(-.11,.10,gp.y+gp.x*(hp-.5))),vec3(.13,.105,.085)*(.6+hp),eats),food*(.8+.5*S(-rad,rad,gp.y)),dish),img);
      paper=mix(paper,vec3(.62,.60,.55),.8*shStrip(q.y-.236,.02,fwY)*S(-fwX,fwX,.05+.1*hs-abs(q.x)));
      paper*=1.-.5*shStrip((fract((q.y+.27)*22.)-.5)/22.,.007,fwY)*step(q.y,-.11)*S(-fwX,fwX,.16-abs(q.x));
      if(conv>.5){
      paper=mix(paper,head*1.15,.55*S(-fwY,fwY,.1-q.y));
      float bd=length(q-vec2(.07*(hs<.5?1.:-1.),-.04));
      paper=mix(paper,vec3(.56,.05,.04),1.-S(.105-fwM,.105+fwM,bd));
      paper=mix(paper,vec3(.74,.64,.08),1.-S(.085-fwM,.085+fwM,bd));
      paper=mix(paper,vec3(.56,.05,.04),(1.-S(.085-fwM,.085+fwM,bd))*shStrip(q.y+.04,.014,fwY)*step(abs(q.x-.07*(hs<.5?1.:-1.)),.05));
      }
      pvC=mix(pvC,paper,sheet);pv=max(pv,sheet);
      }
      pv*=near;
      }
      float stripe=max(step(.66,h3)*coat*.46,door*shStrip(y-1.125,.019,fwY)*.5);
      // Paint and lamps differ from shop to shop, also between two of the same trade.
      vec3 tint=mix(vec3(1.06,.97,.86),vec3(.86,.96,1.04),h5)*(.84+.3*h3);
      shRoom=room*tint*gain*(.54+.46*rim)*(1.-fresnel*.85)*(1.-stripe-frost);
      shLamp=S(.27,.85,dot(room,vec3(.3,.59,.11)))*S(1.46,2.38,y)*(1.-S(.055,.18,fwM));
      float floorLight=S(skirt+.04,skirt+.86,y);
      shRoom*=mix(1.,(.44+.56*jamb)*(.47+.53*floorLight)*(1.-.68*S(2.34,3.04,y)),1.-S(.06,.16,fwM));
      vec2 ray=vec2(px+(uDir>0.?bayW:-bayW)*float(shCl.y),y)-slope*4.6;
      float skyline=clamp(.29-eye.y*.8,.06,.72);
      float seam=1.-S(.024,.104+fw.x,abs(fract(ray.x*.69)-.5));
      float sky=S(.138,.31,-eye.y+.19*(1.-S(.27,.43,abs(fract(ray.x*.21)-.5))));
      shRef=shG*(1.-S(.03,.12,fwM))*(.36+.64*face)*(sky*.09+seam*.045+
        (1.-S(.10,.62,abs(ray.y-1.06)))*(.025+.19*seam));
      vec3 reflection=uSkyTint*(skyline*.38+.26*sky+.072*seam)*(1.-.8*uNight);
      vec3 pane=shRoom*mix(.39,.09,uNight)+reflection*(.26+fresnel*.74+.09*door);
      if(uTrace>1.5&&fwM<.15){
        float fadeGlass=1.-S(.045,.15,fwM);
        float sediment=1.-S(.018,.19,y-skirt);
        float streak=trH(vec2(floor(px*14.),h8))*(1.-S(.015,.057,fwX));
        shFilm=clamp(.51*sediment+(.2+.46*uWet)*streak*S(1.2,3.,y),0.,1.)*fadeGlass;
        float grazing=S(.09,.85,face);
        // Daylight outside is far stronger than the lamps inside: the street shows more in the glass by day.
        float outside=(.27+.61*grazing+.17*(1.-uNight))*(1.-.54*frost-.39*shFilm);
        // Every pane sits a little differently in its silicone bed, so the picture in the glass breaks from pane to pane.
        float mid=(bayW-1.05)*.5+left*1.05;
        float pn=door>.5?2.:bayW>=3.65&&px>mid?1.:0.;
        if(y>mix(2.355,2.09,door))pn+=3.;
        vec2 lean=vec2(trH(vec2(pn+3.,h1*31.)),trH(vec2(pn+9.,h8*37.)))-.5;
        vec3 n=normalize(sN0+sR0*((x-.5)*.014+lean.x*.034)+vec3(0.,lean.y*.022,0.));
        shStreet=streetReflection(uBlock,vec3(0.),vShW,n,fadeGlass)*outside;
        shRoom*=(1.-.48*grazing*fadeGlass)*(1.-.3*(1.-uNight)*fadeGlass);
        pane*=1.-.32*grazing*fadeGlass;
        pane+=vec3(.043,.037,.031)*shFilm;
      }
      pane=mix(pane,vec3(.285,.315,.326),stripe+frost*.58);
      // Paper hides the room and keeps the reflection of the glass in front of it. At night it glows a little.
      pane=mix(pane,pvC*(.82-.3*uNight),pv);
      shRoom=mix(shRoom,pvC*.2,pv);
      gc=mix(gc,pane,shG);
    }
    if(inside<1.&&su.y<.725){
      vec3 stone=ledge*(.95+.1*trH(floor(vec2(su.x*2.,su.y*7.))+h1*5.));
      stone*=1.-.27*shStrip((fract(su.y*7.)-.5)*.6,.009,fwY);
      gc=mix(stone,gc,inside);
      shK=max(shK,1.-inside);
    }
    if(closed<.5){
      gc=mix(gc,ledge*.44,shK*inside);
      if(shOcc>.5&&uNight>.24&&shF<1.){
        float sill=1.-S(.0,.13,abs(y-skirt-.014));
        shLip=(1.-shF)*inside*(1.-S(.034,.15,fwM))*
          (.064*sill+.095*baseRail+.114*handle+.047*post+.041*transom);
      }
    }
    if(stair>.5&&gd<wallTo&&shF<1.){
    // Common entrance of a shop building: the clad wall comes down to the ground around a doorway. Inside, one bright landing and
    // a straight flight going up, found by one ray against the steps, side walls and sloping ceiling. Sizes and colours are estimates.
    float bx=gd-.325-wellW-.41,by=y-1.67;
    vec3 wallC=surC*(1.-.16*(1.-S(.0,.5,y)));
    if(max(abs(bx)-.25,abs(by)-.35)<.0){
    // Floor board: numbers and strokes only, no tenant names.
    float dark=step(h5,.55);
    vec3 ink=mix(vec3(.045,.06,.09),vec3(.52,.52,.49),dark),sheet=mix(vec3(.55,.545,.52),vec3(.028,.036,.05),dark);
    float bxv=(left*2.-1.)*bx,ry=(by+.30)/.18,ri=floor(ry),n=ri+1.;
    vec2 q=vec2(bxv+.175,(fract(ry)-.5)*.18);
    float on=step(0.,ri)*step(ri,2.),up=step(0.,q.y),st=.009;
    float hz=S(-fwX,fwX,.026-abs(q.x))*max(shStrip(abs(q.y)-.043,st,fwY),shStrip(q.y,st,fwY))*step(1.5,n);
    float vx=n<2.5&&n>1.5&&up<.5?-1.:1.;
    float num=max(hz,shStrip(q.x-.02*vx,st,fwX)*S(-fwY,fwY,.05-abs(q.y)));
    float hw=t45Sample(shCl.x,shCl.y*4+int(ri),103);
    float cut=shStrip(q.y-.012,.026,fwY)*step(.08,q.x)*step(q.x,.24+.14*hw);
    cut*=mix(.6,step(.18,fract(q.x*21.))*(.65+.35*trH(floor(q*vec2(63.,95.)))),1.-S(.008,.025,fwX));
    wallC=mix(sheet,ink,on*max(num,cut*.9));
    wallC=mix(wallC,shAccC*.8,S(-fwY,fwY,by-.265));
    }
    gc=wallC;shK=1.;shG=0.;shLip=0.;shRef=0.;shFilm=0.;shStreet=vec3(0.);
    float hole=S(-fwX,fwX,min(gd-.325,.325+wellW-gd))*S(-fwY,fwY,min(y-.02,wellH-y));
    if(hole>.001){
    float run=max(.13,nz),s0=eyeX*(left*2.-1.)/run,s1=eye.y/run;
    float cw=wellW+.24,q0=gd-.205,y0=y-.02;
    float dWall=(s0>0.?q0:cw-q0)/max(abs(s0),.0001),dTop=99.,dStep=99.,tread=0.,nose=0.;
    if(s1>-.62){
    // The steps lie just under the line through their edges: find where the ray meets it, then the riser or tread there.
    float at=(y0+.29375)/(.625+s1),n=max(floor((at-.75)/.28),-1.)+1.,front=.75+n*.28;
    dStep=front;
    if(y0-front*s1<=n*.175){dStep=(y0-n*.175)/max(s1,.0001);tread=1.;nose=n>.5?1.-S(.055,.062+fwM,dStep-front+.28):0.;}
    }
    if(s1<0.){
    dTop=(2.62-y0)/-s1;
    if(dTop>1.1)dTop=s1<-.63?(1.9325-y0)/(-s1-.625):99.;
    }
    float d=min(min(dWall,dTop),min(dStep,3.83)),hx=q0-d*s0,hy=y0-d*s1;
    float rise=hy-max(0.,d-.75)*.625;
    vec3 paint=mix(vec3(.60,.58,.52),vec3(.54,.58,.55),step(.5,h3));
    vec3 dado=h1<.4?vec3(.24,.33,.29):h1<.7?vec3(.40,.35,.27):vec3(.36,.38,.40);
    vec3 c=mix(dado,paint,S(-.01-fwM,.01+fwM,rise-1.12))*(1.-.45*(1.-S(.08,.1+fwM,rise)));
    // Keep the rail, its shadow and the stone skirting on the same flight as the ray hit.
    float sideGap=min(hx,cw-hx),aa=fwM*(1.+.23*d);
    if(d==dWall){
    float rail=rise-.88,span=S(.48,.58,d),bracket=abs(fract((d-.72)/1.12+.5)-.5)*1.12;
    float shade=shStrip(rail+.083,.041,aa+.026);
    float joint=shStrip(fract(d/.56)*.56-.28,.004,aa);
    c=mix(c,vec3(.15,.155,.15)*(1.-.5*joint),1.-S(.22-aa,.22+aa,rise));
    c*=.78*(1.-.4*shade*span)*(1.-.29*shStrip(rise-1.10,.012,aa));
    float mount=shStrip(bracket,.014,aa)*shStrip(rail+.065,.062,aa);
    c=mix(c,vec3(.061,.065,.067),span*mount);
    vec3 metal=vec3(.078,.086,.094)+vec3(.57)*shStrip(rail-.008,.009,aa);
    c=mix(c,metal,span*shStrip(rail,.026,aa));
    }else if(d==dTop){
    float lamp=abs(hx-cw*.5);
    c=paint*.59*(.61+.39*S(.0,.18,sideGap));
    c+=vec3(2.2)*S(-aa,aa,.055-lamp)*S(-aa,aa,min(d-.35,1.05-d));
    }else if(d==dStep){
    float speck=mix(.5,trH(floor(vec2(hx,d+hy)*75.)+37.),1.-S(.006,.02,aa));
    c=vec3(.40,.39,.365)*(.80+.40*speck)*mix(.58,1.,tread);
    // A dark non-slip strip, worn at the centre, and the shadow under each lip.
    float wear=S(.06,.46,sideGap);
    c=mix(c,vec3(.065,.063,.055)+.07*wear,nose*.85);
    c*=mix(.52+.48*S(.0,.046,.175-rise),.65+.35*S(.0,.035,rise),tread);
    c*=(.43+.57*S(.0,.15,sideGap))*(1.+.28*uNight);
    }
    // The short fluorescent tube lights the landing; the rear flight recedes in shadow.
    float pool=1./(1.+.79*(d-.76)*(d-.76)+.64*(2.42-hy)*(2.42-hy));
    c*=mix(.31+.69*(1.-S(.7,3.9,d))+.18*(1.-S(.0,1.1,d)),.15+.58*pool,uNight);
    c=mix(vec3(.21,.205,.19)*(1.-.57*uNight),c,1.-S(.05,.16,fwM));
    vec3 inC=c*mix(.42,.09,uNight)+leaf*uSkyTint*(.03+.42*fresnel)*(1.-.8*uNight);
    // Dark steel around an open doorway. A glass door brings its own frame.
    float rim=1.-S(.045-fwX,.045+fwX,min(min(gd-.325,.325+wellW-gd),wellH-y));
    inC=mix(inC,vec3(.07,.075,.08),rim*(1.-leaf));
    gc=mix(gc,inC,hole);
    shRoom=c*(1.-rim*(1.-leaf));shG=hole;shK=1.-hole;shWell=1.-leaf;
    shOcc=1.;shTemp=.9;shLamp=.1;
    }
    }
    diffuseColor.rgb=mix(gc,shFc,shF);
    diffuseColor.rgb*=1.-.24*(1.-shF)*S(.54,.735,su.y)-.30*(1.-S(.0,.095,su.y));
  }
  #endif
  `);
  shop[2][1]='float shFR=mix(mix(.49,.43,shFrm),.59,shPan);roughnessFactor=mix(mix(mix(.52,.86,shK),.33+.19*shFilm,shG),shFR,shF);';
  shop[3][1]='float shFM=mix(mix(.28,.56,shFrm),.22,shPan);metalnessFactor=mix(mix(mix(.31,.04,shK),.035,shG),shFM,shF);';

  shop[5][1]='radiance*=1.-.8*S(.5,1.,uNight)*shG;\nradiance*=1.-.22*shG*(1.-uNight);';

  // Preserve the existing shop schedule and dark mullions. Recover bright
  // ceiling lamps in the room atlas after the two overhang masks. Use the
  // original sample and ease away with the mip footprint and the shutter.
  // The material sees linear RGB. Interior daylight is indirect light under an awning.
  shop[6][1] = glsl(`
  float sG=S(.16,.94,uNight),sLum=dot(totalEmissiveRadiance,vec3(.3,.59,.11)),sCt=shTemp;
  vec3 sCol=sCt<.38?vec3(1.,.77,.53):sCt<.70?vec3(1.,.91,.77):vec3(.88,.94,1.);
  vec3 sSig=shFc*mix(.55,3.3,shLtP)*shPan+shAcc*shAccC*.72;
  vec3 sFront=sG*shLedOn*shF*(sLum*sSig+.052*shPan);
  vec3 sBounce=shG*shRoom*(1.-sG)*.34;
  totalEmissiveRadiance=max(sFront+sBounce,uFacadeFill*vec3(.68,.75,.86));
  `);
  shop[6][1] += '\n' + glsl(`
  #ifdef USE_MAP
  totalEmissiveRadiance+=shG*shStreet;
  totalEmissiveRadiance+=sG*(shLip*sCol+shRef*vec3(.60,.76,1.));
  if(shG*shOcc>.001&&uNight>.24){
    float amt=shG*shOcc*S(.24,.88,uNight);
    vec3 tint=mix(vec3(1.,.84,.665),sCol,S(.40,.88,uNight));
    float bounce=1.+S(.32,.92,uNight)*(.32+2.32*shLamp);
    totalEmissiveRadiance+=amt*tint*shRoom*(1.16+.74*sLum)*bounce;
  }
  #endif
  /* shopBounce */
  // The paving before a lit window throws its light back on the jambs, the stair wall and the next shop: strongest near the
  // ground, gone after two or three metres. Without it a bright window sits in a black wall. Strength is an estimate (추정).
  #ifdef USE_MAP
  if(uNight>.3&&shG<.99){
  ivec4 bc=t45Cell(vMapUv);
  float bx=fract(vMapUv.x),by=fract(vMapUv.y)*4.2,bw=clamp(vShN.y*500.,1.2,40.);
  float bs=uNight>.85?mix(.22,.05,S(.80,.92,uWindowRates.w)):.05;
  vec3 back=vec3(0.);
  for(int k=-1;k<2;k++){
  int state=shTrade(bc.y+k);
  if(state==1||(state==0&&(r11Lit(bc.x,bc.y+k,bc.z,2)<.5||t45Sample(bc.x,bc.y+k,29)<=bs)))continue;
  float ct=t45Sample(bc.x,bc.y+k,31),far=k==0?0.:(k>0?1.-bx:bx)*bw;
  back+=(ct<.38?vec3(1.,.77,.53):ct<.70?vec3(1.,.91,.77):vec3(.88,.94,1.))*exp(-.85*far-.12*far*far);
  }
  totalEmissiveRadiance+=back*diffuseColor.rgb*((1.-shG)*S(.3,.88,uNight)*(.10+.62*exp(-.55*by)));
  }
  #endif
  /* /shopBounce */
  `);
}
