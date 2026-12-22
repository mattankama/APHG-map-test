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

const order = [...html.matchAll(/rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]).join();
check("the page loads the system before style.css", order === "design-system/tokens.css,design-system/base.css,style.css" ? [] : [order]);
check("fonts in tokens.css exist", [...read("design-system/tokens.css").matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1])
  .filter((f) => !fs.existsSync(`${__dirname}/design-system/${f}`)));

console.log(fails ? `\n*** ${fails} FAILED ***` : "\nFollows the design system.");
process.exit(fails ? 1 : 0);
