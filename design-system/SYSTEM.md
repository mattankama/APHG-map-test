# Modern Light Design System

Modern Light is a quiet, enterprise web system built on a warm neutral ladder instead of a colour palette. Six close-spaced greys carry nearly every surface, one warm charcoal carries every action, and brand red appears only in the wordmark. Two display registers coexist: a very light sans on the corporate index, and a Georgia serif on product pages. The only chromatic moments are a 40×4 gold rule under the hero headline and the occasional full-width teal or forest band.

## Sources

- `uploads/DESIGN-oracle.md` — a written design-language analysis (tokens in YAML front matter plus prose on colour, type, layout, elevation, shape and components). It was the only input. No codebase, Figma file, screenshots, logo or font binaries were provided.
- The source describes a real enterprise brand's public website. This system adopts its visual grammar under the user-supplied name **Modern Light**; no third-party marks, wordmarks or proprietary fonts are included.

## Products / surfaces

1. **Website** (`ui_kits/website/`): marketing site in two templates. The *corporate index* uses light 300-weight sans display, 12px nav tiles and 15px content cards. *Product pages* use a Georgia headline, gold rule, dark sticky sub-nav and 8px product cards. Also covers pricing and contact.
2. **Console** (`ui_kits/console/`, illustrative): the source's `ex-*` example surfaces (sidebar row, data table, auth card, modal, empty state, toast) composed into an app shell. The source documents no real console, so this is a re-skin reference.

## Index

- `tokens.json`: every colour, spacing step, size, radius, font file and type style; `tokens.css` is compiled from it. Load `tokens.css`, then `components/bundle.css`
- `components/bundle.css`: the `--type-*` font shorthands, composite paddings, motion, the reset and the `.ml-*` type helpers
- `components/bundle.js`: the component bundle (needs React 18 and ReactDOM 18 loaded first); `components/index.d.ts`: its props
- `components/<Comp>/`: each component's `README.md` guidelines and live `preview.html`
- `fonts/`: the webfont files `tokens.json` declares (licences in `assets/fonts/`)
- `archived/styles.css`: entry point, `@import`s only
- `archived/tokens/`: `fonts.css`, `colors.css`, `typography.css`, `spacing.css`, `shape.css`, `base.css` (reset, link colours, `.ml-*` type helpers)
- `components/`: React primitives (see list below), one `@dsCard` per folder
- `guidelines/`: foundation specimen cards (Colors, Type, Spacing, Shape, Brand)
- `ui_kits/website/`, `ui_kits/console/`: click-through screens
- `thumbnail.html`: homepage tile
- `assets/notes/SKILL.from-standalone.md`: Agent Skill wrapper
- `assets/fonts/`: self-hosted OFL webfonts (Source Sans 3, Gelasio, JetBrains Mono) with licences. No logo or imagery was supplied (see Iconography)

## Components

Namespace: `window.ModernLightDesignSystem_704df2`

