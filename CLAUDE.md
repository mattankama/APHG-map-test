# Map test practice (mapstudy)

A Seterra-style map quiz built to drill two specific documents:

- the **AP Human Geography 1st Semester Map Test Study Guide**, and
- the **AP Human Geography Spring Semester Map Test Study Guide**, which
  covers everything on the first one plus climates, agriculture, US crops,
  cities, pilgrimage sites and chokepoints.

Every quiz category corresponds to a section of a guide, and the guides are
the spec: if a change would make the app diverge from them, that's a bug.
Names and notes are copied from the guides word for word.

The app has no product name. Don't add one, or a logo.

**Before changing anything visual, read `design-system/README.md`.** The
site follows the Modern Light Design System, which is copied into that folder.

## Running it

```bash
python3 serve.py 5050        # http://localhost:5050
```

Use `serve.py`, not `python3 -m http.server`. It sends no-cache headers;
without them the browser holds onto `data.js`/`app.js` and edits to the
quiz data silently appear to do nothing.

Note: ports 5001–5003 are usually taken by the unrelated `rattlesnake`
project. Check `lsof -i:<port> -P -n | grep LISTEN` — a server bound to
`127.0.0.1:<port>` wins over one bound to `*:<port>`, so a stale listener
can shadow yours and serve the wrong site with no obvious error.

```bash
node test_geometry.js        # asserts real-world points score correctly
node test_design.js          # asserts the styles follow the design system
```

Run both after any change.

## Layout

No build step, no framework, no package.json. Plain scripts, loaded in this
order by `index.html`:

- `outlines.js`: the real shapes of deserts, seas, lakes, oceans and rivers.
  **Generated, don't edit.** See "Place outlines" below.
- `data.js`: every quiz item except the US states (from `us-atlas`) and the
  zones. This is where accuracy lives. `CATEGORIES` lists
  the quizzes, and the comment above it explains each field.
- `countries.js`: which country a shape on the map counts as (`countryOf()`), and its
  full name. Goes by the lists in `data.js`. No DOM.
- `zones.js`: climate and agriculture zones. **Generated, don't edit.** See
  "Zone maps" below.
- `geometry.js`: distances to places and their outlines, as pure functions. No DOM.
- `judge.js`: "is this click right?" for every kind of quiz. `judgeClick()` takes the
  quiz, the question and what the map says was clicked, and returns a verdict, a hint
  or nothing. The comment at the top explains them. No DOM and no map, so `test_geometry.js`
  can run it. Measuring with `geometry.js` belongs here or in `map.js`.
- `map.js`: `MapView`, the one map that all four screens share. A canvas for
  land and color, an SVG on top for dots, lines and labels. Knows nothing
  about quizzes. `modes.js` and `app.js` say what it shows with one call,
  `MapView.show()`, which puts the parts in the right order; the comment above it lists
  them. A click comes back as one object, which the comment above `describe()` explains.
  The map can be dragged and zoomed on every screen; on the home screen and menus that
  is all it does (`explore` in `setInteractive()`), and in one column it stays still
  outside a quiz so that dragging scrolls.
  See "Drawing speed" below before changing how it draws.
- `modes.js`: `MODES`, which has everything that is particular to a kind of quiz: its
  questions, how it shows the answers, and its home map, menu, study key and results.
  The comment above it explains each field. Also `QUIZZES`, every quiz by id. It uses
  the DOM, d3, `MapView` and `app.js` only inside functions, so that
  `test_geometry.js` can load it.
- `app.js`: screens, quiz flow, best scores, the checkbox for small countries. The same
  for every kind of quiz: whatever differs belongs in `MODES`, not in a check of a
  quiz's `type` or `id` here. Go through its `store` for anything the browser should
  remember, never straight to localStorage, which throws an error if site data is
  blocked. `store` then keeps things until the page is closed.
- `style.css`: this app's styles, on top of `design-system/`.

The address picks the screen: `#climate` is a menu, `#megacities` starts a
quiz, and no hash is the home screen. Quiz ids are also the keys best scores are saved under
(`mapstudy_best_<id>` in localStorage), so **never rename an id**. The HDI menu is
`#development` because its quiz has always been `hdi`.

The page itself never scrolls. `#app` fills the window, and what doesn't fit
scrolls inside `#panel`, or in all of `#app` at 860px and narrower, where the
layout is one column.

