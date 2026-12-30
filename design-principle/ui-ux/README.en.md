# UI/UX design principles

**UI/UX baseline 0.6**　[한국어](README.md)　[In-game HUD](#in-game-hud)　[God powers](#gather-god-powers-under-one-powers-button)　[PR review process](#pr-review-process)　[All design principles](../README.en.md)

Home helps a player **decide what to do next**. PC Help helps a player **find the key for an action they already have in mind**. Start each new screen with a sentence describing the player's task. That task determines how much to show and what can be collapsed.

**Every UI/UX improvement and addition requires a PR and Main Contributor approval.** Follow the [PR review process](#pr-review-process) for small fixes and new screens too. Reuse [shared controls](../../public/ui/controls.css), [screen layouts](../../public/ui/screens.css) and the [exploration HUD](../../src/ui/exploration.css). **Baseline** describes current game behavior. **Proposal** marks an option to consider for other screens.

## 1. Organize the screen around the current action

### Choosing an action on Home

| Desktop Home | Touch Home |
| --- | --- |
| ![Status and shortcuts on the left with grouped tools on the right](../changes/menu-controls/menu0/pc-after.png) | <img src="../changes/menu-controls/menu0/mobile-after.png" width="190" alt="Status and destination lead a single column"> |

**Baseline**　Group player status, today's destination, search, map and phone shortcuts, and current location. Put grouped tools to the right on wide screens and below on narrow ones. Keep the power count visible when My Day is closed. Emphasize one action in the View destination and Hide goal pair.

**Proposal**

- Show facts that affect a decision before the player expands a group. For a journey, show the fare and duration together.
- Reserve shortcuts for repeated actions. Three slots fit Home. Other screens may need fewer.
- Pair each group title with examples and a disclosure indicator. Expand within the group and scroll only as far as needed to reveal the group. Keep the player's place.
- Remove empty goal space. Keep a way to recover a goal the player chose to hide.

### Finding and comparing controls in PC Help

![First viewport of PC Help in Korean with a search field and columns of actions paired with keys.](../changes/menu-controls/menu3/pc-after.png)

**Baseline**　Categories sit open below search. Actions align left and keys align right. Players can search by “map” or “M”. Narrow PC windows lose columns. Touch devices get collapsible categories and a keyboard switch.

**Proposal**

- Align the values people compare, such as keys in Help, prices in shops and arrival times in transit.
- Search category names, actions and key labels. Ignore spaces and case. Reveal matches without another click.
- On an empty result, keep the query and offer a next step, such as “No controls found. Try another word.”
- Explanatory rows provide information. Reserve button borders, pointer cursors and pressed states for actionable rows.

### In-game HUD

While walking, players should see **where to go and what they can do now** at a glance. Decide when a new feature is useful before placing it on screen. Keep the path ahead and both thumb areas clear.

**Baseline**　See the live [exploration HUD](../changes/exploration/README.md) and [schedule following](../changes/follow-hud/README.md) captures. Start with the [shared icons and behavior](../../public/ui/exploration.js) and [HUD styles](../../src/ui/exploration.css).

| Purpose | Placement and appearance |
| --- | --- |
| Persistent actions and status | Stack the minimap, location and schedule at top left. Keep shared commands and character status at top right. Use white line icons with a subtle shadow for top commands. Include key hints on desktop. |
| Goals and progress | Use gold for the schedule and wishes. Show an activity icon, name, direction and distance. Select the location for details. Collapse the wish to a star and title at bottom left. |
| Movement and controls | On touch screens, keep the movement stick at bottom left and jump at bottom right. Prompts must leave both controls in place and accessible. Use hit areas of at least 44 × 44px for touch controls. |
| Nearby interactions | Offer actions as targets come into range. Combine duplicate prompts and buttons for the same action. Keep secondary actions reachable, as in the [subway and wish examples](../changes/compact-prompts/README.md). |

**Style baseline**　Start 20px inside the safe area on desktop and 12px on touch screens. The collapsed schedule uses 16px activity names on desktop and 14px on touch. Use `#ffdc87` for the activity badge and Stop button, and `#ffda76` for direction and distance. Use the `--hud-edge` text shadow over busy scenery. Change the icon or label as well when the state changes.

**Following a schedule**　Normally the schedule shows direction and distance. When following, emphasize Stop and place a marker with straight-line distance over the walking destination, such as an entrance or a station along the way. Point toward off-screen destinations at the edge of the screen. When the player stops following or moves manually, remove the marker and return the distance to the schedule.

| [PC, destination in view](../changes/follow-hud/pc-approach.png) | [Touch, destination out of view](../changes/follow-hud/mobile-follow-after.png) |
| --- | --- |
| ![Meal icon and distance over the restaurant entrance.](../changes/follow-hud/pc-approach.png) | <img src="../changes/follow-hud/mobile-follow-after.png" alt="Meal icon, direction and distance at the right edge." width="180"> |

**Mobile flight icon**　For the landing button shown in flight, use the [paired wings SVG](../references/flight-wings.svg). Keep the wings apart so the feathers remain distinct at small sizes. In portrait, use a white 32px icon inside a 56px round button.

**Shared interaction control**　While walking outdoors, keep one position for stations, vehicles, shops and people. Change the icon and target name. Place white line icons and text over a soft translucent black background. Omit colored side strips and decorative arrows. Compare the [in-game captures](../changes/nearby-actions/README.md) with the mockups below.

| Input | Default mockup | Near a station |
| --- | --- | --- |
| PC 1280 × 720 | ![The space beside the character is clear.](../references/proximity-pc-default.png) | ![F key, train icon and station name to the right of the character.](../references/proximity-pc-interaction.png) |
| Touch 390 × 844 | <img src="../references/proximity-mobile-default.png" width="240" alt="Fly, run and jump at bottom right."> | <img src="../references/proximity-mobile-interaction.png" width="240" alt="Station name and round train button above jump."> |

Press `F` or tap to perform the displayed action. Show the closest action first and offer More or a long press to choose among several actions. Keep Powers, run and jump visible on touch. The [Powers button](#gather-god-powers-under-one-powers-button) stands where the fly button is in these mockups. Keep vehicle entry, camera controls, automatic flight and the subway map accessible from the travel group on the menu home tab.

### Gather god powers under one Powers button

**Baseline**　Features that do not exist in real life, such as teleporting and the Sky Suit, are god powers. Do not spread them over the walking screen one by one: gather them under a single Powers button. The Powers button, and Suit up and Teleport inside it, are never removed or hidden (decision of the project owner, 2026-12-27).

- On touch, hold the Powers button, drag to a power and let go to use it. A plain tap leaves the list open.
- A new power joins this list (`POWERS` in `public/mobile/mobile.js`) instead of adding a button to the screen.
- Show the controls a player needs while using one. In flight the landing button stands where Powers was.
- Keep the same features in the menu, the phone apps and place search as well.
- `node tests/god-powers-kept.mjs` (test:oss, CI) fails when the Powers button, Suit up, Teleport or Go now on the map is missing or hidden. Ask the owner before changing that test.

| Feature | Walking screen and map | Other ways |
| --- | --- | --- |
| Teleport | Teleport in the Powers button, Go now after pressing a place on the map | The place details opened from search, things to do in Help |
| Sky Suit | Suit up in the Powers button | Travel in the menu, Transport folder on the phone, `G` on a keyboard |

### When activities compete for space

Keep the information needed for the current action and a way to stop it. Pause timed prompts while another screen hides them. Restore contextual controls and prompts when the activity ends.

| State | Keep visible | Reveal on demand |
| --- | --- | --- |
| [Exploration and interiors](../changes/home-and-story/README.md) | Place the clock and news beside the minimap and location below it. Keep the clock and news separate even in narrow desktop windows. | Open location details under the map. Group interior actions such as exit and lighting in a stable position. |
| [Story choices](../changes/arrival-story/README.md) and [wishes](../changes/citizen-wish/README.md) | Start with a compact preview from the first story on desktop and touch. Keep the timer and watch option accessible when expanded. | Open the preview to see the situation and equally weighted choices. Show mood and repeat preferences under More. |
| [Missions and activities](../changes/hud-activities/README.md) | Collapse to one line with the next destination and distance. Make the whole line reopen the mission. | Put steps, instructions and cancellation inside. Release the body space on collapse. |
| [Vehicles and wanted status](../changes/world-screens-driving/README.md) | Group speed, fuel and durability at the lower right. Show the beacon and stars below the profile. | Hide station prompts while aboard, even when stopped, on [desktop](../changes/pc-drive-metro/README.md) and [touch](../changes/mobile-drive-metro/README.md). Restore nearby station access on exit. |
| [Racing](../changes/compact-race-quest/README.md) | Add nitro to the normal instruments. Show next gate direction and distance, progress and elapsed time above. | Put course name, restart and exit under More. Restore touch controls for radio, camera, vehicle type and auto drive after racing. |

| Mobile race | Collapsed mission |
| --- | --- |
| <img src="../changes/compact-race-quest/race/mobile-after.png" width="210" alt="Race with nitro on the regular dashboard"> | <img src="../changes/compact-race-quest/quest/mobile-after.png" width="210" alt="Destination and distance in one row"> |

## 2. Shared styles

### Color and type

Use variables from [shared controls](../../public/ui/controls.css) and [game screens](../../public/ui/screens.css). The [token examples](../tokens.css) are for reference only. Game entry points do not import them.

| Role | Baseline |
| --- | --- |
| Surface and boundary | Use `--task-bg` and `--task-rule` for compact panels. Group related rows on one surface and separate them with space. |
| Title and body | Use `--task-text` for names and values and `--task-soft` for explanations. Keep prices, conditions and time limits legible before a choice. |
| Tabs and primary action | Mark the active top tab with `--gold` text and a 3px underline. Emphasize confirmation or start with a light surface and dark text. |
| Progress and focus | Use `--task-accent` for goals, rewards and completion and `--task-sky` for hints and keyboard focus. Pair color with a check, underline or state label. |
| Icons and shadows | Use shared line icons for controls. Emoji can express mood and story cues. Keep text shadows on HUD labels over the world. Remove them inside panels, including [shortcut tabs and keys](../changes/shortcut-type/README.md). |

Use `--task-font` with a starting body line height of 1.5. Align changing times, distances and prices with tabular figures. Reserve keycaps for real shortcuts.

### In-game controls and reading sizes

Use [controls.css](../../public/ui/controls.css) for mission HUDs, indoor tools, game activities and simulation panels. Measure the clickable element in CSS pixels at default zoom. Touch mode follows the input device, even in landscape.

| Role | Desktop | Touch |
| --- | --- | --- |
| Primary action | 40px minimum height | 44px minimum |
| Secondary, icon, close, toggle or tab | 36px minimum in both axes | 44px minimum in both axes |
| Panel heading / activity title | 20 / 16px | 18 / 15px |
| Body / action label / supporting text | 14 / 14 / 12px | 14 / 14 / 12px |

Allow 6px between targets, 12px inside compact panels and 16px between groups. A small glyph sits inside the full target. Allow wrapping and scroll long panels. Use tabular figures for changing values. Show the action name on touch and put keyboard hints on desktop only. Give selected items a shape or weight change, presses immediate feedback and keyboard focus a visible outline.

Measure a small icon or checkbox together with its clickable label. Keep adjacent hit areas separate.

## 3. Components and input

| Existing element | Proposal |
| --- | --- |
| `.ui-b.pri`, `.ui-b` | Emphasize one preferred action per decision. Name the outcome, such as “Save location”. Give equally valid choices equal weight. |
| `.ui-tile` | Launch a feature with a line icon, label and optional key. Keep one icon style per row. |
| `.ui-group` | Pair native `details` and `summary`. Make the full summary interactive with a baseline height of at least 48px. |
| `.ui-tabs`, `.ui-seg`, `.ui-tog` | Switch views, choose one value or toggle a setting respectively. Distinguish focus from selection and expose state to assistive technology. |
| `.ui-in`, `kbd` | Name search fields accessibly. Make key labels distinct from buttons. Wrap long chords within 52% of a Help row. |

**Proposal**　Show a 2px keyboard focus outline. Acknowledge presses immediately. Show progress while waiting and a retry path on failure. Explain disabled actions nearby. Start with 140ms for changes and 160ms for menu entry. Skip movement when reduced motion is requested.

Suspend gameplay movement while a dialog is open. Contain focus and restore it on close. The first Esc releases pointer lock when active. Close the topmost window first. Review whether Esc or an outside click commits a choice when outcomes differ.

## 4. Screen size and input mode

- **Separate layout from input.** [Home](../changes/menu-controls/README.md) splits at a viewport width of 900px with a 42% overview and grouped tools on the right. Stack below that. Size Help columns around 248px. Keep keyboard hints in narrow desktop windows and touch targets on landscape phones.
- **Reflow before shrinking text.** At 520px or less, give [map search](../changes/menu-controls/atlas/mobile-after.png) a full row and put scope and landmarks below. On short screens scroll the body so the last row and inputs clear pinned controls.
- **Keep artwork proportional.** The [indoor transition](../changes/indoor-loading/README.md) keeps the skyline at 5:1. Reveal more scenery on wide screens and crop around the center on narrow screens. Use an activity indicator when the progress percentage is unknown.
- **Preserve ID proportions.** Put the [first citizen's wish](../changes/citizen-wish/README.md) beside the ID on desktop and above it on portrait phones. Scale the portrait, type and spacing together inside the card. Keep the introduction, schedule and both start choices readable outside it.
- **Rotate the phone layout.** Use 15:31 in portrait. In landscape at least 450px wide and at most 500px high, [rotate to 31:15](../changes/menu-controls/ph568/mobile-after.png) and split Home and conversations into two columns. Keep message inputs clear of the home gesture.

## 5. Screen patterns and review

| Screen | What to preserve |
| --- | --- |
| [Game panels](../changes/world-screens-driving/README.md) | Life, Friends and Citizens, Quests, Search, Settings and Map share navigation and close placement. Keep the frame stable across sub-tabs. |
| [Menus and lists](../changes/menu-controls/README.md) | Switch between Home, Places, Settings and Help inside one frame. Show the name and coordinates before saving a place. Order collections by completion indicator, description and action. Make checkbox labels clickable. |
| [Phone apps](../changes/phone-apps/README.md) | Prioritize time, schedule, balance and frequent apps. Tailor color and information to each app. Keep back, home, search and input recovery consistent. |
| [Secondary menus](../changes/secondary-menus/README.md) | Show course length, time of day and rewards before a race. Explain where photos go and when players must attach saved files themselves. Keep proposal and JSON copy actions available for contributions. |

### PR review process

1. Open a feature branch PR for every UI/UX improvement and addition. Never push or merge directly into `main`, even for a small fix or a purely additive feature.
2. For substantial changes to layout, hierarchy, navigation, interaction or style, capture the existing screen before editing. Repeat under matching conditions, commit the images and bilingual README on the branch and link them from the PR following [AGENTS.md §6.1](../../AGENTS.md#61-required-uiux-review). Include any existing flow substantially changed by a new feature. For [PR comparisons](../changes/main-review/README.md), use the latest `origin/main` fetched before submission for Before and the feature branch for After. Record both commit IDs.
3. **Request review from at least one Main Contributor and obtain explicit approval from at least one Main Contributor before merging through the PR.** If the Main Contributor requesting the work personally reviews and explicitly approves it, only the separate reviewer request is optional. Record that approval on the PR. The original request does not count as approval.

### UI checks in CI and locally

`npm run ci:plan` reports UI coverage for changes to screens, HUD, menus, translations, checks and their configuration. The existing PR `verify` job and nightly or manual full runs reuse the build for `npm run ui:verify`. Documentation-only and unrelated terrain PRs skip this check.

PRs check desktop and mobile in sequence for Korean and English. Every UI run checks the shared HUD and narrow desktop layout. It then opens the affected screens. For example, a phone-only change exercises messages and verifies that controls return after closing the phone. Changes to shared HUD, translations, shared styles or check configuration exercise all screens, as do nightly and manual full runs. To reproduce phone coverage locally, build first, then run `UI_AREAS=phone npm run ui:verify`.

- Korean and English use the same citizen on desktop at 1280 × 720 and touch at 390 × 664. Walking also rotates to 844 × 390. Desktop clock and news targets are checked at ten widths from 320 to 1280px.
- The route covers the citizen ID, walking, home interior, phone launcher and messages, menus, map, life, people, quests, search, driving, racing and restored controls. Game updates and browser layout run with 3D drawing suppressed for this check. The separate boot check exercises WebGL.
- Fixed HUD collisions, screen overflow and failed actions block the job. World bubbles and transient prompts are excluded from collision checks. Design findings including touch targets under 44 × 44px and desktop secondary buttons under 36 × 36px are warnings. See the Actions summary for totals by language and the log for individual measurements. Visual review remains manual.

### Full local UI checks

Run the checks locally for affected screens. Install dependencies and prepare the game with `npm ci`, `npx playwright install chromium --only-shell` and `npm run build`.

```sh
npm run ui:quality -- --lang ko
npm run ui:quality -- --lang en
```

- **Failures**　[Layout](../../scripts/ui-overlap-check.mjs) checks overlap above 4px on both axes and viewport overflow above 4px for essential fixed slots only. These include map, clock and news, toolbar, schedule, profile, wanted status, gauges and fixed controls. Random bubbles, notifications and temporary cards are excluded. Ordinary button and text collisions inside panels are warnings. [Interaction](../../scripts/ui-interaction-check.mjs) covers citizen selection, entering and leaving home, opening and closing key menus, movement and jump targets, walking and driving near stations, racing and restoring driving controls. Missing required views and empty control audits fail the job.
- **Warnings**　Clipped labels and [design checks](../../scripts/ui-design-check.mjs) are reported separately. The audit measures rendered control sizes, gaps, type, shared color variables and selected panel padding and radii. Repeated findings are grouped within a scenario. Read the scenario, element and measurement in the terminal log.
- **Scope**　Runs use desktop and emulated portrait and landscape touch input. Narrow a run with `--vp desk,port`. Views run in sequence by default. The `--parallel` flag launches multiple worlds at once.

### ③ Visual Regression Test

**For every UI/UX PR, the author must run a comparison and embed all three images side by side in the PR body.** A gallery link alone is insufficient. `npm run ui:quality` covers ① layout, ② design and ④ interaction. The author runs ③ for human review.

| Before | After | Diff |
| --- | --- | --- |
| Latest `origin/main` fetched before submission | PR branch | Changed pixels in orange |

- Match browser, viewport, scale and language for affected desktop and mobile screens. Include landscape when it changes. Record both code commits, conditions, expected changes and unexplained differences in the PR. Refresh only affected views when they change.
- Match citizen, location, camera, time, weather, NPC state and input sequence. Freeze motion and timers at the same stage. Mask unrelated WebGL, random bubbles and alerts. Explain any blank baseline for new UI and disclose any uncontrolled conditions.
- The [capture tool](../visual-review.mjs) isolates selected UI on a common matte. A difference above 12 in any RGB channel is highlighted. The changed fraction is informational. Substantial changes also require original screenshots and bilingual notes on the branch under §6.1.

**Indoor example**　Install dependencies and Chromium as above. Run each block from the repository root in a separate terminal, in order. Wait for both servers before running the third block. If reusing a worktree, verify its base commit.

```sh
git fetch origin main
git worktree add --detach ../ko-op-before origin/main
git rev-parse origin/main HEAD
(cd ../ko-op-before && npm ci && npm run dev -- --host 127.0.0.1 --port 5207 --strictPort)
```

```sh
npm run dev -- --host 127.0.0.1 --port 5199 --strictPort
```

```sh
npm run ui:visual -- --before http://127.0.0.1:5207/ --after http://127.0.0.1:5199/ \
  --scenario design-principle/indoor-entry.mjs --out design-principle/changes/indoor-loading/isolated
```

Prefix the final command with `UI_BROWSER_CHANNEL=chrome` to use installed Chrome. For other screens, copy the [example](../indoor-entry.mjs) and change both `--scenario` and `--out`. Set up the state inside `run({ page, url, device, side, capture })` and call `await capture('map', '#bigmap')` with matching names on both revisions. Override width, height and touch with e.g. `export const views = { landscape: [844, 390, true] }`. Defaults are 1280 × 720 desktop and 390 × 844 touch. [Example review images](../changes/indoor-loading/README.md)

### Before and after a screen change

- [ ] Embed Before, After and Diff for the affected views in the PR body.

- [ ] Can players understand their next action and its result from the initial view?
- [ ] Are features that do not exist in real life gathered under the Powers button? Are the Powers button, Suit up and Teleport still there and visible?
- [ ] Compare the HUD at one location while idle, entering and leaving interaction range, following and stopping. Can players move and jump with long names or alerts on screen by day and at night?
- [ ] Do mouse, keyboard and touch support opening, closing and focus return without triggering gameplay?
- [ ] Check long names, empty lists, no matches, loading and failure in Korean and English.
- [ ] Compare captures at 1280 × 720, 390 × 844 and 844 × 390. Include 320px widths and in-game zoom where relevant.
- [ ] Check that layout and interaction pass with `npm run ui:quality`. Review warnings, card proportions and hierarchy manually.
- [ ] Provide English for new Korean strings. Check omissions with `node scripts/i18n-extract.mjs --missing`.
- [ ] After starting, collapsing and leaving an activity, are controls restored? Compare entering a race, racing and resuming regular driving.
- [ ] Does the PR cover scope and checks, with linked comparisons for major changes? Has a Main Contributor explicitly approved before merge?

[Project guidance](../../AGENTS.md)　[Overlap coverage](../../scripts/ui-overlap-check.mjs)　[PC Help logic](../../public/ui/menu.js#L86)
