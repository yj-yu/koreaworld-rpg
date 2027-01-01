export const names = {
  stamps: ['우편 도장 공방', 'Postage workshop'],
  mural: ['골목 벽화', 'Street mural'],
  market: ['이웃 교환 장터', 'Neighbour swap'],
  lights: ['집들이 등불', 'Housewarming lanterns'],
  lift: ['창문에서 마당으로', 'Window to yard'],
  truck: ['트럭에 짐 싣기', 'Load the truck'],
  route: ['골목길 운행', 'Drive the lanes'],
  repair: ['상자 그림 복원', 'Restore the print'],
  home: ['새집 꾸미기', 'Furnish the flat'],
  meal: ['첫 저녁', 'First dinner'],
  crane: ['동네 크레인', 'Neighbourhood crane'],
  recycle: ['재사용 공방', 'Reuse workshop'],
  garden: ['베란다 정원', 'Balcony garden']
};

export const instructions = {
  stamps: ['주사위를 굴려 기념 도장을 찍어요.', 'Roll a cube to print souvenir stamps.'],
  mural: ['본을 겹쳐 골목에 그림을 그려요.', 'Layer stencils to paint the lane.'],
  market: ['이웃이 찾는 물건으로 바꿔요.', 'Swap objects to meet your neighbours’ needs.'],
  lights: ['빛을 돌려 등불을 밝혀요.', 'Redirect light to the lanterns.'],
  lift: ['창문에서 상자를 골라 마당으로 내리세요.', 'Lower boxes from the windows to the yard.'],
  truck: ['짐의 무게와 모양을 보고 자리를 정하세요.', 'Pack by weight and shape.'],
  route: ['한 번에 한 칸씩 새집을 향해 운전하세요.', 'Drive one block at a time.'],
  repair: ['낡은 상자의 인쇄 자국에서 추억을 찾아요.', 'Find a memory in a faded print.'],
  home: ['가구를 돌리고 옮겨 가족의 소원을 들어주세요.', 'Turn and move furniture to meet the family’s needs.'],
  meal: ['주문서를 읽고 자리에 맞게 음식을 놓아요.', 'Match the dishes to the seats.'],
  crane: ['흔들림을 살펴 짐을 내려놓아요.', 'Set the load down as it swings.'],
  recycle: ['남은 재료를 새 물건으로 바꿔요.', 'Give leftover materials a second life.'],
  garden: ['햇살과 물을 나누어 작물을 키워요.', 'Share light and water between the plants.']
};

// Keep the quest book and the first screen independent of the puzzle code.
const modules = {
  stamps: () => import('./post/stamps/index.js'),
  lights: () => import('./lights/index.js'),
  market: () => import('./market/index.js'),
  mural: () => import('./mural/index.js'),
  lift: () => import('./lift/index.js'),
  truck: () => import('./truck/index.js'),
  route: () => import('./route/index.js'),
  repair: () => import('./repair/index.js'),
  home: () => import('./home/index.js'),
  meal: () => import('./meal/index.js'),
  crane: () => import('./crane/index.js'),
  recycle: () => import('./recycle/index.js'),
  garden: () => import('./garden/index.js')
};

const styles = {
  stamps: new URL('./post/stamps/style.css', import.meta.url).href,
  lights: new URL('./lights/style.css', import.meta.url).href,
  market: new URL('./market/style.css', import.meta.url).href,
  mural: new URL('./mural/style.css', import.meta.url).href,
  main: new URL('./style.css', import.meta.url).href,
  lift: new URL('./lift/style.css', import.meta.url).href,
  truck: new URL('./truck/style.css', import.meta.url).href,
  home: new URL('./home/style.css', import.meta.url).href,
  crane: new URL('./crane/style.css', import.meta.url).href,
  recycle: new URL('./recycle/style.css', import.meta.url).href,
  garden: new URL('./garden/style.css', import.meta.url).href
};

const pending = new Map();
export function stylesheet(key) {
  const url = styles[key];
  if (!url) return;
  if (!pending.has(key)) {
    pending.set(key,new Promise((resolve,reject)=>{
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      link.onload = () => resolve();
      link.onerror = () => {
        link.remove();
        pending.delete(key);
        reject(new Error('Moving Day stylesheet'));
      };
      document.head.append(link);
    }));
  }
  return pending.get(key);
}

export async function loadChapter(key) {
  const [chapter] = await Promise.all([modules[key](),stylesheet(key)]);
  return chapter;
}
