// Under the Lens: game logic.
// Builds everything with DOM calls (no innerHTML, no inline handlers) so the
// same code runs as a web page, inside the desktop/phone apps, and injected
// onto any site by the bookmarklet.

import { UNITS, RULES, CONFUSABLE } from "./questions.js";

const SAVE_KEY = "under-the-lens:sem1:v1";
const SVGNS = "http://www.w3.org/2000/svg";

/* ---------------- tiny DOM helpers ---------------- */

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "style") Object.assign(el.style, v);
      else if (k in el && k !== "list") el[k] = v;
      else el.setAttribute(k, v);
    }
  }
  append(el, kids);
  return el;
}
function append(el, kids) {
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.appendChild(typeof kid === "string" || typeof kid === "number" ? document.createTextNode(String(kid)) : kid);
  }
  return el;
}
function sv(tag, attrs, ...kids) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
  for (const kid of kids.flat()) if (kid) el.appendChild(kid);
  return el;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------------- answer checking for typed vocab ---------------- */

function normalize(s) {
  return String(s)
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/[-_/]/g, " ")
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/^(the|a|an) /, "")
    .replace(/\s+/g, " ")
    .trim();
}
function singular(s) {
  return s.length > 4 && s.endsWith("s") && !s.endsWith("ss") && !s.endsWith("sis") ? s.slice(0, -1) : s;
}
function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}
const answersFor = (item) => [item.term, ...(item.alts || [])].map((t) => singular(normalize(t)));
const typoAllowance = (t) => (t.length <= 4 ? 0 : t.length <= 8 ? 1 : 2);

// returns "exact", "close" (counted right, but a spelling note is shown) or null.
// `others` are the other vocab items in the unit: a typo is only forgiven when
// the guess isn't just as close to one of them, so "hypertonic" never counts
// for "hypotonic" and "exocytosis" never counts for "endocytosis".
export function checkTyped(input, item, others = []) {
  const raw = normalize(input);
  if (!raw) return null;
  const guesses = [...new Set([singular(raw), raw])]; // with and without a trailing "s"
  if (answersFor(item).some((t) => guesses.includes(t))) return "exact";
  // how far the guess is from an item's answers (Infinity = outside the typo allowance)
  const gap = (it) => {
    let best = Infinity;
    for (const t of answersFor(it)) for (const g of guesses) {
      const d = editDistance(g, t);
      if (d <= typoAllowance(t) && d < best) best = d;
    }
    return best;
  };
  const mine = gap(item);
  if (mine === Infinity) return null;
  // a typo only counts if it's strictly closer to this term than to any other
  for (const other of others) if (other !== item && gap(other) <= mine) return null;
  return "close";
}

// true when b shouldn't be a wrong choice on a's multiple-choice question
function overlaps(a, b) {
  const x = normalize(a.term), y = normalize(b.term);
  if (x.includes(y) || y.includes(x)) return true;
  return CONFUSABLE.some(([p, q]) => (p === a.term && q === b.term) || (p === b.term && q === a.term));
}
function finalTag(item) {
  return item.final ? h("span", { class: "final-tag", title: `Question ${item.final} on the final review sheet`, text: `FINAL REVIEW #${item.final}` }) : null;
}

export function wrongChoicesFor(unit, item) {
  return unit.vocab.filter((v) => v !== item && !overlaps(v, item));
}

/* ---------------- saved progress ---------------- */

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* storage blocked: play without saving */ }
  return { levels: {} };
}
function writeSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
}

/* ---------------- drawings ---------------- */

function microscopeArt() {
  return sv("svg", { viewBox: "0 0 150 190", class: "scope-art", "aria-hidden": "true" },
    sv("rect", { x: 20, y: 172, width: 110, height: 12, rx: 3, fill: "#1d2737" }),
    sv("path", { d: "M95 172 C 120 150, 122 110, 100 88", stroke: "#1d2737", "stroke-width": 10, fill: "none", "stroke-linecap": "round" }),
    sv("rect", { x: 34, y: 120, width: 80, height: 8, rx: 2, fill: "#4d5868" }),
    sv("rect", { x: 52, y: 114, width: 28, height: 6, fill: "#cfe3ec", stroke: "#7c8594" }),
    sv("circle", { cx: 66, cy: 117, r: 2.5, fill: "#b43a62" }),
    sv("g", { transform: "rotate(-28 70 60)" },
      sv("rect", { x: 58, y: 18, width: 24, height: 78, rx: 4, fill: "#2c5a96" }),
      sv("rect", { x: 62, y: 2, width: 16, height: 20, rx: 2, fill: "#1d2737" }),
      sv("rect", { x: 63, y: 94, width: 14, height: 12, fill: "#7c8594" })
    ),
    sv("circle", { cx: 108, cy: 112, r: 9, fill: "none", stroke: "#1d2737", "stroke-width": 3 }),
    sv("circle", { cx: 108, cy: 112, r: 3, fill: "#1d2737" })
  );
}

