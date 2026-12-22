#!/usr/bin/env python3
"""Trace the climate and agriculture maps in the class PDF into zones.js.

The PDF ("Climate Zones & Agriculture Zones.pdf") is what the test is graded
against, so zones come from it and not from another climate dataset.

How it works, per map:
  1. Pull the embedded image out of the PDF.
  2. Match every pixel to the closest legend colour (CIELAB distance).
     Borders, graticule lines and lettering match nothing and stay unknown.
  3. Fit the map's projection by lining its land up with real coastlines.
  4. Sample the pixels onto a 0.25 degree lat/lng grid, apply the few hand
     corrections below, and fill unknown land from the nearest known land.
  5. Write a 0.5 degree grid (used for scoring) and smoothed outlines of each
     separate area (used for drawing).

This is a one-off build tool. The site only loads the zones.js it writes.

Usage:
  python3 -m venv venv && venv/bin/pip install pillow numpy scipy scikit-image pymupdf
  venv/bin/python tools/trace_zones.py <class.pdf> <countries-50m.json> <zones.js> [overlay_dir]

countries-50m.json: https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json
"""
import io
import json
import sys

import numpy as np
import pymupdf
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.optimize import minimize
from skimage.color import rgb2lab
from skimage.measure import approximate_polygon, find_contours

RES = 0.25                      # working grid, degrees
NLAT, NLNG = int(180 / RES), int(360 / RES)
LAT = 90 - (np.arange(NLAT) + .5) * RES
LNG = -180 + (np.arange(NLNG) + .5) * RES
LN, LA = np.meshgrid(LNG, LAT)

ROBINSON_X = [1, .9986, .9954, .99, .9822, .973, .96, .9427, .9216, .8962,
              .8679, .835, .7986, .7597, .7186, .6732, .6213, .5722, .5322]
ROBINSON_Y = [0, .062, .124, .186, .248, .31, .372, .434, .4958, .5571,
              .6176, .6769, .7346, .7903, .8435, .8936, .9394, .9761, 1]


def robinson(p, lng, lat):
    """Climate map. p = centre x, equator y, px per degree, centre lng, px to pole."""
    a = np.abs(lat)
    t = np.arange(0, 91, 5)
    return (p[0] + p[2] * (lng - p[3]) * np.interp(a, t, ROBINSON_X),
            p[1] - p[4] * np.sign(lat) * np.interp(a, t, ROBINSON_Y))


def equal_parallels(p, lng, lat):
    """Agriculture map: evenly spaced parallels, elliptical meridians."""
    return (p[0] + p[2] * (lng - p[3]) * np.sqrt(np.clip(1 - p[5] * (lat / 90) ** 2, .01, 1)),
            p[1] - p[4] * lat)


# (id, name exactly as printed in the legend, legend group, swatch pixel x, y)
MAPS = {
    "climate": dict(
        page=0, project=robinson, box=(0, 0, 1095, 540),
        start=[501.1, 320.6, 3.351, -.27, 305.6], step=[4, 4, .05, 1, 4],
        zones=[
            ("tropical_rainy", "Tropical rainy", "Tropical climates", 1133, 69),
            ("tropical_wet_dry", "Tropical wet and dry", "Tropical climates", 1133, 100),
            ("semiarid", "Semiarid", "Dry climates", 1131, 162),
            ("arid", "Arid", "Dry climates", 1131, 193),
            ("dry_summer", "Dry summer subtropical", "Warm Mid-Latitude climates", 1131, 263),
            ("humid_subtropical", "Humid subtropical", "Warm Mid-Latitude climates", 1131, 294),
            ("marine_west", "Marine west coast", "Warm Mid-Latitude climates", 1131, 325),
            ("humid_cont_warm", "Humid continental, warm summer", "Cold Mid-Latitude climates", 1132, 393),
            ("humid_cont_cool", "Humid continental, cool summer", "Cold Mid-Latitude climates", 1132, 446),
            ("subarctic", "Subarctic", "Cold Mid-Latitude climates", 1132, 501),
            ("arctic", "Arctic", "Polar climates", 1133, 567),
            ("ice_cap", "Ice cap", "Polar climates", 1133, 598),
            ("highland", "Highland", "Highland", 1133, 638),
        ]),
    "agriculture": dict(
        page=1, project=equal_parallels, box=(0, 0, 1400, 800),
        start=[674.3, 485.1, 4.364, 11.45, 5.337, .6435], step=[4, 4, .05, 1, .05, .04],
        zones=[
            ("pastoral_nomadism", "Pastoral nomadism", "Developing countries", 24, 490),
            ("shifting_cultivation", "Shifting cultivation", "Developing countries", 24, 505),
            ("wet_rice", "Intensive subsistence, wet rice dominant", "Developing countries", 24, 520),
            ("not_wet_rice", "Intensive subsistence, wet rice not dominant", "Developing countries", 24, 548),
            ("plantation", "Plantation", "Developing countries", 24, 577),
            ("mixed_crop", "Mixed crop and livestock", "Developed countries", 24, 619),
            ("dairy", "Dairy", "Developed countries", 24, 634),
            ("grain", "Grain", "Developed countries", 24, 650),
            ("livestock_ranching", "Livestock ranching", "Developed countries", 24, 665),
            ("mediterranean", "Mediterranean", "Developed countries", 24, 681),
            ("commercial_gardening", "Commercial gardening", "Developed countries", 24, 696),
            ("little_none", "Little or no agriculture", "Little or no agriculture", 24, 725),
        ]),
}

