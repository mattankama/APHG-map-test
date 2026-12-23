/* ============================================================
   modes.js — the kinds of quiz, and every quiz by id

   MODES says everything there is to say about each kind: what it asks, how it
   shows the answers, and what it looks like on the home screen, its menu and the
   results. judge.js says whether a click is right. app.js runs them all the same
   way, so a new kind is one more entry here, and a case in judge.js if it's
   answered by clicking the map.

   app.js loads after this and calls it. A few things in here come from there:
   `quiz`, nothing(), startView() and $(). Like the page, d3 and MapView, they are
   only used inside functions, so that test_geometry.js can load this file.
   ============================================================ */

const color = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();

// ------------------------------------------------------------
// Colors with a meaning, for legends and study keys
//
// A swatch is { name, color, dot }. `color` is the name of a color in style.css, or
// one that starts with "#", as the zones have. `dot` makes the swatch round. It can
// have other fields too.
// ------------------------------------------------------------
const HDI_LEVELS = [
  { tier: "Very High", name: "Very high", color: "hdi-1", range: "0.800 and up" },
  { tier: "High", name: "High", color: "hdi-2", range: "0.700 to 0.799" },
  { tier: "Medium", name: "Medium", color: "hdi-3", range: "0.550 to 0.699" },
  { tier: "Low", name: "Low", color: "hdi-4", range: "below 0.550" },
];

const CROP_LEVELS = [
  { crop: "corn", name: "Corn", color: "crop-corn" },
  { crop: "wheat", name: "Wheat", color: "crop-wheat" },
  { crop: "both", name: "Both", color: "crop-both" },
];

const MARKS_LEGEND = [{ name: "Correct", color: "map-correct", dot: true }, { name: "Missed", color: "map-wrong", dot: true }];
const AREAS_LEGEND = [{ name: "Correct", color: "map-correct-area" }, { name: "Missed", color: "map-wrong-area" }];

// ------------------------------------------------------------
// Wording. sentence() is in judge.js, whose hints need it too.
// ------------------------------------------------------------
function lowerFirst(s) { return s === "Mediterranean" ? s : s.charAt(0).toLowerCase() + s.slice(1); }
function upperFirst(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
const listOf = (names) => [names.slice(0, -1).join(", "), names.at(-1)].filter(Boolean).join(" and ");

// "Lagos, Nigeria" is labeled "Lagos", but "Washington, D.C." stays whole.
const shortName = (name) => (name.startsWith("Washington, D.C.") ? "Washington, D.C." : name.split(", ")[0]);

const FULL_NAMES = {
  Caucasus: "Caucasus Mountains", Altay: "Altay Mountains", Atlas: "Atlas Mountains",
  Urals: "Ural Mountains", Gobi: "Gobi Desert", Kalahari: "Kalahari Desert",
};
function placeName(item) {
  const name = FULL_NAMES[item.name] || item.name;
  return quiz.cat.dataKey === "rivers" ? `${name} River` : name;
}
function thePlace(item) {
  const name = placeName(item);
  return /^(Siberia|Lake )/.test(name) ? name : `the ${name}`;
}

const REGION_NAMES = {
  "Middle East": "the Middle East", "Caribbean": "the Caribbean", "Former USSR": "the former USSR",
};
const theRegion = (name) => REGION_NAMES[name] || name;

const FARMING = new Set(["Plantation", "Mixed crop and livestock", "Dairy", "Grain", "Mediterranean"]);
function theZone(zone) {
  if (quiz.cat.dataKey === "climate") return `the ${lowerFirst(zone.name)} zone`;
  return lowerFirst(zone.name) + (FARMING.has(zone.name) ? " farming" : "");
}

const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];

// ------------------------------------------------------------
// Which countries to ask about
//
// `leftOut` is the names of the countries to leave out: SMALL_COUNTRIES, or none.
// app.js knows which, and passes it to everything here that goes by it. Get a quiz's
// countries from countriesAsked() and nowhere else: `countries` in MODES still has
// the ones to leave out.
// ------------------------------------------------------------
const countriesAsked = (cat, leftOut) => modeOf(cat).countries(cat).filter((name) => !leftOut.includes(name));

const levelOf = (country) => HDI_LEVELS.find((l) => HDI_TIERS[l.tier].includes(country));

// ------------------------------------------------------------
// Countries and states on the map
// ------------------------------------------------------------
const countryFeatures = new Map(); // name -> features, the main one first
const stateFeatures = new Map();   // name -> feature

