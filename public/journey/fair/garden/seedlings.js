// The neighbourhood garden is a planning game. The crop groups, costs and
// harvest quantities describe this puzzle, not real farm yields or advice.
const beds=[
  [
    ['완두콩','Garden peas','#8bca62'], ['열무','Young radish','#c3d27d'],
    ['상추','Lettuce','#79d8b1'], ['딸기','Strawberries','#ff8385'],
  ],
  [
    ['방울토마토','Cherry tomatoes','#f7987d'], ['오이','Cucumber','#77c982'],
    ['가지','Eggplant','#c69ae5'], ['풋고추','Green chilli','#99dd9b'],
  ],
  [
    ['당근','Carrots','#ffb377'], ['고구마','Sweet potato','#e4a1be'],
    ['단호박','Squash','#f7ca6f'], ['배추','Napa cabbage','#b2d992'],
  ],
  [
    ['시금치','Spinach','#8fc47e'], ['겨울 무','Winter radish','#d1dec2'],
    ['대파','Spring onions','#8dcda0'], ['눈 속 갓','Mustard greens','#bcdf69'],
  ],
];

export function randomSource(seed,region,month) {
  let word=seed^Math.imul(month,0x7f4a7c15);
  for (const char of String(region)) word=Math.imul(word^char.charCodeAt(0),0x01000193);
  return max=>{
    word=(word+0x6d2b79f5)|0;
    let mix=Math.imul(word^(word>>>15),word|1);
    mix^=mix+Math.imul(mix^(mix>>>7),mix|61);
    return Math.floor(((mix^(mix>>>14))>>>0)*max/4294967296);
  };
}

export function mix(list,rand) {
  const result=list.slice();
  for (let i=result.length-1;i>0;i--) {
    const j=rand(i+1);
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}

export const blank=()=>Array(9).fill(-1);
export const position=(i,width=3)=>String.fromCharCode(65+i%width)+(Math.floor(i/width)+1);
export const symbols=['●','▲','◆'];

function arrangements() {
  const patterns=[];
  const assigned=blank(), stock=[3,3,3];
  function fill(i) {
    if (i===assigned.length) {
      patterns.push(assigned.slice());
      return;
    }
    for (let crop=0;crop<3;crop++) {
      if (!stock[crop] || (i%3 && assigned[i-1]===crop) || assigned[i-3]===crop) continue;
      assigned[i]=crop;
      stock[crop]--;
      fill(i+1);
      stock[crop]++;
    }
  }
  fill(0);
  return patterns;
}
const layouts=arrangements();

export function plantCost(garden,places) {
  return places.reduce((cost,value,i)=>cost+(value<0 ? 0 : garden.cost[i][value]),0);
}

export function reviewBeds(garden,places) {
  const stock=[3,3,3];
  const conflicts=new Set();
  for (const [i,crop] of places.entries()) {
    if (crop<0) continue;
    stock[crop]--;
    const left=i%3 && places[i-1]===crop;
    const above=places[i-3]===crop;
    if (left) conflicts.add(i-1);
    if (above) conflicts.add(i-3);
    if (left || above) conflicts.add(i);
  }
  const total=plantCost(garden,places);
  const ready=!conflicts.size && stock.every(n=>n===0) && total<=garden.limit;
  return {stock,conflicts,total,ready};
}

export function seedPlan(rand,level,month) {
  const season=Math.floor((month%12)/3+3)%4;
  const crops=mix(beds[season],rand).slice(0,3).map(([ko,en,colour],i)=>
    ({name:[ko,en],colour,mark:symbols[i]}));
  const model=layouts[rand(layouts.length)];
  const fixed=blank();
  const indices=mix(model.map((_,i)=>i),rand).slice(0,4-level);
  for (const i of indices) fixed[i]=model[i];
  const cost=fixed.map(value=>value<0 ? mix([0,1,2],rand) : [0,0,0]);
  const viable=layouts.filter(row=>row.every((crop,i)=>fixed[i]<0 || fixed[i]===crop));
  const best=Math.min(...viable.map(row=>plantCost({cost},row)));
  const goals=viable.filter(row=>plantCost({cost},row)===best);
  return {crops,fixed,cost,best,goals,limit:best+4-level,season};
}

export function plantHint(garden,places) {
  let nearest,changes=10;
  for (const goal of garden.goals) {
    const edits=places.filter((crop,i)=>crop>=0 && crop!==goal[i]).length;
    if (edits<changes) {
      changes=edits;
      nearest=goal;
    }
  }
  // Reclaim a mismatched seedling first. It might be the last of its kind.
  const wrong=places.findIndex((crop,i)=>crop>=0 && crop!==nearest[i]);
  if (wrong>=0) return {plot:wrong,crop:-1};
  const plot=places.indexOf(-1);
  return plot<0 ? null : {plot,crop:nearest[plot]};
}
