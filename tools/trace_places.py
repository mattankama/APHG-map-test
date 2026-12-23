#!/usr/bin/env python3
"""Write outlines.js: the real shapes of the deserts, seas, lakes, oceans and
rivers, and of the two mountain ranges that are too wide for a line.

Rectangles and a dozen hand-placed points are wrong for places like these. They look
wrong on the home map, where the Nile was a zigzag without its bend in Sudan. And
they score wrong: the Mediterranean's box took in Ankara, the Pacific's the ocean
off Florida, and the Congo's line left out its upper course.

Sources:
  Natural Earth 1:10m, public domain, https://www.naturalearthdata.com
  (last run with the files as they were on December 21, 2026)
    geography_regions_polys (deserts, mountains), geography_marine_polys, lakes,
    rivers_lake_centerlines
  The class climate map, from zones.js, where Natural Earth is wrong:
    - Its Sahara reaches into South Sudan, and its Sahel leaves out Niamey and
      takes in the Nubian Desert. The line between them is the class map's line
      between arid and semiarid, and the Sahel is the semiarid zone below it. In
      the east that zone runs on to Kenya, so there the Sahel stops where
      Natural Earth's does, near 10 N. Its last stretch, from the Blue Nile to the
      Red Sea, was drawn by eye. See sahara_and_sahel().
    - Its Kalahari has an arm through Etosha into Angola, which is cut off.
  The International Hydrographic Organization's Limits of Oceans and Seas (S-23, 1953),
  for the oceans south of 60.5 S, where Natural Earth has a Southern Ocean. The quiz
  has four oceans, so the other three go on to the pole. See FAR_SOUTH.

The Amazon starts at the head of the Apurímac, the source farthest from the sea, and
goes down the Ene, the Tambo and the Ucayali, all of which Natural Earth calls Ucayali.
The Marañón is the other headwater. It has a course of its own, which ends on the
Amazon's. Natural Earth leaves out the top of both: the last 20 km up to Nevado Mismi,
and the last 45 km up to Lake Lauricocha. Nothing was added for those.

Siberia is not here. Its outline is in data.js, and follows Russia's border.

This is a one-off build tool. The site only loads the outlines.js it writes.

Usage (needs nothing but Python):
  for f in geography_regions_polys geography_marine_polys lakes rivers_lake_centerlines; do
    curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_$f.geojson
  done
  python3 tools/trace_places.py <folder with those files> zones.js outlines.js
"""
import heapq
import json
import math
import sys

# Which Natural Earth waters make up each one in the quiz. An entry can be cut
# down with (name, a, b, c), which keeps the side where a*lng + b*lat <= c.
SEAS = {
    "Great Lakes": ["Lake Superior", "Lake Michigan", "Lake Huron", "Lake Erie", "Lake Ontario"],
    "Mediterranean Sea": [
        "Mediterranean Sea", "Alboran Sea", "Balearic Sea", "Golfe du Lion", "Ligurian Sea",
        "Tyrrhenian Sea", "Ionian Sea", "Adriatic Sea", "Aegean Sea", "Sea of Crete",
        "Gulf of Sidra", "Gulf of Gabès"],
    "Black Sea": ["Black Sea", "Sea of Azov"],
    "Caspian Sea": ["Caspian Sea", "Garabogaz Bay"],
    "Red Sea": ["Red Sea", "Gulf of Suez", "Gulf of Aqaba"],
    # Most maps carry the name on to India's southern tip, over the Laccadive Sea.
    "Arabian Sea": ["Arabian Sea", "Gulf of Oman", ("Laccadive Sea", 1, 0, 77.5)],
    "South China Sea": ["South China Sea", "Gulf of Tonkin", "Gulf of Thailand"],
    "Caribbean Sea": ["Caribbean Sea", "Gulf of Honduras"],
    "Aral Sea": ["North Aral Sea", "South Aral Sea"],
    "Bay of Bengal": ["Bay of Bengal"],
    "Persian Gulf": ["Persian Gulf"],
    "Lake Victoria": ["Lake Victoria"],
    "Baltic Sea": ["Baltic Sea", "Gulf of Bothnia", "Gulf of Finland", "Gulf of Riga"],
    "Bering Sea": ["Bering Sea", "Gulf of Anadyr'", "Bristol Bay", "Norton Sound"],
    "Lake Chad": ["Lake Chad"],
}

