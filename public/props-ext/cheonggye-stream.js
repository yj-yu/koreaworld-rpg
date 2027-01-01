// Cheonggyecheon up close (청계천): coursed granite walls with ivy, slab paving, a shallow clear stream over pebbles, silver grass, reeds and
//   pussy willow on the banks, boulders, riffles, stepping stones, stairs from the street and railings along the top of the walls.
// The channel itself (levels, banks, where the stairs and stepping stones are, what a foot stands on) belongs to src/cheonggyecheon.js,
//   which hands it over in group.userData.cgc. This module only dresses it:
//   skins    the two channel materials get their surface in the shader, so walls, paving and water cost no triangle and no draw call
//   solids   boulders, riffle rocks, stepping stones, stairs and railings near the viewer, one mesh with the wall material (+1 draw)
//   track    the cycle tracks on both banks (청계천 자전거 전용도로) where the survey has them, on the pavement (+1 draw)
//   plants   alpha-tested cards from textures/cheonggye_plants.webp near the viewer, one instanced mesh (+1 draw)
// Real figures: 40 cm of water on average (landscapeperformance.org), 42 stairs and 10,419 lights on 5.84 km (sisul.or.kr). Block sizes,
//   which plants stand where, lamp pitch, railing and riffle positions are estimates. Season follows lib/tree-season.js.
// The street above the walls (railing gaps at the bridges, railings along the decks, cycle tracks): data/cheonggye-track.json, made by
//   scripts/lib/cheonggye-street.mjs. The place of the tracks is surveyed; their colour, lines and symbols are estimates.
// Textures: scripts/textures/build-cheonggye.mjs (drawn, no photographs). Loaded by sign-extras.js, follows the player by itself.
import { cullToView } from './view-cull.js';
import { uploadTransforms } from '../npc/instance-uploads.js';
import { fold, reeds } from './brook-mesh.js';
import { arch, edges, mouth } from './stream-mouth.js';
import { bareAt, foliageAt } from '../lib/tree-season.js';
import { nextTurn } from '../lib/build-turn.js';
const { floor, min, max, sin, cos, abs, hypot, PI, round } = Math;

// The model of Mojeongyo carries the railings of the plaza section up to here (public/data/landmarks-meta.json).
export const RAIL = 108;
const INTO = .9;
export const RANGE = 130, NEAR = 52, MOVE = 18, PIECE = 10, CAP = 520, CAP_AT = 420, LAMP = 9, RIFFLE = 46;
export const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^ Math.imul(c | 0, 83492791); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
// Riffles: the same sum in the water shader puts the broken water where the rocks lie.
export const riffleAt = k => k * RIFFLE + 9 * sin(k * 2.399);

// Tile walls, in metres along the stream. north: only on the left bank (좌안), else on both. From city records:
//   procession  정조대왕 능행반차도 between Gwanggyo and Jangtonggyo, 192 x 2.4 m, 5,120 tiles of 30 cm (sisul.or.kr, mediahub.seoul.go.kr)
//   culture     문화의 벽 just above Ogansugyo, five ceramic works 2.5 m high (hankookilbo.com, 2005-09-14); saekdong 색동벽 just below it, 18 x 1.5 m
//   wishes      소망의 벽 between Hwanghakgyo and Biudanggyo, 50 m on both banks, 2.2 m high
// The metre where each one starts, its height over the walkway and the five abstract patterns are estimates; no artist's work is copied.
export const ART = [{ id: 'procession', a: 396, b: 588, y0: .75, y1: 3.15, north: true }, { id: 'culture', a: 2692, b: 2750, y0: .7, y1: 3.2, north: true }, { id: 'saekdong', a: 2797, b: 2815, y0: .9, y1: 2.4, north: true }, { id: 'wishes', a: 4165, b: 4215, y0: .6, y1: 2.8, north: false }];
// Three kinds of stone facing, as the city names them (Gwanggyo stone, castle stone, embankment stone); where one gives way to the next is an estimate.
export const REACH = [2100, 4032];
// Three piers of the old elevated road left standing (존치교각) just below the mouth of Seongbukcheon, the last one without its head (photograph of a walker, December 2026); the exact metres and sizes are estimates.
export const PIERS = [4465, 4487, 4508], SIDE = -3;
const F1 = v => v.toFixed(3), IN = (k, m = 0) => `p.x>${F1(ART[k].a - m)}&&p.x<${F1(ART[k].b + m)}&&y>${F1(ART[k].y0 - m)}&&y<${F1(ART[k].y1 + m)}`;

