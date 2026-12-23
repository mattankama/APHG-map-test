/* ============================================================
   judge.js — is this click a right answer?
   Goes by the question and by what the map says is around the click.
   No DOM and no map. test_geometry.js runs every kind of quiz.

   judgeClick(quiz, item, hit)
     quiz   { cat, items, leftOut }: its category, all of its questions, even those
            that aren't asked in practice, and the names of the countries it leaves
            out, often none
     item   the question
     hit    what was clicked, as MapView.describe() returns it

   returns one of
     { ok, picked, state }
            `picked` is what they chose: a place, city or zone from the data, or
            the name of a country or state. It's null if there's nothing to name,
            as in open water. `state` is only for crops: the state that this
            answer marks.
     { hint, closer }
            This can't be an answer, so say why and don't score it. With `closer`,
            zoom in on the click as well.
     null   The click was past the edge of the globe. Ignore it.
   ============================================================ */

function judgeClick(quiz, item, hit) {
  // Rings and dots near the edge can be clicked from outside it. Only the city quiz is
  // about its dots: in others they mark earlier answers, or are rings too far away.
  const target = quiz.cat.type === "city" ? hit.dot : hit.ring;
  if (hit.offGlobe && !target) return null;

  switch (quiz.cat.type) {
    case "point": return judgePlace(quiz, item, hit);
    case "waterway": return judgeWaterway(item, hit);
    case "city": return judgeCity(item, hit);
    case "country": return judgeCountry(quiz, item, hit);
    case "state": return judgeState(item, hit);
    case "region": return judgeRegion(item, hit);
    case "zone": return judgeZone(quiz, item, hit);
    case "crop": return judgeCrop(quiz, item, hit);
  }
}

const tooClose = (things) => ({ hint: `Several ${things} are close together here. Pick one now.`, closer: true });

// Some of the atlas's names end in a period already, such as "N. Mariana Is."
const sentence = (s) => (s.endsWith(".") ? s : `${s}.`);

// ------------------------------------------------------------
// Places, chokepoints and cities
// ------------------------------------------------------------
function judgePlace({ items }, item, hit) {
  const { lat, lng, kmPerPx } = hit;
  // Oceans and lines are easy enough to hit without the extra room on the screen.
  const covers = (i) => hitsPlace(i, lat, lng, !hit.feature) ||
    (i.type !== "ocean" && !isReference(i) && hitsOnScreen(i, items, lat, lng, kmPerPx));
  if (covers(item)) return { ok: true, picked: item };
  // A click can be close enough to several others. Name the closest, but not an ocean if
  // they mixed up two lines that cross it, and not a line if they mixed up two oceans.
  const others = items.filter(covers), alike = others.filter((i) => isReference(i) === isReference(item));
  const pool = alike.length || !isReference(item) ? alike : others;
  return { ok: false, picked: pool.length ? nearestPlace(pool, lat, lng) : null };
}

function judgeWaterway(item, hit) {
  const covers = (i) => hitsWaterway(i, CHOKEPOINTS, hit.lat, hit.lng, hit.kmPerPx);
  if (covers(item)) return { ok: true, picked: item };
  const near = nearestPlace(CHOKEPOINTS, hit.lat, hit.lng);
  return { ok: false, picked: covers(near) ? near : null };
}

// Each dot of a city quiz has its city as `item`.
function judgeCity(item, { dot, dotsCrowded }) {
  if (!dot) return { hint: "Click one of the dots." };
  if (dot.item !== item && dotsCrowded) return tooClose("cities");
  return { ok: dot.item === item, picked: dot.item };
}

// ------------------------------------------------------------
// Countries and states
// ------------------------------------------------------------

// What a click on a feature chooses: { name }, or { hint }
function chosenCountry(feature) {
  if (!feature) return { hint: "That's open water. Click a country." };
  const name = countryOf(feature);
  return name ? { name } : { hint: sentence(`This quiz doesn't include ${feature.properties.name}`) };
}

function chosenState(feature) {
  return feature ? { name: feature.properties.name } : { hint: "Click one of the states." };
}

function judgeCountry({ leftOut }, item, hit) {
  // A ring stands for its country, even inside another: Vatican City's is
  // bigger than Rome. So a click on it is right for Italy as well.
  if (countryOf(hit.feature) === item.name) return { ok: true, picked: item.name };
  if (hit.crowded) return tooClose("countries");
  const { name, hint } = chosenCountry(hit.ring || hit.near);
  if (hint) return { hint };
  if (leftOut.includes(name)) return { hint: sentence(`This quiz doesn't include ${countryName(name)}`) };
  return { ok: name === item.name, picked: name };
}

// D.C. has a ring, which is bigger than it is. So a click on the ring is right for the
// state under it as well.
function judgeState(item, hit) {
  if ([hit.feature, hit.ring].some((f) => f && f.properties.name === item.name)) return { ok: true, picked: item.name };
  if (hit.crowded) return tooClose("states");
  const { name, hint } = chosenState(hit.ring || hit.near);
  return hint ? { hint } : { ok: name === item.name, picked: name };
}

// Most of Oceania is atolls too small to see on the whole map, so its waters count too:
// the Pacific from Palau to Pitcairn, and all around Australia.
// Not the seas between the islands of Southeast Asia.
const isInOceaniasWaters = ({ lat, lng }) => lat >= -50 &&
  ((lng >= 130 && lat <= 21) || (lng >= 110 && lat <= -11) || (lng <= -130 && lat <= 15));

// Asks for any one of `members`. It has no rings, and always has the small countries.
function judgeRegion(item, hit) {
  const { name, hint } = chosenCountry(hit.near);
  if (!name && item.name === "Oceania" && isInOceaniasWaters(hit)) return { ok: true, picked: null };
  return hint ? { hint } : { ok: item.members.includes(name), picked: name };
}

// ------------------------------------------------------------
// Climate and agriculture zones
// ------------------------------------------------------------
const zoneGrids = {}; // decoded when first needed

// The zones of a map, "climate" or "agriculture", that a click there counts for,
// nearest first
function zonesAt(map, lat, lng) {
  if (!zoneGrids[map]) zoneGrids[map] = decodeZoneGrid(ZONE_MAPS[map].grid);
  return zonesNear(zoneGrids[map], lat, lng).map((i) => ZONE_MAPS[map].zones[i]);
}

function judgeZone({ cat }, item, hit) {
  const zones = zonesAt(cat.dataKey, hit.lat, hit.lng);
  if (!zones.length) return { hint: "There's no zone there. Click on land." };
  const ok = zones.includes(item);
  return { ok, picked: ok ? item : zones[0] };
}

// ------------------------------------------------------------
// US crops: any top state that hasn't been found
// ------------------------------------------------------------

// The top states already marked for a crop. app.js puts each answer's state on its item.
const statesFound = (items, crop) => items.filter((i) => i.crop === crop && i.state).map((i) => i.state);

function judgeCrop({ items }, { crop }, hit) {
  const { name, hint } = chosenState(hit.near), found = statesFound(items, crop);
  if (hint) return { hint };
  if (found.includes(name)) return { hint: `${name} is already marked. Find another.` };
  const ok = name in crop.states;
  // A miss marks the biggest one left.
  return { ok, picked: name, state: ok ? name : Object.keys(crop.states).find((s) => !found.includes(s)) };
}