# An ocean includes the seas that open onto it, but not the enclosed ones: the
# Mediterranean, Black, Baltic and Red Seas and the Persian Gulf. A sea that
# atlases give to different oceans is in both.
OCEANS = {
    "Pacific Ocean": [
        "North Pacific Ocean", "South Pacific Ocean", "Philippine Sea", "Coral Sea",
        "Great Barrier Reef", "Tasman Sea", "Bass Strait", "South China Sea", "Gulf of Thailand",
        "Gulf of Tonkin", "Taiwan Strait", "East China Sea", "Yellow Sea", "Bo Hai", "Korea Strait",
        "Sea of Japan", "Sea of Okhotsk", "Shelikhova Gulf", "Bering Sea", "Gulf of Anadyr'",
        "Bristol Bay", "Norton Sound", "Gulf of Alaska", "Golfo de California", "Solomon Sea",
        "Bismarck Sea", "Gulf of Papua", "Banda Sea", "Ceram Sea", "Molucca Sea", "Halmahera Sea",
        "Celebes Sea", "Sulu Sea", "Makassar Strait", "Java Sea", "Flores Sea", "Bali Sea",
        "Savu Sea", "Arafura Sea", "Gulf of Carpentaria"],
    "Atlantic Ocean": [
        "North Atlantic Ocean", "South Atlantic Ocean", "Sargasso Sea", "Caribbean Sea",
        "Gulf of Honduras", "Gulf of Mexico", "Bahía de Campeche", "Straits of Florida",
        "Labrador Sea", "Davis Strait", "Denmark Strait", "Norwegian Sea", "North Sea", "Skagerrak",
        "Inner Seas", "Irish Sea", "Bristol Channel", "English Channel", "Bay of Biscay",
        "Gulf of Guinea", "Bight of Benin", "Bight of Biafra", "Gulf of Saint Lawrence",
        "Gulf of Maine", "Río de la Plata", "Hudson Bay", "James Bay", "Hudson Strait"],
    "Indian Ocean": [
        "INDIAN OCEAN", "Arabian Sea", "Laccadive Sea", "Bay of Bengal", "Andaman Sea",
        "Gulf of Martaban", "Strait of Malacca", "Gulf of Aden", "Gulf of Oman", "Mozambique Channel",
        "Great Australian Bight", "Bass Strait", "Timor Sea", "Joseph Bonaparte Gulf", "Savu Sea",
        "Java Sea", "Flores Sea", "Bali Sea", "Arafura Sea", "Gulf of Carpentaria"],
    "Arctic Ocean": [
        "Arctic Ocean", "Barents Sea", "White Sea", "Kara Sea", "Laptev Sea", "East Siberian Sea",
        "Chukchi Sea", "Beaufort Sea", "Amundsen Gulf", "The North Western Passages",
        "Viscount Melville Sound", "M'Clure Strait", "Gulf of Boothia", "Foxe Basin", "Baffin Bay",
        "Kane Basin", "Lincoln Sea", "Greenland Sea", "Hudson Bay", "Hudson Strait",
        ("Norwegian Sea", 0, -1, -65)],
}

# What the three oceans get south of 60.5 S, where Natural Earth's end: everything down
# to the pole between these longitudes. Antarctica isn't on the map, so it needn't be cut
# out. The limits are the meridians of Cape Horn (67 16 W), Cape Agulhas (20 E) and South
# East Cape, Tasmania (146 55 E). The Pacific is in two parts because it crosses 180.
# North of 60.5 S nothing was changed, and there Natural Earth's Indian Ocean goes on past
# Tasmania, to 166 E.
FAR_SOUTH = {
    "Pacific Ocean": [(146.92, 180), (-180, -67.27)],
    "Atlantic Ocean": [(-67.27, 20)],
    "Indian Ocean": [(20, 146.92)],
}

