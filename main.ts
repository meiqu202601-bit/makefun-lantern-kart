import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { resolve, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");
const gameSource = join(root, "game");
const screenshotsSource = join(root, "screenshots");
const screenshotExtensions = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif"]);
const rootPath = resolve(root);
if (outputDir === rootPath || rootPath.startsWith(`${outputDir}${sep}`) ||
    [gameSource, screenshotsSource].some(source => outputDir === resolve(source) || outputDir.startsWith(`${resolve(source)}${sep}`))) {
  throw new Error("MAKEFUN_OUTPUT_DIR must not overlap the source game or screenshots folders");
}

async function filesUnder(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...await filesUnder(path));
    else if (entry.isFile()) found.push(path);
  }
  return found.sort();
}

await mkdir(outputDir, { recursive: true });
await rm(join(outputDir, "game"), { recursive: true, force: true });
await rm(join(outputDir, "screenshots"), { recursive: true, force: true });
await cp(gameSource, join(outputDir, "game"), { recursive: true, force: true });
await cp(screenshotsSource, join(outputDir, "screenshots"), { recursive: true, force: true });

const outputGame = join(outputDir, "game");
const outputScreenshots = join(outputDir, "screenshots");
if (!(await stat(join(outputGame, "index.html"))).isFile()) throw new Error("game/index.html is missing from the output");

const gameFiles = await filesUnder(outputGame);
for (const path of gameFiles) {
  const content = await readFile(path);
  if (/https?:\/\//i.test(content.toString("utf8"))) {
    throw new Error(`External URL found in game source: ${relative(outputDir, path)}`);
  }
}
const screenshots = (await filesUnder(outputScreenshots)).filter(path => screenshotExtensions.has(path.slice(path.lastIndexOf(".")).toLowerCase()));
const screenshotBytes = (await Promise.all(screenshots.map(async path => (await stat(path)).size))).reduce((sum, size) => sum + size, 0);
if (screenshots.length < 3 || screenshots.length > 4) {
  throw new Error(`Expected 3-4 screenshots in screenshots/, found ${screenshots.length}`);
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648
});
if (typeof dossier === "string") {
  await writeFile(join(outputDir, "dossier.json"), dossier, "utf8");
} else if (dossier instanceof Uint8Array) {
  await writeFile(join(outputDir, "dossier.json"), dossier);
} else {
  throw new Error("buildDossier did not return string or Uint8Array bytes");
}
console.log(`Lantern Kart output ready: ${gameFiles.length} game files, ${screenshots.length} screenshots (${screenshotBytes} bytes).`);
