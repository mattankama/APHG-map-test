# Modern Light Design System, as used in this app

Start here before changing how anything looks. This folder holds the design
system the whole site is built on. The site must keep following it.

## What is in this folder

| File | What it is | Edit it? |
|---|---|---|
| `README.md` | How this app uses the system (this file) | Yes |
| `tokens.css` | Every color, size, radius, font and text style as CSS variables. **Loaded by `index.html`** | No, vendored |
| `base.css` | `--type-*` font shorthands, motion, `.ml-*` text classes, resets. **Loaded by `index.html`** | No, vendored |
| `fonts/` | Source Sans 3, Gelasio, JetBrains Mono, with their licenses. **Loaded by `tokens.css`** | No, vendored |
| `SYSTEM.md` | The system's own guide: principles, color, type, layout, voice | No, vendored |
| `components/*.md` | When and how to use each of the 27 components | No, vendored |
| `components/*.jsx`, `props.d.ts` | Their React source and props, as the reference for exact styling | No, vendored |
| `tokens.json` | The tokens as data, with a description of each | No, vendored |

"Vendored" means an exact copy of version `1792627337-ce5e` of
<https://claude.ai/artifact/Lxs8GLYtV3LFuxnfr8cTQr>. To update, replace these
files with the new version's, change the version here, then run
`node test_design.js` and look at all four screens. `base.css` is that
artifact's `components/bundle.css`, and `SYSTEM.md` is its `README.md`.

`SYSTEM.md` describes the artifact's own layout, so some paths in it (such as
`ui_kits/` or `bundle.js`) are not here.

The app has no React and no build step. The `.jsx` files are never loaded:
read them for values, then write plain HTML and CSS.

## How to change the look of something

1. Look for the component in `components/`. Match its padding, radius, border
   and states.
2. Write the CSS in `../style.css` using variables from `tokens.css` and
   `--type-*` from `base.css`.
3. Need a color or text style the system doesn't have? Add a named variable to
   the `:root` block at the top of `../style.css`, with a comment saying why.
   Raw colors are not allowed anywhere else.
4. Run `node test_design.js`.

## What this app uses from the system

| On screen | System component | In `style.css` |
|---|---|---|
| Try again, Take the whole quiz, Start, Next, Check answer | Button, primary | `.button.primary` |
| Practice what you missed, Choose another quiz, answer choices | Button, secondary | `.button.secondary`, `.choice` |
| Answer choices when several can be right | Button, secondary, with a checkbox icon and a 14% ink wash when selected | `.choice[aria-pressed]` |
| Checkbox that leaves out small countries | None. The browser's own, 20px, in the primary color, with body text beside it and a muted line below | `#small` |
| Gold line under a headline | EyebrowRule | `.gold-rule` |
| Dark bar during a quiz, its gold progress line | SubNav, dark | `#bar`, `#progress` |
| Rows on the home screen | SidebarRow | `.row` |
| GitHub link at the bottom of the home screen | Footer, only its row of icons | `#home footer` |
| Caption, legend and hint on the map | Toast (white, 1px border, 8px corners) | `#caption`, `#legend`, `#hint` |
| Headlines | `.ml-display-serif-lg`, `-xl` | |
| Section headings | `.ml-heading-md` | |

Icons are Lucide outlines (24px box, 2px stroke), copied inline.

## Rules

From the system:

- No shadows, gradients, emoji or decorative color. Borders are 1px.
- Corners are 0 on full-width bands, 4px on buttons, 8px on plates and rows.
- Sentence case everywhere. No all caps, no letter-spacing.
- Serif at regular weight for headlines only. Source Sans 3 for the rest.
- One gold rule per screen, under its headline.
- Every control shows the 2px focus outline for keyboard users.
- Controls change in 120ms. Nothing moves unless the person did something, and
  the map's 550ms flights are skipped for people who ask for reduced motion.

This app's own:

- **The map is the picture.** Every screen shows the same map. Don't add
  illustrations, icons for categories, or cards around it.
- **Color belongs to the map.** The system keeps color off controls. Here color
  is data (zones, development levels, crops) or the state of an answer, and
  it is never the only signal: a wrong answer also gets a cross and words. Areas that
  were right or wrong differ in lightness, for color-blind students. `node test_design.js`
  measures that.
- **An ink outline marks the area in question**: a zone, a desert after a miss, or the
  country or state of a multiple-choice question, before and after it's answered. Gold
  alone isn't enough there, because corn states are gold too.
- **No product name or logo.** The headline says what the page is for. The
  system's Wordmark component is not used. The browser tab has an icon,
  `favicon.svg`, but it stays off the page.
- **A small hollow ring is a country too small to see**, or D.C. It fills in green,
  gold or red with the answer. Don't use hollow rings for anything else.
- **Three waterlines follow every coast**, like an engraved atlas. Computers and
  browsers that draw slowly get only the one nearest the coast. See "Drawing
  speed" in `../CLAUDE.md`.
- **Water names are in italic serif**, places in sans, as atlases do it.
- **The home map names everything a quiz asks about.** A name too wide for its
  state goes in the ocean or Canada, with a thin ink line to the state
  (`.line.leader`). Don't use those lines for anything else.
- **Draw places in their real shape**, never as a rectangle or a rough zigzag. See
  "Place outlines" in `../CLAUDE.md`.
- **Buttons say what happens next**: "Next city", not "Continue".
- **On a phone held sideways, the map comes first.** In windows at most 480px high the
  question is in 18px serif, the choices are in one row, and the feedback takes their
  place. Buttons keep their touch size there: at least 44px each way.
- Climate and agriculture colors come from the class PDF, through `zones.js`.
  Don't restyle them: matching the handout is the point.

## Colors the map adds

These live in the `:root` block of `style.css`.

| Variable | Used for |
|---|---|
| `--map-sea`, `--map-land`, `--map-coast`, `--map-border` | The base map |
| `--map-waterline`, `--map-graticule` | Lines around coasts, latitude and longitude |
| `--map-target` | What a question is about, or the right answer after a miss |
| `--map-correct`, `--map-wrong` | Dots, lines and marks once answered |
| `--map-correct-area`, `--map-wrong-area` | The same for whole countries, states and deserts |
| `--hdi-1` to `--hdi-4` | Very high, high, medium, low development |
| `--crop-corn`, `--crop-wheat`, `--crop-both` | US crops |
| `--region-gold`, `-rose`, `-brown`, `-sage`, `-violet` | World regions on the home map. Neighboring regions never share one. Sage also marks the Sahel and Siberia, which aren't deserts |
| `--region-gold-dark`, `-rose-dark`, `-violet-dark` | Countries in two regions |

`map.js` reads the base map colors from these variables when it starts, so a
change in `style.css` reaches the canvas too.