During a quiz the feedback and the choices are in `#dock`, which lies on top of the
map. `measureDock()` in `app.js` says how much it covers. **Measure it again
whenever its height changes, and before moving the map**, or the map is fitted into
the wrong space. `begin()` does so before a quiz's first view, `ask()` before it
goes back to the view from before a miss, and `onResize()` when a phone is turned. A
phone held sideways (the last rule in `style.css`) has no room for both, so there
the feedback replaces the choices, and says which one they picked
(`#feedback-chose`).

**The second tap of a double-tap must not press what the first one brought up**, such as
Next where the choices were, or a quiz on the home screen where Quit was. Call
`controlsMoved()` in `app.js` wherever controls appear or move. For 0.4 s after that, every
button, link and label ignores the mouse and fingers, but not keys. That includes those that
haven't moved, such as Quit after a miss. The map and the choices have the same rule, in
`onMapClick()` and `pick()`. A key held down counts once (`onKey()`).

Map data is fetched at runtime from CDN: `world-atlas@2/countries-50m`
(countries, keyed by ISO 3166-1 numeric) and `us-atlas@3/states-10m`
(states, filtered down to 50 + DC + Puerto Rico). The 50m file lacks Tuvalu,
which `MAP_ADDITIONS` in `data.js` supplies, and has territories the quizzes
don't list, such as Guam. Clicking one of those shows a hint and doesn't count
as an answer.

The Oceania quiz uses the same map centered on 160°E (`map: "pacific"`), so
that Samoa and Tonga aren't on the opposite edge from Fiji.

## Leaving out small countries

The All countries and Development (HDI) menus share a checkbox, "Include small island
countries and city-states". It is checked by default, because the guide asks for every
country. Unchecked, both quizzes leave out the 35 `SMALL_COUNTRIES` in `data.js`: 165
countries instead of 200, and 159 with an HDI instead of 191. The user chose that list,
so ask before changing it. World regions and the city quizzes ignore the setting.

Only `app.js` knows about the checkbox. `leftOutOf()` turns it into a list of the
countries to leave out, `leftOut`, which is empty for quizzes that ignore the setting.
In `modes.js`, `countriesAsked(cat, leftOut)` is the one place to get a quiz's
countries: questions, counts, rings and study maps all use it. A kind of quiz has the
checkbox if it has `countries` in `MODES`.
A click on a country that was left out gets a hint and isn't scored.

The setting is saved as `mapstudy_small_countries` (`yes` or `no`). `scoreId()` gives a
shortened quiz its own best score, under `<id>_no_small`. South America has no small
countries, so it keeps one.

## Practicing what was missed

The results offer "Practice the 12 you missed", which asks only those again. It can be
repeated with what is still missed. In `app.js`, `quiz.items` is what is asked and
`quiz.all` is every item of the quiz. In a whole quiz they are the same list.

- **Anything that isn't a question goes by `quiz.all`**: judging a click, which has to
  know the other places, and what is on the map from the start. With only the missed
  cities as dots, the map would give the answers away.
- Practice never saves a best score, and its results don't show one.
- A kind of quiz whose questions depend on each other has `noPractice` in `MODES`, and
  gets no button. Only `crop` does.
- The address stays the quiz's own, so a reload starts the whole quiz. The user
  doesn't want progress kept.

The results buttons come before the list of misses, because the user wants them in
sight however long the list is.

## Home screen maps

Pointing at a quiz on the home screen shows a map of it (`previewOnHome()` in `app.js`,
which draws the `overview()` of its kind in `modes.js`). **Everything the quiz asks
about has to be marked and named there**, with these exceptions: climate, agriculture,
US crops and HDI have a key once opened. When adding an item, check that its name
shows. In `data.js`:

- `outline` on each of the `deserts`: what gets highlighted. See "Place outlines".
- `inland` on a body of water the base map doesn't draw. It gets a dot.
- `REGION_LOOKS`: a color and a place for the name, `[lng, lat]`, for each of the
  `WORLD_REGIONS`. A country in two regions is darker, and the caption says so.
- `STATE_SPOTS`: where a small state's name goes, `[lng, lat]`, while the state is
  too narrow for it. The label takes it as `aside`, with the state as `inside`, and
  `MapView` moves the name in or out as the map is zoomed.
- `showAll` on a category, or a `view` of `null`: the map starts with everything in
  sight, above the caption.

Names that would overlap are left out until there's room, and the first ones listed
win. All 52 state names fit in a 1366×768 window. That depends on the order they
are listed in (north to south) and on `STATE_SPOTS`, so check after changing either.

## Names on answers

