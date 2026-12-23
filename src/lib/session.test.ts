import { describe, expect, it, beforeEach } from "vitest";
import { decodeSession, encodeSession, type Session } from "./session";

const session: Session = {
  accessToken: "access-token",
  refreshToken: "refresh-token",
  user: {
    id: "u1",
    email: "demo@shopledger.dev",
    displayName: "أحمد حمدي",
    shopId: "s1",
    shopName: "بقالة النور - سموحة",
    role: "Owner",
  },
};

beforeEach(() => {
  process.env.SESSION_SECRET = "0123456789abcdef0123456789abcdef01234567";
});

describe("the session cookie", () => {
  it("round-trips, Arabic included", () => {
    const decoded = decodeSession(encodeSession(session));
    expect(decoded?.user.shopName).toBe("بقالة النور - سموحة");
    expect(decoded?.user.displayName).toBe("أحمد حمدي");
    expect(decoded?.refreshToken).toBe("refresh-token");
  });

  it("rejects a payload whose signature was changed", () => {
    const raw = encodeSession(session);
    const [payload, signature] = raw.split(".");
    const flipped = signature.slice(0, -1) + (signature.at(-1) === "A" ? "B" : "A");
    expect(decodeSession(`${payload}.${flipped}`)).toBeNull();
  });

  it("rejects a payload that was edited after signing", () => {
    const raw = encodeSession(session);
    const [, signature] = raw.split(".");
    const forged = Buffer.from(JSON.stringify({ ...session, user: { ...session.user, shopId: "other" } }))
      .toString("base64url");
    expect(decodeSession(`${forged}.${signature}`)).toBeNull();
  });

  it("rejects a missing or malformed cookie", () => {
    expect(decodeSession(undefined)).toBeNull();
    expect(decodeSession("")).toBeNull();
    expect(decodeSession("not-a-cookie")).toBeNull();
  });

  it("refuses to sign when the secret is missing or short", () => {
    process.env.SESSION_SECRET = "short";
    expect(() => encodeSession(session)).toThrow(/SESSION_SECRET/);
  });
});