function specimenArt(id, size) {
  const s = sv("svg", { viewBox: "0 0 80 80", class: "specimen", "aria-hidden": "true" });
  if (size) { s.setAttribute("width", size); s.setAttribute("height", size); }
  const clipId = "clip-" + id + "-" + Math.random().toString(36).slice(2, 7);
  s.appendChild(sv("defs", {}, sv("clipPath", { id: clipId }, sv("circle", { cx: 40, cy: 40, r: 36 }))));
  const g = sv("g", { "clip-path": `url(#${clipId})` });
  s.appendChild(g);

  if (id === "ecology") {
    g.appendChild(sv("rect", { width: 80, height: 80, fill: "#e4efe3" }));
    [[18, 24, 9, 4, 30], [56, 18, 7, 3, -20], [60, 58, 10, 4, 60], [24, 60, 6, 3, 10]].forEach(([x, y, rx, ry, r]) =>
      g.appendChild(sv("ellipse", { cx: x, cy: y, rx, ry, fill: "#7fae6a", stroke: "#4f7d3f", transform: `rotate(${r} ${x} ${y})` })));
    g.appendChild(sv("ellipse", { cx: 40, cy: 40, rx: 16, ry: 7, fill: "#f3e8c8", stroke: "#a08a52", transform: "rotate(-15 40 40)" }));
    g.appendChild(sv("circle", { cx: 36, cy: 41, r: 2.5, fill: "#a08a52" }));
    for (let i = 0; i < 14; i++) g.appendChild(sv("circle", { cx: (i * 37) % 76 + 2, cy: (i * 53) % 76 + 2, r: 1.2, fill: "#5d8a4c" }));
  } else if (id === "chemistry") {
    g.appendChild(sv("rect", { width: 80, height: 80, fill: "#ecebf3" }));
    g.appendChild(sv("ellipse", { cx: 40, cy: 40, rx: 30, ry: 11, fill: "none", stroke: "#2c5a96", "stroke-width": 1.5 }));
    g.appendChild(sv("ellipse", { cx: 40, cy: 40, rx: 30, ry: 11, fill: "none", stroke: "#2c5a96", "stroke-width": 1.5, transform: "rotate(60 40 40)" }));
    g.appendChild(sv("ellipse", { cx: 40, cy: 40, rx: 30, ry: 11, fill: "none", stroke: "#2c5a96", "stroke-width": 1.5, transform: "rotate(-60 40 40)" }));
    [[37, 38, "#b43a62"], [43, 38, "#9aa1ab"], [40, 43, "#b43a62"], [36, 43, "#9aa1ab"], [44, 43, "#b43a62"], [40, 36, "#9aa1ab"]].forEach(([x, y, c]) =>
      g.appendChild(sv("circle", { cx: x, cy: y, r: 3.4, fill: c, stroke: "#fff", "stroke-width": 0.6 })));
    [[70, 40], [25, 66], [25, 14]].forEach(([x, y]) => g.appendChild(sv("circle", { cx: x, cy: y, r: 3, fill: "#2c5a96" })));
  } else if (id === "cells") {
    g.appendChild(sv("rect", { width: 80, height: 80, fill: "#f4e6ea" }));
    const cells = [[0, 6, 28, 22], [28, 2, 30, 24], [58, 6, 28, 22], [-6, 28, 30, 24], [24, 26, 32, 26], [56, 28, 28, 24], [2, 52, 30, 26], [32, 52, 28, 26], [60, 52, 26, 26]];
    cells.forEach(([x, y, w, hh]) => g.appendChild(sv("rect", { x, y, width: w, height: hh, rx: 3, fill: "#f9eff2", stroke: "#b43a62", "stroke-width": 1.4 })));
    [[14, 16], [42, 12], [70, 18], [10, 40], [40, 38], [70, 40], [16, 64], [46, 66], [72, 64]].forEach(([x, y]) =>
      g.appendChild(sv("circle", { cx: x, cy: y, r: 3.6, fill: "#8a2c4b" })));
  } else {
    g.appendChild(sv("rect", { width: 80, height: 80, fill: "#eaf0ea" }));
    g.appendChild(sv("path", { d: "M14 30 C 14 12, 60 8, 66 26 L 66 54 C 60 72, 14 68, 14 50 L 30 50 L 38 40 L 30 30 Z", fill: "#2c5a96", opacity: 0.9 }));
    g.appendChild(sv("path", { d: "M33 30 L 42 40 L 33 50 L 24 50 L 24 30 Z", fill: "#e3a83a", stroke: "#9a6c12", transform: "translate(-8 0)" }));
    for (let i = 0; i < 6; i++) g.appendChild(sv("circle", { cx: 52 + (i % 3) * 7, cy: 70 - Math.floor(i / 3) * 6 - i, r: 2 + (i % 2), fill: "none", stroke: "#4d5868" }));
  }
  s.appendChild(sv("circle", { cx: 40, cy: 40, r: 36, fill: "none", stroke: "#1d2737", "stroke-width": 3 }));
  return s;
}

