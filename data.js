/* ============================================================
   data.js — All quiz data
   Sources: UNDP HDR 2026 (data year 2025), UN Statistics Division M49,
   UNISS (Sahel), Natural Earth (coordinates)
   ============================================================ */

// -----------------------------------------------------------
// ISO 3166-1 numeric code → country display name
//
// "All countries, yes, all of them": the 193 UN members, then Vatican City,
// Taiwan and Kosovo, and four territories large enough to be asked about
// (Greenland, New Caledonia, Puerto Rico, Falkland Islands).
//
// The State of Palestine (275) is not listed, although UN M49 and UNDP list it.
// That is the site owner's choice, not a source's. See COUNTRY_PARTS.
// -----------------------------------------------------------
const COUNTRY_NAMES = {
  4: "Afghanistan", 8: "Albania", 12: "Algeria", 24: "Angola", 32: "Argentina",
  36: "Australia", 40: "Austria", 31: "Azerbaijan", 44: "Bahamas", 50: "Bangladesh",
  56: "Belgium", 204: "Benin", 64: "Bhutan", 68: "Bolivia", 70: "Bosnia and Herz.",
  72: "Botswana", 76: "Brazil", 96: "Brunei", 100: "Bulgaria", 854: "Burkina Faso",
  108: "Burundi", 116: "Cambodia", 120: "Cameroon", 124: "Canada",
  140: "Central African Rep.", 148: "Chad", 152: "Chile", 156: "China",
  170: "Colombia", 178: "Congo", 180: "Dem. Rep. Congo", 188: "Costa Rica",
  384: "Côte d'Ivoire", 191: "Croatia", 192: "Cuba", 196: "Cyprus", 203: "Czechia",
  208: "Denmark", 262: "Djibouti", 214: "Dominican Rep.", 218: "Ecuador",
  818: "Egypt", 222: "El Salvador", 226: "Eq. Guinea", 232: "Eritrea",
  233: "Estonia", 231: "Ethiopia", 238: "Falkland Is.", 242: "Fiji", 246: "Finland",
  250: "France", 266: "Gabon", 270: "Gambia", 268: "Georgia", 276: "Germany",
  288: "Ghana", 300: "Greece", 304: "Greenland", 320: "Guatemala", 324: "Guinea",
  624: "Guinea-Bissau", 328: "Guyana", 332: "Haiti", 340: "Honduras",
  348: "Hungary", 352: "Iceland", 356: "India", 360: "Indonesia", 364: "Iran",
  368: "Iraq", 372: "Ireland", 376: "Israel", 380: "Italy", 388: "Jamaica",
  392: "Japan", 400: "Jordan", 398: "Kazakhstan", 404: "Kenya", 408: "North Korea",
  410: "South Korea", 414: "Kuwait", 417: "Kyrgyzstan", 418: "Laos", 428: "Latvia",
  422: "Lebanon", 426: "Lesotho", 430: "Liberia", 434: "Libya", 440: "Lithuania",
  442: "Luxembourg", 450: "Madagascar", 454: "Malawi", 458: "Malaysia",
  466: "Mali", 478: "Mauritania", 484: "Mexico", 498: "Moldova", 496: "Mongolia",
  499: "Montenegro", 504: "Morocco", 508: "Mozambique", 104: "Myanmar",
  516: "Namibia", 524: "Nepal", 528: "Netherlands", 540: "New Caledonia",
  554: "New Zealand", 558: "Nicaragua", 562: "Niger", 566: "Nigeria",
  578: "Norway", 512: "Oman", 586: "Pakistan", 591: "Panama",
  598: "Papua New Guinea", 600: "Paraguay", 604: "Peru", 608: "Philippines",
  616: "Poland", 620: "Portugal", 630: "Puerto Rico", 634: "Qatar",
  642: "Romania", 643: "Russia", 646: "Rwanda", 682: "Saudi Arabia",
  686: "Senegal", 688: "Serbia", 694: "Sierra Leone", 703: "Slovakia",
  705: "Slovenia", 90: "Solomon Is.", 706: "Somalia", 710: "South Africa",
  728: "South Sudan", 724: "Spain", 144: "Sri Lanka", 729: "Sudan",
  740: "Suriname", 748: "Eswatini", 752: "Sweden", 756: "Switzerland",
  760: "Syria", 158: "Taiwan", 762: "Tajikistan", 834: "Tanzania",
  764: "Thailand", 768: "Togo", 780: "Trinidad and Tobago", 788: "Tunisia",
  792: "Turkey", 795: "Turkmenistan", 800: "Uganda", 804: "Ukraine",
  784: "United Arab Emirates", 826: "United Kingdom", 840: "United States",
  858: "Uruguay", 860: "Uzbekistan", 862: "Venezuela", 704: "Vietnam",
  887: "Yemen", 894: "Zambia", 716: "Zimbabwe", 807: "North Macedonia",
  112: "Belarus", 51: "Armenia", 84: "Belize", 548: "Vanuatu", 626: "Timor-Leste",
  // Too small to see on a world map. The quiz marks each with a ring.
  20: "Andorra", 28: "Antigua and Barbuda", 48: "Bahrain", 52: "Barbados",
  132: "Cabo Verde", 174: "Comoros", 212: "Dominica", 308: "Grenada",
  296: "Kiribati", 438: "Liechtenstein", 462: "Maldives", 470: "Malta",
  584: "Marshall Islands", 480: "Mauritius", 583: "Micronesia", 492: "Monaco",
  520: "Nauru", 585: "Palau", 659: "Saint Kitts and Nevis", 662: "Saint Lucia",
  670: "Saint Vincent and the Grenadines", 882: "Samoa", 674: "San Marino",
  678: "São Tomé and Príncipe", 690: "Seychelles", 702: "Singapore", 776: "Tonga",
  798: "Tuvalu", 336: "Vatican City",
  // Not an ISO code: Kosovo has none, so the map finds it by name.
  983: "Kosovo"
};

// -----------------------------------------------------------
// Continent → country name groupings (for sub-category quizzes)
// Based on UN M49 geoscheme
// -----------------------------------------------------------
const CONTINENT_COUNTRIES = {
  africa: [
    "Algeria", "Angola", "Benin", "Botswana", "Burkina Faso", "Burundi",
    "Cameroon", "Central African Rep.", "Chad", "Congo", "Côte d'Ivoire",
    "Dem. Rep. Congo", "Djibouti", "Egypt", "Eq. Guinea", "Eritrea",
    "Eswatini", "Ethiopia", "Gabon", "Gambia", "Ghana", "Guinea",
    "Guinea-Bissau", "Kenya", "Lesotho", "Liberia", "Libya", "Madagascar",
    "Malawi", "Mali", "Mauritania", "Morocco", "Mozambique", "Namibia",
    "Niger", "Nigeria", "Rwanda", "Senegal", "Sierra Leone", "Somalia",
    "South Africa", "South Sudan", "Sudan", "Tanzania", "Togo", "Tunisia",
    "Uganda", "Zambia", "Zimbabwe", "Cabo Verde", "Comoros", "Mauritius",
    "São Tomé and Príncipe", "Seychelles"
  ],
  asia: [
    "Afghanistan", "Armenia", "Azerbaijan", "Bangladesh", "Bhutan", "Brunei",
    "Cambodia", "China", "Cyprus", "Georgia", "India", "Indonesia", "Iran",
    "Iraq", "Israel", "Japan", "Jordan", "Kazakhstan", "Kuwait", "Kyrgyzstan",
    "Laos", "Lebanon", "Malaysia", "Mongolia", "Myanmar", "Nepal", "North Korea",
    "Oman", "Pakistan", "Philippines", "Qatar", "Saudi Arabia",
    "South Korea", "Sri Lanka", "Syria", "Taiwan", "Tajikistan", "Thailand",
    "Timor-Leste", "Turkey", "Turkmenistan", "United Arab Emirates",
    "Uzbekistan", "Vietnam", "Yemen", "Bahrain", "Maldives", "Singapore"
  ],
  europe: [
    "Albania", "Austria", "Belarus", "Belgium", "Bosnia and Herz.", "Bulgaria",
    "Croatia", "Czechia", "Denmark", "Estonia", "Finland", "France", "Germany",
    "Greece", "Hungary", "Iceland", "Ireland", "Italy", "Latvia", "Lithuania",
    "Luxembourg", "Moldova", "Montenegro", "Netherlands", "North Macedonia",
    "Norway", "Poland", "Portugal", "Romania", "Russia", "Serbia", "Slovakia",
    "Slovenia", "Spain", "Sweden", "Switzerland", "Ukraine", "United Kingdom",
    "Andorra", "Kosovo", "Liechtenstein", "Malta", "Monaco", "San Marino",
    "Vatican City"
  ],
  north_america: [
    "Bahamas", "Belize", "Canada", "Costa Rica", "Cuba", "Dominican Rep.",
    "El Salvador", "Greenland", "Guatemala", "Haiti", "Honduras", "Jamaica",
    "Mexico", "Nicaragua", "Panama", "Puerto Rico", "Trinidad and Tobago",
    "United States", "Antigua and Barbuda", "Barbados", "Dominica", "Grenada",
    "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines"
  ],
  south_america: [
    "Argentina", "Bolivia", "Brazil", "Chile", "Colombia", "Ecuador",
    "Falkland Is.", "Guyana", "Paraguay", "Peru", "Suriname", "Uruguay",
    "Venezuela"
  ],
  oceania: [
    "Australia", "Fiji", "New Caledonia", "New Zealand", "Papua New Guinea",
    "Solomon Is.", "Vanuatu", "Kiribati", "Marshall Islands", "Micronesia",
    "Nauru", "Palau", "Samoa", "Tonga", "Tuvalu"
  ]
};

