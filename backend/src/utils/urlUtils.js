
const TRACKING_PARAMS = new Set([
  // General tracking parameters
  "fbclid",
  "gclid",
  "dclid",
  "li_fat_id",
  "mc_cid",
  "mc_eid",
  "refid",
  "trackingid",

  // Indeed tracking parameters
  "from",
  "fromage",
  "advn",
  "vjs",
  "xkcb",
]);

function validateUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }

  try {
    const url = new URL(value.trim());

    return (
      ["http:", "https:"].includes(url.protocol) &&
      Boolean(url.hostname) &&
      url.hostname.includes(".") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function normalizeUrl(value) {
  if (!validateUrl(value)) {
    throw new Error("Cannot normalize an invalid URL.");
  }

  const url = new URL(value.trim());

  // Remove URL fragments
  url.hash = "";

  // Remove common tracking parameters
  for (const key of [...url.searchParams.keys()]) {
    const lowerKey = key.toLowerCase();

    if (
      lowerKey.startsWith("utm_") ||
      TRACKING_PARAMS.has(lowerKey)
    ) {
      url.searchParams.delete(key);
    }
  }

  // Sort remaining query parameters consistently
  url.searchParams.sort();

  // Remove trailing slashes except for the root path
  if (url.pathname.length > 1) {
    url.pathname = url.pathname.replace(/\/+$/, "");
  }

  return url.toString();
}

module.exports = {
  validateUrl,
  normalizeUrl,
};
