# Shop signs as they really hang

Streets whose signs are recorded one by one from the road view: what is written on each, in which letters and colours, how large and where. Everywhere else the game goes on making up how a sign looks.

```sh
node scripts/street-signs/build.mjs                    # data/street-signs/<key>/*.json -> public/data/street-signs/<key>.json, public/props-ext/street-signs-list.js
python3 scripts/street-signs/fonts.py FONT_DIR KEY     # when build.mjs asks for letters that no face holds yet
node scripts/street-signs/build.mjs --list KEY         # every sign in one line
node tests/street-signs.mjs
```

A new street: its key in `streets.mjs`, its folder in `data/street-signs/`. Public files are written, never edited.
A street that would make a file over 400 KB gets one file for each source file (`<key>-<source file>.json`, letters shared). So cut the source of a large street by place, not by kind, into files of up to about 500 walls.
`public/props-ext/street-signs.js` hangs the signs: src/signs.js puts them into the sign mesh of the tile, so they cost no draw of their own.
A shop of the game's list that is not seen on a recorded wall has no sign there. Shops change often: correct one line and build again.

```json
{"source":"Kakao road view, 2026-06, by eye","walls":[
 {"at":[532.1,402.3],"face":293,"signs":[
  {"b":[0,2.9,7.4,4.3],"k":"lit","bg":"eee","t":[["休UE","c22","heavy",0.45,0.6,0.5],["DUTY FREE SHOP","c22","gothic",0.8,0.3,0.14]],"shop":"휴"},
  {"b":[1,3,5,3.8],"k":"letters","t":"EIDER","ink":"eee","face":"wide"},
  {"s":[12.9,5,8.4,0.9],"k":"lit","bg":"fd2","t":[["Drugstore","222","sans",0.5,0.5,0.7,0.9,{"turn":1}]]}
 ]}]}
```

## Wall
- `at`, `face`: middle of the shop wall and where it looks, exactly as walls.mjs prints them (the keys of fronts.json too).
  For a wall without shops (walls.mjs does not list it), or one a model stands for, add `"len"`: its length in metres. It is then taken just where it is written, y from the ground 1 m in front.
- The shop storey of the game is rarely as high as the real one. The signs of a shop wall therefore move up or down together (at most 1.3 m) until its name boards lie on the band over the windows. Write the real heights, measured from the pavement at the wall.
- A wall that is listed counts as read: **nothing the game invents hangs on it any more**, on no floor. `"signs":[]` = nothing hangs here.
  Only part of it visible: `"seen":[u0,u1]` in metres, the game keeps its own signs on the rest.

## Sign. All metres: u to the right from the LEFT end of the wall as seen from the street, y above the pavement
- `b`: [u0, y0, u1, y1], a board flat on the wall. It may run over several bays and sit on any floor.
- `s`: [u, y0, y1, out, gap]: a side sign standing out from the wall at u, `out` wide, `gap` between wall and box (0.15). Read from both sides.
  A stack is several of them with the same u.
- `k`: `panel` (default, printed, unlit), `lit` (light box), `letters` (single letters on the wall, no board), `film` (letters on glass),
  `cloth` (banner), `wood` (planks), `sheet` (ribbed steel).
- A `cloth` with `o` of .4 or more is an awning: its upper edge lies on the wall, the lower one at `o`, and its letters lie on the slope. It stays 2.2 m over the ground.
- Where the house of the game is lower than the real one, a sign that would hang in the air comes down to the top of the wall if that place is free. Adverts (`ad`) there are left out.
- Do not draw photos and mascots out of discs, and leave emblems of brands out. A board that is only a picture is not recorded.
- `bg` board colour, `edge` colour of its sides, `d` thickness, `o` distance from the wall (an awning edge: 0.9), `f` shape: `soft` (round corners), `round` (round ends),
  `disc`, `oval`, `arch`, `gable`, `slant`. Colours: 3 or 6 digits, no `#`.
- `t`: the lettering, as it is written there. A string (then `ink` and `face` beside it), or a list of runs
  `[text, ink, face, x, y, h, w, more]`. x, y = middle of the run, h = height of the letters, w = most width, all in shares of the board (0 to 1, from the left and from the bottom).
  Leave out from the end: x 0.5, y 0.5, h 0.6, w 0.92. One run a line of writing or a change of colour or size.
  `more`: `gap` (room between letters as a share of their height), `raise` (letters stand out, metres), `side` (colour of their sides), `lit` (0 dark, 1 usual, 2 bright),
  `turn` (1: turned a quarter, reads downwards; -1: upwards), `down` (1: upright letters one below the other).
- `p`: coloured parts behind the letters, same shares: `["rect",x0,y0,x1,y1,col]`, `["disc",x,y,r,col]` (r as a share of the height), `["frame",m,col]` (line of m metres round the edge), `["icon",key,x,y,h,col]` (pictures of look.trades).
- `shop`: the name in the game's own list that this shop has there (walls.mjs with SHOPS=1). `n`: how the game calls it, default the first run. `c`: trade number of the game when the list has no such shop.
  Nobody to visit (an advert, a landlord's board): `"ad":1`. `age`: 0 new to 1 worn (0; below 0.15 the board stays clean). `est`: 1 when something of it is guessed.

## Faces (`face`)
Korean: `gothic` `black` `light` `heavy` `round` `square` `fat` `brush` `pen` `writing` `serif` `myeongjo` `tech` `retro`.
Latin: `sans` `sansblack` `thin` `grotesk` `cond` `wide` `didone` `roman` `slab` `script` `softsans` `speed`.
Chinese, Japanese and letters a face lacks are added by the script for your street alone. Mixed writing: one run each.

## Rules
- Letters without a board need the colour behind them: where the real fascia is painted, put a `panel` without `t` (`"ad":1`) under them, first in the list.
- Names as they hang, no logos (leave the emblem out or put a plain disc), telephone numbers never, prices never. The road view is looked at only.
One sign a line in the file.

## Reading the road view
Sheets of each wall straightened, with metres along both edges, were made from the Kakao road view for looking at only. No picture of it is kept here. The pavement often lies lower in them than the zero line: subtract that.
