/* ============================================================
   app.js — screens and quiz flow

   Four screens (home, menu, quiz, results) around one map. The address
   says which: "" is home, "#climate" a menu, "#megacities" a quiz.

   MODES in modes.js says what is particular to each kind of quiz, and judge.js
   whether a click is right. Everything here is the same for all of them.
   ============================================================ */

const PAUSE_MS = 900;         // after a right answer
const NOTE_PAUSE_MS = 2200;   // after a right answer with something to read
const DOUBLE_CLICK_MS = 400;  // ignore clicks this soon after an answer or a new question
const ZOOM_MS = 600;          // or while the map is zooming in for them, which can take longer

const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------
// What the browser remembers: best scores and the checkbox
//
// Reading or writing localStorage throws an error if the browser blocks site data, and
// writing does if it's full. Then things are only kept until the page is closed.
// ------------------------------------------------------------
const store = (() => {
  const unsaved = new Map();
  const attempt = (f, otherwise) => { try { return f(); } catch { return otherwise; } };
  return {
    get: (key) => (unsaved.has(key) ? unsaved.get(key) : attempt(() => localStorage.getItem(key), null)),
    set(key, value) {
      unsaved.set(key, String(value));
      attempt(() => { localStorage.setItem(key, value); unsaved.delete(key); });
    },
    keys: () => attempt(() => Object.keys(localStorage), []),
  };
})();

// ------------------------------------------------------------
// The checkbox for small countries
//
// On the pages of the quizzes that ask for countries by name, it leaves out
// SMALL_COUNTRIES. It is one setting for all of them, and is checked until someone
// unchecks it. It has no effect on the other quizzes.
// ------------------------------------------------------------
const SMALL_KEY = "mapstudy_small_countries";
let includeSmall = store.get(SMALL_KEY) !== "no";

// The countries it leaves out of a quiz. Everything in MODES that lists countries
// takes this.
const leftOutOf = (cat) => (modeOf(cat).countries && !includeSmall ? SMALL_COUNTRIES : []);

// ------------------------------------------------------------
// Quiz state
//
// `shown` stays on the map for the rest of the quiz; `now` belongs to the
// current question. A dot or line in `shown` can look different for the
// moment through its own `now` class.
// ------------------------------------------------------------
let quiz = null;

const nothing = () => ({ dots: [], lines: [], labels: [], fills: [], zones: [] });

// `all` is every item of the quiz, and `items` the ones it asks: all of them, or to
// practice, only some.
function newQuiz(cat, all, practice) {
  return {
    cat, mode: modeOf(cat), leftOut: leftOutOf(cat),
    all, items: practice || all, isPractice: Boolean(practice), index: 0, correct: 0, missed: [], options: null,
    phase: "asking", startedAt: Date.now(), askedAt: 0, answeredAt: 0, zoomedAt: 0, timer: null, viewBefore: null,
    shown: { dots: [], lines: [], fills: new Map(), zones: [] },
    now: nothing(),
  };
}

const titleOf = ({ cat, isPractice }) => (isPractice ? `Practice: ${cat.title}` : cat.title);

function clearNow() {
  quiz.now = nothing();
  for (const mark of [...quiz.shown.dots, ...quiz.shown.lines]) mark.now = "";
}

// What the quiz has on the map, as MapView.show() takes it
function quizPicture() {
  const { shown, now } = quiz;
  const styled = (mark) => ({ ...mark, cls: mark.now || mark.cls, r: mark.now === "wrong" ? 9 : mark.r });
  return {
    paint: {
      fills: [...shown.fills, ...now.fills],
      zones: [...shown.zones, ...now.zones],
    },
    marks: {
      dots: [...shown.dots, ...now.dots].map(styled),
      lines: [...shown.lines, ...now.lines].map(styled),
      labels: now.labels,
    },
  };
}

// ------------------------------------------------------------
// Double-taps
//
// The second tap lands on whatever has taken the place of what the first one pressed:
// Next where the choices were, or a quiz's name where Quit was. So when any control has just
// appeared or moved, every button, link and label ignores clicks for a moment, even those
// that stayed in place, such as Quit after a miss. pick() and onMapClick() have rules of
// their own.
// ------------------------------------------------------------
let controlsMovedAt = -Infinity;
const controlsMoved = () => { controlsMovedAt = performance.now(); };

