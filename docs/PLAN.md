# Two tracks

| Track | Goal | Where it lives |
| --- | --- | --- |
| Personal build | A tool Jere uses weekly on a MacBook and Galaxy S23 with Avery 18163 and a Brother MFC-L3750CDW | This repo, `https://jerej.github.io/peel-labels/` |
| Public interest | Decide whether to build for more platforms, printers and features, and how to charge | [Product Design & Plan doc](https://claude.ai/artifact/JFfWcrQLLf5vDpxmdX2Uhp) |

The personal build is the prototype the plan's validation step needs. What it teaches feeds the public decision.

## What to record while using it

Log these as GitHub issues (the in-app Feedback button does this):

- Misprints: printer, label type, how far off, and whether calibration fixed it.
- Time from "I need a label" to label in hand.
- Partial sheets saved (the sheet map shows this).
- Features you reached for and didn't have.

## Decision gates (from the plan)

1. **Personal fit (by end of January 2027):** first-try print accuracy after calibration on the Brother, used for real mail at least a few times a month.
2. **Others' interest:** landing page and interview signals in the plan doc's validation section.
3. **Build out:** native apps, more printers and the paid tier only after gates 1 and 2 pass.

## If it goes public

- Move to a fresh private repo or switch this one to private (GitHub Pages on private repos needs a paid plan; Cloudflare Pages or Netlify are free alternatives).
- Run the `legal-compliance-baseline` skill in Bootstrap mode; `compliance/manifest.yaml` is the starting point.
