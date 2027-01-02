# melanotan-1

The story of afamelanotide: how a molecule from an Arizona lab, once meant for tanning, became an approved medicine for people who cannot tolerate light.

[melanotan1.com](https://melanotan1.com) · Status: live and open to search engines; final editorial sign-off pending

## The story

In the years leading up to 1980, researchers at the University of Arizona set out to build a longer-lasting version of α-MSH, the body's own pigment signal. They changed two of its thirteen amino acids and got a molecule that lasted, which they published in October 1980: melanotan-1.

By 1986 the group had a use in mind: a tan without the sun damage. It never became a tanning product. Decades later, as afamelanotide (brand name Scenesse), it was approved for erythropoietic protoporphyria (EPP), a rare inherited disorder in which light causes severe pain.

This site tells that one story from start to finish, including the parts that did not work.

## Chapters

| # | Chapter | Covers |
| - | ------- | ------ |
| 1 | The signal | α-MSH, MC1R and how skin makes pigment |
| 2 | The Arizona idea | Hadley, Hruby and colleagues; how a research molecule became a plan for a safer tan |
| 3 | Two substitutions | Nle⁴ and D-Phe⁷, and why the peptide lasts longer |
| 4 | Two melanotans | Linear melanotan-1 and cyclic melanotan-II: different molecules, different fates |
| 5 | A different patient | From tanning to EPP, and what light means to people who have it |
| 6 | The implant | Why delivery mattered as much as the molecule |
| 7 | Approval | The trials, and the decisions in the EU (2014), the US (2019), Australia (2020) and Canada (9 July 2026) |
| 8 | What came next | Vitiligo and other research, with failed and unfinished trials included |
| 9 | One name, two worlds | Approved afamelanotide and the unapproved products sold as "melanotan-1" |

Chapter 8 opens with a negative result. In December 2026 the CUV105 vitiligo study reported no statistically significant benefit from adding afamelanotide to narrowband UVB ([company announcement](https://www.clinuvel.com/2026/12/scenesse-in-vitiligo-cuv105-topline-results-20261216/)). Afamelanotide is not approved for vitiligo.

## Names

- **Afamelanotide**: the drug's generic name. Default in body copy.
- **Melanotan-1**, **melanotan I**, **MT-1**: the research-era name. Used for the history, and to help readers who arrive with that term.
- **Scenesse**: the approved implant. Used only for that product.
- **NDP-MSH**, **[Nle⁴, D-Phe⁷]-α-MSH**: names used in the scientific literature.

An approval or trial result for Scenesse is never presented as evidence for an unapproved product sold as melanotan-1.

## Editorial rules

- Claims cite primary papers, trial records or regulators where available; reviews and later histories are identified in the bibliography. Identity records are not clinical evidence. Company statements are labeled as such.
- Regulatory and pipeline status carries an "as of" date.
- Failed trials, side effects and open questions get the same prominence as successes.
- Doses are reported only as a label, regulator or published study gives them, with the product and population. Never recommend a dose.
- No preparation or injection instructions, and no help finding unapproved products.
- Prices come from public records. Invented examples are labeled.
- No products, affiliate links, vendor referrals or discount codes.
- No before-and-after imagery.

## Independence

melanotan1.com is a standalone informational site. It sells nothing and is not affiliated with CLINUVEL, the University of Arizona or any regulator. Scenesse is a trademark of its owner.

Nothing here is medical advice. Questions about EPP or treatment belong with a clinician.

## Stack

[Astro](https://astro.build) with TypeScript, built to static HTML, with chapters in MDX. No UI framework and self-hosted fonts. The only client JavaScript is Vercel Web Analytics, which loads from and reports to the site's own domain; the pages work without it. Configured for Vercel; security headers are in `vercel.json`. Node 24 is pinned in `.nvmrc` and `package.json`.

```bash
npm ci
npm run dev          # local site, drafts included
npm run build        # editorial checks, type check, build, link check
npm test             # tests of the checks themselves
npm run test:output  # tests of the built site; run after a build
```

| Path | Holds |
| ---- | ----- |
| `src/content/chapters/` | One file per chapter. Drafts are listed by title and get no page |
| `src/data/references.ts` | Every citation. The only place they are defined |
| `src/data/timeline.ts` | Timeline events, stable event IDs and their "as of" date |
| `src/lib/provenance.ts` | Source identifiers, citation metadata and record validation |
| `src/pages/references.json.ts` | Versioned machine-readable bibliography and public usage links |
| `src/config.ts` | Owner settings: launch flag, optional byline, corrections link |
| `src/lib/guard.ts` | The editorial checks |

### Writing a chapter

List reference ids under `sources` in the order they are first cited, and cite them in the text with `<Cite id="sawyer-1980" />`. Set `status: published`, `published` and `lastChecked` to publish. `lastChecked` is the date the text was last checked against its sources, not a medical review.

### Build-time checks

`npm run build` fails, naming the file and line, when a published page has:

1. A citation that is missing from `references.ts` or has `verified: false`.
2. Dosing-protocol language: a quantity and an administration signal ("inject", "per day", "reconstitute", "cycle" and similar) in the same sentence.
3. An outbound link that is not a source in `references.ts`, an affiliate or tracking parameter, or a discount code.
4. A broken internal link.
5. A missing `description`, or one over 160 characters.

Check 2 allows a quantity alone. "Patients received implants containing 16 mg" passes with no waiver. Add a schedule ("every 60 days") and it needs one. "Inject 1 mg daily" always fails. Because the check reads one sentence at a time, instructions split across sentences can pass, so it does not replace an editor.

A waiver covers check 2 only, and only a sentence that matches it exactly. The build log prints each one used.

```yaml
guardWaivers:
  - text: Patients received implants containing 16 mg every 60 days.
    reason: Describes the published trial design.
```

## Launch checklist

- [x] Scaffold the Astro site
- [x] Write all nine chapters with primary and regulatory citations
- [x] Timeline page
- [x] References page
- [x] About and editorial policy page
- [x] Sitemap, metadata and social card
- [x] Molecular atlas, citation provenance and public source data
- [ ] Complete the [publication readiness plan](docs/publication-readiness.md)
- [x] Verify an Australian regulator source and add the 2020 approval to the timeline (2020 TGA decision summary and 2021 assessment report; conflicting October dates are documented)
- [x] Decide the byline: none (31 December 2026)
- [x] Take corrections through a public GitHub issue form instead of a mailbox (1 January 2027)
- [x] Choose a license: MIT for the code, all rights reserved for the writing and artwork (2 January 2027)
- [x] Connect melanotan1.com (Vercel production alias exists)
- [x] Verify production redirects, canonical URLs, headers and indexability (31 December 2026)
- [ ] Set `launched: true` to enforce final editorial sign-off. Published pages are indexable independently. The Atlas and other supporting pages use `/resources.xml`.

### Analytics at the edge

Keep Cloudflare Web Analytics automatic injection and Browser Insights disabled for this hostname. Check the served HTML for `data-cf-beacon` and `cloudflareinsights.com` after deployment. In a clean browser, reload a page and confirm one Vercel page-view POST. The build checks the static HTML before any proxy changes.

### Type

The local variable subsets in `public/fonts` derive from google/fonts OFL sources. Literata regular and italic use blobs `0a81b4984a4a4eb101e0ddc28babc85bb137efef` and `8690209cd1bb4d9be1c1a0e976ee2f740c94093b`. Archivo uses `cc64253d36665a5ca0d6719cdf1e32b3de453b51`. Retain both licences. Subset the variable TTFs with HarfBuzz using the ranges in global.css before WOFF2 compression. Check the actual alpha glyph in both Literata styles when updating.

## License

The code is under the MIT License. The writing and artwork are not: all rights are reserved, including for article text inside code files. The fonts and the photograph keep their own licenses. [LICENSE](LICENSE) has the details.