// Left out of the country and HDI quizzes when someone unchecks "Include small
// island countries and city-states", by continent. South America has none.
//
// In: the 30 smallest countries by area except Luxembourg, and six islands that
// are a little bigger: the Bahamas, Trinidad and Tobago, Fiji, New Caledonia, the
// Solomon Islands and Vanuatu.
// Not in: small countries on a mainland (Luxembourg, Brunei, Kosovo),
// larger islands (Cyprus, Jamaica, Timor-Leste), and the other island territories
// (Puerto Rico, Falkland Islands).
const SMALL_COUNTRIES = [
  "Cabo Verde", "Comoros", "Mauritius", "São Tomé and Príncipe", "Seychelles",
  "Bahrain", "Maldives", "Singapore",
  "Andorra", "Liechtenstein", "Malta", "Monaco", "San Marino", "Vatican City",
  "Antigua and Barbuda", "Bahamas", "Barbados", "Dominica", "Grenada",
  "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines",
  "Trinidad and Tobago",
  "Fiji", "Kiribati", "Marshall Islands", "Micronesia", "Nauru", "New Caledonia",
  "Palau", "Samoa", "Solomon Is.", "Tonga", "Tuvalu", "Vanuatu"
];

// Where a country's ring and name go, [lng, lat], if not on its largest
// island. Kiribati's is Kiritimati, but its capital and most of its people are
// 3,000 km west of there, in the Gilbert Islands.
const COUNTRY_SPOTS = { "Kiribati": [173, 1.4] };

// Where a state's name goes on the home map while the state is too narrow to hold
// it, [lng, lat]: off the coast, or north of the border. A line joins the two.
const STATE_SPOTS = {
  "Vermont": [-75.8, 46.5], "New Hampshire": [-72.1, 48.5],
  "Massachusetts": [-69.85, 41.65], "Rhode Island": [-70.2, 40.45],
  "Connecticut": [-71.1, 39.3], "New Jersey": [-72.6, 38.3],
  "Delaware": [-73.7, 37.2], "Maryland": [-74.4, 36.05],
  "District of Columbia": [-75.3, 34.9]
};

// The one UN member missing from the 1:50m map: Tuvalu, from Natural Earth's
// 1:10m countries (public domain). Coordinates are [lng, lat], as in GeoJSON.
const MAP_ADDITIONS = [{
  type: "Feature", id: "798", properties: { name: "Tuvalu" },
  geometry: {
    type: "MultiPolygon", coordinates: [
      [[[179.19, -8.542], [179.2008, -8.5301], [179.2044, -8.5183], [179.2008, -8.5099], [179.1972, -8.4981], [179.1972, -8.4812], [179.2008, -8.4609], [179.208, -8.4744], [179.208, -8.4981], [179.2152, -8.5116], [179.2188, -8.52], [179.208, -8.5301], [179.19, -8.542]]],
      [[[178.38, -8.0708], [178.3728, -8.0692], [178.3764, -8.0556], [178.3836, -8.0388], [178.3908, -8.0269], [178.38, -8.0708]]],
      [[[177.1524, -7.1978], [177.1524, -7.1945], [177.1488, -7.1911], [177.1488, -7.1877], [177.1524, -7.1945], [177.1524, -7.1995], [177.1524, -7.1978]]],
      [[[176.3136, -6.3029], [176.3208, -6.2894], [176.3244, -6.2894], [176.3208, -6.2945], [176.3136, -6.3029]]],
      [[[177.3432, -6.1205], [177.3396, -6.1138], [177.3396, -6.1104], [177.336, -6.1087], [177.3504, -6.1104], [177.3576, -6.1138], [177.3576, -6.1188], [177.3432, -6.1205]]],
      [[[176.1336, -5.6933], [176.1264, -5.6798], [176.13, -5.6781], [176.1408, -5.6866], [176.148, -5.7068], [176.1336, -5.6933]]],
      [[[179.9064, -9.3998], [179.9064, -9.4183], [179.9064, -9.42], [179.9028, -9.3998], [179.8992, -9.3862], [179.9028, -9.3879], [179.9064, -9.3998]]],
      [[[179.8668, -9.344], [179.874, -9.3474], [179.8776, -9.3609], [179.8776, -9.3626], [179.8704, -9.3508], [179.8668, -9.344]]],
      [[[178.6824, -7.4917], [178.668, -7.463], [178.6644, -7.4545], [178.6896, -7.4748], [178.6932, -7.4832], [178.6932, -7.4933], [178.6932, -7.4984], [178.6824, -7.4917]]]
    ]
  }
}];

// Separate on the 1:50m map, but scored as part of another country. The keys are
// the atlas's own names.
//   of        the country they count as, as in COUNTRY_NAMES
//   noBorder  all their land joins that country's, with no border between them.
//             The map finds both by name, so `of` has to be the atlas's name too.
//             The others are still drawn separately.
//
// The first five are part of a listed country in UN M49.
//
// "Palestine" is the West Bank and Gaza. Having them as part of Israel is the site
// owner's choice, not a source's. Natural Earth, the UN and UNDP all show them as
// Palestinian territory.
const COUNTRY_PARTS = {
  "Somaliland": { of: "Somalia" }, "N. Cyprus": { of: "Cyprus" },
  "Hong Kong": { of: "China" }, "Macao": { of: "China" }, "Åland": { of: "Finland" },
  "Palestine": { of: "Israel", noBorder: true },
};