function indexFeatures() {
  for (const f of MapView.features("world")) {
    const name = countryOf(f);
    if (!name) continue;
    if (!countryFeatures.has(name)) countryFeatures.set(name, []);
    countryFeatures.get(name).push(f);
  }
  // The atlas draws Australia as two: itself, and an islet with the same code.
  const rank = (f) => (COUNTRY_PARTS[f.properties.name] ? 0 : MapView.wholeSize(f));
  for (const features of countryFeatures.values()) features.sort((a, b) => rank(b) - rank(a));
  for (const f of MapView.features("us")) stateFeatures.set(f.properties.name, f);
}

// Where a country's or state's name goes
const spotOf = (feature) => COUNTRY_SPOTS[feature.properties.name] || MapView.centerOf(feature);
// What to bring into view to show it
const lookOf = (feature) => (COUNTRY_SPOTS[feature.properties.name] ? { points: [spotOf(feature)] } : { features: [feature] });

// A ring around each of these countries that is too small to see
const ringOn = (feature) => ({ at: spotOf(feature), r: $("stage").clientWidth < 600 ? 3.5 : 5, cls: "tiny", feature });
const ringsFor = (names) => names.map((name) => countryFeatures.get(name)[0]).filter(MapView.isTiny).map(ringOn);

const paintCountries = (names, value) => names.flatMap((n) => countryFeatures.get(n).map((f) => [f, value]));
const paintStates = (names, value) => names.map((n) => [stateFeatures.get(n), value]);

// ------------------------------------------------------------
// Shapes of quiz items, as [lng, lat]
// ------------------------------------------------------------
const flip = (points) => points.map(([lat, lng]) => [lng, lat]);

function linesOf(item) {
  const steps = (from, to) => d3.range(from, to + 1, 3);
  if (item.type === "path") return [item.points, ...(item.branches || [])].map(flip);
  if (item.type === "hline") return [steps(-180, 180).map((lng) => [lng, item.lat])];
  if (item.type === "vline") {
    // The Date Line is both edges of the map.
    const lngs = item.lng === 180 ? [-179.99, 179.99] : [item.lng];
    return lngs.map((lng) => steps(-87, 87).map((lat) => [lng, lat]));
  }
  return [];
}

// Where its label goes
function anchorOf(item) {
  if (item.type === "path") return flip(item.points)[Math.floor(item.points.length / 2)];
  if (item.type === "hline") return [-140, item.lat];
  if (item.type === "vline") return [item.lng === 180 ? -179.99 : item.lng, -35];
  return [item.lng, item.lat];
}

// ------------------------------------------------------------
// Drawing an answer, in the `quiz` that's being played
// ------------------------------------------------------------
function addLabel(at, text, extra = {}) {
  const label = { at, text, cls: "strong", keep: true, ...extra };
  quiz.now.labels.push(label);
  return label;
}

// A red cross where they clicked, for quizzes with nothing there to turn red
function markClick(hit, text) {
  quiz.now.dots.push({ at: [hit.lng, hit.lat], cls: "wrong", r: 9 });
  if (text) addLabel([hit.lng, hit.lat], text, { cls: "", gap: 16 });
}

// Colors an area for good, and more strongly for the moment
function showArea(features, ok) {
  for (const f of features) {
    quiz.shown.fills.set(f, color(ok ? "map-correct-area" : "map-wrong-area"));
    quiz.now.fills.push([f, color(ok ? "map-correct" : "map-target")]);
  }
  const ring = quiz.shown.dots.find((d) => d.feature === features[0]);
  if (ring) Object.assign(ring, { cls: ok ? "correct" : "missed", now: ok ? "" : "target" });
  else markIfTiny(features[0], ok ? "correct" : "target");
}

// The one they clicked by mistake
function showWrongArea(features, hit) {
  quiz.now.fills.push(...features.map((f) => [f, color("map-wrong-area")]));
  markClick(hit);
}

// Fiji or D.C. filled with gold is still only a pixel or two wide.
function markIfTiny(feature, cls) {
  if (MapView.wholeSize(feature) < 12) quiz.now.dots.push({ at: spotOf(feature), r: 5, cls });
}

// Paints a desert in its real shape and names it. Also for good, and more strongly for
// the moment.
function showDesert(item, ok) {
  const areas = desertAreasOf(item);
  quiz.shown.zones.push({ areas, color: color(ok ? "map-correct-area" : "map-wrong-area"), border: true });
  quiz.now.zones.push({ areas, color: color(ok ? "map-correct" : "map-target"), outline: !ok });
  return addLabel(anchorOf(item), placeName(item), { around: { areas } });
}

function labelArea(feature, name) {
  const gap = MapView.wholeSize(feature) < 12 ? 16 : 0; // room for the dot
  return addLabel(spotOf(feature), name, COUNTRY_SPOTS[feature.properties.name] ? { gap } : { gap, around: { features: [feature] } });
}

