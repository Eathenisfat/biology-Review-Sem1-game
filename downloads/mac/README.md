# Under the Lens for Mac

One file: **`UnderTheLens-mac.zip`** (about 2 MB). It works on every Mac from about 2015 onward: Apple Silicon (M1, M2, M3, M4) and Intel.

**Needs:** macOS 10.15 Catalina or newer.

## Set it up

1. Download **`UnderTheLens-mac.zip`**.
2. Double-click the zip in your Downloads folder. You'll get **`UnderTheLens.app`**.
3. *(Optional)* Drag **UnderTheLens.app** into your **Applications** folder.
4. The first time you open it, macOS will block it. That's because the app isn't registered with Apple, which costs $99 a year, and not because anything is wrong with it. You only have to do this once:

   **macOS 15 Sequoia or newer**
   1. Double-click **UnderTheLens.app**. A message says it can't be opened. Click **Done**.
   2. Open **System Settings → Privacy & Security**.
   3. Scroll down to **"UnderTheLens" was blocked to protect your Mac** and click **Open Anyway**.
   4. Enter your Mac password, then click **Open Anyway** again.

   **macOS 14 Sonoma or older**
   1. **Right-click** (or Control-click) **UnderTheLens.app** and choose **Open**.
   2. Click **Open** in the box that pops up.

After that it opens with a normal double-click. Your stars and best scores are saved automatically.

## Remove it

1. Quit the game (⌘Q).
2. Drag **UnderTheLens.app** to the **Trash**, and empty the Trash.
3. *(Optional, removes saved progress)* In Finder, press **⌘⇧G**, paste `~/Library/WebKit/`, and delete any folder named **UnderTheLens** or **edu.review.underthelens**.

Nothing else was installed.

## If something goes wrong

- **"UnderTheLens is damaged and can't be opened."** This sometimes happens when a zip is downloaded through certain browsers or school filters. Open **Terminal** and run the command below, then try opening it again:
  ```
  xattr -cr ~/Downloads/UnderTheLens.app
  ```
  (Change the path if you moved the app, e.g. `/Applications/UnderTheLens.app`.)
- **There's no "Open Anyway" button.** Some school-managed Macs don't allow apps from outside the App Store. Use the web version (`game/Under-the-Lens.html`) or the bookmarklet instead. They play the same game.