# Source and mouth of each river, (lat, lng), with a place on the way for the one
# that would otherwise take a shortcut, over to the Tigris. The Marañón's mouth is
# where it meets the Ucayali.
RIVERS = {
    "Rhine": ((46.7, 8.7), (51.9, 4.1)),
    "Amazon": ((-15.34, -71.67), (0.2, -50.3)),
    "Marañón": ((-9.91, -76.62), (-4.445, -73.489)),
    "Yangtze": ((34.1, 93.0), (31.4, 121.6)),
    "Mississippi": ((47.24, -95.2), (29.15, -89.25)),
    "Ganges": ((30.9, 79.1), (22.5, 90.5)),
    "Nile": ((0.43, 33.2), (31.4, 30.4)),
    "Congo": ((-11.7, 26.2), (-6.05, 12.4)),
    "Indus": ((31.5, 81.0), (24.1, 67.5)),
    "Yellow": ((35.0, 96.5), (37.8, 119.1)),
    "Seine": ((47.5, 4.7), (49.43, 0.1)),
    "Danube": ((47.95, 8.5), (45.15, 29.65)),
    "Tigris River": ((38.4, 39.2), (31.0, 47.43)),
    "Euphrates River": ((39.9, 41.2), (35.95, 39.0), (31.0, 47.43)),
}


def read(path):
    """{name: [outer ring, ...]}, rings as [(lng, lat), ...] without the repeated end"""
    out = {}
    with open(path, encoding="utf8") as f:
        for feature in json.load(f)["features"]:
            props = {k.lower(): v for k, v in feature["properties"].items()}
            shape = feature["geometry"]
            polygons = shape["coordinates"] if shape["type"] == "MultiPolygon" else [shape["coordinates"]]
            out.setdefault(props.get("name") or "", []).extend(
                [(x, y) for x, y, *_ in p[0][:-1]] for p in polygons)
    return out


def keep_side(ring, a, b, c):
    """The part of a ring where a*lng + b*lat <= c"""
    out = []
    for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
        d0, d1 = a * x0 + b * y0 - c, a * x1 + b * y1 - c
        if d0 <= 0:
            out.append((x0, y0))
        if (d0 < 0 < d1) or (d1 < 0 < d0):
            t = d0 / (d0 - d1)
            out.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
    return out


def area(ring):
    return abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]))) / 2


def simplify(points, tolerance):
    """Douglas-Peucker on a line. The tolerance is in degrees of latitude."""
    if len(points) < 3:
        return points
    (x0, y0), (x1, y1) = points[0], points[-1]
    k = math.cos(math.radians((y0 + y1) / 2))
    dx, dy = (x1 - x0) * k, y1 - y0
    size = dx * dx + dy * dy
    worst, at = 0, 0
    for i, (x, y) in enumerate(points[1:-1], 1):
        px, py = (x - x0) * k, y - y0
        t = max(0, min(1, (px * dx + py * dy) / size)) if size else 0
        off = math.hypot(px - t * dx, py - t * dy)
        if off > worst:
            worst, at = off, i
    if worst <= tolerance:
        return [points[0], points[-1]]
    return simplify(points[:at + 1], tolerance)[:-1] + simplify(points[at:], tolerance)


def simplify_ring(ring, tolerance):
    # Split at the corner farthest from the first one, so neither half is closed
    far = max(range(len(ring)), key=lambda i: math.dist(ring[0], ring[i]))
    return simplify(ring[:far + 1], tolerance)[:-1] + simplify(ring[far:] + ring[:1], tolerance)[:-1]


def km(a, b):
    k = math.cos(math.radians((a[1] + b[1]) / 2))
    return 111.2 * math.hypot((a[0] - b[0]) * k, a[1] - b[1])