After an answer, the name of a country, state or desert must not hide it. `labelArea()`
and `showDesert()` give the label `around`, and `spotsAround()` in `map.js` puts it on the
place only if that hides less than a third of it at that scale (`MOST_HIDDEN`). Otherwise
it goes just outside the edge, at sea if it can. During a question it may also go on a
neighbor, because the place it names stands out: it's gold, or in the multiple-choice
quizzes it has an outline. On the results map nothing does, so there the name of a country
or state is on its own place or at sea, or left out. A desert's can still go beside it.

Finding a spot takes a while, and the results can have 200 names. So while the map moves,
those only keep up with the edge of their place, or disappear when another name gets in
their way (`adjustLabels()`). They get new spots once it's still (`arrangeLabels()`).

Names keep clear of the dock and the zoom buttons in a quiz too: `showScreen()` sets the
zoom buttons as the obstacles, and the other screens then set their own.

## Drawing speed

The map has to move smoothly in Firefox on a 4K screen and on a school
Chromebook, and neither can redraw it every frame. In `map.js`:

- **Levels of detail.** Coasts, borders, zones and the ink outline of a country or
  state are simplified for each power of two of the scale (`levelFor()`,
  `detailed()`). Levels are made when first needed, or in idle time
  (`doChores()`), and never while the map moves: until the right one is ready, the
  closest there is has to do. Clicks and scoring use the full outlines in
  `shape(f)`, not these.
- **Only what's near the stage is stroked** (`lineSet()`).
- **`slow`** turns on when drawing takes too long, frames come late, or the
  computer has 4 GB of memory or less, and stays on until the page is reloaded.
  A flight's destination is then drawn before it takes off, and the canvas glides
  there over the *backdrop*, a second, softer canvas with the whole map. Drags and
  wheel zooms slide both canvases and sharpen the map when they pause. The slow
  part of a drawing, the sea with its waterlines, is made in steps and kept, so
  an answer that doesn't move the map only redraws the land.
  It also draws one waterline instead of three, which take most of the time. That
  goes for a slow browser on a fast computer too, such as Firefox on a 4K screen.

Fast computers never reach the `slow` code, so test it on purpose: in Chrome,
make `navigator.deviceMemory` return 4 before the page loads. Never call
`getImageData` on the map's canvases, because it can switch Chrome to slow
software drawing for good. In Chrome the time a drawing takes can't be measured
from script (another process does it later); late frames are the only sign.

## Quiz types

`type` on a category in `CATEGORIES`:

| type | question | right when |
|---|---|---|
| `point` | Click the Nile River | depends on the item, see "Quiz item geometry", or within 10 px if no other place in the quiz is nearer |
| `waterway` | Click the Suez Canal | the same as `point`. Every chokepoint is a `path` |
| `city` | Click Lagos, Nigeria | the dot nearest the click is that city. Where dots overlap, a wrong one isn't scored, see below |
| `zone` | Click the arid zone | the zone occurs within 150 km of the click |
| `zone-choice` | Which climate region is this? | multiple choice, wrong options from the same group first |
| `crop` | Click a top corn state | any top state not found yet |
| `crop-choice` | What is Iowa a top state for? | all of its crops are selected and nothing else |
| `country`, `state` | Click Chad | that country or state, or its ring if it has one |
| `region` | Click any country in South Asia | any member. For Oceania, its waters too |
| `hdi` | What is the HDI level of Chad? | multiple choice |

To add a type:

1. Add an entry to `MODES` in `modes.js`. The comment above it says which fields every
   type needs, and which are only for types that a category has, and not just its subs.
2. If it's answered by clicking the map, add a case to `judgeClick()` in `judge.js`.
3. Use it as the `type` of a category or sub in `data.js`.

`app.js` needs no change. `test_geometry.js` checks that nothing is missing.

The rules for clicks are in `judge.js`, one function for each type, except that
`judgePlace()` does both `point` and `waterway`. A click that can't be an answer (open
ocean in a country quiz, far from every dot in a city quiz) returns a `hint` and is not
scored. `onMapClick()` in `app.js` ignores clicks in the first 400 ms of a question: they
are the end of a double-click, or were meant for the last one.

The 10 px are there because 150 km is only 2 px on a phone. Oceans and reference lines
(`hline` and `vline`) don't get them, because they are easy to hit.

A wrong click on a place is named after the nearest one it could count for, by
`distanceToPlace()`, which is 0 inside an outline. If the question was a reference line,
another one of those comes before an ocean. If it wasn't, none is ever named.

Oceania's waters count because most of it is atolls too small to see. They leave out the
seas between the islands of Southeast Asia. See `isInOceaniasWaters()`.

The sea is painted past the curved edges of the globe. A click out there is ignored,
except within 10 px of the edge, where it counts as the nearest place on it: the Date
Line runs along both edges. A ring or a city's dot that reaches out there can still be
clicked. `describe()` in `map.js` works this out as `offGlobe`, and `judgeClick()`
ignores the click.

