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

Anything else asks for a gesture by its name: `a.act = { name, hold, two, side, need, arg }`. A new object is a new request. `hold` keeps it up until `a.act` is replaced or set to `null`, `two` says that it takes both hands, `need` names a prop to hold meanwhile. `public/npc/street-scenes.js` works this way: its scenes give people a place in `a.st` and gestures in `a.act`.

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
| Frightened, and squatting beside somebody hurt (`c.re.pose` of `public/npc/street-reacts.js`) | `cover_head`, `by_fallen`, with `lean_knees`, `photo` and `call` |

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
| Flyers handed out in the street | `flyer` |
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
| a street driver getting in and out | `keepDoing(n, 'car_seat', { arg: { k } })`, k 1 on the seat, 0 standing |
| a scooter rider getting off and on | `saddle` with `arg.k` 1 seated, 0 beside it, `arg.x, z` where the scooter is, `arg.s` which side |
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
| `task` in a shop | also `wipe`, `shelve`, `text`, and `hand`, `scan` with `handAt`, `scanAt` (world points the hands go to) and `taskY` (height of the counter) |
| `goods` | `{ id, colour, grip }`: something of `goods.js` carried to the till |
| `murmur` | a string that keeps the mouth of a customer or the staff moving |
| `spoon`, `cup` | things of the table with `place()`: they follow the hand |
| `deep` | metres from the seat to where the back reaches the cushion of a sofa. Short people stay at the edge |

Riders of the traffic scooters are `public/traffic-ext/scooter-people.js`. A double that something else poses (`still()`) can name a far shape with `away: { clip, hips }`. `tests/people-places.mjs` checks these.

A double keeps a gesture for as long as its code asks for it: `keepDoing(n, 'aim')`, and `keepDoing(n, null)` to stop (`npc/citizen-double.js`). It answers false on the earlier avatars. Jackets, coats and skirts of seated people are lifted out of the lap once for every shape in `people/drape.js`.

## Things from a shop

`goods.js` holds what is sold: `goodOf(name)` turns the name on a shelf into a shape and a colour, `shapeOf` of `props.js` gives the same shape for a counter. `shop-basket` and `bread-tray` take their contents in the colour, `snack-bag:#d8432f,bottle:#3d86c6`. The player's hands read `st.seat.hands` in a shop (`interact/till.js`) and `st.hands` in the street: a list of `{ key, do, side, need, colour, at }`.

## Touching things and people

`public/interact/hands.js` (`__game.hands`) walks the player to a thing, turns them and puts the hand on a point of the world. `do(name, point, options)` resolves after the touch, so sound, money and words follow the hand and not the key. `react(name)` lays a short movement over the walk, `look(at)` turns to somebody. Any movement key lets go. The points of each street object are in `THINGS` and `GYM`, in the metres of its model.

`public/interact/contact.js` (`__game.contact`) shares the push when the player meets a citizen, by weight. A citizen carries it in `shv`, a fall in `shv.fall` with `kdT`. The movements are in `public/people/contact-moves.js`: `bumped`, `tumble`, `hand_up`, `greet_bow`, `brace`, `use_at`, `drink_tap`, `pull_up`, `dip`, `waist`. In `st.doing` or `st.seat.doing`, `at` holds points of the world that become points of the body in `arg`, and `over` means that the legs go on walking.

`public/interact/loose.js` (`__game.loose`) holds things that lie about and move: `add(kind, x, y, z)`, `pick(thing)`, `toss()`, `drop()`, `held`. Kinds, sizes and weights are in `KINDS`, where things are left in `LEFT`, bin openings in `BINS`. While something is held, `hands.carry(name)` keeps the arms with it and gives way to every other movement. Movements: `pick_up`, `carry_thing`, `toss`. On the sit-up bench: `sit_up`, with `arg.up` from lying back to upright.

A box or bag of a story: `await __game.loose.lift(mesh, { w, h, d })` bends down, takes it and carries it, `await put(point, yaw)` sets it down, `letGo()` ends it at once. `{ bag: 1 }` hangs it from one hand, a third argument `true` takes it straight away. The caller keeps the mesh and removes it. `lift` and `put` always finish, also when the player walks off. Movements: `carry_box`, `carry_bag`. A football is kicked with `kick(thing)` and the movement `kick_ball`.

`public/interact/vault.js` (`__game.vault`): a jump towards something 0.5 to 1.45 m high with ground behind it becomes a climb over it with the hands (`vault` in `contact-moves.js`). It asks the collider, so new fences and walls need nothing. Limits and times are estimates.
Without ground behind it, a jump at a standing car becomes a climb onto it (`climb_on`): bonnet or boot with one hand and a long step, a low roof from the side with both hands. `public/carjack/car-climb.js` knows the outside of every vehicle (`car-tops.js`, made by `node scripts/bake-car-tops.mjs`; run it again after a vehicle model has changed) and keeps the feet on it while the car drives, turns and brakes.

Benches, seat blocks, planters, picnic and table tennis tables, metro vents, pallets and fountain rims hold a person too (`public/carjack/street-tops.js`: where the feet go on each prop model, checked against the models by `tests/street-tops.mjs`). From standing or walking a jump steps up on them, low ones without hands (`arg.low`), on the run the same jump clears them. To add a prop, give it an entry there; its box needs `base` and `kind`, which `public/app-ext/rooftops.js` writes. Garden walls (`src/civic-props.js`, 1.5 m and a coping of 27 cm) are read from the collider when the player is beside them, so no list of them is kept; pieces with pickets or a gate are left out (`globalThis.__koopWallsTaken` from `public/props-ext/house-walls.js`). Low boxes that a place marks `walkableRoof` count as well. On something this narrow the arms go out (`balance` with `walk`), walking along it keeps to the middle and a step straight across leads down.

On a slope or a step each foot of the player finds its own height (`footing` in `public/people/feet.js`): the body goes down until the lower foot stands, the other knee bends, and the soles follow the slope. It runs only while the player stands on the ground itself. Stairs are walked as a smooth slope, so `public/people/treads.js` tells the feet where each single step lies. New stairs push theirs to `globalThis.__koopTreads` (numbers as in `addTread`), without importing the file.

An outdoor seat needs its height in metres as the eighth value of its line in `public/data/city-interact.json`. Without it the player cannot sit down.
