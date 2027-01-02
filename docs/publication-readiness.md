# Horizon 1.0 · publication readiness

All nine chapters are written and included in the static monograph. This is an editorial milestone, not authorization to launch. Published pages are live and open to search engines. The `launched` flag controls only the final sign-off checks. It does not control indexing.

## Editorial reconciliation

- PRs 13–16 overlapped on chapters 5 and 6. The final merged branch contained another concatenated chapter and fused timeline/test records. Preserve the documentary narratives, incorporate the distinct source-backed claims, retain stable reference/event IDs and remove repeated metadata and obsolete checklist items.
- Chapter 6 distinguishes polymer resorption, circulating peptide, pigmentation and clinical benefit. The dated 2024 FDA label records postmarketing hypersensitivity warnings; routine resorption does not preclude clinical removal when needed.
- Chapter 9 was rewritten as a narrative. It adds US enforcement records, a 2021 UK statement and a second laboratory analysis. No published analysis of products sold as melanotan-I was found; the laboratory results cited are for melanotan-II. An FDA advisory committee is due to discuss melanotan-II on 18 February 2027, so the closing section will need an update after that date.
- All nine chapters have draft set to false. A source's verification date describes the scope checked, not independent medical review.

## Regulatory consistency check

| Jurisdiction or record | Verified scope and remaining limit |
| --- | --- |
| Australia | TGA decision summary and recovered 2021 assessment: both report 22 October 2020 in decision details, while the assessment's registration timeline reports 26 October. Both agree on 18 November registration and the EPP indication. Keep the discrepancy visible rather than infer its cause. |
| Canada | Official Notice of Compliance and authorized monograph (9 July 2026) checked. The monograph's indication is increased pain-free light exposure in adults with prior EPP-related phototoxic reactions, different from the sponsor announcement's wording. |
| United Kingdom | MHRA reference medicinal products list updated 6 November 2026 shows PLGB 30619/0002 granted. UK-specific approved indication and original authorization date not established by that list. |
| Israel | 2021 health basket circular lists Scenesse for preventing phototoxicity in adults with EPP. Coverage decision is not an original marketing authorization record. |
| United States | The named FDA Drug Trials Snapshot still could not be opened or located in the general index. Retain the unverified record; do not cite it. The 2019 review and approval letter remain available. |

## Release gates

- Editorial guard checks citations, registry identifiers, timeline chronology and duplicate source metadata. No overlapping chapter frontmatter or fused data objects.
- Unit tests, Astro typecheck, build, internal links and rendered-output tests must pass.
- Published pages are indexable whatever the launch flag says, and the robots file lists `/sitemap.xml` and `/resources.xml`. The 404 page and the machine-readable references export are noindex.
- Owner authorization is required before changing the launch flag. When enabled, the guard requires all nine chapters and a corrections link. It does not require a byline: the owner chose to show none (31 December 2026).
- Production check, 31 December 2026: all 22 pages in the two sitemaps and every internal link loaded, `http` and `www` redirected to the canonical address, and security headers and canonical URLs were present. Real-user performance has not been measured.
- Dose policy, 31 December 2026: the owner chose to keep the dosage guide. The policy on the About page now says that doses are reported from labels, regulators and studies and never recommended.
- Corrections, 1 January 2027: the owner chose not to run a mailbox. Readers report errors through the public issue form in `.github/ISSUE_TEMPLATE/correction.yml`, which needs a GitHub account.
- License, 2 January 2027: MIT for the code, all rights reserved for the writing and artwork. Fonts and the photograph keep their own terms. See `LICENSE`.
- Medical review, 2 January 2027: none has been done. The About page and the footer of every page say so. If a review happens, name the reviewer with their agreement and update both; never invent qualifications or review dates.

## Owner decisions outstanding

- Confirm permission to launch; the domain, redirects and indexing are live.
- Decide any remaining jurisdiction-specific source gaps.
