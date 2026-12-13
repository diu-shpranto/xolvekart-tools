import { describe, expect, it } from "vitest";
import {
  MAIN_TOOLS,
  PROMINENT_TOOLS,
  TOOLS,
  isMainTool,
  toolByHref,
  toolsByGroup,
} from "@/lib/tools";

describe("tool registry", () => {
  it("has unique hrefs and ids, all with bn/en name + desc", () => {
    expect(new Set(TOOLS.map((t) => t.href)).size).toBe(TOOLS.length);
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(TOOLS.length);
    for (const tool of TOOLS) {
      expect(tool.href.startsWith("/")).toBe(true);
      expect(tool.name.bn.length).toBeGreaterThan(0);
      expect(tool.name.en.length).toBeGreaterThan(0);
      expect(tool.desc.bn.length).toBeGreaterThan(0);
      expect(tool.desc.en.length).toBeGreaterThan(0);
      expect(tool.icon.length).toBeGreaterThan(0);
    }
  });

  it("keeps Code + Temp Mail as main tools, Outlook Code the one prominent tool", () => {
    expect(MAIN_TOOLS.map((t) => t.href)).toEqual(["/", "/temp-mail"]);
    expect(PROMINENT_TOOLS.map((t) => t.href)).toEqual(["/"]);
    expect(toolByHref("/gmail-checker")).toBeUndefined();
  });

  it("groups phase A + B tools and resolves lookups", () => {
    expect(toolsByGroup("popular").map((t) => t.href)).toEqual([
      "/email-extractor",
      "/duplicate-remover",
      "/password-generator",
      "/qr-generator",
      "/currency-converter",
      "/unit-converter",
      "/word-counter",
      "/case-converter",
    ]);
    expect(toolsByGroup("mail").map((t) => t.href)).toEqual([
      "/outlook-checker",
      "/disposable-checker",
      "/mx-checker",
    ]);
    expect(toolByHref("/mx-checker")?.id).toBe("mx-checker");
    expect(toolByHref("/nope")).toBeUndefined();
    expect(isMainTool("/temp-mail")).toBe(true);
    expect(isMainTool("/mx-checker")).toBe(false);
    expect(isMainTool(null)).toBe(false);
  });
});
