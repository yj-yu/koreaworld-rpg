// Real-world metres. One XY conversion shared by the guide and walking tests.
import {surveyTours} from './stops.js';
export function palaceSites(origin){
const xy = ([lat,lon])=>[(lon-origin.lon)*origin.kx,(origin.lat-lat)*origin.kz];
const local = (lat,lon,angle) => ([u,v]) => {
  const [x,z]=xy([lat,lon]), c=Math.cos(angle),s=Math.sin(angle);
  return [x+c*u+s*v,z-s*u+c*v];
};
// Optional outlying walks start from their own public approaches.
const gardens = {
  buyongji: [[212,324],[208,320],[192,289],[145,307],[164,340],[180,334],[184,339],[194,334],[194,327],[208,320]]
    .map(local(37.584531,126.990873,0)),
  chundangji: [[-29,-97],[-23,-92],[-21,-86],[-22,-78],[-24,-74],[-25,-60],[-23,-52],[-24,-37],[9,16],[35,32]]
    .map(local(37.581384,126.994734,0)),
  seokjojeon: [[-89,-.6],[-81,-4],[-81,-14],[-81,-24],[-88,-25],[-87,-39],[-87,-46],[-88,-49],[-88,-51.6]]
    .map(local(37.565762,126.975236,0)),
  gyeonghoeru: [[-41,31],[-46,30.5],[-52,30]]
    .map(local(37.579973,126.976768,0)),
  taeryeongjeon: [[-48.5,-21],[-48.5,-28.5],[-48,-37],[-47,-45]]
    .map(local(37.57128,126.96821,.56264)),
};
const routes = {
  ...gardens,
  gyeonghuigung: [
    [1.9,246],[1.9,231.1],[1.9,219],[-4.12,162.36],[-4,100],
    [-3.3,52],[-3.3,36],[-3.3,19],[-2.6,6],[-2.3,-5],
    [18,-5],[18,-36],[-8,-36],[-8,-42],[-8,-49],[-1,-50],
  ].map(local(37.57128,126.96821,.56264)),
  geumcheon: [-24,-12,0,12,24].map(u=>[193.9+.862*u,241.6+.507*u])
    .map(local(37.57128,126.96821,.56264)),
  gyeongbokgung: [
    [37.575760,126.976818],[37.575960,126.976830],[37.576954,126.976905],
    [37.577726,126.976945],[37.57817,126.97697],[37.57830,126.97698],
  ].map(xy),
  deoksugung: [
    [37.564990,126.976790],[37.565032,126.976549],[37.565125,126.976000],
    [37.564980,126.974600],[37.565232,126.974668],[37.56548,126.97475],[37.56559,126.97478],
  ].map(xy),
  changdeokgung: [
    [37.577670,126.989880],[37.577858,126.989937],[37.578452,126.989978],
    [37.578466,126.990085],[37.578560,126.991210],[37.578815,126.991170],
    [37.579125,126.991130],[37.57922,126.99110],
  ].map(xy),
  changgyeonggung: [
    [37.578870,126.996550],[37.578854,126.996360],[37.578838,126.996065],[37.578807,126.995727],
    [37.57879,126.99527],[37.57878,126.99512],
  ].map(xy),
};
// Stop index, Korean and English title and field notes. Intermediate points guide turns.
const tours = {
  gyeongbokgung:['경복궁','Gyeongbokgung',[
    [0,'광화문','Gwanghwamun','세 홍예문 위로 두 층 문루가 보입니다. 가운데 길을 따라 다음 문들을 겹쳐 보세요.','Look up at the two storeys above the three arches. The gates ahead line up on one axis.'],
    [2,'흥례문 앞','Heungnyemun approach','광화문과 흥례문 사이 동쪽에 매표소가 있습니다. 문 너머 영제교는 궁 안을 흐르는 금천을 건넙니다.','The ticket office lies east of the forecourt. Yeongjegyo crosses the stream beyond the gate.'],
    [3,'근정문 앞','Geunjeongmun approach','문을 지나면 품계석이 늘어선 조정입니다. 중앙의 어도와 양쪽 길의 높이를 비교해 보세요.','Beyond this gate, compare the raised royal path with the lanes beside the rank stones.'],
    [5,'근정전','Geunjeongjeon','두 겹의 지붕과 두 단의 월대를 아래에서 올려다보세요. 왕의 즉위식과 큰 국가 의례가 열린 정전입니다.','Look up from the two terraces to the double roof. Coronations and great state ceremonies took place here.']]],
  changdeokgung:['창덕궁','Changdeokgung',[
    [0,'돈화문','Donhwamun','정문과 정전이 일직선에 놓이지 않습니다. 문을 통과해 오른쪽으로 꺾이는 길을 따라가세요.','This main gate does not face the throne hall directly. Follow the bend to your right inside.'],
    [3,'금천교','Geumcheongyo','물길을 건너 동쪽으로 이동합니다. 길 끝에서 다시 북쪽을 바라보면 인정문으로 이어집니다.','Cross the water heading east. Turn north at the far end to face Injeongmun.'],
    [5,'인정문 앞','Injeongmun approach','인정문을 지나면 시야가 넓어지며 정전과 앞마당이 한눈에 들어옵니다.','Pass under the gate and watch the courtyard open out before the throne hall.'],
    [7,'인정전','Injeongjeon','월대 가장자리에 돌난간이 없는 점을 살펴보세요. 겹지붕 아래에서 왕이 외국 사신을 맞았습니다.','Notice the open edges of the terrace. The king received foreign envoys beneath this double roof.']]],
  changgyeonggung:['창경궁','Changgyeonggung',[
    [0,'홍화문','Honghwamun','궁의 동쪽 정문입니다. 서쪽으로 들어가면서 문루의 붉은 기둥 사이로 다음 문을 찾아보세요.','Enter from the east and frame the next gate between the red posts.'],
    [2,'옥천교','Okcheongyo','홍화문과 명정문 사이에 옥천교가 놓입니다. 물길 너머로 정전의 중심축을 따라가세요.','Okcheongyo lies between the two gates. Follow the axis across the stream.'],
    [3,'명정문 너머','Beyond Myeongjeongmun','전각을 둘러싼 행각은 마당의 경계를 이룹니다. 지붕선이 이어지는 모습을 따라가 보세요.','Trace the roofline of the covered galleries that enclose this courtyard.'],
    [5,'명정전','Myeongjeongjeon','동향으로 세운 단층 정전입니다. 중층 정전과 달리 한 줄로 길게 이어지는 처마를 살펴보세요.','This single-storey throne hall faces east. Take in the long sweep of its eaves.']]],
  deoksugung:['덕수궁','Deoksugung',[
    [0,'대한문','Daehanmun','동쪽 출입구입니다. 돌담을 따라 시선을 옮긴 뒤 문 안으로 들어가세요.','Follow the stone wall with your eyes before passing through the eastern entrance.'],
    [2,'금천교 일대','Stream crossing','문을 지나 서쪽으로 걸어갑니다. 길이 꺾이는 곳에서 중화문을 향해 북쪽으로 돌아보세요.','Continue west from the entrance. Turn north at the bend toward Junghwamun.'],
    [4,'중화문 방향','Toward Junghwamun','궁의 입구와 정전의 방향이 다릅니다. 문을 통과하며 정전 앞 돌계단을 찾아보세요.','The axes of the entrance and throne hall differ. Look through the gate toward the stone stairs.'],
    [6,'중화전','Junghwajeon','대한제국의 정전입니다. 두 단의 석조 월대 위에 놓인 단층 목조 전각의 비례를 살펴보세요.','The throne hall of the Korean Empire stands on a two-level terrace. Compare the timber structure with its stone base.']]],
  gyeonghuigung:['경희궁','Gyeonghuigung',[
    [0,'흥화문','Heunghwamun','현재의 흥화문에서 시작합니다. 숭정문까지 이어지는 긴 진입로를 따라가세요.','Start at the relocated main gate. Take the long approach to Sungjeongmun.'],
    [5,'숭정문','Sungjeongmun','흥화문은 궁의 정문이고 숭정문은 정전 앞마당으로 들어가는 문입니다.','The first gate led into the palace. This gate opens into the ceremonial court.'],
    [9,'숭정전','Sungjeongjeon','단층 지붕 아래 정면 다섯 칸을 세어 보세요. 전각 오른쪽을 돌아 뒤편으로 갑니다.','Count the five bays under the single roof. Go around the right side of the hall.'],
    [12,'자정문','Jajeongmun','정전 뒤에 편전으로 이어지는 문이 있습니다. 행각 사이 열린 통로를 따라가세요.','Behind the throne hall, take the opening between the galleries into the council court.'],
    [15,'자정전','Jajeongjeon','왕이 신하들과 정사를 논하던 편전입니다. 앞서 본 의례 공간과 마당의 규모를 비교해 보세요.','The king met his officials here. Compare this smaller court with the ceremonial space you just crossed.']]],
};

// Separate short walks start near each landmark. No invented through-route to the gardens.
const sideTours = {
  buyongji:['창덕궁 후원','Secret Garden',[
    [0,'부용지 둘레','Buyongji walk','연못을 따라 천천히 걷습니다. 물가에 가까운 정자와 언덕 위 전각을 비교해 보세요.','Follow the pond edge and compare the waterside pavilion with the building on higher ground.'],
    [3,'연못 북쪽','North bank','사각 연못과 둥근 섬의 형태를 살펴보세요.','Look for the contrast between the rectangular pond and the round island.'],
    [9,'부용지 동쪽','East bank','연못 반대편에서 정원과 나무가 겹쳐 보이는 모습을 살펴보세요.','Look back across the water at the layers of garden and trees.']]],
  chundangji:['창경궁 춘당지','Chundangji',[
    [0,'춘당지 산책로','Pond path','전각의 곧은 길을 벗어나 연못 가장자리를 따라 걸어보세요.','Leave the straight ceremonial axis and follow the curving pond path.'],
    [9,'춘당지 남쪽','South bank','북쪽을 돌아보며 물가의 굴곡과 나무가 만든 경계를 찾아보세요.','Look north along the winding shoreline and the tree line.']]],
  gyeonghoeru:['경복궁 경회루','Gyeonghoeru',[
    [0,'경회루 접근로','Pavilion approach','물가에서 누각을 바라보기 좋은 방향으로 걸어갑니다.','Walk toward the waterside view of the pavilion.'],
    [2,'경회루 앞','Pavilion view','연회가 열리던 누각입니다. 돌기둥이 받치는 위층과 물가 사이의 빈 공간을 살펴보세요.','Notice the open space under the banquet hall raised on stone pillars.']]],
  seokjojeon:['덕수궁 석조전','Seokjojeon',[
    [0,'석조전 정원','Seokjojeon garden','분수 오른편으로 돌아 화단 사이에서 정면 열주를 바라보세요.','Pass the fountain on the right to look toward the colonnade.'],
    [2,'분수 옆','Beside the fountain','양쪽에 마주 보는 화단을 지나 현관 계단 쪽으로 향합니다.','Follow the path between the flower beds toward the entrance.'],
    [8,'현관 앞','Front steps','계단 상단에서 정원 쪽으로 돌아보세요. 정면의 축을 따라 공간이 펼쳐집니다.','Turn toward the garden at the top of the steps to see the central axis.']]],
  taeryeongjeon:['경희궁 태령전','Taeryeongjeon',[
    [0,'태령전 진입로','Side court','숭정전 서쪽의 작은 마당으로 이동합니다.','Approach the smaller court west of the throne hall.'],
    [3,'태령전','Taeryeongjeon','영조의 어진을 모셨던 전각입니다. 정전과 지붕의 규모를 비교해 보세요.','This hall once held the portrait of King Yeongjo. Compare the roof with that of the throne hall.']]],
  geumcheon:['경희궁 금천교','Geumcheongyo',[
    [0,'금천교 서쪽','West approach','현재의 흥화문과 떨어져 있는 다리입니다. 난간 사이로 건너가 보세요.','The bridge now stands apart from Heunghwamun. Cross between the parapets.'],
    [4,'금천교 동쪽','East approach','뒤돌아 다리와 현재 출입구의 위치를 비교해 보세요.','Look back and compare the bridge axis with the present entrance.']]],
};

surveyTours(routes,sideTours);
return {gardens,routes,tours,sideTours};
}