// After a multiple-choice question. The others with the same answer have the same color
// for good, so for the moment this one keeps its outline.
function showAnswerColor(features, name) {
  quiz.now = nothing();
  for (const f of features) quiz.shown.fills.set(f, color(name));
  quiz.now.fills.push(...features.map((f) => [f, color(name), true]));
}

// Highlights the country or state a multiple-choice question is about. The outline tells it
// from those already answered: corn has the same gold.
function askAbout(features) {
  quiz.now.fills.push(...features.map((f) => [f, color("map-target"), true]));
  markIfTiny(features[0], "target");
  // A function, because on a phone that's turned upright more of them are small. The map can
  // still call it when the quiz is over.
  const closer = { look: lookOf(features[0]), zoomLimit: 3.5 }, start = startView();
  MapView.show({ view: () => (MapView.wholeSize(features[0]) < 22 ? closer : start) });
}

function showZone(zone, outline) {
  quiz.shown.zones.push({ areas: zone.areas, color: zone.color });
  if (outline) quiz.now.zones.push({ areas: zone.areas, color: zone.color, outline: true });
}

// ------------------------------------------------------------
// US crops
// ------------------------------------------------------------
const OTHER_CROP_STATES = 5; // how many states that aren't top ones Name the crop asks about

function cropStates(crop) {
  const states = (id) => Object.keys(US_CROPS[id].states);
  return crop === "corn" ? states("corn") : [...new Set([...states("winter_wheat"), ...states("spring_wheat")])];
}

// Which color a state gets on the map
function cropOf(state) {
  const corn = cropStates("corn").includes(state), wheat = cropStates("wheat").includes(state);
  return corn && wheat ? "both" : corn ? "corn" : wheat ? "wheat" : null;
}

// What it is a top state for, as keys of US_CROPS
const cropsOf = (state) => Object.keys(US_CROPS).filter((id) => state in US_CROPS[id].states);
const cropNames = (state) => cropsOf(state).map((id) => US_CROPS[id].name);

function cropFills() {
  return CROP_LEVELS.flatMap((l) => paintStates([...stateFeatures.keys()].filter((s) => cropOf(s) === l.crop), color(l.color)));
}

// ------------------------------------------------------------
// Drawing everything a quiz covers, on the home screen and menus
// ------------------------------------------------------------

// A name on such a map. During a quiz it's addLabel().
const nameAt = (cat, at, text, extra) => ({ at, text, cls: cat.water ? "water" : "", ...extra });

const goldLines = (items) => items.flatMap(linesOf)
  .map((path) => ({ path, color: color("map-target"), casing: color("ink"), width: 2 }));

