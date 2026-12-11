# Research kit run: rule

Kit 0.1.0, protocol 1, commit 97c04430cf.
All people in this run are synthetic. Metrics describe the simulated society; only sleep hours has a real world target.

## Track society (3a8d310106ab, seeds 1, 2, 3)

| Metric | Mean | 95% interval | How to read |
|---|---:|---|---|
| news.reachFinal | 0.4519 | 0.2309 to 0.6729 | share of the sample that heard each news item by the end |
| news.daysToHalf | 3.5556 | 2.2906 to 4.8205 | days until half the sample knew an item (days + 1 if never) |
| news.dialogues | 230 | 170.2208 to 289.7792 | conversations held |
| survey.testRetestStart | 0.6766 | 0.6623 to 0.691 | same answer when asked twice (start); constant answers also score 1 |
| survey.testRetestEnd | 0.6878 | 0.6691 to 0.7064 | same answer when asked twice (end) |
| survey.traitFidelity | 0.8876 | 0.8351 to 0.9401 | higher is better: Spearman r between Big Five survey answers and the persona traits the agent was given |
| survey.answerEntropyBits | 1.7722 | 1.6672 to 1.8772 | spread of answers per item (0 = everyone the same) |
| opinions.sdChange | -0.012 | -0.025 to 0.0009 | change in opinion spread (negative = convergence, positive = polarisation) |
| opinions.meanShift | 0.0052 | 0.002 to 0.0085 | absolute change in mean opinion |
| opinions.assortativityEnd | 0.0713 | -0.2161 to 0.3587 | opinion similarity across people who met |
| memory.reflections | 50.6667 | 43.0769 to 58.2564 | reflections written |

## Track daily (e33f87564bd7, seeds 1, 2, 3)

| Metric | Mean | 95% interval | How to read |
|---|---:|---|---|
| timeUse.sleepHours10plus | 8.2887 | 8.0397 to 8.5377 | sleep hours, people aged 10+ |
| timeUse.sleepAbsError | 0.2687 | 0.0197 to 0.5177 | lower is better: absolute gap to the measured 2024 Time Use Survey mean (8.02 h, nationwide, 10+) |
| timeUse.distinctActions | 16 | 16 to 16 | distinct actions used in the day |
| needs.crisisShare | 0.0438 | 0.0383 to 0.0492 | lower is better: share of person steps with a need below 15 percent |
| social.interactionsPerAgent | 2.93 | 2.3276 to 3.5324 | social actions per person |
| social.positiveShare | 0.657 | 0.5818 to 0.7322 | share of social actions that went well |
