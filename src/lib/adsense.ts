const ADSENSE_SCRIPT_URL = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";

/**
 * Normalizes the admin panel's `web_setting.google_adsense` value into the
 * AdSense loader URL. Admins paste it in different shapes, so all of these
 * are accepted:
 *   - the full snippet:  <script async src="https://...adsbygoogle.js?client=ca-pub-xxx" ...></script>
 *   - just the URL:      https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-xxx
 *   - just the pub ID:   ca-pub-xxx
 *
 * Only Google's own AdSense host is allowed through, so a bad value in the
 * settings can't inject an arbitrary script into every page.
 */
export const getAdsenseSrc = (value?: string | null): string | null => {
  const raw = value?.trim();
  if (!raw) return null;

  if (/^ca-pub-\d+$/.test(raw)) {
    return `${ADSENSE_SCRIPT_URL}?client=${raw}`;
  }

  const src = raw.startsWith("<")
    ? raw.match(/\ssrc\s*=\s*["']([^"']+)["']/i)?.[1]
    : raw;
  if (!src) return null;

  try {
    const url = new URL(src.replace(/&amp;/g, "&"));
    const isGoogleHost = url.hostname === "googlesyndication.com" || url.hostname.endsWith(".googlesyndication.com");
    return url.protocol === "https:" && isGoogleHost ? url.toString() : null;
  } catch {
    return null;
  }
};

/**
 * Publisher ID ("ca-pub-123…") from the same admin value, or null.
 * Ad units need it in `data-ad-client`.
 */
export const getAdsenseClient = (value?: string | null): string | null => {
  const src = getAdsenseSrc(value);
  if (!src) return null;
  const client = new URL(src).searchParams.get("client");
  return client && /^ca-pub-\d+$/.test(client) ? client : null;
};

/**
 * Ad unit (slot) IDs per placement, from the AdSense dashboard
 * (Ads → By ad unit). A placement with no slot ID renders nothing.
 * NEXT_PUBLIC_* values are inlined at build time, so redeploy after changing them.
 */
export const ADSENSE_SLOTS = {
  homeTop: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_TOP,
  homeSections: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_SECTIONS,
  articleInline: process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE_INLINE,
  articleBottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE_BOTTOM,
  sidebar: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR,
};

/** NEXT_PUBLIC_ADSENSE_TEST="true" marks requests as test traffic (no earnings, no policy risk while developing). */
export const ADSENSE_TEST_MODE = process.env.NEXT_PUBLIC_ADSENSE_TEST === "true";