def course(lines, source, mouth):
    """The shortest way from source to mouth along the rivers in Natural Earth, which
    has a river in many pieces, under its name in each country it passes"""
    start, end = source[::-1], mouth[::-1]
    west, east = sorted((start[0], end[0]))
    south, north = sorted((start[1], end[1]))
    near = [l for l in lines if any(west - 8 < x < east + 8 and south - 8 < y < north + 8 for x, y in l)]
    steps = {}
    def join(a, b, cost):
        steps.setdefault(a, []).append((b, cost))
        steps.setdefault(b, []).append((a, cost))
    for l in near:
        for a, b in zip(l, l[1:]):
            join(a, b, km(a, b))
    # Pieces don't always touch. Jumping a gap costs extra, so it's a last resort.
    grid = {}
    for p in steps:
        grid.setdefault((math.floor(p[0] * 5), math.floor(p[1] * 5)), []).append(p)
    for l in near:
        for p in (l[0], l[-1]):
            x, y = math.floor(p[0] * 5), math.floor(p[1] * 5)
            for q in [q for i in (-1, 0, 1) for j in (-1, 0, 1) for q in grid.get((x + i, y + j), [])]:
                if q != p and km(p, q) < 20:
                    join(p, q, 10 * km(p, q))
    first = min(steps, key=lambda p: km(p, start))
    best, came, todo = {first: 0}, {}, [(0, first)]
    while todo:
        cost, p = heapq.heappop(todo)
        if cost > best[p]:
            continue
        for q, more in steps[p]:
            if cost + more < best.get(q, math.inf):
                best[q], came[q] = cost + more, p
                heapq.heappush(todo, (cost + more, q))
    path = [min(best, key=lambda p: km(p, end))]  # the closest it gets, in a delta
    while path[-1] != first:
        path.append(came[path[-1]])
    return path[::-1]


def strip(west, east):
    """A ring from 60.5 S to the pole. It has corners on the way down because distances
    to a side are measured with the longitudes scaled for its middle."""
    lats = [-60.5, -65, -70, -75, -80, -85, -90]
    return [(west, y) for y in lats] + [(east, y) for y in lats[::-1]]


def read_lines(path):
    with open(path, encoding="utf8") as f:
        shapes = [feature["geometry"] for feature in json.load(f)["features"]]
    return [[(x, y) for x, y, *_ in line] for shape in shapes if shape
            for line in (shape["coordinates"] if shape["type"] == "MultiLineString" else [shape["coordinates"]])]


# ---------------------------------------------------------------------------
# The Sahara and the Sahel are put together from two sources on a 0.1 degree grid
# ---------------------------------------------------------------------------
STEP = 0.1
WEST, EAST, SOUTH, NORTH = -19, 40, 4, 37
COLS, ROWS = round((EAST - WEST) / STEP), round((NORTH - SOUTH) / STEP)


def fill(rings):
    """The cells (col, row) inside the rings, even-odd. Row 0 is the southernmost."""
    cells = set()
    for row in range(ROWS):
        y = SOUTH + (row + 0.5) * STEP
        xs = sorted(x0 + (x1 - x0) * (y - y0) / (y1 - y0)
                    for ring in rings for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1])
                    if (y0 > y) != (y1 > y))
        for a, b in zip(xs[::2], xs[1::2]):
            first, last = math.ceil((a - WEST) / STEP - 0.5), math.floor((b - WEST) / STEP - 0.5)
            cells.update((col, row) for col in range(max(0, first), min(COLS - 1, last) + 1))
    return cells


def largest_patch(cells):
    best, left = set(), set(cells)
    while left:
        patch, todo = set(), [left.pop()]
        while todo:
            c, r = todo.pop()
            patch.add((c, r))
            for n in ((c + 1, r), (c - 1, r), (c, r + 1), (c, r - 1)):
                if n in left:
                    left.remove(n)
                    todo.append(n)
        best = max(best, patch, key=len)
    return best


