// Real domestic flight timetable (data/airports/domestic-flights.json, baked by
// scripts/bake-airport-schedules.mjs). No DOM, no three: node can run it.
// Routes, departure times and flight digits are as published. The split into
// weekdays and weekends is estimated from the two days upstream sampled.
const DAY=86400, HOUR=3600, KST=9*HOUR;
export const WEEKDAY=1, WEEKEND=2;

// 1970-01-01 was a Thursday. Sunday is 0.
const weekend=day=>((day+4)%7+7)%7%6===0;

// Downloaded tables are checked as each origin is expanded. A missing
// origin tells the loader to keep its fallback and retry on the next visit.
function valid(a,i,mask) {
  const min=a[i], no=a[i+2], days=a[i+3];
  return Number.isInteger(min) && min>=0 && min<1440 && (!i || min>=a[i-4]) &&
    Number.isInteger(a[i+1]) && Number.isInteger(no) && no>0 && no<10000 &&
    Number.isInteger(days) && days>0 && days<=mask;
}

export function decode(table,check=false) {
  const by=new Map();
  origin: for(const [code,a] of Object.entries(table.dep)) {
    const lists=[[],[]];
    for(let i=0;i<a.length;i+=4) {
      const flight={min:a[i],to:table.airports[a[i+1]],no:a[i+2],days:a[i+3]};
      if(check && (!flight.to || flight.to===code || !valid(a,i,3)))continue origin;
      if(flight.days&WEEKDAY)lists[0].push(flight);
      if(flight.days&WEEKEND)lists[1].push(flight);
    }
    by.set(code,lists);
  }
  return {by,release:table.release,sampled:table.sampled};
}

const dayList=(tt,code,day)=>tt.by.get(code)?.[weekend(day)?1:0]||[];

// Daily rows are sorted by minute. Stop at the first equal row so two
// flights departing together keep their published order on the board.
function firstAt(list,seconds) {
  let low=0,high=list.length;
  while(low<high) {
    const mid=(low+high)>>>1;
    if(list[mid].min*60<seconds)low=mid+1;
    else high=mid;
  }
  return low;
}

function dated(flight,day) {
  const {min,to,no,days}=flight;
  return {min,to,no,days,at:day*DAY+min*60-KST};
}

// The next real departures at or after an epoch second, into the following
// days. `at` is the epoch second of the scheduled departure.
export function nextDepartures(tt,code,sec,count=3) {
  const out=[], today=Math.floor((sec+KST)/DAY), from=sec+KST-today*DAY;
  for(let day=today;day<today+8 && out.length<count;day++) {
    const list=dayList(tt,code,day);
    for(let i=day===today?firstAt(list,from):0;i<list.length;i++) {
      out.push(dated(list[i],day));
      if(out.length===count)break;
    }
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
  const from=Math.floor((sec+KST-first*DAY)/HOUR)*HOUR;
  for(let day=first;day<first+8;day++) {
    const list=dayList(tt,code,day);
    const begin=day===first?firstAt(list,from):0;
    if(begin===list.length)continue;
    const until=Math.floor(list[begin].min/60)*60+60;
    let end=begin+1;
    while(end<list.length && list[end].min<until)end++;
    return {day,list,begin,end};
  }
}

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
export function decodeAbroad(table,check=false) {
  const place=[], by=new Map();
  for(const code of Object.keys(table.cities)) {
    const names=table.cities[code];
    if(check && (!/^[A-Z]{3}$/.test(code) || !Array.isArray(names) ||
        !names[0] || !names[1] || typeof names[0]!=='string' || typeof names[1]!=='string'))return by;
    place.push({code,name:names[0],en:names[1],abroad:true});
  }
  origin: for(const [key,a] of Object.entries(table.dep)) {
    const lists=Array.from({length:7},()=>[]);
    // Weekdays share read-only departures, as in the domestic table.
    for(let i=0;i<a.length;i+=4) {
      const flight={min:a[i],dest:place[a[i+1]],no:a[i+2]};
      if(check && (!flight.dest || !valid(a,i,127)))continue origin;
      for(let d=0;d<7;d++)if(a[i+3]>>d&1)lists[d].push(flight);
    }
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
    const list=lists[((day+3)%7+7)%7];
    for(let i=from>0?firstAt(list,from*60):0;i<list.length;i++) {
      if(out.length>=least && (day>first || list[i].min>=from+60))break;
      out.push(list[i]);
    }
  }
  return out;
}

export const clockText=min=>
  String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0');
