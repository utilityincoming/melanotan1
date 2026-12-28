# Horizon 1.0 · publication readiness

All nine chapters are written and included in the static monograph. This is an editorial milestone, not authorization to launch. The site is still pre-launch and serves noindex. Noindex is not access control.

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
- While pre-launch, all rendered pages remain noindex and the robots file does not advertise the sitemap. The machine-readable references export is always noindex.
- Owner authorization is required before changing the launch flag. When enabled, the guard requires all nine chapters, an approved byline and a valid-format corrections email.
- Vercel read-only check: melanotan1.com is aliased to the READY production deployment of PR 16 (commit 3a7667329b0d113f0b069186e736e726a5ad8a8c). The later main deployment of PR 15 (commit 9fca7dd8d0af2ad52301849d6248d19b1b028740) failed. After this repair is merged, confirm the live alias advances to the repaired build.
- Verify production canonical URLs, redirect behavior, response headers, indexability and real-user performance on the final deployed version. Local checks cannot establish those.
- Verify the final content with an independent medical reviewer or disclose clearly that the review remains editorial only; never invent qualifications or review dates.

## Owner decisions outstanding

- Confirm author/editor attribution and corrections mailbox, and that mail is received there.
- Confirm license and permission to launch; domain alias exists, but final deployed redirect and indexing checks remain.
- Decide independent medical review and any remaining jurisdiction-specific source gaps.
- Review staging and authorize indexing explicitly.
