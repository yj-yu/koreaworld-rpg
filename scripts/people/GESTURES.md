# Gestures and props of the realistic people

What today's characters do and carry, and what does it on the new people. `tests/people-gestures.mjs` runs every line on a woman, a man, a heavy man in a puffer and a child, and fails when a movement of `public/avatar/avatar-motion.js` has no counterpart.

## Use

```js
import { createPoser } from './people/poser.js';
import { createActor } from './people/gestures.js';
import { createProps } from './people/props.js';

const props = createProps({ THREE });                   // one for the whole game
const poser = createPoser(bank, person), actor = createActor(), kit = props.attach(person);
kit.wear(look.props); props.patterns(person, look.wear); // once, after people.make(look)
actor.start('umbrella', { side: 'L' }); actor.stop('umbrella');

// every frame
const r = poser.apply({ clip, phase, seat, look }, actor.step(dt));
person.face.set(r.mood); person.settle(); kit.hold(actor.needs()); kit.update(dt);
```

- `poser.apply({}, gestures)` without a clip keeps the pose that is on the bones. That is the way inside the crowd: `p.onPose = bones => poser.apply({}, actor.step(dt))` with `createPoser(bank, { bones, list, leg, bodyY })`, where `list` is the joint list of `shape.js`. `marks` (from `measurePerson`) makes hands meet thick clothes exactly; without it the spots are estimated from the joints.
- `seat: { height, table }` puts the hips on a seat and the feet on the floor. `look: [yaw, pitch]` turns head, neck and chest.
- Everything worn is one mesh, plus one for clear lenses and one for a beard. A thing in the hand is one mesh, two for the clear umbrella and the iced cup. People with the same thing share its geometry.
- `fit(source, list)` in `props.js` does the fitting on plain arrays without THREE, so the crowd's worker adds `look.props` to every shape of a person: about 4,000 triangles close up, 700 from 8 m and 240 far away, one draw for everybody. `finish` is roughness, metal, grain and depth lift; points with `edge` below 0 are cut away.

## In the street

`public/people/habits.js` reads the fields `npc.js` and `npc-places.js` set on a citizen (`soloCanopy`, `coverPhase`, `passGrip`, `strl`, `trl`, `sbg`, `carry`, `ws`, `sph`, `smk`, `snack`, `spoon`, `hH`, `wet`, `vis`, `wv`, `grT`, `nodAt`, `lauW`, `gesture`, `xl`, `kdT`) and starts and stops the gestures. A hand does one thing at a time, in the order of that file. `public/people/held.js` draws everything held or put down beside a seat in one batch, plus one for clear cups. `a._held` tells `npc-places.js` which umbrellas, bags, strollers, trolleys and dogs we draw ourselves.

An umbrella over two people leans towards the other one and is a fifth wider; when it changes hands the grip follows the point `npc-places.js` gives.

`public/people/far-things.js` does the same for people too far away for joints of their own. It bakes the walk once more with the arm that holds something, and draws a lighter shape of the thing (about a tenth of the triangles) where the hand is at that step. `stage.far.put(name, matrix, colour)` places any one of these light things in the world for the frame.

`public/people/dogs.js` draws the dogs: five breeds from `public/avatar-assets/dogs.bin` with fur in shells, stepping on their own feet. A dog pulls ahead or falls back on its leash, sniffs, sits when its owner stops, and stands on its own ground beside a kerb. How many dogs are of which breed is an estimate. `tests/people-street.mjs` checks all of it.

## Movements

