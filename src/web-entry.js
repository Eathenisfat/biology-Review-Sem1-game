// Standalone page entry (used by the web file, the desktop apps and the Android app).
import { mountGame } from "./game.js";

document.documentElement.style.background = "#f5f1e6";
document.body.style.margin = "0";
mountGame(document.body);