/* ---------------- the game ---------------- */

export function mountGame(host, opts = {}) {
  const root = h("div", { class: "utl" });
  host.appendChild(root);
  let save = loadSave();
  let keyHandler = null;

  // keep page shortcuts (when running as a bookmarklet) from seeing our keys
  root.addEventListener("keydown", (e) => {
    if (keyHandler) keyHandler(e);
    e.stopPropagation();
  });

  function screen(...kids) {
    keyHandler = null;
    root.textContent = "";
    const page = h("div", { class: "page" });
    if (opts.onClose) {
      page.appendChild(h("button", { class: "close-x", text: "Close ✕", onclick: () => { destroy(); opts.onClose(); } }));
    }
    append(page, kids);
    root.appendChild(page);
    try { (opts.scroller || window).scrollTo(0, 0); } catch (e) { /* ignore */ }
    return page;
  }
  function focusSoon(el) { setTimeout(() => el && el.focus && el.focus(), 30); }
  function backButton(label, fn) { return h("button", { class: "quiet", text: "← " + label, onclick: fn }); }

  function levelInfo(unit) { return save.levels[unit.id] || { best: 0, stars: 0, cleared: false }; }
  function unlocked(index) { return index === 0 || levelInfo(UNITS[index - 1]).cleared; }
  function allCleared() { return UNITS.every((u) => levelInfo(u).cleared); }
  function starRow(n) {
    return h("span", { class: "stars", title: `${n} of 3 stars` },
      [0, 1, 2].map((i) => h("span", { class: i < n ? "" : "off", text: "★" })));
  }

  /* ----- title ----- */
  function showTitle() {
    const start = h("button", { class: "primary", text: Object.keys(save.levels).length ? "Continue journey" : "Start the journey", onclick: showSlides });
    screen(
      h("div", { class: "title-wrap" },
        h("div", {},
          h("div", { class: "label", text: "Biology · Semester 1 review" }),
          h("h1", {}, "Under the ", h("span", { text: "Lens" })),
          h("p", { class: "muted", text: "Four slides are waiting under the microscope: Ecology, Chemistry & Biomolecules, Cells & Transport, and Enzymes. Bring each one into focus by answering its questions. Lose all three lenses and you have to start that slide over." })
        ),
        microscopeArt()
      ),
      h("div", { class: "menu" },
        start,
        h("button", { text: "How to play & score", onclick: showHowTo }),
        h("button", { text: "Practice a unit (no lives)", onclick: showPracticePick }),
        h("button", { text: "Answer key", onclick: () => showKey(0) })
      ),
      h("div", { class: "note", text: "Tip: this is a study tool. On short-response questions you grade yourself, so be honest about whether you actually knew it. That's how it helps you on the real test." })
    );
    focusSoon(start);
  }

  /* ----- how to play ----- */
  function showHowTo() {
    const p = RULES.points;
    screen(
      h("div", { class: "topbar" }, backButton("Back", showTitle)),
      h("div", { class: "reading" },
        h("h1", { text: "How to play" }),
        h("p", { text: "You're a lab student working through a box of four microscope slides. Each slide is one unit from Semester 1. Clear a slide to unlock the next one. Clear all four to finish the journey." }),
        h("h2", { text: "Each slide (level)" }),
        h("ul", {},
          h("li", { text: `You get ${RULES.questionsPerLevel} questions picked at random from that unit: ${RULES.vocabPerLevel} vocabulary and ${RULES.shortPerLevel} short response. They change every time you play.` }),
          h("li", { text: `You start with ${RULES.lives} lenses (lives). A wrong answer cracks one lens.` }),
          h("li", { text: "Lose all your lenses and the slide is smudged: you have to retry it from the start." }),
          h("li", { text: "Make it through all 10 questions with at least one lens left and the slide is cleared." })
        ),
        h("h2", { text: "Question types" }),
        h("ul", {},
          h("li", {}, h("b", { text: "Vocab: multiple choice. " }), "Read the definition and pick the right term. Press 1–4 or click."),
          h("li", {}, h("b", { text: "Vocab: type it. " }), "Read the definition and type the term, then press Enter. Small spelling mistakes still count."),
          h("li", {}, h("b", { text: "Short response. " }), "Write your answer in a sentence or two, then check it against the answer key. Mark yourself honestly: Got it, Partly, or Missed it.")
        ),
        h("h2", { text: "Scoring" }),
        h("table", { class: "points" },
          h("tr", {}, h("th", { text: "Question" }), h("th", { text: "Points" })),
          h("tr", {}, h("td", { text: "Multiple-choice vocab, correct" }), h("td", { text: `${p.choice}` })),
          h("tr", {}, h("td", { text: "Typed vocab, correct" }), h("td", { text: `${p.typed}` })),
          h("tr", {}, h("td", { text: "Short response, Got it" }), h("td", { text: `${p.short}` })),
          h("tr", {}, h("td", { text: "Short response, Partly (no lens lost)" }), h("td", { text: `${p.shortPartial}` })),
          h("tr", {}, h("td", { text: "Streak bonus (2+ right in a row)" }), h("td", { text: `+${RULES.streakBonus} per answer in the streak, up to +${RULES.streakBonusMax}` })),
          h("tr", {}, h("td", { text: "Wrong / Missed it" }), h("td", { text: "0 and you lose a lens" }))
        ),
        h("h2", { text: "Stars and winning" }),
        h("ul", {},
          h("li", { text: "When you clear a slide you earn 1 star for each lens you still have (up to 3)." }),
          h("li", { text: "Your best score and stars are saved for each slide. Replay a slide any time to beat them." }),
          h("li", {}, h("b", { text: "You win " }), "when all four slides are cleared. Your final rank depends on your total stars (out of 12): Lab Assistant, Lab Technician, Research Scientist, or Head of the Lab.")
        ),
        h("h2", { text: "Other modes" }),
        h("ul", {},
          h("li", {}, h("b", { text: "Practice: " }), "go through every question in one unit with no lives and no score. Good for cramming."),
          h("li", {}, h("b", { text: "Answer key: " }), "every question and answer in the game, sorted by unit.")
        ),
        h("h2", { text: "FINAL REVIEW tags" }),
        h("p", {}, "Questions marked ", h("span", { class: "final-tag", text: "FINAL REVIEW #7" }),
          " match a question on the class final review sheet (the number is the sheet's question number). Each slide always includes some of them, and Practice can show only those."
        )
      ),
      h("div", { class: "row", style: { marginTop: "24px" } }, h("button", { class: "primary", text: "Go to the slides →", onclick: showSlides }))
    );
  }

  /* ----- slide box (level select) ----- */
  function showSlides() {
    const list = h("div", { class: "slides" });
    UNITS.forEach((u, i) => {
      const info = levelInfo(u);
      const open = unlocked(i);
      const btn = h(open ? "button" : "div", {
        class: "slide" + (open ? "" : " locked"),
        onclick: open ? () => startLevel(i) : null,
        "aria-label": open ? `Play slide ${u.slide}: ${u.title}` : `Slide ${u.slide} locked`,
      },
        specimenArt(u.id),
        h("div", {},
          h("span", { class: "tag", text: `SLIDE ${u.slide} · ${u.magnification}` }),
          h("h3", { text: u.title }),
          h("div", { class: "small muted", text: open ? u.blurb : `Locked: clear slide ${UNITS[i - 1].slide} first.` })
        ),
        h("div", { class: "meta" },
          info.cleared ? starRow(info.stars) : h("div", { text: open ? "not cleared" : "locked" }),
          info.best ? h("div", { text: `best ${info.best}` }) : null
        )
      );
      list.appendChild(btn);
    });
    const done = allCleared();
    screen(
      h("div", { class: "topbar" }, backButton("Menu", showTitle)),
      h("div", { class: "label", text: "Your slide box" }),
      h("h2", { text: done ? "All four slides cleared" : "Pick a slide to examine" }),
      h("p", { class: "muted small", text: done ? "You've finished the journey. Replay any slide to raise your stars and score." : "Slides unlock in order. Each one is a unit from the semester." }),
      list,
      done ? h("button", { class: "primary", text: "See final results", onclick: showFinal }) : null
    );
  }

  /* ----- building a round ----- */
  function vocabQuestion(unit, item) {
    const typed = Math.random() < 0.45;
    if (typed) return { kind: "typed", item, unit };
    const others = shuffle(wrongChoicesFor(unit, item)).slice(0, 3);
    return { kind: "choice", item, unit, options: shuffle([item, ...others]) };
  }
  function buildLevel(unit) {
    const vocab = pickPreferFinal(unit.vocab, RULES.vocabPerLevel, RULES.finalVocabPerLevel).map((v) => vocabQuestion(unit, v));
    const short = pickPreferFinal(unit.short, RULES.shortPerLevel, RULES.finalShortPerLevel).map((s) => ({ kind: "short", item: s, unit }));
    // spread the short responses out: v v S v v S v v v S
    const order = [];
    let vi = 0, si = 0;
    const pattern = "vvSvvSvvvS";
    for (const c of pattern) {
      if (c === "S" && si < short.length) order.push(short[si++]);
      else if (vi < vocab.length) order.push(vocab[vi++]);
    }
    while (vi < vocab.length) order.push(vocab[vi++]);
    while (si < short.length) order.push(short[si++]);
    return order;
  }
  // n random items, at least `wantFinal` of them tagged FINAL REVIEW when the unit has enough
  function pickPreferFinal(list, n, wantFinal) {
    const finals = shuffle(list.filter((x) => x.final)).slice(0, wantFinal);
    const rest = shuffle(list.filter((x) => !finals.includes(x))).slice(0, n - finals.length);
    return shuffle([...finals, ...rest]);
  }
  function buildPractice(unit, finalOnly) {
    const keep = (x) => !finalOnly || x.final;
    return [
      ...shuffle(unit.vocab.filter(keep)).map((v) => vocabQuestion(unit, v)),
      ...shuffle(unit.short.filter(keep)).map((s) => ({ kind: "short", item: s, unit })),
    ];
  }

  function startLevel(index) {
    const unit = UNITS[index];
    runRound({ unit, index, practice: false, queue: buildLevel(unit) });
  }

  /* ----- playing a round ----- */
  function runRound(cfg) {
    const st = {
      ...cfg,
      i: 0,
      lives: RULES.lives,
      score: 0,
      streak: 0,
      bestStreak: 0,
      right: 0,
      partial: 0,
      wrong: 0,
    };

    function hud() {
      const total = st.queue.length;
      return [
        h("div", { class: "hud" },
          backButton(st.practice ? "Stop practice" : "Quit slide", () => {
            if (st.practice || st.i === 0 || confirmQuit()) showSlidesOrPractice();
          }),
          h("span", { class: "spacer" }),
          h("span", { text: `${st.unit.title}` }),
          h("span", { text: `Q ${Math.min(st.i + 1, total)}/${total}` }),
          st.practice
            ? h("span", { text: `${st.right} right` })
            : h("span", { class: "lives", title: `${st.lives} lenses left` },
                Array.from({ length: RULES.lives }, (_, k) => h("span", { class: "lens" + (k < st.lives ? "" : " cracked") }))),
          st.practice ? null : h("span", { class: "score", text: `${st.score} pts` }),
          st.streak >= 2 ? h("span", { class: "streak", text: `streak ×${st.streak}` }) : null
        ),
        h("div", { class: "progress" }, h("div", { style: { width: `${(st.i / total) * 100}%` } })),
      ];
    }
    function confirmQuit() {
      try { return window.confirm("Quit this slide? Your progress on it will be lost."); } catch (e) { return true; }
    }
    function showSlidesOrPractice() { if (st.practice) showPracticePick(); else showSlides(); }

    function award(base) {
      st.streak += 1;
      st.bestStreak = Math.max(st.bestStreak, st.streak);
      const bonus = st.streak >= 2 ? Math.min(RULES.streakBonus * (st.streak - 1), RULES.streakBonusMax) : 0;
      st.score += base + bonus;
      st.right += 1;
      return { base, bonus };
    }
    function miss() {
      st.streak = 0;
      st.wrong += 1;
      if (!st.practice) st.lives -= 1;
    }
    function pointsText(p) {
      if (st.practice) return "";
      return `+${p.base}` + (p.bonus ? ` (+${p.bonus} streak)` : "");
    }

    function next() {
      st.i += 1;
      if (!st.practice && st.lives <= 0) return finish(false);
      if (st.i >= st.queue.length) return finish(true);
      ask();
    }
    function nextButton() {
      const out = !st.practice && st.lives <= 0;
      const last = st.i + 1 >= st.queue.length;
      return h("button", { class: "primary", text: out ? "See results →" : last ? "Finish →" : "Next question →", onclick: next });
    }
    function bindEnterTo(btn) {
      keyHandler = (e) => {
        if (e.key === "Enter" && !e.repeat) { e.preventDefault(); btn.click(); }
      };
      // focus right away so an Enter pressed immediately still reaches the game
      btn.focus();
      focusSoon(btn);
    }

    function ask() {
      const q = st.queue[st.i];
      if (q.kind === "choice") askChoice(q);
      else if (q.kind === "typed") askTyped(q);
      else askShort(q);
    }

    function askChoice(q) {
      const card = h("div", { class: "card" });
      const fbSlot = h("div", {});
      const buttons = q.options.map((opt, n) =>
        h("button", { onclick: () => pick(opt, buttons[n]) },
          h("span", { class: "key", text: String(n + 1) }),
          h("span", { text: opt.term })));
      append(card, [
        h("div", { class: "label qtype" }, "Vocabulary · multiple choice", finalTag(q.item)),
        h("div", { class: "qtext", text: q.item.def }),
        h("div", { class: "choices" }, buttons),
        fbSlot,
      ]);
      screen(hud(), card);
      keyHandler = (e) => {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= buttons.length) { e.preventDefault(); buttons[n - 1].click(); }
      };
      let answered = false;
      function pick(opt, btn) {
        if (answered) return;
        answered = true;
        buttons.forEach((b) => (b.disabled = true));
        const correctIdx = q.options.indexOf(q.item);
        buttons[correctIdx].classList.add("right");
        buttons[correctIdx].disabled = false;
        let fb;
        if (opt === q.item) {
          const p = award(RULES.points.choice);
          fb = h("div", { class: "feedback good" },
            h("div", { class: "verdict" }, "Correct. ", h("span", { class: "points-pop", text: pointsText(p) })));
        } else {
          btn.classList.add("wrong");
          miss();
          fb = h("div", { class: "feedback bad" },
            h("div", { class: "verdict", text: st.practice ? "Not quite." : "Not quite. A lens cracked." }),
            h("div", {}, "The answer is ", h("b", { text: q.item.term }), ". ", h("span", { class: "muted", text: `(${opt.term}: ${opt.def})` })));
        }
        const nb = nextButton();
        append(fbSlot, [fb, h("div", { class: "row", style: { marginTop: "14px" } }, nb)]);
        refreshHud();
        bindEnterTo(nb);
      }
    }

    function askTyped(q) {
      const input = h("input", { type: "text", autocomplete: "off", spellcheck: false, "aria-label": "Type the term", placeholder: "Type the term…" });
      const check = h("button", { class: "primary", text: "Check", onclick: submit });
      const giveUp = h("button", { class: "quiet", text: "I don't know", onclick: () => submit(true) });
      const fbSlot = h("div", {});
      const card = h("div", { class: "card" },
        h("div", { class: "label qtype" }, "Vocabulary · type the term", finalTag(q.item)),
        h("div", { class: "qtext", text: q.item.def }),
        input,
        h("div", { class: "hint", text: "Press Enter to check. Small spelling slips still count." }),
        h("div", { class: "row", style: { marginTop: "12px" } }, check, giveUp),
        fbSlot);
      screen(hud(), card);
      keyHandler = (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } };
      focusSoon(input);

      function submit(gaveUp) {
        if (!gaveUp && !input.value.trim()) { input.focus(); return; }
        input.disabled = true; check.disabled = true; giveUp.disabled = true;
        const result = gaveUp === true ? null : checkTyped(input.value, q.item, q.unit.vocab);
        let fb;
        if (result) {
          const p = award(RULES.points.typed);
          fb = h("div", { class: "feedback good" },
            h("div", { class: "verdict" }, "Correct. ", h("span", { class: "points-pop", text: pointsText(p) })),
            result === "close" ? h("div", {}, "Watch the spelling: ", h("b", { text: q.item.term }), ".") : null);
        } else {
          miss();
          fb = h("div", { class: "feedback bad" },
            h("div", { class: "verdict", text: st.practice ? "Not quite." : "Not quite. A lens cracked." }),
            h("div", {}, "The answer is ", h("b", { text: q.item.term }), "."));
        }
        const nb = nextButton();
        append(fbSlot, [fb, h("div", { class: "row", style: { marginTop: "14px" } }, nb)]);
        refreshHud();
        bindEnterTo(nb);
      }
    }

    function askShort(q) {
      const area = h("textarea", { "aria-label": "Your answer", placeholder: "Write your answer here. A sentence or two is enough." });
      const reveal = h("button", { class: "primary", text: "Check my answer", onclick: () => doReveal(false) });
      const skip = h("button", { class: "quiet", text: "I don't know, show me", onclick: () => doReveal(true) });
      const slot = h("div", {});
      const card = h("div", { class: "card" },
        h("div", { class: "label qtype" }, "Short response · you grade it", finalTag(q.item)),
        h("div", { class: "qtext", text: q.item.q }),
        area,
        h("div", { class: "hint", text: "Ctrl + Enter to check." }),
        h("div", { class: "row", style: { marginTop: "12px" } }, reveal, skip),
        slot);
      screen(hud(), card);
      keyHandler = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); doReveal(false); } };
      focusSoon(area);

      function doReveal(skipped) {
        if (!skipped && area.value.trim().length < 3) { area.focus(); return; }
        area.disabled = true; reveal.disabled = true; skip.disabled = true;
        keyHandler = null;
        const model = h("div", { class: "model" },
          h("div", { class: "label", text: "Answer key" }),
          h("div", { text: q.item.a }),
          h("div", { class: "label", style: { marginTop: "12px" }, text: "A full answer includes" }),
          h("ul", {}, q.item.points.map((pt) => h("li", { text: pt }))));
        if (skipped) {
          miss();
          const nb = nextButton();
          append(slot, [model, h("div", { class: "feedback bad" },
            h("div", { class: "verdict", text: st.practice ? "Read it over, then keep going." : "Read it over. A lens cracked." })),
            h("div", { class: "row", style: { marginTop: "14px" } }, nb)]);
          refreshHud();
          bindEnterTo(nb);
          return;
        }
        const got = h("button", { class: "good", text: "Got it: I hit the main points" });
        const part = h("button", { class: "meh", text: "Partly" });
        const missed = h("button", { class: "bad", text: "Missed it" });
        const grade = h("div", { class: "row", style: { marginTop: "14px" } }, got, part, missed);
        append(slot, [model, h("p", { class: "small muted", style: { marginTop: "12px" }, text: "Compare your answer to the key. Be honest, it's your grade on the real test that counts." }), grade]);
        focusSoon(got);
        const finishGrade = (kind) => {
          [got, part, missed].forEach((b) => (b.disabled = true));
          let fb;
          if (kind === "got") {
            const p = award(RULES.points.short);
            fb = h("div", { class: "feedback good" }, h("div", { class: "verdict" }, "Nice work. ", h("span", { class: "points-pop", text: pointsText(p) })));
          } else if (kind === "part") {
            st.streak = 0;
            st.partial += 1;
            st.score += RULES.points.shortPartial;
            fb = h("div", { class: "feedback meh" }, h("div", { class: "verdict" }, "Partly there. ", h("span", { class: "points-pop", text: st.practice ? "" : `+${RULES.points.shortPartial}` })),
              h("div", { class: "small", text: "Look at the points you missed in the list above." }));
          } else {
            miss();
            fb = h("div", { class: "feedback bad" }, h("div", { class: "verdict", text: st.practice ? "Missed that one. Review the key." : "Missed it. A lens cracked." }));
          }
          const nb = nextButton();
          append(slot, [fb, h("div", { class: "row", style: { marginTop: "14px" } }, nb)]);
          refreshHud();
          bindEnterTo(nb);
        };
        got.addEventListener("click", () => finishGrade("got"));
        part.addEventListener("click", () => finishGrade("part"));
        missed.addEventListener("click", () => finishGrade("miss"));
      }
    }

    function refreshHud() {
      const page = root.querySelector(".page");
      const old = page && page.querySelector(".hud");
      if (!old) return;
      const [newHud] = hud();
      old.replaceWith(newHud);
    }

    function finish(passed) {
      if (st.practice) return finishPractice();
      const stars = passed ? st.lives : 0;
      const prev = levelInfo(st.unit);
      const wasAllCleared = allCleared();
      const newBest = passed && st.score > prev.best;
      if (passed) {
        save.levels[st.unit.id] = {
          best: Math.max(prev.best, st.score),
          stars: Math.max(prev.stars, stars),
          cleared: true,
        };
        writeSave(save);
      }
      const justWon = passed && !wasAllCleared && allCleared();
      const nextIdx = st.index + 1;
      const again = h("button", { text: passed ? "Replay this slide" : "Try again", onclick: () => startLevel(st.index) });
      const forward = justWon
        ? h("button", { class: "primary", text: "See final results →", onclick: showFinal })
        : passed && nextIdx < UNITS.length
          ? h("button", { class: "primary", text: `On to slide ${UNITS[nextIdx].slide} →`, onclick: () => startLevel(nextIdx) })
          : null;
      screen(
        h("div", { class: "label", text: `Slide ${st.unit.slide} · ${st.unit.title}` }),
        h("div", { class: "stamp " + (passed ? "pass" : "fail"), text: passed ? "SLIDE CLEARED" : "SLIDE SMUDGED" }),
        passed ? h("div", {}, starRow(stars)) : h("p", { class: "muted", text: "You ran out of lenses. Every attempt gets a new set of questions, so look over the answer key and give it another go." }),
        h("div", { class: "result-big", text: `${st.score} pts` }),
        newBest && prev.best ? h("p", { class: "points-pop", text: "New best score for this slide!" }) : null,
        h("table", { class: "tally" },
          h("tr", {}, h("td", { text: "Correct" }), h("td", { text: String(st.right) })),
          h("tr", {}, h("td", { text: "Partly" }), h("td", { text: String(st.partial) })),
          h("tr", {}, h("td", { text: "Missed" }), h("td", { text: String(st.wrong) })),
          h("tr", {}, h("td", { text: "Longest streak" }), h("td", { text: String(st.bestStreak) }))),
        h("div", { class: "row" }, forward || again, forward ? again : null, h("button", { text: "Slide box", onclick: showSlides }))
      );
      focusSoon(root.querySelector("button.primary") || again);
    }

    function finishPractice() {
      const total = st.queue.length;
      screen(
        h("div", { class: "label", text: `Practice · ${st.unit.title}` }),
        h("h2", { text: "Practice done" }),
        h("div", { class: "result-big", text: `${st.right} / ${total}` }),
        h("p", { class: "muted", text: st.partial ? `Plus ${st.partial} partly right.` : "" }),
        h("div", { class: "row" },
          h("button", { class: "primary", text: "Practice again", onclick: () => runRound({ unit: st.unit, practice: true, finalOnly: st.finalOnly, queue: buildPractice(st.unit, st.finalOnly) }) }),
          h("button", { text: "Pick another unit", onclick: showPracticePick }),
          h("button", { text: "Menu", onclick: showTitle }))
      );
    }

    ask();
  }

  /* ----- practice ----- */
  let practiceFinalOnly = false;
  function showPracticePick() {
    const count = (u) => {
      const v = u.vocab.filter((x) => !practiceFinalOnly || x.final).length;
      const s = u.short.filter((x) => !practiceFinalOnly || x.final).length;
      return `${v} vocab · ${s} short response`;
    };
    const toggle = h("input", { type: "checkbox", checked: practiceFinalOnly, onchange: () => { practiceFinalOnly = toggle.checked; showPracticePick(); } });
    screen(
      h("div", { class: "topbar" }, backButton("Menu", showTitle)),
      h("div", { class: "label", text: "Practice mode" }),
      h("h2", { text: "Pick a unit to practice" }),
      h("p", { class: "muted small", text: "Every question in the unit, no lives and no score. Stop any time." }),
      h("label", { class: "switch" }, toggle, " Only questions tagged ", h("span", { class: "final-tag", text: "FINAL REVIEW" })),
      h("div", { class: "slides" },
        UNITS.map((u) => h("button", { class: "slide", onclick: () => runRound({ unit: u, practice: true, finalOnly: practiceFinalOnly, queue: buildPractice(u, practiceFinalOnly) }) },
          specimenArt(u.id),
          h("div", {}, h("h3", { text: u.title }), h("div", { class: "small muted", text: count(u) })),
          h("div", { class: "meta", text: "→" }))))
    );
  }

  /* ----- answer key ----- */
  function showKey(tab) {
    const unit = UNITS[tab];
    const tabs = h("div", { class: "tabs" },
      UNITS.map((u, i) => h("button", { class: i === tab ? "on" : "", text: u.title, onclick: () => showKey(i) })));
    screen(
      h("div", { class: "topbar" }, backButton("Menu", showTitle), h("span", { class: "spacer" }),
        h("span", { class: "small muted", text: "Printable copy: answer-key.html" })),
      h("h1", { text: "Answer key" }),
      tabs,
      h("div", { class: "reading" },
        h("h2", { text: `${unit.title}: Vocabulary` }),
        unit.vocab.map((v, i) => h("div", { class: "key-item" },
          h("span", { class: "num", text: `V${i + 1}.` }), h("span", { class: "term", text: v.term }), " ", finalTag(v),
          h("span", { text: ": " + v.def }),
          v.alts && v.alts.length ? h("div", { class: "small muted", text: "Also accepted: " + v.alts.join(", ") }) : null)),
        h("h2", { text: `${unit.title}: Short response` }),
        unit.short.map((s, i) => h("div", { class: "key-item" },
          h("div", {}, h("span", { class: "num", text: `S${i + 1}.` }), h("b", { text: s.q }), " ", finalTag(s)),
          h("div", { style: { marginTop: "4px" }, text: s.a }),
          h("div", { class: "small muted", text: "Key points: " + s.points.join("; ") })))
      ),
      h("div", { class: "row", style: { marginTop: "20px" } },
        tab > 0 ? h("button", { text: "← " + UNITS[tab - 1].title, onclick: () => showKey(tab - 1) }) : null,
        tab < UNITS.length - 1 ? h("button", { text: UNITS[tab + 1].title + " →", onclick: () => showKey(tab + 1) }) : null)
    );
  }

  /* ----- final ----- */
  function showFinal() {
    const stars = UNITS.reduce((n, u) => n + levelInfo(u).stars, 0);
    const total = UNITS.reduce((n, u) => n + levelInfo(u).best, 0);
    const rank = stars >= 12 ? "Head of the Lab" : stars >= 9 ? "Research Scientist" : stars >= 6 ? "Lab Technician" : "Lab Assistant";
    const nextRank = stars >= 12 ? null : stars >= 9 ? ["Head of the Lab", 12] : stars >= 6 ? ["Research Scientist", 9] : ["Lab Technician", 6];
    screen(
      h("div", { class: "label", text: "Journey complete" }),
      h("h1", { text: "All four slides in focus" }),
      h("div", { class: "stamp pass", text: rank.toUpperCase() }),
      h("div", { class: "result-big", text: `${total} pts` }),
      h("p", { class: "muted", text: `${stars} of 12 stars across all slides.` + (nextRank ? ` Get ${nextRank[1]} stars to rank up to ${nextRank[0]}.` : " A perfect run.") }),
      h("table", { class: "tally" },
        UNITS.map((u) => h("tr", {}, h("td", { text: u.title }), h("td", {}, starRow(levelInfo(u).stars)), h("td", { text: `${levelInfo(u).best} pts` })))),
      h("div", { class: "row" },
        h("button", { class: "primary", text: "Back to the slide box", onclick: showSlides }),
        h("button", { text: "Reset all progress", onclick: () => {
          let ok = true;
          try { ok = window.confirm("Erase all stars and scores?"); } catch (e) { /* ignore */ }
          if (ok) { save = { levels: {} }; writeSave(save); showTitle(); }
        } }))
    );
  }

  function destroy() { root.remove(); }

  showTitle();
  return { destroy };
}
