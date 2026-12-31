// Wooded mountains as one closed canopy, and what lies under it.
//   terrain[0]  crowns(): one dome per 7.5 m cell, the size of an oak or pine crown on a Seoul hill (estimate).
//   terrain[1]  leaf litter on the forest floor, less lying snow under the trees, crowns seen from about 450 m,
//               a steadier line between lawn and paving.
//   terrain[3]  the light follows each crown.
//   terrain[5]  vertex shader: distant wooded ground rises to the crowns, so ridges get a wooded outline.
//   terrain[6]  no sheen on leaves and grass.
// Colours by season are estimates by eye. Species stands are estimates, not a survey.
// Run with --write to install, or without it to check. Then npm run shaders and commit data/shaders.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const file = new URL('../../public/data/streamer-shaders.json', import.meta.url);
const original = readFileSync(file, 'utf8'), data = JSON.parse(original), T = data.terrain;
const OPEN = '/* wood */', CLOSE = '/* /wood */\n';
const strip = s => { for (let i; (i = s.indexOf(OPEN)) >= 0;) s = s.slice(0, i) + s.slice(s.indexOf(CLOSE, i) + CLOSE.length); return s; };
const block = code => OPEN + '\n' + code.trim() + '\n' + CLOSE;
const before = (s, mark, code) => { assert.equal(s.split(mark).length, 2, 'expected once: ' + mark); return s.replace(mark, () => block(code) + mark); };

T[0] = before(strip(T[0]), '/* surface scans */', `
#define KR_CANOPY
// The paved squares share this text without the season of the ground.
#ifndef KR_SEASON
uniform vec3 uSgT;uniform float uSgA;
#endif
// Nearest crown of a 7.5 m cell: offset from its stem in crown radii, height of the dome, and two random numbers.
vec3 crowns(vec2 p,out vec2 pick){
  vec2 c=floor(p),f=p-c,at=vec2(0.);
  float best=9.;
  pick=vec2(.5);
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
    vec2 g=vec2(float(i),float(j)),n=mod(c+g,1024.)+.5;
    float a=trH(n),b=trH(n+vec2(37.,11.)),r=.62+.3*trH(n+71.);
    vec2 d=(f-g-.12-.76*vec2(a,b))/r;
    float q=dot(d,d);
    if(q<best){best=q;at=d;pick=vec2(fract(a*7.3+b),fract(b*5.7+a*3.1));}
  }
  return vec3(at/max(1.,sqrt(best)),sqrt(max(0.,1.-best)));
}
`);

