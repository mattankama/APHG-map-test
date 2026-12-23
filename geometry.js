/* ============================================================
   geometry.js — how far is a click from a place, and is it in it?
   Pure functions of coordinates: no DOM, no D3, no quiz state.
   judge.js uses these to say whether an answer is right, and
   test_geometry.js runs all of them against real-world points.
   ============================================================ */

const EARTH_KM = 6371;
const KM_PER_DEG = 111.195; // EARTH_KM * pi / 180

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversine(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isInBounds(lat, lng, bounds) {
  return lat >= bounds.latMin && lat <= bounds.latMax &&
         lng >= bounds.lngMin && lng <= bounds.lngMax;
}

// A list of rings, [lat, lng]
function isInOutline(lat, lng, rings) {
  return rings.some((ring) => {
    let inside = false;
    ring.forEach(([aLat, aLng], i) => {
      const [bLat, bLng] = ring[(i + 1) % ring.length];
      if (aLat > lat !== bLat > lat &&
          lng < aLng + (bLng - aLng) * (lat - aLat) / (bLat - aLat)) inside = !inside;
    });
    return inside;
  });
}

// A click this close to an outline counts too. Outlines are simplified, deserts
// have no exact edge, and on the whole map this is only about 5 pixels.
const OUTLINE_SLACK_KM = 150;

function hitsOutline(lat, lng, rings) {
  return isInOutline(lat, lng, rings) ||
    rings.some((ring) => distanceToPath(lat, lng, [...ring, ring[0]]) <= OUTLINE_SLACK_KM);
}

// -----------------------------------------------------------
// Distance (km) from a click to a polyline feature
//
// Rivers and mountain ranges are linear, often thousands of km long,
// so a single centre point cannot represent them: every point along
// the course is an equally correct answer. We measure the shortest
// distance to any segment of the course.
//
// Each segment is compared in a local equirectangular frame (longitude
// scaled by cos(lat)), which is accurate to well under a percent at
// the segment lengths used here and avoids a costly great-circle
// cross-track computation per segment.
// -----------------------------------------------------------
function distanceToPath(lat, lng, points) {
  if (!points || points.length === 0) return Infinity;
  if (points.length === 1) {
    return haversine(lat, lng, points[0][0], points[0][1]);
  }

  let best = Infinity;

  for (let i = 0; i < points.length - 1; i++) {
    const [aLat, aLng] = points[i];
    const [bLat, bLng] = points[i + 1];

    // Scale longitudes by the cosine of the segment's mid-latitude.
    const cosLat = Math.cos(toRad((aLat + bLat) / 2));
    const ax = aLng * cosLat, ay = aLat;
    const bx = bLng * cosLat, by = bLat;
    const px = lng * cosLat,  py = lat;

    const dx = bx - ax, dy = by - ay;
    const lenSq = dx * dx + dy * dy;

    // Projection parameter of the click onto the segment, clamped to
    // [0, 1] so we measure to the segment rather than the infinite line.
    let t = lenSq === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));

    const ddx = px - (ax + t * dx);
    const ddy = py - (ay + t * dy);
    best = Math.min(best, Math.sqrt(ddx * ddx + ddy * ddy));
  }

  return best * KM_PER_DEG;
}

// The same for a `path` item, whose `branches` are as good as its main line
const distanceToLines = (item, lat, lng) =>
  Math.min(...[item.points, ...(item.branches || [])].map((points) => distanceToPath(lat, lng, points)));

// -----------------------------------------------------------
// POINT_QUIZZES items: point, path, area, ocean, hline, vline.
// `onWater` is true when the click missed every country.
// -----------------------------------------------------------
function hitsPlace(item, lat, lng, onWater) {
  switch (item.type) {
    case "hline":
      return Math.abs(lat - item.lat) < 8;
    case "vline": {
      let diff = Math.abs(lng - item.lng) % 360;
      if (diff > 180) diff = 360 - diff;
      return diff < 10;
    }
    case "ocean":
      return onWater && hitsOutline(lat, lng, item.outline);
    case "area":
      return hitsOutline(lat, lng, item.outline) || Boolean(item.bounds) && isInBounds(lat, lng, item.bounds);
    case "path":
      return distanceToLines(item, lat, lng) <= (item.tolerance || 250) ||
        Boolean(item.outline) && isInOutline(lat, lng, item.outline);
    default:
      return haversine(lat, lng, item.lat, item.lng) <= (item.radius || 500);
  }
}

// The Equator, the Tropics, the Prime Meridian and the Date Line
const isReference = (item) => item.type === "hline" || item.type === "vline";

