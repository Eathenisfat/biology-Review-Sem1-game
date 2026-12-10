// Renders tools/icon.svg to the PNG/ICNS icons the apps need. Run once after
// changing the icon: node tools/make-icons.mjs  (needs Playwright + Chromium)
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const png2icons = require("png2icons");
const svg = readFileSync(join(ROOT, "tools/icon.svg"), "utf8");

const browser = await chromium.launch();
const page = await browser.newPage();
async function render(size, round) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  if (round) await page.addStyleTag({ content: "svg{clip-path:circle(50%)}" });
  return page.screenshot({ omitBackground: true });
}
const write = (rel, buf) => { const p = join(ROOT, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, buf); console.log("wrote", rel); };

const big = await render(1024);
write("platforms/desktop/resources/icon.png", await render(256));
write("platforms/desktop/mac/AppIcon.icns", png2icons.createICNS(big, png2icons.BICUBIC, 0));
const android = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [d, px] of Object.entries(android)) {
  write(`platforms/android/app/src/main/res/mipmap-${d}/ic_launcher.png`, await render(px));
  write(`platforms/android/app/src/main/res/mipmap-${d}/ic_launcher_round.png`, await render(px, true));
}
await browser.close();