const VARY = 'varying vec3 cgP;varying vec3 cgC;varying vec3 cgW;\n';
const VERT = [['#include <common>', '#include <common>\n' + VARY], ['#include <begin_vertex>', '#include <begin_vertex>\ncgW=(modelMatrix*vec4(position,1.)).xyz;']];
const HEAD = VARY + `uniform sampler2D tCg;uniform float uCgNight,uCgGreen,uCgTime,uCgWet,uCgSnow;
float cgH(vec2 p){p=mod(p,vec2(977.,613.));return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// Running bond of blocks w long and h high: distance to the nearest joint, and a number for the block.
vec3 cgBond(vec2 p,float w,float h,float loose){
  float row=floor(p.y/h),x=p.x/w+cgH(vec2(row,3.))*7.,id=floor(x),f=x-id,a=loose*cgH(vec2(id,row)),b=loose*cgH(vec2(id+1.,row));
  float dx=min(abs(f-a),abs(1.+b-f))*w,fy=fract(p.y/h);
  if(f<a)id-=1.;
  return vec3(dx,min(fy,1.-fy)*h,cgH(vec2(id*1.7,row+11.)));
}
`;
const PROC = `uniform sampler2D tCgArt;
const vec2 CG_CELL=vec2(.125,.25);
// One cell of the figure sheet; q in cells, slopes from outside so the picture has no seams where cells meet.
vec3 cgFig(vec2 cell,vec2 q,vec2 span,vec2 gx,vec2 gy){vec2 s=CG_CELL*span;return texture2DGradEXT(tCgArt,vec2(cell.x,3.-cell.y)*CG_CELL+clamp(q,vec2(.01),vec2(.99))*s,gx*s,gy*s).rgb;}
// Ranks of the procession: q metres from the upstream lower corner of the picture.
vec3 cgProc(vec2 q,vec2 gx,vec2 gy){
  const float W=.48;vec2 u=q/W,id=floor(u),f=u-id;
  float mid=0.;
  for(int i=0;i<3;i++){ // palanquins with their guard, two ranks high
    float c=i==0?148.:i==1?196.:262.;vec2 o=(u-vec2(c,1.45))/vec2(8.,2.);
    if(abs(id.x+.5-c-4.)<4.6){mid=1.;if(o.x>0.&&o.x<1.&&o.y>0.&&o.y<1.)return cgFig(vec2(0.,3.),o,vec2(4.,1.),gx/W/vec2(8.,2.),gy/W/vec2(8.,2.));}
  }
  if(mid>.5&&id.y>.5&&id.y<3.5)return vec3(1.);
  if(id.y<.5||id.y>3.5){u.x=q.x/.31;id.x=floor(u.x);f.x=u.x-id.x;} // people on foot walk closer together
  float h=cgH(id+vec2(5.,2.)),g=cgH(vec2(floor(id.x/9.),id.y+31.)),n=cgH(id*1.3+vec2(17.,9.));vec2 cell;
  if(id.y<.5||id.y>3.5)cell=n<.14?vec2(floor(h*4.),2.):n<.3?vec2(4.+floor(h*4.),3.):vec2(floor(g*4.)+floor(h*4.),0.);
  else if(id.y>1.5&&id.y<2.5){if(n<.38)return vec3(1.);cell=g<.3?vec2(4.+floor(h*2.),2.):n<.5?vec2(6.+floor(h*2.),2.):vec2(floor(h*7.99),1.);}
  else{if(n<.16)return vec3(1.);cell=g<.24?vec2(floor(h*4.),2.):n<.34?vec2(floor(h*8.),0.):vec2(floor(h*6.),1.);}
  bool foot=id.y<.5||id.y>3.5;vec2 k=vec2(foot?.68:1.02,1.02);f=(f-.5)*k+.5+vec2(foot?.02:0.,0.)+vec2(.05*(cgH(id+71.)-.5),.07*(cgH(id+43.)-.5));
  if(f.x<0.||f.x>1.||f.y<0.||f.y>1.)return vec3(1.);
  vec2 per=k/vec2(foot?.31:W,W);
  return cgFig(cell,f,vec2(1.),gx*per,gy*per);
}
`;
// Kinds as in src/cheonggyecheon.js: 0 paving at street level, 1 coping, 2 wall, 3 walkway, 4 bank, 5 bed, 6 boulder, 7 steel, 8 dressed stone
const STONE = `#include <color_fragment>
float cgK=floor(vColor.a*12.75+.5),cgRough=.9,cgMetal=0.;
vec3 cgTilt=vec3(0.),cgGlow=vec3(0.);
{
  vec2 p=cgP.xy;
  vec2 pdx=dFdx(p),pdy=dFdy(p),fw=abs(pdx)+abs(pdy);
  float px=max(fw.x,fw.y),fine=1.-smoothstep(.006,.03,px),mid=1.-smoothstep(.04,.2,px),midX=1.-smoothstep(.06,.3,fw.x),midY=1.-smoothstep(.05,.2,fw.y);
  vec3 c;
  vec2 big=vec2(texture2D(tCg,cgW.xz*.021).r,texture2D(tCg,p*vec2(.052,.017)+.37).r);
  float lamp=abs(fract(p.x/${LAMP.toFixed(1)})-.5)*${LAMP.toFixed(1)};
  if(cgK<1.5){ // paving, coping
    vec3 b=cgK<.5?cgBond(cgW.xz,.6,.3,0.):cgBond(vec2(p.x,.2),1.2,1.,0.);
    float j=cgK<.5?min(b.x,b.y):b.x,t=texture2D(tCg,cgW.xz*.8).r;
    c=mix(vec3(.215,.208,.196),vec3(.3,.29,.272),b.z*.75+.5*(big.x-.3))*(.72+.56*t);
    c*=1.-.45*mid*(1.-smoothstep(.003,.009+px,j));
    if(cgK>.5)c*=1.12;
  }else if(cgK<2.5){ // the retaining wall: rough coursed granite, stained from the top, mossy at the foot, ivy over the coping
    float y=p.y,top=vColor.r*10.,down=top-y,r2=step(REACH0,p.x),r3=step(REACH1,p.x),north=step(.5,vColor.g);
    // sawn ashlar in long courses, then split castle stone under a projecting course, then small embankment stone
    vec2 blk=mix(mix(vec2(1.3,.42),vec2(.74,.4),r2),vec2(.6,.3),r3);float rough=mix(.5,1.,r2);
    float ledge=r2*(1.-r3)*step(down,1.02);if(ledge>.5)blk=vec2(1.5,1.1);
    vec3 b=cgBond(ledge>.5?vec2(p.x,.4+down*.3):p,blk.x,blk.y,mix(.06,.24,r2)*(1.-ledge));
    vec2 q=p*.62+vec2(b.z*5.3,b.z*9.1);
    float t=texture2D(tCg,q).r,e=min(b.x,b.y);
    c=mix(mix(vec3(.25,.244,.23),vec3(.34,.328,.3),1.-r2),mix(vec3(.12,.118,.113),vec3(.215,.21,.198),1.-r3*.35),r2*.9);
    c=mix(c*.72,c*1.12,clamp(b.z*.8+.9*(big.x-.35),0.,1.));
    c=mix(c,c*vec3(1.1,.99,.86),step(.78,fract(b.z*7.7))*.6);
    c*=mix(1.,.5+1.02*t,mix(.55,1.,r2));
    float edge=smoothstep(0.,.05,e);
    c*=mix(1.,.62+.38*edge,mid*rough);
    c=mix(c,vec3(.085,.08,.072),.8*max(midX*(1.-smoothstep(.007,.014+fw.x,b.x)),midY*(1.-smoothstep(.007,.014+fw.y,b.y))));
    c*=mix(1.,.86,(1.-mid)*.5);
    if(fine>.01){
      float a=texture2D(tCg,q+vec2(.012,0.)).r,d=texture2D(tCg,q+vec2(0.,.012)).r;
      cgTilt.xy=vec2(t-a,t-d)*3.6*fine*rough;
      vec2 toward=vec2(b.x<b.y?1.:0.,b.x<b.y?0.:1.);
      cgTilt.y+=(1.-edge)*toward.y*(fract(y/blk.y)>.5?.9:-.9)*fine*rough;
    }
    c*=1.-.62*r2*(1.-r3)*smoothstep(1.4,1.02,down)*step(1.02,down); // shade under the projecting course
    float run=smoothstep(.4,.62,texture2D(tCg,vec2(p.x*.19,y*.012+.11)).r+.18*exp(-down*.6));
    c*=1.-.46*run*(.35+.65*exp(-down*.35));
    float damp=exp(-y*1.5)*(.5+big.y);
    c=mix(c,vec3(.045,.058,.026)*(.6+t),clamp(damp*.95,0.,.8));
    c*=mix(.5,1.,smoothstep(-.02,.55,y));
    // ivy hangs from the coping in curtains of uneven length: leaves in season, bare runners in winter
    float len=mix(5.2,mix(4.2,8.5,uCgGreen),r3)*smoothstep(mix(.42,.3,r3),mix(.6,.46,r3),texture2D(tCg,vec2(p.x*.0037,.71)).r)*(.45+texture2D(tCg,vec2(p.x*.045,.23)).r);
    float hang=len-down+1.5*(texture2D(tCg,p*.21).r-.45)+1.3*(texture2D(tCg,p*vec2(.83,.31)+.4).r-.45);
    for(int i=0;i<1;i++)if(CGCLEAR)hang=-9.;
    if(hang>-.35){
      vec2 lv=p*1.15;
      float leaf=texture2D(tCg,lv).b,far=1.-mid,dens=smoothstep(-.35,1.3,hang)*(.55+.9*texture2D(tCg,p*vec2(.34,.12)+.6).r);
      float green=uCgGreen,bend=texture2D(tCg,p*.83+.3).r-.4,runner=smoothstep(.07,.0,abs(texture2D(tCg,p*vec2(.47,.13)+bend*vec2(.16,.1)+.13).r-.47))*smoothstep(.1,.75,dens),cover=clamp(mix(max(step(1.02-dens*mix(.2,1.02,green),leaf+.12),runner*(1.-green)*.8),dens*mix(.24,.95,green),far),0.,1.);
      vec3 vine=mix(mix(vec3(.07,.058,.047),vec3(.15,.115,.083),leaf),mix(vec3(.028,.06,.014),vec3(.12,.2,.045),leaf*leaf*1.3),green)*(.5+1.2*texture2D(tCg,p*vec2(.13,.17)+.2).r);
      c=mix(c*(1.-.35*dens),vine,cover);
      if(fine>.01)cgTilt.xy=mix(cgTilt.xy,vec2(leaf-texture2D(tCg,lv+vec2(.006,0.)).b,leaf-texture2D(tCg,lv+vec2(0.,.006)).b)*1.4*fine,cover);
    }
    // tile walls: a stone frame, glazed tiles with pale joints, the picture on them
    float art=0.,tile=.3,framed=0.;vec2 o=vec2(0.);
    if(north>.5&&IN0){art=1.;o=vec2(396.,.75);}
    else if(north>.5&&IN1){float s=(p.x-2692.)/12.;if(fract(s)<.8334){art=2.+floor(s);o=vec2(2692.+floor(s)*12.,.7);}}
    else if(north>.5&&IN2){art=7.;tile=.25;o=vec2(2797.,.9);}
    else if(IN3){art=8.;tile=.1;o=vec2(4165.,.6);}
    else if(north>.5&&(OUT0||OUT2)||OUT3)framed=1.;
    if(framed>.5){c=vec3(.3,.295,.28)*(.75+.5*t);cgTilt.xy*=.2;}
    if(art>.5){
      vec2 m=p-o,ti=floor(m/tile),tf=abs(fract(m/tile)-.5)*tile;float hh=cgH(ti+art*7.);
      vec3 pic=vec3(.56,.53,.465);
      if(art<1.5)pic*=mix(vec3(1.),cgProc(m,pdx,pdy),.88);
      else if(art<6.5){ // five abstract ceramic works in relief
        float k=art-2.,sm=1.-smoothstep(.02,.12,px);vec2 v=m-vec2(5.,1.25);float w=0.;
        if(k<.5){vec2 g=abs(fract(m*1.25)-.5);float ring=max(g.x,g.y);w=step(.5,fract(ring*5.+.25*step(.5,cgH(floor(m*1.25)))));pic=mix(vec3(.55,.36,.22),vec3(.78,.7,.56),w);}
        else if(k<1.5){vec2 g=fract(m*.8)-.5,id=floor(m*.8);float a=atan(g.y,g.x)+6.283*cgH(id),d=length(g);w=step(d,.2+.16*cos(a*5.)*step(.35,cgH(id+3.)));pic=mix(vec3(.1,.15,.27),vec3(.86,.8,.62),w);}
        else if(k<2.5){w=.5+.5*sin(m.y*9.+1.6*sin(m.x*.9)+.8*sin(m.x*2.3));pic=mix(vec3(.17,.3,.33),vec3(.7,.75,.7),w);}
        else if(k<3.5){vec2 g=floor(m*vec2(3.,4.)+vec2(0.,.5*floor(m.x*3.)));w=cgH(g+5.);pic=mix(vec3(.42,.2,.13),vec3(.72,.62,.46),w);}
        else{w=.5+.5*cos(length(v*vec2(.7,1.))*9.);pic=mix(vec3(.32,.38,.27),vec3(.82,.79,.7),w);}
        pic*=.72+.5*t;pic*=1.-.18*sm*(1.-abs(2.*w-1.));
      }
      else if(art<7.5){ // the rainbow stripes of a child's hanbok sleeve
        float s=mod(floor(m.x/.25+.001),7.);
        pic=s<.5?vec3(.62,.07,.06):s<1.5?vec3(.86,.62,.09):s<2.5?vec3(.05,.26,.13):s<3.5?vec3(.78,.76,.7):s<4.5?vec3(.06,.13,.4):s<5.5?vec3(.75,.26,.36):vec3(.4,.55,.16);
      }
      else{ // 10 cm tiles, each painted by another hand
        float s=cgH(ti+9.),u=cgH(ti+23.);pic*=u<.2?vec3(.72,.9,1.05):u<.36?vec3(1.05,.86,.66):u<.5?vec3(.78,.98,.76):u<.6?vec3(1.05,.72,.7):vec3(1.);float ink=texture2D(tCg,p*2.3+s*7.).g;
        pic=mix(pic,s<.25?vec3(.35,.5,.62):s<.45?vec3(.75,.5,.3):s<.6?vec3(.42,.55,.34):s<.75?vec3(.68,.33,.32):vec3(.24,.25,.33),smoothstep(.34,.5,ink)*mix(.5,.9,mid));
      }
      float gr=tile*.5-max(tf.x,tf.y),line=(1.-smoothstep(.0015,.004+px*.7,gr))*(1.-smoothstep(tile*.12,tile*.5,px));
      if(art>1.5)pic*=.72;c=pic*(.92+.12*hh);c=mix(c,vec3(.42,.41,.385),line*.75);
      c*=mix(.8,1.,smoothstep(0.,.5,big.y+.25));cgTilt.xy=(vec2(cgH(ti+1.),cgH(ti+2.))-.5)*.035*mid;cgRough=.4;
    }
    cgGlow=c*vec3(1.,.66,.36)*uCgNight*4.6*exp(-lamp*lamp*.26)*exp(-abs(y-.35)*.95);
  }else if(cgK<3.5){ // the walkway: worn slabs, a kerb of long stones at the water
    float kerb=smoothstep(3.16,3.17,p.y);
    vec3 b=kerb>.5?cgBond(vec2(p.x,.2),1.3,1.,0.):cgBond(p.yx,.62,.42,0.);
    float j=kerb>.5?min(b.x,abs(p.y-3.17)):min(b.x,b.y),t=texture2D(tCg,cgW.xz*.71+b.z).r;
    c=mix(vec3(.185,.176,.16),vec3(.27,.256,.232),b.z*.7+.8*(big.x-.35));
    c=mix(c,vec3(.31,.302,.285)*(.8+.3*b.z),kerb);
    c*=.66+.68*t;
    // further down the path is a jointless red-brown paving between the same kerbs
    float plain=step(REACH0,p.x)*(1.-kerb);c=mix(c,mix(vec3(.185,.125,.1),vec3(.2,.165,.128),step(REACH1,p.x))*(.62+.8*texture2D(tCg,cgW.xz*1.9).r)*(.8+.6*big.x),plain);
    // Seongbukcheon (metres from 22770): green-grey asphalt for walkers and bicycles
    c=mix(c,vec3(.12,.142,.122)*(.72+.56*texture2D(tCg,cgW.xz*2.3).r)*(.85+.4*big.x),step(2e4,p.x));plain=max(plain,step(2e4,p.x));
    if(vColor.g<.1&&p.x>25250.){ // the red cycle path of the lower reach (from metre 2480): dashed yellow middle, pale borders
      float edge=max(1.-smoothstep(.16,.19+px,p.y),smoothstep(2.81-px,2.84,p.y)),dash=step(fract(p.x/5.),.6)*(1.-smoothstep(.05,.07+px,abs(p.y-1.5)));
      c=mix(vec3(.34,.105,.095)*(.76+.48*texture2D(tCg,cgW.xz*2.3).r)*(.85+.4*big.x),vec3(.42,.4,.35),edge);c=mix(c,vec3(.6,.42,.12),dash*.85);
    }
    if(p.x>23838.&&p.x<23926.){ // pale slabs of the plaza and in front of the seats, with loose groups of dark ones (metres 1068 to 1156)
      vec3 v=cgBond(p,.9,.6,0.);float u=texture2D(tCg,cgW.xz*.71+v.z).r,dark=step(.62,v.z)*smoothstep(.44,.5,texture2D(tCg,floor(p/vec2(.9,.6))*.037).r);
      c=mix(mix(vec3(.3,.292,.275),vec3(.37,.36,.34),v.z),vec3(.15,.147,.142),dark)*(.72+.52*u);c*=1.-.4*mid*(1.-smoothstep(.003,.008+px,min(v.x,v.y)));
    }
    float tread=exp(-pow((p.y-1.75)*.95,2.));
    c*=.9+.16*tread;
    c=mix(c,vec3(.07,.062,.045),mid*(1.-smoothstep(.004,.011+px,j))*.72*(1.-plain));
    float dirt=smoothstep(.45,0.,p.y)+.55*smoothstep(.5,0.,abs(p.y-3.1));
    c=mix(c,vec3(.085,.078,.05),clamp(dirt*(.25+big.y),0.,.7));
    if(fine>.01)cgTilt.xy=vec2(t-texture2D(tCg,cgW.xz*.71+b.z+vec2(.01,0.)).r,t-texture2D(tCg,cgW.xz*.71+b.z+vec2(0.,.01)).r)*1.6*fine;
    cgRough=.86;
    cgGlow=c*vec3(1.,.66,.36)*uCgNight*3.4*exp(-lamp*lamp*.2)*exp(-p.y*.75);
  }else if(cgK<5.5){ // the bank: matted grass and soil running down into wet pebbles
    float g=texture2D(tCg,cgW.xz*.62).g,t=texture2D(tCg,cgW.xz*.9).r,n=texture2D(tCg,cgW.xz*.13).r;
    float stony=smoothstep(.2,.36,p.y+.55*(n-.45)),wet=smoothstep(.3,.42,p.y+.1*(t-.5));
    vec3 sward=mix(mix(vec3(.13,.1,.055),vec3(.29,.235,.13),t),mix(vec3(.035,.06,.014),vec3(.11,.165,.045),t),uCgGreen*.9);
    sward=mix(sward,vec3(.09,.068,.044),smoothstep(.5,.68,n));
    vec3 peb=mix(vec3(.05,.045,.036),mix(vec3(.2,.19,.17),vec3(.32,.28,.22),fract(g*9.)),g);
    c=mix(sward,peb,stony)*(1.-.5*wet);
    cgRough=mix(.95,.38,wet);
    if(fine>.01){float s=mix(.25,1.1,stony);cgTilt.xy=vec2(g-texture2D(tCg,cgW.xz*.62+vec2(.006,0.)).g,g-texture2D(tCg,cgW.xz*.62+vec2(0.,.006)).g)*s*fine;}
  }else if(cgK<6.5){ // boulders: lichen on top, wet and algae green at the water
    vec2 q=cgW.xz*.8+cgW.y*vec2(.9,.55);
    float t=texture2D(tCg,q).r,s=texture2D(tCg,q*.35).r,wet=1.-smoothstep(.02,.13,p.y+.12*(s-.5));
    c=mix(vec3(.15,.142,.13),vec3(.33,.315,.29),fract(p.x)*.75+.4*(s-.4))*(.5+t);
    c=mix(c,vec3(.13,.14,.075),smoothstep(.5,.66,s)*.6);
    c=mix(c,c*vec3(.36,.4,.3),wet);
    cgRough=mix(.92,.3,wet);
    cgTilt=vec3(t-texture2D(tCg,q+vec2(.012,0.)).r,t-texture2D(tCg,q+vec2(0.,.012)).r,0.)*2.6*fine;
  }else if(cgK<7.5){float w=step(2e4,p.x);c=mix(vec3(.42,.43,.44),vec3(.62,.6,.55),w)*(.85+.3*big.y);cgRough=mix(.34,.55,w);cgMetal=.75*(1.-w);} // painted white along Seongbukcheon
  else{ // dressed stone: stairs and stepping stones, darker where feet have polished them
    float t=texture2D(tCg,cgW.xz*.8+cgW.y*.7).r;
    c=mix(vec3(.2,.193,.178),vec3(.31,.3,.28),fract(p.x)*.6+.6*(big.x-.3))*(.68+.62*t)*vColor.r*1.275;
    if(vColor.g<.5){ // the paved slope of the plaza: thin ochre stones of many tints
      vec3 b=cgBond(p,.46,.16,.35);c=mix(vec3(.27,.2,.115),vec3(.46,.38,.25),b.z)*(.62+.72*t);c=mix(c,vec3(.27,.26,.24)*(.7+.5*t),step(.8,fract(b.z*5.3)));c*=1.-.45*mid*(1.-smoothstep(.004,.012+px,min(b.x,b.y)));
    }
    cgRough=.8;
  }
  // rain darkens and glazes the stone, snow lies on what faces up
  float flat1=cgK<.5||cgK>1.5&&cgK<2.5||cgK>6.5&&cgK<7.5?0.:1.;
  c*=1.-.38*uCgWet*(1.-cgMetal);cgRough=mix(cgRough,.34,uCgWet*(.3+.7*flat1)*(1.-cgMetal));
  float snow=uCgSnow*flat1*smoothstep(.0,.35,uCgSnow+.5*big.x-.3);c=mix(c,vec3(.74,.77,.82),snow);cgRough=mix(cgRough,.92,snow);
  diffuseColor.rgb=c;
}`
  .replace(/REACH0/g, F1(REACH[0])).replace(/REACH1/g, F1(REACH[1])).replace(/IN([0-3])/g, (_, k) => IN(+k)).replace(/OUT([0-3])/g, (_, k) => IN(+k, .09))
  .replace('for(int i=0;i<1;i++)if(CGCLEAR)', `if(${ART.map((a, k) => `${a.north ? 'north>.5&&' : ''}p.x>${F1(a.a - 1)}&&p.x<${F1(a.b + 1)}`).join('||')})`);