// -----------------------------------------------------------
// Point-based quiz data
// Each item: { name, lat, lng, radius (km), type? }
//   type: "point" (default), "hline" (horizontal), "vline" (vertical)
//   type: "area"   — in or near its real shape: `outline`, a list of rings of
//                    [lat, lng]. Almost all come from outlines.js.
//   type: "ocean"  — like area but requires clicking on water
//   type: "path"   — along a line, `points` as [lat, lng], to within `tolerance` km.
//                    `branches`: more such lines that are drawn and count as well
//   bounds: { latMin, latMax, lngMin, lngMax }, a box that an area accepts too
// -----------------------------------------------------------
const POINT_QUIZZES = {

  general: [
    // Oceans — must click on water
    {
      name: "Pacific Ocean", lat: -5, lng: -160, type: "ocean",
      outline: OUTLINES["Pacific Ocean"]
    },
    {
      name: "Atlantic Ocean", lat: 5, lng: -30, type: "ocean",
      outline: OUTLINES["Atlantic Ocean"]
    },
    {
      name: "Indian Ocean", lat: -20, lng: 80, type: "ocean",
      outline: OUTLINES["Indian Ocean"]
    },
    {
      name: "Arctic Ocean", lat: 82, lng: 0, type: "ocean",
      outline: OUTLINES["Arctic Ocean"]
    },
    // Lines
    { name: "Equator", lat: 0, lng: 0, type: "hline" },
    { name: "Tropic of Cancer", lat: 23.44, lng: 0, type: "hline" },
    { name: "Tropic of Capricorn", lat: -23.44, lng: 0, type: "hline" },
    { name: "Prime Meridian", lat: 0, lng: 0, type: "vline" },
    { name: "International Date Line", lat: 0, lng: 180, type: "vline" }
  ],

  // Mountain ranges are also linear: the Andes run ~7,000 km, so a single
  // centre point would reject most of the range. Stored as polylines
  // tracing the crest, with a click tolerance in km. The Andes and the Atlas
  // are wider than that in places, so anywhere in their outline counts too.
  mountains: [
    {
      name: "Himalayas", type: "path", tolerance: 250,
      // Nanga Parbat -> Everest -> Namcha Barwa
      points: [
        [35.24, 74.59], [34.00, 76.50], [32.00, 78.50], [29.50, 81.50],
        [28.60, 83.80], [27.99, 86.93], [27.70, 88.15], [27.50, 90.50],
        [29.63, 95.06]
      ]
    },
    {
      name: "Andes", type: "path", tolerance: 250,
      // Caribbean Colombia -> Aconcagua -> Tierra del Fuego
      points: [
        [10.50, -73.00], [5.00, -75.50], [0.00, -78.50], [-6.00, -78.00],
        [-11.00, -76.50], [-14.00, -72.00], [-16.50, -68.20], [-20.50, -67.00],
        [-24.00, -68.00], [-32.65, -70.01], [-34.00, -70.30], [-39.00, -71.30],
        [-41.20, -71.60], [-47.00, -73.00], [-51.00, -73.00], [-54.50, -70.00]
      ],
      outline: OUTLINES["Andes"]
    },
    {
      name: "Alps", type: "path", tolerance: 160,
      // Maritime Alps -> Mont Blanc -> Tyrol -> Vienna Basin
      points: [
        [44.10, 7.30], [45.20, 6.20], [45.83, 6.86], [46.10, 7.80],
        [46.55, 8.57], [46.50, 10.55], [47.10, 11.40], [47.10, 12.70],
        [47.50, 13.60], [47.70, 15.50]
      ]
    },
    {
      name: "Caucasus", type: "path", tolerance: 180,
      // Black Sea -> Elbrus -> Kazbek -> Caspian at Baku
      points: [
        [44.00, 39.50], [43.35, 42.44], [42.70, 44.52], [42.30, 46.00],
        [41.50, 48.00], [40.70, 49.00]
      ]
    },
    {
      name: "Urals", type: "path", tolerance: 200,
      // Kara Sea -> Yekaterinburg -> Orsk (the Europe/Asia divide)
      points: [
        [68.00, 66.00], [65.00, 60.00], [62.00, 59.50], [58.00, 59.00],
        [56.80, 60.00], [53.50, 58.50], [51.20, 58.50]
      ]
    },
    {
      name: "Altay", type: "path", tolerance: 220,
      // Kazakhstan -> Belukha -> Mongolian Gobi-Altai
      points: [
        [50.70, 84.00], [49.80, 86.60], [48.00, 89.50], [47.00, 91.50],
        [45.50, 96.00], [44.50, 99.00]
      ]
    },
    {
      name: "Pyrenees", type: "path", tolerance: 120,
      // Bay of Biscay -> Aneto/Andorra -> Mediterranean
      points: [
        [43.35, -1.60], [42.95, -0.70], [42.63, 0.66], [42.55, 1.55],
        [42.40, 2.10], [42.30, 3.20]
      ]
    },
    {
      name: "Atlas", type: "path", tolerance: 200,
      // Anti-Atlas -> Toubkal -> Tell Atlas -> Tunisia
      points: [
        [30.40, -9.50], [31.06, -7.92], [33.30, -5.00], [34.70, -2.00],
        [35.50, 1.00], [36.40, 2.50], [35.30, 6.30], [36.50, 9.00]
      ],
      outline: OUTLINES["Atlas"]
    }
  ],

  // Rivers are linear features thousands of km long: every point along
  // the course is a correct answer, so each is its real course (source ->
  // mouth, from outlines.js) with a click tolerance in km.
  rivers: [
    {
      name: "Rhine", type: "path", tolerance: 150,
      // Swiss Alps -> Lake Constance -> Rhine gorge -> Dutch delta
      points: COURSES["Rhine"]
    },
    {
      name: "Amazon", type: "path", tolerance: 250,
      // Apurímac and Ucayali, in the Andes of Peru -> Manaus -> Atlantic mouth at Marajó
      points: COURSES["Amazon"],
      branches: [COURSES["Marañón"]]
    },
    {
      name: "Yangtze", type: "path", tolerance: 200,
      // Tibetan Plateau -> Three Gorges -> Wuhan -> Shanghai
      points: COURSES["Yangtze"]
    },
    {
      name: "Mississippi", type: "path", tolerance: 200,
      // Lake Itasca, MN -> St. Louis -> Memphis -> Gulf of Mexico
      points: COURSES["Mississippi"]
    },
    {
      name: "Ganges", type: "path", tolerance: 160,
      // Himalayan headwaters -> Varanasi -> Patna -> Bay of Bengal delta
      points: COURSES["Ganges"]
    },
    {
      name: "Nile", type: "path", tolerance: 200,
      // Lake Victoria -> Khartoum -> Aswan -> Cairo -> Mediterranean
      points: COURSES["Nile"]
    },
    {
      name: "Congo", type: "path", tolerance: 220,
      // Lualaba headwaters -> Kisangani -> Kinshasa -> Atlantic
      points: COURSES["Congo"]
    },
    {
      name: "Indus", type: "path", tolerance: 180,
      // Tibet -> Ladakh -> Punjab -> Sindh delta
      points: COURSES["Indus"]
    },
    {
      name: "Yellow", type: "path", tolerance: 200,
      // Qinghai -> Lanzhou -> the great Ordos loop -> Bohai Sea
      points: COURSES["Yellow"]
    },
    {
      name: "Seine", type: "path", tolerance: 110,
      // Burgundy -> Troyes -> Paris -> Le Havre
      points: COURSES["Seine"]
    },
    {
      name: "Danube", type: "path", tolerance: 150,
      // Black Forest -> Vienna -> Budapest -> Belgrade -> Black Sea delta
      points: COURSES["Danube"]
    }
  ],

  // Deserts and broad regions. The home map highlights `outline`, clipped to land.
  // A click in `bounds` counts too: these fade out gradually, and maps disagree
  // about where they end.
  deserts: [
    // Atlantic coast to the Red Sea; southern edge is the Sahel transition
    {
      name: "Sahara", type: "area", lat: 24, lng: 12,
      bounds: { latMin: 18, latMax: 31, lngMin: -16, lngMax: 36 },
      outline: OUTLINES["Sahara"]
    },
    {
      name: "Great Sandy Desert Australia", type: "area", lat: -21, lng: 125,
      bounds: { latMin: -24.5, latMax: -18, lngMin: 118.5, lngMax: 132 },
      outline: OUTLINES["Great Sandy Desert Australia"]
    },
    // Southern Mongolia and northern China
    {
      name: "Gobi", type: "area", lat: 43, lng: 105,
      bounds: { latMin: 37.5, latMax: 48, lngMin: 88, lngMax: 119 },
      outline: OUTLINES["Gobi"]
    },
    // Asiatic Russia east of the Urals
    {
      name: "Siberia", type: "area", lat: 62, lng: 100,
      bounds: { latMin: 50, latMax: 77, lngMin: 60, lngMax: 179 },
      // The Urals, then Russia's border as world-atlas has it, to 0.15 degrees.
      // The coasts are only passed at a distance, leaving out Novaya Zemlya.
      outline: [[
        [65, 60], [54.5, 60], [54, 61.1], [54.3, 65.1], [54.6, 65.5], [55, 68.2], [55.4, 69],
        [55.2, 70.2], [55.3, 70.7], [54.6, 71.2], [54.2, 71.1], [54.3, 72.2], [53.9, 72.4],
        [54.1, 72.6], [54, 73.7], [53.7, 73.3], [53.4, 73.4], [53.6, 73.9], [53.5, 74.4],
        [54.1, 75.4], [54.4, 76.8], [54, 76.5], [53.3, 77.9], [50.8, 80], [51.3, 80.7],
        [51.2, 81.1], [51, 81.1], [50.7, 81.5], [51, 83.4], [50, 85], [50, 90], [50.9, 92.4],
        [50.6, 94.3], [50, 94.6], [50, 97.9], [50.5, 98.3], [51, 97.8], [51.3, 97.9],
        [52.1, 98.9], [51.4, 102.1], [50.5, 102.3], [50.1, 103.6], [50.5, 105.4],
        [50.3, 106.7], [50, 107.2], [50, 113.4], [50.3, 114.3], [50, 115.3], [50, 119.1],
        [50.3, 119.3], [50.4, 119.2], [51.6, 120.1], [52.1, 120.8], [52.6, 120.7],
        [52.6, 120.1], [52.8, 120.1], [53.3, 121], [53.5, 123.6], [53, 125.7], [52.7, 126],
        [50.2, 127.6], [50, 127.5], [50, 157], [52.5, 160], [55, 167], [59, 171], [61.5, 179],
        [72, 179], [76, 152], [77, 140], [77, 85], [75, 73], [73.6, 68.5], [70.5, 65.5],
        [69.2, 64.5], [68, 65.5], [66.5, 62.5]
      ]]
    },
    {
      name: "Kalahari", type: "area", lat: -23.5, lng: 22,
      bounds: { latMin: -28.5, latMax: -19, lngMin: 18, lngMax: 27 },
      outline: OUTLINES["Kalahari"]
    },
    // Semi-arid belt between the Sahara and the savanna, Atlantic to Red Sea
    {
      name: "Sahel", type: "area", lat: 14.5, lng: 10,
      bounds: { latMin: 12, latMax: 17.5, lngMin: -17, lngMax: 37 },
      outline: OUTLINES["Sahel"]
    }
  ],

  // Bodies of water. `inland` ones aren't on the base map, so the home map marks
  // them with a dot.
  bodies_of_water: [
    {
      name: "Great Lakes", type: "area", inland: true,
      lat: 44, lng: -83,
      outline: OUTLINES["Great Lakes"]
    },
    {
      name: "Mediterranean Sea", type: "area",
      lat: 35, lng: 18,
      outline: OUTLINES["Mediterranean Sea"]
    },
    {
      name: "Black Sea", type: "area",
      lat: 43, lng: 35,
      outline: OUTLINES["Black Sea"]
    },
    {
      name: "Caspian Sea", type: "area",
      lat: 41.5, lng: 51,
      outline: OUTLINES["Caspian Sea"]
    },
    {
      name: "Red Sea", type: "area",
      lat: 20.5, lng: 38.5,
      outline: OUTLINES["Red Sea"]
    },
    {
      name: "Arabian Sea", type: "area",
      lat: 15, lng: 64,
      outline: OUTLINES["Arabian Sea"]
    },
    {
      name: "South China Sea", type: "area",
      lat: 12, lng: 114,
      outline: OUTLINES["South China Sea"]
    },
    {
      name: "Caribbean Sea", type: "area",
      lat: 15, lng: -75,
      outline: OUTLINES["Caribbean Sea"]
    },
    {
      name: "Aral Sea", type: "area", inland: true,
      lat: 45, lng: 59.5,
      outline: OUTLINES["Aral Sea"]
    },
    {
      name: "Bay of Bengal", type: "area",
      lat: 14, lng: 87,
      outline: OUTLINES["Bay of Bengal"]
    },
    {
      name: "Persian Gulf", type: "area",
      lat: 27, lng: 51.5,
      outline: OUTLINES["Persian Gulf"]
    },
    {
      name: "Lake Victoria", type: "area", inland: true,
      lat: -1, lng: 33,
      outline: OUTLINES["Lake Victoria"]
    },
    // Rivers, so they use polyline geometry: the two courses run only
    // ~100 km apart through Iraq, and overlapping boxes would have let a
    // click on one count as the other.
    {
      name: "Tigris River", type: "path", tolerance: 90,
      // Diyarbakir -> Mosul -> Baghdad -> Shatt al-Arab confluence
      points: COURSES["Tigris River"]
    },
    {
      name: "Euphrates River", type: "path", tolerance: 90,
      // Eastern Anatolia -> Raqqa -> Ramadi -> Shatt al-Arab confluence
      points: COURSES["Euphrates River"]
    },
    {
      name: "Baltic Sea", type: "area",
      lat: 58, lng: 20,
      outline: OUTLINES["Baltic Sea"]
    },
    {
      name: "Bering Sea", type: "area",
      lat: 58, lng: -178,
      outline: OUTLINES["Bering Sea"]
    },
    {
      name: "Lake Chad", type: "area", inland: true,
      lat: 13, lng: 14.5,
      outline: OUTLINES["Lake Chad"]
    }
  ],
};