function ignoreDoubleTaps() {
  // Keys press what has the focus, wherever that is, so they always count. The click
  // itself doesn't tell: in Firefox, Enter on a link looks like the mouse.
  let byKey = false;
  document.addEventListener("keydown", () => { byKey = true; }, true);
  document.addEventListener("pointerdown", () => { byKey = false; }, true);
  document.addEventListener("click", (event) => {
    if (byKey || event.timeStamp - controlsMovedAt >= DOUBLE_CLICK_MS || !event.target.closest("a, button, label")) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}

// ------------------------------------------------------------
// Playing
// ------------------------------------------------------------

// Where the map starts, before anyone moves it
const startView = () => (quiz.cat.continent ? { box: quiz.cat.view, cover: false, pad: 16 } : { whole: true });

function startQuiz(cat) {
  begin(cat, modeOf(cat).items(cat, leftOutOf(cat)));
}

// Asks again what was missed in the quiz that has just ended. That can be practice too.
function practiceMissed() {
  begin(quiz.cat, quiz.all, shuffle(quiz.missed.map((m) => m.item)));
}

function begin(cat, all, practice) {
  stopQuiz();
  quiz = newQuiz(cat, all, practice);
  $("dock").hidden = true; // the last quiz's is still there if they changed the address
  $("choices").hidden = !quiz.mode.choices;
  $("stage").classList.toggle("picking", Boolean(quiz.mode.picking));
  showScreen("quiz", titleOf(quiz));
  if (quiz.mode.start) quiz.mode.start();
  MapView.show({ map: cat.map || "world", insets: measureDock(), view: startView(), animate: false });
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
  quiz.askedAt = Date.now();
  clearNow();
  $("stage").classList.remove("answered");
  $("prompt").textContent = mode.prompt(item);
  $("tally-position").textContent = `${quiz.index + 1} of ${quiz.items.length}`;
  showProgress(quiz.index);

  if (!$("feedback").hidden) controlsMoved();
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
  MapView.show({ insets: measureDock() }); // first, because the views below go by the room there is
  // Even if the map hasn't moved: it may have been fitted above the feedback.
  if (!mode.choices) MapView.restore(quiz.viewBefore || MapView.snapshot());
  quiz.viewBefore = null;
  if (mode.ask) mode.ask(item);
  MapView.show(quizPicture());
}

// Nobody has read the question yet: this is the end of a double-click, or was meant
// for the last one.
const isTooSoon = () => Date.now() - quiz.askedAt < DOUBLE_CLICK_MS;

function onMapClick(hit) {
  if (!quiz || isTooSoon()) return;
  if (quiz.phase === "answered" && Date.now() - quiz.answeredAt > DOUBLE_CLICK_MS) {
    next();
  } else if (quiz.phase === "asking" && !quiz.mode.choices &&
    Date.now() - quiz.zoomedAt > ZOOM_MS && !MapView.isComingCloser()) {
    const verdict = judgeClick({ ...quiz, items: quiz.all }, quiz.items[quiz.index], hit);
    if (!verdict) return; // past the edge of the globe
    if (!verdict.hint) return answer({ ...verdict, hit });
    hint(verdict.hint);
    if (verdict.closer) {
      quiz.zoomedAt = Date.now();
      quiz.viewBefore = quiz.viewBefore || MapView.snapshot(); // ask() goes back to it
      MapView.comeCloser(hit.x, hit.y);
    }
  }
}

const choiceButtons = () => [...$("choices").querySelectorAll(".choice")];

// A choice was clicked, or its number pressed
function pick(option) {
  if (!quiz || quiz.phase !== "asking" || isTooSoon()) return;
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
  const item = quiz.items[quiz.index], { mode } = quiz, { ok, picked, chose, hit } = verdict;
  if (verdict.state) item.state = verdict.state; // the crop quiz's items have none until answered
  quiz.phase = "answered";
  quiz.answeredAt = Date.now();
  hint(null);

  const shown = mode.show(item, verdict);
  if (ok) {
    quiz.correct++;
  } else {
    quiz.missed.push({
      item, title: mode.title(item), label: shown.label, look: shown.look,
      instead: chose ? `you chose ${chose}` : picked ? `you clicked ${mode.clicked(picked)}` : "",
    });
  }
  $("stage").classList.add("answered");
  showProgress(quiz.index + 1);

  const title = ok ? "Correct" : shown.title
    || (picked ? `Not quite. That was ${sentence((mode.that || mode.clicked)(picked))}` : "Not quite.");
  const note = shown.note ? sentence(shown.note) : "";
  const detail = ok ? note : [shown.detail, note].filter(Boolean).join(" ");
  $("announce").textContent = `${sentence(title)} ${detail}`;

  if (!ok || note) {
    $("dock").classList.toggle("wrong", !ok);
    $("feedback-title").textContent = title;
    $("feedback-detail").textContent = detail;
    $("feedback-detail").hidden = !detail;
    $("feedback-chose").textContent = chose ? sentence(`You chose ${chose}`) : "";
    $("next").textContent = quiz.index + 1 < quiz.items.length ? mode.next : "See results";
    $("feedback").hidden = $("dock").hidden = false;
    controlsMoved();
    MapView.show({ insets: measureDock() });
  }

  MapView.show(quizPicture());
  if (ok) {
    quiz.timer = setTimeout(next, note ? NOTE_PAUSE_MS : PAUSE_MS);
  } else {
    lookAtAnswer(shown, hit);
    if (!hit) $("next").focus({ preventScroll: true }); // the choice they were on is now disabled
  }
}

// Moves the map only if the answer would otherwise be off screen, too small,
// or too close to the wrong one to tell apart. ask() moves it back.
function lookAtAnswer({ look, wide, apart, minSize = 0 }, hit) {
  const before = MapView.snapshot();
  if (wide) {
    MapView.show({ view: { whole: true } });
  } else if (apart && (MapView.hardToSee({ points: apart }, 60) || MapView.hardToSee(look, 0))) {
    MapView.show({ view: { look: { points: apart }, zoomLimit: 9 } });
  } else if (!apart && look && MapView.hardToSee(look, minSize)) {
    const points = [...(look.points || []), ...(hit ? [[hit.lng, hit.lat]] : [])];
    MapView.show({ view: { look: { ...look, points } } });
  } else {
    return;
  }
  quiz.viewBefore = quiz.viewBefore || before;
}

function next() {
  if (!quiz || quiz.phase !== "answered") return;
  clearTimeout(quiz.timer);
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

// How much of the map the dock covers, as MapView.show() takes it. Moves the zoom
// buttons clear of it, too.
function measureDock() {
  const height = $("dock").offsetHeight; // 0 when hidden
  $("stage").style.setProperty("--dock-height", `${height}px`);
  return { bottom: height };
}

// Turning a phone changes how much the dock covers. This runs before the map's own
// ResizeObserver, which then fits the view into the room that's left.
function onResize() {
  if (!quiz || quiz.phase === "done") return;
  MapView.show({ insets: measureDock() });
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
  const { cat, mode, correct, items, missed, isPractice } = quiz;
  // 199 of 200 is not 100%.
  const pct = correct === items.length ? 100 : Math.min(99, Math.round((correct / items.length) * 100));
  const before = bestScore(scoreId(cat.id));
  if (!isPractice) saveBest(scoreId(cat.id), pct);

  quiz.phase = "done";
  clearNow();

  $("results-quiz").textContent = titleOf(quiz);
  $("results-score").textContent = `${correct} of ${items.length}`;
  $("results-accuracy").textContent = `${pct}%`;
  $("results-time").textContent = formatTime(Math.round((Date.now() - quiz.startedAt) / 1000));
  $("results-best").textContent = before !== null && pct > before ? `${pct}%, up from ${before}%` : `${Math.max(pct, before || 0)}%`;
  $("results-best").parentElement.hidden = isPractice;
  $("again").textContent = isPractice ? "Take the whole quiz" : "Try again";
  $("practice").textContent = `Practice the ${missed.length === 1 ? "one" : missed.length} you missed`;
  $("practice").hidden = !missed.length || Boolean(mode.noPractice);
  $("missed").hidden = !missed.length;
  $("missed-list").replaceChildren(...missed.map(({ title, instead }) => {
    const row = el("li");
    row.append(el("strong", "", title), el("span", "", instead));
    return row;
  }));

  // The map shows the whole quiz, answered.
  if (mode.results) mode.results();
  quiz.now.labels = missed.filter((m) => m.label).map((m) => ({ ...m.label, keep: false }));

  $("stage").classList.remove("picking", "answered");
  $("dock").hidden = true;
  showScreen("results", titleOf(quiz));
  showLegend(legendOf(cat));

  const looks = missed.map((m) => m.look).filter(Boolean);
  const points = looks.flatMap((l) => l.points || []), features = looks.flatMap((l) => l.features || []);
  const canFrame = looks.length && looks.length === missed.length && missed.length <= 12 && !mode.wideResults;
  MapView.show({
    insets: measureDock(),
    obstacles: () => boxesOf(["legend", "zoom"]),
    ...quizPicture(),
    view: canFrame ? { look: { points, features }, zoomLimit: 4 } : startView(),
  });
}

function showLegend(swatches) {
  $("legend").hidden = !swatches;
  $("legend").replaceChildren(...(swatches || []).map(swatchItem));
}

function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// ------------------------------------------------------------
// Home
// ------------------------------------------------------------
const withBest = (text, best) => (best === null ? text : `${text}, best ${best}%`);

// The score of the sub that stands for the whole category, if one does. Otherwise
// the best that any of its subs has.
function categoryBest(cat) {
  const ids = cat.main ? [cat.main] : cat.subs ? cat.subs.map((s) => s.id) : [cat.id];
  const scores = ids.map((id) => bestScore(scoreId(id))).filter((s) => s !== null);
  return scores.length ? Math.max(...scores) : null;
}

const withCount = (text, cat) => text.replace("{n}", () => modeOf(cat).count(cat, leftOutOf(cat)));
const inUnits = (cat) => withCount(`{n} ${cat.units}`, cat);
const metaLine = (cat) => withBest(cat.meta ? withCount(cat.meta, cat) : inUnits(cat), categoryBest(cat));

// Everything a quiz covers, marked and named, as MapView.show() takes it
const overview = (cat) => modeOf(cat).overview(cat, leftOutOf(cat));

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
let preview = null; // on the home screen or a menu: { cat, view }, where `view` is how the map starts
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
  // One that shows everything from the start has to be clear of the caption.
  const showAll = cat.showAll || !cat.view;
  const view = {
    box: cat.view, cover: !showAll,
    below: showAll ? $("caption").offsetHeight + 32 : 0, right: modeOf(cat).roomAtRight || 0,
  };
  preview = { cat, view };
  MapView.show({
    map: cat.map || "world",
    insets: measureDock(),
    obstacles: () => boxesOf(["caption", "zoom"]),
    ...overview(cat),
    view, animate,
  });
}

// Where the plates lying on the map are, in map pixels
function boxesOf(ids) {
  const stage = $("stage").getBoundingClientRect(), gap = 8;
  return ids.map((id) => $(id).getBoundingClientRect()).filter((r) => r.width)
    .map((r) => [r.left - stage.left - gap, r.top - stage.top - gap, r.right - stage.left + gap, r.bottom - stage.top + gap]);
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

function drawThumbnail(cat) {
  const mode = modeOf(cat), picture = mode.thumbnail ? mode.thumbnail(cat) : { paint: overview(cat).paint };
  MapView.thumbnail($("home").querySelector(`[data-id="${cat.id}"] canvas`), { map: cat.map, view: cat.thumb, ...picture });
}

// ------------------------------------------------------------
// Menus: choosing a way to play, or a continent
// ------------------------------------------------------------
function showMenu(cat) {
  const mode = modeOf(cat);
  $("menu-title").textContent = cat.name;
  $("small").hidden = !mode.countries;
  $("menu-choices")[mode.subsArePlaces ? "after" : "before"]($("small")); // below the continents
  $("include-small").checked = includeSmall;
  fillMenu(cat);
  buildKey(cat);
  showScreen("menu", cat.name);
  previewOnMenu(cat, false);
  for (const s of cat.subs) MapView.getReady(s.map || cat.map || "world");
}

function onSmallChange() {
  includeSmall = $("include-small").checked;
  store.set(SMALL_KEY, includeSmall ? "yes" : "no");
  fillMenu(QUIZZES[location.hash.slice(1)]);
  MapView.show(overview(preview.cat)); // they may have moved the map: leave it where it is
}

// The parts that depend on the checkbox: counts and best scores
function fillMenu(cat) {
  const mode = modeOf(cat);
  $("menu-intro").textContent = withCount(cat.intro, cat);
  if (mode.countries) {
    const small = countriesAsked(cat, []).filter((n) => SMALL_COUNTRIES.includes(n));
    $("small-note").textContent = `${small.length} countries, such as Fiji, Malta and San Marino`;
  }

  if (mode.subsArePlaces) {
    const rows = el("div", "rows");
    rows.append(...cat.subs.map((s) => makeRow(s.id, s.name, withBest(inUnits(QUIZZES[s.id]), bestScore(scoreId(s.id))))));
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
  const { view: box } = cat.main ? QUIZZES[cat.main] : cat;
  const view = { box, cover: false, pad: 16 };
  preview = { cat, view };
  MapView.show({
    map: cat.map || "world",
    insets: measureDock(),
    obstacles: () => boxesOf(["zoom"]),
    ...overview(cat),
    view, animate,
  });
}

function buildKey(cat) {
  const mode = modeOf(cat), { columns, outlined = false } = mode.key ? mode.key(cat) : { columns: [] };
  $("key").hidden = !columns.length;
  $("key").classList.toggle("outlined", outlined);
  $("key").replaceChildren(...columns.map((sections) => {
    const column = el("div");
    for (const { heading, swatches, text } of sections) {
      if (heading) column.append(el("h3", "", heading));
      if (swatches) {
        const list = el("ul");
        list.append(...swatches.map(swatchItem));
        column.append(list);
      }
      if (text) column.append(el("p", "", text));
    }
    return column;
  }));
}

// ------------------------------------------------------------
// Best scores
// ------------------------------------------------------------
const SCORE_KEY = "mapstudy_best_";

// What a quiz's best is saved under: its id, or a second one while the checkbox
// makes the quiz shorter
function scoreId(id) {
  const cat = QUIZZES[id], leftOut = leftOutOf(cat);
  const isShorter = leftOut.length && countriesAsked(cat, leftOut).length < countriesAsked(cat, []).length;
  return isShorter ? `${id}_no_small` : id;
}

function bestScore(id) {
  const value = store.get(SCORE_KEY + id);
  return value === null ? null : Number(value);
}

function saveBest(id, pct) {
  const best = bestScore(id);
  if (best === null || pct > best) store.set(SCORE_KEY + id, pct);
}

// Scores were once saved under a different prefix. Bring those along.
function keepOldScores() {
  for (const key of store.keys()) {
    const [, prefix, id] = key.match(/^([a-z]+_best_)(\w+)$/) || [];
    const pct = Number(store.get(key));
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
  if (changed) controlsMoved(); // not when the map has loaded: the home screen was already there
  for (const id of ["home", "menu", "results"]) $(id).hidden = id !== name;
  if (name !== "menu") $("key").hidden = true;
  showLegend(null);
  MapView.show({ obstacles: () => boxesOf(["zoom"]) });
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

// A swatch and its name, for a legend or key. modes.js explains its fields.
function swatchItem({ name, color, dot }) {
  const item = el("li"), swatch = el("span", dot ? "dot-swatch" : "swatch");
  swatch.style.background = color.startsWith("#") ? color : `var(--${color})`;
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

// ------------------------------------------------------------
// Start
// ------------------------------------------------------------
const OUTSIDE_THE_STATES = new Set([
  "American Samoa", "Guam", "Commonwealth of the Northern Mariana Islands", "United States Virgin Islands",
]);

function onKey(event) {
  if (!quiz || event.metaKey || event.ctrlKey || event.altKey) return;
  const onControl = event.target.closest("button, a");
  if (event.repeat) {
    // Held down since before the feedback came up. Next has the focus now, and Enter
    // would press it.
    if (event.key === "Enter" && event.target === $("next")) event.preventDefault();
  } else if ((event.key === " " || event.key === "Enter") && !onControl && quiz.phase === "answered") {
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
    const merges = Object.entries(COUNTRY_PARTS).filter(([, part]) => part.noBorder)
      .map(([from, part]) => ({ from, into: part.of }));
    MapView.init($("stage"), {
      world, us, additions: MAP_ADDITIONS, merges,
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
  $("practice").addEventListener("click", practiceMissed);
  $("include-small").addEventListener("change", onSmallChange);
  $("zoom-in").addEventListener("click", () => MapView.zoomBy(1.8));
  $("zoom-out").addEventListener("click", () => MapView.zoomBy(1 / 1.8));
  $("zoom-all").addEventListener("click", () => MapView.show({ view: quiz ? { whole: true } : preview.view }));
  ignoreDoubleTaps();
  document.addEventListener("keydown", onKey);
  window.addEventListener("hashchange", route);
  window.addEventListener("resize", onResize);
  ONE_COLUMN.addEventListener("change", setUpMap);
  route();
}

init();
