# Social cover sources

The nine panels in chapters.png are original AI-generated editorial illustrations. They do not document actual patients, products, experiments or locations. The chapterArt mapping supplies subjects and tile positions. The site-wide card retains Mika Wegelius’s photograph.

Sharp uses build-only TrueType files here so Pango can load the faces independently of the browser WOFF2 subsets. These unmodified variable fonts and their accompanying SIL Open Font Licenses come from Google Fonts.

- [Literata](https://github.com/google/fonts/tree/main/ofl/literata) — Literata[opsz,wght].ttf, blob 0a81b4984a4a4eb101e0ddc28babc85bb137efef
- [Archivo](https://github.com/google/fonts/tree/main/ofl/archivo) — Archivo[wdth,wght].ttf, blob cc64253d36665a5ca0d6719cdf1e32b3de453b51

Run npm run build and npm run test:output with Node 24. The font check compares the rendered text to a deliberately missing face. Source fonts and the full sheet stay outside public/.