// -----------------------------------------------------------
// World regions → list of member country names
// Sources: UN M49 geoscheme, UNISS (Sahel), common geographic use
// -----------------------------------------------------------
const WORLD_REGIONS = {
  "Middle East": [
    "Saudi Arabia", "Iran", "Iraq", "Israel", "Jordan", "Lebanon", "Syria",
    "Yemen", "Oman", "United Arab Emirates", "Qatar", "Kuwait", "Turkey",
    "Egypt", "Cyprus", "Bahrain"
  ],
  "South East Asia": [
    "Vietnam", "Thailand", "Myanmar", "Cambodia", "Laos", "Malaysia",
    "Indonesia", "Philippines", "Brunei", "Timor-Leste", "Singapore"
  ],
  "South Asia": [
    "India", "Pakistan", "Bangladesh", "Sri Lanka", "Nepal", "Bhutan",
    "Afghanistan", "Maldives"
  ],
  // The 10 countries of UNISS (United Nations Integrated Strategy for the
  // Sahel), plus Sudan and Eritrea. UNISS leaves those two out, but the Sahel
  // runs through them to the Red Sea, as it does in the deserts quiz.
  // Listed before Sub-Saharan Africa so that the home map shows it in its own
  // color: all of these but Sudan are in both.
  "Sahel Africa": [
    "Burkina Faso", "Cameroon", "Chad", "Eritrea", "Gambia", "Guinea", "Mali",
    "Mauritania", "Niger", "Nigeria", "Senegal", "Sudan"
  ],
  // UN M49: all African countries NOT in Northern Africa
  // Northern Africa = Algeria, Egypt, Libya, Morocco, Tunisia, Sudan, Western Sahara
  // Sub-Saharan = everything else
  "Sub-Saharan Africa": [
    "Angola", "Benin", "Botswana", "Burkina Faso", "Burundi", "Cameroon",
    "Central African Rep.", "Chad", "Congo", "Côte d'Ivoire", "Dem. Rep. Congo",
    "Djibouti", "Eq. Guinea", "Eritrea", "Eswatini", "Ethiopia", "Gabon",
    "Gambia", "Ghana", "Guinea", "Guinea-Bissau", "Kenya", "Lesotho",
    "Liberia", "Madagascar", "Malawi", "Mali", "Mauritania", "Mozambique",
    "Namibia", "Niger", "Nigeria", "Rwanda", "Senegal", "Sierra Leone",
    "Somalia", "South Africa", "South Sudan", "Tanzania", "Togo",
    "Uganda", "Zambia", "Zimbabwe", "Cabo Verde", "Comoros", "Mauritius",
    "São Tomé and Príncipe", "Seychelles"
  ],
  // Central America and the Caribbean are listed before Latin America and
  // Anglo-America so that the home map shows them in their own colors: every country
  // in them is also in one of those two.
  // Geographic definition: the isthmus between Mexico and South America
  "Central America": [
    "Belize", "Guatemala", "Honduras", "El Salvador", "Nicaragua",
    "Costa Rica", "Panama"
  ],
  "Caribbean": [
    "Cuba", "Jamaica", "Haiti", "Dominican Rep.", "Puerto Rico",
    "Trinidad and Tobago", "Bahamas", "Antigua and Barbuda", "Barbados",
    "Dominica", "Grenada", "Saint Kitts and Nevis", "Saint Lucia",
    "Saint Vincent and the Grenadines"
  ],
  // Strict linguistic definition: countries where Romance languages
  // (Spanish, Portuguese, French) are the primary language. The English-speaking
  // ones are in Anglo-America. Dutch-speaking Suriname is in neither.
  "Latin America": [
    "Mexico", "Guatemala", "Honduras", "El Salvador", "Nicaragua", "Costa Rica",
    "Panama", "Cuba", "Dominican Rep.", "Haiti", "Puerto Rico",
    "Colombia", "Venezuela", "Ecuador", "Peru", "Bolivia", "Brazil", "Paraguay",
    "Uruguay", "Argentina", "Chile"
  ],
  // The linguistic counterpart of Latin America: every English-speaking country in the
  // Americas, and not only the United States and Canada. The user chose that. The list
  // is the one in Wikipedia's "Anglo-America": 14 countries, and of the territories only
  // the Falklands, because COUNTRY_NAMES has no others. Puerto Rico mostly speaks
  // Spanish, so it's in Latin America.
  "Anglo-America": [
    "United States", "Canada", "Belize", "Guyana", "Jamaica", "Bahamas",
    "Trinidad and Tobago", "Barbados", "Antigua and Barbuda", "Dominica",
    "Grenada", "Saint Kitts and Nevis", "Saint Lucia",
    "Saint Vincent and the Grenadines", "Falkland Is."
  ],
  // The AP HuG development sense of "Western Europe": the industrialised,
  // pre-1989 non-communist west, so Greece belongs here rather than being
  // left out of every European region.
  "Western Europe": [
    "United Kingdom", "France", "Germany", "Italy", "Spain", "Portugal",
    "Netherlands", "Belgium", "Luxembourg", "Switzerland", "Austria",
    "Ireland", "Greece", "Andorra", "Liechtenstein", "Malta", "Monaco",
    "San Marino", "Vatican City"
  ],
  "Former USSR": [
    "Russia", "Ukraine", "Belarus", "Kazakhstan", "Uzbekistan", "Turkmenistan",
    "Tajikistan", "Kyrgyzstan", "Georgia", "Armenia", "Azerbaijan", "Moldova",
    "Lithuania", "Latvia", "Estonia"
  ],
  // Former Eastern Bloc plus the Balkans and Baltics. Overlaps Former USSR
  // by design: the quiz accepts any one member, and both labels are correct
  // for Ukraine, Belarus and the Baltic states. Russia is in both because the
  // user chose that, and UN M49 has it in Eastern Europe too.
  "Eastern Europe": [
    "Poland", "Czechia", "Slovakia", "Hungary", "Romania", "Bulgaria",
    "Serbia", "Croatia", "Bosnia and Herz.", "Slovenia", "Montenegro",
    "North Macedonia", "Albania", "Moldova", "Ukraine", "Belarus",
    "Estonia", "Latvia", "Lithuania", "Kosovo", "Russia"
  ],
  "Oceania": [
    "Australia", "New Zealand", "Papua New Guinea", "Fiji", "Solomon Is.",
    "New Caledonia", "Vanuatu", "Kiribati", "Marshall Islands", "Micronesia",
    "Nauru", "Palau", "Samoa", "Tonga", "Tuvalu"
  ],
  // Strictly Scandinavia is Norway, Sweden and Denmark; the Nordic sense
  // used in AP HuG (and on most map tests) adds Finland and Iceland.
  "Scandinavia": [
    "Norway", "Sweden", "Denmark", "Finland", "Iceland"
  ],
  // Disputed among all three claimants: India (Jammu & Kashmir, Ladakh),
  // Pakistan (Azad Kashmir, Gilgit-Baltistan), China (Aksai Chin).
  "Kashmir": [
    "India", "Pakistan", "China"
  ]
};