// How many km a click is from a place, or 0 if it's in its outline
function distanceToPlace(item, lat, lng) {
  switch (item.type) {
    case "hline":
      return Math.abs(lat - item.lat) * KM_PER_DEG;
    case "vline": {
      const diff = Math.abs(lng - item.lng) % 360;
      return Math.min(diff, 360 - diff) * KM_PER_DEG * Math.cos(toRad(lat));
    }
    case "ocean":
    case "area":
      return isInOutline(lat, lng, item.outline) ? 0
        : Math.min(...item.outline.map((ring) => distanceToPath(lat, lng, [...ring, ring[0]])));
    case "path":
      return item.outline && isInOutline(lat, lng, item.outline) ? 0 : distanceToLines(item, lat, lng);
    default:
      return haversine(lat, lng, item.lat, item.lng);
  }
}

const nearestPlace = (all, lat, lng) =>
  all.reduce((a, b) => (distanceToPlace(b, lat, lng) < distanceToPlace(a, lat, lng) ? b : a));

// -----------------------------------------------------------
// On the whole-world map a river or a strait is thinner than a pixel, and on
// a phone 150 km is only 2 px. So a click within 10 screen pixels of a place
// also counts, but only when no other place in the list is closer. Without
// that condition, a click on the far end of the English Channel would pass
// for the Dover Strait, and one on the Tigris for the Euphrates.
// -----------------------------------------------------------
const SLACK_PX = 10;

function hitsOnScreen(item, all, lat, lng, kmPerPx) {
  return distanceToPlace(item, lat, lng) <= SLACK_PX * kmPerPx && nearestPlace(all, lat, lng) === item;
}

// CHOKEPOINTS
function hitsWaterway(item, all, lat, lng, kmPerPx) {
  return hitsPlace(item, lat, lng) || hitsOnScreen(item, all, lat, lng, kmPerPx);
}

// -----------------------------------------------------------
// Index of the dot closest to (x, y), or -1 if none is within `reach`.
// Works in screen pixels: what counts is the dot the person sees nearest
// their cursor, so zooming in is what separates neighbors.
// -----------------------------------------------------------
function nearestDot(dots, x, y, reach) {
  let best = -1, bestDist = reach;
  dots.forEach(([dx, dy], i) => {
    const d = Math.hypot(dx - x, dy - y);
    if (d <= bestDist) { best = i; bestDist = d; }
  });
  return best;
}

// -----------------------------------------------------------
// ZONE_MAPS (zones.js): climate and agriculture
//
// `grid` holds one run-length encoded string per half degree of latitude,
// from 90N down. "3a2." means three cells of the first zone, then two with
// no zone.
//
// The zones were traced from a compressed image, so their edges are only
// good to a degree or so. A zone counts as hit if it occurs anywhere within
// ZONE_SLACK_KM of the click, which absorbs that error.
// -----------------------------------------------------------
const ZONE_CELL_DEG = 0.5;
const ZONE_SLACK_KM = 150;

function decodeZoneGrid(rows) {
  return rows.map((row) =>
    row.replace(/(\d+)([a-z.])/g, (_, n, cell) => cell.repeat(Number(n))));
}

// Zone indexes within `km` of a point, nearest first. Empty in mid-ocean.
function zonesNear(grid, lat, lng, km = ZONE_SLACK_KM) {
  const nearest = new Map();
  const rows = grid.length, cols = grid[0].length;
  const dLat = km / KM_PER_DEG;
  const dLng = Math.min(180, dLat / Math.max(0.05, Math.cos(toRad(lat))));
  const rowOf = (l) => Math.floor((90 - l) / ZONE_CELL_DEG);
  const colOf = (l) => Math.floor((l + 180) / ZONE_CELL_DEG);

  for (let r = Math.max(0, rowOf(lat + dLat)); r <= Math.min(rows - 1, rowOf(lat - dLat)); r++) {
    for (let c = colOf(lng - dLng); c <= colOf(lng + dLng); c++) {
      const cell = grid[r][((c % cols) + cols) % cols];
      if (cell === ".") continue;
      const own = r === rowOf(lat) && c === colOf(lng);
      const d = own ? 0 : haversine(lat, lng,
        90 - (r + 0.5) * ZONE_CELL_DEG, -180 + (c + 0.5) * ZONE_CELL_DEG);
      const zone = cell.charCodeAt(0) - 97;
      if (d <= km && d < (nearest.has(zone) ? nearest.get(zone) : Infinity)) nearest.set(zone, d);
    }
  }
  return [...nearest].sort((a, b) => a[1] - b[1]).map(([zone]) => zone);
}