def around(cells):
    """The longest loop around the cells, so any holes are filled"""
    after = {}
    for c, r in cells:
        for inside, a, b in (((c, r - 1), (c, r), (c + 1, r)), ((c + 1, r), (c + 1, r), (c + 1, r + 1)),
                             ((c, r + 1), (c + 1, r + 1), (c, r + 1)), ((c - 1, r), (c, r + 1), (c, r))):
            if inside not in cells:
                after.setdefault(a, []).append(b)
    loops = []
    while after:
        start = at = next(iter(after))
        loop = []
        while True:
            loop.append(at)
            nexts = after[at]
            to = nexts.pop()
            if not nexts:
                del after[at]
            at = to
            if at == start:
                break
        loops.append(loop)
    return [(WEST + c * STEP, SOUTH + r * STEP) for c, r in max(loops, key=len)]


def smooth(cells, known, reach=8):
    """Evens out an edge: a cell is in if most known cells within `reach` cells are,
    taking the average twice. Leaving out unknown cells keeps the sea from
    wearing away the coast."""
    def blur(grid):
        for _ in range(2):  # the second turn does the columns
            sums = []
            for line in grid:
                run = [0]
                for v in line:
                    run.append(run[-1] + v)
                n = len(line)
                sums.append([run[min(n, i + reach + 1)] - run[max(0, i - reach)] for i in range(n)])
            grid = [list(column) for column in zip(*sums)]
        return grid

    share = [[1 if (c, r) in cells else 0 for c in range(COLS)] for r in range(ROWS)]
    weight = [[1 if (c, r) in known else 0 for c in range(COLS)] for r in range(ROWS)]
    for _ in range(2):
        share, weight = blur(share), blur(weight)
    return {(c, r) for r in range(ROWS) for c in range(COLS) if share[r][c] * 2 > weight[r][c] > 0}


def sahara_and_sahel(regions, climate):
    lat = lambda row: SOUTH + (row + 0.5) * STEP
    lng = lambda col: WEST + (col + 0.5) * STEP
    zone = {z["id"]: fill([[tuple(p) for p in ring[:-1]] for a in z["areas"] for ring in a["rings"]])
            for z in climate["zones"]}
    known = set().union(*zone.values())
    natural_sahara, natural_sahel = fill(regions["SAHARA"]), fill(regions["SAHEL"])

    # From Chad eastward, the Sahel's southern edge is Natural Earth's
    stop = {}
    for c, r in natural_sahel:
        if lng(c) >= 14:
            stop[c] = min(r, stop.get(c, r))
    sahel = {(c, r) for c, r in zone["semiarid"] - zone["arid"]
             if lat(r) < 20 and lng(c) < 36 and r >= stop.get(c, 0 if lng(c) < 14 else ROWS)}
    # By eye: past the Blue Nile the class map has only desert and highlands, but the
    # Sahel goes on along the foot of the highlands, by Kassala, to the Red Sea.
    sahel |= {(c, r) for c, r in natural_sahel - zone["highland"]
              if lng(c) > 34 and lat(r) < 14 + 0.9 * (lng(c) - 34)}
    sahel = largest_patch(smooth(largest_patch(sahel), known))

    # The Sahara is what Natural Earth has north of that, down to the Sahel. There
    # it has a notch at the bend of the Niger, which would show as a gap.
    top, last = {}, max(c for c, _ in sahel)
    for c, r in sahel:
        top[c] = max(r, top.get(c, r))
    row_20n = round((20 - SOUTH) / STEP)
    sahara = {(c, r) for c, r in natural_sahara if r > top.get(min(c, last), 0)}
    sahara |= {(c, r) for c in top if (c, row_20n) in natural_sahara for r in range(top[c] + 1, row_20n)}
    sahara = largest_patch(sahara)
    # Tucked under the Sahel, which is painted later, so that no gap shows
    tucked = {(c, r - n) for c, r in sahara for n in range(1, 3)} & sahel
    return around(sahara | tucked), around(sahel)


