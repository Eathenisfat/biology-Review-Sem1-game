// Checks the question bank for problems a typo in questions.js could cause:
//  - a typed answer that would accept a DIFFERENT term from the same unit
//  - a term or alternate answer that wouldn't be accepted for itself
//  - a multiple-choice question left with fewer than 3 wrong choices
//  - fewer than 10 vocab or 10 short-response questions in a unit
// Run: npm run check  (also runs on every GitHub build)
import { UNITS, CONFUSABLE } from "../src/questions.js";
import { checkTyped, wrongChoicesFor } from "../src/game.js";
let problems = 0;
const all = new Set(UNITS.flatMap((u) => u.vocab.map((v) => v.term)));
for (const [a, b] of CONFUSABLE) for (const t of [a, b]) if (!all.has(t)) { console.log("CONFUSABLE names unknown term:", t); problems++; }
for (const u of UNITS) {
  for (const item of u.vocab) {
    // each term/alt must be accepted for itself
    for (const ans of [item.term, ...item.alts]) {
      if (checkTyped(ans, item, u.vocab) !== "exact") { console.log("own answer rejected:", u.id, item.term, "<-", ans); problems++; }
    }
    // no other term or alt in the unit may count as right
    for (const other of u.vocab) {
      if (other === item) continue;
      for (const ans of [other.term, ...other.alts]) {
        const r = checkTyped(ans, item, u.vocab);
        if (r) { console.log("WRONG ANSWER ACCEPTED:", u.id, JSON.stringify(ans), "for", item.term, r); problems++; }
      }
    }
  }
  for (const item of u.vocab) {
    const n = wrongChoicesFor(u, item).length;
    if (n < 3) { console.log("only", n, "wrong choices for", item.term); problems++; }
  }
  if (u.vocab.length < 10 || u.short.length < 10) { console.log(u.title, "has fewer than 10 questions of a type"); problems++; }
  for (const sq of u.short) if (!sq.q || !sq.a || !sq.points || !sq.points.length) { console.log("incomplete short response in", u.id); problems++; }
}
// the classic mix-ups
const cells = UNITS.find((u) => u.id === "cells").vocab;
const find = (t) => cells.find((v) => v.term === t);
const cases = [["hypertonic", "Hypotonic solution", null], ["hypotonic", "Hypertonic solution", null], ["exocytosis", "Endocytosis", null],
  ["hydrophobic", "Hydrophilic head", null], ["endocytosiss", "Endocytosis", "close"], ["mitocondria", "Mitochondria", "close"], ["osmosus", "Osmosis", "close"], ["endcytosis", "Endocytosis", "close"]];
for (const [g, t, want] of cases) { const r = checkTyped(g, find(t), cells); console.log(r === want ? "ok  " : "BAD ", g, "→", t, r); if (r !== want) problems++; }
const eco = UNITS[0].vocab;
{ const r = checkTyped("abitic factor", eco.find((v) => v.term === "Abiotic factor"), eco); console.log(r === "close" ? "ok  " : "BAD ", "abitic factor → Abiotic factor", r); if (r !== "close") problems++; }
const r = checkTyped("density independent", eco.find((v) => v.term === "Density-dependent limiting factor"), eco);
console.log(r === null ? "ok  " : "BAD ", "density independent → Density-dependent", r); if (r) problems++;
console.log(problems ? `${problems} problem(s)` : "Question bank OK.");
if (problems) process.exit(1);