### Too small to see, or too close together

About 35 countries are under 1.2° across, some of them a fraction of a pixel.
In the country quizzes each gets a ring (a dot with a `feature`, in `map.js`),
which goes away once the map is close enough to show the country itself. In the US states
quiz D.C. has one too, because it is only a few pixels wide.
In `map.js`, `ringAt()` decides when a click means the ring and not the land under
it, and `isCrowded()` whether it could mean several countries or states. They reach
`judge.js` as `ring` and `crowded` on the click. A crowded one makes the map zoom in and
ask again, without scoring it, unless it's right on the country or state asked for.
`dotsCrowded` does the same for cities whose dots overlap.

## Quiz item geometry

Items in a `point` category have their own `type`. When adding items, pick the
one that matches the feature's real shape:

| type | answer accepted when | use for |
|---|---|---|
| `point` (default) | within `radius` km of `lat`/`lng` | compact features |
| `path` | within `tolerance` km of any segment of `points` or `branches`, or in `outline` if it has one | **rivers, mountain ranges** |
| `area` | in `outline` or within 150 km of it, or inside `bounds` if it has them | seas, lakes, deserts, broad regions |
| `ocean` | the same, **and** on water | the 4 oceans |
| `hline` / `vline` | within 8° lat / 10° lng | Equator, Tropics, Prime Meridian, Date Line |

`points` is `[[lat, lng], ...]` — **latitude first**, the opposite of
GeoJSON. Distance comes from `distanceToPath()`, which measures to the
nearest point on each *segment* in a local equirectangular frame.

Linear features must use `path`, not `point`. A river or long range is
thousands of km long and every point along it is an equally correct
answer — the Nile as a single 450 km circle rejected Cairo and Khartoum,
and the 7,000 km Andes as one circle rejected everything outside Bolivia.

`branches` is a list of more lines like `points`, which are drawn and count as well: the
Marañón for the Amazon, and the Parry Channel for the Northwest Passage. A river's branch
ends on the main line, and a strait's touches it at both ends. The name goes beside the
middle one of `points`, so after changing those, check on screen that it's still clear of
every line.

Real shapes, not rectangles or a few hand-placed points: see "Place outlines".

The Tigris and Euphrates run ~100 km apart through Iraq, so they have a tight
tolerance, or each would swallow the other. `test_geometry.js` guards this.

Chokepoints are `path`s too. The Dover Strait is the narrow end of the English
Channel, so the Channel accepts a click at Dover but the Dover Strait rejects
the rest of the Channel. The Channel also has the wider tolerance, so when the map is
zoomed in, a wrong click just out of Dover's reach, such as on Abbeville, is named after
the Channel. `test_geometry.js` guards both.

## Place outlines

**Never stand in for a place with a rectangle, or for a river with a handful of
points.** Both were tried. They looked wrong on the home map: the Sahara had square
corners, and the Nile had no bend in Sudan. They also scored wrong: Ankara counted as
the Mediterranean, the Atlantic off Florida as the Pacific, and the upper Congo as a
miss. Use the place's real shape, for drawing and for scoring.

The user wants the deserts quiz to show the whole desert, right or wrong, and never a dot.
`showDesert()` in `modes.js` paints it: gold with an outline right after a miss, and then
in the answer's color for the rest of the quiz and on the results map. That goes for
Siberia and the Sahel too. Its legend is the one for areas, which is why `legend` in
`MODES` can be a function. The red cross where they clicked is still there after a miss.
Missed seas are still dots.

`outlines.js` has them: `OUTLINES` (lists of rings) and `COURSES` (rivers, source to
mouth, with the Marañón ending where it joins the Amazon), all `[lat, lng]`. `data.js`
points to them, as in `outline: OUTLINES["Gobi"]`. `tools/trace_places.py` writes the
file, and its docstring has the commands. **To add a place or fix one, change that script
and run it again.** It needs nothing but Python.

The source is Natural Earth 1:10m, which is public domain. It isn't always right, so
check a new shape against real towns inside and outside it, and add those to
`test_geometry.js`. Where it was wrong:

- **Sahara and Sahel.** Its Sahara reaches South Sudan, and its Sahel leaves out
  Niamey. The line between them, and the Sahel's southern edge as far as Chad, come
  from the class climate map (arid and semiarid). The Sahel's last stretch, from the
  Blue Nile to the Red Sea, was drawn by eye.
