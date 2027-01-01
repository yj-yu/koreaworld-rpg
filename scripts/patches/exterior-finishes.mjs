// Reapply the readable shader sections after changing this file. No runtime patching.
import { scans } from './surface-scans.mjs';
import { applyShopRooms } from './shop-rooms.mjs';
import { applyStreetFacades } from './street-facades.mjs';
import { applyShopSpill } from './shop-spill.mjs';
import { applyFacadeOpenings } from './facade-openings.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const path = new URL('../../public/data/streamer-shaders.json', import.meta.url);
const shader = JSON.parse(readFileSync(path, 'utf8'));
const { wall, shop, ui } = shader;
function section(pair, id, code) {
  const start = '/* ' + id + ' */', end = '/* /' + id + ' */';
  const part = start + '\n' + code.trim().replace(/^ +/gm, '') + '\n' + end;
  const old = pair[1], a = old.indexOf(start), b = old.indexOf(end);
  if (a < 0 && b < 0) pair[1] = old + '\n' + part;
  else if (a >= 0 && b > a) pair[1] = old.slice(0, a) + part + old.slice(b + end.length);
  else throw Error(id);
}

// Upgrade the previous single ground-level mask. The wall keeps seven custom samplers.
if (!ui.pbr.includes('exterior_finishes')) {
  if (!wall[1][1].includes('float stBase=') || !wall[0][1].includes('tStreetWear')) throw Error('Unexpected wall shader');
  ui.pbr.push('exterior_finishes');
  wall[0][1] = wall[0][1].split('uniform sampler2D tStreetWear;')[0].trimEnd();
  wall[1][1] = wall[1][1].split('float stBase=')[0].trimEnd();
  shop[6][1] = shop[6][1].split('totalEmissiveRadiance+=vec3(.052')[0].trimEnd();
}
// The HD atlas contains brick, freeing the legacy slot for the panorama.
wall[0][1]=wall[0][1].replace('vec3 r02Brk(vec3 c,vec2 m,vec2 dx,vec2 dy){vec3 a=',
  'float hdBrick(vec2 m,vec2 dx,vec2 dy);vec3 r02Brk(vec3 c,vec2 m,vec2 dx,vec2 dy){float hd=hdBrick(m,dx,dy);if(hd>=0.)return c*hd;vec3 a=');
