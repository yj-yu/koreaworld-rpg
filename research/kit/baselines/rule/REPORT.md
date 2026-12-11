# Research kit run: rule

Kit 0.1.0, protocol 1, commit 64af892271.
All people in this run are synthetic. Metrics describe the simulated society; only sleep hours has a real world target.

## Track society (3a8d310106ab, seeds 1, 2, 3)

| Metric | Mean | 95% interval | How to read |
|---|---:|---|---|
| news.reachFinal | 0.537 | 0.3281 to 0.746 | share of the sample that heard each news item by the end |
| news.daysToHalf | 3.1111 | 1.3872 to 4.835 | days until half the sample knew an item (days + 1 if never) |
| news.dialogues | 281.3333 | 207.8736 to 354.793 | conversations held |
| survey.testRetestStart | 0.6817 | 0.6456 to 0.7178 | same answer when asked twice (start); constant answers also score 1 |
| survey.testRetestEnd | 0.6789 | 0.6702 to 0.6876 | same answer when asked twice (end) |
| survey.traitFidelity | 0.9028 | 0.8616 to 0.9441 | higher is better: Spearman r between Big Five survey answers and the persona traits the agent was given |
| survey.answerEntropyBits | 1.847 | 1.759 to 1.9351 | spread of answers per item (0 = everyone the same) |
| opinions.sdChange | -0.0135 | -0.0228 to -0.0041 | change in opinion spread (negative = convergence, positive = polarisation) |
| opinions.meanShift | 0.0058 | 0.0018 to 0.0098 | absolute change in mean opinion |
| opinions.assortativityEnd | 0.1368 | -0.1718 to 0.4454 | opinion similarity across people who met |
| memory.reflections | 51.6667 | 45.4146 to 57.9188 | reflections written |

## Track daily (e33f87564bd7, seeds 1, 2, 3)

| Metric | Mean | 95% interval | How to read |
|---|---:|---|---|
| timeUse.sleepHours10plus | 8.286 | 8.0439 to 8.528 | sleep hours, people aged 10+ |
| timeUse.sleepAbsError | 0.266 | 0.0239 to 0.508 | lower is better: absolute gap to the measured 2024 Time Use Survey mean (8.02 h, nationwide, 10+) |
| timeUse.distinctActions | 16 | 16 to 16 | distinct actions used in the day |
| needs.crisisShare | 0.0438 | 0.0387 to 0.049 | lower is better: share of person steps with a need below 15 percent |
| social.interactionsPerAgent | 2.9467 | 2.3259 to 3.5674 | social actions per person |
| social.positiveShare | 0.6565 | 0.5821 to 0.731 | share of social actions that went well |
