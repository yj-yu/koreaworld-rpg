import assert from 'node:assert/strict';
import {
  audition, casting, contribution, partners, recommend, roster, maxTeam, storyUnlocked,
} from '../public/journey/troupe/ensemble.js';
import { companyAwards, revueCommand, revues } from '../public/journey/troupe/revues.js';
import { people, workers, specialty } from '../public/journey/troupe/roster.js';
import { advance, departure, preview, resumeTour, ticket } from '../public/journey/troupe/circuit.js';
import { lookup, opens, forecasts } from '../public/journey/troupe/venues.js';
import { label } from '../public/journey/troupe/ledger.js';

function doStep(state, command) {
  const old = ticket(state);
  const next = advance(state, command);
  assert(next, command + ' ' + preview(state, command).error);
  assert.equal(ticket(state), old);
  assert.equal(next.day, state.day + 1);
  assert.deepEqual(resumeTour(ticket(next)), next);
  assert(label((ko, en) => en, next.log.at(-1)));
  return next;
}
function wait(state) {
  while (!opens(lookup.get(state.at), state.day)) state = doStep(state, 'mend');
  return state;
}
const base = departure('bridge', 5);
assert.equal(workers.size, people.length);
assert.equal(roster(base).members.length, 0);
for (const token of ['crew', 'crew:join.x', 'crew:join.sol.', 'crew:lesson.sol.1',
  'crew:join.sol..', 'crew:release.sol', 'crew:talk.sol.0', 'revue', 'revue:x.a.b']) {
  assert.equal(advance(base, token), null);
}
let team = base;
for (const person of people.slice(0, maxTeam)) {
  team = doStep(team, 'crew:join.' + person.id);
}
assert.equal(team.coins, 55 - 3 * 8 - 3);
assert.equal(partners(roster(team)).length, 2);
assert.equal(preview(team, 'crew:join.seo').error, 'fullTeam');
assert.equal(preview(team, 'crew:join.sol').error, 'signed');
assert.equal(preview(team, 'crew:talk.sol.0').error, 'quiet');
assert.equal(preview(team, 'crew:lesson.sol.4').error, 'unknown');
assert.equal(preview(team, 'crew:lesson.sol.01').error, 'unknown');
assert.equal(preview(team, 'crew:lesson.sol.0.extra').error, 'unknown');
assert.equal(preview({ ...team, coins: 0 }, 'crew:lesson.sol.0').error, 'funds');
const reduced = doStep(team, 'crew:release.sol');
assert.equal(roster(reduced).members.length, 3);
assert.equal(preview(reduced, 'crew:join.sol').error, 'signed');
assert.equal(advance(reduced, 'crew:lesson.sol.0'), null);
assert.equal(roster(doStep(reduced, 'crew:join.rim')).members.length, 4);
const group = roster(team);
assert.equal(casting(group.members, 1).length, 4);
assert.equal(casting(group.members, 2).length, 12);
assert.equal(casting(group.members, 3).length, 24);
assert.equal(casting(group.members, 4).length, 24);
assert.equal(casting(group.members, 5).length, 0);
assert.equal(audition(team, group, revues[0], ['sol', 'sol']).error, 'duplicate');
assert.equal(audition(team, group, revues[0], ['sol', 'rim']).error, 'absent');
assert.equal(audition(team, group, revues[0], ['sol', 'byeol']).harmony, 2);
assert.equal(audition(team, group, revues[0], ['sol', 'ru']).harmony, 0);
let tired = team;
for (const slot of [0, 0, 1, 1, 1]) tired = doStep(tired, 'crew:lesson.sol.' + slot);
assert.equal(roster(tired).members[0].fatigue, 5);
assert.equal(preview(tired, 'crew:lesson.sol.2').error, 'tired');
assert.equal(audition(tired, roster(tired), revues[0], ['sol', 'ru']).error, 'tired');
assert(recommend(tired, roster(tired), revues[0]).every(row => !row.cast.includes('sol')));
const rested = doStep(tired, 'mend');
assert.equal(roster(rested).members[0].fatigue, 2);
assert.equal(preview(rested, 'crew:lesson.sol.0').error, 'master');
assert.equal(roster(rested).members[0].skills[0], 5);
assert(!storyUnlocked(roster(rested).members[0]));

let trials = 0;
for (const call of revues) {
  assert(forecasts[call.sky]);
  assert(call.towns.every(id => lookup.has(id)));
  for (const town of call.towns) {
    for (const month of [1, 4, 7, 10]) {
      let state = departure(town, month);
      for (const person of people.slice(0, 4)) state = advance(state, 'crew:join.' + person.id);
      state = wait(state);
      const actors = roster(state);
      const options = recommend(state, actors, call);
      const best = options[0];
      for (const option of options) {
        assert(option.test.rating <= best.test.rating);
        if (option.test.rating === best.test.rating) assert(option.cost >= best.cost);
      }
      const show = doStep(state, revueCommand(call, best.cast));
      assert.equal(show.guests, best.test.guests);
      assert.equal(show.fame, best.test.stars);
      assert.equal(show.coins, state.coins + best.test.income);
      assert.equal(show.shows[0].favourite, true);
      assert(show.guests <= lookup.get(town).seats);
      assert.equal(companyAwards(show)[0].value, 1);
      assert.deepEqual(roster(show).history[0].cast, best.cast);
      assert.equal(roster(show).history[0].rating, best.test.rating);
      assert.equal(roster(show).members.filter(m => m.shows).length, call.slots.length);
      assert.equal(advance(state, revueCommand(call, [...best.cast, 'sol'])), null);
      trials++;
    }
  }
}

for (const person of people) {
  const partner = workers.get(person.partner);
  assert.equal(partner.partner, person.id);
  const slot = specialty(person);
  const home = departure(person.home, 1);
  let state = doStep(home, 'crew:join.' + person.id);
  assert.equal(state.coins, 52);
  state = doStep(state, 'crew:lesson.' + person.id + '.' + slot);
  assert.equal(state.coins, 50);
  state = doStep(state, 'crew:join.' + partner.id);
  const show = doStep(wait(state), revueCommand(revues[0], [person.id, partner.id]));
  assert(storyUnlocked(roster(show).members[0]));
  for (const choice of [0, 1]) {
    const action = 'crew:talk.' + person.id + '.' + choice;
    const next = doStep(show, action);
    const member = roster(next).members[0];
    assert.equal(member.memory, choice);
    assert.equal(advance(next, action), null);
    assert.equal(contribution(member, slot, next.at).memory, choice === 0 ? 2 : 0);
    assert.equal(contribution(member, (slot + 1) % 4, next.at).memory, choice === 1 ? 2 : 0);
    assert.equal(roster(doStep(next, 'crew:release.' + person.id)).memories.length, 1);
  }
}
console.log('Ensemble', trials, 'regional auditions,', people.length * 2, 'story outcomes');
