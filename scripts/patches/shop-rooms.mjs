// Regenerate with node scripts/patches/exterior-finishes.mjs after editing.
// Use the existing standard material, its vertex colours and one otherwise
// unused sampler. The signs remain separate from the glass.

import { localReflection } from './street-facades.mjs';

export function applyShopRooms({ shop, ui }) {
  const glsl = text => text.trim().replace(/^ +/gm, '');
  if (!['shop_rough', 'shop_rooms_albedo'].includes(ui.pbr[2])) throw Error('Shop texture slot changed');
  ui.pbr[2] = 'shop_rooms_albedo';
  ui.hk.find(h => h[0] === 'shop')[1] = 'shop-rooms-v5-t62';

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
  // Three components of the existing colour attribute encode the start bay and two
  // 20-bit words. Keep conventional positive tints usable until signage arrives.
  // Approximate a shallow reveal with the existing frame and glass masks.
  // A parallax warp that vanishes at the borders avoids stretching a strip
  // of wall at oblique angles. Keep its slope positive and adjust the mip
  // footprint before the atlas lookup. Reflections use the opposite ray
  // and continue across adjacent panes in both winding orders.
  shop[1][1] = glsl(`
  vec3 shFc=vec3(.042,.048,.058),shAccC=vec3(.68,.46,.16),shRoom=vec3(0.);
  float shLip=0.,shRef=0.,shLamp=0.,shFilm=0.;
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
    if(vColor.r<-.5){
    int k=shCl.y+int(round(vColor.r))+1;
    if(k>=0&&k<10)kind=(int(round(k<5?vColor.g:vColor.b))>>((k%5)*4))&15;
    }
    #endif
    // Tenant unknown: a rough mix of what Seoul street floors hold (estimate: food and cafes,
    // shops, clinics and offices, then lobbies), not one lobby repeated down the street.
    // Step through the list along the wall, so shops next to each other never match.
    float hR=fract(t45Sample(shCl.x,-23,37)+float(shCl.y)*.618034);
    // A lobby has no shop board: only a plain stone band above its glass.
    float lobby=kind==0&&hR>=.72?1.:0.;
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
    vec3 bc=h5<.18?vec3(.042,.048,.058):h5<.33?vec3(.095,.058,.036):h5<.48?vec3(.032,.058,.102):h5<.61?vec3(.034,.082,.060):h5<.72?vec3(.125,.048,.040):h5<.81?vec3(.068,.080,.060):h5<.88?vec3(.115,.090,.064):vec3(.42,.39,.34);
    shLtP=step(.88,h5);
    bc*=.90+.20*fract(h5*19.3);
    shAccC=h8<.30?vec3(.70,.48,.18):h8<.56?vec3(.26,.46,.68):h8<.78?vec3(.10,.52,.34):vec3(.62,.28,.18);
    float lvPh=(py-py0)*126.,lvAa=1.-S(.28,1.05,fwY*126.);
    float louver=1.+(sin(lvPh)*.062-.018*S(.65,1.,sin(lvPh)))*lvAa;
    float vSeam=1.-.15*(1.-S(0.,.012+fwX,abs(fract(px/1.5)-.5)*1.5))*lvAa;
    float inShd=(1.-.28*S(.90,py1,py))*(.86+.14*S(0.,.05,min(dEx,dEy)))*(.90+.14*shSv);
    vec3 frmC=vec3(.028,.032,.038)*(.86+.26*S(py0-.045,py1+.045,py));
    vec3 surC=mix(vec3(.052,.056,.062),bc*.55,.25)*(1.-.55*step(edge,.024));
    surC=mix(surC,mix(vec3(.19,.185,.172),vec3(.35,.33,.293),h1)*(1.-.45*step(edge,.024)),lobby);
    shFc=mix(mix(surC,frmC,shFrm),bc*louver*vSeam*inShd,shPan);
    shAcc=step(.36,h8)*shPan*S(-fwX,fwX,dEx-.20)*shStrip(py-.238,.013,fwY);
    shFc=mix(shFc,shAccC*(.78+.22*shSv),shAcc*.85);
    shLvN=shPan*cos(lvPh)*.26*lvAa;

    float h7=t45Sample(shCl.x,shCl.y,29);
    // Open late: about one shop in twenty stays shut in the evening, one in five towards
    // midnight (estimate). uWindowRates.w falls from .93 at 20:00 to .78 at 23:00.
    float shut=mix(.22,.05,S(.80,.92,uWindowRates.w));
    float closed=uNight>.85?max(1.-shOcc,step(h7,shut)):step(h7,.05);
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
    float post=shStrip(abs(px-doorX-.475)-.455,.020,fwX);
    float split=step(3.65,bayW)*shStrip(px-(bayW-1.05)*.5-left*1.05,.024,fwX);
    float transom=shStrip(y-mix(2.355,2.09,door),.03,fwY);
    float frame=max(max(post,split),transom);
    float handle=shStrip(px-doorX-.132,.0135,fwX)*S(.74,.76,y)*(1.-S(1.42,1.44,y));
    float baseRail=shStrip(y-skirt-.024,.026,fwY);
    frame=max(max(frame,handle),baseRail);
    float inside=S(.203,.243,edge);
    shG=(1.-shF)*(1.-shK)*(1.-frame)*inside;
    vec3 metal=mix(vec3(.046,.053,.058),vec3(.26,.25,.233),step(.61,h8));
    vec3 gc=metal*(.71+.37*S(.13,2.9,y));
    gc+=vec3(.31,.326,.34)*(handle*1.46+.37*(transom+baseRail)+.22*post);
    vec3 ledge=mix(vec3(.24,.234,.217),vec3(.44,.416,.368),h1);
    if(closed>.5&&su.y<.71){
      float sl=mix(step(.18,fract(su.y*52.)),.82,S(.25,.7,fw.y*52.));
      gc=vec3(.36,.37,.38)*(.92+.16*fract(h7*23.))*(.72+.28*sl)*(1.-.25*step(.63,su.y))*(1.-.5*step(abs(su.y-.04),.008)*step(abs(su.x-.5),.08));
      shG=0.;shK=1.;
    }else if(shG>.001){
      vec2 slope=vec2(eyeX,eye.y)/max(.54,nz);
      float id=kind>0?float(kind-1):hR<.17?8.:hR<.29?0.:hR<.39?9.:hR<.45?2.:hR<.51?6.:hR<.55?4.:hR<.60?7.:hR<.65?10.:hR<.69?11.:hR<.72?5.:hR<.84?13.:14.;
      // Neighbours of the same trade take turns: tables, grill and counter for places to eat,
      // desk and sofas for clinics (estimate).
      if(kind==9){int turn=(shCl.y%3+3)%3;id=turn==0?8.:turn==1?1.:0.;}
      else if(kind==8&&(shCl.y&1)==1)id=13.;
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
          vec3 tiles=plaster*(.46-.22*grout+.19*S(0.,1.,depth));
          float rail=shStrip(depth-.19,.024,fwM);
          vec3 lining=plaster*(.58+.34*S(.08,2.7,hit.y))*(1.-.71*wallBase-.29*rail);
          float strip=shStrip(depth-.88,.065,fwM)*S(.18,.34,min(hit.x,bayW-hit.x));
          vec3 lid=plaster*.69+vec3(1.,.87,.69)*strip*(.19+shOcc);
          float shade=.66+.34*S(.0,.36,depth);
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
      float coat=1.-S(.012,.071,abs(y-1.101));
      float frost=id>12.5?step(.52,h1)*(1.-S(.91,1.66,y))*.48:0.;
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
        float outside=(.27+.61*grazing)*(1.-.54*frost-.39*shFilm);
        vec3 n=normalize(sN0+sR0*((x-.5)*.014));
        shStreet=streetReflection(uBlock,vec3(0.),vShW,n,fadeGlass)*outside;
        shRoom*=1.-.48*grazing*fadeGlass;
        pane*=1.-.32*grazing*fadeGlass;
        pane+=vec3(.043,.037,.031)*shFilm;
      }
      pane=mix(pane,vec3(.285,.315,.326),stripe+frost*.58);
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
  `);
}
