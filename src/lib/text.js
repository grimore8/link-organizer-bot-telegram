export function normalizeCategory(input) {
  const raw = String(input || "").trim();
  const collapsed = raw.replace(/\s+/g, " ");
  const display = collapsed || "uncategorized";
  const key = display.toLowerCase();
  return { key, display };
}

export function extractFirstUrl(text) {
  const t = String(text || "");
  const m = t.match(/https?:\/\/[^\s<>()]+/i);
  return m ? m[0] : "";
}

export function isValidHttpUrl(u) {
  try {
    const url = new URL(String(u || "").trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeUrl(u) {
  const s = String(u || "").trim();
  try {
    const url = new URL(s);
    url.hash = "";
    return url.toString();
  } catch {
    return s;
  }
}

export function shortUrl(u, max = 80) {
  const s = String(u || "");
  if (s.length <= max) return s;
  return s.slice(0, max - 1) + "…";
}
