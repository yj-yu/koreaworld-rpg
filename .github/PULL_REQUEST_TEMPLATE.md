<!-- 작업 중이면 Draft로 열고, 완료하면 Ready for review를 선택하세요. 추가 작업이 필요하면 Convert to draft로 되돌리세요. -->
<!-- Open unfinished work as a draft. Select Ready for review when finished. Convert to draft if more work is needed. -->

## What changed
<!-- A place, building color, campus, asset or code change. Coordinates or a screenshot help review. -->

Cost: <!-- What it adds for players: `none`, or measured draws, triangles, ms and MB, such as `+1 draw, +0.05 ms`. / 플레이어에게 더하는 비용: 없음 또는 잰 값 -->
<!-- Only for vehicle interiors, rooms and people in them, drawn just inside or right beside: add a line `Inside cost: +13 draws, +5.3 MB`. / 안에 있거나 바로 옆일 때만 그리는 것은 `Inside cost:` 줄을 더하세요. -->

## Checks
- [ ] 작업을 마쳤고 이 PR은 일반 PR 상태입니다. / Work is complete and this PR is ready for review.
- [ ] Reviewed `npm run ci:plan` and ran `npm run ci:related` for the changed features
- [ ] Build, budget and boot checks pass for code or asset changes
- [ ] Makes the game more real, faster or clearer, with nothing worse (merged work is credited in CONTRIBUTORS.md)
- [ ] New data or assets have a compatible license (MIT, CC0-1.0, CC-BY-4.0, ODbL-1.0) and no personal information

## UI/UX improvements and additions
<!-- Applies even to a single control or a new screen. See AGENTS.md §6.1 and design-principle/ui-ux/README.en.md. -->
- [ ] Followed the KO-OP design principles and described the affected screens and input modes.
- [ ] Ran `npm run ui:visual` manually for changed views. Embedded Before, After and Diff below, with both commit IDs, fixed conditions and an explanation of the changes.
<!-- Repeat for each affected device and view. Replace placeholders with image URLs. -->
| Before (latest main) | After (PR) | Diff |
| --- | --- | --- |
| ![Before](BEFORE_URL) | ![After](AFTER_URL) | ![Diff](DIFF_URL) |

- [ ] For major changes to existing screens, linked Before (latest `origin/main`) and After (feature branch) screenshots with both commit IDs and a bilingual README.
- [ ] Requested review from at least one Main Contributor. A separate request is optional when the Main Contributor requesting the work personally reviews and explicitly approves the change.
- [ ] Before merging, recorded explicit approval from at least one Main Contributor on this PR.

## Assets only
- [ ] `npm run assets:check` passes (meters, +Y up, base at y = 0, within budget)
- [ ] `ownWork` or `sourceUrl` given (and `attribution` for CC BY)
- [ ] No logos, brand names, trade dress, copied models, traced map imagery, faces or plates
- [ ] Day and night screenshots from the upload page attached
