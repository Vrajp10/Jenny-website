import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SOURCE_DIR = path.join(ROOT, "public", "images", "WEBSITE");
const OUT_DIR = path.join(ROOT, "public", "images", "studio");
const MANIFEST_PATH = path.join(ROOT, "src", "lib", "studio-photos.json");
const SHEETS_DIR = process.env.SHEETS_DIR || "";

const FOLDER_MAP = {
  EVENTs: "event",
  "Pre-Wedding": "pre-wedding",
  Wedding: "wedding",
};

const MAX_EDGE = 1600;
const WEBP_QUALITY = 80;

function slugifyBase(filename, index) {
  const stem = filename
    .replace(/\.(jpe?g|png|webp|avif)$/i, "")
    .replace(/\.jpg$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${String(index + 1).padStart(2, "0")}-${stem || "photo"}`;
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

async function buildContactSheet(category, items) {
  if (!SHEETS_DIR || items.length === 0) return;
  await fs.mkdir(SHEETS_DIR, { recursive: true });

  const cols = 4;
  const thumbW = 320;
  const thumbH = 260;
  const pad = 12;
  const labelH = 28;
  const rows = Math.ceil(items.length / cols);
  const sheetW = cols * (thumbW + pad) + pad;
  const sheetH = rows * (thumbH + labelH + pad) + pad;

  const composites = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = pad + col * (thumbW + pad);
    const y = pad + row * (thumbH + labelH + pad);

    const thumbBuf = await sharp(path.join(ROOT, "public", item.src))
      .resize(thumbW, thumbH, { fit: "contain", background: "#1e293b" })
      .jpeg({ quality: 78 })
      .toBuffer();

    const labelText = `#${i + 1} ${item.id} (${item.width}x${item.height})`;
    const safeLabel = labelText
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");

    const svgLabel = Buffer.from(
      `<svg width="${thumbW}" height="${labelH}">
        <rect width="${thumbW}" height="${labelH}" fill="#0B1F3A"/>
        <text x="8" y="19" font-family="Arial, sans-serif" font-size="12" fill="#FFFFFF">${safeLabel}</text>
      </svg>`
    );

    composites.push({ input: thumbBuf, left: x, top: y });
    composites.push({ input: svgLabel, left: x, top: y + thumbH });
  }

  const sheetPath = path.join(SHEETS_DIR, `sheet-${category}.jpg`);
  await sharp({
    create: {
      width: sheetW,
      height: sheetH,
      channels: 3,
      background: "#f3f3f5",
    },
  })
    .composite(composites)
    .jpeg({ quality: 82 })
    .toFile(sheetPath);
  console.log(`Contact sheet written: ${sheetPath}`);
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const results = [];
  let totalBytes = 0;

  for (const [folderName, category] of Object.entries(FOLDER_MAP)) {
    const dir = path.join(SOURCE_DIR, folderName);
    let entries;
    try {
      entries = (await fs.readdir(dir))
        .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
        .sort((a, b) => a.localeCompare(b));
    } catch {
      continue;
    }

    const catOutDir = path.join(OUT_DIR, category);
    await fs.mkdir(catOutDir, { recursive: true });
    const catItems = [];

    for (let i = 0; i < entries.length; i++) {
      const filename = entries[i];
      const srcPath = path.join(dir, filename);
      const slug = slugifyBase(filename, i);
      const outFile = `${slug}.webp`;
      const outPath = path.join(catOutDir, outFile);

      const info = await sharp(srcPath)
        .rotate()
        .resize(MAX_EDGE, MAX_EDGE, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY, effort: 4 })
        .toFile(outPath);

      const d = gcd(info.width, info.height) || 1;
      const item = {
        id: `${category}-${String(i + 1).padStart(2, "0")}`,
        category,
        src: `/images/studio/${category}/${outFile}`,
        sourceName: `${folderName}/${filename}`,
        width: info.width,
        height: info.height,
        aspectWidth: Math.round(info.width / d),
        aspectHeight: Math.round(info.height / d),
        orientation: info.height > info.width ? "portrait" : "landscape",
        bytes: info.size,
      };
      totalBytes += info.size;
      results.push(item);
      catItems.push(item);
      console.log(
        `OK ${item.id}: ${item.width}x${item.height} (${item.orientation}) ${(info.size / 1024).toFixed(0)} KB`
      );
    }

    await buildContactSheet(category, catItems);
  }

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(results, null, 2) + "\n", "utf8");
  console.log(
    `\nDONE: ${results.length} photos optimized -> ${(totalBytes / 1024 / 1024).toFixed(2)} MB total`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