const TILT = `#include <normal_fragment_maps>
{
  vec3 qx=dFdx(cgW),qy=dFdy(cgW);vec2 sx=dFdx(cgP.xy),sy=dFdy(cgP.xy);float dt=sx.x*sy.y-sx.y*sy.x;
  vec3 T=cgK>2.5?vec3(1.,0.,0.):normalize((qx*sy.y-qy*sx.y)*sign(dt)+1e-6),B=cgK>2.5?vec3(0.,0.,1.):vec3(0.,1.,0.);
  normal=normalize(normal+(viewMatrix*vec4(T*cgTilt.x+B*cgTilt.y,0.)).xyz);
}`;

// The stream. cgP.x metres downstream, cgP.y metres left of the centre line; colour: depth + .4, walls left and right / 25.
const WATER_HEAD = HEAD + `
vec3 cgN(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);float a=cgH(i),b=cgH(i+vec2(1.,0.)),c=cgH(i+vec2(0.,1.)),d=cgH(i+1.),k=a-b-c+d;
  return vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y,6.*f*(1.-f)*vec2(b-a+k*u.y,c-a+k*u.x));}
vec3 cgUp;vec3 cgWall;float cgHit,cgFres;
`;
const WATER = `#include <color_fragment>
{
  vec2 p=cgP.xy;float d=max(vColor.r-.4,0.),t=uCgTime,px=max(fwidth(p.x),fwidth(p.y)),near=1.-smoothstep(.02,.16,px),mid=1.-smoothstep(.15,.9,px);
  // T runs downstream, B to the left bank
  vec3 qx=dFdx(cgW),qy=dFdy(cgW);vec2 sx=dFdx(p),sy=dFdy(p);float dt=sx.x*sy.y-sx.y*sy.x;
  vec3 T=normalize((qx*sy.y-qy*sx.y)*sign(dt)+vec3(1e-6,0.,0.));T=normalize(vec3(T.x,0.,T.z));vec3 B=vec3(T.z,0.,-T.x);
  float k0=floor(p.x/${RIFFLE.toFixed(1)}+.5),rush=0.;
  for(int i=-1;i<2;i++){float k=k0+float(i),r=p.x-k*${RIFFLE.toFixed(1)}-9.*sin(k*2.399)+.5*sin(p.y*1.3+k);rush=max(rush,smoothstep(-.5,.1,r)*exp(-max(r,0.)*.3));}
  // the broad reaches lie still and murky green-brown, the sky and the banks in them, the pebbles only at the edge: Seongbukcheon from metre 2850,
  // the Cheonggyecheon from a little above their meeting (photographs; how murky is an estimate)
  float still=(p.x>2e4?smoothstep(25600.,25720.,p.x):smoothstep(4250.,4400.,p.x))*smoothstep(.04,.24,d);
  float edge=smoothstep(.13,.02,d);
  float pace=.45+.9*rush;
  vec3 a=cgN(vec2(p.x*.7-t*pace*.7,p.y*1.5)),b=cgN(vec2(p.x*1.9-t*pace*1.6+a.x*1.4,p.y*3.4+a.x)),c=cgN(vec2(p.x*4.6-t*pace*3.4,p.y*7.7+b.x*1.6+t*.3));
  vec2 g=(vec2(.7,1.5)*a.yz*.022+vec2(1.9,3.4)*b.yz*.0105*mid+vec2(4.6,7.7)*c.yz*.0048*near)*(1.+2.1*rush)*(1.-.5*still);
  cgUp=normalize(vec3(0.,1.,0.)-T*g.x-B*g.y);
  vec3 V=normalize(cameraPosition-cgW);float nv=max(dot(cgUp,V),0.);
  // what lies under the water, seen through the bent surface
  vec3 vr=refract(-V,cgUp,.75);
  vec2 under=cgW.xz+vr.xz/max(-vr.y,.35)*d;
  float peb=texture2D(tCg,under*.58).g,sand=texture2D(tCg,under*.11).r,algae=smoothstep(.42,.62,texture2D(tCg,under*vec2(.05,.08)+.2).r);
  vec3 bed=mix(vec3(.06,.054,.04),mix(vec3(.22,.2,.17),vec3(.37,.32,.25),fract(peb*9.)),peb);
  bed=mix(bed,vec3(.2,.175,.125)*(.7+.6*sand),smoothstep(.5,.62,sand)*.7);
  bed=mix(bed,vec3(.07,.07,.036)*(.5+peb),algae*.28);
  float ca=cgN(under*4.1+a.yz*.3+vec2(t*.5,-t*.34)).x+cgN(under*6.3-vec2(t*.4,t*.2)).x;
  bed*=1.+near*.42*smoothstep(.8,1.,1.-abs(ca-1.));
  float path=(d+1.15*still)*(1.+1./max(-vr.y,.35));
  vec3 thru=exp(-path*vec3(.78,.56,.66));
  diffuseColor.rgb=bed*thru+mix(vec3(.027,.031,.027),vec3(.036,.046,.034),still)*(1.-thru);
  // broken water below each line of rocks, a thin fringe at the stones on the edge
  float f1=cgN(vec2(p.x*1.6-t*2.3,p.y*5.5)).x,f2=cgN(vec2(p.x*5.-t*4.6,p.y*13.+f1*3.)).x;
  float foam=smoothstep(.62,.95,f1*.62+f2*.5*mid+.2*(1.-mid)+rush*.42-.08)*rush+.25*edge*smoothstep(.55,.8,f2)*near;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.6,.6),clamp(foam,0.,.85));
  // the reflected ray meets the wall on its side before it clears the coping
  vec3 R=reflect(-V,cgUp);R.y=abs(R.y);
  float ac=dot(R,B),gap=ac>0.?vColor.g*25.-p.y:vColor.b*25.+p.y,run=gap/max(abs(ac),.02),y=run*R.y;
  cgHit=1.-smoothstep(4.2,5.2,y);
  float s=p.x+dot(R,T)*run,lamp=abs(fract(s/${LAMP.toFixed(1)})-.5)*${LAMP.toFixed(1)};
  float blocks=texture2D(tCg,vec2(s,y)*.11).r;
  cgWall=vec3(.23,.215,.185)*(.55+.9*blocks)*smoothstep(-.1,.9,y);
  // towers stand behind both walls: the sky only opens well above the coping
  cgHit=max(cgHit,.5*(1.-smoothstep(9.,34.,y)));
  cgFres=.02+.98*pow(1.-nv,5.);
  totalCg=cgWall*vec3(1.,.66,.36)*uCgNight*4.*exp(-lamp*lamp*.26)*exp(-abs(y-.35)*.95)*cgFres*(1.-foam);
}`;
// Seongbukcheon: reeds are part of the stone mesh (brook-mesh.js), kind 9, uv in the plant sheet, red the shade
// Kind 10 is the ford and the steel arches where Seongbukcheon ends (stream-mouth.js), 9 the reeds
const REEDS = `else if(cgK>9.5){
    float m=floor(vColor.g*4.+.5),t=texture2D(tCg,cgW.xz*.8+cgW.y*.7).r,lit=.9;
    if(m<.5){c=vec3(.33,.108,.045)*vColor.r*1.275*(.8+.4*big.y);cgRough=.5;} // steel painted orange
    else if(m<1.5){c=vec3(.165,.152,.126)*vColor.r*1.275*(.62+.55*t)*(.8+.5*big.x);c*=1.-.35*mid*(1.-smoothstep(.006,.014+px,abs(fract(p.y/3.+.5)-.5)*3.));} // concrete
    else if(m<2.5){ // round stones: the nearest of nine
      vec2 g=p*vec2(3.3,2.6),id=floor(g),f=g-id,o=vec2(0.),v=vec2(0.);float a=9.,b=9.;
      for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 q=vec2(float(i),float(j)),r=q+.5+.6*(vec2(cgH(id+q),cgH(id+q+37.))-.5)-f;float d=dot(r,r);if(d<a){b=a;a=d;o=id+q;v=r;}else if(d<b)b=d;}
      float gap=sqrt(b)-sqrt(a),dome=smoothstep(.0,.17,gap)*(1.-.75*smoothstep(.3,.75,sqrt(a)));c=mix(vec3(.15,.138,.112),vec3(.31,.288,.245),cgH(o+5.))*vColor.r*1.275*(.7+.45*t)*mix(.66,mix(.2,1.1,dome),midX*midY);
      cgTilt.xy=v*-1.1*midX*midY;
    }
    else{c=vec3(.42,.43,.42)*vColor.r;lit=.7;if(vColor.r>.9){cgGlow=vec3(1.,.93,.78)*uCgNight*3.;lit=0.;}} // posts, cloth, lamps
    if(lit>0.)cgGlow=c*vec3(1.,.72,.42)*uCgNight*lit;
  }
  else if(cgK>8.5){
    vec4 q=texture2D(tCgPlant,cgP.xy);float soft=max(fwidth(cgP.x)*576.,fwidth(cgP.y)*288.);
    if(q.a*(1.+.22*clamp(soft-1.,0.,5.))<.42)discard;
    float l=dot(q.rgb,vec3(.3,.6,.1));
    c=mix(q.rgb*.66,vec3(.3,.52,.12)*(.12+l*1.15),uCgGreen*(1.-smoothstep(.42,.6,l)*.85))*vColor.r*1.275*mix(.42,1.,smoothstep(0.,.45,cgP.y));
    cgRough=.95;cgTilt=vec3(0.);cgGlow=c*vec3(1.,.66,.36)*uCgNight*.2;
  }
  else{ // dressed stone`;
