import {frame} from './north-kimchaek-kit.js';
import {cloth} from './north-pyongsong-paint.js';

const zinc=0xaaa99f,iron=0x222225;
export function* engine(b,{h,l,sill,top,band,paint,i}){
  const q=frame(b,[0,0,-l],180);
  q.box(0,.854,.02,2.057,.818,.047,0x323231);
  for(let a=0;a<11;a++)
    q.box(0,.572+a*.054,.054,1.704,.029,.042,zinc);
  yield;
  q.box(0,.441,.054,2.34,.19,.213,0x5b5a55);
  q.box(0,.475,.169,2.333,.05,.039,zinc);
  q.box(.453,1.169,.064,.428,.143,.021,0x343749);
  q.box(0,sill,.008,2.162,.168,.024,band);
  for(const s of [-1,1]){
    for(const j of [0,1,2])
      q.box(s*.958,.652+j*.137,.053,.186,.117,.072,[0x9a3021,0xb51f18,0xf2a746][j]);
    yield;
    q.box(s*.877,h-.188,.016,.211,.075,.073,0x8c2118);
    q.face([s*.022,sill+.176,.019],[s*1.033,sill+.176,.019],
      [s*1.033,top-.049,-.025],[s*.022,top-.049,-.025],0xf3ecd2,cloth);
    q.box(s*.986,h+.048,-l,.037,.077,2*l-.881,zinc);
    yield;
  }
  b.box(0,h+.064,-l*.049,1.682,.154,1.536,i===0?paint:0xe8dbc2);
  b.box(0,h+.142,-l*.022,1.422,.053,1.147,iron);
  for(let j=-6;j<=6;j++)
    b.box(0,h+.171,j*.086-l*.022,1.416,.038,.042,zinc);
  yield;
  b.box(0,h+.061,-l*.572,.889,.147,.715,zinc);
  b.box(0,h+.146,-l*.572,.951,.027,.786,paint);
  b.box(0,h+.061,l*.574,.847,.132,.617,zinc);
  b.box(0,h+.134,l*.574,.913,.048,.731,paint);
}
