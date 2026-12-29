# Editorial monitor

Every Monday at 10:17 UTC or on manual dispatch from main, Actions builds a clean copy and checks production. Pull requests run fixtures and an offline inventory only. The monitor never publishes, edits citations or advances dates.

Run npm ci and npm run build with Node 24 and Python 3 available as python. Run node scripts/editorial-monitor.mjs --offline for an inventory check. Omit --offline for live checks. Local results are plaintext in editorial-report.json. Keep this ignored file outside shared storage.

## Reading a run

* Compare coverage with the cited inventory. Missing identifiers require manual review. Incomplete lookups are inconclusive. A reachable URL establishes no scientific conclusion.
* Check the original article against each PubMed or Crossref notice before revising copy. Related notices may appear in both indexes. Only incoming updates are considered. A notice is a review request, not an automatic withdrawal.
* ClinicalTrials.gov statuses are compared with the last successful observation for the same NCT ID. Only public statuses go into the Actions cache. If a cached ID is absent, use its dated public observation from scripts/registry-snapshot.json. The seeded count indicates comparisons against that older observation, which may repeat alerts after eviction. Only previously unseen IDs start a baseline (initial count). An unavailable study preserves its previous status. Changes between observations can be missed. A status change says nothing about efficacy.
* Validate missing responses manually. The monitor retries 404 and 410 responses, follows at most five HTTPS redirects on the same host or approved publishing hosts, and reports restricted or unapproved destinations separately. An HTTP 200 landing page may still be a challenge page.
* Loss of all expected lookups for any one metadata service, production drift, invalid or overdue dates, persistent missing links, invalid targets, notices and trial changes fail the job for review. Other exceptions appear in aggregate counts. Actions uses --summary-only and never writes or uploads a findings report.

## Local queue

Each local finding includes its source ID, URL and affected pages where available. Review editorial-report.json privately before making changes. Local scans have a separate trial-status.json baseline and can differ from the hosted run. Archive any needed local findings before running again. No private queue is retained on GitHub.

## Reviewing published corrections

The public bibliographic decisions in scripts/correction-reviews.mjs cite both PubMed and DOI identifiers for each published erratum. reviewedSignals counts exact matches separately from outstanding notices. Only an ErratumIn or correction for the same paper, notice and unchanged citation scope can match. Retractions, concerns and unknown relationships always stay open.

Read the notice and each cited passage before adding or revising a decision. Record the date and rationale, verify both identifiers, then obtain scopeOf(record) from the built references.json entry. The digest covers the chapter body and timeline event for every listed use. New locations, unsupported uses and changed chapter prose reopen the alert on the next matching live lookup. Never regenerate digests automatically. No decision changes a chapter or reference verification date.

## Source continuity

Offline runs count cited records with an alternate URL. Alongside PMID lookups, the monitor recognises exact ClinicalTrials.gov study URLs matching the NCT identifier, two reviewed US grants and GovInfo Federal Register notices. Their alternatives are the registry JSON record, Google Patents and FederalRegister.gov respectively. The trial API shares the registry host, so it cannot cover a host outage. If an original fails on a live run, the monitor checks PubMed by PMID, or Europe PMC when PubMed is the original. The continuity counts are per record. The probe total counts distinct requested URLs across both passes.

A response establishes HTTP reachability only. In the local report, compare the alternative's title, authors and year with the citation before using it. For HTTPS originals, archiveLookup opens a Wayback calendar manually. The monitor neither visits that calendar nor submits pages for capture. Check the date and contents of any snapshot before citing it. Original findings and exit rules stay in force regardless of alternatives.