| Today | On the new people |
|---|---|
| Idle, walk, run, all walk styles, sitting | recorded clips chosen by `public/npc/motion-pick.js` |
| Idle cues: phone, shade, sleeve, breathe, watch, scratch, stretch, look, neck, rub, warm, yawn, cough, hips, bounce, shrug | gestures of the same names |
| Interact | `reach`, `press`, `open_door`, `knock`, `pick_up`, `give`, `take`, `touch` |
| Together mode emotes 1 to 8 | `wave`, `thumb_up`, `laugh`, `big_heart`, `cheer`, `surprise`, `bow`, `dance` (`EMOTE_GESTURES` in `public/online/univ-online.js`) |
| Wave, small wave, greeting | `wave`, `wave_small`, `beckon`, `nod`, `bow`, `bow_deep`, `polite` |
| Talking, listening, laughing | `talk_hand`, `talk_both`, `listen`, `laugh`, `think`, `shake_head` |
| Audience and photo poses | `clap`, `cheer`, `v_sign`, `selfie`, `photo`, `smile_hair`, `point` |
| Two people | `high_five`, `hug`, `umbrella_share`, `high_hand` (child) with `low_hand` (adult) for hand in hand |
| Crossed arms, hands behind, in pockets, call and screen walkers | clips `standFolded`, `standBehind`, `standPocket`, `standCall`, `standScreen` and their walks; `call`, `text` and `phone` over any other clip |
| Sun and rain | `visor`, `shade`, `rain_shield`, `bag_shield`, `umbrella`, `umbrella_fold` |
| Standing at a counter, desk or table | `counter`, `table`, `type`, `hands_lap`, `lean_knees`, `cross_leg` |
| Eating, drinking, smoking, reading | `eat`, `snack`, `cup`, `sip`, `smoke`, `book` |
| Work and music | `baton`, `baton_stop`, `broom`, `guitar`, `rod`, `leash` |
| Driving and riding | `steer`, `cycle`, `scooter` |
| Punch left and right, kick, hit, jump, fall, land, death, knocked, dragged | `punch` with `side`, `kick`, `hit`, `jump`, `fall`, `land`, `knocked_down`, `dragged` |
| Police: hold by both arms (`arg.p`, the chest of the other one), aim with two hands | `restrain`, `aim` |
| Swimming | `tread`, `breaststroke`, `crawl` |
| Sky suit and parachute | `fly`, `hover`, `parachute` |
| Tying a shoe | `tie_shoe` |

## Props

| Today | On the new people |
|---|---|
| Glasses: round, square, sun | `glasses-round`, `glasses-square`, `sunglasses` |
| Mask | `mask` |
| Ears: studs, hoops, headphones | `ear-studs`, `ear-hoops`, `headphones` |
| Hats: beanie, cap, bucket, beret, bow, duty, helmet, straw | `beanie`, `cap`, `bucket-hat`, `beret`, `hair-bow`, `duty-cap`, `helmet`, `straw` |
| Heads with a hat of their own | `crown`, `pointed`, `hood`, `helmet`, `straw`, `helmet-space`, `helmet-tactical` |
| Costumes: king, spacesuit, sci-fi, medieval, witch, police unit, soldier | garments of `costumes.py` (`tunic-king`, `suit-space`, `trousers-space`, `vest-tactical`, `jacket-scifi`, `trousers-scifi`, `tunic-medieval`, `dress-witch`) with `plate-armour`, `space-rig`, `pouches`, `knee-pads` of `costume-props.js` |
| Beards | skin shadow (`stubble`), `beard-moustache`, `beard-chin`, `beard-full` |
| Backpack, crossbody bag, scarf | `backpack`, `crossbody`, `scarf` |
| Role wear: vest, bib, apron, tie, belt, badge, name tag, radio, police letters, guitar strap | `work-vest`, `bib`, `apron`, `tie`, `belt`, `duty-belt`, `badge`, `name-tag`, `radio`, `police-mark`, `guitar-strap` |
| Bags in the hand | `handbag`, `briefcase`, `shopping-bag`, `grocery-bag`, `tote`, `paper-bag`, `bag-roof` (over the head in rain) |
| Umbrella, clear umbrella, folded | `umbrella`, `umbrella-clear`, `umbrella-closed` |
| Hot and iced takeout cup | `cup`, `cup-iced` |
| Phone, book, cigarette, spoon, street food | `phone`, `book`, `cigarette`, `spoon`, `skewer` |
| Cane, stroller, shopping trolley, suitcase | `cane`, `stroller`, `trolley`, `suitcase` |
| Light baton, broom, guitar, fishing rod, leash, stun gun | `baton`, `broom`, `guitar`, `fishing-rod`, `leash`, `stun-gun` |
| Jacket trims: varsity, stripe, track, argyle, pin, check | `wear[i].pattern` with the same names |