// How the home map shows each region: a --region-<color> from style.css, no two
// neighbors alike, and where its name goes, [lng, lat]. A country in two regions
// takes a darker shade of the one listed first above.
const REGION_LOOKS = {
  "Middle East": { color: "violet", at: [42, 27] },
  "South East Asia": { color: "gold", at: [114, 3] },
  "South Asia": { color: "rose", at: [81, 18] },
  "Sub-Saharan Africa": { color: "brown", at: [22, -5] },
  "Sahel Africa": { color: "gold", at: [4, 15] },
  "Latin America": { color: "gold", at: [-58, -11] },
  "Anglo-America": { color: "sage", at: [-101, 48] },
  "Central America": { color: "violet", at: [-106, 8] },
  "Caribbean": { color: "rose", at: [-55, 23] },
  "Western Europe": { color: "sage", at: [-9, 42.5] },
  "Eastern Europe": { color: "rose", at: [29, 51.5] },
  "Former USSR": { color: "gold", at: [95, 61] },
  "Oceania": { color: "violet", at: [135, -25] },
  "Scandinavia": { color: "violet", at: [16, 65] },
  "Kashmir": { color: "sage", at: [104, 36], label: "Kashmir (India, Pakistan, China)" }
};

// -----------------------------------------------------------
// HDI Development tiers
// Source: UNDP Human Development Report 2026 (data year 2025),
//   Statistical Annex, Table 1 (HDR26_Statistical_Annex_HDI_Table.xlsx)
// Thresholds: Very High ≥0.800, High 0.700–0.799,
//             Medium 0.550–0.699, Low <0.550
// Lists are in the table's order: descending HDI, ties by name.
// Covers every country in COUNTRY_NAMES that UNDP ranks.
// Left out because UNDP gives no value: North Korea, Monaco, Vatican City,
//   Taiwan, Kosovo, and the dependent territories Greenland, New Caledonia,
//   Puerto Rico, Falkland Is.
// UNDP also ranks Hong Kong (0.970, very high). It is left out because the
//   map treats it as part of China. The State of Palestine (medium), which it
//   ranks too, is left out because it isn't in COUNTRY_NAMES.
// -----------------------------------------------------------
const HDI_TIERS = {
  "Very High": [   // 81 countries, HDI 0.802–0.975
    "Iceland", "Norway", "Switzerland", "Denmark", "Germany", "Sweden",
    "Australia", "Netherlands", "Belgium", "Ireland", "Finland",
    "United Arab Emirates", "Singapore", "South Korea", "United Kingdom",
    "New Zealand", "United States", "Canada", "Luxembourg", "Liechtenstein",
    "Malta", "Slovenia", "Cyprus", "Japan", "Austria", "Spain", "France",
    "Andorra", "Saudi Arabia", "Italy", "Poland", "Greece", "Israel",
    "Bahrain", "Czechia", "Estonia", "Qatar", "Chile", "Lithuania",
    "Croatia", "San Marino", "Brunei", "Portugal", "Slovakia", "Latvia",
    "Hungary", "Montenegro", "Albania", "Turkey", "Kazakhstan", "Argentina",
    "Uruguay", "Oman", "Antigua and Barbuda", "Kuwait", "Georgia", "Russia",
    "Seychelles", "Bahamas", "Bulgaria", "Romania", "Saint Kitts and Nevis",
    "Panama", "Serbia", "Costa Rica", "Belarus", "North Macedonia",
    "Bosnia and Herz.", "Mauritius", "Malaysia", "Palau",
    "Trinidad and Tobago", "China", "Grenada", "Armenia", "Moldova",
    "Saint Vincent and the Grenadines", "Ukraine", "Iran", "Mexico", "Peru"
  ],
  "High": [   // 45 countries, HDI 0.700–0.798
    "Azerbaijan", "Brazil", "Colombia", "Thailand", "Barbados",
    "Dominican Rep.", "Ecuador", "Maldives", "Sri Lanka", "Guyana",
    "Algeria", "Tonga", "Mongolia", "Dominica", "Vietnam", "Paraguay",
    "Uzbekistan", "Fiji", "Cuba", "Turkmenistan", "Jordan", "Indonesia",
    "Saint Lucia", "Gabon", "Tunisia", "Kyrgyzstan", "Bolivia", "Egypt",
    "Lebanon", "Namibia", "Tajikistan", "Suriname", "Botswana", "Jamaica",
    "Samoa", "South Africa", "Philippines", "Libya", "Morocco", "Belize",
    "Marshall Islands", "Venezuela", "Bhutan", "Cabo Verde", "India"
  ],
  "Medium": [   // 40 countries, HDI 0.554–0.696
    "Iraq", "Tuvalu", "Nauru", "Nicaragua", "Eswatini",
    "Bangladesh", "El Salvador", "Kiribati", "Eq. Guinea", "Guatemala",
    "Timor-Leste", "Congo", "São Tomé and Príncipe", "Ghana", "Kenya",
    "Nepal", "Honduras", "Cambodia", "Zimbabwe", "Angola", "Comoros",
    "Micronesia", "Vanuatu", "Laos", "Myanmar", "Zambia", "Solomon Is.",
    "Cameroon", "Rwanda", "Côte d'Ivoire", "Papua New Guinea", "Uganda",
    "Togo", "Mauritania", "Tanzania", "Nigeria", "Syria", "Lesotho",
    "Pakistan", "Haiti"
  ],
  "Low": [   // 25 countries, HDI 0.410–0.543
    "Gambia", "Senegal", "Dem. Rep. Congo", "Ethiopia", "Guinea-Bissau",
    "Liberia", "Djibouti", "Benin", "Malawi", "Guinea", "Eritrea",
    "Mozambique", "Sierra Leone", "Afghanistan", "Sudan", "Yemen",
    "Madagascar", "Niger", "Burkina Faso", "Burundi", "Chad",
    "Central African Rep.", "Mali", "Somalia", "South Sudan"
  ]
};

