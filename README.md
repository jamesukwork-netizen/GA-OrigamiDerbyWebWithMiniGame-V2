# ORIGAMI おりがみ — Derby Japanese Restaurant Website & Mini-Game

A lightweight, framework-free responsive showcase website for **Origami Japanese Cuisine & Shop** (26–28 Green Lane, Derby DE1 1RP, UK), built with pure **HTML5, CSS3, and Vanilla JavaScript**.

## Highlights
- **Zero Frameworks / Zero Dependencies**: Pure HTML5, CSS3, and Vanilla ES6 JS (~3.8 MB total including all imagery).
- **Mid-to-Upscale Japanese Aesthetic**: Visual design inspired directly by Origami Derby's charcoal fluted walls, charred timber, honey-oak furniture, linen *noren*, and red lacquerware.
- **Trilingual Switcher (`EN` · `繁中` · `日本語`)**: Instant live language switching across all sections, menu items, opening hours, lightbox details, and mini-game, saved in `localStorage`.
- **Informational Menu (No Prices / No Ordering)**: Complete categorized *Oshinagaki* menu with dietary badges and photography previews.
- **Interactive Mini-Game — *Origami Tasting Challenge***: 5-round *Karuta*-style illustrated food-matching game with 8 isolated transparent cartoon dish cutouts, pure CSS origami confetti animations, and Web Audio API Japanese pentatonic sound effects (0 KB external audio).
- **Responsive & Cross-Browser**: Verified across Desktop, iPad/Tablet, and Mobile (iPhone/Android) with zero horizontal overflow.

## Structure
- `index.html` — Semantic HTML5 page, inline Origami SVG crest & favicon
- `css/styles.css` — Responsive styles, animations, dark/washi surface system & Karuta mini-game UI
- `js/i18n.js` — Complete English, Traditional Chinese, and Japanese dictionary
- `js/game.js` — 5-round tasting challenge logic & Web Audio API sound synthesizer
- `js/main.js` — Language switcher, scroll reveals, dish lightbox, menu tabs & live Derby UK opening status
- `assets/images/` — 15 curated & color-graded reference photos (`assets/images/game/` holds 8 cartoon cutout PNGs)
- `PHOTO_CREDITS_AND_EDITS.md` — Detailed photo source attribution and edit log

## Preview Locally
Open `index.html` directly in any modern browser, or serve statically with any lightweight HTTP server.
