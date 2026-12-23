// Checks that the app still follows its design system. See design-system/README.md
// Run: node test_design.js
const fs = require("fs");
const read = (f) => fs.readFileSync(`${__dirname}/${f}`, "utf8");
let fails = 0;
function check(label, problems) {
  if (problems.length) fails++;
  console.log(`${problems.length ? "FAIL" : "  ok"}  ${label}${problems.map((p) => `\n        ${p}`).join("")}`);
}
const noComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*\/\/.*$/gm, "");
const linesWith = (text, pattern) => text.split("\n").filter((l) => pattern.test(l)).map((l) => l.trim().slice(0, 90));

const css = noComments(read("style.css"));
const rules = css.slice(css.indexOf("}") + 1); // everything after the :root block
const html = noComments(read("index.html"));
const js = Object.fromEntries(["countries.js", "judge.js", "map.js", "modes.js", "app.js"].map((f) => [f, noComments(read(f))]));
const RAW_COLOR = /#[0-9a-f]{3,8}\b(?![-\w])|\b(?:rgba?|hsla?)\(/i;

check("style.css starts with its one :root block", css.trim().startsWith(":root") && !/:root/.test(rules) ? [] : ["move color variables into the first block"]);
check("no raw colors outside :root in style.css", rules.split("\n").filter((l) => /:[^{]*;/.test(l) && RAW_COLOR.test(l)).map((l) => l.trim()));
for (const f in js) check(`no raw colors in ${f}`, linesWith(js[f], /["'`]#[0-9a-f]{3,8}["'`]|["'`]rgba?\(/i));
check("no shadows, gradients or blurs", linesWith(css, /box-shadow|text-shadow|gradient\(|backdrop-filter|filter:/));
check("no all caps or letter-spacing", linesWith(css, /text-transform|letter-spacing/));
check("no fonts outside the system", linesWith(css, /font-family|@font-face|@import/));
check("no emoji or arrows in the interface",
  linesWith([html, ...Object.values(js)].join("\n"), /\p{Extended_Pictographic}|[\u2190-\u21ff]/u));

const defined = new Set([read("design-system/tokens.css"), read("design-system/base.css"), css]
  .flatMap((s) => [...s.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])));
defined.add("--dock-height"); // set by app.js
check("every variable used is defined", [...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]))].filter((v) => !defined.has(v)));
check("every font size comes from a text style", linesWith(rules, /font(?:-size|-weight)?:(?!\s*(?:var\(|inherit))/));

// Right and wrong have to look different to color-blind students too. As CIE76 color
// differences, after simulating what they see (Machado et al. 2009, complete
// protanopia and deuteranopia). Below about 10, two areas on the map look alike.
const SEEN_AS = {
  "normal sight": [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};
const times = (m, v) => m.map((row) => row.reduce((sum, x, i) => sum + x * v[i], 0));
function lab(hex, sight) {
  const linear = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const seen = times(SEEN_AS[sight], linear).map((c) => Math.min(1, Math.max(0, c)));
  const [x, y, z] = times([[0.4339, 0.3762, 0.1899], [0.2127, 0.7152, 0.0722], [0.0178, 0.1095, 0.8727]], seen)
    .map((t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116));
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const styles = [read("design-system/tokens.css"), css].join("\n");
function hexOf(name) {
  const value = styles.match(new RegExp(`${name}:\\s*([^;]+);`))[1].trim();
  return value.startsWith("var(") ? hexOf(value.slice(4, -1)) : value;
}
const PAIRS = [["correct-area", "wrong-area", 20], ["correct-area", "target", 20], ["wrong-area", "target", 20], ["correct-area", "land", 15], ["wrong-area", "land", 20]];
check("answers differ for color-blind students", PAIRS.flatMap(([a, b, least]) => Object.keys(SEEN_AS).map((sight) => {
  const [p, q] = [a, b].map((name) => lab(hexOf(`--map-${name}`), sight));
  return { a, b, sight, least, difference: Math.hypot(...p.map((v, i) => v - q[i])) };
})).filter((d) => d.difference < d.least).map((d) => `${d.a} and ${d.b}, ${d.sight}: ${d.difference.toFixed(1)}, should be ${d.least}`));

const order = [...html.matchAll(/rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]).join();
check("the page loads the system before style.css", order === "design-system/tokens.css,design-system/base.css,style.css" ? [] : [order]);
check("fonts in tokens.css exist", [...read("design-system/tokens.css").matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1])
  .filter((f) => !fs.existsSync(`${__dirname}/design-system/${f}`)));

console.log(fails ? `\n*** ${fails} FAILED ***` : "\nFollows the design system.");
process.exit(fails ? 1 : 0);
