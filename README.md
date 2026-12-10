# Under the Lens

A review game for Semester 1 Biology. You work through four microscope "slides", one per unit, answering vocabulary and short-response questions. Clear all four to win.

| Unit | Vocab questions | Short-response questions |
|---|---|---|
| 01 Ecology | 31 | 20 |
| 02 Chemistry & Biomolecules | 22 | 13 |
| 03 Organelles, Membranes & Cell Transport | 34 | 18 |
| 04 Enzymes | 14 | 14 |

Questions that match the class **final review sheet** are tagged **FINAL REVIEW #n**, where *n* is the question number on the sheet.

**Answer key:** [ANSWER_KEY.md](ANSWER_KEY.md) (read it on GitHub), [answer-key.html](answer-key.html) (open it and print it), or **Answer key** in the game's main menu.

---

## Ways to play

Every version is the same game. Pick whichever works on your device.

| Version | Works on | File | Setup / removal guide |
|---|---|---|---|
| Web page | Any computer or tablet with a browser | [`game/Under-the-Lens.html`](game/Under-the-Lens.html) | Download it and open it. Nothing to install. |
| Windows app | Windows 10 / 11 | [`downloads/windows/UnderTheLens.exe`](downloads/windows/UnderTheLens.exe) | [Windows README](downloads/windows/README.md) |
| Mac app | macOS 10.15+, Apple Silicon (M1–M4) and Intel | [`downloads/mac/UnderTheLens-mac.zip`](downloads/mac/UnderTheLens-mac.zip) | [Mac README](downloads/mac/README.md) |
| Android app | Android 7.0+ | [`downloads/android/UnderTheLens.apk`](downloads/android/UnderTheLens.apk) | [Android README](downloads/android/README.md) |
| Bookmarklet | Chrome, Edge, Firefox, Safari, and **school iPads** | [`downloads/bookmarklet/`](downloads/bookmarklet/) | [Bookmarklet README](downloads/bookmarklet/README.md) |

None of them need the internet once you have the file.

---

## How to play

You're a lab student with a box of four slides. Each slide is one unit. Slides unlock in order: clear slide 01 to open slide 02, and so on.

**Each slide (level):**

- You get **10 questions** picked at random from that unit: **7 vocabulary** and **3 short response**. At least 4 vocab and 2 short-response questions are from the final review sheet. The questions change every time you play.
- You start with **3 lenses** (lives). Every wrong answer cracks one.
- Lose all 3 lenses and the slide is **smudged**. You have to start that slide over.
- Get through all 10 questions with at least one lens left and the slide is **cleared**.

**Question types:**

- **Vocab, multiple choice:** read the definition and pick the term. Click it, or press 1–4.
- **Vocab, type it:** read the definition, type the term, press Enter. Small spelling mistakes still count.
- **Short response:** type your answer, then press **Check my answer** to see the answer key and the points a full answer should hit. Grade yourself honestly: **Got it**, **Partly**, or **Missed it**.

## Scoring

| What happened | Points |
|---|---|
| Multiple-choice vocab, correct | 100 |
| Typed vocab, correct | 150 |
| Short response: Got it | 200 |
| Short response: Partly | 100 (and no lens lost) |
| Streak bonus (2 or more right in a row) | +25 for each answer in the streak, up to +100 |
| Wrong, "I don't know", or Missed it | 0, and you lose a lens |

When you clear a slide you get **1 star for each lens you still have** (up to 3). Your best score and stars for each slide are saved, so you can replay a slide to beat them.

## How to win

**Clear all four slides.** Your final rank depends on your total stars (12 max):

| Stars | Rank |
|---|---|
| 4–5 | Lab Assistant |
| 6–8 | Lab Technician |
| 9–11 | Research Scientist |
| 12 | Head of the Lab |

## Other modes

- **Practice:** every question in a unit, with no lives and no score. Tick **Only questions tagged FINAL REVIEW** to study just the final review sheet.
- **Answer key:** every question and answer, sorted by unit.

---

## For whoever edits this

All the questions are in [`src/questions.js`](src/questions.js). After changing them, rebuild:

```bash
npm install
npm run build            # web page, bookmarklets, answer key
npm run build:desktop    # Windows .exe and Mac .app (needs internet the first time)
npm run build:android    # Android .apk (needs the Android SDK)
```

Pushing to GitHub also rebuilds everything automatically (see the **Actions** tab). Pushing a tag like `v1.0.1` puts the files on a GitHub Release.

| Folder | What's in it |
|---|---|
| `src/` | The game: `questions.js` (all questions), `game.js` (gameplay), `style.css` |
| `tools/` | Build scripts and the app icon |
| `platforms/desktop/` | Neutralinojs project for the Windows and Mac apps |
| `platforms/android/` | Android Studio / Gradle project for the APK |
| `downloads/` | The finished files for each platform |
