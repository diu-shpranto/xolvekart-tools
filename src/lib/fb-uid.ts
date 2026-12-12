/**
 * Facebook UID extractor — pure client-side text parsing.
 *
 * It only reads a numeric ID that is already present in the pasted
 * text/URL. It never contacts Facebook, never logs in and never
 * guesses: a username-only link (facebook.com/some.name) has no UID
 * in it, so it returns { username } and the UI explains honestly
 * that an ID-bearing profile link is needed. Photo/video IDs
 * (fbid=, v=) are NOT profile UIDs and are never returned as one.
 */

export type FbUidSource =
  | "profile-id-param" // profile.php?id=123456
  | "people-url" // /people/Some-Name/123456
  | "numeric-path" // facebook.com/123456 (also /123456/videos/…)
  | "page-url" // /pages/Some-Name/123456
  | "group-user-url" // /groups/<group>/user/123456
  | "story-owner-id" // story.php / permalink.php ?story_fbid=…&id=123456
  | "owner-id-param" // owner_id= / profile_id= / actor_id= / user_id=
  | "photo-set-owner" // photo set=a.<album>.<owner> or set=pb.<owner>
  | "labeled-text" // "UID: 123456" in pasted text
  | "raw-uid"; // the whole input is just the number

export type FbUidResult =
  | { kind: "uid"; uid: string; source: FbUidSource }
  | { kind: "username"; username: string }
  | {
      kind: "invalid";
      reason:
        | "empty"
        | "raw_too_short"
        | "raw_too_long"
        | "invalid_uid_length"
        | "media_id_only"
        | "not_found";
    };

/** A Facebook UID is 5–20 digits and never starts with 0. */
export function isValidFbUid(value: string): boolean {
  return /^[1-9]\d{4,19}$/.test(value);
}

const RESERVED_PATHS = new Set([
  "about", "ads", "ajax", "api", "bookmarks", "business", "campaign",
  "careers", "commerce", "create", "dialog", "events", "facebook",
  "find-friends", "friends", "fundraisers", "gaming", "groups",
  "hashtag", "help", "home", "home.php", "inbox", "instagram",
  "jobs", "live", "login", "login.php", "logout", "marketplace",
  "me", "memories", "messages", "messenger", "notifications",
  "pages", "people", "permalink.php", "photo", "photo.php", "photos",
  "policies", "privacy", "profile.php", "public", "recover",
  "reel", "reels", "saved", "search", "settings", "share", "sharer",
  "story.php", "terms", "video", "videos", "watch", "xti.php",
]);

/** Profile-tab subpaths that still belong to a username profile. */
const PROFILE_TABS = new Set([
  "about", "followers", "following", "friends", "photos", "posts",
  "reels", "videos",
]);

const USERNAME_RE = /^[A-Za-z0-9][A-Za-z0-9.]{3,48}[A-Za-z0-9]$/;

function isUsername(value: string): boolean {
  return (
    value.length >= 5 &&
    USERNAME_RE.test(value) &&
    !value.includes("..") &&
    !RESERVED_PATHS.has(value.toLowerCase())
  );
}

function normalizeInput(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\\\//g, "/")
    .trim();
}

type Parsed = FbUidResult | null; // null = indecisive, keep looking

function uidResult(uid: string, source: FbUidSource): Parsed {
  return isValidFbUid(uid)
    ? { kind: "uid", uid, source }
    : { kind: "invalid", reason: "invalid_uid_length" };
}

/** Owner ID clearly encoded in a photo `set=` parameter, if present. */
function photoSetOwner(set: string | null): string | null {
  if (!set) return null;
  const parts = set.split(".");
  // set=pb.<owner> — profile-picture album of that owner.
  if (parts[0] === "pb" && parts.length === 2 && isValidFbUid(parts[1])) {
    return parts[1];
  }
  // set=a.<album>.<owner> — album owned by that profile/page.
  if (parts[0] === "a" && parts.length === 3 && isValidFbUid(parts[2])) {
    return parts[2];
  }
  return null;
}

const OWNER_PARAMS = ["owner_id", "profile_id", "actor_id", "user_id", "userid"];

