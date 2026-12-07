// One-off build helper: generates the extension's PNG icons without any external
// image library, using Node's built-in zlib to write raw PNG chunks directly.
// Design: a navy-to-teal gradient badge with a magnifying glass (inspection/scan)
// holding a checkmark in its lens (pass/verified) — distinct from a plain checkmark
// and reads clearly at 16px through 128px. Rendered at 4x supersample then
// box-downsampled for anti-aliased edges without a canvas library.
import zlib from "zlib";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function crc32(buf) {
  let crcTable = crc32.table;
  if (!crcTable) {
    crcTable = crc32.table = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c;
    }
  }
  let crc = 0 ^ -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
}

function inRoundedRect(x, y, size, radius) {
  const min = radius, max = size - radius;
  if (x >= min && x <= max) return y >= 0 && y < size;
  if (y >= min && y <= max) return x >= 0 && x < size;
  const cx = x < min ? min : max, cy = y < min ? min : max;
  const dx = x - cx, dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const apx = px - ax, apy = py - ay;
  const abLenSq = abx * abx + aby * aby;
  let t = abLenSq === 0 ? 0 : (apx * abx + apy * aby) / abLenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + abx * t, cy = ay + aby * t;
  const dx = px - cx, dy = py - cy;
  return Math.sqrt(dx * dx + dy * dy);
}

const NAVY = [10, 17, 32];
const TEAL = [22, 184, 151];
const WHITE = [255, 255, 255];

function renderHiRes(size, boost = 1, simple = false) {
  const radius = size * 0.2;
  if (simple) return renderSimpleCheck(size, radius);
  // Magnifying glass geometry (in badge-fraction coordinates, scaled to `size`).
  const lensCx = size * 0.42;
  const lensCy = size * 0.42;
  const lensR = size * 0.22;
  const ringW = size * 0.085;
  const handleLen = size * 0.26;
  const handleW = size * 0.09;
  const handleAngle = Math.PI / 4; // 45deg, pointing to bottom-right
  const handleStartR = lensR + ringW * 0.15;
  const hx1 = lensCx + Math.cos(handleAngle) * handleStartR;
  const hy1 = lensCy + Math.sin(handleAngle) * handleStartR;
  const hx2 = lensCx + Math.cos(handleAngle) * (handleStartR + handleLen);
  const hy2 = lensCy + Math.sin(handleAngle) * (handleStartR + handleLen);

  // Checkmark inside the lens (smaller, centered a touch left/up of lens center).
  const ck = lensR * 0.55;
  const p1x = lensCx - ck * 0.9, p1y = lensCy + ck * 0.05;
  const p2x = lensCx - ck * 0.15, p2y = lensCy + ck * 0.65;
  const p3x = lensCx + ck * 1.05, p3y = lensCy - ck * 0.55;
  const checkW = size * 0.075;

  const px = new Float64Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      if (!inRoundedRect(x + 0.5, y + 0.5, size, radius)) {
        px[i + 3] = 0;
        continue;
      }
      // Diagonal gradient background, navy -> teal.
      const t = Math.max(0, Math.min(1, ((x + y) / (2 * size))));
      let [r, g, b] = mixColor(NAVY, TEAL, t);
      let a = 255;

      const cx = x + 0.5, cy = y + 0.5;
      const distFromLensCenter = Math.hypot(cx - lensCx, cy - lensCy);
      const onRing = Math.abs(distFromLensCenter - lensR) <= ringW / 2;
      const inLensInterior = distFromLensCenter < lensR - ringW / 2;
      const onHandle = distToSegment(cx, cy, hx1, hy1, hx2, hy2) <= handleW / 2;

      let isWhite = onRing || onHandle;

      if (inLensInterior) {
        const d1 = distToSegment(cx, cy, p1x, p1y, p2x, p2y);
        const d2 = distToSegment(cx, cy, p2x, p2y, p3x, p3y);
        if (Math.min(d1, d2) <= checkW / 2) isWhite = true;
      }

      if (isWhite) [r, g, b] = WHITE;

      px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
    }
  }
  return px;
}

// Simplified mark for tiny sizes (16px toolbar icon): the full magnifying-glass
// composition anti-aliases into mush that small, so just the checkmark survives,
// drawn bold and centered — same brand gradient, same "verified" meaning.
function renderSimpleCheck(size, radius) {
  const px = new Float64Array(size * size * 4);
  const cx = size * 0.5, cy = size * 0.5;
  const ck = size * 0.26;
  const p1x = cx - ck * 1.05, p1y = cy + ck * 0.05;
  const p2x = cx - ck * 0.15, p2y = cy + ck * 0.75;
  const p3x = cx + ck * 1.15, p3y = cy - ck * 0.65;
  const checkW = size * 0.16;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      if (!inRoundedRect(x + 0.5, y + 0.5, size, radius)) {
        px[i + 3] = 0;
        continue;
      }
      const t = Math.max(0, Math.min(1, (x + y) / (2 * size)));
      let [r, g, b] = mixColor(NAVY, TEAL, t);
      const px0 = x + 0.5, py0 = y + 0.5;
      const d1 = distToSegment(px0, py0, p1x, p1y, p2x, p2y);
      const d2 = distToSegment(px0, py0, p2x, p2y, p3x, p3y);
      if (Math.min(d1, d2) <= checkW / 2) [r, g, b] = WHITE;
      px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255;
    }
  }
  return px;
}

function downsample(hiRes, hiSize, factor, outSize) {
  const out = Buffer.alloc(outSize * (1 + outSize * 4));
  for (let y = 0; y < outSize; y++) {
    const rowStart = y * (1 + outSize * 4);
    out[rowStart] = 0;
    for (let x = 0; x < outSize; x++) {
      let r = 0, g = 0, b = 0, a = 0, count = 0;
      for (let sy = 0; sy < factor; sy++) {
        for (let sx = 0; sx < factor; sx++) {
          const hx = x * factor + sx, hy = y * factor + sy;
          const i = (hy * hiSize + hx) * 4;
          const alpha = hiRes[i + 3] / 255;
          r += hiRes[i] * alpha;
          g += hiRes[i + 1] * alpha;
          b += hiRes[i + 2] * alpha;
          a += hiRes[i + 3];
          count++;
        }
      }
      a /= count;
      if (a > 0.5) {
        r /= (a / 255) * count;
        g /= (a / 255) * count;
        b /= (a / 255) * count;
      }
      const o = rowStart + 1 + x * 4;
      out[o] = Math.round(r);
      out[o + 1] = Math.round(g);
      out[o + 2] = Math.round(b);
      out[o + 3] = Math.round(a);
    }
  }
  return out;
}

function makeIcon(size) {
  const factor = 4;
  const hiSize = size * factor;
  const hiRes = renderHiRes(hiSize, 1, size <= 16);
  const raw = downsample(hiRes, hiSize, factor, size);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([signature, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

const outDir = path.join(__dirname, "..", "icons");
for (const size of [16, 48, 128]) {
  const png = makeIcon(size);
  fs.writeFileSync(path.join(outDir, `icon${size}.png`), png);
  console.log(`icon${size}.png written (${png.length} bytes)`);
}