# Places where the PDF's coloured strips are only two or three pixels wide, so
# JPEG blending hides their colour from classify(). Read off the enlarged PDF by
# eye and painted over the land inside each [lng, lat] outline.
CORRECTIONS = {
    "climate": [
        # Slovenia, inland Croatia, Bosnia, western Serbia; yellow along the coast
        ("marine_west", [(13.6, 46.7), (17.2, 46.4), (19.2, 45.6), (20.6, 43.8), (20.6, 42.8), (19.2, 43.0),
                         (17.4, 43.9), (15.6, 45.0), (13.8, 45.8)]),
        ("dry_summer", [(13.3, 45.8), (15.6, 45.0), (17.4, 43.9), (19.2, 43.0), (20.4, 42.4), (20.4, 41.0),
                        (18.5, 41.0), (13.0, 44.8)]),
        # Chile's southern islands and Tierra del Fuego
        ("marine_west", [(-76.5, -43.2), (-73.4, -43.2), (-74.2, -47.5), (-73.2, -51.0), (-70.5, -52.4),
                         (-68.0, -52.3), (-63.0, -54.0), (-66.0, -56.5), (-76.5, -54.0)]),
        # Bali to Timor
        ("tropical_wet_dry", [(114.4, -7.9), (128.0, -7.0), (128.0, -11.2), (114.4, -11.2)]),
    ],
    "agriculture": [
        # New Zealand: North Island, then the South Island's east side
        ("dairy", [(172.0, -34.0), (176.4, -36.5), (176.6, -39.4), (174.9, -41.7), (173.4, -39.6)]),
        ("livestock_ranching", [(176.4, -37.3), (179.0, -37.3), (178.2, -39.8), (175.4, -42.0), (174.9, -41.7),
                                (176.6, -39.4)]),
        ("livestock_ranching", [(172.4, -41.6), (174.8, -41.2), (174.0, -43.0), (171.6, -44.4), (170.4, -43.8)]),
        ("mixed_crop", [(170.4, -43.8), (171.8, -44.4), (171.0, -46.2), (168.8, -47.0), (167.9, -46.0)]),
    ],
}


def land_grid(topo_path):
    """Rasterise world-atlas countries onto the working grid."""
    topo = json.load(open(topo_path))
    (sx, sy), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
    arcs = [np.cumsum(np.array(a), axis=0) * [sx, sy] + [tx, ty] for a in topo["arcs"]]

    def ring(ids):
        return np.concatenate([arcs[i] if i >= 0 else arcs[~i][::-1] for i in ids])
    im = Image.new("L", (NLNG, NLAT))
    draw = ImageDraw.Draw(im)
    for geo in topo["objects"]["countries"]["geometries"]:
        for poly in geo["arcs"] if geo["type"] == "MultiPolygon" else [geo["arcs"]]:
            pts = ring(poly[0])
            # Unwrap rings that cross the date line, then draw both halves.
            x = np.degrees(np.unwrap(np.radians(pts[:, 0])))
            for shift in (-360, 0, 360):
                if x.max() + shift > -180 and x.min() + shift < 180:
                    draw.polygon([((a + shift + 180) / RES, (90 - b) / RES)
                                  for a, b in zip(x, pts[:, 1])], fill=1)
    return np.array(im).astype(bool)