/** Parse one facebook.com / fb.com URL candidate. */
function parseFbUrl(candidate: string): Parsed {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (!(host === "facebook.com" || host.endsWith(".facebook.com") || host === "fb.com" || host.endsWith(".fb.com"))) {
    return null;
  }

  const segments = url.pathname
    .split("/")
    .filter(Boolean)
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });
  const params = url.searchParams;
  const first = segments[0]?.toLowerCase() ?? "";

  // Explicit owner parameters (photo/video/post links that carry them).
  for (const key of OWNER_PARAMS) {
    const value = params.get(key);
    if (value && /^\d+$/.test(value)) return uidResult(value, "owner-id-param");
  }

  // profile.php?id=123456 (www, m, mbasic, web … all land here)
  if (first === "profile.php") {
    const id = params.get("id");
    if (id && /^\d+$/.test(id)) return uidResult(id, "profile-id-param");
    return null;
  }

  // story.php / permalink.php: id= is the post owner's profile/page ID.
  if (first === "story.php" || first === "permalink.php") {
    const id = params.get("id");
    if (id && /^\d+$/.test(id)) return uidResult(id, "story-owner-id");
    return { kind: "invalid", reason: "media_id_only" };
  }

  // Photo links: fbid= is the photo's own ID, never the owner's UID.
  // Only an explicit set= owner counts.
  if (first === "photo" || first === "photo.php" || first === "photos") {
    const owner = photoSetOwner(params.get("set"));
    if (owner) return { kind: "uid", uid: owner, source: "photo-set-owner" };
    if (params.get("fbid") || segments.length > 1) {
      return { kind: "invalid", reason: "media_id_only" };
    }
    return null;
  }

  // Video/watch links: v= / the trailing ID is the video's, not the owner's.
  if (first === "watch" || first === "video" || first === "videos" || first === "reel" || first === "reels") {
    return { kind: "invalid", reason: "media_id_only" };
  }

  // /people/Some-Name/123456
  if (first === "people") {
    const last = segments[segments.length - 1] ?? "";
    if (segments.length >= 2 && /^\d+$/.test(last)) return uidResult(last, "people-url");
    return null;
  }

  // /pages/Some-Name/123456 (legacy page URL; the number is the page ID)
  if (first === "pages") {
    const last = segments[segments.length - 1] ?? "";
    if (segments.length >= 3 && /^\d+$/.test(last)) return uidResult(last, "page-url");
    return null;
  }

  // /groups/<group>/user/123456 — that member's UID.
  if (first === "groups") {
    const userIdx = segments.findIndex((s) => s.toLowerCase() === "user");
    const after = userIdx >= 0 ? segments[userIdx + 1] : undefined;
    if (after && /^\d+$/.test(after)) return uidResult(after, "group-user-url");
    return null;
  }

  if (!segments.length) return null;

  // facebook.com/123456, fb.com/123456, /123456/videos/<video-id>, …
  // The first segment is the profile/page ID; later segments are content.
  if (/^\d+$/.test(segments[0])) return uidResult(segments[0], "numeric-path");

  // Username-only profile link: no UID exists in this URL.
  if (isUsername(segments[0])) {
    const second = segments[1]?.toLowerCase();
    if (segments.length === 1 || (second && PROFILE_TABS.has(second))) {
      return { kind: "username", username: segments[0] };
    }
  }
  return null;
}

/** Find every facebook.com / fb.com candidate inside pasted text. */
function fbUrlCandidates(text: string): string[] {
  const re =
    /(?:https?:\/\/)?(?:[a-z0-9-]+\.)?(?:facebook\.com|fb\.com)(?:\/[^\s"'<>()[\]{}]*)?/gi;
  const found: string[] = [];
  for (const match of text.matchAll(re)) {
    // Trim trailing punctuation that belongs to the surrounding sentence.
    found.push(match[0].replace(/[.,;:!?]+$/, ""));
  }
  return found;
}

/**
 * Extract a Facebook UID from pasted text or a URL.
 * Returns { uid, source }, { username } for username-only links,
 * or { kind: "invalid", reason } when no UID is present.
 */
export function extractFbUid(input: string): FbUidResult {
  const text = normalizeInput(input ?? "");
  if (!text) return { kind: "invalid", reason: "empty" };

  // Raw numeric UID input — validate length 5–20 digits.
  if (/^\d+$/.test(text)) {
    if (text.length < 5) return { kind: "invalid", reason: "raw_too_short" };
    if (text.length > 20) return { kind: "invalid", reason: "raw_too_long" };
    return isValidFbUid(text)
      ? { kind: "uid", uid: text, source: "raw-uid" }
      : { kind: "invalid", reason: "invalid_uid_length" };
  }

  // URLs inside the text, in order. An indecisive link (e.g. a bare
  // photo link) does not stop a later decisive one from winning.
  let mediaOnly = false;
  for (const candidate of fbUrlCandidates(text)) {
    const parsed = parseFbUrl(candidate);
    if (!parsed) continue;
    if (parsed.kind === "invalid" && parsed.reason === "media_id_only") {
      mediaOnly = true;
      continue;
    }
    return parsed;
  }
  if (mediaOnly) return { kind: "invalid", reason: "media_id_only" };

  // Bare patterns without a domain.
  const profilePhp = text.match(/profile\.php\?[^ \s]*?\bid=(\d+)/i);
  if (profilePhp) return uidResult(profilePhp[1], "profile-id-param")!;

  const people = text.match(/\bpeople\/[^/\s]+\/(\d{5,20})\b/i);
  if (people) return uidResult(people[1], "people-url")!;

  const ownerParam = text.match(
    /\b(?:owner_id|profile_id|actor_id|user_id|userid)["']?\s*[:=]\s*["']?(\d{5,20})\b/i,
  );
  if (ownerParam) return uidResult(ownerParam[1], "owner-id-param")!;

  const labeled = text.match(
    /\b(?:fb\s*)?(?:uid|user\s*id|profile\s*id)\s*[:=#-]?\s*(\d{5,20})\b/i,
  );
  if (labeled) return uidResult(labeled[1], "labeled-text")!;

  return { kind: "invalid", reason: "not_found" };
}

/** Canonical profile link for a UID. */
export function fbProfileUrl(uid: string): string {
  return `https://www.facebook.com/profile.php?id=${uid}`;
}
