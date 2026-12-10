// Bookmarklet entry: opens the game in a full-screen layer on top of whatever
// page you're on. Click the bookmark again (or "Close") to remove it.
import { mountGame } from "./game.js";
import css from "./style.css";

(function () {
  const ID = "under-the-lens-bookmarklet";
  const existing = document.getElementById(ID);
  if (existing) { existing.remove(); restore(); return; }

  const prevOverflow = document.documentElement.style.overflow;
  function restore() {
    const saved = document.documentElement.getAttribute("data-utl-overflow");
    document.documentElement.style.overflow = saved || "";
    document.documentElement.removeAttribute("data-utl-overflow");
  }

  const host = document.createElement("div");
  host.id = ID;
  Object.assign(host.style, {
    position: "fixed", inset: "0", zIndex: "2147483647", overflow: "auto",
    background: "#f5f1e6", margin: "0", padding: "0", border: "0",
  });
  const shadow = host.attachShadow({ mode: "open" });

  // Constructed stylesheets get past most sites' style rules; fall back to <style>.
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    shadow.adoptedStyleSheets = [sheet];
  } catch (e) {
    const style = document.createElement("style");
    style.textContent = css;
    shadow.appendChild(style);
  }

  document.documentElement.setAttribute("data-utl-overflow", prevOverflow);
  document.documentElement.style.overflow = "hidden";
  (document.body || document.documentElement).appendChild(host);

  mountGame(shadow, {
    scroller: host, // the game scrolls inside this layer, not the page
    onClose() { host.remove(); restore(); },
  });
})();