def classify(rgb, spec):
    """Per-pixel zone index, or -1 where nothing in the legend matches."""
    lab = rgb2lab(rgb)
    legend = np.array([np.median(rgb[y - 3:y + 4, x - 5:x + 6].reshape(-1, 3), axis=0)
                       for *_, x, y in spec["zones"]])
    dist = np.linalg.norm(lab[:, :, None] - rgb2lab(legend[None] / 255.)[0][None, None], axis=3)
    zone = dist.argmin(2)
    limit = np.full(len(legend), 9.)
    for i, z in enumerate(spec["zones"]):
        if z[0] == "little_none":       # pale grey: easily confused with coastal shading
            limit[i] = 5
    zone[dist.min(2) > limit[zone]] = -1
    # One-pixel slivers are JPEG fringes along borders and lines, not zones.
    out = np.full_like(zone, -1)
    for i in range(len(legend)):
        out[ndi.binary_opening(zone == i, np.ones((2, 2)))] = i
    return out, legend.astype(int)


def fit(pixels, land, spec):
    """Nelder-Mead over the projection, scored by overlap with real land."""
    step = 4
    ln, la, ld = LN[::step, ::step], LA[::step, ::step], land[::step, ::step]
    x0, y0, x1, y1 = spec["box"]
    # Ice cap reads as open sea and marine west coast as graticule lines, so
    # neither helps to find the coast.
    skip = [i for i, z in enumerate(spec["zones"]) if z[0] in ("ice_cap", "marine_west")]
    known = (pixels >= 0) & ~np.isin(pixels, skip)
    use = (la > -52) & (la < 72)
    w = np.cos(np.radians(la))

    def cost(p):
        x, y = spec["project"](p, ln, la)
        x, y = np.round(x).astype(int), np.round(y).astype(int)
        ok = use & (x >= x0) & (x < x1) & (y >= y0) & (y < y1)
        m = np.zeros_like(ld)
        m[ok] = known[y[ok], x[ok]]
        return 1 - (w * (m & ld))[ok].sum() / (w * (m | ld))[ok].sum()
    p = np.array(spec["start"], float)
    simplex = np.vstack([p] + [p + np.eye(len(p))[i] * s for i, s in enumerate(spec["step"])])
    r = minimize(cost, p, method="Nelder-Mead", options=dict(initial_simplex=simplex, maxiter=600))
    return r.x, 1 - r.fun


def inside(outline):
    im = Image.new("L", (NLNG, NLAT))
    ImageDraw.Draw(im).polygon([((a + 180) / RES, (90 - b) / RES) for a, b in outline], fill=1)
    return np.array(im).astype(bool)


def to_grid(pixels, params, land, spec, corrections):
    x, y = spec["project"](params, LN, LA)
    x, y = np.round(x).astype(int), np.round(y).astype(int)
    x0, y0, x1, y1 = spec["box"]
    ok = (x >= x0) & (x < x1) & (y >= y0) & (y < y1) & (LA > -57)
    g = np.full(LN.shape, -1)
    g[ok] = pixels[y[ok], x[ok]]
    ids = [z[0] for z in spec["zones"]]
    if "ice_cap" in ids:    # its near-white swatch also matches coastal shading
        i = ids.index("ice_cap")
        g[(g == i) & ~((LA > 59) & (LN > -74) & (LN < -10))] = -1
    for zone, outline in corrections:
        g[inside(outline)] = ids.index(zone)
    g[~land] = -1
    # Fill lines, lettering and slight coastline misfit from the nearest zone.
    dist, (iy, ix) = ndi.distance_transform_edt(g < 0, return_indices=True)
    full = g[iy, ix]
    drawn = np.where(dist <= 3 / RES, full, -1)      # runs past the coast; clipped when drawn
    scored = np.where(land & (dist <= 3 / RES), full, -1)
    return drawn, scored


def smooth(grid, n):
    """Majority vote in a small window; keeps -1 where there is no zone."""
    votes = np.stack([ndi.gaussian_filter((grid == i).astype(np.float32), .7) for i in range(n)])
    out = votes.argmax(0)
    out[grid < 0] = -1
    return out