// -----------------------------------------------------------
// Quiz categories, in the order the home screen lists them.
//
//   id        storage key for best scores. Never rename one: it would
//             orphan the scores people already have.
//   semester  which study guide the category comes from
//   type      which kind of quiz it is, a key of MODES in modes.js
//   dataKey   which of the lists for that kind it asks about, if there are several
//   map       "world" (default), "pacific" (the same, centered on the date
//             line, for Oceania) or "us"
//   water     label its places in italics, as atlases do for water
//   meta      the line under its name, where {n} is the number of
//             questions. Defaults to "{n} <units>".
//   units     what the questions are about, as it reads after their number
//   about     the caption beside the home map
//   aboutWithout  the same while SMALL_COUNTRIES are left out, if it differs
//   intro     the paragraph on its own page, if it has subs. {n} as in meta
//   view      [west, south, east, north] the home map shows for it, or null for
//             the whole map
//   showAll   fit all of `view` on the home map, and don't crop it to fill the
//             space
//   thumb     the same, for its small preview
//   subs      choices offered before the quiz starts; each is merged
//             over its category
//   main      the id of the sub that stands for the whole category, if one does.
//             The home screen shows its best score, and the category's own page
//             starts with its `view`.
// -----------------------------------------------------------
const CATEGORIES = [
  {
    id: "climate", semester: "spring", name: "Climate regions",
    type: "zone", dataKey: "climate", units: "zones",
    about: "Twelve climates in five groups, plus highlands, as drawn on the class map.",
    intro: "Thirteen zones, traced from the map in your class slides. Study it here. The colors disappear when you start.",
    view: [-150, -52, 178, 78], thumb: [-20, -10, 45, 36],
    subs: [
      {
        id: "climate_find", name: "Find the zone", type: "zone",
        about: "You get a name. Click anywhere that zone appears."
      },
      {
        id: "climate_name", name: "Name the zone", type: "zone-choice",
        about: "One area lights up. Pick its zone from four."
      }
    ]
  },
  {
    id: "agriculture", semester: "spring", name: "Agriculture regions",
    type: "zone", dataKey: "agriculture", units: "types",
    about: "What farming looks like around the world, in developing and developed countries.",
    intro: "Twelve types, traced from the map in your class slides. Study it here. The colors disappear when you start.",
    view: [-150, -52, 178, 78], thumb: [64, 4, 132, 46],
    subs: [
      {
        id: "agriculture_find", name: "Find the type", type: "zone",
        about: "You get a type of farming. Click anywhere it is practiced."
      },
      {
        id: "agriculture_name", name: "Name the type", type: "zone-choice",
        about: "One area lights up. Pick its type from four."
      }
    ]
  },
  {
    id: "us_crops", semester: "spring", name: "US wheat and corn",
    type: "crop", map: "us", meta: "Where each is grown",
    about: "The top 10 states for corn and for wheat, from USDA figures for 2025.",
    intro: "The top 10 states for corn and for wheat in 2025, from the USDA. Study the map. The colors disappear when you start.",
    view: null, thumb: [-116, 31, -80, 50],
    subs: [
      {
        id: "crops_find", name: "Find the states", type: "crop",
        about: "Click the top states for corn, winter wheat and spring wheat until you have them all."
      },
      {
        id: "crops_name", name: "Name the crop", type: "crop-choice",
        about: "One state lights up. Select everything it is a top state for: corn, winter wheat, spring wheat or none of these."
      }
    ]
  },
  {
    id: "megacities", semester: "spring", name: "Megacities",
    type: "city", dataKey: "megacities", units: "cities",
    about: "The largest urban areas in the world. Most are in Asia.",
    view: [68, -9, 144, 50], thumb: [98, 18, 144, 46]
  },
  {
    id: "must_know", semester: "spring", name: "Must-know cities",
    type: "city", dataKey: "must_know", units: "cities",
    about: "Not megacities, but major economic, political, cultural, transportation, or historical centers.",
    view: [-12, -6, 74, 60], thumb: [-8, 37, 24, 56]
  },
  {
    id: "pilgrimage", semester: "spring", name: "Pilgrimage sites",
    type: "city", dataKey: "pilgrimage", units: "cities",
    about: "Major religious pilgrimage sites, and the religion each belongs to.",
    view: [29, -4, 97, 54], thumb: [66, 14, 96, 36]
  },
  {
    id: "chokepoints", semester: "spring", name: "Chokepoints",
    type: "waterway", units: "straits and canals", water: true,
    about: "Narrow waterways that shape global trade and interaction.",
    view: [-14, -9, 77, 66], thumb: [36, 9, 64, 31]
  },
  {
    id: "us_cities", semester: "spring", name: "Major US cities",
    type: "city", dataKey: "us_cities", units: "cities", map: "us",
    about: "Influential hubs, gateways and industries.",
    view: null, thumb: [-126, 24, -66, 50]
  },
  {
    id: "general", semester: "fall", name: "Oceans and lines",
    type: "point", dataKey: "general", units: "places",
    about: "The oceans, the Equator, the Tropics, the Prime Meridian and the Date Line.",
    view: [-150, -60, 178, 80], thumb: [-60, -34, 30, 34]
  },
  {
    id: "mountains", semester: "fall", name: "Mountain ranges",
    type: "point", dataKey: "mountains", units: "ranges",
    about: "Click anywhere along a range. Its whole length counts.",
    view: [36, 12, 110, 71], thumb: [-92, -50, -40, 12]
  },
  {
    id: "rivers", semester: "fall", name: "Major rivers",
    type: "point", dataKey: "rivers", units: "rivers", water: true,
    about: "Click anywhere from source to mouth.",
    view: [-8, -17, 58, 57], thumb: [14, 0, 52, 33]
  },
  {
    id: "deserts", semester: "fall", name: "Deserts and more",
    type: "point", dataKey: "deserts", units: "places",
    about: "Four deserts, plus the Sahel and Siberia.",
    view: [-19, -34, 179, 77], showAll: true, thumb: [-20, 6, 42, 40]
  },
  {
    id: "bodies_of_water", semester: "fall", name: "Bodies of water",
    type: "point", dataKey: "bodies_of_water", units: "places", water: true,
    about: "Seas, gulfs, bays and lakes, with the Tigris and Euphrates.",
    view: [2, -4, 100, 62], thumb: [8, 29, 60, 48]
  },
  {
    id: "countries", semester: "fall", name: "All countries",
    type: "country", meta: "{n}, by continent", units: "countries", main: "countries_all",
    about: "Choice to break them up by continent.",
    aboutWithout: "All but the small islands and city-states.",
    intro: "{n} countries. A ring marks each one too small to see.",
    view: [-12, 34, 44, 66], thumb: [-4, 42, 24, 56],
    subs: [
      { id: "countries_all", name: "All countries", continent: null, view: [-150, -52, 178, 78] },
      { id: "countries_africa", name: "Africa", continent: "africa", view: [-26, -36, 59, 38] },
      { id: "countries_asia", name: "Asia", continent: "asia", view: [26, -11, 146, 55] },
      { id: "countries_europe", name: "Europe", continent: "europe", view: [-24, 34, 50, 71] },
      { id: "countries_na", name: "North America", continent: "north_america", view: [-168, 7, -20, 80] },
      { id: "countries_sa", name: "South America", continent: "south_america", view: [-92, -56, -34, 13] },
      { id: "countries_oceania", name: "Oceania", continent: "oceania", map: "pacific", view: [112, -48, 206, 15] }
    ]
  },
  {
    id: "regions", semester: "fall", name: "World regions",
    type: "region", units: "regions",
    about: "Click any one country in the region. Darker countries belong to two.",
    view: null, thumb: [0, 53, 34, 71]
  },
  {
    id: "development", semester: "fall", name: "Development (HDI)",
    type: "hdi", meta: "{n} countries, 4 levels",
    about: "The Human Development Index. Darker green is more developed.",
    intro: "{n} countries at four levels of the Human Development Index.",
    view: [-150, -52, 178, 78], thumb: [-18, -30, 52, 24],
    subs: [
      {
        id: "hdi", name: "Name the level", type: "hdi",
        about: "One country lights up. Pick its level from four."
      }
    ]
  },
  {
    id: "us_states", semester: "fall", name: "US states",
    type: "state", map: "us", meta: "50, plus DC and PR",
    about: "All 50 states, Washington, D.C., and Puerto Rico.",
    view: null, thumb: [-120, 31, -98, 47]
  }
];

/* ============================================================
   APHG MAP TEST
   Spec: "APHG Map Test Study Guide". Names, order and notes
   (the italic text in brackets) are copied from the guide as written.
   Coordinates: city centres / waterway centrelines, WGS84.
   ============================================================ */

