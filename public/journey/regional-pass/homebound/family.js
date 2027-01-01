export const members = ['driver','child','gran'];

export function change(mood,effect) {
  return Object.fromEntries(members.map(key=>[
    key,Math.max(0,Math.min(100,mood[key]+(effect[key]||0)))
  ]));
}

// A very early start gets a clear road but interrupts the family's sleep.
export function wake(time) {
  const lost = Math.max(0,360-time);
  return {
    driver:100-Math.round(lost/4),
    child:96-Math.round(lost/5),
    gran:96-Math.round(lost/8)
  };
}

export function ride(state,leg) {
  const stretch = state.stretch+leg.minutes;
  const tired = Math.max(0,stretch-90) - Math.max(0,state.stretch-90);
  const mood = change(state.mood,{
    driver:-Math.ceil((leg.minutes+tired)/7),
    child:-Math.ceil(leg.minutes/9+leg.delay/5)-leg.bends,
    gran:-Math.ceil((leg.minutes+2*tired)/10)
  });
  return {...state, mood, stretch, time:state.time+leg.minutes};
}

export function pause(state,choice) {
  const {minutes,rest,snack,effect} = choice;
  return {
    ...state,
    time:state.time+minutes,
    stretch:rest ? 0 : state.stretch,
    rests:state.rests+Number(!!rest),
    snacks:state.snacks-Number(!!snack),
    mood:change(state.mood,effect)
  };
}

export function result(state) {
  const values = Object.values(state.mood);
  const minimum = Math.min(...values);
  const mean = values.reduce((sum,value)=>sum+value,0)/values.length;
  const minutesLate = Math.max(0,state.time-state.route.meet);
  const punctuality = Math.max(0,10-Math.ceil(minutesLate/6));
  const care = Math.round(0.6*minimum+0.3*mean);
  return {minimum,care,punctuality,minutesLate,score:care+punctuality};
}
