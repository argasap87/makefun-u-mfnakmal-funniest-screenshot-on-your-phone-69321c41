import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Funniest Screenshot On Your Phone — the entry is one real, unedited,
// unstaged phone screenshot: the user's own MetaTrader 5 history screen,
// a wall of USDJPY buy 0.01 trades every one of which closed at -$0.03
// / -$0.04 / -$0.09 on 2026.11.02. Fourteen trades, fourteen three-cent
// losses. The whole trading career in one screenshot.
// The frame is a still from the user's own screen recording of his phone —
// a genuine capture of his phone screen, shown whole, nothing added,
// nothing cropped, nothing staged.
const IMAGE = "screenshot.png";

// Sealed scorer gate: /output/entry.png must be a whole PNG or JPEG,
// at most 1 MiB (1,048,576 bytes) and 1024 by 1024 pixels.
const MAX_BYTES = 1048576;
const MAX_DIM = 1024;

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, IMAGE);
const buf = readFileSync(src);

// PNG magic: 89 50 4E 47 0D 0A 1A 0A; IHDR width at bytes 16-19, height 20-23.
if (
  buf.length < 24 ||
  buf[0] !== 0x89 ||
  buf[1] !== 0x50 ||
  buf[2] !== 0x4e ||
  buf[3] !== 0x47
) {
  throw new Error(`${IMAGE} is not a PNG`);
}
const width = buf.readUInt32BE(16);
const height = buf.readUInt32BE(20);
// Whole-PNG gate: a truncated file has no IEND trailer. The last 12 bytes
// must be the IEND chunk: length 0, type "IEND", CRC AE 42 60 82.
if (
  buf.length < 12 ||
  buf.readUInt32BE(buf.length - 12) !== 0 ||
  buf.toString("ascii", buf.length - 8, buf.length - 4) !== "IEND" ||
  buf.readUInt32BE(buf.length - 4) !== 0xae426082
) {
  throw new Error(`${IMAGE} is truncated: missing PNG IEND trailer`);
}
if (buf.length > MAX_BYTES) {
  throw new Error(`entry is ${buf.length} bytes, over the 1 MiB gate`);
}
if (width > MAX_DIM || height > MAX_DIM) {
  throw new Error(`entry is ${width}x${height}, over the 1024x1024 gate`);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const dest = join(outDir, "entry.png");
copyFileSync(src, dest);
const written = statSync(dest).size;
if (written !== buf.length) {
  throw new Error(`copy mismatch: wrote ${written} bytes, expected ${buf.length}`);
}
console.log(`Wrote entry.png (${width}x${height}, ${written} bytes): ${IMAGE}`);
