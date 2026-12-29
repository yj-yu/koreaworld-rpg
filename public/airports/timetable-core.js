// Real domestic flight timetable (data/airports/domestic-flights.json, baked by
// scripts/bake-airport-schedules.mjs). No DOM, no three: node can run it.
// Routes, departure times and flight digits are as published. The split into
// weekdays and weekends is estimated from the two days upstream sampled.
const DAY=86400, HOUR=3600, KST=9*HOUR;
export const WEEKDAY=1, WEEKEND=2;

// 1970-01-01 was a Thursday. Sunday is 0.
const weekend=day=>((day+4)%7+7)%7%6===0;

export function decode(table) {
  const by=new Map();
  for(const [code,a] of Object.entries(table.dep)) {
    const lists=[[],[]];
    for(let i=0;i<a.length;i+=4) {
      const flight={min:a[i],to:table.airports[a[i+1]],no:a[i+2],days:a[i+3]};
      if(flight.days&WEEKDAY)lists[0].push(flight);
      if(flight.days&WEEKEND)lists[1].push(flight);
    }
    by.set(code,lists);
  }
  return {by,release:table.release,sampled:table.sampled};
}

const dayList=(tt,code,day)=>tt.by.get(code)?.[weekend(day)?1:0]||[];

// The next real departures at or after an epoch second, into the following
// days. `at` is the epoch second of the scheduled departure.
export function nextDepartures(tt,code,sec,count=3) {
  const out=[], today=Math.floor((sec+KST)/DAY), from=sec+KST-today*DAY;
  for(let day=today;day<today+8 && out.length<count;day++)
    for(const flight of dayList(tt,code,day)) {
      if(day===today && flight.min*60<from)continue;
      out.push({...flight,at:day*DAY+flight.min*60-KST});
      if(out.length===count)break;
    }
  return out;
}

// Estimated flights a week on one route: weekday rows on five days, weekend
// rows on two.
export function weekly(tt,from,to) {
  const [weekdays,weekends]=tt.by.get(from)||[[],[]];
  const count=list=>list.filter(f=>f.to===to).length;
  return count(weekdays)*5+count(weekends)*2;
}

export const destinations=(tt,code)=>
  [...new Set((tt.by.get(code)||[]).flat().map(f=>f.to))].sort();

// Presentation layer, not the timetable: the game opens one gate every
// `period` seconds, far more often than a small airport has flights. Each
// game cycle boards a real flight of the current KST clock hour, in order.
// In an hour without departures it boards those of the next hour that has
// some, tomorrow's first flights after the last one tonight. Terminals of
// one field take alternate flights.
function firstHour(tt,code,sec) {
  // The daily lists are sorted. Read one hour directly rather than
  // constructing 60 departures (up to eight days at small fields).
  const first=Math.floor((sec+KST)/DAY);
  const from=Math.floor((sec+KST-first*DAY)/HOUR)*60;
  for(let day=first;day<first+8;day++) {
    const list=dayList(tt,code,day);
    let begin=0;
    if(day===first)while(begin<list.length && list[begin].min<from)begin++;
    if(begin===list.length)continue;
    const until=Math.floor(list[begin].min/60)*60+60;
    let end=begin+1;
    while(end<list.length && list[end].min<until)end++;
    return {day,list,begin,end};
  }
}

const dated=(flight,day)=>({...flight,at:day*DAY+flight.min*60-KST});

export function hourBlock(tt,code,sec) {
  const block=firstHour(tt,code,sec), out=[];
  if(block)for(let i=block.begin;i<block.end;i++)out.push(dated(block.list[i],block.day));
  return out;
}

// Pass a fresh empty array for the board. Its entries are read-only rows from the decoded table.
export function gateFlight(tt,code,start,period,terminal=0,terminals=1,after) {
  const block=firstHour(tt,code,start);
  if(!block)return null;
  const {day,list,begin,end}=block;
  const cycle=Math.floor(((start+KST)%HOUR+HOUR)%HOUR/period);
  const index=begin+(cycle*terminals+terminal)%(end-begin);
  // Continue at the precise row, including other flights at the same minute.
  // Only the departure board needs the two following rows.
  if(after)for(let d=day;d<day+8 && after.length<2;d++) {
    const rows=d===day?list:dayList(tt,code,d);
    for(let i=d===day?index+1:0;i<rows.length && after.length<2;i++)after.push(rows[i]);
  }
  return dated(list[index],day);
}

// Departures abroad (data/airports/international-flights.json): the same shape, but `days` names real weekdays, 1 for Monday to 64 for Sunday.
export function decodeAbroad(table) {
  const codes=Object.keys(table.cities), place=codes.map(c=>({code:c,name:table.cities[c][0],en:table.cities[c][1],abroad:true})), by=new Map();
  for(const [key,a] of Object.entries(table.dep)) {
    const lists=Array.from({length:7},()=>[]);
    for(let i=0;i<a.length;i+=4)for(let d=0;d<7;d++)
      if(a[i+3]>>d&1)lists[d].push({min:a[i],dest:place[a[i+1]],no:a[i+2]});
    by.set(key,lists);
  }
  return by;
}
// The flights a big terminal boards in one clock hour: those of that hour, and the ones after it when there are fewer than twelve.
export function hourAbroad(by,key,sec,least=12) {
  const lists=by.get(key), out=[], hour=Math.floor((sec+KST)/HOUR), first=Math.floor(hour/24);
  if(!lists)return out;
  for(let day=first;day<first+8 && out.length<least;day++) {
    const from=day===first?hour%24*60:0;
    for(const f of lists[((day+3)%7+7)%7]) {
      if(f.min<from || out.length>=least && (day>first || f.min>=from+60))continue;
      out.push(f);
    }
  }
  return out;
}

export const clockText=min=>
  String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0');