// Leave the litter before apron paving, the snow under trees before
// snow ageing, and the crowns before the coastal surface calculation.
let main = strip(T[1]);
main = before(main, 'if(apron>.001){', `
float woodBare=step(2.,uSgT.x),woodFall=(1.-woodBare)*clamp(uSgA*2.857,0.,1.);
if(tFm>.001){
  // Oak leaves of past autumns cover the floor in every season. Moss, sedge and soil show in patches.
  float px=length(fwidth(vTrL.xz)),near=1.-S(.03,.12,px);
  float tone=clamp(dot(tB,vec3(.3,.55,.15))*13.,.4,1.9);
  float leaf=trN(r03(vTrL.xz,11.,1024.))*.55+trN(r03(vTrL.xz,23.,1024.)+4.7)*.45;
  vec3 litter=mix(vec3(.092,.062,.04),vec3(.172,.123,.082),tMi*.5+tMs*.5);
  litter=mix(litter,litter*mix(vec3(.45,.4,.36),vec3(1.5,1.52,1.56),leaf),near);
  litter=mix(litter,vec3(.07,.05,.034)*(.7+.6*tMi),S(.62,.82,tCn)*.6);
  tB=mix(tB,litter*mix(1.,tone,.55),tFm*mix(mix(.62,.9,woodFall),.95,woodBare)*(1.-.45*(1.-woodBare)*S(.5,.72,tMs)));
}
`);
main = before(main, '// Days after a fall', `
// Trees hold and shade the snow of the cold heights: patches on the floor, whole cover only while it snows.
trSn*=mix(1.,.12+.6*S(.5,.7,tMs*.6+tCn*.4),tFm*(1.-uSnow));
`);
main = before(main, '// The open sea outside Seoul', `
float canopyK=0.;
vec3 crownN=vec3(0.);
{
  float away=length(cameraPosition-vTrW);
  // Lanes, yards and the shade between houses are not drawn far off. Their mean tone there is
  // an estimate by eye, so that the city does not stand on pale, empty ground.
  tL*=mix(vec3(1.),vec3(.55,.58,.62),tU*(1.-w0)*(1.-max(gM,tRk))*(1.-trSn)*(1.-uNight)*S(900.,2000.,away));
  if(uTrace>1.5){
    // North-facing folds retain moisture. Thin soils expose warmer dry
    // grass on ridges, while sheltered hollows collect darker green turf.
    float shelter=S(.24,.8,.48*tMc+.32*tMs+.2*tCn-.32*tN.z);
    float clearGround=(1.-trSn)*(1.-w0)*(1.-woodBare);
    float grass=tG*(1.-tFm)*(1.-max(gM,tRk))*clearGround;
    tL*=mix(vec3(1.),mix(vec3(.91,.84,.72),vec3(.47,.77,.68),shelter),grass*(1.-woodFall));
    // Reduce direct light through forest gaps before distant crowns take
    // over. Keep bare rock visible on steep, exposed faces.
    float rock=max(gM,tRk);
    float under=tFm*(1.-rock)*(1.-S(300.,690.,away));
    float cover=S(.15,.82,.42*tMc+.34*tCn+.24*tMs);
    tL*=mix(vec3(1.),vec3(.57,.69,.60)*(1.-.46*cover),under*clearGround);
    float granite=rock*(1.-w0)*(1.-trSn);
    vec3 coolStone=mix(vec3(.81,.83,.85),vec3(.43,.52,.49),shelter);
    tL*=mix(vec3(1.),coolStone*(.84+.24*gEx),granite);
  }
  canopyK=tFm*S(400.,760.,away)*(1.-.9*max(tRk,gM));
  if(canopyK>.002){
    float px=length(fwidth(vTrL.xz))/7.5,fine=1.-S(.2,.75,px);
    float stand=S(.5,.66,trFL(vTrL.xz,.0061,vec2(3.1))+.1*(tN.y-.9)+.0002*vTrW.y);
    float share=mix(.07,.72,stand),pine=share;
    vec2 pick=vec2(.5);
    vec3 dome=vec3(0.,0.,.62);
    if(fine>.002){dome=crowns(r03(vTrL.xz,1./7.5,1024.),pick);pine=mix(share,step(pick.y,share),fine);}
    float clump=trN(r03(vTrL.xz,.041,1024.)),v=mix(.5,pick.x,fine)*.65+clump*.35;
    vec3 oak=mix(vec3(.03,.056,.016),vec3(.07,.104,.03),v);
    vec3 gold=mix(mix(vec3(.118,.041,.016),vec3(.158,.078,.023),S(.2,.55,v)),vec3(.066,.074,.026),S(.58,.8,v));
    oak=mix(oak,gold,woodFall);
    oak=mix(oak,mix(vec3(.056,.046,.038),vec3(.1,.081,.065),v),woodBare);
    vec3 tree=mix(oak,mix(vec3(.02,.04,.021),vec3(.036,.062,.03),v),pine);
    float gap=mix(.36,.58,woodBare*(1.-pine));
    tree*=mix(.86,mix(gap,1.16,S(0.,.85,dome.z)),fine)*(.86+.28*tMc);
    float white=trSn*mix(.5,.42,pine)*mix(.8,S(.35,.95,dome.z),fine);
    tree=mix(tree,WSN*.9,white);
    if(uTrace>1.5){
      // Shade the overlap between neighbouring crowns, not the tips.
      float gapShade=(1.-S(.03,.78,dome.z))*fine;
      tree*=mix(vec3(1.),vec3(.69,.76,.82),gapShade*(1.-white));
    }
    tL=mix(tL,tree*mix(1.,.72,wetHere),canopyK);
    crownN=vec3(dome.x,0.,dome.y)*fine*mix(.95,.6,woodBare)*canopyK;
  }
}
`);
T[1] = main;
T[3] = before(strip(T[3]), 'if(pW>.001)normal=', `
if(canopyK>.002){pN=mix(pN,tN,canopyK)+crownN;pW=max(pW,canopyK);}
`);
while (T.length < 5) T.push('');
T[5] = block(`
#ifdef USE_COLOR
{
  float wood=clamp((color.g-max(color.r,color.b)-.07)*25.,0.,1.)*(1.-smoothstep(.385,.42,color.g));
  if(wood>0.){
    vec3 ground=(modelMatrix*vec4(position,1.)).xyz;
    // Green from the bank can reach the bed. Keep the 3.55 m Han
    // clear, easing back to full crowns from 4 to 8 m elevation.
    // Beyond the river bounds restore coastal woods over 1 km.
    vec2 edge=abs(ground.xz-vec2(2000.,1000.))-vec2(21500.,6500.);
    float dry=max((ground.y-4.)*.25,max(edge.x,edge.y)*.001);
    transformed.y+=7.*wood*smoothstep(0.,1.,dry)*smoothstep(480.,860.,distance(ground,cameraPosition));
  }
}
#endif
`);
T[6] = block(`
{
  // Leaves and grass trap light. A smooth sheet of ground glares against the sun, and washed whole hills out.
  float matte=max(canopyK,.85*tG)*(1.-wM)*(1.-.7*wetHere)*(1.-max(tRk,gM));
  reflectedLight.directSpecular*=1.-matte;
  reflectedLight.indirectSpecular*=1.-matte;
  if(uTrace>1.5){
    // Less open sky at the foot of a stand or in a rock joint.
    float cracks=max(gM*gFr,tRk*(1.-tCk));
    float shaded=max(tFm*(1.-canopyK)*(.6+.4*tCn),cracks);
    float blocked=shaded*(1.-trSn)*(1.-wM);
    reflectedLight.indirectDiffuse*=1.-.38*blocked;
    reflectedLight.indirectSpecular*=1.-.52*blocked;
  }
}
`);

const packed = JSON.stringify(data);
if (process.argv.includes('--write')) writeFileSync(file, packed);
else assert.ok(original === packed, 'run node scripts/patches/mountain-forest.mjs --write, then npm run shaders');
console.log('mountain-forest: ' + (original === packed ? 'in place' : 'written'));
