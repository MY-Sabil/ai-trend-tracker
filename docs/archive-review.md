# What changed from July to December 2026?

The 25 exports contain 5,500 observations of 5,300 distinct repository names. For a comparable series, I separated the July 13 year-to-date baseline and kept the later UTC snapshot on July 21. That leaves **23 weekly samples of 200**, covering 4,598 distinct names. The dashboard retains both July 21 runs.

| Month | Samples | Median weekly stars | Clustered / scanned | Cluster instances | Most common known language | Missing language |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| July | 2 | 31,558 | 359 / 400 | 34 | Python (110) | 54 |
| August | 5 | 42,965 | 908 / 1,000 | 52 | Python (263) | 124 |
| September | 4 | 42,966.5 | 706 / 800 | 61 | Python (255) | 90 |
| October | 4 | 64,827 | 738 / 800 | 46 | Python (172) | 203 |
| November | 5 | 105,779 | 896 / 1,000 | 75 | Python (160) | 484 |
| December through Dec 21 | 3 | 101,781 | 551 / 600 | 37 | Rust (262) | 98 |

## Three findings

**One launch dominated August.** On August 17, [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) accounted for 131,772 of 213,498 stars (61.7%). That was the highest weekly total, yet the August and September medians were almost identical. By November the typical weekly sample had more than twice September’s stars.

**December’s Rust surge was concentrated.** Rust went from 17 of 200 projects on December 14 to 139 on December 21. Of those 139, 137 landed in one 142-project group labeled “3D Character Editing Tools.” A single generated title is weak evidence for what all 142 do. November also had 484 missing language values, so the apparent language shift deserves caution.

**The largest cluster and most-starred cluster differed.** On December 21 the 22 projects in Desktop AI Automation Tools had 65,232 stars, edging out the 142-project group at 63,860. [walidboulanouar/freefall](https://github.com/walidboulanouar/freefall) alone had 36,500 stars. [anthropics/rattle](https://github.com/anthropics/rattle) followed at 26,292 and [the-shop/mitnc](https://github.com/the-shop/mitnc) at 13,814. These are archived counts.

## Reading the evidence

The pipeline samples newly created GitHub repositories across all topics, ranked by stars. It does not measure the entire AI ecosystem. Sample totals can move because different projects enter the ranking. Only 16 of 305 weekly cluster instances were marked continuous, all on the repeat July 21 date across the two raw runs. Comparing arbitrary cluster IDs across weeks would be misleading. The dashboard instead compares recurring terms, primary language shares and sample statistics. It preserves the original model labels and coordinates for inspection.

The weekly samples contain 4,158 clustered observations and 442 unclustered observations. The November 23 sample includes one duplicate name. Counts preserve the source rows so the totals reconcile with the exported reports.

Sources are the [trend exports](../trends/) and [archived GitHub samples](../archive/repos/). The [build script](../build_dashboard.py) checks report totals against the raw rows before publication.
