# Research kit run: rule

Kit 0.1.0, protocol 1, commit 723a2ba2c3.
All people in this run are synthetic. Metrics describe the simulated society; only sleep hours has a real world target.

## Track society (3a8d310106ab, seeds 1, 2, 3)

| Metric | Mean | 95% interval | How to read |
|---|---:|---|---|
| news.reachFinal | 0.3796 | 0.2245 to 0.5348 | share of the sample that heard each news item by the end |
| news.daysToHalf | 3.6667 | 3.6667 to 3.6667 | days until half the sample knew an item (days + 1 if never) |
| news.dialogues | 207 | 167.5624 to 246.4376 | conversations held |
| survey.testRetestStart | 0.6761 | 0.6358 to 0.7164 | same answer when asked twice (start); constant answers also score 1 |
| survey.testRetestEnd | 0.6672 | 0.6443 to 0.6901 | same answer when asked twice (end) |
| survey.traitFidelity | 0.9046 | 0.8906 to 0.9186 | higher is better: Spearman r between Big Five survey answers and the persona traits the agent was given |
| survey.answerEntropyBits | 1.8061 | 1.7549 to 1.8572 | spread of answers per item (0 = everyone the same) |
| opinions.sdChange | -0.0091 | -0.015 to -0.0032 | change in opinion spread (negative = convergence, positive = polarisation) |
| opinions.meanShift | 0.0049 | -0.0016 to 0.0114 | absolute change in mean opinion |
| opinions.assortativityEnd | 0.1591 | -0.1977 to 0.516 | opinion similarity across people who met |
| memory.reflections | 42.6667 | 34.6806 to 50.6527 | reflections written |

## Track daily (e33f87564bd7, seeds 1, 2, 3)

| Metric | Mean | 95% interval | How to read |
|---|---:|---|---|
| timeUse.sleepHours10plus | 8.1953 | 7.9338 to 8.4568 | sleep hours, people aged 10+ |
| timeUse.sleepAbsError | 0.1753 | -0.0862 to 0.4368 | lower is better: absolute gap to the measured 2024 Time Use Survey mean (8.02 h, nationwide, 10+) |
| timeUse.distinctActions | 16 | 16 to 16 | distinct actions used in the day |
| needs.crisisShare | 0.0483 | 0.0422 to 0.0544 | lower is better: share of person steps with a need below 15 percent |
| social.interactionsPerAgent | 3.1 | 2.2641 to 3.9359 | social actions per person |
| social.positiveShare | 0.656 | 0.6506 to 0.6614 | share of social actions that went well |
