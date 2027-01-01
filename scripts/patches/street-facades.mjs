import { officeInterior } from '../../src/window-interior.js';

// Run through exterior-finishes.mjs. All changes are made in the build asset.
// A bay is the unit of variation, including across a world grid boundary.
// Tint, window proportions, room depth and the reflected skyline are estimates.
function between(pair, left, right, code) {
  const s = pair[1], a = s.indexOf(left), b = s.indexOf(right, a + left.length);
  if (a < 0 || b < 0) throw Error('Unexpected facade shader near ' + left);
  pair[1] = s.slice(0,a + left.length) + code.trim().replace(/^ +/gm,'') + s.slice(b);
}

// Approximation for vertical glazing. Project the reflected direction onto
// a parallel plane, so the same sky moves across several panes. Fade detail
// below pixel size. No additional texture, reflection pass or per-frame work.
const glaze = `
vec3 skyGlass(vec3 eye,vec3 N,vec3 pos,vec3 tint,float fr,float aa,float level){
  float facing=clamp(dot(eye,N),.24,1.);
  vec2 tangent=vec2(N.z,-N.x);
  float u=dot(pos.xz-eye.xz*(23./facing),tangent)/21.;
  float h=level*3.35-eye.y*(23./facing);
  float seed=fract(floor(u)*.618+.23);
  float top=10.+seed*34.;
  float sky=S(top-.6,top+.6,h);
  float strip=fract(h/(3.1+.7*seed));
  float slab=1.-S(.24,.36,abs(strip-.55));
  float post=1.-S(.35,.49,abs(fract(u*12.)-.5));
  float detail=aa*S(.34,.72,facing);
  float panes=mix(.53,slab*post,detail);
  float tower=(.42-.26*panes)*(.71+.51*seed);
  float horizon=mix(.38,1.,S(0.,37.,h));
  float l=mix(horizon,mix(tower,horizon,sky),aa);
  return mix(uSkyTint,tint,.54)*(.158+fr*.23)*l*(1.-.98*uNight);
}
`;

// Curtain glass uses the other two channels in the existing roughness map.
// The opposite frontage is an estimate at 28 m. Keep the horizon at street
// level while the eye moves, soften fine detail and bow each pane slightly.
const street = `
#ifdef USE_ROUGHNESSMAP
vec2 glassUV(vec3 eye,vec3 N,vec3 pos,vec2 pu,float storey){
  float facing=max(.25,dot(eye,N));
  vec2 tangent=vec2(N.z,-N.x);
  float u=dot(pos.xz-eye.xz*(28./facing),tangent);
  float y=(storey+pu.y)*3.8-eye.y*(28./facing);
  vec2 uv=vec2(u+435.75,y+6.)+(pu-.5)*vec2(.24,.13);
  uv*=vec2(1./112.,1./56.);
  uv.y=clamp(uv.y,.044,.93);
  return uv;
}
vec3 skyGlass(vec2 sky,vec3 tint,float fr){
  vec3 sun=mix(uSkyTint,tint,.41)*(.21+.13*fr)*(.03+.97*sky.r*sky.r);
  vec3 lights=mix(vec3(1.,.59,.28),vec3(.41,.75,1.),sky.r);
  vec3 night=lights*(.26+.16*fr)*sky.g*sky.g+vec3(.002,.005,.011)*sky.r;
  return mix(sun,night,uNight);
}
#else
${glaze.trim()}
#endif
`;

// The live strip contains display RGB. Use the centre of the actual capture
// and an upright cylinder 38 m around it to approximate parallax without a
// second depth map. Reach is horizontal, so a facade keeps its reflection
// over its full height. The strip ends 45 degrees above and below the
// horizon: a ray steeper than 27 degrees is compressed into the remaining
// rows instead of falling back. Either cut left a band of reflecting storeys
// that followed the centre up and down a tower.
// The reflection used to fade between 16 and 36 m for every pane, which
// swept on and off the windows of the street being walked. Now the fade
// depends on where the mirrored ray leads:
// - away from the centre, as on a facade seen at a glancing angle along a
//   street. The strip shows the distance in that direction at about its true
//   size, so the pane keeps its reflection out to 150 m. Beyond the cylinder
//   the ray is cut at three times the pane's own distance.
// - back past the centre, as on a facade that faces it. The strip there is
//   filled by whatever stands next to the centre, which a distant pane would
//   show many times too large. These panes fade out between 16 and 70 m.
// One texel of the strip covers about four pixels in a pane close to the eye,
// and plain bilinear sampling shows that as blocks and stairs. Panes within
// 24 m read a cubic B-spline instead: four bilinear taps, kept on one face.
export const localReflection = `
uniform vec3 uBlockEye;
uniform float uBlockMix;
vec3 smoothBlock(sampler2D panorama,vec2 uv,float id){
  vec2 size=vec2(textureSize(panorama,0))*.5; // two texels a step: the strip is evened out already (skyline-light.js), twigs and far windows would mottle the pane
  vec2 at=uv*size-.5,f=fract(at);
  at-=f;
  vec2 far=(1.+3.*f*(1.+f)-2.*f*f*f)/6.;
  vec2 low=at-.5+(.6666667-.5*f*f*(2.-f))/(1.-far);
  vec2 high=at+1.5+f*f*f/(6.*far);
  low.x=max(low.x,id*size.y+.5);
  high.x=min(high.x,(id+1.)*size.y-.5);
  low/=size;high/=size;
  return mix(mix(textureLod(panorama,low,0.).rgb,textureLod(panorama,vec2(high.x,low.y),0.).rgb,far.x),
    mix(textureLod(panorama,vec2(low.x,high.y),0.).rgb,textureLod(panorama,high,0.).rgb,far.x),far.y);
}
vec3 streetReflection(sampler2D panorama,vec3 fallback,vec3 pos,vec3 normal,float pane){
  if(uBlockMix<.01 || pane<.01)return fallback;
  vec3 offset=pos-uBlockEye;
  float reach=dot(offset.xz,offset.xz);
  if(reach>22500.)return fallback;
  vec3 eye=normalize(cameraPosition-pos);
  vec3 ray=reflect(-eye,normal);
  float a=max(.0001,dot(ray.xz,ray.xz));
  float b=dot(offset.xz,ray.xz);
  float span=sqrt(reach);
  float away=smoothstep(0.,.35,b/max(.001,sqrt(a)*span));
  float weight=pane*mix(1.-smoothstep(16.,70.,span),1.-smoothstep(60.,150.,span),away);
  if(weight<.004)return fallback;
  float back=min(b,0.);
  float wall=max(1444.,(reach-back*back/a)*mix(1.1142,9.,away*smoothstep(36.,60.,span)));
  vec3 hit=offset+ray*((sqrt(b*b+a*(wall-reach))-b)/a);
  bool x=abs(hit.x)>abs(hit.z);
  float m=x?hit.x:hit.z;
  float id=(x?0.:2.)+step(m,0.);
  vec2 coord=vec2((x?hit.z:-hit.x)*sign(m),hit.y)/max(.001,abs(m));
  float steep=max(0.,abs(coord.y)-.5);
  coord.y=sign(coord.y)*(min(abs(coord.y),.5)+.5*steep/(.5+steep));
  vec2 uv=.5+.5*clamp(coord,vec2(-.995),vec2(.995));
  uv.x=(uv.x+id)*.25;
  vec3 rgb=span<24.?smoothBlock(panorama,uv,id):textureLod(panorama,uv,0.).rgb;
  float fresnel=1.-clamp(dot(eye,normal),0.,1.);
  vec3 tint=mix(vec3(.69,.86,.96),vec3(1.),fresnel);
  vec3 local=tint*rgb*rgb*(.46+.62*fresnel);
  return mix(fallback,local,weight*.83);
}`;

