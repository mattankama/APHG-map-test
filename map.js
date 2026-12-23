/* ============================================================
   map.js — the one map every screen shares

   Two layers, moved together by one d3.zoom transform:
     canvas  sea, waterlines, land, borders, and any painted areas
     svg     dots, lines and labels, which keep a constant size on screen
   Slow computers get a second canvas under the first: see "Slow computers".

   Places are projected once into "base" coordinates (a map 1000 units
   wide) and never again. Fitting, zooming, resizing and the small home
   previews are all just transforms of that base.

   app.js and modes.js say what the map shows with show(), and app.js gets clicks
   back through onClick. Nothing here knows about quizzes.
   ============================================================ */

// Calls back when the browser has nothing better to do. Safari may lack this.
const whenIdle = window.requestIdleCallback ? (f) => requestIdleCallback(f)
  : (f) => setTimeout(() => { const end = performance.now() + 8; f({ timeRemaining: () => end - performance.now() }); }, 50);

const MapView = (() => {
  const BASE_WIDTH = 1000;
  const MAX_ZOOM = 24;               // times the whole-map scale
  const FLY_MS = 550;
  const WATERLINES = [13, 8.5, 4.6]; // px out from the coast, like an engraved atlas
  const FEW_WATERLINES = [4.6];      // where drawing is slow
  const FINEST = 16;                 // level of detail that keeps every point
  const STRETCH = 48;                // segments of a line that are drawn or skipped together
  const DOT_REACH = 48;              // px: how far a click may be from a dot
  // px: how far a click may be from a small country, or from the middle of its ring.
  // One number, so that a country is no harder to click once the map is too close
  // for its ring to show.
  const CLICK_REACH = 9;
  const EDGE_REACH = 10;             // px: how far past the edge of the globe a click may be
  const CLICK_SLIP = 4;              // px: moving less than this between press and release is still a click
  // px: a click could mean either of two dots that are closer together than the first
  // number, if it's almost as near to one as to the other, to within the second.
  const DOTS_TOGETHER = 16, DOTS_ALIKE = 6;
  const MOST_HIDDEN = 1 / 3;         // how much of a place its own name may hide
  const TINY = 3.5;                  // base units, about 1.2 degrees: gets a ring
  const CLOSE_UP = 22;               // base units, about 8 degrees: comeCloser() shows this much each way

  let stage, svg, layer, hitCtx, zoom;
  let bases = {};
  let builders = {};                 // generators for the bases that aren't needed yet
  let base = null;
  let T = d3.zoomIdentity;           // current transform, base units -> px
  let width = 0, height = 0;
  let insets = { top: 0, right: 0, bottom: 0, left: 0 };
  let lastFrame = null;              // re-applied when the stage is resized
  let interactive = false;
  let exploring = false;             // only looking around: clicks mean nothing
  let movedAt = 0;                   // when moveTo() last chose the view
  let wheeledAt = 0, coasting = false;
  let painted = null;                // nothing is drawn until there is one
  let marked = { dots: [], lines: [], labels: [] };
  let ranked = [];                   // measured labels, the ones that matter most first
  let labelK = 0;                    // scale the labels were last looked at
  let drawMs = 0, frameId = 0, settleTimer = null;
  let urgent = true;                 // what's on the canvas can't stay there until the next drawing is done
  let dirty = true;                  // the drawing is out of date, wherever the map is
  let moving = false;
  let slow = (navigator.deviceMemory || 8) <= 4; // can't redraw every frame. Once on, it stays on.
  let lateFrames = 0;                // in this movement
  let flight = null;                 // { target, up } from moveTo() until it lands
  let stopped = null;                // the flight that a press has just interrupted
  let pressed = null;                // { flight, frame, t } while they hold the map: how it was before
  let job = null;                    // { steps, t, paint }: a drawing being made a step at a time
  // The canvas, and one under it on slow computers. `t` is the transform it was
  // drawn at, and `sea` a copy of it without the land.
  const sharp = { canvas: null, t: d3.zoomIdentity, sea: null, seaKey: [] };
  const backdrop = { canvas: null, t: d3.zoomIdentity, sea: null, seaKey: [] };
  let backdropDirty = true, backdropSteps = null;
  let colors = {};
  let clickHandler = null;
  let obstacles = () => [], covered = []; // `covered` is what it last returned

  // ---------------------------------------------------------
  // Base geometry
  // ---------------------------------------------------------

  // Projects a shape into rings of base-unit points.
  function ringsOf(path, shape) {
    const rings = [];
    let ring = null;
    path.context({
      moveTo(x, y) { ring = { points: [[x, y]], closed: false }; rings.push(ring); },
      lineTo(x, y) { ring.points.push([x, y]); },
      closePath() { ring.closed = true; },
      arc() {},
    })(shape);
    return rings;
  }

  // Goes back to the start of a ring with lineTo(). closePath() would take far
  // longer, because Chrome measures the whole path again each time, and with
  // round joins and ends it looks the same.
  function toPath2D(rings) {
    const out = new Path2D();
    for (const { points, closed } of rings) {
      points.forEach(([x, y], i) => (i ? out.lineTo(x, y) : out.moveTo(x, y)));
      if (closed) out.lineTo(...points[0]);
    }
    return out;
  }

  function boundsOf(rings) {
    let b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const { points } of rings) {
      for (const [x, y] of points) {
        b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)];
      }
    }
    return b;
  }

  // The level of detail for scale k: the power of two at or below it.
  const levelFor = (k) => Math.max(0.25, Math.min(FINEST, 2 ** Math.floor(Math.log2(k))));

  // Islands under about 3 px get no waterlines: rings around every atoll in the
  // Pacific would read as targets.
  const minIsland = (k) => (k < 3 ? 2 : k < 9 ? 0.7 : 0.25);

  // How far a line may stray from the original at a level, given in px. The map
  // is drawn at up to twice the level's scale.
  const slack = (level, px) => (level === FINEST ? 0 : px / (2 * level));

  // Douglas-Peucker: drops every point that the line without it passes within
  // `tolerance` of.
  function simplify({ points, closed }, tolerance) {
    const last = points.length - 1;
    if (!tolerance || last < 2) return points;
    const keep = new Uint8Array(last + 1), todo = [];
    keep[0] = keep[last] = 1;
    if (closed) { // it ends where it starts, so begin with the point farthest from there
      const [x0, y0] = points[0];
      const far = d3.greatestIndex(points, ([x, y]) => (x - x0) ** 2 + (y - y0) ** 2);
      keep[far] = 1;
      todo.push(0, far, far, last);
    } else {
      todo.push(0, last);
    }
    while (todo.length) {
      const to = todo.pop(), from = todo.pop();
      const [x0, y0] = points[from], dx = points[to][0] - x0, dy = points[to][1] - y0;
      const length2 = dx * dx + dy * dy;
      let worst = tolerance * tolerance, at = 0;
      for (let i = from + 1; i < to; i++) {
        const x = points[i][0] - x0, y = points[i][1] - y0;
        const along = length2 ? Math.max(0, Math.min(1, (x * dx + y * dy) / length2)) : 0;
        const off = (x - along * dx) ** 2 + (y - along * dy) ** 2;
        if (off > worst) { worst = off; at = i; }
      }
      if (at) {
        keep[at] = 1;
        todo.push(from, at, at, to);
      }
    }
    return points.filter((_, i) => keep[i]);
  }

  // Lines cut into stretches, each with a box, so that drawing can skip the ones
  // off screen. `every` is how many segments go in one: Infinity keeps rings
  // whole, for filling, which closes them. Takes a ring at a time; done() returns
  // near(), below.
  function lineSet(every = STRETCH) {
    const starts = [0], boxes = [], sizes = [], opens = [];
    let xy = [], last = null;

    const add = ({ points, closed }, size) => {
      const n = points.length, segments = closed && every < Infinity ? n : n - 1;
      for (let i = 0; i < segments; i += every) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (let j = i; j <= Math.min(segments, i + every); j++) {
          const [x, y] = points[j % n];
          xy.push(x, y);
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
        starts.push(xy.length);
        boxes.push(x0, y0, x1, y1);
        sizes.push(size);
        opens.push(i === 0); // the others go on from the one before
      }
    };

    // The part of it within `margin` px of a stage at transform t, leaving out
    // rings under `minSize`. Making a path takes a while, so where the map is
    // redrawn every frame it covers more, and is kept until the map leaves that.
    const near = (t, w, h, margin, minSize = 0) => {
      let left = (-margin - t.x) / t.k, right = (w + margin - t.x) / t.k;
      let top = (-margin - t.y) / t.k, bottom = (h + margin - t.y) / t.k;
      if (last && last.minSize === minSize && right - left > last.enough &&
          left >= last.left && right <= last.right && top >= last.top && bottom <= last.bottom) return last.path;
      const enough = (right - left) / 3, extraX = slow ? 0 : (right - left) / 2, extraY = slow ? 0 : (bottom - top) / 2;
      left -= extraX; right += extraX; top -= extraY; bottom += extraY;
      const path = new Path2D();
      let before = -1;
      for (let i = 0, b = 0; i < sizes.length; i++, b += 4) {
        if (sizes[i] < minSize || boxes[b] > right || boxes[b + 2] < left || boxes[b + 1] > bottom || boxes[b + 3] < top) continue;
        let j = starts[i];
        if (opens[i] || before !== i - 1) path.moveTo(xy[j], xy[j + 1]);
        for (j += 2; j < starts[i + 1]; j += 2) path.lineTo(xy[j], xy[j + 1]);
        before = i;
      }
      last = { path, minSize, enough, left, right, top, bottom };
      return path;
    };

    const done = () => {
      xy = new Float32Array(xy);
      return near;
    };
    return { add, done };
  }

  // Something kept at several levels of detail, each made when first needed.
  // `build(level)` is a generator, so that it can also be made a bit at a time.
  function detailed(build) {
    const made = new Map(), begun = new Map();
    const has = (level) => made.has(level);
    // Does a little of the work for a level
    const work = (level) => {
      if (!begun.has(level)) begun.set(level, build(level));
      const { done, value } = begun.get(level).next();
      if (!done) return;
      made.set(level, value);
      begun.delete(level);
    };
    const at = (level) => {
      while (!has(level)) work(level);
      return made.get(level);
    };
    // The closest level there is, for when there's no time to make the right one
    const near = (level) => at(d3.least(made.keys(), (l) => Math.abs(Math.log2(l / level))) || level);
    // One with at least as much detail
    const atLeast = (level) => at(d3.min(made.keys(), (l) => (l >= level ? l : undefined)) || level);
    return { has, work, at, near, atLeast };
  }

  // Runs a generator to the end and returns its result
  function finish(steps) {
    let step = steps.next();
    while (!step.done) step = steps.next();
    return step.value;
  }

  // A generator, because the world takes a while
  function* makeBase({ projection, features, land, borders, graticule, whole, ontoGlobe }) {
    projection.precision(0.05);
    const path = d3.geoPath(projection);
    const landRings = [], borderRings = [];
    for (const coordinates of land.coordinates) {
      landRings.push(...ringsOf(path, { type: "Polygon", coordinates }));
      yield;
    }
    for (const coordinates of borders.coordinates) {
      borderRings.push(...ringsOf(path, { type: "LineString", coordinates }));
      yield;
    }
    const sizeOf = (ring) => { const [x0, y0, x1, y1] = boundsOf([ring]); return Math.max(x1 - x0, y1 - y0); };
    const landSizes = landRings.map(sizeOf);
    const [x0, y0, x1, y1] = boundsOf([...landRings, ...(graticule ? ringsOf(path, graticule) : [])]);
    const extent = [x0 - 8, y0 - 8, x1 + 8, y1 + 8];
    const shapes = new Map();
    for (const f of features) {
      yield;
      const rings = ringsOf(path, f);
      const parts = rings.map((r) => boundsOf([r]));
      const main = parts.length
        ? d3.greatest(parts, (b) => (b[2] - b[0]) * (b[3] - b[1])) : null;
      // `main` is the box of the largest part: framing France should not take
      // in French Guiana.
      if (main) shapes.set(f, { rings, parts, box: boundsOf(rings), main, path: null });
    }
    return {
      projection,
      features: features.filter((f) => shapes.has(f)),
      graticule: graticule && toPath2D(ringsOf(path, graticule)),
      whole: whole || boundsOf(landRings),
      extent, // everything that's ever drawn
      ontoGlobe,
      land: detailed(function* (level) {
        const fill = lineSet(Infinity), edge = lineSet();
        for (const ring of landRings) {
          const points = simplify(ring, slack(level, 0.35));
          fill.add({ points, closed: true }, 0);
          edge.add({ points, closed: true }, 0);
          yield;
        }
        return { fill: fill.done(), edge: edge.done() };
      }),
      // What the waterlines follow
      coast: detailed(function* (level) {
        const out = lineSet();
        for (let i = 0; i < landRings.length; i++) {
          if (landSizes[i] < minIsland(Infinity)) continue;
          out.add({ points: simplify(landRings[i], slack(level, 1)), closed: true }, landSizes[i]);
          yield;
        }
        return out.done();
      }),
      borders: detailed(function* (level) {
        const out = lineSet();
        for (const ring of borderRings) {
          out.add({ points: simplify(ring, slack(level, 0.35)), closed: ring.closed }, 0);
          yield;
        }
        return out.done();
      }),
      has: (feature) => shapes.has(feature),
      shape(feature) {
        const s = shapes.get(feature);
        if (!s.path) s.path = toPath2D(s.rings);
        return s;
      },
      zones: new Map(),
      fills: new WeakMap(),
      outlines: new WeakMap(),
      places: new WeakMap(),
    };
  }

  // Makes one country part of another, both given by the atlas's names. Done on the
  // atlas's shared arcs, so the border between them goes. If the atlas lacks either
  // one, nothing changes.
  function mergeInto(topo, countries, { from, into }) {
    const named = (name) => countries.find((c) => c.properties.name === name);
    const source = named(from), target = named(into);
    if (!source || !target) return countries;
    return countries.filter((c) => c !== source)
      .map((c) => (c === target ? { ...c, ...topojson.mergeArcs(topo, [c, source]) } : c));
  }

  // Returns a function that makes the world map centered on a longitude, a step
  // at a time.
  // `additions` are countries the atlas lacks, and `merges` go to mergeInto().
  // Antarctica is left out: nothing on either study guide is there, and it takes
  // a sixth of the height.
  function worldBuilder(topo, additions, merges) {
    const all = {
      type: "GeometryCollection",
      geometries: merges.reduce((countries, m) => mergeInto(topo, countries, m), topo.objects.countries.geometries)
        .filter((c) => c.properties.name !== "Antarctica"),
    };
    const features = [...topojson.feature(topo, all).features, ...additions];
    const land = topojson.merge(topo, all.geometries);
    land.coordinates.push(...additions.flatMap((f) => f.geometry.coordinates));
    const borders = topojson.mesh(topo, all, (a, b) => a !== b);
    return (center) => {
      const projection = d3.geoNaturalEarth1().rotate([-center, 0]).fitWidth(BASE_WIDTH, { type: "Sphere" });
      const heightOf = (lat) => projection([center, lat])[1];
      return makeBase({
        projection, features, land, borders,
        graticule: d3.geoGraticule().step([20, 20])(),
        whole: [0, heightOf(84), BASE_WIDTH, heightOf(-57)],
        ontoGlobe: globeOf(projection, center),
      });
    };
  }

  // The world map is a globe with curved edges, and the sea is painted past them. Out
  // there the projection doesn't stop but wraps around: the sea left of Alaska would be
  // Siberia. This returns a function that moves a point in base units to the nearest
  // one at its height that is on the globe, and leaves one that already is.
  function globeOf(projection, center) {
    const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
    const [middle, top] = projection([center, 90]), [, bottom] = projection([center, -90]);
    return ([x, y]) => {
      const level = clamp(y, top, bottom), [, lat] = projection.invert([middle, level]);
      // Just short of 180, which could come out at either edge
      const half = projection([center + 179.999, lat])[0] - middle;
      return [clamp(x, middle - half, middle + half), level];
    };
  }

  function buildUS(topo, isIncluded) {
    const all = {
      type: "GeometryCollection",
      geometries: topo.objects.states.geometries.filter((s) => isIncluded(s.properties.name)),
    };
    const collection = topojson.feature(topo, all), margin = 26;
    return makeBase({
      projection: geoAlbersUsaPr().fitExtent([[margin, margin], [BASE_WIDTH - margin, 620 - margin]], collection),
      whole: [0, 0, BASE_WIDTH, 620],
      features: collection.features,
      land: topojson.merge(topo, all.geometries),
      borders: topojson.mesh(topo, all, (a, b) => a !== b),
      ontoGlobe: (point) => point, // flat, so it has no edge to be past
    });
  }

  // Rounds the half-degree steps off a traced outline.
  function soften(ring) {
    for (let pass = 0; pass < 2; pass++) {
      const out = [];
      for (let i = 0; i < ring.length - 1; i++) {
        const [ax, ay] = ring[i], [bx, by] = ring[i + 1];
        out.push([0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by],
                 [0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]);
      }
      out.push(out[0]);
      ring = out;
    }
    return ring;
  }

  // The traced areas of a zone as one path
  function zonePath(b, areas) {
    const key = areas.length === 1 ? areas[0] : areas; // the list around a single one is new each time
    if (!b.zones.has(key)) {
      const rings = areas.flatMap((a) => a.rings)
        .map((r) => ({ points: soften(r).map((p) => b.projection(p)), closed: true }));
      b.zones.set(key, detailed(function* (l) {
        const out = [];
        for (const ring of rings) {
          out.push({ points: simplify(ring, slack(l, 0.35)), closed: true });
          yield;
        }
        return toPath2D(out);
      }));
    }
    return b.zones.get(key);
  }

  // The outline of a country or state. Islands only a few px wide go without: lots of
  // them, as in Canada, would run together into a black mass.
  function outlineOf(b, feature) {
    if (!b.outlines.has(feature)) {
      const { rings, parts } = b.shape(feature);
      b.outlines.set(feature, detailed(function* (level) {
        const out = [];
        for (const [i, [x0, y0, x1, y1]] of parts.entries()) {
          if (Math.max(x1 - x0, y1 - y0) * level < 5) continue;
          out.push({ points: simplify(rings[i], slack(level, 0.35)), closed: true });
          yield;
        }
        return toPath2D(out);
      }));
    }
    return b.outlines.get(feature);
  }

  // Colored countries and states as few paths as possible. Only neighbors in the
  // list go together, because later ones are painted over earlier ones.
  function fillsOf(b, fills) {
    if (!b.fills.has(fills)) {
      const paths = [];
      for (const [feature, color] of fills) {
        if (!paths.length || paths.at(-1).color !== color) paths.push({ color, path: new Path2D() });
        paths.at(-1).path.addPath(b.shape(feature).path);
      }
      b.fills.set(fills, paths);
    }
    return b.fills.get(fills);
  }

  // ---------------------------------------------------------
  // Canvas
  // ---------------------------------------------------------

  // paint = {
  //   fills:  [[feature, color, outline], ...]
  //   zones:  [{ areas, color, outline, border }, ...]   areas from ZONE_MAPS, or like them
  //           An `outline` is a bold line in ink, for what a question is about. A
  //           `border` is a thin one that keeps neighbors of the same color apart.
  //   softBorders: true to let painted colors dominate
  //   sea:    override, for the bodies of water preview
  // }

  // Everything in a paint that comes in levels of detail
  const layersOf = (b, { zones = [], fills = [] }) => [b.land, b.coast, b.borders,
    ...zones.map((z) => zonePath(b, z.areas)),
    ...fills.filter(([, , outline]) => outline).map(([feature]) => outlineOf(b, feature))];

  // The paths draw() needs for a stage at transform t. Where there's no time to
  // make a level of detail, `pick` is "near", and then `exact` can be false.
  function detailFor(b, t, w, h, paint, pick = "at", level = levelFor(t.k)) {
    const layers = layersOf(b, paint);
    const [land, coast, borders, ...others] = layers.map((l) => l[pick](level));
    const zones = others.splice(0, (paint.zones || []).length);
    return {
      land: land.fill(t, w, h, 2), edge: land.edge(t, w, h, 2), borders: borders(t, w, h, 2),
      coast: coast(t, w, h, 16, minIsland(t.k)), zones, outlines: others, fills: fillsOf(b, paint.fills || []),
      exact: layers.every((l) => l.has(level)),
    };
  }

  // Drawing comes in two halves. The first takes the longest, so it's a generator
  // that pauses after each slow part. `detail` is what detailFor() returns.
  function* drawSea(c, b, detail, t, w, h, dpr, paint, lineScale = 1) {
    const k = t.k, px = lineScale / k;
    const sea = paint.sea || colors.sea;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = sea;
    c.fillRect(0, 0, w, h);
    c.setTransform(dpr * k, 0, 0, dpr * k, dpr * t.x, dpr * t.y);
    c.lineJoin = c.lineCap = "round";

    if (b.graticule) {
      c.strokeStyle = colors.graticule;
      c.lineWidth = 0.7 * px;
      c.stroke(b.graticule);
    }

    // Each waterline is a colored stroke with a slightly thinner sea-colored
    // stroke over it, leaving a hairline at the outer edge.
    for (const d of slow ? FEW_WATERLINES : WATERLINES) {
      for (const [color, lineWidth] of [[paint.waterline || colors.waterline, d * 2 + 1], [sea, d * 2 - 0.6]]) {
        c.strokeStyle = color;
        c.lineWidth = lineWidth * px;
        c.stroke(detail.coast);
        yield c;
      }
    }
  }

  function drawLand(c, b, detail, t, w, h, dpr, paint, lineScale = 1) {
    const k = t.k, px = lineScale / k;
    c.setTransform(dpr * k, 0, 0, dpr * k, dpr * t.x, dpr * t.y);
    c.lineJoin = c.lineCap = "round";

    c.fillStyle = colors.land;
    c.fill(detail.land);

    for (const { color, path } of detail.fills) {
      c.fillStyle = color;
      c.fill(path);
    }

    if (paint.zones && paint.zones.length) {
      c.save();
      c.clip(detail.land); // traced zones run past the coast on purpose
      paint.zones.forEach(({ color, outline, border }, i) => {
        const zone = detail.zones[i];
        c.fillStyle = c.strokeStyle = color;
        c.lineWidth = 0.6 * px; // hides hairline gaps between neighbors
        c.fill(zone, "evenodd");
        c.stroke(zone);
        if (outline) {
          c.strokeStyle = colors.ink;
          c.lineWidth = Math.min(2.6, 1 + w / 700) * px; // lighter on phones
          c.stroke(zone);
        } else if (border) {
          c.strokeStyle = colors.ink;
          c.lineWidth = 0.9 * px;
          c.stroke(zone);
        }
      });
      c.restore();
    }

    c.strokeStyle = paint.softBorders ? colors.softBorder : colors.border;
    c.lineWidth = (paint.softBorders ? 0.5 : 0.8) * px;
    c.stroke(detail.borders);
    c.strokeStyle = colors.coast;
    c.lineWidth = 0.8 * px;
    c.stroke(detail.edge);

    // The color goes on again on top of the line, so that only the half outside the edge
    // shows. The other half would cover most of a thin country, such as Chile.
    c.strokeStyle = colors.ink;
    c.lineWidth = 2.8 * px;
    for (const outline of detail.outlines) c.stroke(outline);
    for (const [feature, color, outline] of paint.fills || []) {
      if (!outline) continue;
      c.fillStyle = color;
      c.fill(b.shape(feature).path);
    }
  }

  function draw(...args) {
    finish(drawSea(...args));
    drawLand(...args);
  }

  const same = (a, b) => a.k === b.k && a.x === b.x && a.y === b.y;
  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);

  function sizeCanvas(c, dpr) {
    const w = Math.round(width * dpr), h = Math.round(height * dpr);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    return c.getContext("2d");
  }

  function render() {
    cancelAnimationFrame(frameId);
    clearTimeout(settleTimer);
    frameId = 0;
    if (!painted || !width || !height) return;
    const t = slow && flight ? flight.target : T; // where the map is, or is about to be
    if (slow && !urgent) return renderInSteps(t);
    job = null;
    urgent = false;
    if (slow) {
      finish(drawOn(sharp, t, pixelRatio(), painted));
      dirty = false;
    } else {
      const dpr = pixelRatio(), detail = detailFor(base, t, width, height, painted, "near");
      const start = performance.now(), before = drawMs;
      draw(sizeCanvas(sharp.canvas, dpr), base, detail, t, width, height, dpr, painted);
      drawMs = performance.now() - start;
      dirty = !detail.exact; // then doChores() makes the right one and has it drawn again
      sharp.t = t;
      watchSpeed(before);
      if (slow && !moving) { // draw it with fewer waterlines before anyone sees the others
        urgent = true;
        return render();
      }
    }
    onDrawn();
  }

  function onDrawn() {
    if (slow && backdropDirty && (moving || flight)) finish(drawBackdrop());
    place();
    if (flight && !flight.up) {
      const mine = flight;
      afterTwoFrames(() => { if (flight === mine && !mine.up) takeOff(); });
    }
    if (!moving && !flight) doChores();
  }

  const afterTwoFrames = (f) => requestAnimationFrame(() => requestAnimationFrame(f));

  // ---------------------------------------------------------
  // Slow computers
  //
  // Where a drawing takes longer than a frame, there is only one per movement.
  // A flight's destination is drawn before it takes off, and then the canvas
  // glides into place. What it doesn't cover on the way shows the backdrop, a
  // softer drawing of the whole map. Dragging and zooming slide the last
  // drawing around and sharpen it when they pause.
  //
  // The sharp drawing is made a step at a time, so that the page still answers to
  // the mouse.
  // ---------------------------------------------------------

  // Chrome draws in another process, so there a slow drawing takes no time here
  // but makes the next frame late.
  function watchSpeed(before) {
    if (drawMs > 14 || (drawMs > 8 && before > 8)) return slowDown();
    if (!moving) return;
    const drawnAt = performance.now();
    requestAnimationFrame(() => {
      const gap = performance.now() - drawnAt;
      if (gap > 24 && gap < 250 && ++lateFrames === 3) slowDown(); // longer: a hidden tab
    });
  }

  function slowDown() {
    slow = true;
    if (moving) requestRender(); // to have the destination and the backdrop for the rest of it
  }

  function renderInSteps(t) {
    if (job && job.paint === painted && same(job.t, t)) return; // already on it
    job = { steps: sharpen(t, painted), t, paint: painted };
    goOn();
  }

  function* sharpen(t, paint) {
    if (backdropDirty && flight) yield* drawBackdrop(); // first, while the old drawing hides it
    yield* drawOn(sharp, t, pixelRatio(), paint);
    dirty = paint !== painted;
    onDrawn();
  }

  // Draws the map on one of the two canvases. The sea is often the same as last
  // time, and then its copy will do. The land is drawn in one go, because the
  // canvas may be showing.
  function* drawOn(screen, t, dpr, paint) {
    yield* prepare(t.k, paint);
    const view = [base, detailFor(base, t, width, height, paint), t, width, height, dpr, paint];
    const key = [base, t.k, t.x, t.y, width, height, dpr, paint.sea, paint.waterline];
    if (key.some((value, i) => value !== screen.seaKey[i])) {
      screen.seaKey = [];
      screen.sea = screen.sea || document.createElement("canvas");
      yield* drawSea(sizeCanvas(screen.sea, dpr), ...view);
      screen.seaKey = key;
    }
    const c = sizeCanvas(screen.canvas, dpr);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(screen.sea, 0, 0);
    drawLand(c, ...view);
    screen.t = t;
    place();
  }

  // The whole map, at a lower resolution than the sharp drawing
  function* drawBackdrop() {
    backdropSteps = null;
    if (!backdrop.canvas) {
      backdrop.canvas = document.createElement("canvas");
      backdrop.canvas.className = "backdrop";
      backdrop.canvas.setAttribute("aria-hidden", "true");
      sharp.canvas.before(backdrop.canvas);
    }
    const [x0, y0, x1, y1] = base.extent, k = Math.min(width / (x1 - x0), height / (y1 - y0)), paint = painted;
    const t = d3.zoomIdentity.translate((width - k * (x0 + x1)) / 2, (height - k * (y0 + y1)) / 2).scale(k);
    yield* drawOn(backdrop, t, 1, paint);
    backdropDirty = paint !== painted;
  }

  // Makes what detailFor() will need
  function* prepare(k, paint) {
    const level = levelFor(k);
    for (const layer of layersOf(base, paint)) {
      for (; !layer.has(level); layer.work(level)) yield;
    }
  }

  // Chrome puts drawing off until the result is needed, and then does it all at
  // once. Using one pixel of it after each step makes it keep up.
  function step(steps) {
    const { done, value: c } = steps.next();
    if (c) {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(c.canvas, 0, 0, 1, 1, 0, 0, 1, 1);
      c.restore();
    }
    return done;
  }

  // Works on the job for a few ms, then lets the browser have a turn
  const turns = new MessageChannel();
  let turnQueued = false;
  function goOn() {
    if (!turnQueued) turns.port2.postMessage(0);
    turnQueued = true;
  }
  turns.port1.onmessage = () => {
    turnQueued = false;
    const start = performance.now();
    while (job && performance.now() - start < 6) {
      const mine = job;
      if (step(mine.steps) && job === mine) job = null;
    }
    if (job) goOn();
  };

  // Slides and scales both canvases from where they were drawn to where the map is.
  // Flying in, the sharp one starts as a small rectangle in the middle. It fades
  // in as it grows, or its edge would show against the softer backdrop.
  function place() {
    for (const { canvas, t } of [sharp, backdrop]) {
      if (!canvas) continue;
      const s = T.k / t.k;
      canvas.style.transform = same(T, t) ? "" : `translate(${T.x - t.x * s}px, ${T.y - t.y * s}px) scale(${s})`;
    }
    const covers = flight && backdrop.canvas ? T.k / sharp.t.k : 1;
    sharp.canvas.style.opacity = covers < 0.9 ? Math.max(0, (covers - 0.5) / 0.4) : "";
  }

  // ---------------------------------------------------------
  // When to draw
  // ---------------------------------------------------------

  // For when the paint, the base or the size changes
  function outdate() {
    dirty = backdropDirty = true;
    backdropSteps = null;
  }

  function requestRender() {
    if (!frameId) frameId = requestAnimationFrame(render);
  }

  // While nothing else is going on, gets the right level of detail ready if the
  // drawing had to do without, then the backdrop and the levels one step in and
  // out.
  let choresQueued = false;
  function doChores() {
    if (choresQueued) return;
    choresQueued = true;
    whenIdle((idle) => {
      choresQueued = false;
      if (moving || flight || !painted || !width || !height) return; // they go on when it stops
      if (slow && backdropDirty) {
        let steps = backdropSteps || drawBackdrop();
        do { if (step(steps)) steps = null; } while (steps && idle.timeRemaining() > 8);
        backdropSteps = steps;
        return doChores();
      }
      const level = levelFor(T.k), layers = layersOf(base, painted);
      const lowest = levelFor(wholeScale() * 0.9), highest = levelFor(wholeScale() * MAX_ZOOM);
      for (const next of [level, level * 2, level / 2]) {
        if (next !== level && (next < lowest || next > highest)) continue;
        for (const layer of layers) {
          while (!layer.has(next)) {
            if (idle.timeRemaining() < 1) return doChores();
            layer.work(next);
          }
        }
        if (next === level && dirty) requestRender();
      }
    });
  }

  // While moving, redraw every frame if the computer keeps up. If not, slide the
  // drawings around, and redraw sharply when the motion pauses.
  function onMove() {
    adjustLabels();
    placeMarks();
    if (!slow) return requestRender();
    if (backdropDirty && painted && moving && !jumping) finish(drawBackdrop());
    place();
    if (!flight) renderSoon();
  }

  function renderSoon() {
    job = null; // it would only be in the way
    clearTimeout(settleTimer);
    settleTimer = setTimeout(render, 90);
  }

  // ---------------------------------------------------------
  // Dots, lines and labels
  // ---------------------------------------------------------

  // marks = {
  //   dots:   [{ at: [lng, lat], cls, r, feature }]
  //   lines:  [{ path: [[lng, lat], ...], cls }]
  //   labels: [{ at: [lng, lat], text, cls, keep, gap, centered, onLine, around, inside, aside }]
  // }
  // `keep` labels always show; others are dropped where they'd collide.
  // A label goes beside its place, on whichever side is free, `gap` px away (12
  // if left out). A `centered` one goes on the place itself, and an `onLine` one
  // above or below it, for a line that runs left to right.
  // One that goes `around` a place ({ features } or { areas }, as in a view's `look`)
  // is on it like a centered one, unless it would hide too much of it at this scale.
  // Then it's just outside the edge.
  // One that is wider than the feature it belongs `inside` goes to `aside`
  // ([lng, lat]) instead, with a line between the two.
  // A dot with a `feature` is a ring around a tiny country. It goes away once
  // the map is close enough to see the country itself.
  // Every `feature` and `inside` has to be on the map that's showing.
  // A dot can have other fields too. describe() hands back the dot as it was given.
  function marks({ dots = [], lines = [], labels = [] } = {}) {
    labels = labels.map((l) => ({ ...l, xy: l.xy || base.projection(l.at) })).filter((l) => l.xy).map((l) => {
      if (l.around) return { ...l, place: placeOf(l.around) };
      if (!l.inside) return l;
      const [x0, y0, x1, y1] = base.shape(l.inside).main;
      return { ...l, room: [x1 - x0, y1 - y0], isOut: false, home: l.xy, away: l.aside && base.projection(l.aside) };
    });
    const leaders = labels.filter((l) => l.aside).map((l) => ({ path: [l.at, l.aside], cls: "leader", of: l }));
    marked = {
      dots: dots.map((d) => ({ r: 5, ...d, given: d, xy: base.projection(d.at), size: d.feature ? sizeIn(base, d.feature) : 0 }))
        .filter((d) => d.xy),
      lines: [...lines, ...leaders].map((l) => ({ ...l, d: linePath(l.path), points: l.path.map((p) => base.projection(p)) })),
      labels,
    };
    renderMarks();
  }

  // What a label `around` a place has to know about it, in base units:
  //   edge   the outline of its largest part
  //   box    the box around that
  //   parts  the boxes of its other parts, such as Corsica
  //   inner  points spread evenly over the largest part
  //   roomy  what roomyFrom() found, by the width of the name
  function placeOf({ features = [], areas = [] }) {
    const key = features[0] || areas[0];
    if (!base.places.has(key)) {
      const rings = [...features.flatMap((f) => base.shape(f).rings.map((r) => r.points)),
                     ...areas.flatMap((a) => a.rings.map((r) => r.map((p) => base.projection(p))))];
      const main = d3.greatest(rings, (r) => Math.abs(d3.polygonArea(r)));
      const box = boundsOf([{ points: main }]), [x0, y0, x1, y1] = box, steps = d3.range(0.025, 1, 0.05);
      const points = simplify({ points: main, closed: true }, Math.max(x1 - x0, y1 - y0) / 200);
      base.places.set(key, {
        box,
        edge: [...points, points[0]],
        parts: rings.filter((r) => r !== main).map((r) => boundsOf([{ points: r }])),
        inner: d3.cross(steps, steps, (i, j) => [x0 + (x1 - x0) * i, y0 + (y1 - y0) * j])
          .filter((p) => d3.polygonContains(points, p)),
        roomy: new Map(),
      });
    }
    return base.places.get(key);
  }

  // The scale from which a name in the middle of its place hides little enough of it.
  // The name hides each point up to the scale that moves the point out from under it.
  function roomyFrom({ place, xy: [x, y], width: w, size }) {
    if (!place.roomy.has(w)) {
      const across = w / 2 + 2, down = size * 0.62; // with the white around the letters
      const scales = place.inner.map(([px, py]) => Math.min(across / Math.abs(px - x), down / Math.abs(py - y)));
      place.roomy.set(w, d3.quantile(scales, 1 - MOST_HIDDEN) || 0);
    }
    return place.roomy.get(w);
  }

  const isShown = (dot) => dot.size * T.k < dot.r * 3.6;

  // Width or height of a country's largest part, whichever is more
  function sizeIn(b, feature) {
    const [x0, y0, x1, y1] = b.shape(feature).main;
    return Math.max(x1 - x0, y1 - y0);
  }

  // Too small to see on any screen without zooming in
  const isTiny = (feature) => sizeIn(ownBase(feature), feature) < TINY;

  function linePath(coordinates) {
    return d3.geoPath(base.projection)({ type: "LineString", coordinates }) || "";
  }

  function renderMarks() {
    layer.select(".lines").selectAll("g").data(marked.lines).join((enter) => {
      const g = enter.append("g");
      g.append("path").attr("class", "casing");
      g.append("path").attr("class", "stroke");
      return g;
    }).attr("class", (l) => "line " + (l.cls || ""))
      .each(function (l) {
        l.node = this;
        d3.select(this).selectAll("path").attr("d", l.d);
      });

    layer.select(".dots").selectAll("g").data(marked.dots).join((enter) => {
      const g = enter.append("g");
      g.append("circle").attr("class", "ring");
      g.append("circle").attr("class", "core");
      g.append("path").attr("class", "cross").attr("d", "M-3.6 -3.6L3.6 3.6M3.6 -3.6L-3.6 3.6");
      return g;
    }).attr("class", (d) => "dot " + (d.cls || ""))
      .each(function (d) {
        d.node = this;
        d3.select(this).select(".core").attr("r", d.r);
        d3.select(this).select(".ring").attr("r", d.r * 2.2);
      });

    layer.select(".labels").selectAll("text").data(marked.labels).join("text")
      .attr("class", (l) => "label " + (l.cls || ""))
      .text((l) => l.text)
      .each(function (l) { l.node = this; });

    ranked = [];
    arrangeLabels();
  }

  // Every write costs time later, even one that changes nothing.
  function setStyle(node, name, value) {
    if (node.style[name] !== value) node.style[name] = value;
  }

  function placeMarks() {
    layer.select(".lines").attr("transform", T);
    for (const { node, of } of marked.lines) setStyle(node, "display", of && !(of.isOut && of.shown) ? "none" : "");
    for (const d of marked.dots) {
      const shown = isShown(d);
      setStyle(d.node, "display", shown ? "" : "none");
      if (shown) d.node.setAttribute("transform", `translate(${T.apply(d.xy)})`);
    }
    for (const l of marked.labels) {
      if (!l.shown) continue;
      const [x, y] = T.apply(l.xy);
      l.node.setAttribute("transform", `translate(${x + l.dx},${y + l.dy})`);
    }
  }

  const overlap = (a, b) =>
    Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
    Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

  // Boxes around dots and along lines, so names don't sit on their own river, and
  // around places that are too small for their names. Those have the label as `of`.
  function marksInTheWay() {
    const boxes = marked.dots.filter(isShown).map((d) => {
      const [x, y] = T.apply(d.xy);
      return [x - d.r, y - d.r, x + d.r, y + d.r];
    });
    for (const l of marked.labels) {
      if (!l.place || T.k >= l.roomy) continue;
      const [x0, y0, x1, y1] = l.place.box;
      boxes.push(Object.assign([...T.apply([x0, y0]), ...T.apply([x1, y1])], { of: l }));
    }
    for (const { points, cls } of marked.lines) {
      if (/reference|leader/.test(cls)) continue;
      d3.pairs(points.map((p) => T.apply(p)), ([x0, y0], [x1, y1]) => {
        const n = Math.min(60, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8));
        for (let i = 0; i <= n; i++) {
          const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
          boxes.push([x - 4, y - 4, x + 4, y + 4]);
        }
      });
    }
    return boxes;
  }

  // How far up or down a name can go in a feature of this size, in px
  const slide = (room, size) => Math.max(0, Math.min(height, (room[1] * T.k - size) / 2));

  // How far a line of points reaches along one axis, between two values on the other:
  // [least, most]. Infinity and -Infinity if it doesn't get there. `across` is 0 to go
  // along x and 1 along y.
  function reachOf(points, across, from, to) {
    const up = 1 - across;
    let least = Infinity, most = -Infinity;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], slope = (b[across] - a[across]) / (b[up] - a[up]);
      if (Math.max(a[up], b[up]) < from || Math.min(a[up], b[up]) > to) continue;
      for (const p of [a, b]) {
        const outside = Math.max(from, Math.min(to, p[up])) - p[up]; // cut off there
        const at = p[across] + (outside ? slope * outside : 0);
        if (at < least) least = at;
        if (at > most) most = at;
      }
    }
    return [least, most];
  }

  // The ways to put a name just outside the edge of its place: level with its middle,
  // below and above it, and then a line higher and lower at its sides. `edge` is how far
  // the place reaches there in base units, so that the name can keep up with it while
  // the map zooms, and `off` is px down from the middle. They're kept for as long as the
  // scale is the same, along with what is under the name there.
  function waysBeside(l) {
    const { ways, place, xy: [x, y], width: w, size } = l, { k } = T;
    if (ways && ways.k === k && ways.w === w) return ways;
    const level = (off) => {
      const [left, right] = reachOf(place.edge, 0, y + (off - size / 2) / k, y + (off + size / 2) / k);
      if (off && !isFinite(left)) return []; // it doesn't reach that far up or down
      return [{ side: "right", edge: right - x, off }, { side: "left", edge: left - x, off }];
    };
    const [top, bottom] = reachOf(place.edge, 1, x - w / 2 / k, x + w / 2 / k);
    l.ways = [...level(0), { side: "below", edge: bottom - y }, { side: "above", edge: top - y },
              ...level(-1.2 * size), ...level(1.2 * size)];
    return Object.assign(l.ways, { k, w });
  }

  const ON = { side: "on" }; // on the place itself

  // One of those ways as a spot at this scale, at least `gap` px from the middle
  function spotFor({ size, gap = 0, width: w, xy }, way) {
    const clear = 7, edge = way.edge * T.k;
    switch (way.side) {
      case "right": return ["start", Math.max(gap, edge + clear), way.off + size * 0.35, way];
      case "left": return ["end", Math.min(-gap, edge - clear), way.off + size * 0.35, way];
      case "below": return ["middle", 0, Math.max(gap, edge + clear) + size * 0.7, way];
      case "above": return ["middle", 0, Math.min(-gap, edge - clear), way];
    }
    // The longest names are pushed sideways if they'd stick out of the map.
    const [x] = T.apply(xy), half = w / 2 + 8;
    const push = Math.max(insets.left + half, Math.min(width - insets.right - half, x)) - x;
    return ["middle", Math.abs(push) < half ? push : 0, size * 0.35, way];
  }

  // Whether a name there would be at sea (0), partly on some coast (1) or on a neighbor (2)
  function landUnder(l, way) {
    if (way.land === undefined) {
      const [x0, y0, x1, y1] = boxAt(l, spotFor(l, way));
      let onLand = 0; // of 9 points along the name
      for (let i = 0; i < 9 && onLand < 3; i++) if (featureAt(x0 + (x1 - x0) * i / 8, (y0 + y1) / 2)) onLand++;
      way.land = Math.ceil(onLand / 2);
    }
    return way.land;
  }

  // For a label `around` a place. It's on the place if that leaves enough of it to see,
  // and otherwise beside it, at sea if possible. A country's or state's name on a neighbor
  // could be taken for the neighbor's, so only a `keep` label goes there: its place is the
  // one that's highlighted. `side` is the one to try first, if any.
  // Finding out what is under a name takes the longest. So this is a generator, and leaves
  // out what `taken` rules out anyway: a name that isn't `keep` can't go on top of others.
  function* spotsAround(l, taken, side) {
    const most = l.keep || !l.around.features ? 2 : 1;
    const ways = waysBeside(l).filter((way) => l.keep || isFree(boxAt(l, spotFor(l, way)), taken));
    if (!l.isOut) yield spotFor(l, ON);
    for (const way of ways) if (way.side === side && landUnder(l, way) <= most) yield spotFor(l, way);
    for (let land = 0; land <= most; land++) {
      for (const way of ways) if (way.side !== side && landUnder(l, way) === land) yield spotFor(l, way);
    }
    if (most < 2 && l.isOut) yield spotFor(l, ON);
  }

  // Is this place, or a name beside it, anywhere near the stage?
  function isNear({ place, width: w }) {
    const [x0, y0] = T.apply([place.box[0], place.box[1]]), [x1, y1] = T.apply([place.box[2], place.box[3]]);
    return x1 > -w - 60 && x0 < width + w + 60 && y1 > -80 && y0 < height + 80;
  }

  // Where a label may go, best first: [text-anchor, dx, dy]
  function spotsOf({ gap = 12, size, centered, onLine, room, isOut, home, away }) {
    // At the end of its line: after it to the east, on top of it elsewhere
    if (isOut) return [away[0] > home[0] ? ["start", 4, size * 0.33] : ["middle", 0, -5]];
    // In the middle of its feature, or higher or lower where a neighbor's name
    // is in the way
    if (room) {
      return d3.range(0, slide(room, size) + 0.01, size * 0.55).flatMap((off) => (off ? [-off, off] : [0]))
        .map((off) => ["middle", 0, size * 0.35 + off]);
    }
    if (centered) return [["middle", 0, size * 0.35]];
    // Beside a line that runs left to right, never across it
    if (onLine) return [["middle", 0, -8], ["middle", 0, 8 + size * 0.8]];
    return [["start", gap, size * 0.33], ["end", -gap, size * 0.33],
            ["middle", 0, gap + size * 0.8], ["middle", 0, -gap],
            ["start", gap * 0.8, gap + size * 0.4], ["end", -gap * 0.8, gap + size * 0.4],
            ["start", gap * 0.8, -gap * 0.6], ["end", -gap * 0.8, -gap * 0.6]];
  }

  function boxAt(l, [anchor, dx, dy]) {
    const [x, y] = T.apply(l.xy);
    const left = x + dx - (anchor === "end" ? l.width : anchor === "middle" ? l.width / 2 : 0);
    return [left - 2, y + dy - l.size * 0.8, left + l.width + 2, y + dy + l.size * 0.25];
  }

  const hiddenBy = (taken, box) => d3.sum(taken, (b) => overlap(box, b)) * 3;
  const isFree = (box, taken) => hiddenBy(taken, box) < 0.5;

  // The first spot clear of other labels, dots and the edges, or the least bad.
  // null if there are no `spots`.
  // A name whose place is off the map is fine out there: it's ready to be
  // dragged into view.
  function bestSpot(l, spots, taken, inTheWay) {
    const parts = l.place ? l.place.parts.map((b) => [...T.apply([b[0], b[1]]), ...T.apply([b[2], b[3]])]) : [];
    const area = [insets.left + 6, insets.top + 6, width - insets.right - 6, height - insets.bottom - 6];
    const [x, y] = T.apply(l.xy), away = !l.keep && (x < 0 || y < 0 || x > width || y > height);
    let best = null;
    for (const spot of spots) {
      const box = boxAt(l, spot);
      const unseen = away && !overlap(box, [0, 0, width, height]);
      const outside = unseen ? 0 : (box[2] - box[0]) * (box[3] - box[1]) - overlap(box, area);
      const blocked = outside * 4 + hiddenBy(taken, box);
      // Its own place is only in the way of a name that would go on it.
      const cost = blocked + (l.centered ? 0 : d3.sum(inTheWay, (b) => (b.of === l && spot[3] !== ON ? 0 : overlap(box, b)))) +
        (l.place && spot[3] !== ON ? d3.sum(parts, (b) => overlap(box, b)) : 0);
      if (!best || cost < best.cost - 0.5) best = { spot, box, blocked, cost };
      if (cost < 0.5) break;
    }
    return best;
  }

  function putLabel(l, spot, shown) {
    const [anchor, dx, dy] = spot;
    Object.assign(l, { spot, dx, dy, shown });
    setStyle(l.node, "textAnchor", anchor);
    setStyle(l.node, "display", shown ? "" : "none");
  }

  function hideLabel(l) {
    l.shown = false;
    setStyle(l.node, "display", "none");
  }

  // Sets the width and size of every label. Measuring is slow if anything has
  // changed since the last time, so all of it comes before any changes.
  const measured = new Map();
  function measureLabels() {
    const keyOf = (l) => `${l.cls || ""}|${l.text}`, unknown = marked.labels.filter((l) => !measured.has(keyOf(l)));
    for (const { node } of unknown) setStyle(node, "display", "");
    for (const l of unknown) {
      const w = l.node.getComputedTextLength(); // 0 if the map is hidden
      if (w) measured.set(keyOf(l), { width: w, size: parseFloat(getComputedStyle(l.node).fontSize) || 15 });
    }
    for (const l of marked.labels) {
      Object.assign(l, measured.get(keyOf(l)) || { width: 0, size: 15 });
      if (l.place) l.roomy = roomyFrom(l);
    }
  }

  // For a label that belongs inside or around a place: moves it out or back in,
  // whichever suits the scale. Returns whether it needs a new spot.
  function resettle(l) {
    if (l.place) {
      const before = l.isOut;
      l.isOut = T.k < l.roomy;
      return l.isOut !== before;
    }
    if (!l.room) return false;
    const isOut = Boolean(l.away) && l.width > l.room[0] * T.k;
    const fits = isOut || !l.spot || Math.abs(l.dy - l.size * 0.35) <= slide(l.room, l.size) + 1;
    if (isOut === l.isOut && fits) return false;
    Object.assign(l, { isOut, xy: isOut ? l.away : l.home, spot: null });
    return true;
  }

  // Greedy placement of every label, for when the map is still
  function arrangeLabels() {
    if (!width || !height) return;
    measureLabels();
    ranked = d3.sort(marked.labels, (l) => (l.keep ? 0 : 1));
    labelK = T.k;

    covered = obstacles();
    const taken = [...covered], inTheWay = marksInTheWay();
    for (const l of ranked) {
      resettle(l);
      // Where someone has moved the map themselves, a name stays on the side of
      // its place it was on if it can, so that letting go doesn't shuffle them.
      const stays = l.spot && !lastFrame;
      const spots = l.place ? (l.keep || isNear(l) ? spotsAround(l, taken, stays && l.spot[3].side) : [])
        : stays ? [l.spot, ...spotsOf(l)] : spotsOf(l);
      const best = bestSpot(l, spots, taken, inTheWay);
      if (best) putLabel(l, best.spot, l.keep || best.blocked < 0.5);
      else hideLabel(l);
      if (l.shown) taken.push(best.box);
    }
    placeMarks();
  }

  // The same while it moves, but names stay put as far as possible. Zooming out,
  // one that runs into a more important one goes to another side of its dot, or
  // away. Otherwise, hidden ones appear once there is room. It's never both at
  // once, or names would flicker.
  // One `around` a place takes longer to find a spot for, and the results can have
  // 200 of them. So unless it's a `keep` one, it only keeps up with the edge of its place,
  // and gets out of the way of others. The rest has to wait until the map is still.
  function adjustLabels() {
    const zoomingOut = T.k < labelK, taken = [];
    labelK = T.k;
    let inTheWay = null;
    const place = (l) => {
      inTheWay = inTheWay || marksInTheWay();
      const best = bestSpot(l, l.place ? spotsAround(l, taken, l.spot && l.spot[3].side) : spotsOf(l), [...covered, ...taken], inTheWay);
      putLabel(l, best.spot, l.keep || best.blocked < 0.5);
      if (l.shown) taken.push(best.box);
    };
    const canWait = (l) => l.place && !l.keep;
    for (const l of ranked) {
      const moved = !canWait(l) && resettle(l);
      if (!l.shown) continue;
      if (l.place && !moved) [, l.dx, l.dy] = l.spot = spotFor(l, l.spot[3]);
      const box = moved ? null : boxAt(l, l.spot);
      const isInTheWay = !moved && zoomingOut && !l.keep && taken.some((b) => overlap(box, b) > 0.5);
      if (isInTheWay && canWait(l)) hideLabel(l);
      else if (moved || isInTheWay) place(l);
      else taken.push(box);
    }
    if (!zoomingOut) ranked.filter((l) => !l.shown && !canWait(l)).forEach(place);
  }

  // ---------------------------------------------------------
  // Moving around
  // ---------------------------------------------------------

  // Transform that fits a base-unit box inside the stage, clear of the insets
  // and of the `right` and `below` px at those edges.
  function fit([x0, y0, x1, y1], { pad = 0, right = 0, below = 0, maxScale = Infinity, cover = false } = {}) {
    const w = Math.max(40, width - insets.left - insets.right - right - pad * 2);
    const h = Math.max(40, height - insets.top - insets.bottom - below - pad * 2);
    const ratio = [w / Math.max(1e-6, x1 - x0), h / Math.max(1e-6, y1 - y0)];
    const k = Math.min(cover ? Math.max(...ratio) : Math.min(...ratio), maxScale);
    return d3.zoomIdentity
      .translate(insets.left + pad + w / 2 - k * (x0 + x1) / 2,
                 insets.top + pad + h / 2 - k * (y0 + y1) / 2)
      .scale(k);
  }

  // The centroid, unless the shape curves around it as Norway and Vietnam do.
  // Then, the point inside that is farthest from the edge.
  function insideOf(points) {
    const middle = d3.polygonCentroid(points);
    if (d3.polygonContains(points, middle)) return middle;
    const [x0, y0, x1, y1] = boundsOf([{ points }]), steps = d3.range(0.02, 1, 0.04);
    const inside = d3.cross(steps, steps, (i, j) => [x0 + (x1 - x0) * i, y0 + (y1 - y0) * j])
      .filter((p) => d3.polygonContains(points, p));
    return d3.greatest(inside, (p) => d3.min(points, (q) => Math.hypot(p[0] - q[0], p[1] - q[1]))) || middle;
  }

  const ownBase = (feature) => Object.values(bases).find((b) => b.has(feature));
  const wholeScale = () => fit(base.whole).k;

  function boxOf(view) {
    const [west, south, east, north] = view;
    const points = [];
    for (let i = 0; i <= 12; i++) {
      for (let j = 0; j <= 12; j++) {
        const p = base.projection([west + (east - west) * i / 12, south + (north - south) * j / 12]);
        if (p) points.push(p);
      }
    }
    return [d3.min(points, (p) => p[0]), d3.min(points, (p) => p[1]),
            d3.max(points, (p) => p[0]), d3.max(points, (p) => p[1])];
  }

  // Transform that puts a point, in base units, in the middle of the stage
  const centeredOn = ([x, y], k) => d3.zoomIdentity.translate(width / 2 - k * x, height / 2 - k * y).scale(k);

  function moveTo(frame, animate) {
    lastFrame = frame;
    movedAt = performance.now();
    if (!width || !height) return;
    zoom.scaleExtent([wholeScale() * 0.9, wholeScale() * MAX_ZOOM]);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    svg.interrupt();
    stopped = null;
    const target = frame();
    if (!animate || still || same(target, T)) return jump(target);
    flight = { target, up: false };
    if (slow) requestRender(); // it takes off once the destination is drawn
    else takeOff();
  }

  function takeOff() {
    flight.up = true;
    svg.transition().duration(FLY_MS).call(zoom.transform, flight.target);
  }

  let jumping = false;
  function jump(t) {
    flight = null;
    urgent = urgent || !same(t, sharp.t);
    jumping = true;
    svg.call(zoom.transform, t);
    jumping = false;
  }

  function fitWhole({ animate = true, right = 0, below = 0 } = {}) {
    moveTo(() => fit(base.whole, { right, below }), animate);
  }

  // Fills the stage with [west, south, east, north].
  function fitView(view, { animate = true, cover = true, pad = 0, right = 0, below = 0 } = {}) {
    if (!view) return fitWhole({ animate, right, below });
    const box = boxOf(view);
    moveTo(() => fit(box, { cover, pad, right, below }), animate);
  }

  // Box around any mix of [lng, lat] points, features and traced areas.
  function boxAround({ points = [], features = [], areas = [] }) {
    const boxes = [
      ...points.map((p) => base.projection(p)).filter(Boolean).map(([x, y]) => [x, y, x, y]),
      ...features.map((f) => base.shape(f).main),
      ...areas.map((a) => boundsOf([{ points: a.rings[0].map((p) => base.projection(p)) }])),
    ];
    return boxes.length ? [d3.min(boxes, (b) => b[0]), d3.min(boxes, (b) => b[1]),
                           d3.max(boxes, (b) => b[2]), d3.max(boxes, (b) => b[3])] : null;
  }

  // Brings places into view, without zooming in so far that the surroundings
  // stop being recognizable.
  function frame(places, { animate = true, zoomLimit = 6 } = {}) {
    const box = boxAround(places);
    if (!box) return;
    moveTo(() => fit(box, {
      pad: Math.min(120, width / 6, height / 6), maxScale: wholeScale() * zoomLimit,
    }), animate);
  }

  // Close enough to tell the countries around a click apart, on any screen
  function comeCloser(x, y) {
    const [bx, by] = T.invert([x, y]);
    moveTo(() => fit([bx - CLOSE_UP, by - CLOSE_UP, bx + CLOSE_UP, by + CLOSE_UP]), true);
    if (flight) flight.closer = true;
  }

  // How far exploring can go: any part of the map can be brought to the middle
  // of the stage, but no farther, so it can't be lost.
  function keepInReach(t) {
    const [x0, y0, x1, y1] = base.whole, [x, y] = t.invert([width / 2, height / 2]);
    return t.translate(x - Math.max(x0, Math.min(x1, x)), y - Math.max(y0, Math.min(y1, y)));
  }

  // Where the map is, or will be once it has landed
  const destination = () => (flight ? flight.target : T);

  // Would someone have trouble seeing this there?
  function hardToSee(places, minSize) {
    const box = boxAround(places), t = destination();
    if (!box) return false;
    const [x0, y0] = t.apply([box[0], box[1]]), [x1, y1] = t.apply([box[2], box[3]]);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, edge = 30;
    return Math.max(x1 - x0, y1 - y0) < minSize ||
      cx < insets.left + edge || cx > width - insets.right - edge ||
      cy < insets.top + edge || cy > height - insets.bottom - edge;
  }

  // `now`: draw at once, and not in the next frame, which is too late once the
  // browser has laid the page out
  function resize(now = false) {
    const r = stage.getBoundingClientRect();
    if (r.width === width && r.height === height) return;
    const { k } = destination(), before = width && height ? destination().invert([width / 2, height / 2]) : null;
    width = r.width;
    height = r.height;
    svg.attr("width", width).attr("height", height);
    if (!base || !width || !height) return;
    zoom.extent([[0, 0], [width, height]]);
    if (lastFrame) {
      moveTo(lastFrame, false);
    } else if (before) {
      zoom.scaleExtent([wholeScale() * 0.9, wholeScale() * MAX_ZOOM]);
      jump(centeredOn(before, k));
    }
    outdate();
    urgent = true;
    if (now) render();
    else requestRender();
    arrangeLabels();
  }

  // ---------------------------------------------------------
  // Clicks
  // ---------------------------------------------------------

  // The country or state drawn at a point
  function featureAt(x, y) {
    const [bx, by] = T.invert([x, y]);
    return base.features.find((f) => {
      const { box, path } = base.shape(f);
      return bx >= box[0] && bx <= box[2] && by >= box[1] && by <= box[3] && hitCtx.isPointInPath(path, bx, by);
    }) || null;
  }

  // For clicks that just miss: the closest coast within `reach` px. Specks
  // such as Fiji on the whole map are judged by their outline's box, because
  // they fall between any points we could sample.
  function featureNear(x, y, reach) {
    let best = null, bestDist = reach;
    const [bx, by] = T.invert([x, y]);
    for (const f of base.features) {
      for (const [x0, y0, x1, y1] of base.shape(f).parts) {
        if (Math.max(x1 - x0, y1 - y0) * T.k > 14) continue;
        const d = Math.hypot(Math.max(x0 - bx, 0, bx - x1), Math.max(y0 - by, 0, by - y1)) * T.k;
        if (d <= bestDist) { best = f; bestDist = d; }
      }
    }
    for (let r = 2; r < bestDist; r += 2) {
      for (let a = 0; a < 12; a++) {
        const f = featureAt(x + r * Math.cos(a * Math.PI / 6), y + r * Math.sin(a * Math.PI / 6));
        if (f) return f;
      }
    }
    return best;
  }

  // Rings within `reach` px, nearest first: [{ index, feature, at, r, distance }]
  function ringsNear(x, y, reach) {
    return marked.dots
      .map((d, index) => {
        const [dx, dy] = T.apply(d.xy);
        return { index, feature: d.feature, at: d.at, r: d.r, distance: Math.hypot(dx - x, dy - y), shown: isShown(d) };
      })
      .filter((d) => d.feature && d.shown && d.distance <= reach)
      .sort((a, b) => a.distance - b.distance);
  }

  // The ring a click means, if any. On another country it has to be on the
  // ring itself. At sea it can be a little off, unless some coast is closer.
  function ringAt(x, y) {
    const [ring] = ringsNear(x, y, CLICK_REACH);
    if (!ring) return null;
    const gap = ring.distance - ring.r, under = featureAt(x, y);
    if (under && !isTiny(under)) return gap <= 1 ? ring : null;
    const coast = gap > 0 && featureNear(x, y, gap);
    return coast && !isTiny(coast) ? null : ring;
  }

  // Is there too much in too little space to say which country a click means?
  function isCrowded(x, y) {
    const ring = ringAt(x, y), [, second] = ringsNear(x, y, CLICK_REACH * 2);
    if (ring && second && second.distance - ring.distance < 4) return true;
    const around = new Set();
    for (const r of [0, 1.5, 3]) {
      for (let a = 0; a < 8; a++) around.add(featureAt(x + r * Math.cos(a * Math.PI / 4), y + r * Math.sin(a * Math.PI / 4)));
    }
    around.delete(null);
    // The Gambia is thinner than the gaps between those, so go by outlines too.
    const [bx, by] = T.invert([x, y]), slop = 3 / T.k;
    const isSmall = (f) => !isTiny(f) && sizeIn(base, f) * T.k < 6;
    for (const f of base.features) {
      const [x0, y0, x1, y1] = base.shape(f).main;
      if (isSmall(f) && bx > x0 - slop && bx < x1 + slop && by > y0 - slop && by < y1 + slop) around.add(f);
    }
    // On a phone, a ring can hide most of the country it's on or beside.
    if (ring && ring.r * 2 / T.k > 10 && [...around].some((f) => !isTiny(f))) return true;
    return around.size > 1 && [...around].some(isSmall);
  }

  // Index of the dot a click chooses, or -1
  function dotAt(x, y) {
    return nearestDot(marked.dots.map((d) => T.apply(d.xy)), x, y, DOT_REACH);
  }

  // Is there another dot on top of the one a click chooses, or nearly?
  function areDotsCrowded(x, y) {
    const near = marked.dots.map((d) => T.apply(d.xy)).map(([dx, dy]) => ({ dx, dy, distance: Math.hypot(dx - x, dy - y) }))
      .filter((d) => d.distance <= DOT_REACH);
    const first = d3.least(near, (d) => d.distance);
    return near.some((d) => d !== first && d.distance - first.distance < DOTS_ALIKE &&
      Math.hypot(d.dx - first.dx, d.dy - first.dy) < DOTS_TOGETHER);
  }

  // Everything about a click that a quiz might go by, so that judging it needs no map:
  //   x, y      where it was, in px
  //   lng, lat  the place there, or at the edge of the globe if it was past that
  //   offGlobe  whether it was too far past the edge to mean a place there. The Date
  //             Line runs along both edges, so a click just past them has to count.
  //   feature   the country or state right under it, or null
  //   near      that, or else the closest one within reach, or null
  //   ring      the tiny country, or D.C., whose ring it means, or null
  //   dot       the nearest dot within reach, as marks() was given it, or null
  //   crowded   whether it could mean several countries or states
  //   dotsCrowded  whether it could mean several dots
  //   kmPerPx   how many km a pixel is there
  function describe(event) {
    const [x, y] = d3.pointer(event, svg.node());
    const point = T.invert([x, y]), nearest = base.ontoGlobe(point), at = base.projection.invert(nearest);
    if (!at || !isFinite(at[0]) || !isFinite(at[1])) return null;
    const [lng, lat] = at, feature = featureAt(x, y), ring = ringAt(x, y), dot = marked.dots[dotAt(x, y)];
    return {
      x, y, lng, lat, feature,
      offGlobe: Math.hypot(point[0] - nearest[0], point[1] - nearest[1]) * T.k > EDGE_REACH,
      near: feature || featureNear(x, y, CLICK_REACH),
      ring: ring && ring.feature,
      dot: dot ? dot.given : null,
      crowded: isCrowded(x, y),
      dotsCrowded: areDotsCrowded(x, y),
      kmPerPx: kmPerPx(lat, lng),
    };
  }

  function kmPerPx(lat, lng) {
    const p = base.projection([lng, lat]);
    if (!p) return 0;
    const q = base.projection.invert([p[0] + 1 / T.k, p[1]]);
    return haversine(lat, lng, q[1], q[0]);
  }

  // ---------------------------------------------------------
  // Setup
  // ---------------------------------------------------------
  function init(stageEl, { world, us, includeState, additions, merges }) {
    stage = stageEl;
    const css = getComputedStyle(document.documentElement);
    for (const name of ["sea", "waterline", "graticule", "land", "border", "soft-border", "coast"]) {
      colors[name.replace(/-(.)/g, (_, c) => c.toUpperCase())] = css.getPropertyValue("--map-" + name).trim();
    }
    colors.ink = css.getPropertyValue("--ink").trim();

    sharp.canvas = stage.querySelector("canvas");
    hitCtx = document.createElement("canvas").getContext("2d");
    svg = d3.select(stage).select("svg");
    layer = svg.select(".marks");

    const worldCenteredOn = worldBuilder(world, additions, merges);
    bases = { world: finish(worldCenteredOn(0)), us: finish(buildUS(us, includeState)) };
    builders = { pacific: worldCenteredOn(160) };

    // A trackpad goes on sending wheel events after a swipe. If the view was
    // changed in the meantime, the rest of the swipe wasn't meant for it.
    svg.on("wheel", (event) => {
      if (!interactive) return;
      event.preventDefault(); // d3 lets the page scroll once the map is at its limit
      coasting = event.timeStamp - wheeledAt < 120 && (coasting || wheeledAt < movedAt);
      wheeledAt = event.timeStamp;
    }, { passive: false });

    zoom = d3.zoom()
      .clickDistance(CLICK_SLIP)
      .filter((event) => interactive && !event.button && (event.type === "wheel" ? !coasting : !event.ctrlKey))
      .on("start", ({ sourceEvent }) => {
        moving = true;
        lateFrames = 0;
        if (!isTheirs(sourceEvent)) return;
        if (/^(mousedown|touchstart)$/.test(sourceEvent.type)) pressed = { flight: flight || stopped, frame: lastFrame, t: T };
        flight = stopped = null;
        // Stopping a flight asked for a drawing, which would hold up their drag.
        if (slow && !dirty && !same(T, sharp.t)) {
          cancelAnimationFrame(frameId);
          frameId = 0;
          renderSoon();
        }
      })
      .on("zoom", ({ transform, sourceEvent }) => {
        T = transform;
        if (isTheirs(sourceEvent)) lastFrame = flight = null;
        onMove();
      })
      .on("end", ({ sourceEvent }) => {
        moving = false;
        if (flight && flight.up) { // one that isn't up yet is about to start
          stopped = same(T, flight.target) ? null : flight;
          flight = null;
        }
        if (sourceEvent && pressed) letGo();
        if (dirty || !same(T, sharp.t)) requestRender();
        arrangeLabels();
      });
    // A click presses on the map too, which stops a flight and can move the map a pixel
    // or two. Neither was meant, so the flight goes on, and the view is still ours.
    const letGo = () => {
      const { flight: before, frame, t } = pressed;
      pressed = null;
      if (T.k !== t.k || Math.hypot(T.x - t.x, T.y - t.y) >= CLICK_SLIP) return;
      if (before) {
        moveTo(() => before.target, true); // frame() could differ, if the insets have changed
        if (flight) flight.closer = before.closer;
      }
      lastFrame = frame;
    };
    // Did they move the map themselves, since moveTo() last did?
    // Pressing on the map always counts: one made while the page was busy looks older.
    const isTheirs = (event) => Boolean(event) &&
      (event.timeStamp > movedAt || event.type === "mousedown" || event.type === "touchstart");
    const keepNear = zoom.constrain();
    zoom.constrain((t, ...limits) => (exploring ? keepInReach(t) : keepNear(t, ...limits)));
    svg.call(zoom).on("dblclick.zoom", null);

    svg.on("click", (event) => {
      const hit = interactive && !exploring && clickHandler && describe(event);
      if (hit) clickHandler(hit);
    });
    // Ring the dot a click would choose.
    svg.on("pointermove", (event) => {
      let hot = -1;
      if (interactive && !exploring && event.pointerType === "mouse") {
        const at = d3.pointer(event, svg.node()), ring = ringAt(...at);
        hot = stage.classList.contains("picking") ? dotAt(...at) : ring ? ring.index : -1;
      }
      layer.select(".dots").selectAll("g").classed("hot", (d, i) => i === hot);
    });

    use("world");
    document.fonts.ready.then(() => { // widths change when the font arrives
      measured.clear();
      arrangeLabels();
    });
    new ResizeObserver(() => resize(true)).observe(stage);
    resize();
  }

  // Makes a map that will probably be used soon, while nothing else is going on
  function getReady(name) {
    if (bases[name]) return;
    whenIdle((idle) => {
      while (!bases[name] && idle.timeRemaining() > 1) {
        const { done, value } = builders[name].next();
        if (done) bases[name] = value;
      }
      getReady(name);
    });
  }

  // Returns whether that was a change
  function use(name) {
    if (!bases[name]) bases[name] = finish(builders[name]);
    if (base === bases[name]) return false;
    base = bases[name];
    lastFrame = () => fit(base.whole);
    const [x0, y0, x1, y1] = base.whole;
    zoom.translateExtent([[x0 - 160, y0 - 160], [x1 + 160, y1 + 160]]);
    marked = { dots: [], lines: [], labels: [] };
    renderMarks();
    painted = null;
    outdate();
    urgent = true;
    moveTo(lastFrame, false);
    return true;
  }

  function setInsets(i) { insets = { top: 0, right: 0, bottom: 0, left: 0, ...i }; }

  function setObstacles(boxes) { obstacles = boxes; }

  function paint(p) {
    painted = p;
    stage.style.background = painted.sea || ""; // shows at the edges until a redraw
    outdate();
    requestRender();
  }

  // Everything that's put on the map goes through here. What is left out stays as
  // it was.
  //
  // scene = {
  //   map:       "world", "pacific" or "us". Changing it drops the paint and the
  //              marks, and the view then never animates.
  //   insets:    { top, right, bottom, left }, how many px of the map are covered at
  //              each edge. The ones left out are 0.
  //   obstacles: a function returning boxes [x0, y0, x1, y1] in px that labels
  //              should keep clear of. It's called whenever they are arranged.
  //   paint:     see "Canvas"
  //   marks:     see "Dots, lines and labels"
  //   view:      where to move the map, one of
  //     { whole: true, right, below }
  //     { box: [west, south, east, north], cover, pad, right, below }
  //              fills the stage with the box, or shows all of it if `cover` is
  //              false. A box of null is the whole map.
  //     { look: { points, features, areas }, zoomLimit }
  //              brings places into view, at most `zoomLimit` (6) times as large as
  //              on the whole map. If there are none the map stays where it is.
  //              `pad` is px to keep free all around, and `right` and `below` at
  //              those edges, on top of the insets.
  //   animate:   false to jump to the view
  // }
  //
  // The order matters, and is the same however the scene is written: a view and
  // marks are placed on the map that's showing, a view has to fit inside the
  // insets, and labels go around the insets and the obstacles.
  function show(scene) {
    const { view } = scene;
    let { animate = true } = scene;
    if (scene.map && use(scene.map)) animate = false; // nothing to fly from
    if (scene.insets) setInsets(scene.insets);
    if (scene.obstacles) setObstacles(scene.obstacles);
    if (scene.paint) paint(scene.paint);
    if (scene.marks) marks(scene.marks);
    if (!view) return;
    if (view.whole) fitWhole({ ...view, animate });
    else if (view.look) frame(view.look, { ...view, animate });
    else fitView(view.box, { ...view, animate });
  }

  // A still picture of the map for the home screen list.
  function thumbnail(target, { map = "world", view, paint = {}, lines = [], dots = [] }) {
    const live = base;
    base = bases[map];
    const w = target.clientWidth, h = target.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    target.width = w * dpr;
    target.height = h * dpr;
    const box = boxOf(view);
    const k = Math.max(w / (box[2] - box[0]), h / (box[3] - box[1]));
    const t = d3.zoomIdentity
      .translate(w / 2 - k * (box[0] + box[2]) / 2, h / 2 - k * (box[1] + box[3]) / 2).scale(k);
    const c = target.getContext("2d");
    // As detailed as the big map will want, so that it's ready for it
    const level = levelFor(Math.max(k, fit(base.whole, { cover: true }).k));
    draw(c, base, detailFor(base, t, w, h, paint, "atLeast", level), t, w, h, dpr, paint, 0.55);
    for (const { path, color, width: lw, casing } of lines) {
      const p = new Path2D(linePath(path));
      if (casing) { c.strokeStyle = casing; c.lineWidth = (lw + 1.4) / k; c.stroke(p); }
      c.strokeStyle = color; c.lineWidth = lw / k; c.stroke(p);
    }
    for (const { at, r, color } of dots) {
      const p = base.projection(at);
      if (!p) continue;
      c.beginPath();
      c.arc(p[0], p[1], r / k, 0, 2 * Math.PI);
      c.fillStyle = color; c.fill();
      c.strokeStyle = colors.land; c.lineWidth = 1 / k; c.stroke();
    }
    base = live;
  }

  return {
    init, show, getReady, thumbnail, resize: () => resize(), comeCloser, hardToSee, isTiny,
    // Is comeCloser() still on its way?
    isMoving: () => Boolean(moving || flight),
    isComingCloser: () => Boolean(flight && flight.closer),
    features: (name) => bases[name].features,
    // Length in px a line has with the whole map in view
    wholeLength(points) {
      const [x0, y0, x1, y1] = boxAround({ points });
      return Math.max(x1 - x0, y1 - y0) * wholeScale();
    },
    // Size in px a country or state has with the whole map in view
    wholeSize: (feature) => sizeIn(ownBase(feature), feature) * wholeScale(),
    // [lng, lat] in the middle of a country's or state's largest part
    centerOf(feature) {
      const own = ownBase(feature), shape = own.shape(feature);
      if (!shape.center) {
        const { points } = d3.greatest(shape.rings, (r) => Math.abs(d3.polygonArea(r.points)));
        shape.center = own.projection.invert(insideOf(points));
      }
      return shape.center;
    },
    zoomBy(factor) { lastFrame = flight = null; svg.transition().duration(200).call(zoom.scaleBy, factor); },
    // Remember a view, and go back to it unless the person has moved the map since. While the
    // map is flying, the view is where it's going. The stage may have changed size by then.
    snapshot() {
      const t = destination();
      return { frame: lastFrame, center: t.invert([width / 2, height / 2]), k: t.k };
    },
    restore({ frame: f, center, k }) {
      if (!lastFrame) return;
      moveTo(f || (() => centeredOn(center, k)), true);
      if (!f) lastFrame = null;
    },
    // Whether the map can be moved and clicked, or only moved
    setInteractive(on, { explore = false } = {}) {
      interactive = on;
      exploring = on && explore;
      stage.classList.toggle("interactive", on);
      stage.classList.toggle("exploring", exploring);
    },
    onClick(fn) { clickHandler = fn; },
    describe, // what onClick would receive for a mouse event
    project: (at) => base.projection(at),
  };
})();