// Pack the legacy facade hooks once. Keep UVs and their unwrapped gradients
// intact. The two 512px arrays have different hardware colour transfers.
if (!wall[0][1].includes('uniform highp sampler2DArray tR01Colour')) {
  ui.pbrM = ui.pbrM.filter(([key]) => key !== 'wall');
  ui.pbrB = ui.pbrB.filter(([set]) => set !== 0);
  ui.r01[0]='uR01Giwa,uR01Granite,uWallRough,tR01Colour,tR01Data,uR01Fac,tR01BrickA,tR01At';
  wall[0][1]=wall[0][1]
    .replace('uniform sampler2D tR01GiwaA,tR01GiwaN,tR01GranA,tR01GranN;',
      'uniform highp sampler2DArray tR01Colour,tR01Data;uniform float uWallRough;')
    .replace('dx*.5,dy*.5).r,m,S(3.,4.,l)', 'dx*.5,dy*.5).b,m,S(3.,4.,l)');
  for (const [i,layer] of [[1,'Colour'],[4,'Data']]) {
    wall[i][1]=wall[i][1]
      .replace(/textureGrad\(tR01Giwa[AN],rfU,/, 'surfaceRead(tR01'+layer+',vec3(rfU,0.),')
      .replace(/textureGrad\(tR01Gran[AN],wlU,/, 'surfaceRead(tR01'+layer+',vec3(wlU,1.),');
  }
}
// Surface detail 5000 marks solid painted wood (pavilion columns,
// rails and beams). Keep lighting, rain and snow but skip the facade
// classification that treats saturated red paint as a brick wall.
if (!wall[1][1].includes('float wFinish=')) {
  wall[1][1]=wall[1][1]
    .replace('float wQb=', 'float wFinish=step(.5,abs(vR01D-5000.));float wQb=')
    .replace('wFc=(1.-step(.45', 'wFc=wFinish*(1.-step(.45')
    .replace('float wD=step(-.5', 'float wD=wFinish*step(-.5');
}
if (!wall[1][1].includes('wFc=wFinish*') || !wall[1][1].includes('wD=wFinish*'))
  throw Error('Expected wall finish masks');

section(wall[0], 'finishes', `
${scans}
// Array layers have no gradient. Pass the original two-dimensional
// derivatives so their mip and anisotropic filtering match the 2D maps.
vec3 surfaceRead(highp sampler2DArray source,vec3 uv,vec2 dx,vec2 dy){
  return textureGrad(source,uv,dx,dy).rgb;
}
uniform float uExterior,uCladding;
float hdBrick(vec2 m,vec2 dx,vec2 dy){
  if(uCladding<.5)return -1.;
  const float k=1.;
  vec3 albedo=readScan(vec2(0.,1.),m*k,dx*k,dy*k).tint;
  return dot(vec3(.30,.58,.12),albedo);
}
vec2 exteriorCell(float id,vec2 uv,vec2 dx,vec2 dy){
  vec2 cell=vec2(mod(id,4.),3.-floor(id*.25));
  vec2 coord=(cell*256.+4.+fract(uv)*248.)/1024.;
  return surfaceRead(tR01At,coord,dx*.2421875,dy*.2421875).rg;
}`);

// Tile frequencies are multiples of 1/8192 so a change of local origin preserves phase.
// Material choice is constant per facade. Ground height comes from surfaceDetail,
// except for special tags which carry no reliable height above the building base.
section(wall[1], 'masonry', `
float stBase=max(0.,vR01D),footBase=stBase;
#ifdef USE_MAP
// Columns of an open ground floor carry a fixed tag here and the height of the ground in uv.x.
if(wfw.y<1e-4&&abs(vR01D-2.)<.01&&abs(vMapUv.x-.06)>1e-4&&abs(vR01W.y-vMapUv.x-3.)<4.)footBase=max(0.,vR01W.y-vMapUv.x);
#endif
vec2 stAxis=abs(rN.x)>abs(rN.z)?vec2(0.,1.):vec2(1.,0.);
vec2 stFacade=vec2(dot(vR01L.xz,stAxis),vR01L.y);
vec2 stFX=dFdx(stFacade),stFY=dFdy(stFacade);
float stFoot=max(length(stFX),length(stFY));
vec2 wallSlope=vec2(0.);
float stMix=0.,stRough=.8,stRelief=0.;
if(wD>.5&&wWm<.99&&uExterior>.5&&stFoot<.065){
  vec2 lay=vec2(float(wCl.x),floor(vColor.r*83.));
  #ifdef FACADE_RELIEF
  // A reveal carries the number and the colour of its wall (facade-relief.js), so both are laid with the same bricks.
  if(vPane.w<-.5){lay.y=floor(vPane.y+.5);lay.x=floor(lay.y/128.);lay.y-=lay.x*128.;}
  #endif
  float seed=trH(lay);
  float id;
  if(rPl>.5)id=seed<.52?4.:5.;
  else if(wQb>.5)id=seed<.64?0.:1.;
  else if(wQt>.5)id=wBk.r>wBk.b*1.35?3.:2.; // brown tile is laid like brick, pale tile in squares (estimated)
  else if(poured>.5)id=6.;
  else if(wA==0){float a=claddingOf(vColor.rgb).a;id=a>1.5?6.:a>.9?8.:a>.4?4.:3.;}
  else if(wKind>=0.)id=wKind>1.5?6.:wKind>.7?8.:4.;
  else if(wA==6)id=8.;
  else id=seed<.33?9.:(seed<.66?6.:3.);
  // Courses per repeat, counted in the atlas: cell 0 has 20 courses of 8 bricks, cell 1 has 21 of 6, cell 3 has 10 of 4 tiles.
// A Korean brick is 190 by 57 mm with 10 mm joints. These rates give courses of 73, 66 and 73 mm.
float k=id==0.?.6875:id==1.?.71875:id==3.?1.375:id==4.?.84375:id==5.?1.25:(id==6.||id==7.?.25:1.);
  stMix=(1.-S(.012,.052,stFoot*max(1.,k)))*(1.-wWm)*(1.-wS)*(1.-wTrim);
#ifdef FACADE_RELIEF
// Reveals, sills and copings are 5 to 20 cm wide. A scan made for whole walls only speckles them.
if(poured>.5)stMix*=.15;
#endif
  // Further away the scan is gone, but the slab joints still draw a faint grid. Their share of a pixel sets how dark they are.
  if(id==4.&&stMix<.99){
    vec2 slab=stFacade*vec2(.875,1.75)+vec2(.31,.06),cut=min(fract(slab),1.-fract(slab))/vec2(.875,1.75);
    vec2 px=max(vec2(length(vec2(stFX.x,stFY.x)),length(vec2(stFX.y,stFY.y))),vec2(.004));
    vec2 line=(1.-S(px*.4,px,cut))*min(vec2(1.),.011/px);
    float far=(1.-stMix)*(1.-S(.045,.065,stFoot))*(1.-wWm)*(1.-wTrim)*(1.-wS);
    diffuseColor.rgb*=1.-far*(.7*max(line.x,line.y)-.14*(trH(mod(floor(slab),vec2(7168.,14336.))+1.3)-.5));
  }
  if(stMix>.001){
    // Granite slabs take the plain grain cell. The joints are drawn below, one straight grid (about 1.14 by 0.57 m, estimated).
    vec2 finish=exteriorCell(id==4.?7.:id,stFacade*k,stFX*k,stFY*k);
    float relief=finish.r-.502;
    // Joints are the bright parts of cells 0 and 1, but they lie behind the face of the brick.
stRelief=id<2.?.012*min(relief,.1)-.006*S(.12,.28,relief):relief*.016;
    stRough=finish.g;
    vec3 body=diffuseColor.rgb;
    if(rPl>.5)body=mix(body,mix(vec3(.20,.195,.19),vColor.rgb*.60,.35),.80);
    else if(wQb>.5)body=mix(body,wBk*vec3(.88,.82,.79),.84);
    else if(wQt>.5)body=mix(body,wBk,.74);
    vec3 finishColor=body*max(.38,1.+relief*(wQt>.5?1.:id<6.&&id!=4.?2.75:1.85));
    if(id<2.)finishColor=mix(finishColor,vec3(.45,.414,.374),S(.17,.31,relief));
    // Pores, mineral flecks and vertical weathering follow the same
    // scanned coordinates, including the dominant-axis frame on side walls.
    vec2 panelRate=id==4.?vec2(.875,1.75):id==7.?vec2(.5,.625):vec2(.75,1.);
    vec2 panel=stFacade*panelRate+vec2(id==4.?.31:seed,.06);
    vec2 panelID=mod(floor(panel),8192.*panelRate);
    if(uCladding>.5){
      // Preserve contiguous brick courses. Granite can change at panel cuts.
      // Quantised metres per repeat avoid a pop when the 8192 m anchor moves.
      bool brick=id<2., stone=id==4.||id==5., render=id==6.||id==9.||id==3.;
      // The scan of split stone brings its own small joints: they broke every slab into rubble. Slabs take the plain scan.
      vec2 tile=brick?vec2(0.,1.):id==5.?vec2(1.):render||stone?vec2(0.):vec2(1.,0.);
      float scale=brick?1.:stone?.43505859375:render?.5:.462890625;
      vec2 phase=vec2(seed,fract(seed*13.7));
      if(id==4.)phase+=vec2(trH(panelID+1.3),trH(panelID+8.1));
      SurfaceSample finishScan=readScan(tile,stFacade*scale+phase,stFX*scale,stFY*scale);
      if(id==4.)finishScan.tint*=1.+.3*relief;
      float influence=(1.-S(.018,.06,stFoot))*(wQt>.5?.28:1.);
      vec3 mineral=clamp(finishScan.tint*finishScan.tint,.24,2.45);
      vec3 base=brick?mix(body,vec3(.255,.142,.1),.5):body;
      if(brick){
        base=mix(base,vec3(.34,.295,.257),.55*S(1.32,2.45,mineral.b));
        mineral=clamp(mix(vec3(1.),mineral,.59),.56,1.46);
      }
      finishColor=mix(finishColor,base*mineral,influence*(brick?.96:stone?.90:.77));
      wallSlope=finishScan.slope*influence*(brick?1.22:.92);
      stRelief*=1.-.95*influence;
      stRough=mix(stRough,(stone?.56:brick?.76:.79)+finishScan.rough,influence);
    }else if(uScans>.5&&id>=4.&&id!=5.){
      vec2 rate=id==8.?vec2(.5,.375):vec2(.5);
      // Change the texture origin at actual panel cuts. Mortar hides the
      // discontinuity while uninterrupted render keeps a continuous sample.
      vec2 shift=id==6.||id==9.?vec2(seed):vec2(trH(panelID+1.3),trH(panelID+8.1));
      SurfaceSample cement=readScan(vec2(1.,0.),stFacade*rate+shift,stFX*rate,stFY*rate);
      float amount=(id==4.?.31:id==8.?.48:.62)*(1.-S(.014,.047,stFoot));
      vec3 grain=mix(vec3(dot(cement.tint,vec3(.25,.6,.15))),cement.tint,.72);
      finishColor*=mix(vec3(1.),clamp(grain*grain,.39,1.78),amount);
      wallSlope=cement.slope*amount;
      stRough+=amount*(cement.rough+.28*(1.-grain.g));
    }
    // Split granite, precast panels and ribbed concrete. Only the opaque
    // material gets joints. Existing brick and mosaic courses keep their scale.
    if(id==4.||id==7.||id==8.){
      vec2 cell=panelID;
      vec2 uv=fract(panel);
      vec2 edge=min(uv,1.-uv)/panelRate;
      float joint=min(edge.x,edge.y);
      float aw=max(.001,.5*length((edge.x<edge.y?vec2(stFX.x,stFY.x):vec2(stFX.y,stFY.y))));
      float width=id==4.?.005:.009;
      float grout=(1.-S(width-aw,width+aw,joint))*min(1.,width/aw);
      float bevel=1.-S(width,width+.016+aw,joint);
      float cut=trH(cell)-.5;
      float tint=trH(cell+3.7)-.5;
      float drip=trN(vec2(stFacade.x*4.,mod(cell.y,1024.)));
      float trail=S(.48,.88,drip)*(1.-S(.01,.64,1.-uv.y));
      // Break the uniform grey with stone grain and oxidised vertical runs.
      finishColor*=vec3(1.+.14*tint,1.+.044*tint,1.-.08*tint)*(1.+(id==4.?.11:.21)*cut);
      finishColor*=1.-trail*vec3(.18,.21,.24);
      // Opposed bevels catch different light at each panel joint.
      vec2 dir=sign(.5-uv);
      vec2 normalCut=edge.x<edge.y?vec2(dir.x,0.):vec2(0.,dir.y);
      float flank=bevel*(1.-grout)*min(1.,.014/aw);
      wallSlope-=normalCut*.49*flank;
      finishColor*=1.-.64*grout-.13*bevel-.17*flank*normalCut.y;
      stRelief-=.007*bevel+.003*grout;
      stRough+=.13*cut+.18*grout+.08*trail;
    }
    // Low-frequency exposure remains legible when the scan mips out.
    float weathering=trN(stFacade*vec2(.875,.5)+seed*31.);
    float erosion=trN(stFacade*vec2(13.,.75)+seed*11.);
    // Keep wear on the opaque finish. Use the same two metre-space noise fields as the
    // original wall, so even a long facade needs no extra sampler or screen-space history.
    float porous=id<2.?1.:id==6.||id==9.?.82:id==4.||id==5.?.33:.51;
    float exposure=(.56+.44*fract(seed*7.43))*(.48+.52*porous);
    float runoff=sillProfile.z*(.32+.68*S(.19,.80,erosion*.67+weathering*.33));
    float dust=S(.41,.79,weathering*.75+erosion*.25);
    float track=S(.49,.82,erosion)*(.32+.68*dust);
    float soil=exposure*(.44*dust+.48*track);
    float wash=runoff*(.76+.24*exposure);
    finishColor*=1.+(.28*weathering+.095*erosion-.1875)*(id<2.?.46:1.);
    finishColor*=(1.-vec3(.60,.72,.82)*soil)*(1.-vec3(.60,.66,.71)*wash);
    // Light mineral residue surrounds a drying streak and collects on recessed mortar.
    // Damp surfaces lose the pale edge before they lose the dark centre.
    float mortar=id<2.?S(.045,.23,relief):0.;
    float crust=porous*exposure*(1.-clamp(uWet,0.,1.))*(.58*mortar*dust+1.12*runoff*(1.-runoff)+.21*track);
    finishColor=mix(finishColor,vec3(.52,.482,.413),crust*.58);
    stRough+=.13*runoff+.11*(weathering-.5)+.18*crust+.09*soil;
    if(uTrace>1.5){
      // Wind-driven rain follows cap ends and panel edges. Porous mortar
      // darkens more than a sealed slab and retains a rougher finish.
      float seam=min(fract(panel.x),1.-fract(panel.x))/panelRate.x;
      float bead=1.-S(.004,.023+stFoot,seam);
      float dirt=trN(vec2(stFacade.x*5.,stFacade.y*.375)+seed*17.);
      float wick=S(.31,.83,.68*dirt+.32*erosion);
      float splash=1.-S(.09,.52+.41*weathering,stBase);
      float wet=uWet*clamp(.22+.58*wick+.34*splash+.51*runoff+.34*bead,0.,1.);
      float absorb=S(.42,.86,stRough);
      finishColor*=1.-vec3(.16,.18,.19)*(bead*wick+splash*.74)
                     -wet*(.15+.23*absorb);
      stRough=mix(stRough,.28+.22*absorb,wet);
      wallSlope+=vec2((dirt-.5)*.16,(erosion-.5)*.06)*(wet+.38)*wick;
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,finishColor,stMix*(1.-.30*wSp));
  }
  if(stBase<3.6&&stMix>.001){
    vec2 q=vec2(stFacade.x*.25,stBase*.25);
    float patina=trH(vec2(mod(floor(q.x),2048.)*.703125,13.+stAxis.x*31.));
    float mark=10.+floor(patina*6.);
    float stretch=mix(1.,1.55,fract(patina*19.))*(mark==10.||mark==13.?1.75:1.);
    float span=mark==11.?1.65:1.;
    vec2 uv=vec2((fract(q.x)-.5)*span+.5,q.y*stretch*span);
    float edge=abs(uv.x-.5);
    float contact=.32*(1.-S(0.,.48,stBase));
    float fade=(1.-S(.38,.49,edge))*(1.-S(.74,.89,uv.y));
    vec2 scale=vec2(.25,.25*stretch)*span;
    float stain=exteriorCell(mark,uv,stFX*scale,stFY*scale).r*fade;
    vec3 aged=mark==11.?mix(diffuseColor.rgb,vec3(.55,.53,.48),stain*.19):
      diffuseColor.rgb*(1.-stain*(mark==14.?vec3(.87):vec3(.49,.42,.53)));
    diffuseColor.rgb=mix(diffuseColor.rgb,aged*(1.-contact),stMix);
  }
  // Foot of the wall. footBase follows the ground along the wall, so nothing here climbs on a slope: all of it stays
  // below 0.65 m, and window glass and trims are left out. Heights, shares and colours are estimated.
  // Lanes are drawn 9 to 12 cm above the bare ground, so y counts from the lane surface.
  float footMix=(1.-S(.03,.065,stFoot))*(1.-wWm)*(1.-wTrim);
  if(footBase<.65&&footMix>.001){
    float x=stFacade.x,y=footBase-.10,fine=trN(vec2(x*7.,seed*9.+3.)),damp=trN(vec2(x*.25,seed*5.+11.));
    float grit=trN(vec2(x*31.,y*24.)),near=1.-S(.006,.02,stFoot),kind=footBase==stBase?trH(vec2(float(wCl.x)*1.7,9.)):0.;
    vec3 c=diffuseColor.rgb;
    // Two houses in three have a cement band trowelled over the joint, 5 to 20 cm high, its top edge by hand.
    float lip=kind<.34?-1.:.05+.20*(kind-.34)+.022*(trN(vec2(x*1.5,seed*3.))-.5)+.012*(fine-.5);
    float edge=.003+stFoot*.6,band=1.-S(lip-edge,lip+edge,y);
    c*=1.-.40*step(0.,lip)*(1.-S(lip,lip+.018+stFoot,y))*(1.-band);
    c=mix(c,vec3(.235,.228,.212)*(.78+.22*damp+.4*(grit-.5)*near),band*.92);
    wallSlope.y+=.7*band*S(lip-.03-edge,lip,y);
    // Street dirt thrown up by the rain: a ragged edge 15 to 50 cm high. It dulls dark stone and darkens light render.
    float top=.13+.26*trN(vec2(x*1.125,seed*7.))+.12*fine;
    float soil=S(0.,1.,1.-y/top)*(.86+.5*(grit-.5)*near);
    c=mix(c,mix(c,vec3(.085,.077,.064),.5)*.72,clamp(soil,0.,.9));
    float moss=S(.60,.78,damp)*(1.-S(.03,.14+.26*fine,y))*S(.25,.6,grit*.55+fine*.45);
    c=mix(c,vec3(.074,.080,.043)*(.6+.8*grit),moss*.55);
    // Where wall and ground meet little sky light arrives.
    c*=1.-.5*(1.-S(0.,.17+stFoot,footBase));
    // Dry weeds rooted in the joint, in short runs.
    float tuft=S(.62,.78,trN(vec2(x*.875+3.,seed*13.)))*near;
    if(tuft>.01&&footBase<.3)for(int k=0;k<2;k++){
      float h=footBase,s=(x+h*h*(k==0?1.6:-2.1))*(k==0?34.:23.),n=mod(floor(s),1024.),g=trH(vec2(n,float(k)+7.));
      float tall=tuft*(.06+.24*g*g),blade=1.-S(.55,1.,abs(fract(s)-.5)*2.+h/tall);
      c=mix(c,mix(vec3(.10,.125,.045),vec3(.27,.225,.115),trH(vec2(n,float(k)+19.)))*(.35+2.5*h),blade);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,c,footMix);
  }
}
wQb*=1.-stMix;
wQt*=1.-stMix;`);
// Pane masks separate dielectric glass from frames and opaque cladding.
// Rebuild these blocks before appending finishRoughness and sharedGlass.
Object.assign(ui.mats.glass, { r: .34, mt: .04 });
// The original roughness UV and map UV share the same T45 transform.
wall[2][1] = `#ifdef USE_MAP
if(uWallRough>.5)roughnessFactor*=texture(tR01Data,vec3(vMapUv,2.)).g;
#endif
roughnessFactor=mix(mix(mix(mix(mix(mix(roughnessFactor,mix(mix(max(wRg,.46),.18,wWm),.58,wLod),wFc),.8,rRf),.58,rPl),rRg,rCo),mix(.56,.18,wWm),wSp),.55,wS);`;
wall[3][1] = 'metalnessFactor=mix(metalnessFactor,mix(mix(wMt,.04,wWm),.08,wLod),wFc)*(1.-wS*.85);';
shader.px[2][1] = 'roughnessFactor=mix(max(roughnessFactor,.31),mix(max(gSr,.4),.18+.18*gLod,gPm),gWm);';
shader.px[3][1] = 'metalnessFactor=mix(metalnessFactor,mix(gSm,.04,gPm),gWm);';

// Seoul roads are crowned toward their edges, so rain leaves a thin film on
// most asphalt while deeper water survives in wheel depressions and beside
// the curb. This is illustrative material behaviour, not surveyed drainage.
const roadColor = shader.road[1];
if (!roadColor[1].includes('float rdDrain=')) {
  const oldTracks = 'rdPud=wt*.22+gtr*.18;';
  if (!roadColor[1].includes(oldTracks)) throw Error('Unexpected road track puddles');
  roadColor[1] = roadColor[1].replace(oldTracks,
    'float rdDrain=gtr*(.26+.08*mac);rdPud=wt*.23+rdDrain;');
}
if (!roadColor[1].includes('S(.50,.70,mac+rdPud)')) {
  const oldPools = 'rdPud=max(S(.45,.67,mac+rdPud)*uWet,rdSl*.45);';
  if (!roadColor[1].includes(oldPools)) throw Error('Unexpected road pool threshold');
  roadColor[1] = roadColor[1].replace(oldPools,
    'rdPud=max(S(.50,.70,mac+rdPud)*uWet,rdSl*.45);');
}

if (!roadColor[1].includes('1.+stGrain*1.85')) {
  roadColor[1] = roadColor[1].replace('vec3(.95,.97,1.03)', 'vec3(1.03,1.,.96)')
    .replaceAll('1.+stGrain*1.45', '1.+stGrain*1.85')
    .replace('rdWt*=1.-mhM;', 'rdWt*=1.-mhM;stRoad*=1.-mhM;');
}

const endGrid = roadColor[1].indexOf('\n}\n// Sidewalk ribbon');
// Rectangular asphalt repairs were drawn here until December 2026. They read as pasted squares, so take them out.
const startRepair = roadColor[1].indexOf('else if(pick>.82)');
if (endGrid < 0 || startRepair > endGrid) throw Error('Unexpected road wear grid');
roadColor[1] = roadColor[1].slice(0, startRepair < 0 ? endGrid : startRepair).trimEnd()
  + roadColor[1].slice(endGrid);

// The worker retains sidewalk collisions on authored timber and stone.
// Ordinary ribbon UV.x is distance from the kerb in metre units. The
// pavilion uses local metres offset by -16 (timber) or -32 (stone).
const deck = `if(isWalk>.5&&vRdUv.x< -8.){
  bool wood=vRdUv.x> -24.;
  float grain=trN(vRdUv*vec2(1.4,31.));
  float tone=wood ? .89+.22*grain : .94+.12*trN(vR01L.xz*11.);
  diffuseColor.rgb=vColor.rgb*mix(1.,tone,1.-S(.014,.055,rdFw));
  stPaved=0.;
  rdRough=wood ? .71 : .85;
  rdSn=(.75+.25*mac);
}else `;
const walk = 'if(isWalk>.5){\n  float cw=vRdUv.x,cl=vRdUv.y;';
const anchor = 'float walkHeight=0.,walkSeal=0.;';
const from = roadColor[1].indexOf(anchor), to = roadColor[1].indexOf(walk,from);
if (from<0 || to<0) throw Error('Expected sidewalk material');
const oldDeck=roadColor[1].slice(from+anchor.length,to).trim();
if (oldDeck && !oldDeck.startsWith('if(isWalk>.5&&vRdUv.x< -8.)'))
  throw Error('Unexpected section before the sidewalk material');
roadColor[1]=roadColor[1].slice(0,from+anchor.length)+'\n'+deck+roadColor[1].slice(to);

// Perturb around the actual road normal so hills and banking keep their slope.
// Pixel footprint and material masks soften the aggregate on worn or wet roads.
const roadNormal = shader.road[3];
roadNormal[1] = roadNormal[1]
  .replace('S(.015,.05,rdFw)', 'S(.025,.11,rdFw)')
  .replace('vec3 n=normalize(vec3(stPbr.x*.65,1.,-stPbr.y*.65));', 'vec3 bump=mat3(viewMatrix)*vec3(stPbr.x,0.,-stPbr.y);')
  .replace('normal=normalize(mix(normal,mat3(viewMatrix)*n,rdFade*stRoad));',
    'normal=normalize(normal+(bump-normal*dot(bump,normal))*rdFade*1.12);');

// Surface gradients in view space (Mikkelsen, as in Three.js bump mapping).
// Retain metric derivatives so a 4 mm rib stays the same height when the
// camera approaches or turns. Filter near silhouettes and tile boundaries.
const roadBump = roadNormal[1].indexOf('}else if(rdAsp>.1)');
if (roadBump < 0) throw Error('Unexpected asphalt normal block');
roadNormal[1] = `float stHeight=.013*stGrain*(1.-walkSeal)+.018*walkHeight;
vec2 stSlope=vec2(dFdx(stHeight),dFdy(stHeight));
vec3 dxP=-dFdx(vViewPosition),dyP=-dFdy(vViewPosition);
if(stPaved>.001){
  vec3 tx=cross(dyP,normal),ty=cross(normal,dxP);
  float area=dot(dxP,tx);
  vec3 grade=(stSlope.x*tx+stSlope.y*ty)*sign(area)/max(abs(area),.000001);
  float damp=stPaved*(1.-rdSn)*(1.-.44*rdPud);
  normal=normalize(normal-grade*(damp*inversesqrt(1.+9.*dot(grade,grade))));
`+roadNormal[1].slice(roadBump);

// Under a wet film the joints stay rougher than sealed tile tops.
// Only exposed asphalt collects smooth pools. Keep painted lines and pavers
// textured, even when uWet reaches 1. Retain the snow and slush masks.
shader.road[2][1] = `vec3 stPbr=vec3(0.);
#ifdef USE_ROUGHNESSMAP
stPbr=(texelRoughness.rgb-.502)*(stNear*stRoad);
stPbr.xy=mix(stPbr.xy,roadScan.xy*1.65,.74*grainMix);
#endif
if(stRoad>.0){
  float polish=stNear*(.04+.085*rdWt+.075*mac);
  rdRough=clamp(rdRough+.32*stPbr.b+roadScan.z-stRoad*(polish+.22*stOil),.56,1.);
}
float rdFilm=mix(.60,.26,rdPud);
if(rdRough>=0.)roughnessFactor=mix(mix(rdRough,.82-.11*walkSeal,stPaved),mix(.64,rdFilm,stRoad),uWet);
if(isWalk>.5){
  float pores=clamp(-stGrain*1.25-walkHeight*.44+dot(walkSlope,walkSlope),-.12,.18);
  roughnessFactor=clamp(roughnessFactor+stPaved*(pores+.16*(mac-.5))+uWet*(.07-.10*walkSeal-.12*rdPud),.36,.98);
}
roughnessFactor=mix(roughnessFactor,mix(.69,.37,uWet)+.21*chips,coat);
roughnessFactor=mix(mix(roughnessFactor,.44,rdSl),.55,rdSn);`;
section(wall[1], 'sillEdge', `
diffuseColor.rgb*=1.-.58*sillProfile.y;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.38,.39),.85*sillProfile.x);
`);
section(wall[2], 'finishRoughness', `
roughnessFactor=mix(roughnessFactor,clamp(stRough,uTrace>1.5?.27:.50,.94),.84*stMix*(1.-wSp));
roughnessFactor=mix(roughnessFactor,.32,sillProfile.x);`);
section(wall[4], 'finishNormals', `
vec2 gradFinish=vec2(dFdx(stRelief),dFdy(stRelief));
vec3 finishX=-dFdx(vViewPosition),finishY=-dFdy(vViewPosition);
if(stMix>.001){
  vec3 tx=cross(finishY,normal),ty=cross(normal,finishX);
  float area=dot(finishX,tx);
  vec3 grade=(gradFinish.x*tx+gradFinish.y*ty)*sign(area)/max(abs(area),1e-8);
  vec3 bump=mat3(viewMatrix)*vec3(stAxis.x*wallSlope.x,wallSlope.y,stAxis.y*wallSlope.x);
  grade-=bump-normal*dot(normal,bump);
  float damp=stMix*(1.-.55*wSp);
  normal=normalize(normal-grade*(damp*inversesqrt(1.+6.*dot(grade,grade))));
}`);

// Give occupied panes a brighter ceiling and a soft falloff. Keep all original
// occupancy, shutter, sign and window masks. Do not add point lights per building.
applyShopRooms(shader);
section(wall[5], 'windowLights', `
if(wWm>.5&&uNight>.32&&wLod<.95){
  float lamp=S(.35,.70,wFu.y)*(1.-S(.73,.88,wFu.y));
  float center=1.-S(.04,.32,abs(wFu.x-mix(.28,.72,w1)));
  totalEmissiveRadiance*=1.+(lamp*(.25+.72*center)-.27*(1.-S(.21,.52,wFu.y)))*S(.32,.84,uNight)*(1.-wLod);
}`);
applyStreetFacades(shader, section);
applyFacadeOpenings(shader.wall);
applyShopSpill(shader);
writeFileSync(path, JSON.stringify(shader));