// A desert as areas to paint, made once because MapView keeps what it draws by
// area. Edges get points along them, or smoothing would cut the corners.
const desertAreas = new Map();
function desertAreasOf({ name, outline }) {
  if (!desertAreas.has(name)) {
    const rings = outline.map(flip).map((ring) => {
      const points = d3.pairs([...ring, ring[0]]).flatMap(([a, b]) => {
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
        return d3.range(n).map((i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
      });
      return [...points, points[0]];
    });
    desertAreas.set(name, [{ rings }]);
  }
  return desertAreas.get(name);
}

const desertZones = () => POINT_QUIZZES.deserts.map((item) => ({
  areas: desertAreasOf(item), color: color(item.name === "Sahel" || item.name === "Siberia" ? "region-sage" : "map-target"),
}));

// Every country in a region, in its region's color, darker if it's in two
function regionFills() {
  const regionsOf = d3.rollup(Object.entries(WORLD_REGIONS).flatMap(([region, names]) => names.map((name) => [name, region])),
    (pairs) => pairs.map(([, region]) => region), ([name]) => name);
  const byColor = d3.rollup(regionsOf, (entries) => entries.map(([name]) => name),
    ([, regions]) => `region-${REGION_LOOKS[regions[0]].color}${regions.length > 1 ? "-dark" : ""}`);
  return [...byColor].flatMap(([token, names]) => paintCountries(names, color(token)));
}

// ------------------------------------------------------------
// The kinds of quiz, by the `type` a category or sub has in data.js
//
// `cat` is a quiz from QUIZZES. `leftOut` is explained at countriesAsked().
//
// Every kind has these:
//   next                what the button after an answer says
//   items(cat, leftOut) the questions
//   title(item)         its name in the list of misses, with the right answer if the
//                       name isn't the answer itself
//   prompt(item)
//   start()             optional: put things on the map for the whole quiz. Go by
//                       quiz.all and not quiz.items, which in practice has only what
//                       they missed: a map with nothing else on it gives that away.
//   ask(item)           optional: draw the question, move the map
//
//   Clicking the map, where judgeClick() in judge.js says what is right:
//   clicked(picked)     what they chose instead, as in "you clicked X". `picked` is
//                       what the verdict says it was.
//   that(picked)        optional: the same as in "That was the X", if that differs
//   picking             optional: they choose between dots, so point out the nearest
//   Multiple choice:
//   choices(item)       [{ value, name }]
//   answer(item)        the right value
//   multi               optional: more than one choice can be right. They select
//                       some and then check, and answer(item) is a list. A choice
//                       with `alone` can't be selected along with others.
//
//   noPractice          optional: its questions depend on each other, so the results
//                       don't offer to practice only what was missed
//
//   show(item, answer)  draw the answer, and return any of the below. `answer` is
//                       the verdict: { ok, picked }, with the click as `hit`.
//     title, detail     what to say if they were wrong
//     note              the study guide's note, right or wrong
//     label             the label to show again on the results map
//     look, minSize     what has to be visible, and how large in px
//     apart             two points that have to be tellable apart
//     wide              show the whole map
//
//   The results map has everything in quiz.shown, and the labels of the misses:
//   legend              what its colors mean, as swatches, or null. A function of `cat`
//                       if its quizzes differ. legendOf() gets it either way.
//   results()           optional: change what's on it
//   wideResults         optional: show all of it, even after only a few misses.
//                       Otherwise it's zoomed in on those.
//
// The rest is for the home screen and menus, so a kind that only subs have, such as
// "zone-choice", needs none of it:
//   overview(cat, leftOut)  everything the quiz covers, marked and named, as
//                           { paint, marks } for MapView.show(). Always both, or
//                           the last quiz's would stay.
//   thumbnail(cat)          optional: the small picture beside its name, as { paint,
//                           lines, dots } for MapView.thumbnail(). One telling detail.
//                           If left out, it's the overview's paint.
//   roomAtRight             optional: px to keep free on the home map for names there
//   count(cat, leftOut)     how many questions there are. Needed if the wording in
//                           data.js has {n}. The home screen shows it before the map
//                           has loaded, so it can't go by what's on the map.
//   countries(cat)          only if it asks for countries by name: all of them. Its
//                           menu then has the checkbox that leaves out small ones.
//   key(cat)                optional: the study key on its menu, { columns, outlined }.
//                           A column is a list of { heading, swatches, text }, each
//                           of them optional. `outlined` is for pale swatches.
//   subsArePlaces           optional: its subs are parts of the map. The menu lists
//                           them in rows and shows the one they point at. Otherwise
//                           they are ways to play, each with a Start button.
//   fullName(sub)           optional: a sub's name without its category's beside it.
//                           If left out, it's like "Climate regions, find the zone".
// ------------------------------------------------------------
const MODES = {

  // Oceans, lines, mountains, rivers, deserts, seas
  point: {
    next: "Next place",
    items: (cat) => shuffle([...POINT_QUIZZES[cat.dataKey]]),
    title: placeName,
    prompt: (item) => `Click ${thePlace(item)}`,
    clicked: placeName,
    that: thePlace,
    show(item, { ok, hit }) {
      if (!ok) markClick(hit);
      if (quiz.cat.dataKey === "deserts") {
        return {
          label: showDesert(item, ok), detail: `The gold area is ${thePlace(item)}.`,
          look: { points: item.outline.flatMap(flip) }, minSize: 26,
        };
      }
      const paths = linesOf(item), kind = isReference(item) ? "reference " : "";
      const mark = { cls: kind + (ok ? "correct" : "missed"), now: ok ? "" : `${kind}target` };
      quiz.shown.lines.push(...paths.map((path) => ({ path, ...mark })));
      if (!paths.length) quiz.shown.dots.push({ at: anchorOf(item), r: 6, ...mark });
      const water = quiz.cat.water || item.type === "ocean";
      const label = addLabel(anchorOf(item), placeName(item), {
        cls: water ? "water strong" : "strong", gap: 16, onLine: item.type === "hline",
      });
      return {
        label,
        detail: `The gold ${paths.length ? "line" : "dot"} is ${thePlace(item)}.`,
        look: kind ? null : { points: paths.length ? paths.flat() : [anchorOf(item)] },
      };
    },
    legend: (cat) => (cat.dataKey === "deserts" ? AREAS_LEGEND : MARKS_LEGEND),

    count: (cat) => POINT_QUIZZES[cat.dataKey].length,
    overview(cat) {
      const paint = {}, dots = [], lines = [], labels = [];
      if (cat.dataKey === "deserts") {
        paint.zones = desertZones();
      } else if (cat.dataKey === "bodies_of_water") {
        paint.sea = color("map-deep-sea");
        paint.waterline = color("map-deep-waterline");
      }
      for (const p of POINT_QUIZZES[cat.dataKey]) {
        const paths = linesOf(p);
        lines.push(...paths.map((path) => ({ path, cls: isReference(p) ? "reference" : "" })));
        if (p.inland) dots.push({ at: anchorOf(p), r: 5 });
        labels.push(nameAt(cat, p.type === "hline" ? [-28, p.lat] : anchorOf(p), p.name, {
          gap: 14, centered: !paths.length && !p.inland, onLine: p.type === "hline", ...(p.type === "ocean" ? { cls: "water" } : {}),
        }));
      }
      return { paint, marks: { dots, lines, labels } };
    },
    thumbnail(cat) {
      const places = POINT_QUIZZES[cat.dataKey];
      switch (cat.dataKey) {
        case "mountains":
        case "rivers": return { lines: goldLines(places) };
        case "general": return { lines: places.flatMap(linesOf).map((path) => ({ path, color: color("ink"), width: 1.2 })) };
        default: return { paint: this.overview(cat).paint };
      }
    },
  },

  // Chokepoints
  waterway: {
    next: "Next chokepoint",
    items: () => shuffle([...CHOKEPOINTS]),
    title: (item) => item.name,
    prompt: (item) => `Click the ${item.name}`,
    clicked: (picked) => picked.name,
    that: (picked) => `the ${picked.name}`,
    show(item, { ok, hit }) {
      const paths = linesOf(item), points = paths.flat(), mark = { cls: ok ? "correct" : "missed", now: ok ? "" : "target" };
      // The Panama Canal is a speck on the whole map, so the shortest get a dot too.
      const tiny = MapView.wholeLength(points) < 16;
      quiz.shown.lines.push(...paths.map((path) => ({ path, ...mark })));
      if (tiny) quiz.shown.dots.push({ at: anchorOf(item), r: 5, ...mark });
      const label = addLabel(anchorOf(item), item.name, { cls: "water strong", gap: 18 });
      if (!ok) markClick(hit);
      return {
        label, detail: `The gold ${tiny ? "dot" : "line"} is the ${item.name}.`, note: item.note,
        look: { points }, minSize: tiny ? 0 : 24,
      };
    },
    legend: MARKS_LEGEND,

    count: () => CHOKEPOINTS.length,
    overview: (cat) => ({
      paint: {},
      marks: {
        lines: CHOKEPOINTS.flatMap(linesOf).map((path) => ({ path })),
        labels: CHOKEPOINTS.map((c) => nameAt(cat, anchorOf(c), c.name, { gap: 14 })),
      },
    }),
    thumbnail: () => ({ lines: goldLines(CHOKEPOINTS) }),
  },

  // Dots to choose between
  city: {
    next: "Next city", picking: true,
    items: (cat) => shuffle([...CITY_QUIZZES[cat.dataKey]]),
    title: (item) => item.name,
    prompt: (item) => `Click ${item.name}`,
    start() {
      quiz.shown.dots = quiz.all.map((item) => ({ at: [item.lng, item.lat], r: 6, cls: "", item }));
    },
    clicked: (picked) => picked.name,
    show(item, { ok, picked }) {
      const [dot, wrong] = [item, picked].map((city) => quiz.shown.dots.find((d) => d.item === city));
      dot.cls = ok ? "correct" : "missed";
      const label = addLabel(dot.at, shortName(item.name), { gap: ok ? 12 : 18 });
      if (ok) return { note: item.note };
      dot.now = "target";
      wrong.now = "wrong";
      addLabel(wrong.at, `You clicked ${shortName(picked.name)}`, { cls: "", gap: 14 });
      return {
        label, detail: `The gold dot is ${sentence(shortName(item.name))}`, note: item.note,
        look: { points: [dot.at] }, apart: [dot.at, wrong.at],
      };
    },
    legend: MARKS_LEGEND,

    count: (cat) => CITY_QUIZZES[cat.dataKey].length,
    overview(cat) {
      const cities = CITY_QUIZZES[cat.dataKey];
      return {
        paint: {},
        marks: {
          dots: cities.map((c) => ({ at: [c.lng, c.lat], r: 5 })),
          labels: cities.map((c) => nameAt(cat, [c.lng, c.lat], shortName(c.name))),
        },
      };
    },
    thumbnail: (cat) => ({
      dots: CITY_QUIZZES[cat.dataKey].map((c) => ({ at: [c.lng, c.lat], r: cat.map === "us" ? 1.8 : 2.8, color: color("ink") })),
    }),
  },

  country: {
    next: "Next country",
    items: (cat, leftOut) => shuffle(countriesAsked(cat, leftOut).map((name) => ({ name }))),
    title: (item) => countryName(item.name),
    prompt: (item) => `Click ${countryName(item.name)}`,
    start() {
      // On every continent, not only the one it asks about. They keep the atlas's
      // order, because where two overlap the last one is on top.
      const everywhere = countriesAsked({ ...quiz.cat, continent: null }, quiz.leftOut);
      quiz.shown.dots = ringsFor([...countryFeatures.keys()].filter((name) => everywhere.includes(name)));
    },
    clicked: countryName,
    show(item, { ok, picked, hit }) {
      const features = countryFeatures.get(item.name);
      if (!ok) showWrongArea(countryFeatures.get(picked), hit);
      showArea(features, ok);
      const label = labelArea(features[0], countryName(item.name));
      return { label, detail: `${countryName(item.name)} is in gold.`, look: lookOf(features[0]), minSize: 26 };
    },
    legend: AREAS_LEGEND,

    countries: (cat) => (cat.continent ? CONTINENT_COUNTRIES[cat.continent] : Object.values(COUNTRY_NAMES)),
    count: (cat, leftOut) => countriesAsked(cat, leftOut).length,
    overview(cat, leftOut) {
      const names = countriesAsked(cat, leftOut), features = names.map((name) => countryFeatures.get(name)[0]);
      return {
        paint: { fills: cat.continent ? paintCountries(names, color("map-target")) : [] },
        marks: {
          dots: ringsFor(names),
          labels: d3.sort(features, (f) => -MapView.wholeSize(f)) // the largest get first pick of the space
            .map((f) => nameAt(cat, spotOf(f), countryOf(f), MapView.isTiny(f) ? { gap: 9 } : { centered: true })),
        },
      };
    },
    thumbnail: () => ({ paint: { fills: paintCountries(["Germany"], color("map-target")) } }),
    subsArePlaces: true,
    fullName: (sub) => (sub.continent ? `Countries in ${sub.name}` : sub.name),
  },

  state: {
    next: "Next state",
    items: () => shuffle([...stateFeatures.keys()].map((name) => ({ name }))),
    title: (item) => item.name,
    prompt: (item) => `Click ${item.name}`,
    // The only one that is just a few pixels wide on the whole map
    start() { quiz.shown.dots = [ringOn(stateFeatures.get("District of Columbia"))]; },
    clicked: (picked) => picked,
    show(item, { ok, picked, hit }) {
      const feature = stateFeatures.get(item.name);
      if (!ok) showWrongArea([stateFeatures.get(picked)], hit);
      showArea([feature], ok);
      const label = labelArea(feature, item.name);
      return { label, detail: `${item.name} is in gold.`, look: { features: [feature] }, minSize: 26 };
    },
    legend: AREAS_LEGEND,

    overview: (cat) => ({
      paint: {},
      marks: {
        // From north to south, the order that leaves room for the most names
        labels: d3.sort(stateFeatures, ([, f]) => -MapView.centerOf(f)[1])
          .map(([name, f]) => nameAt(cat, MapView.centerOf(f), name, { centered: true, inside: f, aside: STATE_SPOTS[name] })),
      },
    }),
    thumbnail: () => ({ paint: { fills: paintStates(["Utah"], color("map-target")) } }),
    roomAtRight: 76, // for the names in the ocean
  },

  // Any one country in the region. Regions overlap, so only the one being
  // asked about is ever colored in.
  region: {
    next: "Next region",
    items: () => shuffle(Object.keys(WORLD_REGIONS).map((name) => ({ name, members: WORLD_REGIONS[name] }))),
    title: (item) => item.name,
    prompt: (item) => (item.name === "Kashmir" ? "Click any country that claims Kashmir"
      : `Click any country in ${theRegion(item.name)}`),
    clicked: countryName,
    show(item, { ok, picked, hit }) {
      quiz.now.fills.push(...paintCountries(item.members, color(ok ? "map-correct-area" : "map-target")));
      if (!ok) showWrongArea(countryFeatures.get(picked), hit);
      else if (picked) quiz.now.fills.push(...paintCountries([picked], color("map-correct")));
      return {
        detail: item.name === "Kashmir" ? "The countries in gold all claim Kashmir."
          : `The countries in gold are in ${theRegion(item.name)}.`,
        look: { features: item.members.map((n) => countryFeatures.get(n)[0]) }, minSize: 40,
      };
    },
    legend: AREAS_LEGEND,
    results() {
      const wrong = new Set(quiz.missed.map((m) => m.item));
      const paintAll = (list, name) => paintCountries(list.flatMap((i) => i.members), color(name));
      quiz.now.fills = [
        ...paintAll(quiz.items.filter((i) => !wrong.has(i)), "map-correct-area"), ...paintAll([...wrong], "map-wrong-area"),
      ];
    },
    wideResults: true,

    count: () => Object.keys(WORLD_REGIONS).length,
    overview: (cat) => ({
      paint: { fills: regionFills() },
      marks: {
        labels: Object.entries(REGION_LOOKS).map(([name, look]) => nameAt(cat, look.at, look.label || name, { centered: true })),
      },
    }),
    thumbnail: () => ({ paint: { fills: paintCountries(WORLD_REGIONS.Scandinavia, color("map-target")) } }),
  },

  // Development levels
  hdi: {
    next: "Next country",
    items: (cat, leftOut) => shuffle(countriesAsked(cat, leftOut).map((name) => ({ name, tier: levelOf(name).tier }))),
    title: (item) => `${countryName(item.name)} (${lowerFirst(levelOf(item.name).name)})`,
    prompt: (item) => `What is the HDI level of ${countryName(item.name)}?`,
    ask: (item) => askAbout(countryFeatures.get(item.name)),
    choices: () => HDI_LEVELS.map((l) => ({ value: l.tier, name: l.name })),
    answer: (item) => item.tier,
    show(item) {
      const level = HDI_LEVELS.find((l) => l.tier === item.tier), features = countryFeatures.get(item.name);
      showAnswerColor(features, level.color);
      markIfTiny(features[0], "target");
      const name = countryName(item.name);
      return { label: labelArea(features[0], name), title: `Not quite. ${name} is ${lowerFirst(level.name)}.` };
    },
    legend: HDI_LEVELS,

    countries: () => Object.values(HDI_TIERS).flat(),
    count: (cat, leftOut) => countriesAsked(cat, leftOut).length,
    overview(cat, leftOut) {
      const names = countriesAsked(cat, leftOut);
      return {
        paint: { fills: HDI_LEVELS.flatMap((l) => paintCountries(names.filter((name) => levelOf(name) === l), color(l.color))) },
        marks: {},
      };
    },
    key: () => ({
      columns: [
        ...HDI_LEVELS.map((l) => [{ swatches: [{ name: `${l.name}, ${l.range}`, color: l.color }] }]),
        [{ swatches: [{ name: "Not in this quiz", color: "map-land" }] }],
      ],
      outlined: true,
    }),
  },

  // Climate and agriculture: click it. Each zone keeps its color once
  // answered, so the class map fills in as they go.
  zone: {
    next: "Next question",
    items: (cat) => shuffle([...ZONE_MAPS[cat.dataKey].zones]),
    title: (item) => item.name,
    prompt: (item) => `Click ${quiz.cat.dataKey === "climate" ? "" : "an area of "}${theZone(item)}`,
    clicked: (picked) => lowerFirst(picked.name),
    that: theZone,
    show(item, { ok, picked, hit }) {
      showZone(item, !ok);
      if (ok) addLabel([hit.lng, hit.lat], item.name, { centered: true });
      else markClick(hit, `You clicked ${this.clicked(picked)}`);
      return { detail: `The outlined areas are ${theZone(item)}.`, wide: true };
    },
    legend: null,

    count: (cat) => ZONE_MAPS[cat.dataKey].zones.length,
    overview: (cat) => ({ paint: { zones: ZONE_MAPS[cat.dataKey].zones, softBorders: true }, marks: {} }),
    key(cat) {
      const { zones } = ZONE_MAPS[cat.dataKey], columns = [];
      // A group of one goes under the group before it.
      const alone = { "Highland": "Mountains", "Little or no agriculture": "Elsewhere" };
      for (const group of new Set(zones.map((z) => z.group))) {
        if (!alone[group]) columns.push([]);
        columns.at(-1).push({
          heading: alone[group] || group.replace(" climates", ""),
          swatches: zones.filter((z) => z.group === group),
        });
      }
      return { columns };
    },
  },

  // Climate and agriculture: name it
  "zone-choice": {
    next: "Next question",
    items: (cat) => shuffle([...ZONE_MAPS[cat.dataKey].zones]),
    title: (item) => item.name,
    prompt: () => (quiz.cat.dataKey === "climate" ? "Which climate region is this?" : "Which type of farming is this?"),
    ask(item) {
      // One of its larger areas: slivers are as likely to be tracing noise.
      const biggest = d3.max(item.areas, (a) => a.km2);
      const [area] = shuffle(item.areas.filter((a) => a.km2 === biggest || a.km2 >= Math.max(biggest / 5, 150000)));
      quiz.now.zones.push({ areas: [area], color: color("map-target"), outline: true });
      MapView.show({ view: { look: { areas: [area] }, zoomLimit: 2.2 } });
    },
    choices(item) {
      const others = shuffle(ZONE_MAPS[quiz.cat.dataKey].zones.filter((z) => z !== item));
      others.sort((a, b) => (b.group === item.group) - (a.group === item.group)); // likeliest mix-ups first
      return shuffle([item, ...others.slice(0, 3)]).map((z) => ({ value: z.id, name: z.name }));
    },
    answer: (item) => item.id,
    show(item, { ok }) {
      quiz.now = nothing();
      showZone(item, true);
      return { title: `Not quite. This is ${theZone(item)}.`, detail: "All of its areas are outlined.", wide: !ok };
    },
    legend: null,
  },

  // US crops: find every top state, one crop at a time
  crop: {
    next: "Next state", noPractice: true,
    items: () => shuffle(Object.values(US_CROPS))
      .flatMap((crop) => Object.keys(crop.states).map(() => ({ crop, state: null }))),
    title: (item) => `${item.state} (${item.crop.name})`,
    prompt: ({ crop }) =>
      `Click a top ${crop.name} state (${statesFound(quiz.items, crop).length + 1} of ${Object.keys(crop.states).length})`,
    ask(item) {
      const previous = quiz.items[quiz.index - 1];
      if (previous && previous.crop !== item.crop) quiz.shown.fills.clear();
    },
    clicked: (picked) => picked,
    show(item, { ok, picked, hit }) {
      const ranking = Object.keys(item.crop.states), feature = stateFeatures.get(item.state);
      if (!ok) showWrongArea([stateFeatures.get(picked)], hit);
      showArea([feature], ok);
      const label = labelArea(feature, item.state);
      const rank = `${ORDINALS[ranking.indexOf(item.state)]}, with ${item.crop.states[item.state].toLocaleString("en-US")} million bushels`;
      return {
        label,
        title: `Not quite. ${picked} isn't a top ${item.crop.name} state.`,
        detail: `The biggest one left was ${item.state}: ${rank}.`,
        note: ok ? `${item.state} is ${rank}` : null,
      };
    },
    legend: CROP_LEVELS,
    results() { quiz.shown.fills = new Map(cropFills()); },

    overview: (cat) => ({
      paint: { fills: cropFills() },
      marks: {
        labels: [...cropStates("corn"), ...cropStates("wheat")]
          .map((name) => nameAt(cat, MapView.centerOf(stateFeatures.get(name)), name, { centered: true })),
      },
    }),
    key: () => ({
      columns: [
        [{ heading: "Top 10 state for", swatches: CROP_LEVELS }],
        ...Object.values(US_CROPS).map((crop) =>
          [{ heading: `${upperFirst(crop.name)}, biggest first`, text: Object.keys(crop.states).join(", ") }]),
      ],
    }),
  },

  // US crops: name what a state grows
  "crop-choice": {
    next: "Next state",
    multi: true,
    items() {
      const all = [...stateFeatures.keys()], top = all.filter(cropOf);
      const others = shuffle(all.filter((s) => !cropOf(s) && !NOT_ASKED_ABOUT_CROPS.includes(s)));
      return shuffle([...top, ...others.slice(0, OTHER_CROP_STATES)]).map((name) => ({ name }));
    },
    title: (item) => `${item.name} (${listOf(cropNames(item.name)) || "none of these"})`,
    prompt: (item) => `What is ${item.name} a top state for? Select all that apply.`,
    ask: (item) => askAbout([stateFeatures.get(item.name)]),
    choices: () => [...Object.entries(US_CROPS).map(([id, crop]) => ({ value: id, name: upperFirst(crop.name) })),
    { value: "none", name: "None of these", alone: true }],
    answer(item) {
      const crops = cropsOf(item.name);
      return crops.length ? crops : ["none"];
    },
    show(item) {
      const feature = stateFeatures.get(item.name), level = CROP_LEVELS.find((l) => l.crop === cropOf(item.name));
      showAnswerColor([feature], level ? level.color : "map-land");
      const crops = cropNames(item.name);
      return {
        label: labelArea(feature, item.name),
        title: crops.length ? `Not quite. ${item.name} is a top state for ${listOf(crops)}.`
          : `Not quite. ${item.name} isn't a top state for any of them.`,
      };
    },
    legend: CROP_LEVELS,
    results() { quiz.shown.fills = new Map(cropFills()); },
  },
};

const modeOf = (cat) => MODES[cat.type];

function legendOf(cat) {
  const { legend } = modeOf(cat);
  return typeof legend === "function" ? legend(cat) : legend;
}

// ------------------------------------------------------------
// Every quiz by id. A sub is its category with its own fields on top, and a
// `title` that makes sense without the category's.
// ------------------------------------------------------------
const QUIZZES = {};
for (const cat of CATEGORIES) {
  QUIZZES[cat.id] = { ...cat, title: cat.name };
  for (const own of cat.subs || []) {
    const sub = { ...cat, ...own, subs: null, main: null, parent: cat }, { fullName } = modeOf(sub);
    QUIZZES[sub.id] = { ...sub, title: fullName ? fullName(sub) : `${cat.name}, ${lowerFirst(sub.name)}` };
  }
}

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
