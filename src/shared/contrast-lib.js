// WCAG contrast math. Pure functions — safe to use both inside the page (content scripts)
// and inside the popup (manual color testing).

function parseColor(str) {
  if (!str) return null;
  const rgba = str.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)/i);
  if (rgba) {
    return {
      r: parseFloat(rgba[1]),
      g: parseFloat(rgba[2]),
      b: parseFloat(rgba[3]),
      a: rgba[4] === undefined ? 1 : parseFloat(rgba[4]),
    };
  }
  const hex = str.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1,
    };
  }
  return null;
}

function relativeLuminance({ r, g, b }) {
  const srgb = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function contrastRatio(colorA, colorB) {
  const lA = relativeLuminance(colorA);
  const lB = relativeLuminance(colorB);
  const lighter = Math.max(lA, lB);
  const darker = Math.min(lA, lB);
  return (lighter + 0.05) / (darker + 0.05);
}

function requiredRatio(isLargeText, level) {
  // level: "AA" (default) or "AAA"
  if (level === "AAA") return isLargeText ? 4.5 : 7;
  return isLargeText ? 3 : 4.5;
}

function passesWCAG(ratio, isLargeText, level) {
  return ratio >= requiredRatio(isLargeText, level);
}

function toHex({ r, g, b }) {
  const h = (v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
}

// Darkens or lightens a foreground color step by step until it reaches the target ratio
// against the given background. Returns null if no in-range adjustment reaches it.
function suggestColor(fg, bg, targetRatio, direction) {
  const step = direction === "darken" ? -4 : 4;
  let candidate = { ...fg };
  for (let i = 0; i < 64; i++) {
    candidate = {
      r: candidate.r + step,
      g: candidate.g + step,
      b: candidate.b + step,
    };
    if (candidate.r < 0 || candidate.g < 0 || candidate.b < 0) return null;
    if (candidate.r > 255 || candidate.g > 255 || candidate.b > 255) return null;
    if (contrastRatio(candidate, bg) >= targetRatio) {
      return { color: candidate, hex: toHex(candidate), ratio: contrastRatio(candidate, bg) };
    }
  }
  return null;
}

function suggestAlternatives(fg, bg, targetRatio) {
  const suggestions = [];
  const darker = suggestColor(fg, bg, targetRatio, "darken");
  const lighter = suggestColor(fg, bg, targetRatio, "lighten");
  if (darker) suggestions.push({ label: "Darker foreground", ...darker });
  if (lighter) suggestions.push({ label: "Lighter foreground", ...lighter });
  return suggestions;
}

export {
  parseColor,
  relativeLuminance,
  contrastRatio,
  requiredRatio,
  passesWCAG,
  toHex,
  suggestAlternatives,
};
