import { describe, expect, it } from "vitest";
import { extractFbUid, fbProfileUrl, isValidFbUid } from "@/lib/fb-uid";

const UID = "100012345678901";

describe("extractFbUid — numeric patterns", () => {
  it("extracts profile.php?id=", () => {
    expect(extractFbUid(`https://www.facebook.com/profile.php?id=${UID}`)).toEqual({
      kind: "uid",
      uid: UID,
      source: "profile-id-param",
    });
    expect(extractFbUid(`https://m.facebook.com/profile.php?id=${UID}&sk=about`)).toMatchObject({
      uid: UID,
    });
    expect(extractFbUid(`facebook.com/profile.php?id=${UID}`)).toMatchObject({ uid: UID });
    expect(extractFbUid(`profile.php?id=${UID}`)).toMatchObject({ uid: UID });
  });

  it("handles HTML-escaped &amp; in pasted links", () => {
    expect(
      extractFbUid(`https://www.facebook.com/profile.php?id=${UID}&amp;sk=friends`),
    ).toMatchObject({ uid: UID });
  });

  it("extracts /people/Name/UID", () => {
    expect(extractFbUid(`https://www.facebook.com/people/Rahim-Uddin/${UID}`)).toEqual({
      kind: "uid",
      uid: UID,
      source: "people-url",
    });
  });

  it("extracts numeric path on facebook.com and fb.com", () => {
    expect(extractFbUid(`https://www.facebook.com/${UID}`)).toMatchObject({
      uid: UID,
      source: "numeric-path",
    });
    expect(extractFbUid(`fb.com/${UID}`)).toMatchObject({ uid: UID });
    expect(extractFbUid(`https://m.facebook.com/${UID}?ref=share`)).toMatchObject({ uid: UID });
  });

  it("takes the owner segment, not the content ID, from media paths", () => {
    expect(extractFbUid(`https://www.facebook.com/${UID}/videos/987654321098765`)).toMatchObject({
      uid: UID,
      source: "numeric-path",
    });
    expect(extractFbUid(`https://www.facebook.com/${UID}/posts/555444333222111`)).toMatchObject({
      uid: UID,
    });
  });

  it("extracts story/permalink owner id", () => {
    expect(
      extractFbUid(`https://www.facebook.com/story.php?story_fbid=987654321098765&id=${UID}`),
    ).toMatchObject({ uid: UID, source: "story-owner-id" });
    expect(
      extractFbUid(`https://www.facebook.com/permalink.php?story_fbid=987654321098765&id=${UID}`),
    ).toMatchObject({ uid: UID });
  });

  it("extracts explicit owner_id params and photo set owner", () => {
    expect(
      extractFbUid(`https://www.facebook.com/photo/?fbid=987654321098765&owner_id=${UID}`),
    ).toMatchObject({ uid: UID, source: "owner-id-param" });
    expect(
      extractFbUid(
        `https://www.facebook.com/photo.php?fbid=987654321098765&set=a.101501234567890.${UID}`,
      ),
    ).toMatchObject({ uid: UID, source: "photo-set-owner" });
    expect(
      extractFbUid(`https://www.facebook.com/photo/?fbid=987654321098765&set=pb.${UID}`),
    ).toMatchObject({ uid: UID, source: "photo-set-owner" });
  });

  it("extracts group member and legacy page IDs", () => {
    expect(
      extractFbUid(`https://www.facebook.com/groups/123456789012345/user/${UID}/`),
    ).toMatchObject({ uid: UID, source: "group-user-url" });
    expect(extractFbUid(`https://www.facebook.com/pages/My-Shop/${UID}`)).toMatchObject({
      uid: UID,
      source: "page-url",
    });
  });

  it("finds a link inside pasted text and labeled UIDs", () => {
    expect(
      extractFbUid(`amar profile: https://www.facebook.com/profile.php?id=${UID} dekhen`),
    ).toMatchObject({ uid: UID });
    expect(extractFbUid(`UID: ${UID}`)).toMatchObject({ uid: UID, source: "labeled-text" });
    expect(extractFbUid(`"owner_id":"${UID}"`)).toMatchObject({ uid: UID });
  });

  it("a later decisive link wins over an earlier photo-only link", () => {
    const text = `photo https://www.facebook.com/photo/?fbid=987654321098765 profile https://www.facebook.com/${UID}`;
    expect(extractFbUid(text)).toMatchObject({ uid: UID });
  });
});

