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

Offline runs count cited records with an alternate URL. Alongside PMID lookups, the monitor recognises exact ClinicalTrials.gov study URLs matching the NCT identifier, two reviewed US grants and GovInfo Federal Register notices. Their alternatives are the registry JSON record, Google Patents and FederalRegister.gov respectively. The trial API shares the registry host, so it cannot cover a host outage. For papers with a PMID, if the original fails on a live run, the monitor checks PubMed by PMID, or Europe PMC when PubMed is the original. The continuity counts are per record. The probe total counts distinct requested URLs across both passes.

A response establishes HTTP reachability only. In the local report, compare the alternative's title, authors and year with the citation before using it. For HTTPS originals, archiveLookup opens a Wayback calendar manually. The monitor neither visits that calendar nor submits pages for capture. Check the date and contents of any snapshot before citing it. Original findings and exit rules stay in force regardless of alternatives.

### Reviewed sources without standard identifiers

The mappings in `scripts/source-routes.mjs` are keyed by both citation ID and original URL. The monitor flags a changed or retired citation for review. Check the identifiers in `match` against the actual destination before updating a mapping.

- **document** links to a copy of the report. Check its date, edition and cited pages.
- **record** identifies the same entry or compound. Check the exact identifier, including the salt form where applicable.
- **index** lists the publication. Follow the document link and compare editions, especially for rolling lists and product monographs.

The private report includes the kind and matching details. A successful index response does not establish that a historical edition is still available. Retain the original citation and verification date.

### Optional archive inventory

After building, run `node scripts/editorial-monitor.mjs --archives` locally to check the Internet Archive availability API. It receives public URLs for the entire reviewed and unmapped group, independent of which links failed. The lookup does not request new captures. Offline runs and the default weekly job skip it.

Only exact URL matches with a dated HTTP 200 capture are offered as `archiveCandidate` in local findings. Check the captured document manually for placeholders, date and content before relying on it. A rate limit stops this pass. Compare checked with total, and treat missing results as inconclusive. No capture changes a finding or replaces a source.

### Reviewed captures

The References index displays dated links from src/data/archived-sources.ts only for exact matches on verified citations. The date belongs to the capture. It does not replace the publication date or the recorded editorial check. The assessment report entry links to the archived PDF because the cited page is a document index.

After a failed original and any live alternative, the monitor tries the reviewed capture. It counts a citation once, preserves the original issue and flags changes to the source mapping. The optional inventory never promotes a candidate automatically.