- **Kalahari.** Its arm into Angola is cut off.
- **Siberia** isn't from Natural Earth. Its outline is in `data.js`, and follows the
  Urals and Russia's border, cut off at 50°N.

How scoring uses them:

- `OUTLINE_SLACK_KM` (150) forgives a click just past an edge.
- Deserts also keep a rectangle, `bounds`, that counts. They fade out gradually, and
  maps disagree about where they end, so the quiz is lenient there on purpose. Don't
  add `bounds` to water, whose edges are real.
- An ocean includes the seas that open onto it, but not the enclosed ones
  (Mediterranean, Black, Baltic, Red, Persian Gulf). A sea that atlases give to
  different oceans counts for both. The lists are at the top of the script.
- Natural Earth has a Southern Ocean south of 60.5°S, but the quiz has four oceans. So
  the Pacific, Atlantic and Indian Oceans go on to the pole, split at the meridians of
  Cape Horn, Cape Agulhas and Tasmania, as the International Hydrographic Organization
  does.
- Mountain ranges are lines with a tolerance, which covers them to within about 1%.
  The Andes and the Atlas are wider in places, so they have an `outline` as well.
- Chokepoints are lines placed by hand. The Northwest Passage is the long one. Its points
  keep to mid-channel, clear of the islands as the map draws them.

## Zone maps

`zones.js` is traced from the maps in the class PDF, because that is what the
test is graded against. Other climate datasets draw the lines elsewhere. It is
written by `tools/trace_zones.py`; its docstring says how to run it. Where the
PDF's image was too blurry to read automatically, the outline was read by eye
and is listed in `CORRECTIONS` in that script. Fix a wrong zone there and run
it again.

For each map there is a half-degree grid, used for scoring, and outlines, used
for drawing. The tracing is good to about a degree, which is why scoring
allows 150 km.

## Data accuracy rules

Cite a source in a comment for anything checkable, and prefer the source
a student would actually be graded against.

- **HDI tiers** (`HDI_TIERS`) — UNDP Human Development Report 2026
  (data year 2025), Statistical Annex, Table 1. Thresholds: Very High
  ≥0.800, High 0.700–0.799, Medium 0.550–0.699, Low <0.550. Lists are
  ordered by descending HDI. Borderline countries move tiers between report
  years, so re-check against the source rather than from memory. Covers the
  191 countries in `COUNTRY_NAMES` that UNDP ranks. The comment above it says
  who is left out and why.
- **Countries** (`COUNTRY_NAMES`) — the guide says "All Countries - yes, all
  of them": the 193 UN members, Vatican City, Taiwan and Kosovo, plus four
  large territories. 200 in all. The State of Palestine is left out, and the
  West Bank and Gaza are drawn and scored as part of Israel (`COUNTRY_PARTS` in
  `data.js`), because the user chose that. UN M49, UNDP and Natural Earth differ, so don't
  "correct" it from them, and ask before changing it.
- **Continents** (`CONTINENT_COUNTRIES`) — UN M49. Every mapped country
  must appear in exactly one continent.
- **Regions** (`WORLD_REGIONS`) — the 15 regions named in the guide.
  Regions *may* overlap and several do by design (Ukraine is both Eastern
  Europe and Former USSR; Kashmir is claimed by India, Pakistan and
  China). The region quiz asks for any one member country, so overlap is
  harmless and usually more correct than forcing a single label.
  Russia is in both Eastern Europe and Former USSR because the user chose that, so ask
  before changing it. The same goes for Anglo-America, which is every English-speaking
  country in the Americas, and not only the United States and Canada.
  Where a term has a strict and a common reading, the app follows the
  reading an AP HuG teacher would mark right, and says so in a comment
  (e.g. Scandinavia includes Finland and Iceland).
- **US crops** (`US_CROPS`): USDA NASS state production for 2025. The wheat lists
  together are exactly the national top 10 for all wheat. 2026 is not used
  because drought distorted it.
- **Shapes of physical places** (`outlines.js`): Natural Earth 1:10m is the approved
  reference for deserts, seas, lakes, oceans, rivers and mountain ranges. Where it
  disagrees with the class materials, the class materials win. See "Place outlines"
  for how to use it and where it is wrong.
- **City and chokepoint coordinates**: each city was checked to lie in the
  country or state its name gives.

After touching `data.js`, run `node test_geometry.js`, and sanity-check
counts in the browser console: `Object.values(HDI_TIERS).flat().length`
should be 191, and `Object.values(CONTINENT_COUNTRIES).flat().length`
should equal `Object.keys(COUNTRY_NAMES).length` (200). The home screen's
HDI count is computed from `HDI_TIERS` itself, so it can't catch a mistake
there.