- **actions/**: Button, InlineLink
- **forms/**: TextInput
- **navigation/**: Wordmark, Masthead, SubNav, Footer
- **surfaces/**: Band, HeroBand, EyebrowRule
- **cards/**: ContentCard, StatPanel, ProductCard, NavTile, ChannelColumn
- **media/**: MediaFrame, PlayButton, Icon
- **patterns/** (the spec's illustrative `ex-*` surfaces): PricingTier, ProductSelector, CartSummary, SidebarRow, DataTable, AuthCard, Modal, EmptyState, Toast

Every family maps to a `components:` entry in the source. **Intentional additions:** `Icon` (wrapper so all glyphs come from one Lucide set) and `Wordmark` as a typeset name (the source's `logo-wordmark` refers to a real company logo, which we don't reproduce). The source's six section-band variants are one `Band` with a `tone` prop. The seven button variants are one `Button` with a `variant` prop.

## Content fundamentals

The source gives no copy guidelines. The guidance below is inferred from the register its layouts imply, and is used throughout the UI kits.

- **Voice:** plain and declarative, written as a vendor speaking to businesses. Addresses the reader as "you". Says "we" sparingly, mostly on contact and support. Never chatty.
- **Casing:** sentence case for headlines, buttons, nav and labels ("Contact sales", "Try it free", "What you can do"). No all-caps eyebrows, no tracked labels. The type system has zero letter-spacing and no small caps.
- **Headlines** state an outcome or a fact: "A managed database that patches, tunes and backs itself up". The serif makes them read as editorial, so keep them short and literal.
- **Buttons** are 2–3 word verbs: Get started, Contact sales, Try it free, Read the stories, Register. A primary is always paired with a secondary to its right.
- **Links** are descriptive and inline ("See recovery options"). Standalone links get a trailing arrow icon, not a "→" character.
- **Numbers** are concrete and sourced: "99.95% availability SLA", "$0.32 per OCPU hour". Use stats only where a stat panel calls for them.
- **No emoji** anywhere. No exclamation marks. No unicode glyphs used as icons.

## Visual foundations

- **Colour:** structure comes from the neutral ladder: `--canvas` #fff → `--canvas-soft` #fbf9f8 → `--canvas-tint` #f5f4f2 → `--canvas-warm` #f1efed → `--hairline` #e4e1dd → `--ink-deep` #211e1c. Moving a section one rung means "new region". Every action is `--primary` #312d2a. Text is warm `--ink` #161513, never pure black. Links are `--link` #006b8f. `--brand-mark` #c74634 is for the wordmark only. Chromatic colour (`--band-teal`, `--band-forest`) appears only as a full-width band, never on a control or card.
- **Type:** Source Sans 3 (substituting the proprietary sans) at 350/400 for body and 800 for headings, with almost nothing in between. Hierarchy is carried by weight more than size. Georgia 400 for product-page display (36/40/56). Source Sans 3 300 for corporate-index display (32/40). Headings use 1.2 line-height, body 1.4–1.5. Letter-spacing is 0 everywhere. The two display registers never mix on one page.
- **Spacing:** 10, 12, 16, 18, 20, 24, 32, 48, 72. Every full-width section is padded `48px 0`. Grid gap 32px, product-card interior 24px, index-card interior 32px, buttons `10px 16px`, inputs `12px 18px`, heading bottom margin 18px. Containers are 1744px outer and 1600px content, with a 72px gutter.
- **Backgrounds:** flat fills only. No gradients in chrome, and no full-bleed photography by default. Hero bands may carry a very low-contrast topographic or swirl pattern a point or two off the fill. No pattern assets were supplied, so none are included. Some hero bands end on an angled diagonal (`HeroBand diagonal`).
- **Elevation:** **no shadows, ever**, including on modals, toasts and the sticky sub-nav. Depth comes from position on the ladder: a white card on a warm band reads as raised. Same-rung surfaces are separated by a 1px `--hairline`.
- **Borders:** 1px hairline on tiles, disabled controls, modals, toasts and tables. 1px `--field-border` (one step darker) on inputs. 2px `--divider` between channel columns and cart rows.
- **Radii:** each step belongs to one family. 0 for bands and chrome, 4 for buttons, 6 for fields, 8 for product cards and media, 12 for index nav tiles, 15 for index content cards (deliberately not 16), full for the play control only. Don't mix 8 and 15 on one page.
- **Cards:** white or warm fill, no shadow, no border unless sharing a rung, no coloured left-border accents.
- **Ornament:** one 40×4 `--accent-gold` rule under the hero headline per page. The 67×5 `--accent-gold-soft` bar marks the active item in the dark sub-nav.
- **Hover:** primary darkens to `--primary-pressed`. Secondary and tertiary gain or deepen an 8–14% ink wash. Links underline on hover. Tiles darken their border. **Press:** primary shows `--primary-pressed`, with no scale or shrink.
- **Focus:** 2px `--focus` #227e9e outline, offset 2px, identical on light and dark. Fields swap their border to focus teal.
- **Motion:** minimal. 120ms colour transitions on hover. No bounces, no entrance animations.
- **Transparency and blur:** only ink washes on tertiary buttons and a 40% ink scrim behind modals. No backdrop blur.
- **Imagery:** warm, natural, photographic. Square-cornered when full-band, 8px in product cards, 15px in index cards. Video thumbnails get the 40px circular ink play button. All imagery in this system is placeholder frames.
- **Layout:** masthead 85px, sub-nav 64px (sticky, scrolls horizontally rather than wrapping), footer 105px with ink-coloured 12px links. Grids step 4 → 3 → 2 → 1 across breakpoints 450/600/770/974/1344/1744.

## Iconography

- The source mentions hamburger, search, utility, social, play and "thin outline" channel icons, but ships no icon assets.
- **Substitution:** [Lucide](https://lucide.dev) (outline, 2px stroke, rounded joins), loaded from CDN `lucide-static@0.454.0` through the `Icon` component. It uses a CSS mask so icons inherit `currentColor`. **Flagged:** swap in the real set if you have one.
- Sizes: 24 in the masthead, 20 inline, 16 in buttons and links, 36 for channel and empty-state icons.
- Icons are ink, on-primary or error only. No filled icons, no emoji, no unicode icon characters.
- **Logo:** none was provided, so none was drawn. The brand name is set in Source Sans 3 800, 24px, `--brand-mark` (`Wordmark`).

## Fonts

All font files are self-hosted from `assets/fonts/`, are SIL OFL 1.1 licensed, and are declared in `tokens/fonts.css`.

- **Source Sans 3** v3.052 (Adobe, variable, wght 200–900, upright + italic) substitutes the source's proprietary sans, covering every weight it uses, including 350 and 800. It is warmer than Inter, and its Reserved Font Name "Source" means any subset or modified copy must be renamed. The original is a bespoke corporate typeface with no licence available for general or web use, so it is deliberately not included.
- **Georgia** is used when installed (it's proprietary and can't be self-hosted without a paid web licence). Otherwise **Gelasio** Regular v1.008 loads in its place. It is metric-compatible, so text doesn't reflow.
- **JetBrains Mono** v2.305 (400, 600) substitutes Consolas, which is likewise proprietary. Installed Consolas still wins in the stack. It is used for code only.
- Inter (variable 100–900) was the earlier stand-in and remains a valid, more neutral swap.
