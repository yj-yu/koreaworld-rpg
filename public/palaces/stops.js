import {survey} from './survey.js';
const stories={
  '15114526':['명정전 마당 남쪽을 따라 이어지는 행각입니다. 기둥 사이로 마당을 바라보세요.','Look between the posts of the south gallery toward the courtyard of Myeongjeongjeon.'],
  '15115296':['자경전 동북쪽의 전각입니다. 대청을 중심으로 양쪽으로 이어진 방과 긴 처마를 살펴보세요.','This hall lies northeast of Jagyeongjeon. Notice the rooms on either side of the central hall.'],
  '15115248':['왕이 정사를 보던 사정전 동쪽의 만춘전입니다. 문 안쪽의 기둥과 천장 짜임을 살펴보세요.','Manchunjeon stands east of Sajeongjeon. Look up at the timber joints.'],
  '15115295':['왕세자가 생활하던 동궁의 전각입니다. 마루를 중심으로 양옆 방을 살펴보세요.','This hall served the crown prince. Compare the rooms on either side of the wooden floor.'],
  '15115286':['왕실의 초상 때 빈전으로 쓰인 전각입니다. 마당에서 문까지 이어진 단을 살펴보세요.','This hall served as a royal mortuary. Follow the terraces from the court.'],
  '15104841':['고종이 외국 사신을 접견하던 곳입니다. 실내에서 천장과 창호 장식을 살펴보세요.','Gojong received foreign envoys here. Look at the ceiling and window lattice.'],
  '15104853':['목조 중층 전각입니다. 마당에서 두 층의 처마가 겹치는 모습을 보세요.','Look for two tiers of eaves above this timber hall.'],
  '15114545':['창경궁에서 왕이 정사를 보던 편전입니다. 동향인 명정전과 달리 남쪽을 향합니다.','This council hall faces south, unlike the east-facing throne hall.'],
  '15114551':['왕비가 생활하던 침전입니다. 지붕 꼭대기에 용마루를 두지 않았습니다.','The queen’s residence has a roof without a raised central ridge.'],
  '15114552':['사방이 트인 정자입니다. 기둥 사이로 마당과 이웃 전각이 보입니다.','Look through the open bays of this pavilion toward the courtyard.'],
  '15114643':['금천교를 건너 만나는 문입니다. 문 너머로 숙장문 쪽 길이 이어집니다.','Beyond the stream crossing, this gate leads toward Sukjangmun.'],
  '15114641':['후원의 육각 정자입니다. 겹지붕과 기둥을 따라 여섯 모서리를 찾아보세요.','Follow the double roof of this garden pavilion around its six corners.'],
  '15114645':['후원의 연못가에 있는 초가지붕 정자입니다. 기와지붕과 질감을 비교해 보세요.','Compare this thatched roof beside the pond with tiled roofs nearby.'],
  '15114592':['종묘의 제례 공간 중 하나입니다. 기단 위에 놓인 작은 사당을 살펴보세요.','Study the small shrine and its raised base in the royal ancestral complex.'],
  '15115303':['토지와 곡식의 신에게 제사를 올리던 두 단입니다. 나란히 놓인 단을 비교해 보세요.','Compare the paired altars for rites to the gods of land and grain.']
};
export function story(s){
  return stories[s.id]??(s.gate?['기둥 사이 통로와 담장이 만나는 모양을 살펴보세요.','Study where the passage meets the walls.']:
    s.h?['문턱에서 마루 높이를 확인하고 위를 올려다보세요. 실측 모형에서 보와 기둥이 만나는 부분을 볼 수 있습니다.','Look up from the floor to see how the timber beams meet the posts.']:
    ['지면의 높이와 경계를 따라 걸으며 석재와 목재가 만나는 부분을 살펴보세요.','Follow the edge of the structure and compare its stone and timber surfaces.']);
}
// Survey-local coordinates of approaches tested around walls and adjacent halls.
const approaches={
  "4562":[0,24,0,17],"4565":[0,30,0,23],"4577":[-6,5.6,0,5.6],
  "4584":[0,30,0,23],"4588":[-12,0,-6,0],"4589":[0,14.9,0,9.9],"4591":[-2,11.9,-2,4.9],"4593":[0,-13,0,-7],
  "2143":[-5,4.43,0,4.43],"4544":[-3,9.91,-3,4.91],"4621":[0,-11.38,0,-5.38],"4645":[-5,4.96,0,4.96],"4647":[-5,4.44,0,4.44],"4652":[-3,16.53,-3,11.53],"4672":[-5,8.54,0,8.54],"5262":[-5,11.27,0,11.27],"5263":[-6,11.31,-1,11.31],"5268":[-6,11.53,-1,11.53],"5279":[15,2,10,2],"5287":[3,9.89,3,4.89]};
export function surveyTours(routes,tours){
  for(const s of survey){
    const id='survey-'+s.id;
    const d=s.size[2]*s.scale/2, end=s.h?Math.max(s.door*s.scale+1.9,d+.45):d+1.6;
    const side=s.id==='15115299'?9:s.id==='15115303'?-4:0;
    const [x,z,u,v]=approaches[s.id.slice(-4)]||[side,end+7,side,end];
    routes[id]=[[x,z],[u,v]].map(([a,b])=>[s.x+Math.sin(s.yaw)*b+Math.cos(s.yaw)*a,s.z+Math.cos(s.yaw)*b-Math.sin(s.yaw)*a]);
    tours[id]=[s.title,s.en,[
      [0,s.title+' 앞',s.en+' approach',s.estimated?'국가유산청 실측 모형입니다. 이곳의 배치는 추정입니다.':'앞쪽의 실측 모형으로 걸어가세요.','Walk toward the measured model. The placement is approximate.'],
      [1,s.title,s.en,...story(s)]
    ]];
  }
}
export const surveyYaw=Object.fromEntries(survey.map(s=>{
  const a=approaches[s.id.slice(-4)];
  return ['survey-'+s.id,s.yaw+(a?Math.atan2(a[2],a[3]):0)];
}));
