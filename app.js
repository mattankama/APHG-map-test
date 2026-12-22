/* ============================================================
   app.js — screens and quiz flow

   Four screens (home, menu, quiz, results) around one map. The address
   says which: "" is home, "#climate" a menu, "#megacities" a quiz.

   MODES says how each kind of quiz asks, judges and shows its answers.
   Everything below it is the same for all of them.
   ============================================================ */

const PAUSE_MS = 900;         // after a right answer
const NOTE_PAUSE_MS = 2200;   // after a right answer with something to read
const DOUBLE_CLICK_MS = 400;  // ignore clicks this soon after an answer
const ZOOM_MS = 600;          // or while the map is zooming in for them, which can take longer

const $ = (id) => document.getElementById(id);
const color = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();

// Every quiz by id. A sub is its category with its own fields on top.
const QUIZZES = {};
for (const cat of CATEGORIES) {
  QUIZZES[cat.id] = { ...cat, title: cat.name };
  for (const sub of cat.subs || []) {
    QUIZZES[sub.id] = {
      ...cat, ...sub, subs: null, parent: cat,
      title: cat.type !== "country" ? `${cat.name}, ${lowerFirst(sub.name)}`
        : sub.continent ? `Countries in ${sub.name}` : sub.name,
    };
  }
}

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
const OTHER_CROP_STATES = 5; // how many states that aren't top ones Name the crop asks about

// ------------------------------------------------------------
// Wording
// ------------------------------------------------------------
function lowerFirst(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
function upperFirst(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
const sentence = (s) => (s.endsWith(".") ? s : `${s}.`);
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

// The map data shortens these to fit on small maps.
const COUNTRY_FULL_NAMES = {
  "Bosnia and Herz.": "Bosnia and Herzegovina", "Central African Rep.": "Central African Republic",
  "Dem. Rep. Congo": "Democratic Republic of the Congo", "Dominican Rep.": "Dominican Republic",
  "Eq. Guinea": "Equatorial Guinea", "Falkland Is.": "Falkland Islands", "Solomon Is.": "Solomon Islands",
};
const countryName = (name) => COUNTRY_FULL_NAMES[name] || name;

const REGION_NAMES = {
  "Middle East": "the Middle East", "Caribbean": "the Caribbean", "Former USSR": "the former USSR",
};
const theRegion = (name) => REGION_NAMES[name] || name;

const FARMING = new Set(["Plantation", "Mixed crop and livestock", "Dairy", "Grain", "Mediterranean"]);
function theZone(zone) {
  if (quiz.cat.dataKey === "climate") return `the ${lowerFirst(zone.name)} zone`;
  const name = zone.name === "Mediterranean" ? zone.name : lowerFirst(zone.name);
  return FARMING.has(zone.name) ? `${name} farming` : name;
}

const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];

// ------------------------------------------------------------
// Which countries to ask about
//
// A checkbox on the pages of the country and HDI quizzes leaves out
// SMALL_COUNTRIES. It is one setting for both, and is checked until someone
// unchecks it. It has no effect on the other quizzes.
// ------------------------------------------------------------
const SMALL_KEY = "mapstudy_small_countries";
let includeSmall = localStorage.getItem(SMALL_KEY) !== "no";

const asked = (names) => (includeSmall ? names : names.filter((n) => !SMALL_COUNTRIES.includes(n)));
const asksCountries = (cat) => cat.type === "country" || cat.type === "hdi";

// With the small ones, and as the checkbox has it
const allCountries = (cat) => (cat.type === "hdi" ? Object.values(HDI_TIERS).flat()
  : cat.continent ? CONTINENT_COUNTRIES[cat.continent] : Object.values(COUNTRY_NAMES));
const countryNames = (cat) => asked(allCountries(cat));

// ------------------------------------------------------------
// Countries and states on the map
// ------------------------------------------------------------

// Drawn separately by the atlas, but part of a listed country in UN M49.
const PART_OF = {
  "Somaliland": "Somalia", "N. Cyprus": "Cyprus", "Hong Kong": "China", "Macao": "China", "Åland": "Finland",
};

function countryOf(feature) {
  if (!feature) return null;
  const { name } = feature.properties;
  return PART_OF[name] || COUNTRY_BY_ID[Number(feature.id)] || (name in COUNTRY_CODES ? name : null);
}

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
  const rank = (f) => (PART_OF[f.properties.name] ? 0 : MapView.wholeSize(f));
  for (const features of countryFeatures.values()) features.sort((a, b) => rank(b) - rank(a));
  for (const f of MapView.features("us")) stateFeatures.set(f.properties.name, f);
}

// Where a country's or state's name goes
const spotOf = (feature) => COUNTRY_SPOTS[feature.properties.name] || MapView.centerOf(feature);
// What to bring into view to show it
const lookOf = (feature) => (COUNTRY_SPOTS[feature.properties.name] ? { points: [spotOf(feature)] } : { features: [feature] });

// A ring around each of these countries that is too small to see
const ringsFor = (names) => names.map((name) => countryFeatures.get(name)[0]).filter(MapView.isTiny)
  .map((feature) => ({ at: spotOf(feature), r: $("stage").clientWidth < 600 ? 3.5 : 5, cls: "tiny", feature }));

const paintCountries = (names, value) => names.flatMap((n) => countryFeatures.get(n).map((f) => [f, value]));
const paintStates = (names, value) => names.map((n) => [stateFeatures.get(n), value]);

// ------------------------------------------------------------
// Shapes of quiz items, as [lng, lat]
// ------------------------------------------------------------
const flip = (points) => points.map(([lat, lng]) => [lng, lat]);

