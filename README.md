# amber-fix

Twice-a-day GitHub Action that snapshots the Amber DMCC live feed
(Gold AM, Gold PM, Silver Fix) into `amber-fix.json` and serves it via
GitHub Pages. Used by prismx.com's `/metal-rates` page.

Same cron pattern as the sibling [`lbma`](https://github.com/ashishkamdar/lbma)
fetcher.

## Output

`https://ashishkamdar.github.io/amber-fix/amber-fix.json`

## Manual refresh

`gh workflow run fetch.yml -R ashishkamdar/amber-fix`