def main(folder, zones_path, out_path):
    regions = read(f"{folder}/ne_10m_geography_regions_polys.geojson")
    waters = {**read(f"{folder}/ne_10m_lakes.geojson"), **read(f"{folder}/ne_10m_geography_marine_polys.geojson")}
    with open(zones_path, encoding="utf8") as f:
        source = f.read()
    zones = json.loads(source[source.index("const ZONE_MAPS = ") + 18:].rstrip().rstrip(";"))

    sahara, sahel = sahara_and_sahel(regions, zones["climate"])
    # The arm into Angola is cut off across its neck, from 22 S 15.8 E to 20.8 S 18.5 E
    kalahari = keep_side(regions["KALAHARI DESERT"][0], -0.444, 1, -20.8 - 0.444 * 18.5)
    outlines = {name: [simplify_ring(ring, 0.1)] for name, ring in {
        "Sahara": sahara,
        "Great Sandy Desert Australia": regions["GREAT SANDY DESERT"][0],
        "Gobi": regions["GOBI DESERT"][0],
        "Kalahari": kalahari,
        "Sahel": sahel,
    }.items()}

    # These are never drawn and are scored with 150 km to spare, so they can be coarse
    for group, tolerance, smallest in ((SEAS, 0.15, 0.02), (OCEANS, 0.4, 1)):
        for name, parts in group.items():
            rings = []
            for part in parts:
                source_name, side = (part, None) if isinstance(part, str) else (part[0], part[1:])
                for ring in waters[source_name]:
                    ring = keep_side(ring, *side) if side else ring
                    if area(ring) >= smallest:
                        rings.append(simplify_ring(ring, tolerance))
            outlines[name] = rings + [strip(*sides) for sides in FAR_SOUTH.get(name, [])]
    # The other ranges are narrow enough for the line in data.js and its tolerance
    outlines["Andes"] = [simplify_ring(ring, 0.15) for ring in regions["ANDES"]]
    outlines["Atlas"] = [simplify_ring(ring, 0.15) for ring in regions["ATLAS MOUNTAINS"]]

    lines_of_rivers = read_lines(f"{folder}/ne_10m_rivers_lake_centerlines.geojson")
    whole, courses = {}, {}
    for name, stops in RIVERS.items():
        full = []
        for a, b in zip(stops, stops[1:]):
            full += course(lines_of_rivers, full[-1][::-1] if full else a, b)[1 if full else 0:]
        # Natural Earth ends some rivers where they widen into an estuary
        if km(full[-1], stops[-1][::-1]) > 25:
            full.append(stops[-1][::-1])
        whole[name] = full
    mouths = {full[-1] for full in whole.values()}
    for name, full in whole.items():
        # Where another river ends on this one, the point has to stay, so that they touch
        cuts = [0] + [i for i, p in enumerate(full[1:-1], 1) if p in mouths] + [len(full) - 1]
        courses[name] = [full[0]]
        for a, b in zip(cuts, cuts[1:]):
            courses[name] += simplify(full[a:b + 1], 0.05)[1:]
        print(f"{name:30s} {sum(map(km, full, full[1:])):5.0f} km {len(courses[name]):5d} points")

    drawn = {"Sahara", "Great Sandy Desert Australia", "Gobi", "Kalahari", "Sahel"}
    text = lambda points, digits: "[" + ",".join(f"[{round(y, digits):g},{round(x, digits):g}]" for x, y in points) + "]"
    rows = []
    for name, rings in outlines.items():
        rows.append(f"  {json.dumps(name)}: [{','.join(text(ring, 2 if name in drawn else 1) for ring in rings)}]")
        print(f"{name:30s} {len(rings):3d} rings {sum(map(len, rings)):5d} points")
    with open(out_path, "w", encoding="utf8") as f:
        f.write("""/* Generated by tools/trace_places.py, mostly from Natural Earth 1:10m (public
   domain). Do not edit by hand. That script says what comes from where, and which
   seas count as part of each ocean. Points are [lat, lng], as in data.js. */

// Areas, each a list of rings
const OUTLINES = {
""" + ",\n".join(rows) + """
};

// Rivers, from source to mouth
const COURSES = {
""" + ",\n".join(f"  {json.dumps(name)}: {text(points, 2)}" for name, points in courses.items()) + "\n};\n")


if __name__ == "__main__":
    main(*sys.argv[1:])
