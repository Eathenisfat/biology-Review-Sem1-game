// Builds the Windows .exe and the Mac .app with Neutralinojs.
//   downloads/windows/UnderTheLens.exe       (single file, game embedded)
//   downloads/mac/UnderTheLens-mac.zip       (UnderTheLens.app, Apple Silicon + Intel)
// Run `npm run build` first so platforms/desktop/resources/index.html is current.
// On a Mac the .app is ad-hoc signed with `codesign`; on Linux it uses
// `rcodesign` if it's on PATH. Apple Silicon Macs refuse to run an unsigned app.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync, chmodSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DESK = join(ROOT, "platforms/desktop");
const NEU = join(ROOT, "node_modules/.bin/neu");
const run = (cmd, args, cwd = DESK) => execFileSync(cmd, args, { cwd, stdio: "inherit" });
// --only=windows or --only=mac builds just one of them
const only = (process.argv.find((a) => a.startsWith("--only=")) || "").slice(7);
const has = (cmd) => { try { execFileSync("sh", ["-c", `command -v ${cmd}`], { stdio: "ignore" }); return true; } catch { return false; } };

if (!existsSync(join(DESK, "bin/neutralino-win_x64.exe"))) run(NEU, ["update"]);
// only the Windows and universal Mac binaries are shipped
for (const f of ["linux_x64", "linux_armhf", "linux_arm64", "mac_x64", "mac_arm64"]) {
  rmSync(join(DESK, `bin/neutralino-${f}`), { force: true });
}
rmSync(join(DESK, "dist"), { recursive: true, force: true });
run(NEU, ["build", "--embed-resources"]);
const built = join(DESK, "dist/UnderTheLens");

// ---- Windows ----
if (only !== "mac") {
mkdirSync(join(ROOT, "downloads/windows"), { recursive: true });
cpSync(join(built, "UnderTheLens-win_x64.exe"), join(ROOT, "downloads/windows/UnderTheLens.exe"));
console.log("wrote downloads/windows/UnderTheLens.exe");
}

// ---- Mac ----
if (only !== "windows") {
const stage = join(DESK, "dist/mac");
const app = join(stage, "UnderTheLens.app");
mkdirSync(join(app, "Contents/MacOS"), { recursive: true });
mkdirSync(join(app, "Contents/Resources"), { recursive: true });
cpSync(join(built, "UnderTheLens-mac_universal"), join(app, "Contents/MacOS/UnderTheLens"));
chmodSync(join(app, "Contents/MacOS/UnderTheLens"), 0o755);
cpSync(join(DESK, "mac/AppIcon.icns"), join(app, "Contents/Resources/AppIcon.icns"));
writeFileSync(join(app, "Contents/Info.plist"), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>Under the Lens</string>
  <key>CFBundleDisplayName</key><string>Under the Lens</string>
  <key>CFBundleIdentifier</key><string>edu.review.underthelens</string>
  <key>CFBundleVersion</key><string>1.0.0</string>
  <key>CFBundleShortVersionString</key><string>1.0.0</string>
  <key>CFBundleExecutable</key><string>UnderTheLens</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>LSMinimumSystemVersion</key><string>10.15</string>
  <key>NSHighResolutionCapable</key><true/>
</dict>
</plist>
`);

if (process.platform === "darwin") {
  run("codesign", ["--force", "--deep", "--sign", "-", app], stage);
} else if (has("rcodesign")) {
  run("rcodesign", ["sign", app], stage);
} else {
  console.warn("WARNING: no codesign/rcodesign found. The Mac app is unsigned and won't open on Apple Silicon Macs.");
}

mkdirSync(join(ROOT, "downloads/mac"), { recursive: true });
const zipOut = join(ROOT, "downloads/mac/UnderTheLens-mac.zip");
rmSync(zipOut, { force: true });
if (process.platform === "darwin") run("ditto", ["-c", "-k", "--keepParent", app, zipOut], stage);
else run("zip", ["-r", "-y", "-q", zipOut, "UnderTheLens.app"], stage);
console.log("wrote downloads/mac/UnderTheLens-mac.zip");
}
