import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/session", () => ({
  getSession: vi.fn(),
  saveSession: vi.fn(),
  clearSession: vi.fn(),
}));

import { clearSession, getSession, saveSession } from "@/lib/session";
import { GET } from "./route";

const session = {
  accessToken: "old-access",
  refreshToken: "old-refresh",
  user: { id: "u1", email: "e", displayName: "ن", shopId: "s", shopName: "دكان", role: "Owner" },
};

function request(path = "/session/refresh") {
  return new NextRequest(`https://console.test${path}`);
}

beforeEach(() => {
  vi.mocked(getSession).mockReset();
  vi.mocked(saveSession).mockReset();
  vi.mocked(clearSession).mockReset();
  vi.restoreAllMocks();
});

describe("GET /session/refresh", () => {
  it("rotates the pair and sends the browser back", async () => {
    vi.mocked(getSession).mockResolvedValue(session);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ accessToken: "new-access", refreshToken: "new-refresh" }), { status: 200 })),
    );

    const response = await GET(request("/session/refresh?next=/products"));

    expect(saveSession).toHaveBeenCalledWith({
      accessToken: "new-access",
      refreshToken: "new-refresh",
      user: session.user,
    });
    expect(clearSession).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("https://console.test/products");
  });

  it("clears the session and goes to /login when the refresh is refused", async () => {
    vi.mocked(getSession).mockResolvedValue(session);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 401 })));

    const response = await GET(request());

    expect(saveSession).not.toHaveBeenCalled();
    expect(clearSession).toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("https://console.test/login");
  });

  it("clears the session when the API cannot be reached at all", async () => {
    vi.mocked(getSession).mockResolvedValue(session);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));

    const response = await GET(request());

    expect(clearSession).toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("https://console.test/login");
  });

  it("goes straight to /login when there is no session", async () => {
    vi.mocked(getSession).mockResolvedValue(null);

    const response = await GET(request());

    expect(saveSession).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("https://console.test/login");
  });

  it("refuses to bounce back to an /api path", async () => {
    vi.mocked(getSession).mockResolvedValue(session);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ accessToken: "a", refreshToken: "r" }), { status: 200 })),
    );

    const response = await GET(request("/session/refresh?next=/api/products"));

    expect(response.headers.get("location")).toBe("https://console.test/");
  });
});
