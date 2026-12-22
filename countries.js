/* ============================================================
   countries.js — what is a country, and what is it called?
   Goes by the lists in data.js. No DOM and no map, only a feature's
   id and name. test_geometry.js runs all of it.

   Everywhere else, a country is its name in COUNTRY_NAMES.
   ============================================================ */

// The map data shortens these to fit on small maps.
const COUNTRY_FULL_NAMES = {
  "Bosnia and Herz.": "Bosnia and Herzegovina", "Central African Rep.": "Central African Republic",
  "Dem. Rep. Congo": "Democratic Republic of the Congo", "Dominican Rep.": "Dominican Republic",
  "Eq. Guinea": "Equatorial Guinea", "Falkland Is.": "Falkland Islands", "Solomon Is.": "Solomon Islands",
};
const countryName = (name) => COUNTRY_FULL_NAMES[name] || name;

// The country that a feature of the map counts as, or null if it isn't a listed one.
// The atlas's ids are strings such as "004". Kosovo has none, so it is found by name.
const LISTED_COUNTRIES = new Set(Object.values(COUNTRY_NAMES));
function countryOf(feature) {
  if (!feature) return null;
  const { name } = feature.properties;
  if (COUNTRY_PARTS[name]) return COUNTRY_PARTS[name].of;
  return COUNTRY_NAMES[Number(feature.id)] || (LISTED_COUNTRIES.has(name) ? name : null);
}

// What the checkbox on the country and HDI pages leaves. See SMALL_COUNTRIES.
const withoutSmall = (names) => names.filter((n) => !SMALL_COUNTRIES.includes(n));
