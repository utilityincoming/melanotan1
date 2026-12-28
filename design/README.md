# Horizon · The Light Archive

An original editorial visual system for melanotan-1. Its premise is light as a subject of scientific history, not a promotional identity. The circular horizon and horizontal planes of shade evolve the previous window-blind metaphor; the chapter list continues to distinguish published chapters from works in progress. Nothing in the mark represents a clinical result or measured spectrum.

## Identity

| Role | Light | Dark |
| --- | --- | --- |
| Reading surface | `#F3F0E9` | `#1C1B21` |
| Reading ink | `#18181C` | `#F0EBE2` |
| Optical accent / links | `#655478` | `#C6B4DB` |
| Evidence accent | `#785B43` | `#D1B395` |
| Shade | `#25232D` | `#25232D` |

Archivo and Literata remain self-hosted. The favicon and header share the same compact Horizon SVG; the home plate is an original abstract optical illustration, explicitly labeled conceptual. The adjacent residue index is a diagram of positions, not an asserted molecular conformation. Its two highlighted positions are calculated from `src/data/sequences.ts`; the comparison link is rendered only if that chapter is published.

The published/draft states still come from the existing content collection. The site's launch flag, historical prose, references, canonical URLs, sitemap, structured data and disclosure of editorial independence are unchanged.

## Artwork

- `public/favicon.svg`: master small mark, 32 × 32 viewBox.
- `public/brand/horizon.svg`: original 600 × 454 optical plate, no external resources.
- `public/social.png`: 1200 × 630 Open Graph artwork.
- `design/social-card.html`: reproducible artwork source. After `npm ci`, serve the repository root on localhost, open this page in Chromium at a 1200 × 630 viewport with device scale factor 1, wait for local fonts, and capture the viewport as `public/social.png`. This design source and review images are **not** served by Astro.

## Review

- Existing editorial, link and output checks remain in CI; the output suite now also checks the Horizon asset, residue positions, header and social card dimensions.
- The new homepage image is approximately 1.5 KB; no new runtime dependency, font family, third-party origin, inline style or client script.
- The local before/after previews are generated from the Astro production builds, not mockups. Analytics is not available on the local static server; the production analytics configuration is unchanged.

See the review images in this directory.

## Molecular atlas

`/atlas/` is a permanent reference alongside the chapters. The sequence plate is reused from the existing chapter and driven by the checked sequence data. The position-4 side-chain formulas and position-7 Fischer projections are original explanatory chemistry diagrams; the latter depict free amino acids, not peptide conformations. The optical plate plots a 300–500 nm window on a linear axis with the 400–410 nm band reported in Langendonk et al. (2015); neither intensity, an action spectrum, nor a safety threshold is represented.

All plates link to verified entries in the existing bibliography, and the atlas fails to render if any of its sources becomes unverified. The page includes no new scripts, dependencies, product recommendations or asserted medical review. It inherits the existing site launch gate. Screenshots in `design/previews/` are local production-build renders, not published assets.
