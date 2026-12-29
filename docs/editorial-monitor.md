# Editorial monitor

Runs Mondays at 10:17 UTC and on manual dispatch from main. Pull requests touching the monitor run fixtures and an offline inventory check. No publish credentials are required. The build runs in the runner only. It cannot refresh a deployed stale marker or advance a check date.

After npm ci and npm run build, run node scripts/editorial-monitor.mjs --offline for inventory and freshness checks. Omit --offline to compare production and probe cited URLs. The live command writes editorial-report.json in the working directory. Keep this file out of commits. Only private repositories retain the report in Actions, for 14 days. Public runs print counts only. Reproduce locally for details.

Inspect failing checks first. Look up record IDs in src/data/references.ts and follow their usage links in references.json. Confirm persistent 404 or 410 responses manually. Redirects, restrictions and uncertain responses are advisory. Requests are serial, skip response bodies and never follow external redirects. A successful response establishes reachability only. This monitor does not detect retractions, changes in scientific conclusions or new regulatory decisions.

Dates older than 180 days require editorial attention. Read the evidence before updating any dates. If a live page differs from the build, compare deployment revisions and inspect the served page before changing the source. A failure alone never authorises removal of a citation.
