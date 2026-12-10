// Builds everything that doesn't need a native toolchain:
//   game/Under-the-Lens.html          single-file web version (open in any browser)
//   platforms/desktop/resources/      page used by the Windows .exe and Mac .app
//   platforms/android/.../assets/     page used by the Android app
//   downloads/bookmarklet/            bookmarklet code + install page
//   ANSWER_KEY.md, answer-key.html    answer key generated from src/questions.js
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { UNITS, RULES } from "../src/questions.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = (rel, data) => {
  const p = join(ROOT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, data);
  console.log("wrote", rel, `(${(Buffer.byteLength(data) / 1024).toFixed(1)} KB)`);
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function bundle(entry) {
  const r = await build({
    entryPoints: [join(ROOT, entry)],
    bundle: true,
    minify: true,
    format: "iife",
    target: ["chrome90", "safari14", "firefox90"],
    loader: { ".css": "text" },
    write: false,
    legalComments: "none",
  });
  return r.outputFiles[0].text.trim();
}

const css = readFileSync(join(ROOT, "src/style.css"), "utf8");

// ---------- single-file page ----------
const pageJs = (await bundle("src/web-entry.js")).replace(/<\/script/gi, "<\\/script");
const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Under the Lens: Biology Semester 1 Review</title>
<style>${css}</style>
</head>
<body>
<noscript>This game needs JavaScript turned on.</noscript>
<script>${pageJs}</script>
</body>
</html>
`;
out("game/Under-the-Lens.html", page);
out("platforms/desktop/resources/index.html", page);
out("platforms/android/app/src/main/assets/index.html", page);

// ---------- bookmarklet ----------
const bmJs = await bundle("src/bookmarklet-entry.js");
// Browsers percent-decode a javascript: URL before running it, so only %, # and
// line breaks have to be escaped (non-ASCII too, to be safe). Encoding everything
// with encodeURIComponent would make it ~50% longer than Firefox allows.
const bookmarklet = "javascript:" + bmJs.replace(/[%#\r\n\t]|[^\x00-\x7f]/gu, (c) => encodeURIComponent(c));
out("downloads/bookmarklet/bookmarklet.txt", bookmarklet + "\n");

// Firefox won't save a bookmark longer than 65,536 characters, so it gets a
// compressed copy that unpacks itself. That needs eval, which a few strict
// sites block, so the full version stays the main one.
const packed = deflateRawSync(Buffer.from(bmJs), { level: 9 }).toString("base64");
const firefoxBookmarklet = "javascript:" + `(async()=>{try{const r=new Response(new Blob([Uint8Array.from(atob("${packed}"),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("deflate-raw")));(0,eval)(await r.text())}catch(e){alert("Under the Lens can't open on this page. Go to https://example.com and click the bookmark there.")}})()`.replace(/[%#\r\n\t ]|[^\x00-\x7f]/gu, (c) => encodeURIComponent(c));
if (firefoxBookmarklet.length > 65536) throw new Error("Firefox bookmarklet is too long");
out("downloads/bookmarklet/bookmarklet-firefox.txt", firefoxBookmarklet + "\n");
out("downloads/bookmarklet/install-bookmarklet.html", `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Install the Under the Lens bookmarklet</title>
<style>
  body { font: 17px/1.55 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1d2737; background: #f5f1e6; margin: 0; }
  main { max-width: 680px; margin: 0 auto; padding: 32px 22px 60px; }
  h1 { font-family: Georgia, serif; margin: 0 0 6px; }
  .drag { display: inline-block; margin: 18px 0; padding: 12px 20px; background: #2c5a96; color: #fff; font-weight: 700;
          text-decoration: none; border: 1.5px solid #18355c; border-radius: 3px; box-shadow: 3px 3px 0 #18355c; cursor: grab; }
  textarea { width: 100%; height: 120px; font: 12px/1.4 ui-monospace, Menlo, Consolas, monospace; box-sizing: border-box; }
  button { font: inherit; padding: 8px 14px; cursor: pointer; }
  .box { background: #fffdf8; border: 1.5px solid #1d2737; padding: 16px 18px; margin: 18px 0; }
  li { margin: 5px 0; }
  .muted { color: #4d5868; font-size: 15px; }
</style>
</head>
<body>
<main>
  <h1>Under the Lens: bookmarklet</h1>
  <p class="muted">A bookmark that opens the biology review game on top of whatever web page you're on.</p>

  <div class="box">
    <b>Easiest way (computer):</b> show your bookmarks bar (<b>Ctrl+Shift+B</b>, or <b>⌘+Shift+B</b> on a Mac), then <b>drag this button onto it</b>:
    <br>
    <a class="drag" href="${esc(bookmarklet)}">🔬 Under the Lens</a>
    <br>
    <span class="muted">Clicking the button on this page also starts the game, so you can test it.</span>
  </div>

  <div class="box">
    <b>Other way (copy and paste):</b>
    <ol>
      <li>Click <b>Copy code</b> below.</li>
      <li>Right-click your bookmarks bar → <b>Add page…</b> (Chrome/Edge) or <b>Add Bookmark…</b> (Firefox).</li>
      <li>Name it <b>Under the Lens</b>, then paste the code into the <b>URL</b> box. Save.</li>
    </ol>
    <textarea id="code" readonly>${esc(bookmarklet)}</textarea>
    <p><button id="copy">Copy code</button> <span id="copied" class="muted"></span></p>
  </div>

  <div class="box">
    <b>Using Firefox?</b> The full version is too long for Firefox to save. Use this smaller one instead (drag it, or copy it the same way):
    <br>
    <a class="drag" href="${esc(firefoxBookmarklet)}">🔬 Under the Lens (Firefox)</a>
    <textarea id="code-ff" readonly>${esc(firefoxBookmarklet)}</textarea>
    <p><button id="copy-ff">Copy Firefox code</button> <span id="copied-ff" class="muted"></span></p>
    <p class="muted">The Firefox version doesn't work on a few strict sites (like Google or GitHub). If nothing happens, go to <b>example.com</b> and click it there.</p>
  </div>

  <p class="muted">To play: go to any normal website (for example wikipedia.org) and click the bookmark. Click it again, or press <b>Close ✕</b>, to put the page back.
  Full instructions, including how to remove it, are in README.md in this folder.</p>
</main>
<script>
  function hook(btn, area, msg) {
    document.getElementById(btn).addEventListener("click", function () {
      var t = document.getElementById(area);
      t.select();
      var done = function () { document.getElementById(msg).textContent = "Copied!"; };
      if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(done, function () { document.execCommand("copy"); done(); });
      else { document.execCommand("copy"); done(); }
    });
  }
  hook("copy", "code", "copied");
  hook("copy-ff", "code-ff", "copied-ff");
</script>
</body>
</html>
`);

// ---------- answer key ----------
let md = `# Under the Lens: Answer Key\n\nBiology Semester 1 review. Every question in the game, by unit.\n` +
  `Each unit has ${UNITS.map((u) => u.vocab.length).join("/")} vocabulary and ${UNITS.map((u) => u.short.length).join("/")} short-response questions ` +
  `(Ecology / Chemistry & Biomolecules / Organelles, Membranes & Transport / Enzymes).\n\n` +
  `In the game, a vocabulary question shows the **definition** and the player picks or types the **term**. ` +
  `A level draws ${RULES.vocabPerLevel} vocab and ${RULES.shortPerLevel} short-response questions at random.\n\n` +
  `> This file is generated from \`src/questions.js\` by \`npm run build\`. Edit questions there, not here.\n\n`;
// where each final-review sheet question lives in the game
const finalRefs = new Map(); // sheet # -> Map(unit title -> ["V3", "S2", ...])
const addRef = (n, unit, ref) => {
  if (!finalRefs.has(n)) finalRefs.set(n, new Map());
  const byUnit = finalRefs.get(n);
  if (!byUnit.has(unit)) byUnit.set(unit, []);
  byUnit.get(unit).push(ref);
};
for (const u of UNITS) {
  u.vocab.forEach((v, i) => v.final && addRef(v.final, u.title, `V${i + 1}`));
  u.short.forEach((x, i) => x.final && addRef(x.final, u.title, `S${i + 1}`));
}
const finalNums = [...finalRefs.keys()].sort((a, b) => a - b);
const finalMap = new Map(finalNums.map((n) => [n, [...finalRefs.get(n)].map(([unit, refs]) => `${unit}: ${refs.join(", ")}`)]));
md += "Questions tagged **🔖 FINAL REVIEW #n** match question *n* on the class final review sheet.\n\n";
md += "## Contents\n\n" + UNITS.map((u) => `${u.slide}. [${u.title}](#${u.slide}-${u.title.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/ +/g, "-")})`).join("\n") + "\n\n";
md += "\n## Final review sheet → where it's covered\n\n| Sheet # | Covered by (unit, question) |\n|---|---|\n";
for (const n of finalNums) md += `| ${n} | ${finalMap.get(n).join("; ")} |\n`;
md += "\n";
const mdTag = (x) => (x.final ? ` 🔖 FINAL REVIEW #${x.final}` : "");
const htmlTag = (x) => (x.final ? ` <span class="tag">FINAL REVIEW #${x.final}</span>` : "");
for (const u of UNITS) {
  md += `---\n\n## ${u.slide} ${u.title}\n\n### Vocabulary\n\n| # | Term (answer) | Definition (shown in game) |\n|---|---|---|\n`;
  u.vocab.forEach((v, i) => {
    const alts = v.alts && v.alts.length ? `<br><sub>also accepted: ${v.alts.join(", ")}</sub>` : "";
    md += `| V${i + 1} | **${v.term}**${alts}${v.final ? `<br>🔖 FINAL REVIEW #${v.final}` : ""} | ${v.def.replace(/\|/g, "\\|")} |\n`;
  });
  md += `\n### Short response\n\n`;
  u.short.forEach((s, i) => {
    md += `**S${i + 1}. ${s.q}**${mdTag(s)}\n\n${s.a}\n\n*Key points:* ${s.points.join("; ")}\n\n`;
  });
}
out("ANSWER_KEY.md", md);

let html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Under the Lens: Answer Key</title>
<style>
  body { font: 15px/1.5 Georgia, "Times New Roman", serif; color: #111; margin: 0; }
  main { max-width: 820px; margin: 0 auto; padding: 28px 24px 60px; }
  h1 { margin: 0 0 4px; } h2 { margin: 30px 0 8px; border-bottom: 2px solid #111; padding-bottom: 3px; } h3 { margin: 18px 0 6px; }
  table { border-collapse: collapse; width: 100%; font-size: 14px; }
  td, th { border: 1px solid #999; padding: 5px 8px; vertical-align: top; text-align: left; }
  th { background: #eee; } td:first-child { width: 34px; color: #555; } td:nth-child(2) { width: 30%; }
  .alt { display: block; color: #666; font-size: 12px; font-style: italic; }
  .sr { margin: 0 0 12px; break-inside: avoid; } .sr p { margin: 3px 0; } .kp { color: #444; font-size: 13px; }
  .tag { font: bold 10px/1 ui-monospace, Menlo, Consolas, monospace; color: #8a1f2d; border: 1px solid #c03a4a; padding: 1px 4px; white-space: nowrap; }
  .map td:first-child { width: 60px; } .map td:nth-child(2) { width: auto; }
  .noprint { margin: 10px 0 0; font-family: system-ui, sans-serif; font-size: 14px; }
  @media print { .noprint { display: none; } h2 { break-before: page; } h2:first-of-type { break-before: auto; } main { padding: 0; } }
</style>
</head>
<body>
<main>
<h1>Under the Lens: Answer Key</h1>
<div>Biology Semester 1 review game: every vocabulary and short-response question, by unit.</div>
<div class="noprint"><button onclick="window.print()">Print this page</button></div>
<p>Questions tagged <span class="tag">FINAL REVIEW #n</span> match question <i>n</i> on the class final review sheet.</p>
<h3>Final review sheet: where each question is covered</h3>
<table class="map"><tr><th>Sheet #</th><th>Covered by (unit, question)</th></tr>
${finalNums.map((n) => `<tr><td>${n}</td><td>${esc(finalMap.get(n).join("; "))}</td></tr>`).join("\n")}
</table>
`;
for (const u of UNITS) {
  html += `<h2>${esc(u.slide)}. ${esc(u.title)}</h2>\n<h3>Vocabulary (${u.vocab.length})</h3>\n<table><tr><th>#</th><th>Term (answer)</th><th>Definition (shown in game)</th></tr>\n`;
  u.vocab.forEach((v, i) => {
    html += `<tr><td>V${i + 1}</td><td><b>${esc(v.term)}</b>${htmlTag(v)}${v.alts && v.alts.length ? `<span class="alt">also accepted: ${esc(v.alts.join(", "))}</span>` : ""}</td><td>${esc(v.def)}</td></tr>\n`;
  });
  html += `</table>\n<h3>Short response (${u.short.length})</h3>\n`;
  u.short.forEach((s, i) => {
    html += `<div class="sr"><p><b>S${i + 1}. ${esc(s.q)}</b>${htmlTag(s)}</p><p>${esc(s.a)}</p><p class="kp"><i>Key points:</i> ${esc(s.points.join("; "))}</p></div>\n`;
  });
}
html += `</main>\n</body>\n</html>\n`;
out("answer-key.html", html);

// sanity check against the assignment's minimums
for (const u of UNITS) {
  if (u.vocab.length < 10 || u.short.length < 10) throw new Error(`${u.title} has fewer than 10 questions of a type`);
}
console.log("All units have at least 10 vocab and 10 short-response questions.");