export function applyStreetFacades({ wall, px, ui }, section) {
  ui.hk.find(h => h[0] === 'wall')[1]='r01-wall-detail-v7-t45';
  ui.hk.find(h => h[0] === 'glass')[1]='seoul-parallax-glass-v4-t45';
  section(wall[0], 'dayGlass', localReflection + officeInterior + glaze);
  section(px[0], 'dayGlass', 'uniform sampler2D uBlock;' + localReflection + officeInterior + street);
  between(wall[1], 'wWs=step(1e-5,wfw.x)*step(1e-5,wfw.y);','if(wWs>.5)',`
    w1=t45Sample(wCl.x,wCl.y,wCl.z+203);
    w2=t45Sample(wCl.x,wCl.y,wCl.z-83);
  `);
  // With an untagged wall use the same neutral seed everywhere. Taking the
  // block or ambient occlusion from a fragment can split a lit window.
  between(wall[5], 'if(uNight>=.16&&wFc>.01&&wWs>.5){','float il=r11Lit', 'int wSd=wCl.x;');
  between(wall[1], 'int wA=1;', 'ivec4 wCl=', 'vec3 wLight=vec3(0.);float wTrim=0.;vec3 sillProfile=vec3(0.);');
  between(wall[1], 'wWm=gMk*wFc;', '{float fF=S(.14,.46', `
    float edgeX=min(wFu.x,1.-wFu.x);
    float frame=wA==8?mix(.27,.10,estateWide(wCl.y)):wA==3?aptSide(aS,wCl.y):wA==0?.07:wA==1?.21:wA==2?.02:wA==3||wA==6?.12:wA==4?.24:wA==7?.18:.09;
    float sill=wA==8?.26:wA==7?.24:wA==0?.16:wA==1||wA==4?.23:wA==3?.41:wA==5?.20:.24;
    float lintel=wA==7?.92:wA==8?.82:wA==0?.90:wA==1?.80:wA==3?.82:wA==6?.76:wA==5?.84:.79;
    float span=lintel-sill;
    float yd=wFu.y-sill;
    float salt=fract(float(wCl.x)*.618+.27);
    float clear=1.-S(.06,.2,max(wfw.x,wfw.y));
    if(wOv<.5&&wA!=4&&wA!=3&&isR<.5)wlC*=mix(.93,1.07,fract(salt*4.3));
    if(wWm>.5){
      // Glass has no masonry courses. Without this the frame bars carried the relief of the brick around them.
      wQb=wQt=0.;
      float y=yd/span;
      float paneY=min(yd,lintel-wFu.y);
      float shade=1.-S(.01,.11,min(paneY,edgeX-frame));
      // Recess the glass behind the outer opening. The offset is in bay
      // units, capped at grazing angles. Sills catch more light than heads.
      vec2 slope=vec2(dot(wEye,wT),wEye.y)/max(.35,dot(wEye,rN));
      vec2 inset=wFu-slope*(wA==0?.023:.046);
      vec2 margin=vec2(min(inset.x,1.-inset.x)-frame,min(inset.y-sill,lintel-inset.y));
      vec2 fw=max(wfw*.52,vec2(.002));
      float gap=min(margin.x,margin.y);
      float width=margin.x<margin.y?fw.x:fw.y;
      float jamb=1.-S(.007-width,.007+width,gap);
      float resolved=1.-S(.018,.076,max(wfw.x,wfw.y));
      float face=margin.y<margin.x?(inset.y<.5?.90:.42):.72;
      float reveal=jamb*resolved;
      // Glass colour per building (estimated shares): mostly clear float glass, some
      // bronze, and green reflective coating on a few, as on older office blocks.
      float coat=fract(salt*7.7);
      vec3 deepTone=coat<.13?vec3(.047,.105,.1):coat<.25?vec3(.085,.07,.055):vec3(.058,.066,.074);
      vec3 paleTone=coat<.13?vec3(.33,.5,.51):coat<.25?vec3(.46,.42,.37):vec3(.41,.46,.51);
      gBs=mix(gBs,deepTone,.85);
      skT=mix(skT,paleTone,.85);
      vec3 wSk=mix(skT,mix(vec3(dot(uSkyTint,vec3(.3,.59,.11))),uSkyTint,.54),.50);
      float az=clamp(.22+wFr*.76,0.,.94);
      vec3 view=mix(gBs*(.66+.77*w1),wSk*(.38+.87*wFr)*(.62+.56*S(-.16,.4,-wEye.y))*(1.-uNight*.42),az)*shd;
      wLight=skyGlass(wEye,rN,vR01W,skT,wFr,clear,fl+wFu.y)*(.85+.25*w2);
      if(uWallRough>.5&&clear>.01){
        // Project the opposing elevation in metres. A slight pane bow bends
        // the reflection at its edges without bending the frame or the sign.
        float facing=max(.25,dot(wEye,rN));
        vec2 projected=r03(vR01L.xz,wT.xz,112.);
        vec2 at=vec2(projected.x+projected.y,(fl+wFu.y)*3.35);
        vec2 ray=vec2(dot(wEye,wT),wEye.y);
        vec2 bow=vec2(wFu.x-.5,y-.5);
        vec2 hit=at-ray*(24./facing)+bow*(.15+dot(bow,bow)*.32);
        vec2 probeUV=(hit+vec2(435.75,6.))/vec2(112.,56.);
        probeUV.y=clamp(probeUV.y,.035,.947);
        float footprint=clamp(max(wfw.x,wfw.y)*6./facing,.32,4.);
        vec2 blur=footprint/vec2(112.,56.);
        vec2 tower=surfaceRead(tR01Data,vec3(probeUV,2.),vec2(blur.x,0.),vec2(0.,blur.y)).rb;
        float sky=tower.r*tower.r;
        vec3 reflected=mix(uSkyTint,skT,.38)*(.025+.31*sky)*(.6+1.35*wFr);
        vec3 lit=vec3(1.,.65,.33)*tower.g*tower.g*.096;
        wLight=mix(wLight,mix(reflected,lit,uNight),clear*.86);
        view*=1.-clear*(1.-uNight)*(.31-.22*sky);
      }
      // The picture of the street is coarse. In the small panes of homes it stood as mottled patches, so they take half of it.
      if(uCladding>.5)wLight=mix(wLight,streetReflection(tR01BrickA,wLight,vR01W,rN,clear),wCl.w==1?1.:.5);
      if(clear>.01){
        // A dark rubber gasket, the brushed sill and a narrow opening light.
        // The bar follows the bay, not a coarse world-space coordinate.
        float aw=clamp(wfw.y*.48,.002,.1);
        float line=y-.245;
        float transom=(wA==0||wA==7||wA==5||wA==6||wA==2)?1.:0.;
        float bar=transom*(1.-S(max(0.,.012-aw),.012+aw,abs(line)*span))*min(1.,.015/aw);
        float seal=1.-S(.002,.018+aw,min(paneY,edgeX-frame));
        float opening=step(.78,w1)*(1.-S(-.02,.02,line))*transom;
        float light=1.-S(0.,.018+aw,abs(line*span-.014));
        float cover=fract(w2*7.31+w1*3.7);
        float blind=step(cover,wCl.w==1?.61:.34);
        float endY=mix(.86,.25,fract(cover*1.67));
        // Offset recessed blinds separately from the metal frame.
        float innerY=y-.071*slope.y;
        float height=S(endY-.016-aw,endY+aw,innerY);
        float slats=step(.82,fract(innerY*23.))*(1.-S(.15,.5,wfw.y*23./span));
        float pull=1.-S(.005,.017+aw,abs(innerY-endY)*span);
        vec3 fabric=mix(vec3(.34,.37,.37),vec3(.61,.55,.46),fract(w1*5.3));
        float shut=blind*height;
        // What hangs in front of the room lamps after dark. Read by the nightRoom section.
        vec3 lace=fabric*(1.10-.17*slats-.60*pull);
        view=mix(view,fabric*(1.-.24*slats-.48*pull)*(1.-uNight*.6),
          shut*.74*(1.-.65*wFr)*clear);
        // Homes: about one window in five has curtains parted by hand, one in four obscured glass, whole or only its
        // lower half. Shares and colours are estimated.
        if(wCl.w!=1&&(wA==1||wA==3||wA==4)){
          float pick=fract(cover*17.3),thin=1.-S(.012,.05,wfw.x),veil=0.;
          vec3 cloth=vec3(0.);
          if(cover>.34&&cover<.56){
            float x=wFu.x-.05*slope.x;
            float part=(.5-frame)*.75*pick*S(.2,.4,pick);
            float fold=sin(x*155.+3.*sin(x*21.+w1*9.));
            veil=S(part-aw,part+.006+aw,abs(x-.5));
            cloth=mix(pick<.35?vec3(.50,.47,.41):pick<.7?vec3(.57,.56,.53):vec3(.31,.33,.35),vec3(.46,.39,.33),step(.86,w2))*(1.+.16*fold*thin)*(.74+.26*y);
          }else if(cover>.56&&cover<.80){
            veil=pick<.62?1.:1.-S(.5-aw,.5+aw,y);
            cloth=mix(vec3(.30,.345,.335),vec3(.40,.425,.42),w1)*(.80+.28*y);
          }
          view=mix(view,cloth*(1.-uNight*.6),veil*.80*(1.-.65*wFr)*clear);
          wLight*=1.-.45*veil*clear*step(.56,cover);
          shut=max(shut,veil);
          if(veil>.0)lace=cloth*mix(vec3(1.2),vec3(2.2,2.02,2.),step(.56,cover));
          // Small panes face the houses opposite, not the open sky.
          float grey=.5*clear*(1.-uNight);
          vec3 lum=vec3(.3,.59,.11);
          view=mix(view,vec3(dot(view,lum))*vec3(.99,1.01,1.),grey);
          wLight=mix(wLight,vec3(dot(wLight,lum))*vec3(.99,1.01,1.),grey);
        }
        wCov=vec4(lace,shut);
        wNr=clear*S(.32,.7,uNight);
        wAa=.004+.6*max(wfw.x,wfw.y);
        float head=S(.62,.95,innerY);
        float corner=S(.32,.48,abs(wFu.x-.5-.09*slope.x));
        float openRoom=(1.-shut)*resolved*(1.-wFr)*(1.-uNight);
        view*=1.-.34*shade*clear;
        view*=1.+openRoom*(.53*head-.37*corner-.16);
        if(uTrace>1.5 && openRoom>.01){
          vec2 size=vec2(1.-2.*frame,span);
          vec2 uv=(wFu-vec2(frame,sill))/size;
          vec3 light=officeInterior(uv,slope/size,w2,max(.003,aw));
          vec3 roomTone=mix(vec3(.087,.105,.126),vec3(.22,.19,.15),w1);
          view=mix(view,light*roomTone,openRoom*.64);
          view*=1.-openRoom*.39*S(.74,.95,y);
        }
        // Shops and small offices by day: every floor is one tenant, so its blinds share one cloth. What stands behind clear
        // glass differs along the floor: mostly nothing, else chair backs, a monitor, a plant or a blind let down over one sash.
        // Blinds hang exactly where the night picture has them. After dark this fades out. Shares and colours are estimated.
        float sun=clear*(1.-uNight);
        if(sun>.01&&(wA==0||wA==2||wA==5||wA==6||wA==7)){
        float tenant=t45Sample(wCl.x,-71,wCl.z),item=t45Sample(wCl.x,wCl.y,wCl.z+601),free=(1.-shut)*sun;
        vec2 mb=(abs(wqX)+abs(wqY))/max(wfw,vec2(1e-6)),pa=max(abs(wqX)+abs(wqY),vec2(.002));
        bool small=(wA==2||wA==6)&&wCl.z<8;
        float see=1.-.6*wFr;
        // True angle in metres: the capped slope of the reveals would bend straight rows of lamps.
        vec2 way=vec2(dot(wEye,wT),wEye.y)/max(.06,dot(wEye,rN));
        // Two or three blinds side by side, with a slit between them.
        float slit=abs(fract(wFu.x*4.)-.5)*mb.x*.25,cut=(1.-S(.006,.010+pa.x,slit))*min(1.,.02/pa.x)*step(.4,fract(tenant*5.7));
        // roller blinds are plain cloth, the others keep their slats
        float dye=fract(tenant*7.31),roll=step(.45,fract(tenant*13.7));
        vec3 own=dye<.36?vec3(.62,.62,.59):dye<.62?vec3(.56,.50,.40):dye<.84?vec3(.36,.38,.39):vec3(.13,.18,.23);
        view=mix(view,own*(1.-.26*slats*(1.-roll)-.45*pull)*(.80+.24*y)*(1.-.5*cut),shut*sun*.88*see);
        if(tenant<.40){
        // Lamps on the ceiling, seen from the street through clear glass: tubes, or small square panels on some floors.
        float rise=max(-way.y,.02),d=(.95-wFu.y)*3.35/rise;
        vec2 at=vec2((wU-way.x*d)*.55,d*.52+tenant*9.);
        vec2 soft=vec2(pa.x+pa.y*abs(way.x)/rise,pa.y/rise)*vec2(.55,.52)+.012;
        vec2 lamp=tenant<.14?vec2(.10,.09):vec2(.34,.06),box=clamp((lamp-abs(fract(at)-.5))/soft+.5,0.,1.)*min(vec2(1.),2.*lamp/soft);
        float roof=(1.-S(5.,7.,d))*step(.02,-way.y)*free;
        view=mix(view,vec3(.21,.215,.21)*(1.-.07*d),roof*.8*see);
        wLight*=1.-.35*free;
        wLight+=vec3(.30,.315,.32)*box.x*box.y*roof*see;
        }
        // Things stand along the wall in steps of 2.4 m, seen through whichever pane is in front: the position in metres is
        // steady close up, a bay width taken from derivatives is not. It moves with the eye by the distance from the pane.
        if(wCl.w==1&&free>.01){
        vec2 at=vec2(wU,yd*3.35)-slope*.34;
        float place=floor(at.x/2.4),what=t45Sample(wCl.x,int(place),wCl.z+777),vary=fract(what*977.3),fine=max(pa.x,pa.y),solid=0.;
        vec2 q=vec2(at.x-(place+.5)*2.4-(vary-.5)*1.3,at.y);
        vec3 thing=vec3(0.);
        if(what<.20){
        // The back of an office chair.
        solid=clamp(.5-(length(max(abs(q)-vec2(.13,.18+.10*vary),0.))-.09)/fine,0.,1.);
        thing=(what<.12?vec3(.075,.08,.088):vec3(.15,.165,.19))*(.8+.35*S(.0,.35,q.y));
        }else if(what<.34){
        // A monitor on a desk at the window.
        float d=max(abs(q.x)-.27,abs(q.y-.29)-.165),leg=max(abs(q.x)-.035,q.y-.2);
        solid=clamp(.5-min(d,leg)/fine,0.,1.);
        thing=what<.28?vec3(.055,.058,.063):vec3(.28,.29,.295);
        }else if(what<.42){
        // A pot plant.
        q.y=(q.y-.16-.16*vary)*.8;
        float leaf=abs(sin(atan(q.y,q.x)*3.5+vary*9.)),len=length(q);
        solid=clamp(.5-(len-(.20+.16*vary)*(.45+.55*sqrt(leaf)))/fine,0.,1.);
        thing=mix(vec3(.045,.075,.035),vec3(.13,.19,.075),leaf*S(.02,.3,len))*(.8+.5*S(-.2,.3,q.y));
        }else if(small&&wCl.z<6&&what>.94&&t45Sample(wCl.x,-71,-9)<.3){
        // Now and then an older small building has a few cartons left at the window.
        float x=q.x/.45+.5*step(.5,vary),col=floor(x),n=fract(vary*37.7+col*.383),lay=.26+.09*fract(n*5.);
        float level=floor(at.y/lay),h=fract(n*17.3+level*.37),gap=(.40+.10*h-abs(x-col-.5))*.45,rung=fract(at.y/lay)*lay;
        solid=clamp((lay*floor(1.+n*2.4)-at.y)/fine+.5,0.,1.)*clamp(gap/fine+.5,0.,1.)*step(-1.5,col)*step(col,.5);
        thing=(h<.75?vec3(.33,.245,.16)*(.8+.4*h):vec3(.42,.42,.40))*(1.-.45*(1.-S(.004,.012+fine,min(rung,lay-rung))));
        }
        if(item>.42&&item<.55){
        // One roller blind let down in front of one sash only.
        float drop=(yd-span*mix(.15,.75,fract(item*61.7)))*3.35,lean=step(.485,item)*2.-1.;
        float cloth=clamp(drop/fine+.5,0.,1.)*clamp(((wFu.x-.5)*lean*mb.x-.02)/fine+.5,0.,1.);
        thing=mix(thing,own*(.72+.2*y)*(1.-.4*(1.-S(.012,.02+fine,drop))),cloth);
        solid=max(solid,cloth);
        }
        solid*=free;
        view=mix(view,thing,solid*.92*see);
        wLight*=1.-.5*solid;
        }
        if(small&&item>.90){
        // One sash pushed aside: no pane there, so no reflection either.
        float gapW=.12+2.*(item-.90),gone=clamp((gapW-(wFu.x-frame))*mb.x/pa.x+.5,0.,1.)*S(-.01,.01,line)*sun;
        view*=1.-.45*gone*(1.-shut);
        wLight*=1.-.93*gone;
        }else if(item>.78&&item<.86){
        // a pane replaced later, with glass from another batch
        vec3 batch=item<.82?vec3(1.06,.98,.88):vec3(.80,.97,.95);
        view*=mix(vec3(1.),batch,free);
        wLight*=mix(vec3(1.),batch,free);
        }
        }
        if(clear>.01&&wCl.w==1&&wCl.z==0&&(wA==0||wA==2||wA==5||wA==6||wA==7)){
        // Offices at street level keep the looks of passers-by out, day and night: frosted film to eye height that ends in
        // stripes, film over the whole pane, or blinds let down to the sill. One in six stays clear. Shares, sizes and colours are estimates.
        float keep=t45Sample(wCl.x,-71,31),h=yd*3.35,fine=max(.002,abs(wqX.y)+abs(wqY.y)),film=0.,day=1.+.35*uNight;
        if(keep<.55){
        float top=keep<.36?1.85:9.,bar=(.5-abs(fract(h/.07)-.5))*.07;
        film=clamp((top-h)/fine+.5,0.,1.)*mix(1.,mix(.6,clamp((bar-.014)/fine+.5,0.,1.),1.-S(.012,.03,fine)),step(top-.28,h))*.86;
        view=mix(view,vec3(.40,.43,.425)*(.74+.2*wFu.y+.06*sin(wU*.9+keep*9.))*day,film*clear);
        }else if(keep<.84){
        film=(1.-shut)*.9;
        view=mix(view,mix(vec3(.62,.62,.59),vec3(.40,.41,.41),step(.7,keep))*(.80+.2*wFu.y)*(1.-(1.-S(.015,.05,fine))*.34*(1.-S(0.,.35,fract(h/.05))))*day,film*clear);
        }
        // Film scatters what a bare pane would mirror.
        wLight*=1.-mix(.62,.95,uNight)*film*clear;
        }
        // After dark, lit windows across the street stand in the panes as pale patches, not as bright as lamps.
        wLight/=1.+uNight*clear*40.*max(0.,max(wLight.r,max(wLight.g,wLight.b))-.012);
        // Glass sits behind the projecting head. Occlusion falls off into
        // the reveal and is independent of the street reflection.
        float hood=(1.-S(.008,.095+aw,lintel-wFu.y))*resolved;
        float sideShade=S(.34,.49,abs(wFu.x-.5))*resolved;
        float occlusion=(.57*hood+.25*sideShade)*(1.-.74*uNight);
        view*=1.-occlusion;
        wLight*=(1.-.65*shut*clear)*(1.-occlusion);
        wLight*=mix(.70,1.18,w2);
        view=mix(view,vec3(.026,.032,.037),max(bar,seal*.8)*clear);
        view+=vec3(.12,.128,.125)*light*transom*clear;
        wLight*=1.-.63*max(bar,seal)*clear;
        wLight*=1.-.6*opening*clear;
        // The sides of the opening are the wall itself, in the shades of the drawn reveals (facade-relief.js), so
        // that windows do not change from black outlines to pale stone where the drawn parts take over.
        view=mix(view,wlC*face,jamb*resolved);
        float joined=0.;
        #ifndef FACADE_RELIEF
        // The joinery of facade-relief.js in short: frame and sash in metres, with the same finish and the insect
        // screen on the same side, so a window keeps its look where the drawn parts take over. Thin bars melt into their mean.
        {
          vec2 mp=abs(wqX)+abs(wqY),mb=mp/max(wfw,vec2(1e-6)),q=margin*mb,pa=max(mp,vec2(.001));
          bool sashes=wA!=0&&wA!=5&&wA!=7;
          float pick=t45Sample(wCl.x,-53,-59);
          vec3 tone=(!sashes?pick>.3:wA==2||wA==6?pick>.6:pick>.9)?vec3(.05,.053,.058)
          :sashes&&(wA==2||wA==6?pick<.25:pick<.5)?vec3(.7,.69,.66)
          :sashes&&wA!=2&&wA!=6&&pick>=.68?vec3(.105,.068,.045):vec3(.36,.37,.38);
          vec2 edge=clamp((vec2(sashes?.094:.045)-q)/pa+.5,0.,1.)*clamp(q/pa+.5,0.,1.)*min(vec2(1.),.13/pa);
          float at=wA==3?.13:wA==5?.1667:0.,off=(abs(inset.x-.5)-at)*mb.x,d=abs(off);
          float post=clamp((.028-d)/pa.x+.5,0.,1.)*min(1.,.056/pa.x);
          if(wA==1)post=max(post,clamp((.026-abs(inset.y-.64)*mb.y)/pa.y+.5,0.,1.)*min(1.,.052/pa.y));
          float solid=1.-(1.-edge.x)*(1.-edge.y)*(1.-post);
          float open=clamp(min(q.x/pa.x,q.y/pa.y)+.5,0.,1.);
          solid*=open;
          if(sashes){
            float run=wqX.x*dFdx(vMapUv.x)+wqY.x*dFdy(vMapUv.x),x=run<0.?1.-inset.x:inset.x;
            float behind=clamp((.5-at-x)*mb.x/pa.x+.5,0.,1.)*open;
            // the front sash shades the pane behind it
            view*=1.-.45*behind*(1.-S(.02,.12,(.5-at-x)*mb.x))*clear;
            float net=w2<.78?behind*clear:0.;
            view=mix(view,vec3(.075,.08,.085),.45*net);
            wLight*=1.-.6*net;
            // groove between the outer frame and the sash
            float groove=1.-S(.004,.006+pa.x,abs(min(q.x,q.y)-.042));
            tone*=1.-.55*groove*min(1.,.012/pa.x);
            tone*=mix(1.,.72,behind*(1.-edge.x)*(1.-edge.y)*S(0.,.02,-off));
          }
          view=mix(view,tone*(1.-.4*hood),solid);
          wRg=mix(wRg,.5,solid);
          joined=solid;
          wLight*=1.-solid;
        }
        #endif
        wTrim=max(max(reveal,joined),max(bar,seal*.77)*clear);
        wLight*=1.-reveal;
        wWm*=1.-.985*wTrim;
      }
      diffuseColor.rgb=view;
    }else{
      if(isR<.5&&clear>.001){
        float fx=max(wfw.x,.003),fy=max(wfw.y,.003);
        float col=edgeX-frame;
        float vert=S(-.05,.0,yd)*(1.-S(span,span+.045,yd));
        float post=1.-S(.001,.04+fx,abs(col));
        float line=1.-S(.001,.024+fy,min(abs(yd),abs(wFu.y-lintel)));
        float within=S(-.025,.012,col);
        // One profile per real opening. Below the edge the exposed metal
        // folds down, with a narrower highlight and a shaded underside.
        float apron=S(-.033-fx,-.019+fx,col);
        float ym=-yd;
        float lip=apron*(1.-S(.035,.088+fy,ym))*S(.016,.038,ym);
        float cap=apron*(1.-S(.006,.012+.5*fy,abs(ym-.012)))*min(1.,.016/fy);
        // The two ends of one sill drain unequally. A narrow core runs inside a wider damp stain.
        // Keep the falloff inside the storey so it cannot wrap onto the lintel below.
        float flow=wFu.x<.5?w2:w1;
        float spread=abs(col+.009);
        float cornerRun=1.-S(.004,.024+fx,spread);
        float halo=1.-S(.013,.054+.043*flow+fx,spread);
        float wetEdge=S(.012,.045,ym)*(1.-S(.045+.12*flow,.22+.53*flow,ym));
        sillProfile=vec3(cap,lip,(.46*cornerRun+.54*halo)*wetEdge)*clear;
        wTrim=max(wTrim,cap*clear);
        float pocket=max(post*vert,line*within);
        float middle=within*step(0.,yd)*step(wFu.y,lintel);
        wTrim=max(wTrim,max(middle*.3,pocket*.5)*clear);
        float relief=1.-.37*pocket;
        wlC=mix(wlC,wlC*relief,clear);
        wlC=mix(wlC,vec3(.054,.065,.074),middle*clear*.3);
        if(wA==6||wA==5||wA==1){
          float seam=1.-S(.004,.018+fy,abs(wFu.y-.055));
          float lit=1.-S(.006,.022+fx,abs(col+.051));
          wlC*=1.+((wA==6?.21:0.)*lit-.33*seam)*clear;
        }
      }
      diffuseColor.rgb=wlC;
    }
  `);
  section(wall[5],'dayReflection','totalEmissiveRadiance+=wLight*(1.-wLod);');
  applyCurtainGlass(px,section);
}


