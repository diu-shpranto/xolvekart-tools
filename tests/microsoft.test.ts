import { describe, expect, it } from "vitest";
import {
  aadstsCode,
  classifyTokenError,
  decodeClaims,
  routeFromClaims,
  shapeMessages,
} from "@/lib/microsoft";
import type { MailMessage } from "@/lib/types";

function fakeJwt(claims: Record<string, unknown>): string {
  const b64 = (o: unknown) =>
    Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b64({ alg: "none" })}.${b64(claims)}.signature`;
}

function mail(over: Partial<MailMessage>): MailMessage {
  return {
    fromName: "Amazon",
    fromAddress: "account-update@amazon.com",
    subject: "Verify your new Amazon account",
    receivedAt: "2026-12-13T04:34:00.000Z",
    preview: "",
    bodyText: "Your verification code is 043411.",
    ...over,
  };
}

describe("classifyTokenError", () => {
  it("dead-token AADSTS codes are expired", () => {
    expect(classifyTokenError("invalid_grant", "AADSTS700082")).toBe("expired");
    expect(classifyTokenError("invalid_grant", "AADSTS50173")).toBe("expired");
  });
  it("scope/consent AADSTS codes are scope mismatch, not expired", () => {
    expect(classifyTokenError("invalid_grant", "AADSTS65001")).toBe("scope_mismatch");
    expect(classifyTokenError("invalid_scope", "AADSTS70011")).toBe("scope_mismatch");
  });
  it("bare invalid_grant is ambiguous — scope mismatch, never expired", () => {
    expect(classifyTokenError("invalid_grant", undefined)).toBe("scope_mismatch");
  });
  it("other errors are invalid", () => {
    expect(classifyTokenError("invalid_client", undefined)).toBe("invalid");
    expect(classifyTokenError(undefined, undefined)).toBe("invalid");
  });
});

describe("aadstsCode", () => {
  it("extracts only the code", () => {
    expect(aadstsCode("AADSTS700082: The refresh token has expired. Trace ID: x")).toBe(
      "AADSTS700082",
    );
    expect(aadstsCode("no code here")).toBeUndefined();
    expect(aadstsCode(undefined)).toBeUndefined();
  });
});

describe("routeFromClaims", () => {
  it("Graph scope/audience routes to graph", () => {
    expect(routeFromClaims({ scp: "Mail.Read offline_access" })).toBe("graph");
    expect(routeFromClaims({ aud: "https://graph.microsoft.com" })).toBe("graph");
  });
  it("IMAP scope/audience routes to imap", () => {
    expect(routeFromClaims({ scp: "IMAP.AccessAsUser.All offline_access" })).toBe("imap");
    expect(routeFromClaims({ aud: "https://outlook.office.com" })).toBe("imap");
  });
  it("unrelated claims route nowhere", () => {
    expect(routeFromClaims({ scp: "User.Read" })).toBeNull();
    expect(routeFromClaims({})).toBeNull();
  });
  it("decodeClaims reads scp/aud from a JWT payload", () => {
    const claims = decodeClaims(fakeJwt({ scp: "IMAP.AccessAsUser.All", aud: "https://outlook.office.com" }));
    expect(routeFromClaims(claims)).toBe("imap");
    expect(decodeClaims("not-a-jwt")).toEqual({});
  });
});

describe("shapeMessages", () => {
  it("merges folders newest-first with folder tags and per-mail code", () => {
    const inbox = [mail({ receivedAt: "2026-12-13T04:34:00.000Z" })];
    const junk = [
      mail({
        fromName: "Promo",
        fromAddress: "promo@example.com",
        subject: "Sale",
        bodyText: "Big sale today, no codes here.",
        receivedAt: "2026-12-13T05:00:00.000Z",
      }),
    ];
    const shaped = shapeMessages(inbox, junk);
    expect(shaped).toHaveLength(2);
    expect(shaped[0].folder).toBe("junk");
    expect(shaped[0].code).toBeUndefined();
    expect(shaped[1].folder).toBe("inbox");
    expect(shaped[1].code).toBe("043411");
  });

  it("caps count at 20 and bodyText at 4000 chars", () => {
    const many = Array.from({ length: 30 }, (_, i) =>
      mail({
        receivedAt: new Date(Date.UTC(2026, 11, 13, 0, i)).toISOString(),
        bodyText: "x".repeat(9000),
      }),
    );
    const shaped = shapeMessages(many, []);
    expect(shaped).toHaveLength(20);
    expect(shaped[0].bodyText.length).toBe(4000);
  });
});
