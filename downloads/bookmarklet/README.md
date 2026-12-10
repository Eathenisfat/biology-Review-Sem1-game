# Under the Lens bookmarklet

A bookmarklet is a bookmark that runs a small program instead of opening a website. This one opens the game on top of whatever page you're on. Tap it again, or press **Close ✕**, to go back to the page.

There are two versions. They're the same game:

| File | Use it on |
|---|---|
| `bookmarklet.txt` | Chrome, Edge, Safari on a Mac, Chromebooks |
| `bookmarklet-small-ipad-firefox.txt` | **iPad / iPhone Safari** and **Firefox** |

The small one is a compressed copy (about 35,000 characters instead of 80,000). Firefox can't save the big one, and the iPad's bookmark editor handles the small one more easily.

`install-bookmarklet.html` is a page with both versions on it, ready to drag or copy.

> **Your progress is saved per website.** Stars and scores are kept by whichever site you were on when you opened the game. Use the same site every time (for example always **wikipedia.org**) and your progress will be there next time.

---

## iPad (Safari)

You can't drag bookmarks on an iPad, so you make a normal bookmark and then paste the code in as its address.

### Get the code onto the iPad

GitHub is blocked on school iPads, so get the text there another way. Any of these work:

- Email **`bookmarklet-small-ipad-firefox.txt`** to yourself (as an attachment, or paste its text into the email), or
- Put it in **Google Drive** / **OneDrive** / **Google Classroom**, or
- **AirDrop** it from a Mac.

Open it on the iPad. Press and hold on the text, tap **Select All**, then tap **Copy**. Make sure you get all of it. It starts with `javascript:` and is very long.

### Make the bookmark

1. Open **Safari** and go to any website (for example `wikipedia.org`).
2. Tap the **Share** button (the square with an arrow pointing up) → **Add Bookmark**.
3. Change the name to **Under the Lens**, then tap **Save**.
4. Tap the **Bookmarks** button (the open book icon). If you don't see it, tap the **sidebar** button at the top left.
5. Tap **Edit** at the bottom, then tap the **Under the Lens** bookmark.
6. Tap the **address** (the second line), tap the **ⓧ** to clear it, then press and hold → **Paste**.
7. Tap **Done**, then **Done** again.

### Play

1. Go to a normal website, like `wikipedia.org` or `example.com`. A new blank tab won't work.
2. Open **Bookmarks** and tap **Under the Lens**.
   *Shortcut:* tap the address bar, type **Under**, and tap the bookmark under **Bookmarks and History**.
3. Press **Close ✕** (top right) when you're done.

### Remove it from the iPad

1. Tap the **Bookmarks** button → **Edit**.
2. Tap the red **⊖** next to **Under the Lens** → **Delete**. Or swipe left on it and tap **Delete**.
3. Tap **Done**.

*(Optional, removes saved progress:)* **Settings → Apps → Safari → Advanced → Website Data**, then swipe left on the website you played on and tap **Delete**. Only do this if you don't mind being logged out of that site.

---

## Computer: Chrome, Edge, or Safari on Mac

### Set it up (easy way)

1. Open **`install-bookmarklet.html`** in your browser.
2. Show your bookmarks bar: **Ctrl+Shift+B** (Windows/Chromebook) or **⌘+Shift+B** (Mac).
3. **Drag** the blue **🔬 Under the Lens** button onto the bookmarks bar.

### Set it up (copy and paste)

1. Open `bookmarklet.txt` and copy **all** of it (Ctrl+A, then Ctrl+C).
2. Right-click the bookmarks bar → **Add page…** (Chrome/Edge) or use **Bookmarks → Edit Bookmarks** (Safari).
3. Name it **Under the Lens** and paste the code into the **URL** box. Save.

### Play

Go to any normal website and click **Under the Lens** in the bookmarks bar.

### Remove it

Right-click **Under the Lens** on the bookmarks bar → **Delete**.

---

## Firefox

Same steps as above, but use **`bookmarklet-small-ipad-firefox.txt`**, or drag the **(small)** button on `install-bookmarklet.html`. To remove it, right-click the bookmark → **Delete Bookmark**.

---

## If nothing happens when you tap it

- **You're on a blank tab or the browser's start page.** Go to a real website first.
- **Some sites block bookmarklets** (Google, GitHub, some school portals). Try **wikipedia.org** or **example.com**.
- **The code got cut off when you pasted it.** Delete the bookmark and paste again. Make sure you copied everything. The small version ends with `})();`.
- **The bookmark opens a search instead.** The address doesn't start with `javascript:`. Edit the bookmark and paste the code again.
