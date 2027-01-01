// Model dimensions in metres, not survey measurements. The frontage is
// the entrance wing, not the full length of a platform or a shopping mall.
// Keep the street door at zero. Other values are offsets along that facade.
function plan(front,eave,roof,cladding,doors,width,depth,height,ceiling,tickets,rows) {
  return {front,eave,roof,cladding,doors,width,depth,height,ceiling,tickets,rows};
}
export const terminals={
  광명:plan(52,9,'vault','silver',[0,-16,-8,8,16],68,24,13,'truss',-1,3),
  천안아산:plan(37,8,'arcade','cobalt',[0,-11,11],48,22,7,'gallery',1,2),
  오송:plan(42,9,'bow','silver',[0,-9,9],54,23,6,'grid',-1,3),
  대전:plan(38,10,'slab','cobalt',[0,-8,8],52,26,10,'pillars',1,4),
  // The narrow lobby is centred between the two automatic doors.
  김천구미:{...plan(34,7,'shell','ivory',[0,9],38,20,8,'coffer',1,2),
    vestibule:15.3,vestibuleOffset:4.5,vestibuleDepth:2.36},
  동대구:plan(50,9,'sweep','sea',[0,-15,-7.5,7.5,15],64,28,9,'coffer',-1,4),
  경주:plan(44,8,'fan','pine',[0,-10,10],54,22,10,'grid',1,3),
  울산:plan(38,9,'portico','silver',[0,-9,9],46,24,9,'slats',-1,3),
  // Keep the five bays below the existing Busan Station glass hall. The
  // old 48 m frontage reached across the southern flight of plaza steps.
  부산:{...plan(48,11,'crescent','sea',[0,-14,-7,7,14],64,28,13,'truss',1,4),vestibule:33.6},
  용산:plan(40,12,'drum','sea',[0,-9,9],60,27,12,'gallery',-1,3),
  공주:plan(36,7,'bow','ivory',[0,10],42,17,6,'grid',1,2),
  익산:plan(31,10,'box','cobalt',[0,-8,8],42,23,9,'pillars',-1,3),
  // The plaza stair lands left of the centre of the glazed enclosure.
  정읍:{...plan(26,8,'lantern','stone',[0],36,19,7,'slats',1,2),
    vestibule:10.8,vestibuleOffset:-1.6,vestibuleDepth:2.36},
  광주송정:plan(26,9,'crescent','sea',[0,7],42,22,8,'clerestory',1,3),
  나주:plan(21,7,'steps','sand',[0],34,18,9,'ring',-1,2),
  목포:plan(26,6,'arcade','ivory',[0,-7,7],38,17,6,'grid',-1,3),
  전주:plan(24,6,'hapgak','wood',[0,-7,7],36,18,7,'coffer',1,2),
  남원:plan(26,7,'tiled','sand',[0,8],32,16,8,'clerestory',1,2),
  순천:plan(28,8,'slab','stone',[0,-8],38,18,7,'pillars',-1,2),
  여수엑스포:plan(34,8,'tower','brick',[0,-8],42,22,10,'truss',1,3),
  밀양:plan(30,7,'fins','sand',[0,-7,7],38,19,7,'slats',1,2),
  진영:plan(22,6,'fins','sand',[0],28,15,5,'grid',-1,1),
  창원중앙:plan(30,9,'portico','sea',[0,-8,8],40,20,10,'truss',-1,2),
  창원:plan(32,9,'crescent','sand',[0,9],40,19,7,'grid',1,2),
  마산:plan(40,8,'vault','sea',[0,-10,10],48,22,11,'clerestory',-1,3),
  // Keep all three doors under the name board; the landmark supplies the tiled roof.
  진주:{...plan(40,7,'tiled','vermilion',[0,-6.25,6.25],46,20,8,'timber',-1,3),
    vestibule:19.8,vestibuleDepth:2.36},
  수서:plan(36,7,'shell','plum',[0,-8,8],60,22,9,'gallery',1,4),
  동탄:plan(16,5,'skylight','plum',[0],54,16,5,'grid',-1,2),
  평택지제:plan(32,9,'box','ivory',[0,8],34,23,6,'pillars',1,2),
  청량리:plan(36,10,'twin','sea',[0,-8],50,24,11,'truss',-1,3),
  양평:plan(30,8,'steps','silver',[0,7],32,16,6,'grid',1,2),
  만종:plan(28,7,'fold','sand',[0,-8],34,16,8,'slats',-1,2),
  진부:plan(34,8,'wave','wood',[0,-9,9],38,19,9,'timber',1,2),
  강릉:plan(42,10,'oval','ivory',[0,-9,9],52,24,11,'truss',1,3),
  원주:{...plan(32,8,'tilt','stone',[0,6.4],38,19,8,'clerestory',-1,2),vestibule:20.6},
  // Jecheon: the existing three entrances share one recessed wing.
  // The landmark supplies its upper glass wall and illuminated name.
  제천:{...plan(34,9,'crescent','silver',[0,-6.4,6.4],42,20,7,'slats',1,3),vestibule:20.4},
  영주:plan(28,4.4,'canopy','stone',[0,-10,10],44,21,9,'timber',1,3),
  안동:plan(44,8,'wave','brick',[0,-9,9],48,22,9,'ring',-1,3),
  영등포:plan(30,12,'mall','sand',[0,-7,7],48,22,7,'gallery',1,3),
  수원:plan(46,11,'oval','silver',[0,-12,12],60,26,12,'ring',-1,4),
  오산:plan(32,8,'fold','silver',[0,-8],36,19,6,'pillars',1,2),
  평택:plan(34,10,'mall','sea',[0,-9,9],46,22,7,'coffer',-1,3),
  성환:plan(21,6,'vault','pine',[0],28,15,6,'grid',1,1),
  천안:plan(28,6,'ribbon','cobalt',[0,-8],38,18,5,'grid',1,3),
  전의:plan(17,4.6,'gable','rose',[0],22,12,4.6,'timber',1,1),
  조치원:plan(24,7,'wave','silver',[0,7],34,18,7,'coffer',-1,2),
  부강:plan(23,5,'steps','rose',[0],24,12,4.8,'grid',-1,1),
  신탄진:plan(22,9,'box','brick',[0],30,16,5,'grid',1,2),
  옥천:plan(26,5.5,'fold','brick',[0],28,14,5,'clerestory',1,1),
  영동:plan(28,5.5,'arcade','sand',[0,-7,7],30,15,5,'coffer',1,2),
  추풍령:plan(19,5,'sweep','stone',[0],22,12,4.5,'slats',-1,1),
  김천:plan(34,6,'ribbon','brick',[0,-9,9],40,19,5,'grid',-1,3),
  구미:plan(46,7,'arch','silver',[0,-10,10],52,23,10,'gallery',1,3),
  왜관:plan(22,5.6,'clock','sand',[0,7],28,14,5,'grid',-1,2),
  대구:plan(34,12,'mall','cobalt',[0,8],46,23,7,'pillars',1,3),
  경산:plan(28,7,'tower','stone',[0,-8],32,17,7,'clerestory',-1,2),
  남성현:plan(16,5.4,'steps','brick',[0],22,11,4.3,'grid',1,1),
  청도:plan(24,5,'ribbon','clay',[0,7],28,14,5,'slats',1,2),
  삼랑진:plan(22,5,'portico','pine',[0],26,13,5,'clerestory',-1,1),
  물금:plan(19,5.5,'vault','ivory',[0],26,15,5,'grid',1,2),
  구포:plan(32,6,'ribbon','silver',[0,-8],36,17,6,'pillars',-1,2),
  사상:plan(26,5,'gable','brick',[0],30,14,5,'slats',-1,1)
};