describe("extractFbUid — raw UID validation", () => {
  it("accepts 5–20 digit raw UIDs", () => {
    expect(extractFbUid(UID)).toEqual({ kind: "uid", uid: UID, source: "raw-uid" });
    expect(extractFbUid("  12345  ")).toMatchObject({ uid: "12345" });
    expect(extractFbUid("12345678901234567890")).toMatchObject({
      uid: "12345678901234567890",
    });
  });

  it("rejects too short / too long / leading-zero numbers", () => {
    expect(extractFbUid("1234")).toEqual({ kind: "invalid", reason: "raw_too_short" });
    expect(extractFbUid("123456789012345678901")).toEqual({
      kind: "invalid",
      reason: "raw_too_long",
    });
    expect(extractFbUid("0123456789")).toEqual({
      kind: "invalid",
      reason: "invalid_uid_length",
    });
  });

  it("isValidFbUid bounds", () => {
    expect(isValidFbUid("1234")).toBe(false);
    expect(isValidFbUid("12345")).toBe(true);
    expect(isValidFbUid(UID)).toBe(true);
    expect(isValidFbUid("123456789012345678901")).toBe(false);
    expect(isValidFbUid("1000abc")).toBe(false);
  });
});

describe("extractFbUid — username-only links (no fake UID)", () => {
  it("returns username for facebook.com/some.name", () => {
    expect(extractFbUid("https://www.facebook.com/some.name")).toEqual({
      kind: "username",
      username: "some.name",
    });
    expect(extractFbUid("facebook.com/rahim.uddin.123")).toMatchObject({
      kind: "username",
      username: "rahim.uddin.123",
    });
    expect(extractFbUid("https://www.facebook.com/some.name/photos")).toMatchObject({
      kind: "username",
      username: "some.name",
    });
    expect(extractFbUid("https://www.facebook.com/some.name/videos/987654321098765")).toMatchObject(
      { kind: "username", username: "some.name" },
    );
  });

  it("never treats reserved paths as usernames", () => {
    expect(extractFbUid("https://www.facebook.com/groups/123456789012345")).toEqual({
      kind: "invalid",
      reason: "not_found",
    });
    expect(extractFbUid("https://www.facebook.com/events/123456789012345")).toEqual({
      kind: "invalid",
      reason: "not_found",
    });
    expect(extractFbUid("https://www.facebook.com/marketplace/item/123456789012345")).toEqual({
      kind: "invalid",
      reason: "not_found",
    });
  });
});

describe("extractFbUid — media IDs are not UIDs", () => {
  it("photo fbid alone is not an owner UID", () => {
    expect(extractFbUid("https://www.facebook.com/photo/?fbid=987654321098765")).toEqual({
      kind: "invalid",
      reason: "media_id_only",
    });
  });

  it("watch/video ID alone is not an owner UID", () => {
    expect(extractFbUid("https://www.facebook.com/watch/?v=987654321098765")).toEqual({
      kind: "invalid",
      reason: "media_id_only",
    });
    expect(extractFbUid("https://www.facebook.com/reel/987654321098765")).toEqual({
      kind: "invalid",
      reason: "media_id_only",
    });
  });
});

describe("extractFbUid — invalid input", () => {
  it("empty and random text", () => {
    expect(extractFbUid("")).toEqual({ kind: "invalid", reason: "empty" });
    expect(extractFbUid("   ")).toEqual({ kind: "invalid", reason: "empty" });
    expect(extractFbUid("hello world, no link here")).toEqual({
      kind: "invalid",
      reason: "not_found",
    });
  });

  it("does not grab random numbers from text", () => {
    expect(extractFbUid("call me at 01712345678 tomorrow")).toEqual({
      kind: "invalid",
      reason: "not_found",
    });
  });

  it("rejects implausible ID length inside a profile link", () => {
    expect(extractFbUid("https://www.facebook.com/profile.php?id=123")).toEqual({
      kind: "invalid",
      reason: "invalid_uid_length",
    });
  });
});

describe("fbProfileUrl", () => {
  it("builds the canonical profile link", () => {
    expect(fbProfileUrl(UID)).toBe(`https://www.facebook.com/profile.php?id=${UID}`);
  });
});