const G = () => globalThis.__game;
// out of sight before? metres to the middle of the stream, metres of the eye above the ground
export const outOfSight = (was, d, up) => was ? d > 165 && up < 14 : d > 195 && up < 8;

export function skins(THREE, C, U) {
  const swap = (s, list, k) => { for (const [a, b] of list) s[k] = s[k].replace(a, b); };
  const vert = c => [VERT[0], ['#include <begin_vertex>', VERT[1][1] + `\ncgP=vec3(uv,0.);${c}`]];
  const { mat, flow } = C, brook = !!C.at, stone = brook ? STONE.replace('else{ // dressed stone', REEDS).replace('cgK>6.5&&cgK<7.5?0.:1.', 'cgK>6.5&&cgK<9.5&&(cgK<7.5||cgK>8.5)||cgK>9.5&&abs(vColor.g*4.-1.5)>1.?0.:1.') : STONE;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    swap(s, vert(brook ? 'if(color.a*12.75>8.5&&color.a*12.75<9.5){float sw=(sin(uCgTime*1.4+position.x*.31+position.z*.23)+.45*sin(uCgTime*3.3+position.x*1.9))*.1*uv.y*uv.y;transformed.x+=sw;transformed.z+=sw*.6;}' : ''), 'vertexShader');
    if (brook) swap(s, [['#include <common>', '#include <common>\nuniform float uCgTime;']], 'vertexShader');
    swap(s, [['#include <common>', '#include <common>\n' + HEAD + PROC + (brook ? 'uniform sampler2D tCgPlant;\n' : '')], ['#include <color_fragment>', stone], ['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=cgRough;'], ['#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=cgMetal;'],
      ['#include <normal_fragment_maps>', brook ? TILT.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(cgK>8.5&&cgK<9.5)normal*=faceDirection;') : TILT], ['#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=cgGlow;']], 'fragmentShader');
  };
  mat.customProgramCacheKey = () => brook ? 'cgc-stone-brook-4' : 'cgc-stone-2';
  flow.color.setRGB(1, 1, 1); flow.vertexColors = true; flow.roughness = .07; flow.name = 'stream-water';
  flow.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    swap(s, vert(''), 'vertexShader');
    swap(s, [['#include <common>', '#include <common>\n' + WATER_HEAD + 'vec3 totalCg;'], ['#include <color_fragment>', WATER],
      ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(cgUp,0.)).xyz);'],
      ['#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=totalCg;'],
      ['#include <aomap_fragment>', '#include <aomap_fragment>\n{vec3 day=reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.004));reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,cgWall*day*cgFres,cgHit);reflectedLight.directSpecular*=1.-.8*cgHit;}']], 'fragmentShader');
  };
  flow.customProgramCacheKey = () => 'cgc-flow-2';
  mat.needsUpdate = flow.needsUpdate = true;
}

/** Point and frame at s metres: x, z, n (to the left bank), wall offsets, bank widths, floor level. */
// metres from the wall to the head of the bank: the path and, beside the tributary, the level grass
export const pathAt = (C, s, q) => C.walk ? C.walk(s, q) : C.D.walk, walkAt = (C, s, q) => pathAt(C, s, q) + (C.sward?.(s, q) || 0), railFrom = C => C.D.rail ?? RAIL, piersOf = C => C.at ? [] : PIERS;
export function at(C, s) {
  const S = C.D.s, st = C.D.step, f = min(S.length - 1.001, max(0, s / st)), i = floor(f), t = f - i, A = S[i], B = S[i + 1], a = C.frame(i), b = C.frame(i + 1), m = k => A[k] + (B[k] - A[k]) * t;
  const nx = a[0] + (b[0] - a[0]) * t, nz = a[1] + (b[1] - a[1]) * t;
  return { s, x: m(0), z: m(1), nx, nz, hw: [m(2), m(3)], bank: C.bank.map(w => w[i] + (w[i + 1] - w[i]) * t), y: m(4) - C.D.depth, top: [1, -1].map(g => C.edgeY(i, g) + (C.edgeY(i + 1, g) - C.edgeY(i, g)) * t) };
}

// One rounded boulder: rings of six, pushed about by the seed. Along the tributary, whose budget is smaller, two rings of five.
function boulder(out, x, y, z, r, h, seed, water) {
  const o = out.n, R = out.at ? 5 : 6, ring = out.at ? [[1, -.3], [.8, .58]] : [[.85, -.3], [1, .22], [.62, .78]], low = ring.length - 1, turn = hash(seed, 1) * 6.283, long = 1 + .5 * hash(seed, 2);
  for (const [k, [w, v]] of ring.entries()) for (let i = 0; i < R; i++) {
    const a = i / R * 2 * PI + .5 * (k & 1), q = w * r * (.8 + .4 * hash(seed, k, i)), u = cos(a) * q * long, t = sin(a) * q, X = u * cos(turn) - t * sin(turn), Z = u * sin(turn) + t * cos(turn), Y = v * h * (.88 + .24 * hash(seed, k + 9, i));
    out.put(x + X, y + Y, z + Z, X / r, .5 * (v - .1) * 1.6, Z / r, seed % 97 / 97, y + Y - water, 255, 6);
  }
  for (let k = 0; k < low; k++) for (let i = 0; i < R; i++) { const a = o + k * R + i, b = o + k * R + (i + 1) % R; out.idx.push(a, a + R, b, b, a + R, b + R); }
  const t = out.n; out.put(x, y + h, z, 0, 1, 0, seed % 97 / 97, y + h - water, 255, 6); for (let i = 0; i < R; i++) out.idx.push(o + low * R + i, t, o + low * R + (i + 1) % R);
}
// A box from its frame: a along the stream, b to the left, y0 to y1. faces: which of [top, +a, -a, +b, -b] are drawn.
function box(out, P, a0, a1, b0, b1, y0, y1, kind, shade = 1, faces = 31, id = 0, wall = null) {
  const X = (a, b) => P.x + P.nz * a + P.nx * b, Z = (a, b) => P.z - P.nx * a + P.nz * b;
  // corners run clockwise seen from the top, so the index order turns with the side the face looks to
  const quad = (c, n, f) => {
    const o = out.n, turn = n[1] > 0 || n[0] > 0 || n[2] < 0, stone = wall != null && !n[1];
    for (const [a, b, y] of c) out.put(X(a, b), y, Z(a, b), P.nz * n[0] + P.nx * n[2], n[1], -P.nx * n[0] + P.nz * n[2], stone ? wall + a + b : id, stone ? y - y0 : 0, stone ? 255 : min(255, 200 * shade * f), stone ? 2 : kind);
    if (turn) out.idx.push(o, o + 2, o + 1, o, o + 3, o + 2); else out.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  if (faces & 1) quad([[a0, b0, y1], [a1, b0, y1], [a1, b1, y1], [a0, b1, y1]], [0, 1, 0], 1);
  if (faces & 2) quad([[a1, b0, y0], [a1, b1, y0], [a1, b1, y1], [a1, b0, y1]], [1, 0, 0], .8);
  if (faces & 4) quad([[a0, b0, y0], [a0, b1, y0], [a0, b1, y1], [a0, b0, y1]], [-1, 0, 0], .8);
  if (faces & 8) quad([[a0, b1, y0], [a1, b1, y0], [a1, b1, y1], [a0, b1, y1]], [0, 0, 1], .85);
  if (faces & 16) quad([[a0, b0, y0], [a1, b0, y0], [a1, b0, y1], [a0, b0, y1]], [0, 0, -1], .85);
}
// A straight rail between two points, three-sided.
function bar(out, p, q, r, kind = 7, red = 255) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...d) || 1, u = d.map(v => v / l), e = abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
  let s = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]]; const L = hypot(...s); s = s.map(v => v / L);
  const t = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]], o = out.n;
  for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + .5, n = [0, 1, 2].map(k => s[k] * cos(a) + t[k] * sin(a)); for (const c of [p, q]) out.put(c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r, ...n, out.at || 0, 0, red, kind); }
  for (let i = 0; i < 3; i++) { const a = o + i * 2, b = o + (i + 1) % 3 * 2; out.idx.push(a, b, a + 1, b, b + 1, a + 1); }
}
const sink = (at = 0) => ({ at, n: 0, pos: [], nor: [], uv: [], col: [], idx: [], put(x, y, z, a, b, c, u, v, r, k, g = k === 2 ? 0 : 255) { const l = hypot(a, b, c) || 1; this.pos.push(x, y, z); this.nor.push(a / l, b / l, c / l); this.uv.push(u, v); this.col.push(r, g, 255, k * 20); this.n++; } });

