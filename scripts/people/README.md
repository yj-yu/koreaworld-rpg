# People

Builds the realistic people of KO-OP: bodies, faces, sewn clothes, shoes and hair as separate packs that fit each other. `public/people/` draws them. Nothing in the game loads them yet.

```
python3 scripts/people/library.py --makehuman <MakeHuman data folder> --freesewing <folder with node_modules/@freesewing> --out <folder> [names]
```

Names are `faces`, `shared`, `skins` and `marks` (parts of `shared` that build in seconds), `body-f`, `<piece>-<f|m>` and `hair-<style>`. Without names everything is built. `--store <folder>` keeps draped cloth between runs. Python needs numpy, scipy, numba, Pillow and matplotlib.

| File | What it does |
|---|---|
| `cast.py` | the list of bodies, face features, expressions, clothes and hair |
| `dogs.mjs` | the five dogs and their joints, written to `public/avatar-assets/dogs.bin` (`node scripts/people/dogs.mjs`) |
| `costumes.py`, `costumes_paint.py` | costumes: king, spacesuit, sci-fi, medieval, witch, tactical and work vests |
| `figure.py`, `mh.py`, `rig.py` | body points, joints and weights from the MakeHuman base (CC0) |
| `cut.py`, `pattern.mjs`, `measure.py` | patterns drafted to the body with FreeSewing (MIT), split into panels |
| `sew.py`, `wear.py` | panels sewn and dropped onto the body, then tied to the skeleton |
| `fabric.py`, `weave.py` | cloth, seams, stitches and buttons painted on the flat pattern |
| `tops.py`, `tops_paint.py` | shirts, knits, vest, blazer, fleece and long coats |
| `tops_more.py`, `more_paint.py` | short sleeves, tank top, scrubs, work and leather jackets, safety vest, dungaree bib and straps, apron |
| `now_paint.py` | what teens and people in their twenties wear now (winter 2026): field jacket, shearling, short fur jacket, suede blouson, sweatshirt with a number. Their colours and shares on the street are `SOLD` and `streetWear()` in `public/people/wardrobe.js`, both estimates |
| `hanbok.py`, `hanbok_paint.py` | jeogori, chima, baji and durumagi with their ribbons, own cuts |
| `block.py`, `creases.py`, `fine.py` | tops and coats drafted from measurements of the body itself, the folds drawn on their flat panels, and the last fine settling of the cloth |
| `sit.py`, `poses.mjs` | the same clothes draped once more on seated people |
| `bottoms.py`, `bottoms_paint.py` | trousers, shorts, leggings, skirts, dresses, tunic and dungarees |
| `ready.py` | garments other people made for MakeHuman under CC0 or CC BY, refitted: a garment on a MakeHuman mesh follows our bodies. Downloads what it needs into `--ready <folder>`. Credits in docs/ASSETS.md |
| `shoes.py`, `shoes_paint.py`, `shoe.py` | thirteen kinds of shoes on one last |
| `hair.py` | 51 hairstyles as narrow strips. `lod0` is the solid hair and its front part is the lighter version; `soft` lists only the ends and single hairs that are blended on top; `swap` moves a style to the other body; `sway` says how far each point can swing (public/people/swing.js) `taper()` cuts short hair: length and lift grow without a step from the nape to the crown. Long top hair over painted sides looked like a cap on grey and white heads (`crop`, `thin-top`, `thin` and `side-part` were such). `part=` adds close fine hair beside a parting, so that the scalp shows as a line. |
| `public/people/hood.js` | hair is grown over a jacket without a hood; for the hooded pieces this moves it outside the hood when somebody is dressed |
| `thin.py` | last step of every hairstyle: looks at it from 56 directions, leaves out strands that lie under others, and keeps fewer points on straight stretches. Strands that swing are kept whole. Strands stay whole runs, because the lighter levels pick from them |
| `borrow.py`, `HAIR-CREDITS.md` | reads hair modelled by others as paths for our strips; sources, authors and licences. Needs `--hair <folder>` |
| `face.py` | brows, lashes, lips, eye and age marks, and the shading of faces |
| `teeth.py` | two rows of teeth and a tongue, modelled here |
| `marks.py` | nails, and one texture with beard shadow, freckles, sun spots, knuckle folds, tendons and veins |
| `figure.py`, `vault()` | brings the skull to a measured size (`SKULL` in `cast.py`) inside the forms `fair-f` and `fair-m`; the reference body stays as it is |
| `marks.py`, `close()` | `close.webp`, what every face shows from less than a metre: pores by part of the face, lip and eyelid creases, uneven colour. One 1536 px sheet for everybody, required by `people.js` and `levels.js` |
| `pack.py`, `library.py` | compact files and the build itself |
| `ship.mjs`, `kpl.mjs` | the last step: what the game downloads (see [Loading](#loading)) |

Rules that keep the parts interchangeable:

- Every piece is made on the reference body of `cast.py` in metres, in the pose the skeleton is bound in, and follows the four nearest body points when build or face changes.
- Clothes are painted light and tinted in the game. A piece says which body points it hides, so whatever lies below is left out.
- `layer` orders clothes: 1 trousers and skirts, 1.5 shirts and blouses, 2 knits, 3 blazers and cardigans, 4 coats and jackets. Shirts go under the V-neck sweater, cardigan and blazer, not under the plain sweater. No hood under a high collar.
- `hides` marks body points: 1 covered, 2 would poke through, 4 cloth below may go, 8 next to an open edge so the skin stays.
- `coat-mac` is the coat that is buttoned up to the neck (`closed` in `block.py`). `buttoned()` in `wardrobe.js` gives it to most people who wear a coat in the cold. The shares are estimates.
- Skirts and coats hang on four helper joints (`Skirt.FL`, `FR`, `BL`, `BR`) that `public/people/people.js` moves with the thighs. Under a coat's hip line `hang()` in `parts.js` hands part of that back to the hips, or a long hem would stand out like a board.
- Clothes that hang around the legs also carry the shapes `sit`, `crossL` and `crossR`: how far each point lies from where the joints alone would put it when somebody sits. `skirts()` fades them in as the thighs rise, and keeps the knees of somebody in a skirt together. `levels.js` fetches a seated shape of its own for the three near levels; people beyond them keep the standing one.
- `public/people/lap.js` measures how far the clothes stand out from the thigh of a seated person and lifts hands that would sink into them (seated clips know a bare leg only). New trousers need nothing for it. It also measures where the pockets are: people in the clips `pocket` and `standPocket` put their hands under the trousers, or under a coat that covers the whole hand. Who wears neither (`hasPockets()` in actor.js) lets the arms hang.
- Never give somebody in a skirt or dress the clip `sitChin`: its raised ankle comes through the cloth.
- Skirts that end above the knee sit with the plain clips (`sit`, `sitTalk`), not with crossed legs.
- A durumagi goes over baji or trousers with a plain top below it. Over a chima, or over a jeogori with its ribbon, the lower layer comes through.
- `RECUT` in `cast.py` gives a known name the cut of a newer pattern (`sweater` is cut as `knit-easy`). Names, looks, colours and saved wardrobes stay. The patterns in `PATTERNS` are not published under their own names. To replace a garment, add a pattern there instead of a new name.
- Shirts and blouses go inside every skirt named `skirt-*`: `overShirt()` in `shorts.js` puts the skirt over them and holds them to the body from just above the waistband down. A loose hem would come through the seated lap.
- Under a knit, vest, cardigan, fleece or longer jacket a shirt or tee is left out from just above that hem down (`tuckedIn()` in `shorts.js`). Jackets that end at the belt are not in its list: there the tee shows, or bare skin would.
- `lengthen()` in `drape.js` carries seated skirts and coats as far forward as the thighs of a tall person reach. Judge seated clothes only after `person.drape('sit')`, as the game does.
- `knit-fit` is a short knit for women, made for bottoms with a high waist. Over a low waist it would leave a bare strip.
- `hang.py` paints the broad folds of trousers and skirts that read from 5 m: few, long and open. Closely stacked folds at the shin look wrong. Only the picture changes, so no new drape is needed. Judge them in the game's sunlight, where they look fainter than on a test page.
- The street's trousers, skirts and denim avoid loud colours (`CALM`, `WASH`, `DARK_WASH` in `wardrobe.js`); below 12 degrees most people wear a coat or jacket. The shares are estimates.
- The hem of long trousers without a ribbed end is laid over heel and laces after the drape (`over_heels()`, `over_toes()` in `wear.py`). A leg that is too long gathers in dark round dents on the shin: take it off `lengthBonus` until one fold is left above the shoe.
- `tuck` (0 to 1 per body point) says where a garment holds a loose top below it close to the body, so a tee goes in behind dungarees or a jacket hem instead of coming through.
- Whoever wears a skirt, dress or tunic gets dark safety shorts under it (`public/people/shorts.js`): the upper part of the leggings, ending above the hem. Look from below, on stairs, seated and fallen, after every new skirt. Only legwear named `leggings` stands in for them.
- A top worn over a skirt has no seated drape of its own: `tail()` in `people.js` gathers its front hem above the lap, or it hangs down between the knees.
- Safety vests stay on the trunk when an arm goes up (`off_arms()` in `library.py`), so the sleeve moves out through the armhole.
- `over` in `WARDROBE` is what a piece is draped on, not what it has to be worn with. A dungaree or apron goes over a tee or shirt, a jeogori over a chima (women) or baji (men).
- Seated shapes come with their own normals (`sit.n`), measured on the seated cloth. Between two thighs the mixed joints shear, and normals worked out in the bind pose showed as dark blots on the lap.
- Varsity jackets, `jacket-denim`, `cardigan-nordic`, `sweater-cable`, `shorts-denim` and `jeans-skinny` carry their own colours: give them a white tint.
- `skirt-tiered` and `skirt-plaid` go with a short or tucked top (`top-crop`, `top-strap`, `cardigan-crop`, a jacket over it); long knits cut into their folds.
- A ready-made skirt has no sewing pattern, so it lies on a lap like the sewn skirt named in `cage`.
- Badges are made up. Police, medical and work clothes show no real emblem.
- Better base faces are the forms `fair-f` and `fair-m`, added in the game, so the reference body and everything fitted to it stay as they are.
- Teeth are the last points of a body (`teeth` in its header) and one more small mesh; a distant version can leave them out.
- Judge faces in the running game, in building shade as well as in sun: shade shows flat or yellow skin that sunlight and a studio light hide.
- Faces are invented. Heights, builds and shares are estimates. No brand, chain or real person is imitated.

In the browser:

```js
const people = createPeople({ THREE, base });
people.clock.value = seconds; // once per frame
const p = await people.make({ sex, ...faceFor(id, { sex, age, weight }), hair: { style, colour }, wear: [{ name, tint }], shoes: { name, tint } });
// pose p.bones with public/avatar/motion-clips.js, then:
p.settle(); p.face.set({ smile: .6 }); p.face.look(x, y);
p.hands.clip(bank, clip); // fingers for a motion clip, instead of clipHands
p.hands.set('point', 'R'); // or rest, loose, flat, palm, fist, shaft (umbrella, pole), bag
```

`faceFor(seed)` mixes two of the tuned `PRESETS` and adds its own random part. Besides shape it fills `cheek: { blush, freckles, mole }` (0 to 1), `moles`, `stubble` (0 to 1), `irisSize` (-1 to 1) and `lips`; `nails` is an optional colour. `cheek.mole` overrides the person's own moles.

Saved avatars and citizen profiles become looks in `public/people/wardrobe.js`. Gestures, seats, things in the hand and things worn: [GESTURES.md](GESTURES.md). Turning the new people on and off, and the tests: [SWITCH.md](SWITCH.md).

## Friends, portraits and the wardrobe

- `public/ui/people-photo.js` takes every still picture (citizen portraits, the ID photo, thumbnails) with one light and one lens. `public/people/fitting.js` lets the player stand straight and look at the camera while dressing and for the ID photo.
- `PEOPLE_PACKS=<packs> node scripts/people/thumbs.mjs` bakes the wardrobe's three sheets (`public/avatar/people-*.webp`). Run it again when faces, hair, clothes or `wardrobe.js` change.
- Together mode: the first look token has no room for hair, hats, bags, brows and height, so `public/online/look-extra.js` sends a second one for a moment every six seconds. Its lists are wire ids: only add at the end. Older clients pass over it.
- Stripes, checks and sleeves of another colour (`PATTERN` in `props.js`) reach single bodies as a dye and the crowd as the point attribute `pat`; far shapes get them as point colours (`patternTone`). A new pattern goes at the end and needs both. They lie on the flat panels a garment was cut in (`panelsOf`, `patternPoints`), so lines follow the grain, and lines thinner than a pixel fade out. Which garment a citizen wears in which pattern, and how rarely, is `WOVEN` in `wardrobe.js`; a player's own choice is always shown.

## Students in the jackets of their university

`public/people/campus.js` lists the 55 universities and colleges of Seoul whose students wear a department jacket (gwajam): where the campuses are, colours, letters. Everybody who draws or places people reads it from there.

- `node scripts/people/campus-jackets.mjs` paints one colour picture of `jacket-varsity` for every school and sex (half a minute, 100 pictures, 1.7 MB). The shape and the folds are those of the one jacket. Run it after changing a row, and again after `ship.mjs` made the whole set, which takes away what is not in its library. `node tests/campus-students.mjs` fails when a picture is missing.
- `{ name: 'jacket-varsity', tint: [1, 1, 1], print: '<id>' }` in a look puts it on somebody.
- Far crowd: `walkers.js` keeps 12 places (6 on phones) behind its cast for students of up to three campuses nearby and gives them to young walkers nobody is looking at. Citizens close by get theirs in `street.js`. `npc.js` makes more of the walkers round a campus students.
- Colours follow a real jacket of the school where one is described, else the official school colour. [campus-colours.md](campus-colours.md) names the source of each: add a line there with every row. Shades, shares, hours and the weather for jackets are estimates too. No emblem and no real design is copied.
- To add a school elsewhere in Korea, add a row and paint. The positions are latitude, longitude and radius in metres.

## Many people at once

`public/people/levels.js` draws the same looks as a crowd. Everybody shares ten draws, near and far, on PC and phone; the quality setting changes only how many people may be close and how large the cloth pictures are.

```js
const crowd = await createLevels({ THREE, renderer, camera, base, motion, bank, people, quality: 'high' }); // or 'phone'
scene.add(crowd.group);
const p = crowd.add(look, id);            // the look of people.make()
p.position.set(x, y, z); p.yaw = a; p.clip = 'plain'; p.phase = t;   // every frame; y is __game.surfaceAt(x, z), not heightAt
p.onPose = bones => {};                   // change joints after the clip, for a gesture
p.hands?.set('point', 'R');               // hands.js poses, until the clip changes; null while far
p.joint('Wrist.R', matrix);                // where a joint is, relative to crowd.group, for something held; false while far
crowd.update(dt); crowd.remove(id);       // update once a frame, before drawing
```

| Level | Used up to (1080 pixels high, 65 degrees) | Triangles | Made from |
|---|---|---|---|
| 0 | 3 m | 68,000 to 91,000, hair drawn twice on top | the full person |
| 1 | 8 m | about 22,000 | simplified skin, teeth and cloth, fewer and wider hair strips; cuts from `taper()` also get a closed sheet below |
| 2 | 40 m | about 6,000 | the same without teeth, with a closed sheet of hair under fewer strips |
| 3 | 90 m | 1,400 to 2,100 | one mesh with colours in its points, playing baked clips; eyes and brows are a few strips |
| 4 | beyond | 210 to 350 | the points of level 3 with fewer corners, each part with its own share (`TINY` in `parts.js`) |

- `parts-worker.js` runs `people.make()` itself and takes the pieces out of the result, so the closest level is always the same person. `parts.js` makes the lighter shapes, `batch.js` holds them in shared buffers and rewrites the shaders of `materials.js` to look up each person's settings, `art.js` keeps cloth and skin pictures in layers, `pose.js` and `crowd.js` move people.
- `batch.js` changes shader text by exact anchors. `node tests/people-levels.mjs` fails when an anchor in `materials.js` or three is gone. With `PEOPLE_PACKS=<folder of packs>` it checks the shapes too.
- Seated people in skirts, dresses and long coats get a second far shape, made from the sitting drape. The standing one stays, so getting up costs nothing.
- The far street crowd of the game (`npc/ambient-crowd.js`, up to 1,400 walkers) borrows its bodies. `walkers.js` makes a cast of about 59 people (35 on phones), whose clothes are light grey; every walker gets one of them and tints top, bottom and shoes (`look.dye`, `DYES` in `parts-layout.js`). `flock.js` writes the walkers of one body in a row, so one draw covers them all. Whoever comes within about 40 m becomes a full person of `levels.add(look, id, { shape, dye })` with the same body, clip and step, and is given back further out.
- Judge the two far shapes by numbers and pictures: each must keep head, hands, legs and shoes. A simplifier that may drop loose pieces drops whole heads first.
- The level follows size on the screen, so a telephoto view gets better shapes. A person changes only when the next shape and its pictures are ready.

## Loading

```
node scripts/people/ship.mjs <library folder> public/people-packs     # half a minute; the same library always gives the same files
PEOPLE_PACKS=<folder> node tests/people-loading.mjs                    # is the set complete, and the one its list names?
```

To replace or add a few pieces, name them after the folders: `node scripts/people/ship.mjs <library folder> public/people-packs coat-mac-f coat-mac-m`. The other files stay as they are and `list.json` gets the version of the whole set.

`ship.mjs` turns the output of `library.py` into the published set. Full packs keep every value and get about a tenth shorter. `small/` holds light packs and pictures for everybody further away than 8 m, about a tenth of the size. `list.json` says which light files exist and carries the version that every address gets as `?v=`. A folder straight from `library.py` works in the game too, only without the light files, so nobody has to ship a set to look at a new coat.

- **What is loaded.** The full pack of a piece only when somebody wearing it is close, the light one otherwise, and nothing nobody wears. In the first 20 seconds single bodies start with small pictures and turn sharp afterwards (`RUSH` in `stage.js`).
- **What is kept.** `createStore()` in `pack.js` forgets the packs unused for longest beyond its `room`. Bodies and faces stay. `pictures.js` keeps 16 cloth pictures that nobody wears at the moment.
- **Pictures** stay WebP for the download. `pictures-worker.js` packs them on the device with `squeeze.js` into what the graphics chip reads directly: BC7 and BC5 on PCs, ASTC and EAC on phones, one byte a pixel instead of four. Masks (`eye`, `close`, `marks`, `weave-*`) stay plain because their channels are unrelated, and packing them shows. Hair and brows (`strand`, `hairline`) say only two things, so they are packed as a pair, red and green, like slopes. The file of `strand` keeps its second value in alpha; `second()` in `squeeze.js` moves it to green, so shaders read `.g`, never `.a`.
- **No long stops.** Packs are opened in the workers, and `people.make()` gives the frame back every few milliseconds. Keep new steps there short, or `await breathe()` between them.
- **The stores of `levels.js`** must hold everybody `near` allows at once. A store that is short does not fail, people just stay coarse. `tests/people-levels.mjs` counts it with packs at hand.

### Memory

- The shared stores of `batch.js` live on the graphics chip only. `put()` writes into the buffer, script memory keeps no copy (79 MB on high). After a lost graphics context the stores are empty and `levels.js` has every shape built again, the closest people first.
- The sizes in `QUALITY` (`levels.js`) are what the worst crowd needs. A store starts at an eighth of that and grows when somebody needs room (`Store.grow()`): larger buffers, filled on the chip, the small ones freed. Before a store grows, shapes nobody has looked at for 20 s make room. Attributes are replaced when it grows, so never keep one of a store's attributes.
- The page lets go of an opened pack 15 s after somebody last asked for it (`idle` in `pack.js`). The worker keeps up to 40 MB, because it builds somebody every few seconds.
- A function made inside `make()` in `people.js` keeps every pack of that person in memory for as long as the person lives. What stays with a person (`settle`, `dispose`) is therefore made outside of it.

### Hosting

The set is about 60 MB in 920 files. It lives in `public/people-packs`, committed once, with the change that turns the new people on (`ON` in `public/people/switch.js`), not before: until then it would only make every deployment bigger. From there everything that exists already picks it up: the build copies it to the website, and the PC version reads `public` as one of its shared sources (`tools/pc/sync.mjs`). One copy, no second address, no key, no extra step in CI.

- The files are compressed, so git stores each version whole, but only of files that changed. A new coat adds a few hundred kilobytes, not 60 MB. Collect small changes and ship them together, because a new version makes every visitor load the set again.
- With `VITE_ASSET_BASE_URL` set, the packs still come from the site itself. Moving them to R2 later means one line, `PACKS` in `stage.js`, and `people-packs` in `scripts/r2-deploy.mjs`.
