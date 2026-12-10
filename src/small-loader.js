// The small bookmarklet (iPad Safari, Firefox): the full game is stored
// compressed in PAYLOAD, unpacked here, and then run.
import { inflate } from "./inflate.js";

try {
  const b = atob("__PAYLOAD__");
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  (0, eval)(new TextDecoder().decode(inflate(u)));
} catch (e) {
  alert("Under the Lens can't open on this page. Go to example.com or wikipedia.org and tap the bookmark there.");
}