function linesOf(item) {
  const steps = (from, to) => d3.range(from, to + 1, 3);
  if (item.type === "path") return [flip(item.points)];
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

const isReference = (item) => item.type === "hline" || item.type === "vline";

// ------------------------------------------------------------
// Quiz state
//
// `shown` stays on the map for the rest of the quiz; `now` belongs to the
// current question. A dot or line in `shown` can look different for the
// moment through its own `now` class.
// ------------------------------------------------------------
let quiz = null;

const nothing = () => ({ dots: [], lines: [], labels: [], fills: [], zones: [] });

function newQuiz(cat) {
  return {
    cat, mode: MODES[cat.type], items: [], index: 0, correct: 0, missed: [], options: null,
    phase: "asking", startedAt: Date.now(), answeredAt: 0, zoomedAt: 0, timer: null, viewBefore: null,
    shown: { dots: [], lines: [], fills: new Map(), zones: [] },
    now: nothing(),
  };
}

function clearNow() {
  quiz.now = nothing();
  for (const mark of [...quiz.shown.dots, ...quiz.shown.lines]) mark.now = "";
}

function drawQuiz() {
  const { shown, now } = quiz;
  const styled = (mark) => ({ ...mark, cls: mark.now || mark.cls, r: mark.now === "wrong" ? 9 : mark.r });
  MapView.paint({
    fills: [...shown.fills, ...now.fills],
    zones: [...shown.zones, ...now.zones],
  });
  MapView.marks({
    dots: [...shown.dots, ...now.dots].map(styled),
    lines: [...shown.lines, ...now.lines].map(styled),
    labels: now.labels,
  });
}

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

function labelArea(feature, name) {
  const tiny = MapView.wholeSize(feature) < 12;
  return addLabel(spotOf(feature), name, tiny ? { gap: 16 } : { centered: true });
}

// Highlights the country or state a multiple-choice question is about
function askAbout(features) {
  quiz.now.fills.push(...features.map((f) => [f, color("map-target")]));
  markIfTiny(features[0], "target");
  if (MapView.wholeSize(features[0]) < 22) MapView.frame(lookOf(features[0]), { zoomLimit: 3.5 });
  else startView();
}

const zoneGrids = {};
function zoneGrid(key) {
  if (!zoneGrids[key]) zoneGrids[key] = decodeZoneGrid(ZONE_MAPS[key].grid);
  return zoneGrids[key];
}

function showZone(zone, outline) {
  quiz.shown.zones.push({ areas: zone.areas, color: zone.color });
  if (outline) quiz.now.zones.push({ areas: zone.areas, color: zone.color, outline: true });
}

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

// ------------------------------------------------------------
// What was clicked: { name }, or { hint } if it can't be an answer
// ------------------------------------------------------------
const CLICK_SLOP_PX = 9; // for islands and city-sized countries

function clickedCountry(hit) {
  const feature = hit.feature || MapView.featureNear(hit.x, hit.y, CLICK_SLOP_PX);
  if (!feature) return { hint: "That's open water. Click a country." };
  const name = countryOf(feature);
  return name ? { name } : { hint: sentence(`This quiz doesn't include ${feature.properties.name}`) };
}

function clickedState(hit) {
  const feature = hit.feature || MapView.featureNear(hit.x, hit.y, CLICK_SLOP_PX);
  return feature ? { name: feature.properties.name } : { hint: "Click one of the states." };
}

// ------------------------------------------------------------
// The kinds of quiz
//
//   next                what the button after an answer says
//   items(cat)          the questions
//   title(item)         its name in the list of misses
//   prompt(item)
//   ask(item)           optional: draw the question, move the map
//
//   Clicking the map:
//   judge(item, hit)    { ok, clicked, that }, or { hint } to ignore the click.
//                       `clicked` is the name of what they chose instead, and
//                       `that` the same with "the" where it needs it. A hint
//                       can come with `closer`, to zoom in on the click.
//   Multiple choice:
//   choices(item)       [{ value, name }]
//   answer(item)        the right value
//   multi               optional: more than one choice can be right. They select
//                       some and then check, and answer(item) is a list. A choice
//                       with `alone` can't be selected along with others.
//
//   show(item, answer)  draw the answer, and return any of
//     title, detail     what to say if they were wrong
//     note              the study guide's note, right or wrong
//     label             the label to show again on the results map
//     look, minSize     what has to be visible, and how large in px
//     apart             two points that have to be tellable apart
//     wide              show the whole map
// ------------------------------------------------------------
const MODES = {

  // Oceans, lines, mountains, rivers, deserts, seas
  point: {
    next: "Next place",
    items: (cat) => shuffle([...POINT_QUIZZES[cat.dataKey]]),
    title: placeName,
    prompt: (item) => `Click ${thePlace(item)}`,
    judge(item, hit) {
      const covers = (i) => hitsPlace(i, hit.lat, hit.lng, !hit.feature);
      // Near an edge a click can be close enough to two. Name the one it's in.
      const others = quiz.items.filter((i) => i !== item && covers(i));
      const other = others.find((i) => i.outline && isInOutline(hit.lat, hit.lng, i.outline)) || others[0];
      return { ok: covers(item), clicked: other && placeName(other), that: other && thePlace(other) };
    },
    show(item, { ok, hit }) {
      const paths = linesOf(item), kind = isReference(item) ? "reference " : "";
      const mark = { cls: kind + (ok ? "correct" : "missed"), now: ok ? "" : `${kind}target` };
      quiz.shown.lines.push(...paths.map((path) => ({ path, ...mark })));
      if (!paths.length) quiz.shown.dots.push({ at: anchorOf(item), r: 6, ...mark });
      const water = quiz.cat.water || item.type === "ocean";
      const label = addLabel(anchorOf(item), placeName(item), {
        cls: water ? "water strong" : "strong", gap: 16, onLine: item.type === "hline",
      });
      if (!ok) markClick(hit);
      return {
        label,
        detail: `The gold ${paths.length ? "line" : "dot"} is ${thePlace(item)}.`,
        look: kind ? null : { points: paths.length ? paths[0] : [anchorOf(item)] },
      };
    },
  },

  // Chokepoints
  waterway: {
    next: "Next chokepoint",
    items: () => shuffle([...CHOKEPOINTS]),
    title: (item) => item.name,
    prompt: (item) => `Click the ${item.name}`,
    judge(item, hit) {
      const covers = (i) => hitsWaterway(i, CHOKEPOINTS, hit.lat, hit.lng, MapView.kmPerPx(hit.lat, hit.lng));
      const near = nearestWaterway(CHOKEPOINTS, hit.lat, hit.lng);
      const other = near !== item && covers(near) ? near.name : null;
      return { ok: covers(item), clicked: other, that: other && `the ${other}` };
    },
    show(item, { ok, hit }) {
      const path = flip(item.points), mark = { cls: ok ? "correct" : "missed", now: ok ? "" : "target" };
      // The Panama Canal is a speck on the whole map, so the shortest get a dot too.
      const tiny = MapView.wholeLength(path) < 16;
      quiz.shown.lines.push({ path, ...mark });
      if (tiny) quiz.shown.dots.push({ at: anchorOf(item), r: 5, ...mark });
      const label = addLabel(anchorOf(item), item.name, { cls: "water strong", gap: 18 });
      if (!ok) markClick(hit);
      return {
        label, detail: `The gold ${tiny ? "dot" : "line"} is the ${item.name}.`, note: item.note,
        look: { points: path }, minSize: tiny ? 0 : 24,
      };
    },
  },

  // Dots to choose between
  city: {
    next: "Next city", picking: true,
    items: (cat) => shuffle([...CITY_QUIZZES[cat.dataKey]]),
    title: (item) => item.name,
    prompt: (item) => `Click ${item.name}`,
    start() {
      quiz.shown.dots = quiz.items.map((item) => ({ at: [item.lng, item.lat], r: 6, cls: "", item }));
    },
    judge(item, hit) {
      const picked = quiz.shown.dots[MapView.dotAt(hit.x, hit.y)];
      if (!picked) return { hint: "Click one of the dots." };
      return { ok: picked.item === item, picked, clicked: picked.item.name, that: picked.item.name };
    },
    show(item, { ok, picked }) {
      const dot = quiz.shown.dots.find((d) => d.item === item);
      dot.cls = ok ? "correct" : "missed";
      const label = addLabel(dot.at, shortName(item.name), { gap: ok ? 12 : 18 });
      if (ok) return { note: item.note };
      dot.now = "target";
      picked.now = "wrong";
      addLabel(picked.at, `You clicked ${shortName(picked.item.name)}`, { cls: "", gap: 14 });
      return {
        label, detail: `The gold dot is ${sentence(shortName(item.name))}`, note: item.note,
        look: { points: [dot.at] }, apart: [dot.at, picked.at],
      };
    },
  },

  country: {
    next: "Next country",
    items: (cat) => shuffle(countryNames(cat).map((name) => ({ name }))),
    title: (item) => countryName(item.name),
    prompt: (item) => `Click ${countryName(item.name)}`,
    start() {
      quiz.shown.dots = ringsFor(asked([...countryFeatures.keys()]));
    },
    judge(item, hit) {
      // A ring stands for its country, even inside another: Vatican City's is
      // bigger than Rome. So a click on it is right for Italy as well.
      if (countryOf(hit.feature) === item.name) return { ok: true };
      if (MapView.isCrowded(hit.x, hit.y)) {
        return { hint: "Several countries are close together here. Pick one now.", closer: true };
      }
      const ring = MapView.ringAt(hit.x, hit.y);
      const { name, hint } = ring ? { name: countryOf(ring.feature) } : clickedCountry(hit);
      if (name && !asked([name]).length) return { hint: sentence(`This quiz doesn't include ${countryName(name)}`) };
      return hint ? { hint } : { ok: name === item.name, clicked: countryName(name), that: countryName(name), area: name };
    },
    show(item, { ok, hit, area }) {
      const features = countryFeatures.get(item.name);
      if (!ok) showWrongArea(countryFeatures.get(area), hit);
      showArea(features, ok);
      const label = labelArea(features[0], countryName(item.name));
      return { label, detail: `${countryName(item.name)} is in gold.`, look: lookOf(features[0]), minSize: 26 };
    },
  },

  state: {
    next: "Next state",
    items: () => shuffle([...stateFeatures.keys()].map((name) => ({ name }))),
    title: (item) => item.name,
    prompt: (item) => `Click ${item.name}`,
    judge(item, hit) {
      const { name, hint } = clickedState(hit);
      return hint ? { hint } : { ok: name === item.name, clicked: name, that: name };
    },
    show(item, { ok, hit, clicked }) {
      const feature = stateFeatures.get(item.name);
      if (!ok) showWrongArea([stateFeatures.get(clicked)], hit);
      showArea([feature], ok);
      const label = labelArea(feature, item.name);
      return { label, detail: `${item.name} is in gold.`, look: { features: [feature] }, minSize: 26 };
    },
  },

  // Any one country in the region. Regions overlap, so only the one being
  // asked about is ever colored in.
  region: {
    next: "Next region",
    items: () => shuffle(Object.keys(WORLD_REGIONS).map((name) => ({ name, members: WORLD_REGIONS[name] }))),
    title: (item) => item.name,
    prompt: (item) => (item.name === "Kashmir" ? "Click any country that claims Kashmir"
      : `Click any country in ${theRegion(item.name)}`),
    judge(item, hit) {
      // Most of Oceania is atolls too small to see here, so its waters count too.
      if (item.name === "Oceania" && !countryOf(hit.feature) &&
        hit.lat >= -50 && hit.lat <= 25 && (hit.lng >= 110 || hit.lng <= -130)) return { ok: true };
      const { name, hint } = clickedCountry(hit);
      return hint ? { hint } : { ok: item.members.includes(name), clicked: countryName(name), that: countryName(name), area: name };
    },
    show(item, { ok, hit, area }) {
      quiz.now.fills.push(...paintCountries(item.members, color(ok ? "map-correct-area" : "map-target")));
      if (!ok) showWrongArea(countryFeatures.get(area), hit);
      else if (area) quiz.now.fills.push(...paintCountries([area], color("map-correct")));
      return {
        detail: item.name === "Kashmir" ? "The countries in gold all claim Kashmir."
          : `The countries in gold are in ${theRegion(item.name)}.`,
        look: { features: item.members.map((n) => countryFeatures.get(n)[0]) }, minSize: 40,
      };
    },
  },

  // Development levels
  hdi: {
    next: "Next country",
    items: () => shuffle(Object.entries(HDI_TIERS).flatMap(([tier, names]) => asked(names).map((name) => ({ name, tier })))),
    title: (item) => countryName(item.name),
    prompt: (item) => `What is the HDI level of ${countryName(item.name)}?`,
    ask: (item) => askAbout(countryFeatures.get(item.name)),
    choices: () => HDI_LEVELS.map((l) => ({ value: l.tier, name: l.name })),
    answer: (item) => item.tier,
    show(item) {
      const level = HDI_LEVELS.find((l) => l.tier === item.tier), features = countryFeatures.get(item.name);
      for (const f of features) quiz.shown.fills.set(f, color(level.color));
      quiz.now = nothing();
      markIfTiny(features[0], "target");
      const name = countryName(item.name);
      return { label: labelArea(features[0], name), title: `Not quite. ${name} is ${lowerFirst(level.name)}.` };
    },
  },

  // Climate and agriculture: click it. Each zone keeps its color once
  // answered, so the class map fills in as they go.
  zone: {
    next: "Next question",
    items: (cat) => shuffle([...ZONE_MAPS[cat.dataKey].zones]),
    title: (item) => item.name,
    prompt: (item) => `Click ${quiz.cat.dataKey === "climate" ? "" : "an area of "}${theZone(item)}`,
    judge(item, hit) {
      const near = zonesNear(zoneGrid(quiz.cat.dataKey), hit.lat, hit.lng)
        .map((i) => ZONE_MAPS[quiz.cat.dataKey].zones[i]);
      if (!near.length) return { hint: "There's no zone there. Click on land." };
      const ok = near.includes(item);
      return ok ? { ok } : { ok, clicked: lowerFirst(near[0].name), that: theZone(near[0]) };
    },
    show(item, { ok, hit, clicked }) {
      showZone(item, !ok);
      if (ok) addLabel([hit.lng, hit.lat], item.name, { centered: true });
      else markClick(hit, `You clicked ${clicked}`);
      return { detail: `The outlined areas are ${theZone(item)}.`, wide: true };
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
      MapView.frame({ areas: [area] }, { zoomLimit: 2.2 });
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
  },

  // US crops: find every top state, one crop at a time
  crop: {
    next: "Next state",
    items: () => shuffle(Object.values(US_CROPS))
      .flatMap((crop) => Object.keys(crop.states).map(() => ({ crop, state: null }))),
    title: (item) => `${item.state} (${item.crop.name})`,
    found: (crop) => quiz.items.filter((i) => i.crop === crop && i.state).map((i) => i.state),
    prompt(item) {
      return `Click a top ${item.crop.name} state (${this.found(item.crop).length + 1} of ${Object.keys(item.crop.states).length})`;
    },
    ask(item) {
      const previous = quiz.items[quiz.index - 1];
      if (previous && previous.crop !== item.crop) quiz.shown.fills.clear();
    },
    judge(item, hit) {
      const { name, hint } = clickedState(hit);
      if (hint) return { hint };
      if (this.found(item.crop).includes(name)) return { hint: `${name} is already marked. Find another.` };
      return { ok: name in item.crop.states, clicked: name };
    },
    show(item, { ok, hit, clicked }) {
      const ranking = Object.keys(item.crop.states), found = this.found(item.crop);
      item.state = ok ? clicked : ranking.find((s) => !found.includes(s));
      const feature = stateFeatures.get(item.state);
      if (!ok) showWrongArea([stateFeatures.get(clicked)], hit);
      showArea([feature], ok);
      const label = labelArea(feature, item.state);
      const rank = `${ORDINALS[ranking.indexOf(item.state)]}, with ${item.crop.states[item.state].toLocaleString("en-US")} million bushels`;
      return {
        label,
        title: `Not quite. ${clicked} isn't a top ${item.crop.name} state.`,
        detail: `The biggest one left was ${item.state}: ${rank}.`,
        note: ok ? `${item.state} is ${rank}` : null,
      };
    },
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
    title: (item) => item.name,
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
      quiz.now = nothing();
      if (level) quiz.shown.fills.set(feature, color(level.color));
      const crops = cropsOf(item.name).map((id) => US_CROPS[id].name);
      return {
        label: labelArea(feature, item.name),
        title: crops.length ? `Not quite. ${item.name} is a top state for ${listOf(crops)}.`
          : `Not quite. ${item.name} isn't a top state for any of them.`,
      };
    },
  },
};

// ------------------------------------------------------------
// Playing
// ------------------------------------------------------------
function startView(animate = true) {
  if (quiz.cat.continent) MapView.fitView(quiz.cat.view, { cover: false, animate, pad: 16 });
  else MapView.fitWhole({ animate });
}

function startQuiz(cat) {
  stopQuiz();
  quiz = newQuiz(cat);
  quiz.items = quiz.mode.items(cat);
  $("choices").hidden = !quiz.mode.choices;
  $("stage").classList.toggle("picking", Boolean(quiz.mode.picking));
  showScreen("quiz", cat.title);
  MapView.use(cat.map || "world");
  if (quiz.mode.start) quiz.mode.start();
  startView(false);
  ask();
}

function stopQuiz() {
  if (quiz) clearTimeout(quiz.timer);
  quiz = null;
  $("stage").classList.remove("picking", "answered");
  hint(null);
}

function ask() {
  const item = quiz.items[quiz.index], { mode } = quiz;
  quiz.phase = "asking";
  clearNow();
  $("stage").classList.remove("answered");
  $("prompt").textContent = mode.prompt(item);
  $("tally-position").textContent = `${quiz.index + 1} of ${quiz.items.length}`;
  showProgress(quiz.index);

  $("feedback").hidden = true;
  $("dock").hidden = !mode.choices;
  if (mode.choices) {
    quiz.options = mode.choices(item);
    $("choices").replaceChildren(...quiz.options.map((option) => {
      const button = el("button", "button secondary touch choice", option.name);
      button.type = "button";
      button.addEventListener("click", () => pick(option));
      return button;
    }));
    if (mode.multi) {
      const check = el("button", "button primary touch", "Check answer");
      check.type = "button";
      check.id = "check";
      check.addEventListener("click", checkSelected);
      $("choices").append(check);
      select([]);
    }
  }
  measureDock();
  if (mode.ask) mode.ask(item);
  drawQuiz();
}

function onMapClick(hit) {
  if (!quiz) return;
  if (quiz.phase === "answered" && Date.now() - quiz.answeredAt > DOUBLE_CLICK_MS) {
    next();
  } else if (quiz.phase === "asking" && !quiz.mode.choices &&
    Date.now() - quiz.zoomedAt > ZOOM_MS && !MapView.isComingCloser()) {
    const verdict = quiz.mode.judge(quiz.items[quiz.index], hit);
    if (!verdict.hint) return answer({ ...verdict, hit });
    hint(verdict.hint);
    if (verdict.closer) {
      quiz.zoomedAt = Date.now();
      quiz.viewBefore = quiz.viewBefore || MapView.snapshot(); // next() goes back to it
      MapView.comeCloser(hit.x, hit.y);
    }
  }
}

const choiceButtons = () => [...$("choices").querySelectorAll(".choice")];

// A choice was clicked, or its number pressed
function pick(option) {
  if (!quiz || quiz.phase !== "asking") return;
  if (!quiz.mode.multi) return choose([option]);
  const { selected } = quiz;
  select(selected.includes(option) ? selected.filter((o) => o !== option)
    : option.alone ? [option] : [...selected.filter((o) => !o.alone), option]);
}

const BOX = "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z";

function select(options) {
  quiz.selected = options;
  choiceButtons().forEach((button, i) => {
    const on = options.includes(quiz.options[i]);
    button.setAttribute("aria-pressed", on);
    button.replaceChildren(icon(on ? `${BOX}m4 9 2 2 4-4` : BOX), quiz.options[i].name);
  });
  $("check").disabled = !options.length;
}

function checkSelected() {
  if (quiz && quiz.phase === "asking" && quiz.selected.length) {
    choose(quiz.options.filter((o) => quiz.selected.includes(o))); // in the order they're listed
  }
}

function choose(chosen) {
  const right = [quiz.mode.answer(quiz.items[quiz.index])].flat();
  choiceButtons().forEach((button, i) => {
    const option = quiz.options[i], isRight = right.includes(option.value);
    button.disabled = true;
    button.replaceChildren(option.name);
    if (isRight) {
      button.classList.add("right");
      button.prepend(icon("m5 12 5 5L20 7"));
    } else if (chosen.includes(option)) {
      button.classList.add("wrong");
      button.prepend(icon("M18 6 6 18M6 6l12 12"));
    }
  });
  if (quiz.mode.multi) $("check").remove();
  answer({
    ok: chosen.length === right.length && chosen.every((o) => right.includes(o.value)),
    chose: listOf(chosen.map((o) => lowerFirst(o.name))),
  });
}

function answer(verdict) {
  const item = quiz.items[quiz.index], { ok, that, clicked, chose, hit } = verdict;
  quiz.phase = "answered";
  quiz.answeredAt = Date.now();
  hint(null);

  const shown = quiz.mode.show(item, verdict);
  if (ok) {
    quiz.correct++;
  } else {
    quiz.missed.push({
      item, title: quiz.mode.title(item), label: shown.label, look: shown.look,
      instead: chose ? `you chose ${chose}` : clicked ? `you clicked ${clicked}` : "",
    });
  }
  $("stage").classList.add("answered");
  showProgress(quiz.index + 1);

  const title = ok ? "Correct" : shown.title || (that ? `Not quite. That was ${sentence(that)}` : "Not quite.");
  const note = shown.note ? sentence(shown.note) : "";
  const detail = ok ? note : [shown.detail, note].filter(Boolean).join(" ");
  $("announce").textContent = `${sentence(title)} ${detail}`;

  if (!ok || note) {
    $("dock").classList.toggle("wrong", !ok);
    $("feedback-title").textContent = title;
    $("feedback-detail").textContent = detail;
    $("feedback-detail").hidden = !detail;
    $("next").textContent = quiz.index + 1 < quiz.items.length ? quiz.mode.next : "See results";
    $("feedback").hidden = $("dock").hidden = false;
    measureDock();
  }

  drawQuiz();
  if (ok) {
    quiz.timer = setTimeout(next, note ? NOTE_PAUSE_MS : PAUSE_MS);
  } else {
    lookAtAnswer(shown, hit);
    if (!hit) $("next").focus({ preventScroll: true }); // the choice they were on is now disabled
  }
}

// Moves the map only if the answer would otherwise be off screen, too small,
// or too close to the wrong one to tell apart. next() moves it back.
function lookAtAnswer({ look, wide, apart, minSize = 0 }, hit) {
  const before = MapView.snapshot();
  if (wide) {
    MapView.fitWhole();
  } else if (apart && (MapView.hardToSee({ points: apart }, 60) || MapView.hardToSee(look, 0))) {
    MapView.frame({ points: apart }, { zoomLimit: 9 });
  } else if (!apart && look && MapView.hardToSee(look, minSize)) {
    MapView.frame({ ...look, points: [...(look.points || []), ...(hit ? [[hit.lng, hit.lat]] : [])] });
  } else {
    return;
  }
  quiz.viewBefore = quiz.viewBefore || before;
}

function next() {
  if (!quiz || quiz.phase !== "answered") return;
  clearTimeout(quiz.timer);
  if (quiz.viewBefore && !quiz.mode.choices) MapView.restore(quiz.viewBefore);
  quiz.viewBefore = null;
  quiz.index++;
  if (quiz.index < quiz.items.length) ask();
  else finish();
}

function showProgress(done) {
  $("tally-correct").textContent = `${quiz.correct} correct`;
  $("progress").setAttribute("aria-valuenow", done);
  $("progress").setAttribute("aria-valuemax", quiz.items.length);
  $("progress").firstElementChild.style.width = `${(done / quiz.items.length) * 100}%`;
}

// Tells the map how much of itself the dock covers
function measureDock() {
  const height = $("dock").offsetHeight; // 0 when hidden
  $("stage").style.setProperty("--dock-height", `${height}px`);
  MapView.setInsets({ bottom: height });
}

let hintTimer = null;
function hint(text) {
  clearTimeout(hintTimer);
  $("hint").hidden = !text;
  $("hint").textContent = text || "";
  if (text) hintTimer = setTimeout(() => hint(null), 2200);
}

// ------------------------------------------------------------
// Results
// ------------------------------------------------------------
function finish() {
  const { cat, mode, correct, items, missed } = quiz;
  // 199 of 200 is not 100%.
  const pct = correct === items.length ? 100 : Math.min(99, Math.round((correct / items.length) * 100));
  const before = bestScore(scoreId(cat.id));
  saveBest(scoreId(cat.id), pct);

  quiz.phase = "done";
  clearNow();

  $("results-quiz").textContent = cat.title;
  $("results-score").textContent = `${correct} of ${items.length}`;
  $("results-accuracy").textContent = `${pct}%`;
  $("results-time").textContent = formatTime(Math.round((Date.now() - quiz.startedAt) / 1000));
  $("results-best").textContent = before !== null && pct > before ? `${pct}%, up from ${before}%` : `${Math.max(pct, before || 0)}%`;
  $("missed").hidden = !missed.length;
  $("missed-list").replaceChildren(...missed.map(({ title, instead }) => {
    const row = el("li");
    row.append(el("strong", "", title), el("span", "", instead));
    return row;
  }));

  // The map shows the whole quiz, answered.
  const answers = (cls, right, wrong) => [["Correct", right, cls], ["Missed", wrong, cls]];
  let legend = null;
  if (mode === MODES.hdi) {
    legend = HDI_LEVELS.map((l) => [l.name, l.color, "swatch"]);
  } else if (mode === MODES.crop || mode === MODES["crop-choice"]) {
    legend = CROP_LEVELS.map((l) => [l.name, l.color, "swatch"]);
    quiz.shown.fills = new Map(cropFills());
  } else if (mode === MODES.city || mode === MODES.point || mode === MODES.waterway) {
    legend = answers("dot-swatch", "map-correct", "map-wrong");
  } else if (mode !== MODES.zone && mode !== MODES["zone-choice"]) {
    legend = answers("swatch", "map-correct-area", "map-wrong-area");
  }
  if (mode === MODES.region) {
    const wrong = new Set(missed.map((m) => m.item));
    const paintAll = (list, name) => paintCountries(list.flatMap((i) => i.members), color(name));
    quiz.now.fills = [...paintAll(items.filter((i) => !wrong.has(i)), "map-correct-area"), ...paintAll([...wrong], "map-wrong-area")];
  }
  quiz.now.labels = missed.filter((m) => m.label).map((m) => ({ ...m.label, keep: false }));

  $("stage").classList.remove("picking", "answered");
  $("dock").hidden = true;
  showScreen("results", cat.title);
  showLegend(legend);
  measureDock();
  MapView.setObstacles(() => boxesOf(["legend", "zoom"]));
  drawQuiz();

  const looks = missed.map((m) => m.look).filter(Boolean);
  const points = looks.flatMap((l) => l.points || []), features = looks.flatMap((l) => l.features || []);
  if (looks.length && looks.length === missed.length && missed.length <= 12 && mode !== MODES.region) {
    MapView.frame({ points, features }, { zoomLimit: 4 });
  } else {
    startView();
  }
}

function showLegend(entries) {
  $("legend").hidden = !entries;
  $("legend").replaceChildren(...(entries || []).map(([name, token, cls]) => swatchItem(name, `var(--${token})`, cls)));
}

function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// ------------------------------------------------------------
// Home
// ------------------------------------------------------------
function countItems(cat) {
  switch (cat.type) {
    case "point": return POINT_QUIZZES[cat.dataKey].length;
    case "city": return CITY_QUIZZES[cat.dataKey].length;
    case "waterway": return CHOKEPOINTS.length;
    case "zone": return ZONE_MAPS[cat.dataKey].zones.length;
    case "region": return Object.keys(WORLD_REGIONS).length;
    case "hdi":
    case "country": return countryNames(cat).length;
    default: return "";
  }
}

const withBest = (text, best) => (best === null ? text : `${text}, best ${best}%`);

// For countries, the score on the whole world. For the others with two ways
// to play, the better one.
function categoryBest(cat) {
  const ids = !cat.subs ? [cat.id] : cat.type === "country" ? ["countries_all"] : cat.subs.map((s) => s.id);
  const scores = ids.map((id) => bestScore(scoreId(id))).filter((s) => s !== null);
  return scores.length ? Math.max(...scores) : null;
}

const withCount = (text, cat) => text.replace("{n}", countItems(cat));
const metaLine = (cat) => withBest(withCount(cat.meta || `{n} ${cat.units}`, cat), categoryBest(cat));

function makeRow(id, name, meta, withPicture) {
  const row = el("a", "row"), text = el("span");
  row.href = `#${id}`;
  row.dataset.id = id;
  text.append(el("strong", "", name), el("small", "", meta));
  if (withPicture) row.append(el("canvas"));
  row.append(text);
  return row;
}

let previewed = "chokepoints";
let preview = null; // on the home screen or a menu: { cat, view, ... } with fitView's options
let homeSeen = false;

function buildHome() {
  for (const semester of ["spring", "fall"]) {
    $(`rows-${semester}`).replaceChildren(...CATEGORIES.filter((c) => c.semester === semester)
      .map((c) => makeRow(c.id, c.name, metaLine(c), true)));
  }
  onRest($("home"), (id) => {
    if (id === previewed) return; // they may have moved the map: leave it where it is
    previewed = id;
    previewOnHome();
  });
}

// Calls back when someone settles on a row, by mouse or keyboard. The mouse has
// to stop there, because it passes over other rows on its way to the map, and
// when a drag of the map ends up over the list.
function onRest(root, callback) {
  let timer = null, last = null;
  const wait = (row, ms) => {
    clearTimeout(timer);
    if (row) timer = setTimeout(() => callback(row.dataset.id), ms);
  };
  const follow = (e) => {
    if (e.pointerType !== "mouse") return;
    const row = e.target.closest(".row"), { clientX: x, clientY: y } = e;
    if (last && last.row === row && Math.hypot(x - last.x, y - last.y) < 8) return;
    last = { row, x, y };
    wait(e.buttons ? null : row, 80);
  };
  root.addEventListener("pointerover", follow);
  root.addEventListener("pointermove", follow);
  root.addEventListener("pointerleave", () => { clearTimeout(timer); last = null; });
  root.addEventListener("focusin", (e) => wait(e.target.closest(".row"), 0));
}

function showHome() {
  for (const row of $("home").querySelectorAll(".row")) {
    row.querySelector("small").textContent = metaLine(QUIZZES[row.dataset.id]);
  }
  showScreen("home");
  previewOnHome(homeSeen); // the first time there's nothing to fly from
  homeSeen = true;
  drawThumbnails();
}

function previewOnHome(animate = true) {
  if (!mapReady || $("app").dataset.screen !== "home") return;
  const cat = QUIZZES[previewed];
  for (const row of $("home").querySelectorAll(".row")) row.classList.toggle("shown", row.dataset.id === previewed);
  $("caption").querySelector("h2").textContent = cat.name;
  $("caption").querySelector("p").textContent = (!includeSmall && cat.aboutWithout) || cat.about;
  if (MapView.use(cat.map || "world")) animate = false; // nothing to fly from
  measureDock();
  MapView.setObstacles(() => boxesOf(["caption", "zoom"]));
  drawOverview(cat);
  // One that shows everything from the start has to be clear of the caption, and
  // the states also need room for the names in the ocean.
  const showAll = cat.showAll || !cat.view;
  preview = {
    cat, view: cat.view, cover: !showAll,
    below: showAll ? $("caption").offsetHeight + 32 : 0, right: cat.type === "state" ? 76 : 0,
  };
  fitPreview(animate);
}

function drawOverview(cat) {
  const { paint, marks } = overview(cat);
  MapView.paint(paint);
  MapView.marks(marks);
}

// Where the map starts, before anyone moves it
function fitPreview(animate = true) {
  MapView.fitView(preview.view, { ...preview, animate });
}

// Where the plates lying on the map are, in map pixels
function boxesOf(ids) {
  const stage = $("stage").getBoundingClientRect(), gap = 8;
  return ids.map((id) => $(id).getBoundingClientRect()).filter((r) => r.width)
    .map((r) => [r.left - stage.left - gap, r.top - stage.top - gap, r.right - stage.left + gap, r.bottom - stage.top + gap]);
}

function cropFills() {
  return CROP_LEVELS.flatMap((l) => paintStates([...stateFeatures.keys()].filter((s) => cropOf(s) === l.crop), color(l.color)));
}

// The deserts as areas to paint, made once because MapView keeps what it draws
// by area. Edges get points along them, or smoothing would cut the corners.
let desertAreas = null;
function desertZones() {
  desertAreas = desertAreas || POINT_QUIZZES.deserts.map(({ name, outline }) => {
    const rings = outline.map(flip).map((ring) => {
      const points = d3.pairs([...ring, ring[0]]).flatMap(([a, b]) => {
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
        return d3.range(n).map((i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
      });
      return [...points, points[0]];
    });
    return { areas: [{ rings }], isDesert: name !== "Sahel" && name !== "Siberia" };
  });
  return desertAreas.map(({ areas, isDesert }) => ({ areas, color: color(isDesert ? "map-target" : "region-sage") }));
}

// Every country in a region, in its region's color, darker if it's in two
function regionFills() {
  const regionsOf = d3.rollup(Object.entries(WORLD_REGIONS).flatMap(([region, names]) => names.map((name) => [name, region])),
    (pairs) => pairs.map(([, region]) => region), ([name]) => name);
  const byColor = d3.rollup(regionsOf, (entries) => entries.map(([name]) => name),
    ([, regions]) => `region-${REGION_LOOKS[regions[0]].color}${regions.length > 1 ? "-dark" : ""}`);
  return [...byColor].flatMap(([token, names]) => paintCountries(names, color(token)));
}

// Everything a quiz covers, labeled
function overview(cat) {
  const paint = {}, dots = [], lines = [], labels = [];
  const label = (at, text, extra) => labels.push({ at, text, cls: cat.water ? "water" : "", ...extra });
  const labelAreas = (entries) => entries.forEach(([name, f]) => label(MapView.centerOf(f), name, { centered: true }));

  switch (cat.type) {
    case "zone":
      paint.zones = ZONE_MAPS[cat.dataKey].zones;
      paint.softBorders = true;
      break;
    case "crop":
      paint.fills = cropFills();
      labelAreas([...cropStates("corn"), ...cropStates("wheat")].map((s) => [s, stateFeatures.get(s)]));
      break;
    case "city":
      for (const c of CITY_QUIZZES[cat.dataKey]) {
        dots.push({ at: [c.lng, c.lat], r: 5 });
        label([c.lng, c.lat], shortName(c.name));
      }
      break;
    case "waterway":
      for (const c of CHOKEPOINTS) {
        lines.push({ path: flip(c.points) });
        label(anchorOf(c), c.name, { gap: 14 });
      }
      break;
    case "point":
      if (cat.id === "deserts") {
        paint.zones = desertZones();
      } else if (cat.id === "bodies_of_water") {
        paint.sea = color("map-deep-sea");
        paint.waterline = color("map-deep-waterline");
      }
      for (const p of POINT_QUIZZES[cat.dataKey]) {
        const paths = linesOf(p);
        lines.push(...paths.map((path) => ({ path, cls: isReference(p) ? "reference" : "" })));
        if (p.inland) dots.push({ at: anchorOf(p), r: 5 });
        label(p.type === "hline" ? [-28, p.lat] : anchorOf(p), p.name, {
          gap: 14, centered: !paths.length && !p.inland, onLine: p.type === "hline", ...(p.type === "ocean" ? { cls: "water" } : {}),
        });
      }
      break;
    case "country": {
      paint.fills = cat.continent ? paintCountries(countryNames(cat), color("map-target")) : [];
      dots.push(...ringsFor(countryNames(cat)));
      const features = countryNames(cat).map((name) => countryFeatures.get(name)[0]);
      for (const f of d3.sort(features, (f) => -MapView.wholeSize(f))) { // the largest get first pick of the space
        label(spotOf(f), countryOf(f), MapView.isTiny(f) ? { gap: 9 } : { centered: true });
      }
      break;
    }
    case "region":
      paint.fills = regionFills();
      for (const [name, look] of Object.entries(REGION_LOOKS)) label(look.at, look.label || name, { centered: true });
      break;
    case "hdi":
      paint.fills = HDI_LEVELS.flatMap((l) => paintCountries(asked(HDI_TIERS[l.tier]), color(l.color)));
      break;
    case "state":
      // From north to south, the order that leaves room for the most names
      for (const [name, f] of d3.sort(stateFeatures, ([, f]) => -MapView.centerOf(f)[1])) {
        label(MapView.centerOf(f), name, { centered: true, inside: f, aside: STATE_SPOTS[name] });
      }
      break;
  }
  return { paint, marks: { dots, lines, labels } };
}

// The picture beside each name on the home screen. They're drawn one at a time,
// so that the page never stops for long. A canvas on a hidden screen has no size
// to draw at, so if another screen opens the rest wait for showHome().
const undrawn = [...CATEGORIES];
let thumbnailQueued = false;

function drawThumbnails() {
  if (thumbnailQueued || !undrawn.length) return;
  thumbnailQueued = true;
  whenIdle(() => {
    thumbnailQueued = false;
    if ($("app").dataset.screen !== "home") return;
    if (MapView.isMoving()) {
      setTimeout(drawThumbnails, 100);
    } else {
      drawThumbnail(undrawn.shift());
      drawThumbnails();
    }
  });
}

// One telling detail
function drawThumbnail(cat) {
  const ink = color("ink"), gold = color("map-target");
  const picture = { map: cat.map, view: cat.thumb, paint: {}, lines: [], dots: [] };
  const goldLines = (items) => items.flatMap(linesOf).map((path) => ({ path, color: gold, casing: ink, width: 2 }));
  switch (cat.id) {
    case "chokepoints": picture.lines = goldLines(CHOKEPOINTS); break;
    case "mountains":
    case "rivers": picture.lines = goldLines(POINT_QUIZZES[cat.id]); break;
    case "general":
      picture.lines = POINT_QUIZZES.general.flatMap(linesOf).map((path) => ({ path, color: ink, width: 1.2 }));
      break;
    case "countries": picture.paint.fills = paintCountries(["Germany"], gold); break;
    case "regions": picture.paint.fills = paintCountries(WORLD_REGIONS.Scandinavia, gold); break;
    case "us_states": picture.paint.fills = paintStates(["Utah"], gold); break;
    default:
      if (cat.type === "city") {
        picture.dots = CITY_QUIZZES[cat.dataKey].map((c) => ({ at: [c.lng, c.lat], r: cat.map === "us" ? 1.8 : 2.8, color: ink }));
      } else {
        picture.paint = overview(cat).paint;
      }
  }
  MapView.thumbnail($("home").querySelector(`[data-id="${cat.id}"] canvas`), picture);
}

// ------------------------------------------------------------
// Menus: choosing a way to play, or a continent
// ------------------------------------------------------------
function showMenu(cat) {
  $("menu-title").textContent = cat.name;
  $("small").hidden = !asksCountries(cat);
  $("menu-choices")[cat.type === "country" ? "after" : "before"]($("small")); // below the continents
  $("include-small").checked = includeSmall;
  fillMenu(cat);
  buildKey(cat);
  showScreen("menu", cat.name);
  previewOnMenu(cat, false);
  for (const s of cat.subs) MapView.getReady(s.map || cat.map || "world");
}

function onSmallChange() {
  includeSmall = $("include-small").checked;
  localStorage.setItem(SMALL_KEY, includeSmall ? "yes" : "no");
  fillMenu(QUIZZES[location.hash.slice(1)]);
  drawOverview(preview.cat); // they may have moved the map: leave it where it is
}

// The parts that depend on the checkbox: counts and best scores
function fillMenu(cat) {
  $("menu-intro").textContent = withCount(cat.intro, cat);
  if (asksCountries(cat)) {
    const small = allCountries(cat).filter((n) => SMALL_COUNTRIES.includes(n));
    $("small-note").textContent = `${small.length} countries, such as Fiji, Malta and San Marino`;
  }

  if (cat.type === "country") {
    const rows = el("div", "rows");
    rows.append(...cat.subs.map((s) =>
      makeRow(s.id, s.name, withBest(`${countItems(QUIZZES[s.id])} countries`, bestScore(scoreId(s.id))))));
    onRest(rows, (id) => { if (preview.cat !== QUIZZES[id]) previewOnMenu(QUIZZES[id]); });
    $("menu-choices").replaceChildren(rows);
  } else {
    $("menu-choices").replaceChildren(...cat.subs.map((s, i) => {
      const best = bestScore(scoreId(s.id)), section = el("section", "mode"), start = el("div", "start");
      const link = el("a", `button ${i ? "secondary" : "primary"}`, "Start");
      link.href = `#${s.id}`;
      link.setAttribute("aria-label", `Start: ${lowerFirst(s.name)}`);
      start.append(link, el("span", "best", best === null ? "Not tried yet" : `Best ${best}%`));
      section.append(el("h2", "ml-heading-md", s.name), el("p", "", s.about), start);
      return section;
    }));
  }
}

function previewOnMenu(cat, animate = true) {
  if ($("app").dataset.screen !== "menu") return;
  if (MapView.use(cat.map || "world")) animate = false; // nothing to fly from
  measureDock();
  MapView.setObstacles(() => boxesOf(["zoom"]));
  drawOverview(cat);
  const view = cat.subs && cat.type === "country" ? QUIZZES.countries_all.view : cat.view;
  preview = { cat, view, cover: false, pad: 16 };
  fitPreview(animate);
}

function buildKey(cat) {
  const key = $("key");
  key.hidden = cat.type === "country";
  key.classList.toggle("outlined", cat.type === "hdi");
  key.replaceChildren();
  if (key.hidden) return;
  const newColumn = () => key.appendChild(el("div"));
  const swatches = (items) => {
    const list = el("ul");
    list.append(...items.map(([name, background]) => swatchItem(name, background, "swatch")));
    return list;
  };

  if (cat.type === "crop") {
    newColumn().append(el("h3", "", "Top 10 state for"),
      swatches(CROP_LEVELS.map((l) => [l.name, `var(--${l.color})`])));
    for (const crop of Object.values(US_CROPS)) {
      newColumn().append(el("h3", "", `${upperFirst(crop.name)}, biggest first`),
        el("p", "", Object.keys(crop.states).join(", ")));
    }
    return;
  }

  if (cat.type === "hdi") {
    for (const l of HDI_LEVELS) newColumn().append(swatches([[`${l.name}, ${l.range}`, `var(--${l.color})`]]));
    newColumn().append(swatches([["Not in this quiz", "var(--map-land)"]]));
    return;
  }

  // A group of one goes under the group before it.
  const alone = { "Highland": "Mountains", "Little or no agriculture": "Elsewhere" };
  let column = null;
  for (const [group, zones] of d3.group(ZONE_MAPS[cat.dataKey].zones, (z) => z.group)) {
    if (!alone[group]) column = newColumn();
    column.append(el("h3", "", alone[group] || group.replace(" climates", "")), swatches(zones.map((z) => [z.name, z.color])));
  }
}

// ------------------------------------------------------------
// Best scores
// ------------------------------------------------------------
const SCORE_KEY = "mapstudy_best_";

// What a quiz's best is saved under: its id, or a second one while the checkbox
// makes the quiz shorter
function scoreId(id) {
  const cat = QUIZZES[id];
  const isShorter = asksCountries(cat) && countryNames(cat).length < allCountries(cat).length;
  return isShorter ? `${id}_no_small` : id;
}

function bestScore(id) {
  const value = localStorage.getItem(SCORE_KEY + id);
  return value === null ? null : Number(value);
}

function saveBest(id, pct) {
  const best = bestScore(id);
  if (best === null || pct > best) localStorage.setItem(SCORE_KEY + id, pct);
}

// Scores were once saved under a different prefix. Bring those along.
function keepOldScores() {
  for (const key of Object.keys(localStorage)) {
    const [, prefix, id] = key.match(/^([a-z]+_best_)(\w+)$/) || [];
    const pct = Number(localStorage.getItem(key));
    if (prefix && prefix !== SCORE_KEY && QUIZZES[id] && pct >= 0 && pct <= 100) saveBest(id, pct);
  }
}

// ------------------------------------------------------------
// Moving between screens
// ------------------------------------------------------------
let mapReady = false;
let homeScroll = 0;

function showScreen(name, title) {
  const app = $("app"), changed = app.dataset.screen !== name;
  // The page never scrolls: in one column all of #app does, otherwise the panel.
  const scroller = ONE_COLUMN.matches ? app : $("panel");
  if (app.dataset.screen === "home") homeScroll = scroller.scrollTop;
  app.dataset.screen = name;
  for (const id of ["home", "menu", "results"]) $(id).hidden = id !== name;
  if (name !== "menu") $("key").hidden = true;
  showLegend(null);
  MapView.setObstacles(() => []);
  document.title = title ? `${title} | APHG Map Test` : "APHG Map Test";

  setUpMap();
  scroller.scrollTop = name === "home" ? homeScroll : 0;
  MapView.resize();
  if (changed) (name === "quiz" ? $("prompt") : $(name).querySelector("h1")).focus({ preventScroll: true });
}

// On the home screen and menus the map is only for looking around. In one
// column, dragging on it has to scroll the column, except in a quiz.
const ONE_COLUMN = window.matchMedia("(max-width: 860px)");
function setUpMap() {
  const { screen } = $("app").dataset, explore = screen === "home" || screen === "menu";
  MapView.setInteractive(screen === "quiz" || !ONE_COLUMN.matches, { explore });
  $("zoom-all").setAttribute("aria-label", explore ? "Show original view" : "Show whole map");
}

function route() {
  stopQuiz();
  const cat = QUIZZES[location.hash.slice(1)];
  if (!cat) showHome();
  else if (cat.subs) showMenu(cat);
  else startQuiz(cat);
}

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------
function el(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function swatchItem(name, background, className) {
  const item = el("li"), swatch = el("span", className);
  swatch.style.background = background;
  item.append(swatch, name);
  return item;
}

function icon(d) {
  const make = (tag) => document.createElementNS("http://www.w3.org/2000/svg", tag);
  const svg = make("svg"), path = make("path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", d);
  svg.append(path);
  return svg;
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// ------------------------------------------------------------
// Start
// ------------------------------------------------------------
const OUTSIDE_THE_STATES = new Set([
  "American Samoa", "Guam", "Commonwealth of the Northern Mariana Islands", "United States Virgin Islands",
]);

function onKey(event) {
  if (!quiz || event.metaKey || event.ctrlKey || event.altKey) return;
  const onControl = event.target.closest("button, a");
  if ((event.key === " " || event.key === "Enter") && !onControl && quiz.phase === "answered") {
    event.preventDefault();
    next();
  } else if (/^[1-4]$/.test(event.key) && quiz.mode.choices && quiz.phase === "asking") {
    pick(quiz.options[event.key - 1]);
  } else if (event.key === "Enter" && !onControl && quiz.mode.multi) {
    event.preventDefault(); // or it would press Next, which gets the focus after a miss
    checkSelected();
  }
}

async function init() {
  keepOldScores();
  buildHome();

  try {
    const [world, us] = await Promise.all([
      d3.json("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json"),
      d3.json("https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json"),
    ]);
    MapView.init($("stage"), {
      world, us, additions: MAP_ADDITIONS, merges: MAP_MERGES,
      includeState: (name) => !OUTSIDE_THE_STATES.has(name),
    });
  } catch (error) {
    console.error(error);
    document.body.classList.add("no-map");
    return;
  }
  indexFeatures();
  mapReady = true;

  MapView.onClick(onMapClick);
  $("quit").addEventListener("click", () => { location.hash = quiz.cat.parent ? quiz.cat.parent.id : ""; });
  $("next").addEventListener("click", next);
  $("again").addEventListener("click", () => startQuiz(quiz.cat));
  $("include-small").addEventListener("change", onSmallChange);
  $("zoom-in").addEventListener("click", () => MapView.zoomBy(1.8));
  $("zoom-out").addEventListener("click", () => MapView.zoomBy(1 / 1.8));
  $("zoom-all").addEventListener("click", () => (quiz ? MapView.fitWhole() : fitPreview()));
  document.addEventListener("keydown", onKey);
  window.addEventListener("hashchange", route);
  ONE_COLUMN.addEventListener("change", setUpMap);
  route();
}

init();