/** The parts of [a, b] on bank q where the coping carries a railing: not where a bridge deck runs through. Pure. */
export function railed(C, q, a, b) {
  let out = [[a, b]];
  for (const [u, v] of [...(C.street?.open[q] || C.D.cross || []), ...(C.D.mouth || []).filter(m => m[2] === (q ? -1 : 1))]) { if (v <= a || u >= b) continue; out = out.flatMap(([m, n]) => v <= m || u >= n ? [[m, n]] : [[m, u], [v, n]].filter(([x, y]) => y - x > .05)); }
  return out;
}
/** Both edges of the bridge decks that start in piece k: [x, y, z] point lists. Pure. */
export const deckEdges = (C, k) => (C.street?.deck || []).filter(d => floor(d[0] / PIECE) === k).map(d => { const o = []; for (let i = 1; i < d.length; i += 3) o.push([d[i], d[i + 1], d[i + 2]]); return o; });
const SLICE = 100, LANES = 500, RED = [.2, .062, .046], WHITE = [.62, .62, .6];
/** The cycle tracks whose runs start between a and b metres: strips, edge lines, and a bicycle with an arrow about every 90 m, riders
 *  keeping the direction of the cars beside them (north bank west, south bank east). Pure. */
export function trackMesh(C, a, b) {
  const pos = [], col = [], idx = [], S = C.D.s, st = C.street?.step || 5;
  (C.street?.track || []).forEach((runs, q) => runs.forEach(R => {
    const sg = q ? -1 : 1, n = R.p.length / 4, way = q ? -1 : 1;
    // a point on the strip: s along the stream, v from 0 (towards the water) to 1 (towards the cars)
    const pt = (s, v, up) => { const t = min(n - 1.0001, max(0, (s - R.s) / st)), i = floor(t), f = t - i, m = k => R.p[i * 4 + k] + (R.p[i * 4 + 4 + k] - R.p[i * 4 + k]) * f, j = R.s / st + i, P = at(C, s), o = sg * (m(0) + (m(1) - m(0)) * v); return [P.x + P.nx * o, S[j][4] + (S[j + 1][4] - S[j][4]) * f + m(2) + (m(3) - m(2)) * v + up, P.z + P.nz * o]; };
    const face = (ring, c) => { const o = pos.length / 3; for (const p of ring) { pos.push(...p); col.push(...c); } const [A, B, D] = ring, up = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]) > 0; for (let k = 1; k + 1 < ring.length; k++) idx.push(o, ...(up ? [o + k, o + k + 1] : [o + k + 1, o + k])); };
    const end = R.s + (n - 1) * st;
    for (let i = 0; i < n - 1; i++) { const s = R.s + i * st; if (s < a || s >= b) continue; const w = R.p[i * 4 + 1] - R.p[i * 4], e = .1 / w; for (const [u, v, c, up] of [[0, 1, RED, .03], [e * .5, e * 1.5, WHITE, .036], [1 - e * 1.5, 1 - e * .5, WHITE, .036]]) face([pt(s, u, up), pt(s, v, up), pt(s + st, v, up), pt(s + st, u, up)], c); }
    // the symbol: x across the strip in metres to the rider's right, y ahead
    for (let m = R.s + 8; m < end - 6; m += 90) {
      if (m < a || m >= b) continue; const i = floor((m - R.s) / st) * 4, w = R.p[i + 1] - R.p[i], put = (x, y) => pt(m + way * y, .5 - x / w, .042);
      const bar = (x0, y0, x1, y1, h) => { const l = hypot(x1 - x0, y1 - y0) || 1, u = (y1 - y0) / l * h, v = (x0 - x1) / l * h; face([put(x0 + u, y0 + v), put(x1 + u, y1 + v), put(x1 - u, y1 - v), put(x0 - u, y0 - v)], WHITE); };
      for (const c of [-.27, .27]) for (let k = 0; k < 10; k++) { const p = k * PI / 5, r = p + PI / 5; face([put(c + .2 * cos(p), .42 * sin(p)), put(c + .2 * cos(r), .42 * sin(r)), put(c + .15 * cos(r), .32 * sin(r)), put(c + .15 * cos(p), .32 * sin(p))], WHITE); }
      for (const l of [[-.27, 0, -.12, .5], [-.12, .5, .17, .5], [-.12, .5, 0, 0], [0, 0, .17, .5], [-.27, 0, 0, 0], [.27, 0, .15, .72], [.15, .72, .26, .72], [-.12, .5, -.14, .64], [-.21, .64, -.06, .64]]) bar(...l, .024);
      bar(0, 1.5, 0, 2.3, .06); face([put(-.2, 2.25), put(.2, 2.25), put(0, 2.95)], WHITE);
    }
  }));
  // beside the plaza, above the head of the stream: points of both edges in turn, as they lie on the ground
  if (!a) for (const [q, P] of (C.street?.plaza || []).entries()) for (let i = 0; i + 11 < P.length; i += 6) {
    const e = [0, 3, 6, 9].map(k => [P[i + k], P[i + k + 1], P[i + k + 2]]), mix = (A, B, t, up) => [0, 1, 2].map(k => A[k] + (B[k] - A[k]) * t + (k === 1 ? up : 0));
    for (const [u, v, c, up] of [[0, 1, RED, .03], [.04, .11, WHITE, .036], [.89, .96, WHITE, .036]]) { const o = pos.length / 3, ring = [mix(e[0], e[1], u, up), mix(e[0], e[1], v, up), mix(e[2], e[3], v, up), mix(e[2], e[3], u, up)]; for (const p of ring) { pos.push(...p); col.push(...c); } const [A, B, D] = ring, f = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]) > 0; idx.push(...(f ? [o, o + 1, o + 2, o, o + 2, o + 3] : [o, o + 2, o + 1, o, o + 3, o + 2])); }
  }
  return { pos, col, idx };
}

/** The cycle track of the whole stream as one shape, a slice of SLICE metres at a time. No corner is shared between two faces,
 *  so the normals of a slice are those of the whole. Returns { geometry, starts }: where each slice begins in the index. */
export function* layTrack(T, C, length = 6000) {
  const parts = [], starts = [0], lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  let corners = 0, far = 0, o = 0;
  for (let a = 0; a < length; a += SLICE) {
    const t = trackMesh(C, a, a + SLICE), g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(t.pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(t.col, 3)); g.setIndex(t.idx); g.computeVertexNormals();
    const p = g.attributes.position.array;
    for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < lo[k]) lo[k] = p[i]; if (p[i] > hi[k]) hi[k] = p[i]; }
    parts.push(g); corners += p.length / 3; starts.push(starts.at(-1) + t.idx.length); yield;
  }
  const mid = lo.map((v, k) => corners ? (v + hi[k]) * .5 : 0), all = { position: new Float32Array(corners * 3), color: new Float32Array(corners * 3), normal: new Float32Array(corners * 3) }, order = new (corners > 65535 ? Uint32Array : Uint16Array)(starts.at(-1));
  for (const [n, g] of parts.entries()) {
    const p = g.attributes.position.array, ix = g.index.array;
    for (const k in all) all[k].set(g.attributes[k].array, o * 3);
    for (let i = 0; i < ix.length; i++) order[starts[n] + i] = o + ix[i];
    for (let i = 0; i < p.length; i += 3) far = max(far, (mid[0] - p[i]) ** 2 + (mid[1] - p[i + 1]) ** 2 + (mid[2] - p[i + 2]) ** 2);
    o += p.length / 3; if (n % 8 === 7) yield;
  }
  const geometry = new T.BufferGeometry(); for (const k in all) geometry.setAttribute(k, new T.BufferAttribute(all[k], 3)); geometry.setIndex(new T.BufferAttribute(order, 1));
  geometry.boundingSphere = new T.Sphere(new T.Vector3(...mid), Math.sqrt(far));
  return { geometry, starts };
}

