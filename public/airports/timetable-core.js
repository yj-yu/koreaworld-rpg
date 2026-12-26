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
export function hourBlock(tt,code,sec) {
  const hour=Math.floor((sec+KST)/HOUR)*HOUR-KST;
  const [first]=nextDepartures(tt,code,hour,1);
  if(!first)return [];
  const start=Math.floor((first.at+KST)/HOUR)*HOUR-KST;
  return nextDepartures(tt,code,start,60).filter(f=>f.at<start+HOUR);
}

export function gateFlight(tt,code,start,period,terminal=0,terminals=1) {
  const block=hourBlock(tt,code,start);
  if(!block.length)return null;
  const cycle=Math.floor(((start+KST)%HOUR+HOUR)%HOUR/period);
  return block[(cycle*terminals+terminal)%block.length];
}

export const clockText=min=>
  String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0');