// Scored by nearest dot, not radius: a click counts for whichever city in
// the same list is closest, so Shenzhen and Guangzhou can sit side by side.
const CITY_QUIZZES = {
  megacities: [
    { name: "Bangkok, Thailand", lat: 13.75, lng: 100.50 },
    { name: "Beijing, China", lat: 39.90, lng: 116.41 },
    { name: "Buenos Aires, Argentina", lat: -34.60, lng: -58.38 },
    { name: "Cairo, Egypt", lat: 30.04, lng: 31.24 },
    { name: "Chengdu, China", lat: 30.57, lng: 104.07 },
    { name: "Chongqing, China", lat: 29.56, lng: 106.55 },
    { name: "Delhi, India", lat: 28.61, lng: 77.21 },
    { name: "Dhaka, Bangladesh", lat: 23.81, lng: 90.41 },
    { name: "Guangzhou, China", lat: 23.13, lng: 113.26 },
    { name: "Harbin, China", lat: 45.80, lng: 126.53 },
    { name: "Istanbul, Turkey", lat: 41.01, lng: 28.98 },
    { name: "Jakarta, Indonesia", lat: -6.21, lng: 106.85 },
    { name: "Karachi, Pakistan", lat: 24.86, lng: 67.00 },
    { name: "Kinshasa, DRC Congo", lat: -4.44, lng: 15.27 },
    { name: "Kolkata, India", lat: 22.57, lng: 88.36 },
    { name: "Kyoto-Osaka-Kobe, Japan", lat: 34.69, lng: 135.50 },
    { name: "Lagos, Nigeria", lat: 6.52, lng: 3.38 },
    { name: "London, UK", lat: 51.51, lng: -0.13 },
    { name: "Los Angeles, USA", lat: 34.05, lng: -118.24 },
    { name: "Manila, Philippines", lat: 14.60, lng: 120.98 },
    { name: "Mexico City, Mexico", lat: 19.43, lng: -99.13 },
    { name: "Moscow, Russia", lat: 55.76, lng: 37.62 },
    { name: "Mumbai, India", lat: 19.08, lng: 72.88 },
    { name: "New York City, USA", lat: 40.71, lng: -74.01 },
    { name: "Paris, France", lat: 48.86, lng: 2.35 },
    { name: "Rhine-Ruhr, Germany", lat: 51.45, lng: 7.01 },
    { name: "Rio de Janeiro, Brazil", lat: -22.91, lng: -43.17 },
    { name: "São Paulo, Brazil", lat: -23.55, lng: -46.63 },
    { name: "Seoul, South Korea", lat: 37.57, lng: 126.98 },
    { name: "Shanghai, China", lat: 31.23, lng: 121.47 },
    { name: "Shenzhen, China", lat: 22.54, lng: 114.06 },
    { name: "Tehran, Iran", lat: 35.69, lng: 51.39 },
    { name: "Tianjin, China", lat: 39.13, lng: 117.20 },
    { name: "Tokyo, Japan", lat: 35.68, lng: 139.69 },
    { name: "Wuhan, China", lat: 30.59, lng: 114.31 }
  ],

  must_know: [
    { name: "Abidjan, Côte d'Ivoire", lat: 5.36, lng: -4.01, note: "West Africa's major economic hub" },
    { name: "Abuja, Nigeria", lat: 9.06, lng: 7.49, note: "Planned capital" },
    { name: "Astana, Kazakhstan", lat: 51.17, lng: 71.45, note: "Planned capital" },
    { name: "Barcelona, Spain", lat: 41.39, lng: 2.17, note: "Major cultural and tourism center" },
    { name: "Brasília, Brazil", lat: -15.79, lng: -47.88, note: "Planned capital" },
    { name: "Brussels, Belgium", lat: 50.85, lng: 4.35, note: "Headquarters of the European Union" },
    { name: "Canberra, Australia", lat: -35.28, lng: 149.13, note: "Planned capital" },
    { name: "Chandigarh, India", lat: 30.73, lng: 76.78, note: "Planned city designed by Le Corbusier" },
    { name: "Dubai, United Arab Emirates", lat: 25.20, lng: 55.27, note: "Global trade, finance, and migration hub" },
    { name: "Geneva, Switzerland", lat: 46.20, lng: 6.14, note: "Headquarters of many international organizations" },
    { name: "Hong Kong, China", lat: 22.32, lng: 114.17, note: "Global financial center" },
    { name: "Islamabad, Pakistan", lat: 33.68, lng: 73.05, note: "Planned capital; religious toponym" },
    { name: "Johannesburg, South Africa", lat: -26.20, lng: 28.05, note: "Southern Africa's largest economic center" },
    { name: "Khartoum, Sudan", lat: 15.50, lng: 32.56, note: "Located at the confluence of the Blue and White Nile" },
    { name: "Nairobi, Kenya", lat: -1.29, lng: 36.82, note: "East Africa's economic hub" },
    { name: "Quito, Ecuador", lat: -0.18, lng: -78.47, note: "High-altitude capital on the Equator" },
    { name: "Singapore", lat: 1.35, lng: 103.82, note: "City-state and one of the world's busiest ports" },
    { name: "Sydney, Australia", lat: -33.87, lng: 151.21, note: "Australia's largest global city" },
    { name: "Toronto, Canada", lat: 43.65, lng: -79.38, note: "Canada's largest city and financial center" },
    { name: "Vienna, Austria", lat: 48.21, lng: 16.37, note: "International organizations and diplomacy" },
    { name: "Washington, D.C., United States", lat: 38.91, lng: -77.04, note: "National capital" }
  ],

  pilgrimage: [
    { name: "Amritsar, India", lat: 31.63, lng: 74.87, note: "Sikhism" },
    { name: "Bodh Gaya, India", lat: 24.70, lng: 84.99, note: "Buddhism" },
    { name: "Fátima, Portugal", lat: 39.63, lng: -8.67, note: "Christianity – Catholicism" },
    { name: "Jerusalem, Israel", lat: 31.78, lng: 35.23, note: "Judaism, Christianity, and Islam" },
    { name: "Lourdes, France", lat: 43.09, lng: -0.05, note: "Christianity – Catholicism" },
    { name: "Lumbini, Nepal", lat: 27.48, lng: 83.28, note: "Buddhism" },
    { name: "Mecca, Saudi Arabia", lat: 21.42, lng: 39.83, note: "Islam" },
    { name: "Rome (Vatican City)", lat: 41.90, lng: 12.45, note: "Christianity – Catholicism" },
    { name: "Varanasi, India", lat: 25.32, lng: 83.01, note: "Hinduism" }
  ],

  us_cities: [
    { name: "Atlanta, Georgia", lat: 33.75, lng: -84.39, note: "Major transportation hub" },
    { name: "Anchorage, Alaska", lat: 61.22, lng: -149.90, note: "Air cargo hub" },
    { name: "Austin, Texas", lat: 30.27, lng: -97.74, note: "Tech hub" },
    { name: "Boston, Massachusetts", lat: 42.36, lng: -71.06, note: "Education & biotechnology" },
    { name: "Chicago, Illinois", lat: 41.88, lng: -87.63, note: "Rail hub & manufacturing" },
    { name: "Cleveland, Ohio", lat: 41.50, lng: -81.69, note: "Rust Belt" },
    { name: "Dallas–Fort Worth, Texas", lat: 32.78, lng: -97.00, note: "Major metropolitan area" },
    { name: "Denver, Colorado", lat: 39.74, lng: -104.99, note: "Transportation hub" },
    { name: "Detroit, Michigan", lat: 42.33, lng: -83.05, note: "Automobile industry & deindustrialization" },
    { name: "Honolulu, Hawaii", lat: 21.31, lng: -157.86, note: "Pacific gateway" },
    { name: "Houston, Texas", lat: 29.76, lng: -95.37, note: "Energy industry" },
    { name: "Kansas City, Missouri", lat: 39.10, lng: -94.58, note: "Central transportation hub" },
    { name: "Las Vegas, Nevada", lat: 36.17, lng: -115.14, note: "Tourism & rapid urbanization" },
    { name: "Los Angeles, California", lat: 34.05, lng: -118.24, note: "Pacific trade & entertainment" },
    { name: "Miami, Florida", lat: 25.76, lng: -80.19, note: "Latin American gateway" },
    { name: "Minneapolis–St. Paul, Minnesota", lat: 44.96, lng: -93.18, note: "Twin Cities metro" },
    { name: "New Orleans, Louisiana", lat: 29.95, lng: -90.07, note: "Port city & Mississippi Delta" },
    { name: "New York City, New York", lat: 40.71, lng: -74.01, note: "Global financial center" },
    { name: "Orlando, Florida", lat: 28.54, lng: -81.38, note: "Tourism economy" },
    { name: "Philadelphia, Pennsylvania", lat: 39.95, lng: -75.17, note: "Historical city" },
    { name: "Phoenix, Arizona", lat: 33.45, lng: -112.07, note: "Sun Belt growth" },
    { name: "Pittsburgh, Pennsylvania", lat: 40.44, lng: -80.00, note: "Rust Belt revitalization" },
    { name: "Portland, Oregon", lat: 45.52, lng: -122.68, note: "Urban growth boundary" },
    { name: "Salt Lake City, Utah", lat: 40.76, lng: -111.89, note: "Mormon cultural center" },
    { name: "San Antonio, Texas", lat: 29.42, lng: -98.49, note: "Rapid Sun Belt growth" },
    { name: "San Diego, California", lat: 32.72, lng: -117.16, note: "Border city" },
    { name: "San Francisco, California", lat: 37.77, lng: -122.42, note: "Global city & Pacific trade" },
    { name: "San Jose, California", lat: 37.34, lng: -121.89, note: "Silicon Valley" },
    { name: "Seattle, Washington", lat: 47.61, lng: -122.33, note: "Pacific trade & aerospace" },
    { name: "St. Louis, Missouri", lat: 38.63, lng: -90.20, note: "Mississippi River gateway" },
    { name: "Washington, D.C.", lat: 38.91, lng: -77.04, note: "National capital" }
  ]
};