const ROOF = [[-3.2, 1.35], [-3.2, 3.4], [3.2, 1.35], [3.2, 3.4]], roofs = C => C.D.plaza ? [1111.2, 1118.4, 1125.6] : [];
/** Everything solid that starts in piece k (PIECE metres of stream); far pieces leave out railings and small stones. Pure. */
export function solids(C, k, far = false) {
  const out = sink(C.at), s0 = k * PIECE, s1 = s0 + PIECE, end = (C.D.s.length - 2) * C.D.step; if (s1 <= railFrom(C) || s1 > end) return out;
  // the piece the plaza section ends in only gets its railing
  const head = s0 < C.SILL;
  for (const [q, sg] of [[0, 1], [1, -1]]) {
    // boulders where the bank meets the water, in loose groups
    if (!head) for (let i = 0; i < 6; i++) {
      const s = s0 + (i + hash(k, i, q)) / 6 * PIECE; if (hash(floor(s / 14), q, 5) + .5 * hash(k, i, q + 9) < .52 || C.rows.some(r => abs(r - s) < 1.2)) continue;
      const P = at(C, s), r = .2 + .42 * hash(k, i, q + 20) ** 2, f = .34 + .3 * hash(k, i, q + 30), o = sg * (P.hw[q] - walkAt(C, s, q) - P.bank[q] * f);
      if (P.bank[q] < .9 || far && r < .3 || C.gaps?.some(([a, b, g]) => g === sg && s > a - 1 && s < b + 1)) continue;
      boulder(out, P.x + P.nx * o, P.y + C.KERB + (C.BED - C.KERB) * f - .05, P.z + P.nz * o, r, r * .8, k * 31 + i * 7 + q, P.y + .12);
    }
    if (far) continue;
    // railing on the coping, with a gap at the head of each stair and where a bridge runs through
    const r0 = max(s0, railFrom(C)), gap = C.stairs.find(t => t.sg === sg && t.s < s1 && t.s + 1.4 > r0), run = (gap ? [[r0, max(r0, gap.s)], [min(s1, gap.s + 1.4), s1]] : [[r0, s1]]).flatMap(([m, n]) => railed(C, q, m, n));
    const foot = s => { const P = at(C, s), o = sg * (P.hw[q] + .2); return [P.x + P.nx * o, P.top[q] + .25, P.z + P.nz * o]; };
    for (const [a, b] of run) {
      if (b - a < .3) continue;
      const A = foot(a), B = foot(b), up = (p, h) => [p[0], p[1] + h, p[2]];
      for (const h of [.35, .62, .88]) bar(out, up(A, h), up(B, h), h > .8 ? .032 : .016);
      for (let j = 0, n = max(1, round((b - a) / 2.5)); j < n; j++) { const t = j / n, p = [0, 1, 2].map(c => A[c] + (B[c] - A[c]) * t); bar(out, p, up(p, .88), .028); }
    }
  }
  // railings along the bridge decks
  if (!far) for (const line of deckEdges(C, k)) for (let i = 1; i < line.length; i++) { const A = line[i - 1], B = line[i], up = (p, h) => [p[0], p[1] + h, p[2]], paint = C.D.ford && s0 >= 3600 ? [8, 45] : []; for (const h of [.55, 1.1]) bar(out, up(A, h), up(B, h), h > .8 ? .036 : .02, ...paint); for (let j = 0, n = max(1, round(hypot(B[0] - A[0], B[2] - A[2]) / 2.5)); j < n + (i === line.length - 1); j++) { const p = [0, 1, 2].map(c => A[c] + (B[c] - A[c]) * j / n); bar(out, p, up(p, 1.1), .03, ...paint); } }
  if (head) return out;
  // rocks across a riffle
  for (let j = floor(s0 / RIFFLE) - 1; j <= s1 / RIFFLE + 1; j++) {
    const s = riffleAt(j); if (s < s0 || s >= s1 || C.rows.some(r => abs(r - s) < 5)) continue;
    const P = at(C, s), l = P.hw[0] - walkAt(C, s, 0) - P.bank[0] * .6, r = -(P.hw[1] - walkAt(C, s, 1) - P.bank[1] * .6);
    for (let o = r, i = 0; o < l; i++) { const w = .2 + .22 * hash(j, i, 3), d = .8 * (hash(j, i, 4) - .5); if (hash(j, i, 6) < (C.at && s > 2900 ? .4 : .82)) boulder(out, P.x + P.nx * o + P.nz * d, P.y + C.BED, P.z + P.nz * o - P.nx * d, w, .3 + .2 * hash(j, i, 5), j * 53 + i, P.y + .12); o += w * 1.7 + .5 * hash(j, i, 7); }
  }
  // stepping stones: square granite blocks from kerb to kerb
  for (const s of C.rows) if (s >= s0 && s < s1 && !(C.D.ford && s > C.D.ford[0])) {
    const P = at(C, s), l = P.hw[0] - walkAt(C, s, 0), r = -(P.hw[1] - walkAt(C, s, 1)), n = max(3, round((l - r) / 1.02)), w = (l - r) / n;
    for (let i = 0; i < n; i++) { const o = r + (i + .5) * w, a = .04 * (hash(i, floor(s), 1) - .5); box(out, P, a - .42, a + .42, o - w * .42, o + w * .42, P.y - .25, P.y + .4 + .03 * hash(i, floor(s), 2), 8, 1.12, 31, .37 * i); }
  }
  // tiers of seats down to the path, in front of Seongbuk-gu Office
  if (!far) for (const [a, b, sg] of C.D.stands || []) if (b > s0 && a < s1) { const u = max(a, s0), v = min(b, s1), P = at(C, (u + v) / 2), q = sg > 0 ? 0 : 1, { n, go, rise } = C.SEAT; for (let i = 0; i < n; i++) { const e = sg * (P.hw[q] - i * go), f = sg * (P.hw[q] - (i + 1) * go); box(out, P, (u - v) / 2, (v - u) / 2, min(e, f), max(e, f), P.y + .38, P.y + .4 + rise * (n - i), 8, 1.15 + .1 * (i & 1), sg > 0 ? 1 | 2 | 4 | 16 : 1 | 2 | 4 | 8, .3 + i * .1); } }
  // the round plaza: a paved slope against the wall, a concrete edge over the water with a dark railing
  for (const [a, b, sg, go, , s2, s3] of C.D.plaza || []) for (let u = max(a, s0); u < min(b, s1) - .01; u += 2.5) {
    const v = min(u + 2.5, b), q = sg > 0 ? 0 : 1, A = at(C, u), B = at(C, v), y = A.y + .4;
    const pt = (P, o, h) => [P.x + P.nx * sg * (P.hw[q] - o), y + h, P.z + P.nz * sg * (P.hw[q] - o)], turn = sg > 0;
    const quad = (c, n, uv, r, g) => { const o = out.n; c.forEach((p, i) => out.put(...p, ...n, ...uv[i], r, 8, g)); if (turn) out.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); else out.idx.push(o, o + 2, o + 1, o, o + 3, o + 2); };
    const h = [u, v].map(s => max(0, C.slope(s, sg, 0))); if (h[0] + h[1] > .01) { const l = [u, v].map((s, i) => hypot(go, h[i])), t = (C.at || 0); quad([pt(A, 0, h[0]), pt(B, 0, h[1]), pt(B, go, .01), pt(A, go, .01)], [-sg * A.nx * h[0], go, -sg * A.nz * h[0]], [[t + u, l[0]], [t + v, l[1]], [t + v, 0], [t + u, 0]], 255, 0); }
    const w = [pathAt(C, u, q), pathAt(C, v, q)], id = [[.4, 0], [.4, 0], [.4, 0], [.4, 0]], n = [-sg * A.nx, 0, -sg * A.nz];
    quad([pt(A, w[0], .12), pt(B, w[1], .12), pt(B, w[1], -.8), pt(A, w[0], -.8)], n, id, 225); quad([pt(A, w[0] - .3, .12), pt(B, w[1] - .3, .12), pt(B, w[1], .12), pt(A, w[0], .12)], [0, 1, 0], id, 255); quad([pt(B, w[1] - .3, .12), pt(A, w[0] - .3, .12), pt(A, w[0] - .3, 0), pt(B, w[1] - .3, 0)], n.map(e => -e), id, 200);
    if (far || w[0] < 2 || w[1] < 2) continue;
    for (const e of [.35, .68]) bar(out, pt(A, w[0] - .15, e), pt(B, w[1] - .15, e), .018, 8, 45); bar(out, pt(A, w[0] - .15, 1.08), pt(B, w[1] - .15, 1.08), .045, 8, 75);
    for (const f of [0, .5]) { const c = [0, 1, 2].map(k => pt(A, w[0] - .15, .1)[k] * (1 - f) + pt(B, w[1] - .15, .1)[k] * f); bar(out, c, [c[0], c[1] + .97, c[2]], .026, 8, 45); }
  }
  // the roofed rest place on the pavement beside Seongbuk-gu Office: a dark steel roof in steps down the street
  for (const s of roofs(C)) if (s >= s0 && s < s1) { const P = at(C, s), b = P.hw[0], y = P.top[0]; box(out, P, -3.6, 3.6, b + 1.1, b + 3.7, y + 2.75, y + 2.93, 8, .3, 31, .3); for (const [m, n] of ROOF) box(out, P, m - .07, m + .07, b + n - .07, b + n + .07, y - .3, y + 2.75, 8, .3, 30, .3); box(out, P, -2.6, 2.6, b + 1.5, b + 1.95, y + .4, y + .47, 8, .55, 31, .1); for (const m of [-2.2, 2.2]) box(out, P, m - .05, m + .05, b + 1.55, b + 1.9, y, y + .4, 8, .3, 30, .1); }
  // stairs down along the wall
  for (const t of C.stairs) if (t.s >= s0 && t.s < s1) {
    const sg = t.sg, q = sg > 0 ? 0 : 1, rail = [];
    for (let i = 0; i <= t.n; i++) {
      const a = i ? t.s + 1.5 + (i - 1) * C.GO : t.s, b = t.s + 1.5 + i * C.GO, P = at(C, (a + b) / 2), e = sg * P.hw[q], f = e - sg * C.STW, y = t.top - i * C.RISE, base = P.y + .38; if (y < base + .03) break;
      box(out, P, -(b - a) / 2, (b - a) / 2, min(e, f), max(e, f), base, y, 8, i ? .96 + .12 * (i & 1) : 1.05, (sg > 0 ? 1 | 2 | 16 : 1 | 2 | 8) | (i ? 0 : 4), i * .13, (C.at || 0) + (a + b) / 2);
      const h = [P.x + P.nx * (f + sg * .06), y, P.z + P.nz * (f + sg * .06)]; if (!far && (i % 6 === 0 || i === t.n)) rail.push(h);
    }
    for (let i = 0; i < rail.length; i++) { const p = rail[i]; bar(out, p, [p[0], p[1] + .9, p[2]], .024); if (i) for (const h of [.5, .9]) bar(out, [rail[i - 1][0], rail[i - 1][1] + h, rail[i - 1][2]], [p[0], p[1] + h, p[2]], h > .8 ? .03 : .015); }
  }
  return out;
}

/** The last bridge of Seongbukcheon and the ford under it, for a viewer at s metres. Pure. */
export const ford = (C, s) => C.D.ford && abs(s - C.D.ford[0]) < 400 ? mouth(C, sink(C.at), { at, box, boulder, hash }, abs(s - C.D.ford[0]) < 90) : sink(C.at);

/** Round stems of the trees beside the stream near s metres (stream-trees.js draws the crowns), up to the fork. Pure. */
export function stems(C, list, s) {
  const out = sink(C.at), P = at(C, s);
  for (const t of list) {
    if (hypot(t.x - P.x, t.z - P.z) > NEAR) continue; const n = out.n, r = t.h * .024, top = t.h * .4;
    for (const [y, w] of [[-.3, 1.35], [.35, 1], [top, .62]]) for (let i = 0; i < 6; i++) { const a = i * PI / 3 + t.rot, u = cos(a), v = sin(a); out.put(t.x + u * r * w, t.y + y, t.z + v * r * w, u, 0, v, .3, 0, 84, 8); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const a = n + k * 6 + i, b = n + k * 6 + (i + 1) % 6; out.idx.push(a, a + 6, b, b, a + 6, b + 6); }
  }
  return out;
}