// Keep the existing parallax room and light/duty logic. A darker insulated
// panel backs the slab. An exterior pane continues over it.
function applyCurtainGlass(px,section) {
  // Remap only the standard roughness read. Its green channel is constant.
  // Hardware derivatives filter the projected frontage. Keep the frame
  // highlights separate so a dark window never tints its metal trim.
  between(px[1], 'gSm=.36,gWm=0.;','#ifdef USE_MAP',`
    vec3 gReflect=vec3(0.),gTrim=vec3(0.);
    vec2 paneTilt=vec2(0.);
    float glassDust=0.;
    #ifdef USE_ROUGHNESSMAP
    vec2 gProbeUV=vRoughnessMapUv;
    vec4 gTint=vec4(0.);
    #define vRoughnessMapUv gProbeUV
    #endif`);
  px[1][1]=px[1][1].replace('#endif#ifdef USE_MAP','#endif\n#ifdef USE_MAP');
  between(px[1], '}else if(gs==1){','}else if(gs==2){',`
    float gy=max(gFw.y*.5,.012);
    float sill=fl==0.?.052:.18;
    sm=S(sill-gy,sill+gy,pu.y)*(1.-S(.941-gy,.941+gy,pu.y));
    sh=1.-.18*S(.82,.94,pu.y);
    spC=vec3(.039,.077,.089);
    glT=vec3(.053,.154,.156);
    skT=vec3(.31,.58,.60);
    gSr=.28;
    gSm=.24;
  `);
  // Green glass takes its cue from Donhwamun-ro 26. Dark seals and two
  // aluminium rails at the spandrel, estimated from 2020 street photos.
  // https://commons.wikimedia.org/?curid=93069238
  // https://commons.wikimedia.org/?curid=93069252
  // Projected line coverage is the intersection of two intervals divided
  // by pixel width. At grazing angles the storeys still resolve after the
  // vertical seals fade. Keep the two axes independent and occlude lit rooms.
  between(px[1], '}gPm=mix(mm*sm,.68,gLod)*gWm;', '}}}\n#endif',`
    float light=fract(float(t45Cell(vMapUv).x)*.7+fl*.618);
    vec3 gSk=mix(skT,mix(vec3(dot(uSkyTint,vec3(.3,.59,.11))),uSkyTint,.52),.46)*skB;
    vec3 pane=mix(glT,gSk*(.62+.56*S(-.16,.4,-gEye.y)),clamp(.22+gFr*.76,0.,.94))*sh;
    vec3 steel=spC*(.92+.12*light);
    // The pressure bow displaces only the reflection. The mullions,
    // blinds and interiors stay aligned with the original storey grid.
    vec2 bay=floor(gUV);
    float variation=pxH(bay+vec2(13.4,5.1));
    vec2 bow=pu-.5;
    paneTilt=bow*(.003+.011*dot(bow,bow))*(.62+variation)*(1.-gLod);
    pane*=mix(vec3(.86,.89,.96),vec3(1.07,1.058,1.03),variation);
    // The enclosed balconies of apartment blocks: the chunk worker gives them this one tint and rows .2 to .96.
    bool home=vT45<256.&&vMapUv.y>.19&&vMapUv.y<.97&&abs(bc.r-.78)+abs(bc.g-.85)+abs(bc.b-.92)<.004;
    if(uTrace>1.5){
      float floorTone=pxH(vec2(bay.y,17.));
      float grey=dot(pane,vec3(.25,.6,.15));
      float elevation=pxH(vec2(floor(vPxW.y/3.8),floor(vPxW.x*.016)+floor(vPxW.z*.016)));
      pane=mix(pane,vec3(grey),.26+.16*floorTone);
      pane*=mix(vec3(.86,.93,.97),vec3(1.1,1.045,.94),elevation);
      vec2 strip=min(pu,1.-pu);
      float gasket=home?0.:1.-S(.006,.02+gFw.x,strip.x);
      float headShadow=S(.82,.99,pu.y);
      float shade=(1.-gLod)*(1.-S(.04,.16,max(gFw.x,gFw.y)));
      pane*=1.-shade*(.29*headShadow+.46*gasket);
    }
    #ifdef USE_ROUGHNESSMAP
    gProbeUV=glassUV(gEye,gN,vPxW,pu,fl)+paneTilt*vec2(.31,.60)+(vec2(variation,pxH(bay+vec2(41.3,7.9)))-.5)*vec2(.016,.05)*(1.-gLod)*(1.-uNight);
    gTint=vec4(skT,gFr);
    gReflect=vec3(1.);
    #else
    gReflect=skyGlass(gEye,gN,vPxW,skT,gFr,aa,fl+pu.y);
    #endif
    gReflect*=(.8+.25*light)*(1.-gLod*(home?1.:mix(.3,1.,uNight)));
    // Every pane sits a little out of true, so the reflection breaks into facets. Low floors mirror the street, high ones the sky.
    float day=1.-uNight,storey=fl+pu.y;
    if(!home)gReflect*=mix(1.,(.72+.56*pxH(bay+vec2(3.7,29.1)))*mix(.72,1.45,S(2.,24.,storey)),day);
    /* balcony sashes */
    if(home){
    // One flat after the other instead of a ribbon of glass: a wide living room sash, a bedroom sash, the louvre of the
    // outdoor unit and painted wall between them. Neighbours are mirrored around their shared wall, the back of a block has
    // smaller windows. The bearing of a wall picks flat width and proportions, so the blocks of a complex agree.
    // Every edge is a box filter over the pixel: far away the bays melt into their mean and do not shimmer.
    // Widths, shares and colours are estimated (추정). One unit across is a pane of about 1.6 m.
    // public/props/apt-blocks.js puts the party wall fins on the same lines, so wide comes from whole numbers only.
    vec2 bearing=floor(abs(gN.xz)*97.+.5);
    float plan=pxH(bearing+vec2(3.7,8.1)),wide=5.+mod(bearing.x+bearing.y*2.,3.),unit=floor(vMapUv.x/wide);
    float s=vMapUv.x-unit*wide,w=max(gFw.x,.002),hw=max(gFw.y,.002);
    if(mod(unit,2.)>.5)s=wide-s;
    bool back=gN.z<-.3;
    // living room from a.x to a.y, bedroom from a.z to a.w, louvre from b.x to b.y
    vec4 a=back?wide*vec4(.10,.34,.56,.78):vec4(.17,wide*(.50+.06*fract(plan*7.)),0.,wide-.82);
    if(!back)a.z=a.y+.24;
    vec2 b=back?vec2(wide-.62,wide-.26):vec2(wide-.72,wide-.22);
    vec4 at=clamp((s-a)/w+.5,0.,1.);
    vec2 lv=clamp((s-b)/w+.5,0.,1.);
    float living=at.x-at.y,bed=at.z-at.w,slats=lv.x-lv.y;
    float room=s>.5*(a.y+a.z)?1.:0.;
    // The height of the floor in metres names the flat. It is the same all over one strip.
    float rise=clamp(dot(vx,yx)/max(dot(vx,vx),1e-12),1.2,2.6),row=floor((vPxW.y-(vMapUv.y-.2)*rise)/1.5+.37);
    float own=pxH(vec2(unit*3.+11.,mod(row,512.)*7.+plan*50.)),two=pxH(vec2(unit*5.+room*2.+29.,mod(row,512.)*3.+plan*70.));
    float lod=S(.10,.42,w);
    // Sash frames: white or silver aluminium, some bronze. A leaf is about 0.9 m wide.
    float from=room>.5?a.z:a.x,span=room>.5?a.w-a.z:a.y-a.x,leaves=max(2.,floor(span/.58+.5));
    float leaf=span/leaves,d=abs(fract((s-from)/leaf+.5)-.5)*leaf;
    float post=clamp((.026-d)/w+.5,0.,1.)*min(1.,.052/w);
    vec2 e=vec2(.2+.045,.96-.035),ry=clamp((vMapUv.y-e)/hw+.5,0.,1.);
    float glass=(living+bed)*(ry.x-ry.y),sash=(living+bed)*(1.-(1.-post)*(ry.x-ry.y));
    glass*=1.-post;
    vec3 metal=own<.56?vec3(.63,.635,.62):own<.80?vec3(.34,.35,.355):vec3(.085,.062,.048);
    metal=mix(metal,vec3(.45,.45,.44),lod);
    float up=clamp((vMapUv.y-.2)/.76,0.,1.),in1=(s-from)/span;
    // Behind the glass: sheer curtains, a blind let down part of the way, one curtain drawn, or nothing.
    float end=.15+.6*fract(two*13.7),soft=hw*1.3+.01;
    float veil=two<.17?1.:two<.40?S(end-soft,end+soft,up):two<.58?1.-S(end-w/span,end+w/span+.01,fract(own*9.)<.5?in1:1.-in1):0.;
    vec3 cloth=fract(two*31.)<.6?vec3(.36,.355,.335):fract(two*31.)<.85?vec3(.27,.245,.205):vec3(.16,.19,.205);
    cloth*=(two>=.17&&two<.40?1.:.92+.10*sin(s*42.)*(1.-S(.02,.07,w)))*(.80+.25*up);
    veil=mix(veil,.36,lod);
    cloth=mix(cloth,vec3(.30,.293,.27),lod);
    vec3 look=pane*mix(vec3(.88,1.02,1.),vec3(1.05,1.,.94),own)*(.72+.42*fract(own*17.));
    look=mix(look,cloth*(1.-.62*uNight),veil*.62*(1.-.55*gFr));
    // The slab above and the wall beside shade what lies behind them.
    float hood=1.-.38*S(.70,.96,vMapUv.y);
    look*=hood;
    float line=abs(fract((vMapUv.y-.2)*19.)-.5)*2.;
    vec3 fins=vec3(.47,.47,.455)*mix(.56,mix(.30,.86,S(.25,.6,line)),1.-S(.012,.04,hw));
    vec3 wall=vec3(.70,.69,.665)*(.95+.08*pxH(vec2(row,unit)))*(1.-.16*S(.72,.96,vMapUv.y));
    float solid=clamp(1.-glass-sash-slats,0.,1.);
    diffuseColor.rgb=wall*solid+look*glass+metal*(1.-.25*S(.7,.96,vMapUv.y))*sash+fins*hood*slats;
    gPm=glass*(1.-.72*veil)*gWm;
    gReflect*=glass*(1.-.30*veil)*hood;
    gSr=mix(.46,.88,clamp(solid+.5*slats,0.,1.));
    gSm=.05;
    paneTilt*=glass;
    }else
    /* /balcony sashes */
    if(gs==1){
      vec3 pitch=max(gFw.xyy,vec3(.002));
      vec3 width=vec3(.09,.022,.022);
      vec3 dist=abs(pu.xyy-(fl==0.?vec3(0.,.035,.775):vec3(0.,.055,.195)));
      vec3 cover=max(vec3(0.),min(min(width,pitch),.5*(width+pitch)-min(dist,1.-dist)))/pitch;
      vec2 detail=1.-S(vec2(.18,.09),vec2(.46,.27),gFw);
      float joint=cover.x*detail.x;
      float rails=(cover.y+cover.z)*detail.y;
      float open=(1.-joint)*(1.-rails);
      gPm*=open;
      diffuseColor.rgb=mix(steel,pane,gPm)*(1.-.60*joint)+vec3(.26,.266,.252)*rails;
      gReflect*=1.27*mix(.74,1.,gPm)*mix(.14,1.,open);
      gTrim=vec3(.078,.083,.084)*rails*(1.-.96*uNight);
    }else{
      float top=1.-S(.0,.058,abs(pu.y-.965));
      float frame=1.-S(.002,.017+gFw.y*.5,abs(pu.y-.27));
      float mullion=1.-S(.001,.021+gFw.x*.5,min(pu.x,1.-pu.x));
      float fine=1.-S(.05,.18,max(gFw.x,gFw.y));
      float bar=frame*fine*min(1.,.02/max(.001,gFw.y));
      float seal=max(mullion*min(1.,.052/max(.001,gFw.x)),top)*fine;
      gPm*=1.-.9*bar;
      steel=mix(steel,vec3(.056,.065,.067),bar*.74);
      float edge=1.-S(.001,.022+gFw.y*.5,abs(pu.y-.285));
      diffuseColor.rgb=mix(steel,pane,gPm)*(1.-.4*seal)+vec3(.106,.11,.114)*(edge*.8+top*.37)*fine;
      gReflect*=mix(.15,1.,gPm)*(1.-.75*max(seal,bar));
    }
    /* office skins */
    // Each tower has its own skin by day: glass tint, opaque panels in front of the floor slabs, and piers every second or third bay.
    // Shares and colours are estimated. The panels end at the painted rail, so the bars of tower-fins.js close them.
    if(!home&&vT45>=256.&&day>.01&&fl>0.){
    int id=t45Cell(vMapUv).x;
    // steps of the golden ratio keep neighbours, which follow each other in the tile, apart in tone and panel
    float skin=fract(float(id)*.754878+.35),dye=fract(float(id)*.618034),beat=t45Sample(id,-41,-31);
    if(gs!=1&&gs!=2){
    vec3 glassDye=dye<.30?vec3(1.02,1.01,.97):dye<.48?vec3(.80,1.,1.2):dye<.64?vec3(.80,1.07,1.02):dye<.76?vec3(1.15,.98,.80):dye<.90?vec3(1.28,1.27,1.25):vec3(.58,.6,.64);
    glassDye=mix(vec3(1.),glassDye,day);
    // Clear, bronze, silver and smoked glass is grey in itself, only the blue and green panes colour the sky they show.
    float ash=(dye<.30?.62:dye<.48?.12:dye<.64?.3:.78)*day;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.21,.72,.07))),ash);
    gReflect=mix(gReflect,vec3(dot(gReflect,vec3(.21,.72,.07))),ash);
    diffuseColor.rgb*=glassDye;
    gReflect*=glassDye;
    }
    // aluminium, white panel, granite, dark metal, back-painted glass, or none: the glass runs past the slab
    vec4 face=skin<.24?vec4(.40,.415,.43,.35):skin<.40?vec4(.60,.60,.585,.05):skin<.56?vec4(.41,.385,.345,0.):skin<.68?vec4(.075,.08,.088,.3):vec4(diffuseColor.rgb*1.35+.035,.1);
    if(gs==2&&skin<.40)face=vec4(.30,.265,.225,0.);
    float tall=gs==1?.195:.27;
    float slab=skin<.84?bandShare(gUV.y,tall,gFw.y):0.;
    // ribbon windows on a third of them: the panel also hangs down from the slab above
    if(fract(skin*17.)<.34&&skin<.68)slab=max(slab,bandShare(gUV.y+.24,.24,gFw.y));
    float every=beat<.40?0.:beat<.70?2.:3.,wide=skin>=.40&&skin<.56?.36:.24;
    float pier=every<1.||gs==2||skin>=.68&&skin<.84?0.:bandShare((gUV.x+.5*wide)/every,wide/every,gFw.x/every);
    float cover=(1.-(1.-slab)*(1.-pier))*day;
    // a dirty upper edge below the rail, and panels that never match exactly
    float grime=1.-.16*S(.4,1.,pu.y/tall)*(1.-gLod)*step(pu.y,tall);
    vec3 plate=face.rgb*(.94+.12*pxH(bay+vec2(19.3,2.6)))*grime;
    diffuseColor.rgb=mix(diffuseColor.rgb,plate,cover);
    gReflect*=1.-(skin>=.68?.55:.92)*cover;
    gTrim*=1.-cover;
    gPm*=1.-cover;
    gSr=mix(gSr,.62,cover);
    gSm=mix(gSm,face.a,cover);
    }
    /* /office skins */
    // Brushed metal cap, gasket and contact shade on the existing grid.
    // Work from the bay rather than a new world grid to avoid double frames.
    float closeUp=home?0.:1.-S(.022,.093,max(gFw.x,gFw.y));
    if(closeUp>.001){
      if(uTrace>1.5){
        // Narrow deposits collect under the top seal and above the sill.
        float run=pxH(vec2(floor(pu.x*28.),variation));
        float film=S(.60,.94,run)*(1.-S(.18,.8,1.-pu.y))*(1.-S(.009,.035,gFw.x));
        glassDust=(.22*film+.51*(1.-S(.0,.086,abs(pu.y-.28)))+.18*(1.-pu.y))*gPm*closeUp;
        paneTilt+=vec2(pu.x-.5,.5-pu.y)*(.018*variation*closeUp);
      }
      float edgeX=pu.x<.5?pu.x:pu.x-1.;
      float post=gs==1?.045:gs==2?.028:gs==4?.024:.058;
      float border=abs(edgeX)-post;
      float px=max(.002,gFw.x*.48);
      float rubber=1.-S(.005,.011+px,abs(border));
      float bevel=1.-S(.003,.011+px,abs(edgeX+post-.014));
      float shadow=(1.-S(.012,.066,border))*S(-.003,.012,border);
      float rail=1.-S(.001,.016+gFw.y*.42,abs(pu.y-.949));
      float lip=max(rubber*min(1.,.012/px),rail);
      float visible=max(lip,bevel*min(1.,.01/px))*closeUp;
      float block=(.5*shadow+.62*lip)*closeUp;
      diffuseColor.rgb*=1.-block;
      diffuseColor.rgb+=vec3(.205,.217,.22)*bevel*closeUp*min(1.,.01/px);
      gPm*=1.-.95*visible;
      // Reveal the aluminium return on the side facing the camera.
      float facing=dot(gEye.xz,vec2(gN.z,-gN.x));
      float returnWidth=.012+.037*abs(facing);
      float side=S(.0,.01,border)*(1.-S(returnWidth,returnWidth+px,border));
      side*=closeUp*S(-.13,.09,sign(edgeX)*facing);
      float seat=1.-S(.012,.09,1.-pu.y);
      float recess=closeUp*seat*(1.-rail);
      // Partly drawn roller shades one layer behind the exposed glass.
      // Mask off the opaque slab, top rail and the night room schedule.
      float blindEnd=.17+.65*fract(variation*5.19);
      // Back wall sits behind the mullions. A shared floor shade keeps
      // adjacent bays related while vertical partitions move with parallax.
      float facingRoom=max(.32,dot(gN,gEye));
      float sideRay=dot(gEye.xz,vec2(gN.z,-gN.x))/facingRoom;
      float backX=pu.x-.38*sideRay;
      float recessLight=S(.03,.23,min(backX,1.-backX));
      float room=closeUp*gPm*(1.-gFr)*(1.-uNight);
      if(uTrace>1.5 && room>.01){
        // Adjacent half-bays share the same office behind their mullion.
        vec2 coord=gUV*vec2(.5,1.);
        vec2 slope=vec2(sideRay,gEye.y/facingRoom);
        float seed=pxH(floor(coord)+vec2(9.71,7.5));
        vec3 interior=officeInterior(fract(coord),slope,seed,max(px,gFw.y));
        diffuseColor.rgb*=mix(vec3(1.),interior,.75*room);
      }else{
        diffuseColor.rgb*=1.-room*(1.-recessLight)*.31;
      }
      float screenY=pu.y-.097*gEye.y/max(.32,dot(gN,gEye));
      float cover=S(blindEnd-gFw.y,blindEnd+gFw.y+.004,screenY);
      float curtain=step(.62,variation)*step(.5,abs(fl))*gPm*(1.-uNight)*closeUp*(1.-gFr);
      float weighted=curtain*cover;
      float hem=1.-S(.004,.014+gFw.y,abs(screenY-blindEnd));
      vec3 fabric=mix(vec3(.15,.166,.165),vec3(.27,.244,.202),light);
      diffuseColor.rgb=mix(diffuseColor.rgb,fabric*(1.-.58*hem),weighted*.61);
      gReflect*=1.-weighted*.31;
      diffuseColor.rgb*=1.-.46*recess;
      diffuseColor.rgb=mix(diffuseColor.rgb,steel*.43,side);
      gReflect*=1.-block;
      gReflect*=1.-max(.8*side,.52*recess);
    }
  `);
  section(px[2], 'sharedGlass', `
    #ifdef USE_ROUGHNESSMAP
    #undef vRoughnessMapUv
    gReflect*=skyGlass(texelRoughness.rb,gTint.rgb,gTint.a);
    #endif
    vec3 paneN=normalize(vPxN);
    paneN=normalize(paneN+vec3(paneN.z*paneTilt.x,paneTilt.y,-paneN.x*paneTilt.x));
    gReflect=streetReflection(uBlock,gReflect,vPxW,paneN,gWm*gPm*(1.-gLod));
    roughnessFactor+=.14*glassDust;
    if(uTrace>1.5){
      float lum=dot(gReflect,vec3(.21,.72,.07));
      gReflect=mix(gReflect,vec3(lum),.22*(1.-uNight)*gPm);
    }
    gReflect*=1.-.47*glassDust;
    gReflect+=gTrim;`);
  between(px[4], 'vec2 pBlk=floor(vPxW.xz*.04);', 'float cLt=r11Lit',`
    int pSd=tgd?wCl.x:int(pBlk.x)*37+int(pBlk.y)*97,pBay=int(floor(vMapUv.x*uRS.x));
  `);
  between(px[4], 'float dz=clamp(hp.z/uRD,0.,1.);','vec3 rc;',`
    float h1=t45Sample(pSd,pBay,pRow+203),h2=t45Sample(pSd,pBay,pRow-83),h3=t45Sample(pSd,pBay,pRow+97),cl=0.;
  `);
  // Use the hit on the existing interior box for a recessed entrance.
  // Keep the original window schedule. A dim edge light makes the sill
  // readable after closing, without turning every office light back on.
  between(px[4], 'ib=step(1.-bd,lu.y);','if(ib>.5)rc=',`
    if(tgd&&pRow==0&&d2<19600.){
      // The hall behind the glass runs on along the wall, 4.4 m deep: a stone tiled floor, square lamps in the ceiling and a panelled
      // back wall with, every 7.6 m, two lifts, a floor directory and a plant. One ray in metres finds it. Sizes and colours are estimates.
      float hallT=min(4.4/rz,ry>0.?(3.-lu.y*3.6)/ry:lu.y*3.6/-ry),hx=dot(vPxW,T)+rx*hallT,hy=lu.y*3.6+ry*hallT,hz=rz*hallT/4.4;
      float w=.0011*sqrt(d2)+.0014*hallT,seen=1.-S(.05,.16,w);
      vec3 warm=mix(vec3(1.,.72,.47),vec3(1.,.92,.8),h2),wallC=mix(vec3(.36,.31,.255),vec3(.50,.505,.49),t45Sample(pSd,3,11));
      float lamps=0.;
      if(hz>.995){
      rc=wallC*(.93+.1*t45Sample(int(floor(hx/1.2)),int(floor(hy/.75)),pSd));
      vec2 cut=vec2(abs(fract(hx/1.2)-.5)*1.2,abs(fract(hy/.75)-.5)*.75);
      rc*=1.-.45*seen*S(-w,w,max(cut.x-.596,cut.y-.371));
      float q=mod(hx,7.6),lift=abs(abs(q-1.85)-.85);
      // lifts: dark surround, two brushed leaves, a lit number over the door
      rc=mix(rc,vec3(.055,.052,.05),S(-w,w,.56-lift)*S(-w,w,2.2-hy));
      rc=mix(rc,vec3(.33,.335,.34)*(.8+.3*S(0.,2.1,hy)+.12*cos(lift*9.))*(1.-.7*seen*(1.-S(.004,.01+w,lift))),S(-w,w,.45-lift)*S(-w,w,2.1-hy));
      lamps+=.5*seen*S(-w,w,.11-lift)*S(-w,w,.035-abs(hy-2.32));
      // directory: a dark board with rows of small names
      vec2 o=vec2(4.55-q,hy-1.65);
      float board=S(-w,w,.42-abs(o.x))*S(-w,w,.52-abs(o.y)),row=step(.55,fract(hy*11.))*step(-.33,o.x)*step(o.x,-.05+.3*t45Sample(int(floor(hy*11.)),pSd,5));
      rc=mix(rc,mix(vec3(.05,.055,.065),vec3(.42),row*seen*step(abs(o.y),.42)),board);
      // plant: a pale pot and a fan of long leaves
      vec2 l=vec2(q-6.3,hy-.45);
      float a=atan(l.x,l.y)*2.9+.5,reach=.62+.5*t45Sample(int(floor(a)),pSd,17),r1=length(l);
      float blade=.02+.075*sin(3.1416*min(1.,r1/reach))-abs(fract(a)-.5)/2.9*r1;
      rc=mix(rc,vec3(.045,.085,.035)*(.6+.9*t45Sample(int(floor(a)),pSd,29)+.5*r1),S(-w,w,blade)*S(-w,w,reach-r1)*step(-.05,l.y));
      rc=mix(rc,vec3(.5,.49,.46),S(-w,w,.19-abs(l.x))*S(-w,w,.48-hy));
      // light from the ceiling lies on the upper wall, a dark skirting closes it below
      rc*=(.72+.42*S(1.,2.9,hy))*(1.-.6*S(-w,w,.1-hy));
      }else if(ry>0.){
      rc=vec3(.66,.655,.64);
      vec2 c=abs(fract(vec2(hx/1.6,hz*4.4/1.45))-.5)*vec2(1.6,1.45);
      lamps=S(-w,w,.17-max(c.x,c.y));
      }else{
      vec2 c=abs(fract(vec2(hx,hz*4.4)/.6)-.5)*.6;
      rc=mix(vec3(.30,.29,.27),wallC,.4)*(1.-.35*seen*S(-w,w,max(c.x,c.y)-.295));
      // daylight falls in by the glass
      rc*=1.+1.6*(1.-nP)*(1.-S(.05,.5,hz));
      }
      rc*=1.-.35*nP;
      cl=lamps;
      gReflect+=warm*(rc*mix(.27,.10,nP)+lamps*.42)*pm*(1.-S(6400.,19600.,d2));
      // Lobbies stay lit after dark, warmer and stronger than the rooms above them (level by eye).
      float dusk=S(.5,.95,uNight);
      cLt=max(cLt,dusk);
      lt=mix(lt,warm*.85,dusk);
      ib=0.;
    }
  `);
  between(px[4], '}else{float rv=.56+.62*','totalEmissiveRadiance=lt*cLt*rv', 't45Sample(pSd,pBay,pRow+203);');
  section(px[4],'dayReflection','totalEmissiveRadiance+=gReflect;');
}