def areas(grid, land, i, min_km2):
    """Separate patches of one zone, largest first, as rings of [lng, lat]."""
    lab, n = ndi.label(grid == i, np.ones((3, 3)))
    cell = (111.195 * RES) ** 2 * np.cos(np.radians(LA)) * land
    size = ndi.sum(cell, lab, np.arange(1, n + 1))
    boxes = ndi.find_objects(lab)
    found = []
    for k in np.argsort(-size):
        if size[k] < min_km2:
            break
        ys, xs = boxes[k]
        mask = np.pad((lab[ys, xs] == k + 1).astype(np.float32), 3)
        rings = []
        for c in find_contours(ndi.gaussian_filter(mask, .6), .5):
            c = approximate_polygon(c, .35)
            if len(c) < 4:
                continue
            la = 90 - (c[:, 0] - 3 + ys.start + .5) * RES
            ln = -180 + (c[:, 1] - 3 + xs.start + .5) * RES
            rings.append([[round(float(a), 1), round(float(b), 1)] for a, b in zip(ln, la)])
        if rings:
            found.append(dict(km2=int(size[k]), rings=rings))
    return found


def encode(grid):
    """0.5 degree grid, one letter per cell ('.' = none), run-length encoded per row."""
    rows = []
    for r in grid[1::2, 1::2]:
        out, i = "", 0
        while i < len(r):
            j = i
            while j < len(r) and r[j] == r[i]:
                j += 1
            out += (str(j - i) if j - i > 1 else "") + ("." if r[i] < 0 else chr(97 + r[i]))
            i = j
        rows.append(out)
    return rows


def main(pdf, topo, out, overlay=None):
    land = land_grid(topo)
    doc = pymupdf.open(pdf)
    result = {}
    for key, spec in MAPS.items():
        img = doc.extract_image(doc[spec["page"]].get_images(full=True)[0][0])["image"]
        rgb = np.asarray(Image.open(io.BytesIO(img)).convert("RGB"))
        pixels, legend = classify(rgb, spec)
        params, iou = fit(pixels, land, spec)
        drawn, scored = to_grid(pixels, params, land, spec, CORRECTIONS[key])
        n = len(spec["zones"])
        drawn, scored = smooth(drawn, n), smooth(scored, n)
        zones = []
        for i, (zid, name, group, *_x) in enumerate(spec["zones"]):
            a = areas(drawn, land, i, 12000)
            zones.append(dict(id=zid, name=name, group=group,
                              color="#%02x%02x%02x" % tuple(legend[i]), areas=a))
            print(f"  {name:46s} {zones[-1]['color']} {len(a):3d} areas {sum(x['km2'] for x in a)/1e6:6.2f}M km2")
        print(f"{key}: land overlap {iou:.3f}, projection {np.round(params, 3).tolist()}")
        result[key] = dict(grid=encode(scored), zones=zones)
        if overlay:
            pal = np.vstack([legend, [235, 240, 240]])
            Image.fromarray(pal[scored].astype(np.uint8)).save(f"{overlay}/{key}-grid.png")
            # Redraw the traced grid in the PDF's own projection, side by side with it.
            x, y = spec["project"](params, LN, LA)
            back = np.full(rgb.shape, 255, np.uint8)
            ok = (scored >= 0) & (x >= 0) & (x < rgb.shape[1] - 1) & (y >= 0) & (y < rgb.shape[0] - 1)
            for dx in (0, 1):
                for dy in (0, 1):
                    back[y[ok].astype(int) + dy, x[ok].astype(int) + dx] = legend[scored[ok]]
            Image.fromarray(np.vstack([rgb, back])).save(f"{overlay}/{key}-compare.png")
    with open(out, "w") as f:
        f.write("/* Generated by tools/trace_zones.py from the class PDF\n"
                "   \"Climate Zones & Agriculture Zones.pdf\". Do not edit by hand.\n"
                "   grid: 0.5 degree rows from 90N, run-length encoded, a = first zone, . = none.\n"
                "   areas: separate patches, largest first; rings are [lng, lat], even-odd fill. */\n"
                "const ZONE_MAPS = " + json.dumps(result, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    main(*sys.argv[1:])