/** The three piers of the old elevated road: footing, shaft and a hammerhead as wide as the road was. They show from far away. Pure. */
export function piers(C) {
  const out = sink();
  for (const [i, s] of piersOf(C).entries()) {
    const Q = at(C, s), P = { ...Q, x: Q.x + Q.nx * SIDE, z: Q.z + Q.nz * SIDE }, y = P.y + C.BED, top = y + 11, w = 6.7, d = .95, X = (a, b) => P.x + P.nz * a + P.nx * b, Z = (a, b) => P.z - P.nx * a + P.nz * b;
    box(out, P, -1.6, 1.6, -1.6, 1.6, y - .3, y + 1.5, 8, .5, 31, i * .3); box(out, P, -d, d, -1.05, 1.05, y + 1.5, i > 1 ? y + 6 : top - 1.9, 8, i > 1 ? 1.05 : .84, i > 1 ? 31 : 30, i * .3); if (i > 1) continue;
    // the head: a deep middle that thins towards both ends, where the beams were cut
    const line = [[-w, top], [w - .8 * i, top + .15], [w - .3 - 1.2 * i, top - .8], [1.5, top - 2.3], [-1.5, top - 2.3], [-w + .3, top - .85]], flat = (n, a) => { const o = out.n; for (const [b, v] of line) out.put(X(a, b), v, Z(a, b), P.nz * n, 0, -P.nx * n, i * .3, 0, 165, 8); for (let k = 1; k < 5; k++) out.idx.push(o, ...(n > 0 ? [o + k + 1, o + k] : [o + k, o + k + 1])); };
    flat(1, d); flat(-1, -d);
    for (let k = 0; k < 6; k++) { const [b0, y0] = line[k], [b1, y1] = line[(k + 1) % 6], l = hypot(b1 - b0, y1 - y0), nb = -(y1 - y0) / l, ny = (b1 - b0) / l, o = out.n; for (const a of [-d, d]) for (const [b, v] of [[b0, y0], [b1, y1]]) out.put(X(a, b), v, Z(a, b), P.nx * nb, ny, P.nz * nb, i * .3, 0, ny > 0 ? 170 : 120, 8); out.idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  }
  return out;
}

/** What stops a body in piece k, as entries for the extra list of the streamer's collider: { pts, box, low, top }, tested with a point half a metre
 *  over the feet. The walls from the walkway up, the railing on the coping from the street side, stairs from the side, the old piers. Pure. */
export function barriers(C, k) {
  const out = [], s0 = k * PIECE, s1 = s0 + PIECE, end = (C.D.s.length - 2) * C.D.step; if (s1 <= railFrom(C) || s1 > end) return out;
  const quad = (a, b, f, low, top) => { const A = at(C, a - .05), B = at(C, b + .05), pts = []; for (const [P, o] of [[A, f(A, 0)], [B, f(B, 0)], [B, f(B, 1)], [A, f(A, 1)]]) pts.push(P.x + P.nx * o, P.z + P.nz * o); const X = [0, 2, 4, 6].map(i => pts[i]), Z = [1, 3, 5, 7].map(i => pts[i]); out.push({ pts: new Float32Array(pts), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), low, top, spark: 0 }); };
  for (const [q, sg] of [[0, 1], [1, -1]]) for (let a = max(s0, railFrom(C)), b; a < s1; a = b) {
    b = (floor(a / C.D.step + 1e-6) + 1) * C.D.step; const mouth = (C.D.mouth || []).find(m => m[2] === sg && m[0] < b && m[1] > a); // a tributary runs in here
    if (mouth && a >= mouth[0] - .01) { b = min(b, mouth[1]); continue; } if (mouth) b = mouth[0]; const P = at(C, a), Q = at(C, b), wall = (o0, o1) => (R, e) => sg * (R.hw[q] + (e ? o1 : o0)), cop = min(P.top[q], Q.top[q]) + .25;
    quad(a, b, wall(0, .5), P.y - 1, cop - .55);
    const gap = C.stairs.find(t => t.sg === sg && t.s < b && t.s + 1.4 > a);
    // the railing reaches INTO m over the water with its face to the street (in), so a fast car between two frames is still turned back
    for (const [u, v] of (gap ? [[a, gap.s], [gap.s + 1.4, b]] : [[a, b]]).flatMap(([m, n]) => m < n ? railed(C, q, m, n) : [])) if (v - u > .05) { const thin = C.stairs.some(t => t.sg === sg && t.s < v + 1 && t.e > u - 1); quad(u, v, wall(thin ? 0 : -INTO, .45), cop - .9, max(P.top[q], Q.top[q]) + 1.13); if (!thin) out.at(-1).in = 1; }
  }
  for (const [a, b, sg] of C.D.plaza || []) for (let u = max(a + 4, s0); u < min(b - 4, s1) - .01; u += 2.5) { const q = sg > 0 ? 0 : 1, y = at(C, u).y + .4; quad(u, min(u + 2.5, b - 4), (R, e) => sg * (R.hw[q] - pathAt(C, R.s, q) + (e ? .25 : .05)), y - 1, y + 1.1); }
  for (const s of roofs(C)) if (s >= s0 && s < s1) for (const [m, n] of ROOF) quad(s + m - .04, s + m + .04, (R, e) => R.hw[0] + n + (e ? .1 : -.1), at(C, s).top[0] - .3, at(C, s).top[0] + 2.7);
  for (const t of C.stairs) if (t.s >= s0 && t.s < s1) {
    const q = t.sg > 0 ? 0 : 1, side = (o0, o1) => (R, e) => t.sg * (R.hw[q] - (e ? o1 : o0));
    quad(t.s, t.s + 1.5, side(0, C.STW), -1e9, t.top - .02); quad(t.s, t.s + 1.5, side(C.STW - .05, C.STW + .03), t.top, t.top + .9); quad(t.s, t.s + .06, side(0, C.STW), t.top, t.top + .9);
    for (let i = 1; i <= t.n; i += 3) { const a = t.s + 1.5 + (i - 1) * C.GO, j = min(t.n, i + 2), b = t.s + 1.5 + j * C.GO, y = t.top - j * C.RISE; quad(a, b, side(0, C.STW), -1e9, y - .02); quad(a, b, side(C.STW - .05, C.STW + .03), y, y + .9); }
  }
  // both edges of the bridge decks, only at the height of the deck: people walk below
  for (const line of deckEdges(C, k)) for (let i = 1; i < line.length; i++) { const [x0, y0, z0] = line[i - 1], [x1, y1, z1] = line[i], l = hypot(x1 - x0, z1 - z0) || 1, u = (x1 - x0) / l, v = (z1 - z0) / l, w = .14, pts = [x0 - u * .05 - v * w, z0 - v * .05 + u * w, x1 + u * .05 - v * w, z1 + v * .05 + u * w, x1 + u * .05 + v * w, z1 + v * .05 - u * w, x0 - u * .05 + v * w, z0 - v * .05 - u * w], X = [0, 2, 4, 6].map(i => pts[i]), Z = [1, 3, 5, 7].map(i => pts[i]); out.push({ pts: new Float32Array(pts), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), low: min(y0, y1) - .6, top: max(y0, y1) + 1.35, spark: 0 }); }
  for (const s of piersOf(C)) if (s >= s0 && s < s1) quad(s - 1.6, s + 1.6, (R, e) => SIDE + (e ? 1.6 : -1.6), -1e9, at(C, s).y + 5.5);
  // the feet of the two arches at the mouth of Seongbukcheon, as high as a person
  if (C.D.ford && k === floor(C.D.ford[0] / PIECE)) for (const e of edges(C)) { const { point } = arch(C, e, at); for (const [u, v] of [[-1, -.88], [.88, 1]]) { const p = [point(u, .1), point(v, .1), point(v, .8), point(u, .8)], X = p.map(q => q[0]), Z = p.map(q => q[2]); out.push({ pts: new Float32Array(p.flatMap(q => [q[0], q[2]])), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), low: -1e9, top: p[0][1] + 2.2, spark: 0 }); } }
  return out;
}

/** Plants of piece k: [x, y, z, turn, width, height, card, shade, order], card 0 silver grass, 1 reeds, 2 pussy willow, 3 sedge. */
export function plants(C, k) {
  const out = [], s0 = k * PIECE, end = (C.D.s.length - 2) * C.D.step; if (s0 < C.SILL + 25 || s0 + PIECE > end) return out;
  for (const [q, sg] of [[0, 1], [1, -1]]) for (let i = 0; i < 44; i++) {
    const s = s0 + hash(k, i, q) * PIECE, P = at(C, s), lawn = C.sward?.(s, q) || 0, w = P.bank[q] + lawn; if (C.gaps?.some(([a, b, g]) => g === sg && s > a - 1 && s < b + 1)) continue; if (i > 9 * w + 6 || w < .7 || !C.clear(s, 1.5) || C.rows.some(r => abs(r - s) < .9)) continue;
    const patch = .5 + .32 * sin(s / 11 + q * 1.7) + .24 * sin(s / 4.3 + q * 5); if (hash(k, i, q + 11) > .3 + patch * .75) continue;
    const f = lawn ? .02 + .96 * hash(k, i, q + 21) * (1 - .5 * P.bank[q] / w) : .04 + .5 * hash(k, i, q + 21) ** .8, big = f * w > .55 && f < .47, kind = hash(floor(s / 9), q, 31), card = !big ? 3 : kind < .4 ? 0 : kind < .72 ? 1 : hash(k, i, q + 5) < .4 ? 2 : 3;
    const h = [1.75, 1.55, 1.5, .72][card] * (.72 + .5 * hash(k, i, q + 41)) * (card === 3 && f * w < .35 ? .6 : 1), o = sg * (P.hw[q] - pathAt(C, s, q) - w * f), down = max(0, w * f - lawn) / P.bank[q];
    out.push([P.x + P.nx * o, P.y + C.KERB + (C.BED - C.KERB) * down - .04, P.z + P.nz * o, hash(k, i, q + 51) * 6.283, h * [.92, .85, 1.05, 1.5][card] * (.8 + .4 * hash(k, i, q + 81)), h, card, .72 + .5 * hash(k, i, q + 61), hash(k, i, q + 71)]);
  }
  return out;
}

const PLANT_V = `#include <begin_vertex>
{
  float card=floor(instanceColor.r*8.+.5);cgUv=vec2((card+clamp(uv.x,.012,.988))*.25,uv.y);cgS=vec2(instanceColor.g,uv.y);
  vec3 o=instanceMatrix[3].xyz;float dd=distance(cameraPosition,o);
  transformed*=1.-smoothstep(${(RANGE * .72).toFixed(1)},${(RANGE * .97).toFixed(1)},dd);
  float sway=(sin(uCgTime*1.4+o.x*.31+o.z*.23)+.45*sin(uCgTime*3.3+o.x*1.9))*.05*position.y*position.y;
  transformed.x+=sway;transformed.z+=sway*.6;
}`;

// PLANT_V shrinks each card before adding wind. Its horizontal radius is at most
// hypot(.5, .1) + .05 * 1.45 * hypot(1, .6) before the clump's yaw and scale.
export function plantView(scene, leaves) {
  return cullToView(scene, leaves, { count: () => leaves.count, boxOf(i, b) {
    const a = leaves.instanceMatrix.array, o = i * 16, x = a[o + 12], y = a[o + 13], z = a[o + 14];
    const r = .62 * Math.hypot(a[o], a[o + 2]) + .02;
    b[0] = x - r; b[1] = y - .02; b[2] = z - r;
    b[3] = x + r; b[4] = y + a[o + 5] + .02; b[5] = z + r;
  } });
}