## Not the same yet

- Costumes are sewn for the sex their original parts were made for; someone of the other sex gets the nearest piece. The space helmet and the armour do not bend.
- A wink and a tongue out are not kept as a lasting face.
- Clapping, laughing and swimming are computed, not recorded.
- In a thick coat the lower arm can sink a little into the chest in `think`.
- Beyond the last level with joints the leash is not drawn, only the dog. Dogs do not meet or avoid each other.
- The stroller is empty. Things in the hand do not bend and do not collide with other people.
- In the shared crowd clear lenses of glasses are left out (only the frame is drawn).

## The player in every place

`public/people/player-moves.js` adds the movements that only the player makes: `leap`, `thrown`, `sprawl`, `sleep`, `stir`, `scrub`, `wash_face`, `wash_hair`, `pour`, `sort`, `pat`, `gamepad`, `sing`, `handle`, `grab`, `duck`, `tuck`, `drive`, `breaststroke_swim`, `crawl_swim`, `climb_out`.

A place says what is being done and `player.js` picks the movement. Today's avatar reads none of this.

| Where | Hint |
|---|---|
| home | `st.seat.doing` is the running activity; `HOME` in `player-moves.js` maps its key. `st.seat.indoors` puts slippers on |
| shop seat | `st.seat.doing = { do: 'eat' }` for as long as the meal lasts |
| car doors, being knocked down | `st.seat.doing = { do, arg: { k }, upright, still, off, lie }` |
| at the wheel | `st.doing = { do: 'drive', sit }` |

`upright` undoes the rigid lean of the whole person, `still` stops the walk, `off` and `lie` take away the shade on the ground. A citizen the player lives as keeps the face and clothes seen in the street until they are changed in the wardrobe.

Test: `node tests/people-player.mjs`.

## Shops, homes, stations and scooters

`street.js` draws the guests of `npc.js` in every room. A guest says what is special about the place, and today's figures ignore all of it:

| Field of the guest | Meaning |
|---|---|
| `duty` | works here: apron, name tag or white coat (`dressFor`); `true` alone means a uniform shirt in the colour of `col` |
| `inside` | `true`: no winter coat. `'home'`: house slippers as well |
| `task` | `tray`, `serve`, `prep`, `till`: what the hands do (`habits.js`) |
| `spoon`, `cup` | things of the table with `place()`: they follow the hand |
| `deep` | metres from the seat to where the back reaches the cushion of a sofa. Short people stay at the edge |

Riders of the traffic scooters are `public/traffic-ext/scooter-people.js`. A double that something else poses (`still()`) can name a far shape with `away: { clip, hips }`. `tests/people-places.mjs` checks these.

A double keeps a gesture for as long as its code asks for it: `keepDoing(n, 'aim')`, and `keepDoing(n, null)` to stop (`npc/citizen-double.js`). It answers false on the earlier avatars. Jackets, coats and skirts of seated people are lifted out of the lap once for every shape in `people/drape.js`.

## Touching things and people

`public/interact/hands.js` (`__game.hands`) walks the player to a thing, turns them and puts the hand on a point of the world. `do(name, point, options)` resolves after the touch, so sound, money and words follow the hand and not the key. `react(name)` lays a short movement over the walk, `look(at)` turns to somebody. Any movement key lets go. The points of each street object are in `THINGS` and `GYM`, in the metres of its model.

`public/interact/contact.js` (`__game.contact`) shares the push when the player meets a citizen, by weight. A citizen carries it in `shv`, a fall in `shv.fall` with `kdT`. The movements are in `public/people/contact-moves.js`: `bumped`, `tumble`, `hand_up`, `greet_bow`, `brace`, `use_at`, `drink_tap`, `pull_up`, `dip`, `waist`. In `st.doing` or `st.seat.doing`, `at` holds points of the world that become points of the body in `arg`, and `over` means that the legs go on walking.

An outdoor seat needs its height in metres as the eighth value of its line in `public/data/city-interact.json`. Without it the player cannot sit down.