// Waterways are `path`s like the rivers. Dover Strait is the narrow end of
// the English Channel: the Channel accepts a click at Dover, but Dover's
// tolerance is tight enough to reject the rest of the Channel.
const CHOKEPOINTS = [
  {
    name: "Bab el-Mandeb Strait", type: "path", tolerance: 120,
    note: "Red Sea ↔ Gulf of Aden; Europe–Asia trade",
    points: [[13.20, 43.10], [12.60, 43.35], [12.20, 43.80]]
  },
  {
    name: "Bering Strait", type: "path", tolerance: 200,
    note: "Pacific ↔ Arctic; Alaska–Russia",
    points: [[66.40, -169.60], [65.75, -169.00], [65.00, -168.70]]
  },
  {
    name: "Bosphorus & Dardanelles", type: "path", tolerance: 90,
    note: "Black Sea ↔ Mediterranean; Turkish Straits",
    points: [[41.22, 29.13], [41.00, 28.98], [40.70, 28.20], [40.40, 26.70], [40.00, 26.17]]
  },
  {
    name: "Danish Straits", type: "path", tolerance: 110,
    note: "Baltic Sea ↔ North Sea",
    points: [[57.70, 10.90], [56.60, 11.70], [55.60, 10.90], [55.30, 11.00], [54.60, 11.50]]
  },
  {
    name: "Dover Strait", type: "path", tolerance: 60,
    note: "Narrowest part of English Channel; busy shipping lane",
    points: [[51.15, 1.70], [50.95, 1.40], [50.80, 1.20]]
  },
  {
    name: "English Channel", type: "path", tolerance: 100,
    note: "Atlantic ↔ North Sea; UK–Europe",
    points: [[48.90, -5.20], [49.60, -3.50], [50.00, -1.50], [50.30, 0.20], [50.95, 1.40]]
  },
  {
    name: "Kerch Strait", type: "path", tolerance: 90,
    note: "Black Sea ↔ Sea of Azov; Russia–Ukraine",
    points: [[45.45, 36.65], [45.25, 36.50], [45.00, 36.50]]
  },
  {
    name: "Northwest Passage", type: "path", tolerance: 300,
    note: "Arctic route; increasing importance",
    // Davis Strait -> Baffin Bay -> Lancaster Sound -> Peel Sound -> Franklin Strait ->
    // Victoria Strait -> Queen Maud Gulf -> Dease Strait -> Coronation Gulf -> Dolphin and
    // Union Strait -> Amundsen Gulf -> Beaufort Sea -> Point Barrow. In mid-channel, clear
    // of the islands as the map draws them.
    points: [[65.50, -58.00], [70.00, -63.00], [73.50, -72.00], [74.10, -80.00], [74.10, -90.00],
    [74.30, -95.50], [74.10, -96.00], [73.55, -96.40], [71.95, -95.90], [71.30, -97.40], [69.55, -99.90],
    [69.10, -101.10], [68.60, -101.10], [68.30, -101.90], [68.30, -102.50], [68.70, -104.80], [69.05, -106.00],
    [69.05, -106.60], [68.70, -108.50], [68.35, -109.70], [68.10, -112.70], [68.30, -113.40], [68.95, -114.40],
    [69.30, -117.50], [70.10, -119.50], [70.50, -121.30], [70.50, -123.00], [71.10, -126.30], [71.00, -129.00],
    [71.00, -140.00], [71.40, -150.00], [71.60, -156.50]],
    // The Parry Channel, straight on: Barrow Strait -> Viscount Melville Sound ->
    // M'Clure Strait. https://www.thecanadianencyclopedia.ca/article/parry-channel
    branches: [[[74.30, -95.50], [74.30, -116.90], [74.80, -121.30], [74.80, -126.00], [72.50, -133.00],
    [71.00, -140.00]]]
  },
  {
    name: "Panama Canal", type: "path", tolerance: 110,
    note: "Atlantic ↔ Pacific",
    points: [[9.35, -79.92], [9.10, -79.75], [8.93, -79.56]]
  },
  {
    name: "Strait of Gibraltar", type: "path", tolerance: 100,
    note: "Atlantic ↔ Mediterranean",
    points: [[35.90, -6.00], [35.97, -5.50], [36.05, -5.10]]
  },
  {
    name: "Strait of Hormuz", type: "path", tolerance: 110,
    note: "Persian Gulf oil exports",
    points: [[26.20, 55.60], [26.55, 56.45], [26.00, 56.75], [25.40, 57.00]]
  },
  {
    name: "Strait of Malacca", type: "path", tolerance: 130,
    note: "Indian Ocean ↔ Pacific; busy shipping lane",
    points: [[5.80, 97.00], [4.20, 99.50], [3.00, 100.90], [2.00, 102.10], [1.20, 103.50]]
  },
  {
    name: "Suez Canal", type: "path", tolerance: 90,
    note: "Mediterranean ↔ Red Sea; Europe–Asia trade",
    points: [[31.25, 32.31], [30.60, 32.32], [29.95, 32.56]]
  },
  {
    name: "Taiwan Strait", type: "path", tolerance: 130,
    note: "China–Taiwan; major shipping route",
    points: [[25.50, 120.60], [24.50, 119.60], [23.40, 118.80]]
  }
];

// -----------------------------------------------------------
// Where wheat and corn are grown in the US
//
// 2025 production in millions of bushels, largest first. 2025 is used and
// not 2026 because drought cut the 2026 winter wheat crop by 27 percent,
// which would misrepresent the usual pattern.
//   Corn: USDA NASS, Crop Production 2025 Summary (January 2026)
//   Wheat: USDA NASS, Small Grains 2026 Summary (September 2026), 2025
//   column. Spring wheat includes durum, which is planted in spring.
//
// `corn` is the national top 10. The two wheat lists stop where production
// drops off, and together they are exactly the top 10 for all wheat. Neither is
// a top 10 on its own (Illinois is 8th in winter wheat), so say "top state",
// not "top 10 state", when it's about one kind of wheat.
// -----------------------------------------------------------
const US_CROPS = {
  corn: {
    name: "corn",
    states: {
      "Iowa": 2772, "Illinois": 2354, "Nebraska": 2027, "Minnesota": 1698,
      "South Dakota": 1086, "Indiana": 1067, "Kansas": 943,
      "North Dakota": 711, "Missouri": 677, "Wisconsin": 605
    }
  },
  winter_wheat: {
    name: "winter wheat",
    states: {
      "Kansas": 347, "Washington": 122, "Oklahoma": 106, "Montana": 99,
      "Texas": 85, "Colorado": 73, "Idaho": 72
    }
  },
  spring_wheat: {
    name: "spring wheat",
    states: {
      "North Dakota": 330, "Montana": 83, "Minnesota": 76, "Idaho": 35,
      "South Dakota": 33
    }
  }
};

// Name the crop also asks about a few states that aren't listed above, picked at
// random, but never these. Ohio is 11th in corn and 10th in winter wheat, and
// Oregon is 9th in winter wheat: too close to mark anyone wrong over. The other
// two are on the map but aren't states.
const NOT_ASKED_ABOUT_CROPS = ["Ohio", "Oregon", "District of Columbia", "Puerto Rico"];