// the two streams wear the same pictures: loaded once, given back with the last of them
const sheets = new Map();
export function createCheonggyeStream({ THREE: T0 }, scene, name = 'cheonggyecheon') {
  const main = name === 'cheonggyecheon';
  const U = { tCg: { value: null }, tCgArt: { value: null }, uCgNight: { value: 0 }, uCgGreen: { value: 0 }, uCgTime: { value: 0 }, uCgWet: { value: 0 }, uCgSnow: { value: 0 } };
  const base = document.baseURI, solid = new Map(), plant = new Map();
  let C = null, dead = false, timer = 0, body = null, leaves = null, leafView = null, atS = NaN, job = null, asked = false, art = 0, blank = null, old = null, fence = [], fenceAt = NaN, owner = null, lane = null, starts = [], paint = null, road = null;
  // the street above the walls: without the file the railing stops at the street masks and there is no cycle track
  let street = null; if (main) fetch(new URL('data/cheonggye-track.json', base)).then(r => r.ok ? r.json() : null).then(d => { street = d; if (C && d) { C.street = d; fenceAt = NaN; } }, () => {});
  // 22,000 corners. In one go this was a frame of 80 ms on the way into Jongno and Myeongdong, so it takes its turns like the rest.
  const laying = () => { if (dead || !road) return; const t = performance.now(); let r; do r = road.next(); while (!r.done && performance.now() - t < 2); if (!r.done) { nextTurn(laying); return; } road = null; starts = r.value.starts; lane = new T0.Mesh(r.value.geometry, paint); lane.name = 'cgc-cycle-track'; lane.receiveShadow = true; lane.raycast = () => {}; lane.visible = false; scene.add(lane); };
  const pave = (d, s) => { if (!street || dead) return; if (!paint) { paint = new T0.MeshStandardMaterial({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); paint.name = 'cgc-cycle-track'; road = layTrack(T0, C); nextTurn(laying); }
    if (!lane) return;
    // one mesh in the order of the stream: only the slices within LANES m of the eye are drawn
    const n = starts.length - 1, lo = min(n, max(0, floor((s - LANES) / SLICE))), hi = min(n, max(0, floor((s + LANES) / SLICE) + 1)); lane.geometry.setDrawRange(starts[lo], starts[hi] - starts[lo]); lane.visible = d < LANES && hi > lo && starts[hi] > starts[lo] && !scene.userData.underRoof; const w = U.uCgWet.value; paint.roughness = .9 - .4 * w; paint.color.setScalar(1 - .35 * w); };
  // the figure sheet of the procession is only on the graphics card while its wall is near
  const mural = s => {
    const w = ART[0], near = s > w.a - 330 && s < w.b + 330;
    if (near && !art) { art = 1; picture('cheonggye_banchado', true).then(t => { if (dead || !art) return give(t); t.anisotropy = 8; U.tCgArt.value = t; art = 2; }, () => { art = 0; }); }
    else if (!near && art === 2) { const t = U.tCgArt.value; U.tCgArt.value = blank; art = 0; give(t); }
  };
  const unfence = () => { if (fence.length) owner?.removeExtra(fence); fence = []; fenceAt = NaN; };
  const enclose = (s, coll) => { if (!coll?.addExtra || abs(s - fenceAt) < PIECE && coll === owner) return; unfence(); owner = coll; fenceAt = s; for (let k = floor((s - 45) / PIECE); k <= floor((s + 45) / PIECE); k++) fence.push(...barriers(C, k)); if (fence.length) coll.addExtra(fence); };
  const picture = (name, srgb) => { const h = sheets.get(name) || { n: 0, t: load(name, srgb) }; h.n++; sheets.set(name, h); return h.t; }, give = t => { for (const [k, h] of sheets) h.t.then(v => { if (v === t && !--h.n) { sheets.delete(k); t.dispose(); } }, () => {}); };
  const load = (name, srgb) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const t = new T0.Texture(im); t.wrapS = t.wrapT = T0.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = T0.SRGBColorSpace; t.needsUpdate = true; ok(t); }; im.onerror = no; im.src = new URL('textures/' + name + '.webp', base).href; });
  // The channel lies five metres under the street, so from a street further off its walls, water and lanterns are only hidden work:
  // up to nine draws, because one part of the channel is over a kilometre long. Seen from above everything stays.
  let sunk = false, channel = null; const LANTERNS = /^cheonggye-lanterns/;
  const sink = (d, eye) => {
    const y = G()?.heightAt?.(eye.x, eye.z), up = Number.isFinite(y) ? eye.y - y : 99; sunk = !!scene.userData.underRoof || outOfSight(sunk, d, up); // underRoof: in the covered lane of a market (visit/market-table.js)
    if (channel) channel.visible = !sunk; if (main) for (const o of scene.children) if (LANTERNS.test(o.name)) o.layers.mask = sunk ? 0 : 1;
  };
  const nearest = (x, z) => { const S = C.D.s; let b = -1, d = 1e18; for (let i = 0; i < S.length; i += 2) { const e = (S[i][0] - x) ** 2 + (S[i][1] - z) ** 2; if (e < d) { d = e; b = i; } } return [b * C.D.step, Math.sqrt(d)]; };
  let stood = null, tub = null, bare = true, dressed = false; // Seongbukcheon: one mesh for walls, stones and reeds (brook-mesh.js)
  function make(atlas) {
    if (tub) { U.tCgPlant = { value: atlas }; dressed = true; return; }
    body = new T0.Mesh(new T0.BufferGeometry(), C.mat); body.name = 'cgc-solids-levels'; body.receiveShadow = true; body.visible = false; body.raycast = () => {}; scene.add(body);
    // three crossed cards; normals lean up so a clump is lit as one soft mass
    const p = [], n = [], uv = [], idx = [];
    for (let k = 0; k < 3; k++) { const a = k * PI / 3 + .2, c = cos(a), s = sin(a), o = p.length / 3; for (let j = 0; j < 3; j++) for (const e of [-1, 1]) { const y = j / 2, b = .1 * y * y; p.push(c * e * .5 - s * b, y, s * e * .5 + c * b); n.push(c * e * .45, .85, s * e * .45); uv.push((e + 1) / 2, y); } for (let j = 0; j < 2; j++) { const a = o + j * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    const g = new T0.BufferGeometry(); g.setAttribute('position', new T0.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T0.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T0.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new T0.MeshStandardMaterial({ side: T0.DoubleSide, roughness: .95 }); m.name = 'cgc-leaf';
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { tCgPlant: { value: atlas } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 cgUv;varying vec2 cgS;uniform float uCgTime;').replace('#include <color_vertex>', '').replace('#include <begin_vertex>', PLANT_V);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 cgUv;varying vec2 cgS;uniform sampler2D tCgPlant;uniform float uCgGreen,uCgNight;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.36)*uCgNight*.2;')
        .replace('#include <color_fragment>', `vec4 cgT=texture2D(tCgPlant,cgUv);
float cgSoft=max(fwidth(cgUv.x)*576.,fwidth(cgUv.y)*288.);
if(cgT.a*(1.+.22*clamp(cgSoft-1.,0.,5.))<.42)discard;
float cgL=dot(cgT.rgb,vec3(.3,.6,.1));
diffuseColor.rgb=mix(cgT.rgb*.66,vec3(.3,.52,.12)*(.12+cgL*1.15),uCgGreen*(1.-smoothstep(.42,.6,cgL)*.85))*cgS.x*mix(.42,1.,smoothstep(0.,.45,cgS.y));`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal*=faceDirection;');
    };
    m.customProgramCacheKey = () => 'cgc-plant-1';
    leaves = new T0.InstancedMesh(g, m, CAP); leaves.name = 'cgc-plants-levels'; leaves.count = 0; leaves.visible = false; leaves.frustumCulled = false; leaves.receiveShadow = true; leaves.raycast = () => {};
    leaves.setColorAt(0, new T0.Color(0, 0, 0)); scene.add(leaves);
    leafView = plantView(scene, leaves);
  }
  function* rebuild(s) {
    const a = floor((s - RANGE) / PIECE), b = floor((s + RANGE) / PIECE), list = []; let nv = 0, ni = 0;
    for (const m of [solid, plant]) for (const id of m.keys()) { const k = id < 0 ? -id - 1 : id; if (k < a - 6 || k > b + 6) m.delete(id); }
    for (let k = a; k <= b; k++) {
      const far = abs((k + .5) * PIECE - s) > NEAR, id = far ? -k - 1 : k; let v = solid.get(id); if (!v) { solid.set(id, v = solids(C, k, far)); yield; } nv += v.n; ni += v.idx.length; list.push(v);
      if (!plant.has(k)) { plant.set(k, plants(C, k)); yield; }
    }
    if (piersOf(C).some(p => abs(p - s) < 700)) { const v = old ||= piers(C); nv += v.n; ni += v.idx.length; list.push(v); }
    if (tub) {
      const all = []; for (let k = a; k <= b; k++) { const away = abs((k + .5) * PIECE - s); for (const p of plant.get(k)) if (away < RANGE * .5 || p[8] < .6) all.push([away, p]); }
      all.sort((p, r) => p[1][8] * (.35 + p[0] / RANGE) - r[1][8] * (.35 + r[0] / RANGE)); yield;
      const R = reeds(all.slice(0, CAP_AT), RANGE); yield;
      tub.set(s, [...list, ford(C, s), stems(C, stood = scene.userData.streamTrees || [], s), R]); bare = false; api.stats = { triangles: tub.triangles, plants: min(CAP_AT, all.length), solids: ni / 3 }; return;
    }
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), uv = new Float32Array(nv * 2), col = new Uint8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, q = 0;
    for (const v of list) { pos.set(v.pos, o * 3); uv.set(v.uv, o * 2); col.set(v.col, o * 4); for (let i = 0; i < v.n; i++) for (let c = 0; c < 3; c++) nor[(o + i) * 4 + c] = v.nor[i * 3 + c] * 127; for (let i = 0; i < v.idx.length; i++) idx[q++] = v.idx[i] + o; o += v.n; }
    yield;
    const g = new T0.BufferGeometry(); g.setAttribute('position', new T0.BufferAttribute(pos, 3)); g.setAttribute('normal', new T0.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new T0.BufferAttribute(uv, 2)); g.setAttribute('color', new T0.BufferAttribute(col, 4, true)); g.setIndex(new T0.BufferAttribute(idx, 1));
    if (nv) g.computeBoundingSphere(); body.geometry.dispose(); body.geometry = g; body.visible = ni > 0;
    yield;
    const M = new T0.Matrix4(), Q = new T0.Quaternion(), Y = new T0.Vector3(0, 1, 0), V = new T0.Vector3(), Z = new T0.Vector3(), K = new T0.Color(), all = [];
    for (let k = a; k <= b; k++) { const away = abs((k + .5) * PIECE - s); for (const p of plant.get(k)) if (away < RANGE * .5 || p[8] < .6) all.push([p[8] * (.35 + away / RANGE), p]); }
    all.sort((p, r) => p[0] - r[0]);
    const n = min(CAP, all.length); for (let i = 0; i < n; i++) { const [x, y, z, t, w, h, card, shade] = all[i][1]; leaves.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(Y, t), Z.set(w, h, w))); leaves.setColorAt(i, K.setRGB(card / 8, shade, 0)); }
    leaves.count = n; leaves.visible = n > 0;
    if (n) uploadTransforms(leaves, n);
    leafView.changed();
    api.stats = { triangles: ni / 3 + n * 12, plants: n, solids: ni / 3 };
  }
  const strip = () => { if (tub && !bare) { job = null; tub.set(0, [], -1); bare = true; } }; // nobody near: walls and water in long pieces
  const pump = () => { if (dead || !job) return; const t = performance.now(); while (performance.now() - t < 2) if (job.next().done) { job = null; return; } nextTurn(pump); };
  const api = {
    stats: null, get ready() { return (!!body || dressed) && !job; }, get pictures() { return art === 2; },
    update() {
      const g = G(), eye = g?.camera?.position || g?.st?.pos; if (dead || !eye) return;
      if (!C) { channel = scene.getObjectByName?.(name); C = channel?.userData.cgc; if (C && !main) C.street = C.D.street; else if (C && street) C.street = street; if (C && !main) { tub = fold(T0, channel, C.D.step); tub.set(0, [], -1); } } if (!C) return;
      if (C.night) U.uCgNight = C.night; if (C.time) U.uCgTime = C.time;
      const [s, d] = nearest(eye.x, eye.z); sink(d, eye);
      // the player's own place counts for what stops a body, the camera's for what is drawn
      const p = g.st?.pos || eye, [ps, pd] = nearest(p.x, p.z); if (pd < 60) enclose(ps, g.streamer?.collider); else if (fence.length) unfence();
      if (d > 700) { if (lane) lane.visible = false; if (body) body.visible = leaves.visible = false; atS = NaN; strip(); return; }
      if (!asked) { asked = true; blank = new T0.Texture(Object.assign(document.createElement('canvas'), { width: 1, height: 1 })); blank.needsUpdate = true; U.tCgArt.value = blank; Promise.all([picture('cheonggye_detail'), picture('cheonggye_plants', true)]).then(([t, a]) => { if (dead) return; U.tCg.value = t; skins(T0, C, U); make(a); }, e => console.warn('[cheonggye-stream]', e?.message || e)); return; }
      const now = g.news?.now?.() ?? Date.now(); U.uCgGreen.value = bareAt(now, 37.57) ? 0 : 1 - .75 * foliageAt(now, 37.57);
      U.uCgWet.value = g.weather?.wet || 0; U.uCgSnow.value = g.weather?.snowCover || 0;
      if (main) pave(d, s);
      if (!body && !dressed) return;
      if (main) mural(s);
      if (d > 160 || scene.userData.underRoof) { if (body) body.visible = leaves.visible = false; atS = NaN; strip(); return; }
      if (!job && (!(abs(s - atS) < MOVE) || tub && stood !== (scene.userData.streamTrees || stood))) { atS = s; job = rebuild(s); pump(); }
    },
    dispose() { dead = true; clearInterval(timer); leafView?.dispose(); for (const m of [body, leaves]) if (m) { m.removeFromParent(); m.geometry.dispose(); if (m === leaves) m.material.dispose(); } if (lane) { lane.removeFromParent(); lane.geometry.dispose(); } paint?.dispose(); for (const u of [U.tCg, U.tCgArt]) if (u.value && u.value !== blank) give(u.value); blank?.dispose(); unfence(); },
  };
  timer = setInterval(api.update, 400);
  return api;
}