// -----------------------------------------------------------
// Albers USA projection with Puerto Rico inset
// -----------------------------------------------------------
function multiplex(streams) {
  const n = streams.length;
  return {
    point: function(x, y) { for (let i = 0; i < n; ++i) streams[i].point(x, y); },
    sphere: function() { for (let i = 0; i < n; ++i) streams[i].sphere(); },
    lineStart: function() { for (let i = 0; i < n; ++i) streams[i].lineStart(); },
    lineEnd: function() { for (let i = 0; i < n; ++i) streams[i].lineEnd(); },
    polygonStart: function() { for (let i = 0; i < n; ++i) streams[i].polygonStart(); },
    polygonEnd: function() { for (let i = 0; i < n; ++i) streams[i].polygonEnd(); }
  };
}

function geoAlbersUsaPr(prScale = 1.7) {
  let cache,
      cacheStream,
      lower48 = d3.geoAlbers(), lower48Point,
      alaska = d3.geoConicEqualArea().rotate([154, 0]).center([-2, 58.5]).parallels([55, 65]), alaskaPoint,
      hawaii = d3.geoConicEqualArea().rotate([157, 0]).center([-3, 19.9]).parallels([8, 18]), hawaiiPoint,
      puertoRico = d3.geoConicEqualArea().rotate([66, 0]).center([0, 18]).parallels([8, 18]), puertoRicoPoint,
      point, pointStream = { point: function(x, y) { point = [x, y]; } };

  function albersUsa(coordinates) {
    const x = coordinates[0], y = coordinates[1];
    return point = null,
        (lower48Point.point(x, y), point)
        || (alaskaPoint.point(x, y), point)
        || (hawaiiPoint.point(x, y), point)
        || (puertoRicoPoint.point(x, y), point);
  }

  albersUsa.invert = function(coordinates) {
    const k = lower48.scale(),
          t = lower48.translate(),
          x = (coordinates[0] - t[0]) / k,
          y = (coordinates[1] - t[1]) / k;
    return (y >= 0.120 && y < 0.234 && x >= -0.425 && x < -0.214 ? alaska
        : y >= 0.166 && y < 0.234 && x >= -0.214 && x < -0.115 ? hawaii
        : y >= 0.160 && y < 0.240 && x >= 0.270 && x < 0.410 ? puertoRico
        : lower48).invert(coordinates);
  };

  albersUsa.stream = function(stream) {
    return cache && cacheStream === stream
      ? cache
      : cache = multiplex([
          lower48.stream(cacheStream = stream),
          alaska.stream(stream),
          hawaii.stream(stream),
          puertoRico.stream(stream)
        ]);
  };

  albersUsa.precision = function(_) {
    if (!arguments.length) return lower48.precision();
    lower48.precision(_), alaska.precision(_), hawaii.precision(_), puertoRico.precision(_);
    return reset();
  };

  albersUsa.scale = function(_) {
    if (!arguments.length) return lower48.scale();
    lower48.scale(_), alaska.scale(_ * 0.35), hawaii.scale(_), puertoRico.scale(_ * prScale);
    return albersUsa.translate(lower48.translate());
  };

  albersUsa.translate = function(_) {
    if (!arguments.length) return lower48.translate();
    const k = lower48.scale(), x = +_[0], y = +_[1];

    lower48Point = lower48
        .translate(_)
        .clipExtent([[x - 0.455 * k, y - 0.238 * k], [x + 0.455 * k, y + 0.238 * k]])
        .stream(pointStream);

    alaskaPoint = alaska
        .translate([x - 0.307 * k, y + 0.201 * k])
        .clipExtent([[x - 0.425 * k + 1e-6, y + 0.120 * k + 1e-6], [x - 0.214 * k - 1e-6, y + 0.234 * k - 1e-6]])
        .stream(pointStream);

    hawaiiPoint = hawaii
        .translate([x - 0.205 * k, y + 0.212 * k])
        .clipExtent([[x - 0.214 * k + 1e-6, y + 0.166 * k + 1e-6], [x - 0.115 * k - 1e-6, y + 0.234 * k - 1e-6]])
        .stream(pointStream);

    puertoRicoPoint = puertoRico
        .translate([x + 0.340 * k, y + 0.200 * k])
        .clipExtent([[x + 0.270 * k, y + 0.160 * k], [x + 0.410 * k, y + 0.240 * k]])
        .stream(pointStream);

    return reset();
  };

  function reset() {
    cache = cacheStream = null;
    return albersUsa;
  }

  albersUsa.fitExtent = function(extent, object) {
    const w = extent[1][0] - extent[0][0],
          h = extent[1][1] - extent[0][1];
    albersUsa.scale(150).translate([0, 0]);
    const b = d3.geoPath(albersUsa).bounds(object),
          k = Math.min(w / (b[1][0] - b[0][0]), h / (b[1][1] - b[0][1])),
          tx = +extent[0][0] + (w - k * (b[1][0] + b[0][0])) / 2,
          ty = +extent[0][1] + (h - k * (b[1][1] + b[0][1])) / 2;
    return albersUsa.scale(k * 150).translate([tx, ty]);
  };

  albersUsa.fitSize = function(size, object) {
    return albersUsa.fitExtent([[0, 0], size], object);
  };

  return albersUsa.scale(1070);
}
